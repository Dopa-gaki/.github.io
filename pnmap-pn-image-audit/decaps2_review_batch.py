#!/usr/bin/env python3
"""Fetch at most 200 DECaPS2 JPEGs for manual review; never publish."""
import argparse
import hashlib
import html
import io
import json
import math
import time
import tempfile
from pathlib import Path
from decimal import Decimal, ROUND_HALF_UP
from urllib.parse import urlencode

import numpy as np
import requests
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent
BASE = "https://www.legacysurvey.org/viewer/jpeg-cutout/?"
CREDIT = "Legacy Surveys / D. Lang (Perimeter Institute)"
RIGHTS = "https://www.legacysurvey.org/acknowledgment/"
LICENSE = "https://creativecommons.org/licenses/by/4.0/"
SIZE = 512
MAX_BYTES = 8 * 1024 * 1024

def request_url(t):
    ra, dec = float(t["ra"]), float(t["dec"])
    major = float(t.get("major") or 100)
    if not all(map(math.isfinite, (ra, dec, major))) or not 0 <= ra < 360 or not -90 <= dec <= 90 or major <= 0:
        raise ValueError("invalid target geometry")
    scale = max(.262, 2.6 * major / SIZE)
    return BASE + urlencode(dict(layer="decaps2", ra=f"{ra:.7f}", dec=f"{dec:.7f}", pixscale=str(Decimal.from_float(scale).quantize(Decimal("0.000001"), rounding=ROUND_HALF_UP)), size=SIZE))

def inspect(data):
    with Image.open(io.BytesIO(data)) as im:
        if im.format != "JPEG" or im.size != (SIZE, SIZE):
            raise ValueError("unexpected JPEG dimensions or format")
        im.load()
        arr = np.asarray(im.convert("RGB"), dtype=np.float32)
    lum = arr.max(axis=2)
    mid = lum[128:384, 128:384]
    if np.std(lum) < 1 or np.ptp(lum) < 4:
        raise ValueError("blank or nearly constant image")
    if (lum <= 2).mean() > .85 or (mid <= 2).mean() > .85:
        raise ValueError("mostly blank or incomplete coverage")
    # Missing data can be neutral gray rather than black or transparent.
    tiles = arr.reshape(8, 64, 8, 64, 3).transpose(0, 2, 1, 3, 4)
    flat_tiles = int((tiles.std(axis=(2, 3)).max(axis=2) < 1).sum())
    if flat_tiles >= 8:
        raise ValueError(f"incomplete coverage: {flat_tiles}/64 nearly uniform tiles")
    return dict(width=SIZE, height=SIZE, flat_tiles=flat_tiles, sha256=hashlib.sha256(data).hexdigest(),
                std=round(float(lum.std()),3), dark_fraction=round(float((lum<=2).mean()),4))

def fetch(session, url):
    with session.get(url, timeout=(10,40), stream=True, headers={"User-Agent":"PNmap-DECaPS2-review/1.1 (bounded manual review)"}) as response:
        if response.status_code in (429,503):
            raise RuntimeError(f"STOP upstream HTTP {response.status_code}; respect Retry-After")
        response.raise_for_status()
        if not response.headers.get("Content-Type","").lower().startswith("image/jpeg"):
            raise ValueError("non-JPEG response")
        data = bytearray()
        for chunk in response.iter_content(65536):
            data.extend(chunk)
            if len(data) > MAX_BYTES:
                raise ValueError("response too large")
        return bytes(data)

