#!/usr/bin/env python3
"""Prepare actual survey cutouts for manual review; NEVER publish or modify PNmap.
Requires Python 3.10+, requests, Pillow, numpy. Run from any directory.
"""
import argparse, concurrent.futures, hashlib, html, io, json, math, threading, time
from pathlib import Path
from urllib.parse import urlencode
import requests
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent
ENDPOINT = "https://alasky.cds.unistra.fr/hips-image-services/hips2fits"
SOURCES = {
    "iphas": dict(hips="CDS/P/IPHAS/DR2/halpha", credit="INT / IPHAS collaboration / CASU; Barentsen et al. (2014), MNRAS 444, 3230; CDS / CNRS / Université de Strasbourg", license="ODbL 1.0 (HiPS database); underlying observations public per ING policy; processed image reuse review required", rights="https://www.ing.iac.es/astronomy/observing/data_ownership.html", evidence="https://alasky.cds.unistra.fr/MocServer/query?ID=CDS%2FP%2FIPHAS%2FDR2%2Fhalpha&fmt=html&get=record", description="IPHAS DR2 H-alpha monochrome; trial cutout, publication rights pending", native_arcsec=None),
    "nsns": dict(hips="simg.de/P/NSNS/DR0_2/ohs8", credit="Stefan Ziegenbalg / Northern Sky Narrowband Survey DR0.2", license="CC BY-NC-SA 4.0", rights="https://www.simg.de/nebulae3/dr0_2/", evidence="https://alasky.cds.unistra.fr/MocServer/query?ID=simg.de%2FP%2FNSNS%2FDR0_2%2Fohs8&fmt=html&get=record", description="False color: [O III] red, H-alpha green, [S II] blue", native_arcsec=6.44),
    "vphas": dict(hips="CDS/P/VPHAS/DR4/Halpha", credit="VPHAS+ collaboration / ESO Science Archive / CDS", license="CC BY 4.0", rights="https://creativecommons.org/licenses/by/4.0/", evidence="https://alasky.cds.unistra.fr/MocServer/query?ID=CDS%2FP%2FVPHAS%2FDR4%2FHalpha&fmt=html&get=record", description="H-alpha monochrome; survey cutout", native_arcsec=None),
}
SIZE=640
MAX_REQUESTS=200
MAX_BYTES=8*1024*1024
LOCK=threading.Lock()
NEXT_REQUEST=0.0
STOP=threading.Event()

def candidates(t, noncommercial, iphas_only=False):
    # Conservative eligibility estimates, NOT verified MOC coverage.
    major=float(t.get("major") or 0)
    # Use ICRS coordinates, not identifiers: RP objects and suffixes are valid.
    a,d=map(math.radians,(t["ra"],t["dec"]))
    x,y,z=math.cos(d)*math.cos(a),math.cos(d)*math.sin(a),math.sin(d)
    gx=-.0548755604*x-.8734370902*y-.4838350155*z
    gy=.4941094279*x-.4448296300*y+.7469822445*z
    gz=-.8676661490*x-.1980763734*y+.4559837762*z
    l=math.degrees(math.atan2(gy,gx))%360
    b=math.degrees(math.asin(max(-1,min(1,gz))))
    if iphas_only:
        if 30<=l<=215 and abs(b)<=5:
            yield "iphas"
        return
    if noncommercial and t["dec"]>=-15 and major>=40:
        yield "nsns"
    if abs(b)<=5 and (l>=210 or l<=40):
        yield "vphas"

def request_url(t, source):
    fov=min(5.0,max(.012,float(t.get("major") or 100)*2.6/3600))
    q=dict(hips=SOURCES[source]["hips"],width=SIZE,height=SIZE,projection="TAN",
           ra=f'{t["ra"]:.7f}',dec=f'{t["dec"]:.7f}',fov=f"{fov:.6f}",coordsys="icrs",format="png")
    return ENDPOINT+"?"+urlencode(q),fov

