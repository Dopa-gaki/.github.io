#!/usr/bin/env python3
"""Bounded public Spitzer SEIP pilot. Outputs review images, never publishes."""
import hashlib, io, json, math, re, sys, time
from pathlib import Path
from urllib.parse import urlparse
import numpy as np
import requests
from astropy.io import fits, votable
from astropy.wcs import WCS
from astropy.coordinates import SkyCoord
import astropy.units as u
from reproject import reproject_interp
from PIL import Image, ImageDraw

root = Path("pnmap-pn-image-audit")
plan = json.loads((root / "spitzer-seip-pilot-plan-20261213.json").read_text())
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
base = "https://irsa.ipac.caltech.edu/SIA"
rights = "https://irsa.ipac.caltech.edu/data_use_terms.html"
cap = 64 * 1024 * 1024
s = requests.Session()
s.headers["User-Agent"] = "PNmap bounded public SEIP image review"
class Stop(Exception): pass
def get(url, params=None, limit=cap):
    if urlparse(url).hostname != "irsa.ipac.caltech.edu":
        raise ValueError("unexpected host")
    time.sleep(1.5)
    try:
        with s.get(url, params=params, timeout=(15,90), stream=True) as r:
            if r.status_code in (429,503): raise Stop("upstream " + str(r.status_code))
            r.raise_for_status()
            if int(r.headers.get("Content-Length", 0)) > limit: raise ValueError("byte limit")
            data = bytearray()
            for chunk in r.iter_content(65536):
                data.extend(chunk)
                if len(data)>limit: raise ValueError("byte limit")
            return bytes(data)
    except (requests.Timeout, requests.ConnectionError) as e:
        raise Stop(str(e)) from e
def write(name, obj):
    (out/name).write_text(json.dumps(obj, ensure_ascii=False, indent=2)+"\n")
def asstr(v):
    return v.decode() if isinstance(v, bytes) else str(v)
def stretch(a):
    vals = a[np.isfinite(a)]
    if not len(vals): raise ValueError("no finite pixels")
    lo, hi = np.percentile(vals, [10,99.7])
    if not hi>lo: raise ValueError("flat image")
    return np.arcsinh(8*np.clip((a-lo)/(hi-lo),0,1))/np.arcsinh(8)
results=[]; images=[]
retry_ids = {2829, 2449, 3064, 4349}  # actual SIA responses: complete IRAC triplets <=64 MiB per band
for t in [t for t in plan["targets"] if t["id"] in retry_ids]:
    ident=t["id"]
    rec={"target":t,"rights":rights,"datasetDOI":"10.26131/IRSA433","state":"not_approved"}
    try:
        xml=get(base, {"COLLECTION":"spitzer_seip","POS":f"CIRCLE {t['ra']} {t['dec']} 0.003"}, 8*1024*1024)
        (out/f"{ident}.xml").write_bytes(xml)
        table=votable.parse_single_table(io.BytesIO(xml)).to_table(use_names_over_ids=True)
        groups={}
        for row in table:
            url=asstr(row["access_url"])
            m=re.fullmatch(r"(https://irsa\.ipac\.caltech\.edu/.+?)\.IRAC\.([1-4])\.median_mosaic\.fits",url)
            if not m: continue
            if np.ma.is_masked(row["access_estsize"]) or int(row["access_estsize"])*1024>cap: continue
            groups.setdefault(m[1],{})[int(m[2])]=url
        rec["metadataRows"]=len(table)
        rec["eligibleTriplets"]=sum({1,2,4}<=set(g) for g in groups.values())
        choices=[g for g in groups.values() if {1,2,4}<=set(g)]
        if not choices: raise ValueError("no same-mosaic IRAC 1/2/4 science triplet within cap")
        fov=max(60,t["major"]*2.5)
        w=WCS(naxis=2); w.wcs.crpix=[256.5,256.5]
        w.wcs.cdelt=[-fov/3600/512,fov/3600/512]
        w.wcs.crval=[t["ra"],t["dec"]]; w.wcs.ctype=["RA---TAN","DEC--TAN"]
        bands=[]; coverage=[]; provenance=[]
        for ch in (4,2,1):
            url=choices[0][ch]
            raw=get(url)
            with fits.open(io.BytesIO(raw),memmap=False) as hdul:
                h=next(h for h in hdul if h.data is not None and h.data.ndim==2)
                src=WCS(h.header).celestial
                x,y=src.world_to_pixel(SkyCoord(t["ra"]*u.deg,t["dec"]*u.deg))
                if not (0<=x<h.data.shape[1] and 0<=y<h.data.shape[0]): raise ValueError("source WCS center outside image")
                a,fp=reproject_interp((h.data,src),w,shape_out=(512,512))
                valid=np.isfinite(a)&(fp>0)
                if valid.mean()<0.95 or not valid[256,256]: raise ValueError("incomplete WCS coverage")
                bands.append(stretch(np.where(valid,a,np.nan))); coverage.append(valid)
                provenance.append({"channel":ch,"url":url,"sha256":hashlib.sha256(raw).hexdigest(),"coverage":float(valid.mean())})
        mask=np.logical_and.reduce(coverage)
        rgb=np.uint8(np.clip(np.nan_to_num(np.stack(bands,axis=-1)),0,1)*255)
        rgb[~mask]=0
        fn=f"{ident}.jpg"; Image.fromarray(rgb).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/fn,quality=95)
        rec.update(state="review_pending",image=fn,sha256=hashlib.sha256((out/fn).read_bytes()).hexdigest(),bands=provenance,fovArcsec=fov,display="IRAC 8.0/4.5/3.6 micron RGB; independent per-band asinh stretch; north up, east left; reprojected WCS")
        images.append((ident,t["name"],fn))
    except Stop as e: rec.update(error=str(e),stopped=True)
    except Exception as e: rec["error"]=str(e)
    results.append(rec);write("results.json",results)
    if rec.get("stopped"): break
if images:
    sheet=Image.new("RGB",(1024,math.ceil(len(images)/4)*282),"#111111"); draw=ImageDraw.Draw(sheet)
    for i,(ident,name,fn) in enumerate(images):
        x,y=i%4*256,i//4*282
        with Image.open(out/fn) as im:
            im.thumbnail((256,256));sheet.paste(im,(x,y+26))
        draw.text((x+3,y+3),f"{ident} {name}",fill="white")
    sheet.save(out/"review.jpg",quality=92)
write("summary.json",{"planned":len(retry_ids),"processed":len(results),"images":len(images),"stopped":any(r.get("stopped") for r in results)})