def write_review_sheets(records, out):
    """Create labeled full-field and central contact sheets, never approval."""
    pending = [r for r in records if r["state"] == "review_pending"]
    cols, per_page, tile, label = 4, 16, 240, 36
    files = []
    for mode in ("full", "adaptive"):
        for start in range(0, len(pending), per_page):
            batch = pending[start:start + per_page]
            height = math.ceil(len(batch) / cols) * (tile + label) + 32
            sheet = Image.new("RGB", (cols * tile, height), (15, 15, 15))
            draw = ImageDraw.Draw(sheet)
            for j, rec in enumerate(batch):
                target = rec["target"]
                data = (out / rec["image"]).read_bytes()
                if hashlib.sha256(data).hexdigest() != rec["quality"]["sha256"]:
                    raise ValueError(f"review sheet hash mismatch: HASH {target['id']}")
                with Image.open(io.BytesIO(data)) as raw:
                    im = raw.convert("RGB")
                if mode == "adaptive":
                    # Match review scale to catalog diameter; never change original JPEG.
                    major = float(target.get("major") or 100)
                    pixscale = max(.262, 2.6 * major / SIZE)
                    crop = min(SIZE, max(64, 2 * round(0.9 * major / pixscale)))
                    lo = (SIZE - crop) // 2
                    im = im.crop((lo, lo, lo + crop, lo + crop))
                    im = im.resize((tile, tile), Image.Resampling.NEAREST if crop < tile else Image.Resampling.LANCZOS)
                else:
                    im = im.resize((tile, tile), Image.Resampling.LANCZOS)
                x, y = (j % cols) * tile, (j // cols) * (tile + label)
                sheet.paste(im, (x, y + label))
                draw.text((x + 4, y + 3), f"HASH {target['id']} | {target['major']} arcsec", fill="white")
                draw.text((x + 4, y + 18), str(target["name"])[:32], fill="white")
            draw.text((4, height - 28), f"{CREDIT} | CC BY 4.0 | {mode} review preview, NOT approved", fill="white")
            name = f"review-{mode}-{start // per_page + 1:03d}.jpg"
            sheet.save(out / name, quality=94, subsampling=0)
            files.append(name)
    return files

def eligible_explicit_target(t):
    """Allow measured-size T/L targets only; unknown size needs separate review."""
    major = t.get("major")
    return (type(major) in (int, float) and math.isfinite(major) and major > 0
            and t.get("status") in ("T", "L"))

def self_test():
    for status in ("T", "L"):
        for major in (0.5, 3.8, 4, 80, 312):
            assert eligible_explicit_target(dict(status=status, major=major))
        for major in (None, 0, -1, float("nan"), float("inf"), "4", True):
            assert not eligible_explicit_target(dict(status=status, major=major))
    assert not eligible_explicit_target(dict(status="P", major=40))
    sample = dict(ra=113.3503, dec=-31.13463, major=697)
    assert request_url(sample) == BASE + "layer=decaps2&ra=113.3503000&dec=-31.1346300&pixscale=3.539453&size=512"
    img = np.random.default_rng(42).integers(10, 45, (512,512,3), dtype=np.uint8)
    img[220:292,220:292,:] = [80,140,200]
    b = io.BytesIO()
    Image.fromarray(img).save(b, format="JPEG")
    assert inspect(b.getvalue())["width"] == 512
    gap = img.copy()
    gap[:192, :256] = 34
    missing = io.BytesIO()
    Image.fromarray(gap).save(missing, format="JPEG")
    try:
        inspect(missing.getvalue())
    except ValueError as exc:
        assert "incomplete coverage" in str(exc)
    else:
        raise AssertionError("neutral-gray missing tiles accepted")
    blank = io.BytesIO()
    Image.new("RGB",(512,512)).save(blank, format="JPEG")
    try:
        inspect(blank.getvalue())
    except ValueError:
        pass
    else:
        raise AssertionError("blank image accepted")
    wrong = io.BytesIO()
    Image.new("RGB",(64,64)).save(wrong, format="JPEG")
    try:
        inspect(wrong.getvalue())
    except ValueError:
        pass
    else:
        raise AssertionError("wrong dimensions accepted")
    # Test sheet pagination, labeled preview dimensions, and hash rejection.
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp)
        data = b.getvalue()
        (out / "sample.jpg").write_bytes(data)
        rec = dict(target=dict(id=1, major=20, name="Synthetic"),
                   state="review_pending", image="sample.jpg", quality=inspect(data))
        sheets = write_review_sheets([rec] * 17, out)
        assert len(sheets) == 4
        with Image.open(out / "review-full-002.jpg") as preview:
            assert preview.size == (960, 308)
        with Image.open(out / "review-adaptive-002.jpg") as preview:
            assert preview.size == (960, 308)
        assert write_review_sheets([], out) == []
        bad = dict(rec, quality={"sha256": "invalid"})
        try:
            write_review_sheets([bad], out)
        except ValueError as exc:
            assert "hash mismatch" in str(exc)
        else:
            raise AssertionError("review sheet accepted mismatched source")
    # The fixed plan was produced using JavaScript toFixed; validate all targets,
    # including half-way values, before making any network requests.
    plan = json.loads((ROOT/"decaps2-review-candidate-plan-20261211.json").read_text())
    assert request_url(dict(ra=218.32688, dec=-60.82669, major=660)).endswith("pixscale=3.351563&size=512")
    for t in plan["targets"]:
        assert request_url(t) == t["url"], f"plan URL mismatch: HASH {t['id']}"
    print("DECaPS2 synthetic tests and all fixed plan URLs passed")

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", type=Path)
    ap.add_argument("--limit", type=int, default=12)
    ap.add_argument("--offset", type=int, default=0)
    ap.add_argument("--ids", type=int, nargs="+", help="Explicit bounded T/L IDs from the fixed plan")
    ap.add_argument("--self-test", action="store_true")
    args = ap.parse_args()
    if args.self_test:
        self_test()
        return
    if args.out is None or not 1 <= args.limit <= 200:
        ap.error("require --out and limit 1–200")
    plan = json.loads((ROOT/"decaps2-review-candidate-plan-20261211.json").read_text())
    targets = {t["id"]:t for t in plan["targets"]}
    if args.ids is not None:
        if args.offset or len(args.ids) != args.limit or any(i not in targets or i in plan["trial_ids"] or not eligible_explicit_target(targets[i]) for i in args.ids):
            ap.error("explicit IDs must be unique non-pilot T/L PNe with measured positive diameter from the fixed plan")
        ids = args.ids
    else:
        if not 0 <= args.offset < len(plan["trial_ids"]) or args.offset + args.limit > len(plan["trial_ids"]):
            ap.error("offset and limit must select within the fixed pilot")
        ids = plan["trial_ids"][args.offset:args.offset+args.limit]
    if len(ids)!=args.limit or len(set(ids))!=len(ids) or len(targets)!=len(plan["targets"]):
        raise ValueError("invalid pilot selection")
    for id in ids:
        t = targets[id]
        if t["status"] not in ("T","L") or request_url(t) != t["url"]:
            raise ValueError(f"target mismatch: HASH {id}")
    args.out.mkdir(parents=True, exist_ok=True)
    records = []
    cards = []
    stopped = False
    started = time.monotonic()
    with requests.Session() as session:
        for id in ids:
            t = targets[id]
            url = request_url(t)
            rec = dict(target=t, url=url, source="decaps2", state="failed", review_required=True,
                       credit=CREDIT, rights=RIGHTS, license=LICENSE,
                       notes="Broadband color; mandatory visible linked credit; not approved")
            try:
                data = fetch(session,url)
                rec["quality"] = inspect(data)
                rec["image"] = f"{id}-decaps2.jpg"
                (args.out/rec["image"]).write_bytes(data)
                rec["state"] = "review_pending"
                cards.append(f'<article><h2>{html.escape(t["name"])} | HASH {id}</h2>'
                             f'<img src="{rec["image"]}" width="512" height="512">'
                             f'<p><a href="{RIGHTS}">{CREDIT}</a> · <a href="{LICENSE}">CC BY 4.0</a></p>'
                             f'<p>PNG {html.escape(t["png"])} · RA {t["ra"]} Dec {t["dec"]} · {t["major"]} arcsec</p>'
                             f'<p><a href="{html.escape(url,quote=True)}">Original cutout</a></p></article>')
            except (requests.ConnectionError, requests.Timeout, RuntimeError) as exc:
                rec["error"] = str(exc)[:400]
                stopped = True
            except Exception as exc:
                rec["error"] = str(exc)[:400]
            records.append(rec)
            (args.out/"results.json").write_text(json.dumps(records,indent=2,ensure_ascii=False))
            if len(records) % 10 == 0 or stopped or len(records) == len(ids):
                print(json.dumps(dict(processed=len(records), requested=len(ids),
                    review_pending=sum(r["state"]=="review_pending" for r in records),
                    stopped=stopped, elapsed_seconds=round(time.monotonic()-started, 1))), flush=True)
            if stopped:
                break
            time.sleep(1.5)
    (args.out/"review.html").write_text('<!doctype html><meta charset="utf-8"><title>DECaPS2 review pending</title>'
        '<style>body{background:#151515;color:white;font:16px system-ui}article{display:inline-block;vertical-align:top;margin:12px;max-width:512px}a{color:#9ce}</style>'
        '<h1>Review pending — NOT approved</h1>'+''.join(cards),encoding="utf-8")
    sheets = write_review_sheets(records, args.out)
    summary = dict(requested=len(ids), processed=len(records), review_pending=sum(r["state"]=="review_pending" for r in records), stopped=stopped, review_sheets=sheets, elapsed_seconds=round(time.monotonic()-started, 1))
    (args.out/"summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary), flush=True)

if __name__ == "__main__":
    main()