def inspect(data):
    # Decoding and artifact checks are necessary but cannot prove nebula identity.
    with Image.open(io.BytesIO(data)) as im:
        if im.format!="PNG" or im.size!=(SIZE,SIZE):
            raise ValueError("unexpected image format or dimensions")
        im.load()
        a=np.asarray(im.convert("RGBA"))
    alpha=a[:,:,3]
    rgb=a[:,:,:3].astype(np.float32)
    lum=rgb.max(axis=2)
    valid=alpha>=250
    mid=np.s_[SIZE//4:3*SIZE//4,SIZE//4:3*SIZE//4]
    if valid.mean()<.95 or valid[mid].mean()<.99:
        raise ValueError("transparent or incomplete coverage")
    if np.ptp(lum)<3 or np.std(lum)<1:
        raise ValueError("blank or nearly constant image")
    # Large zero-valued patches may indicate absent survey coverage.
    if (lum==0).mean()>.75 or (lum[mid]==0).mean()>.85:
        raise ValueError("mostly zero-valued image or coverage gap")
    return dict(width=SIZE,height=SIZE,opaque_fraction=round(float(valid.mean()),4),
                std=round(float(lum.std()),3),zero_fraction=round(float((lum==0).mean()),4),
                sha256=hashlib.sha256(data).hexdigest())

def fetch(url):
    global NEXT_REQUEST
    with LOCK:
        if STOP.is_set(): raise RuntimeError("batch stopped after upstream failure")
        time.sleep(max(0,NEXT_REQUEST-time.monotonic()))
        if STOP.is_set(): raise RuntimeError("batch stopped after upstream failure")
        NEXT_REQUEST=time.monotonic()+1.5
    try:
        with requests.get(url,timeout=(8,25),stream=True,headers={"User-Agent":"PNmap-survey-review/1.0 (small manual batches)"}) as r:
            if r.status_code in (429,503):
                STOP.set()
                raise RuntimeError(f"upstream HTTP {r.status_code}; stop, respect Retry-After")
            r.raise_for_status()
            if not r.headers.get("Content-Type","").lower().startswith("image/png"):
                raise ValueError("non-PNG response")
            data=bytearray()
            for chunk in r.iter_content(65536):
                data.extend(chunk)
                if len(data)>MAX_BYTES: raise ValueError("response too large")
            return bytes(data)
    except (requests.ConnectionError,requests.Timeout):
        STOP.set()
        raise

def process(t,source,out,plan=False):
    url,fov=request_url(t,source)
    rec=dict(target=t,source=source,**SOURCES[source],url=url,fov_deg=fov,
             state="planned" if plan else "failed",review_required=True)
    if plan:return rec
    try:
        data=fetch(url)
        rec["quality"]=inspect(data)
        name=f'{int(t["id"])}-{source}.png'
        tmp=out/(name+".tmp")
        tmp.write_bytes(data);tmp.replace(out/name)
        rec.update(state="review_pending",image=name)
    except Exception as e:
        rec["error"]=str(e)[:400]
    return rec

def write_review(out,records):
    cards=[]
    for rec in records:
        if rec["state"]!="review_pending":continue
        t=rec["target"]; e=lambda x:html.escape(str(x),quote=True)
        cards.append(f'<article><h2>{e(t["name"])} | HASH {e(t["id"])}</h2>'
                     f'<img loading="lazy" src="{e(rec["image"])}" width="320" height="320">'
                     f'<p>PNG {e(t["png"])} · RA {e(t["ra"])} · Dec {e(t["dec"])} · {e(t["major"])} arcsec</p>'
                     f'<p>{e(rec["description"])} · FOV {rec["fov_deg"]*60:.2f} arcmin</p>'
                     f'<p>{e(rec["credit"])} · <a href="{e(rec["rights"])}">{e(rec["license"])}</a> · '
                     f'<a href="{e(rec["evidence"])}">metadata</a> · <a href="{e(rec["url"])}">request</a></p></article>')
    (out/"review.html").write_text('<!doctype html><meta charset="utf-8"><title>PNmap review pending</title>'
        '<style>body{font:16px system-ui;background:#181818;color:#eee}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:12px}article{border:1px solid #555;padding:12px}a{color:#9ce}img{max-width:100%;height:auto}</style>'
        '<h1>Review pending — NOT approved</h1><p>Confirm nebula morphology, coverage, identity and rights. Never count a field of stars as a registered portrait.</p><main>'
        +"".join(cards)+"</main>",encoding="utf-8")


def write_contact_sheets(out,records):
    # Contact sheets are review aids only; unchanged PNG files remain authoritative.
    from PIL import ImageDraw, ImageFont
    pending=[r for r in records if r["state"]=="review_pending"]
    for old in out.glob("contact-*.jpg"):
        old.unlink()
    font=ImageFont.load_default(size=16)
    side=320
    for start in range(0,len(pending),9):
        group=pending[start:start+9]
        sheet=Image.new("RGB",(3*side,math.ceil(len(group)/3)*(side+45)),(20,20,20))
        draw=ImageDraw.Draw(sheet)
        for i,r in enumerate(group):
            x=(i%3)*side;y=(i//3)*(side+45)
            with Image.open(out/r["image"]) as im:
                tile=im.convert("RGB").resize((side,side),Image.Resampling.LANCZOS)
            sheet.paste(tile,(x,y+45))
            t=r["target"]
            draw.text((x+4,y+3),f'{t["id"]} | {t["name"]}'[:42],fill="white",font=font)
            draw.text((x+4,y+23),f'{r["source"]} | {t["major"]} arcsec',fill="#cccccc",font=font)
        sheet.save(out/f"contact-{start//9+1:02d}.jpg",quality=94,subsampling=0)

def select_jobs(jobs, offset, limit, extra_offsets=()):
    # Select exact offsets in the frozen source queue. Extras come first for priority targets.
    if offset < 0 or limit < 1 or limit + len(extra_offsets) > MAX_REQUESTS:
        raise ValueError("total request limit must be between 1 and 200")
    if offset + limit > len(jobs) or any(i < 0 or i >= len(jobs) for i in extra_offsets):
        raise ValueError("offset outside frozen source queue")
    indices = list(extra_offsets) + list(range(offset, offset + limit))
    if len(set(indices)) != len(indices):
        raise ValueError("duplicate offsets")
    return [jobs[i] for i in indices]


def write_candidate_profiles(out, records):
    # Exact source metadata and verified byte hash, not approval.
    profiles = {}
    for r in records:
        if r["state"] != "review_pending":
            continue
        t = r["target"]
        if r["source"] == "vphas":
            credit = ("VPHAS+ collaboration / ESO Science Archive Facility (DOI 10.18727/archive/65)"
                      " · CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)"
                      " · CDS / CNRS / Université de Strasbourg HiPS (ODbL 1.0; "
                      + r["evidence"] + ") · TAN cutout, no additional processing")
        else:
            credit = r["credit"] + " · " + r["license"] + " (" + r["rights"] + ")"
        side = r["fov_deg"] * 60
        profiles[str(t["id"]) + ":" + r["source"]] = {
            "review_required": True,
            "id": t["id"], "source": r["source"], "image": r["image"],
            "major_arcsec": t["major"], "png": t["png"],
            "profile": {"size": SIZE, "surveys": ["release"], "limited": True, "releases": [{
                "label": t["name"] + " · " + r["description"] + " · 640×640",
                "credit": credit, "source": r["evidence"], "url": r["url"],
                "field": f"{side:.2f}′ × {side:.2f}′",
                "surveyGenerated": True, "reviewedSha256": r["quality"]["sha256"]
            }]}
        }
    (out / "candidate-profiles.json").write_text(json.dumps({
        "status": "PENDING_MANUAL_REVIEW_NOT_APPROVED", "candidates": profiles
    }, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--queue",type=Path,default=ROOT/"survey-cutout-queue.json")
    ap.add_argument("--out",type=Path,default=ROOT/"local-survey-review")
    ap.add_argument("--limit",type=int,default=10,help="Maximum number of source requests")
    ap.add_argument("--workers",type=int,choices=[1,2,3],default=2)
    ap.add_argument("--offset",type=int,default=0,help="Start index in deterministic source-request queue; keep source flags unchanged across shards")
    ap.add_argument("--extra-offset", type=int, action="append", default=[], help="Additional individual frozen-queue offsets, within total limit")
    ap.add_argument("--plan",action="store_true",help="No network requests")
    ap.add_argument("--noncommercial",action="store_true",help="Enable NSNS only if noncommercial and share-alike conditions can be met")
    ap.add_argument("--iphas-only",action="store_true",help="Explicit IPHAS trial only; results not approved for publication")
    ap.add_argument("--retry-failed",action="store_true")
    args=ap.parse_args()
    if not 1<=args.limit<=MAX_REQUESTS:ap.error("limit must be between 1 and 200")
    if args.offset<0:ap.error("offset must be nonnegative")
    if args.iphas_only and (args.noncommercial or args.limit+len(args.extra_offset)>12):ap.error("IPHAS trial is limited to 12 requests and cannot be mixed with NSNS")
    args.out.mkdir(parents=True,exist_ok=True)
    path=args.out/"results.json"
    previous=json.loads(path.read_text()) if path.exists() else []
    done={(r["target"]["id"],r["source"]) for r in previous if r["state"]=="review_pending" or (r["state"]=="failed" and not args.retry_failed)}
    q=json.loads(args.queue.read_text())["targets"]
    jobs=[];seen=set()
    for t in q:
        for source in candidates(t,args.noncommercial,args.iphas_only):
            key=(t["id"],source)
            if key in seen:continue
            seen.add(key);jobs.append((t,source))
    try:
        jobs = select_jobs(jobs, args.offset, args.limit, args.extra_offset)
    except ValueError as e:
        ap.error(str(e))
    jobs=[(t,source) for t,source in jobs if (t["id"],source) not in done]
    start=time.monotonic()
    if args.plan:
        records=[process(t,s,args.out,True) for t,s in jobs]
        (args.out/"plan.json").write_text(json.dumps(records,ensure_ascii=False,indent=2))
    else:
        records=[]
        # Submit in small waves so a server failure prevents the rest of the batch.
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
            for i in range(0,len(jobs),args.workers):
                if STOP.is_set():break
                records.extend(pool.map(lambda ts:process(*ts,args.out),jobs[i:i+args.workers]))
                latest={(r["target"]["id"],r["source"]):r for r in previous+records}
                tmp=path.with_suffix(".tmp")
                tmp.write_text(json.dumps(list(latest.values()),ensure_ascii=False,indent=2))
                tmp.replace(path)
        latest={(r["target"]["id"],r["source"]):r for r in previous+records}
        write_review(args.out,list(latest.values()))
        write_contact_sheets(args.out,list(latest.values()))
        write_candidate_profiles(args.out,list(latest.values()))
    print(json.dumps(dict(planned=len(jobs),processed=len(records),
         review_pending=sum(r["state"]=="review_pending" for r in records),
         failed=sum(r["state"]=="failed" for r in records),
         elapsed_seconds=round(time.monotonic()-start,2),stopped=STOP.is_set())))

if __name__=="__main__":
    main()
