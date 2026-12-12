#!/usr/bin/env python3
"""Bounded review-only pilot using links actually present in the MDW DR1 image table.
No publishing; image reuse terms must be verified independently.
"""
import hashlib, json, math, re, sys, time
from pathlib import Path
from urllib.parse import urljoin, urlparse
import requests
from bs4 import BeautifulSoup
import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from astropy.coordinates import SkyCoord
from astropy import units as u
from reproject import reproject_interp
from PIL import Image, ImageDraw

OUT=Path(sys.argv[1]); OUT.mkdir(parents=True,exist_ok=True)
PAGE="https://mdw.astro.columbia.edu/dr1_images.html"
MAX=128*1024**2
TARGETS=[
 (720,"TK 1",126.77313,31.50236,2360),
 (691,"Abell 28",130.39819,58.23012,330),
 (33562,"MoMiJi 1",19.18608,60.01464,300),
]
def dump(n,x): (OUT/n).write_text(json.dumps(x,ensure_ascii=False,indent=2)+"\n")
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
s=requests.Session(); s.headers["User-Agent"]="PNmap bounded astronomical data review"
def get(url,**kw):
    time.sleep(1.5)
    r=s.get(url,timeout=(15,90),**kw)
    r.raise_for_status(); return r
def permitted(url):
    p=urlparse(url)
    return p.scheme=="https" and p.hostname=="mdw.astro.columbia.edu"
results=[]; images=[]
try:
    with get(PAGE,stream=True) as r:
        data=b""
        for chunk in r.iter_content(65536):
            data+=chunk
            if len(data)>16*1024**2: raise ValueError("HTML limit")
    (OUT/"dr1_images.html").write_bytes(data)
    soup=BeautifulSoup(data,"html.parser")
    fields=[]
    for row in soup.select("tr"):
        cells=row.find_all("td")
        texts=[c.get_text(" ",strip=True) for c in cells]
        for i in range(len(texts)-2):
            if not re.fullmatch(r"\d{4}",texts[i]): continue
            try:
                ra=float(texts[i+1].replace("h","").strip())*15
                dec=float(texts[i+2].replace("°","").strip())
            except ValueError: continue
            links=[{"text":a.get_text(" ",strip=True),"url":urljoin(PAGE,a["href"])} for a in row.select("a[href]")]
            fields.append({"field":texts[i],"ra":ra,"dec":dec,"links":links}); break
    dump("fields.json",fields)
    if not fields: raise ValueError("no field table rows parsed")
    coords=SkyCoord([f["ra"] for f in fields]*u.deg,[f["dec"] for f in fields]*u.deg)
    cache={}
    for ident,name,ra,dec,major in TARGETS:
        rec={"id":ident,"name":name,"ra":ra,"dec":dec,"major":major,"state":"not_approved","source":PAGE}
        try:
            sep=SkyCoord(ra*u.deg,dec*u.deg).separation(coords).deg
            f=fields[int(np.argmin(sep))]
            rec.update(field=f["field"],fieldDistance=float(min(sep)),links=f["links"])
            if min(sep)>1.4: raise ValueError("nearest field too distant")
            links=[l["url"] for l in f["links"] if l["text"].casefold()=="calibrated" and permitted(l["url"])]
            if not links: raise ValueError("no exact calibrated link")
            url=links[0]; rec["url"]=url
            if url not in cache:
                p=OUT/f'{f["field"]}-calibrated.fits.gz'
                with get(url,stream=True,allow_redirects=False) as r:
                    if r.status_code!=200: raise ValueError(f"HTTP {r.status_code}; redirects not followed")
                    if int(r.headers.get("Content-Length","0"))>MAX: raise ValueError("file exceeds 128 MiB")
                    n=0
                    with p.open("wb") as out:
                        for chunk in r.iter_content(1024*1024):
                            n+=len(chunk)
                            if n>MAX:
                                out.close();p.unlink(missing_ok=True);raise ValueError("file exceeds 128 MiB")
                            out.write(chunk)
                with p.open("rb") as fh: magic=fh.read(10)
                if magic.startswith(b"SIMPLE"):
                    q=p.with_suffix("");p.rename(q);p=q
                elif not magic.startswith(b"\x1f\x8b"): raise ValueError("not FITS/gzip")
                cache[url]=p
            p=cache[url]; rec["file"]=p.name;rec["fileSha256"]=sha(p)
            with fits.open(p,memmap=False) as hdul:
                h=next(h for h in hdul if h.header.get("NAXIS")==2)
                src=WCS(h.header).celestial
                fov=major*2.5
                dst=WCS(naxis=2);dst.wcs.crpix=[256.5,256.5];dst.wcs.cdelt=[-fov/3600/512,fov/3600/512];dst.wcs.crval=[ra,dec];dst.wcs.ctype=["RA---TAN","DEC--TAN"]
                b,fp=reproject_interp((h.data,src),dst,shape_out=(512,512))
            good=np.isfinite(b)&(fp>0);rec["coverage"]=float(good.mean())
            if good.mean()<.95 or not good[256,256]:raise ValueError("insufficient WCS coverage")
            lo,hi=np.percentile(b[good],[10,99.7])
            if hi<=lo:raise ValueError("flat data")
            v=np.arcsinh(8*np.clip((b-lo)/(hi-lo),0,1))/np.arcsinh(8)
            v[~good]=0
            fn=OUT/f"{ident}.jpg";Image.fromarray(np.uint8(v*255)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(fn,quality=95)
            rec.update(state="review_pending",image=fn.name,sha256=sha(fn),fovArcsec=fov,display="H-alpha grayscale, asinh, north up")
            images.append((ident,name,fn))
        except (ValueError,StopIteration,OSError) as e:rec["error"]=str(e)
        except requests.RequestException as e:rec.update(error=str(e),stopped=True)
        results.append(rec);dump("results.json",results)
        if rec.get("stopped"):break
except Exception as e:
    dump("error.json",{"error":f"{type(e).__name__}: {e}"})
if images:
    sheet=Image.new("RGB",(512*len(images),540),"#222222");d=ImageDraw.Draw(sheet)
    for i,(ident,name,fn) in enumerate(images):
        with Image.open(fn) as im:sheet.paste(im.convert("RGB"),(i*512,28))
        d.text((i*512+4,4),f"{ident} {name}",fill="white")
    sheet.save(OUT/"review.jpg",quality=90)
dump("summary.json",{"planned":len(TARGETS),"processed":len(results),"images":len(images),"rights":"unverified; do not publish"})
