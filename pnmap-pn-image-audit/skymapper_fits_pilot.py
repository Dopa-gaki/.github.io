#!/usr/bin/env python3
"""Research-only SkyMapper three-band image pilot. No public image registration."""
import io,json,math,sys,time,hashlib
from pathlib import Path
from urllib.parse import urlparse
import requests,numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from reproject import reproject_interp
from PIL import Image,ImageDraw
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
plan=json.loads(Path("pnmap-pn-image-audit/skymapper-dr4-fits-pilot-plan-20261213.json").read_text())
assert len(plan["targets"])==3
s=requests.Session();s.headers["User-Agent"]="PNmap bounded SkyMapper public data research review"
base="https://api.skymapper.nci.org.au/public/siap/dr4/get_image"
def download(t,band,fmt):
    time.sleep(1.5)
    params={"image":t["images"][band],"format":fmt,"pos":f'{t["ra"]},{t["dec"]}',"size":f'{t["fovDeg"]},{t["fovDeg"]}'}
    with s.get(base,params=params,stream=True,timeout=(10,60)) as r:
        if r.status_code in (429,503):raise RuntimeError("upstream stop "+str(r.status_code))
        r.raise_for_status()
        if urlparse(r.url).hostname!="api.skymapper.nci.org.au" or urlparse(r.url).scheme!="https":raise RuntimeError("unexpected redirect")
        data=bytearray()
        for chunk in r.iter_content(65536):
            data.extend(chunk)
            if len(data)>24*1024*1024:raise ValueError("24 MiB cap")
        url=r.url
    name=f'{t["hashId"]}-{band}-{fmt}.fits';(out/name).write_bytes(data)
    return bytes(data),{"url":url,"file":name,"sha256":hashlib.sha256(data).hexdigest(),"bytes":len(data)}
def plane(data):
    with fits.open(io.BytesIO(data),memmap=False) as hd:
        for h in hd:
            if h.data is not None and h.data.ndim==2:
                a=np.asarray(h.data,dtype=float)
                if max(a.shape)>2048:raise ValueError("dimension cap")
                w=WCS(h.header).celestial
                if not w.has_celestial:raise ValueError("missing celestial WCS")
                return a,w
    raise ValueError("no 2D image")
def write(name,o):
    (out/name).write_text(json.dumps(o,indent=2,allow_nan=False)+"\n")
results=[];ims=[];start=time.monotonic()
for t in plan["targets"]:
    rec={"id":t["hashId"],"target":t,"state":"review_pending_not_approved","bands":{}}
    try:
        n=min(1024,max(192,math.ceil(t["fovDeg"]*3600/0.5)))
        w=WCS(naxis=2);w.wcs.crpix=[(n+1)/2,(n+1)/2];w.wcs.cdelt=[-t["fovDeg"]/n,t["fovDeg"]/n];w.wcs.crval=[t["ra"],t["dec"]];w.wcs.ctype=["RA---TAN","DEC--TAN"]
        bands={};valid={}
        for b in "gri":
            raw,prov=download(t,b,"fits");mask,mp=download(t,b,"mask")
            rec["bands"][b]={"science":prov,"mask":mp}
            a,aw=plane(raw);m,mw=plane(mask)
            if a.shape!=m.shape:raise ValueError("mask shape mismatch")
            corners=np.array([[0,0],[a.shape[1]-1,a.shape[0]-1],[(a.shape[1]-1)/2,(a.shape[0]-1)/2]])
            world=aw.all_pix2world(corners,0);pix=mw.all_world2pix(world,0)
            if not np.isfinite(pix).all() or np.max(np.abs(pix-corners))>0.1:raise ValueError("mask WCS mismatch")
            center=aw.all_world2pix([[t["ra"],t["dec"]]],0)[0]
            if not np.isfinite(center).all() or not (0<=center[0]<a.shape[1] and 0<=center[1]<a.shape[0]):raise ValueError("target outside input")
            # Conservative: reject all nonzero mask flags and nonfinite input.
            good=np.isfinite(a)&np.isfinite(m)&(m==0)
            ar,fp=reproject_interp((np.where(good,a,np.nan),aw),w,shape_out=(n,n),order="bilinear")
            ok=np.isfinite(ar)&(fp>0.99)
            rec["bands"][b]["validFraction"]=float(ok.mean())
            if ok.mean()<0.95:raise ValueError("individual valid coverage <95%")
            valid[b]=ok;bands[b]=ar
        common=valid["g"]&valid["r"]&valid["i"]
        rec["commonFraction"]=float(common.mean())
        if common.mean()<0.95:raise ValueError("common coverage <95%")
        # Independent percentile stretches, visualization only, not calibrated color.
        rgb=[]
        for b in "irg":
            a=bands[b];lo,hi=np.percentile(a[common],[20,99.7])
            if not np.isfinite([lo,hi]).all() or hi<=lo:raise ValueError("invalid dynamic range")
            v=np.zeros_like(a);v[common]=np.arcsinh(8*np.maximum(0,np.minimum(1,(a[common]-lo)/(hi-lo))))/np.arcsinh(8)
            rgb.append(v)
        im=Image.fromarray(np.uint8(np.stack(rgb,axis=-1)[::-1]*255))
        im.thumbnail((640,640));name=f'{t["hashId"]}.jpg';im.save(out/name,quality=94)
        rec.update(image=name,sha256=hashlib.sha256((out/name).read_bytes()).hexdigest(),dimensions=list(im.size),state="image_pending_human_review")
        ims.append((t,name))
    except (requests.ConnectionError,requests.Timeout,RuntimeError) as e:rec.update(error=str(e),stopped=True)
    except Exception as e:rec["error"]=str(e)
    results.append(rec);write("results.json",results)
    if rec.get("stopped"):break
if ims:
    sheet=Image.new("RGB",(320*len(ims),350),"#111111");d=ImageDraw.Draw(sheet)
    for j,(t,name) in enumerate(ims):
        im=Image.open(out/name);im.thumbnail((320,320));sheet.paste(im,(j*320,30));d.text((j*320+5,5),f'{t["hashId"]} {t["name"]}',fill="white")
    sheet.save(out/"review.jpg",quality=94)
write("summary.json",{"planned":len(plan["targets"]),"processed":len(results),"images":len(ims),"stopped":any(x.get("stopped") for x in results),"elapsedSeconds":round(time.monotonic()-start,1)})
