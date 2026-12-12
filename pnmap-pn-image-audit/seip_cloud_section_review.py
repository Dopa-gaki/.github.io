#!/usr/bin/env python3
"""Review-only cloud FITS section pilot; chosen from prior SIA footprint polygons.
No publication. Prior full-download choices were poorly centered.
"""
import hashlib, json, math, sys, time
from pathlib import Path
import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from reproject import reproject_interp
from PIL import Image, ImageDraw

OUT=Path(sys.argv[1]); OUT.mkdir(parents=True,exist_ok=True)
BUCKET="nasa-irsa-spitzer"
PREFIX="spitzer/seip/seip_science/images/3/0002/30002561"
RIGHTS="https://irsa.ipac.caltech.edu/data_use_terms.html"
# ID, name, PNG, ICRS RA/Dec, major arcsec, directory, mosaic.
# All chosen IRAC 1/2/4 nominal polygons cover the entire 2.5-major square.
TARGETS=[
 (2815,"PHR J1408-6106","312.1+00.3",212.22158,-61.10454,307,4,29464),
 (2829,"PHR J1432-6138","314.5-01.0",218.03833,-61.64669,265,6,27306),
 (3064,"PHR J1724-3859","349.1-01.7",261.1279,-38.99553,152,3,26653),
 (4349,"Te 1","063.9-01.2",299.34288,26.65228,146,4,26804),
 (2449,"PHR J1844-0517","027.4-00.9",281.22721,-5.29211,128,1,26731),
]
def savejson(name,value):
    (OUT/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n")
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def stretch(a,good):
    v=a[good]
    lo,hi=np.percentile(v,[10,99.7])
    if not hi>lo: raise ValueError("flat image")
    return np.arcsinh(8*np.clip((a-lo)/(hi-lo),0,1))/np.arcsinh(8)

results=[]; images=[]
for ident,name,png,ra,dec,major,d,mosaic in TARGETS:
    rec={"id":ident,"name":name,"png":png,"ra":ra,"dec":dec,"major":major,
         "mosaic":mosaic,"rights":RIGHTS,"state":"not_approved","bands":[]}
    try:
        fov=major*2.5
        dst=WCS(naxis=2); dst.wcs.crpix=[256.5,256.5]
        dst.wcs.cdelt=[-fov/3600/512,fov/3600/512]
        dst.wcs.crval=[ra,dec]; dst.wcs.ctype=["RA---TAN","DEC--TAN"]
        # Sample boundary as well as center; margins for interpolation.
        t=np.linspace(-0.5,511.5,17)
        x=np.r_[t,t,np.full(17,-.5),np.full(17,511.5),255.5]
        y=np.r_[np.full(17,-.5),np.full(17,511.5),t,t,255.5]
        sky=dst.pixel_to_world(x,y)
        planes=[]; masks=[]
        for ch in (4,2,1):
            key=f"{PREFIX}/{d}/30002561-{mosaic}/30002561.30002561-{mosaic}.IRAC.{ch}.median_mosaic.fits"
            uri=f"s3://{BUCKET}/{key}"
            time.sleep(1.5)
            with fits.open(uri,use_fsspec=True, fsspec_kwargs={"anon":True,"default_block_size":1048576,"config_kwargs":{"connect_timeout":15,"read_timeout":60,"retries":{"max_attempts":0}}},memmap=False) as hdul:
                h=next(h for h in hdul if h.header.get("NAXIS")==2)
                nx,ny=int(h.header["NAXIS1"]),int(h.header["NAXIS2"])
                src=WCS(h.header).celestial
                sx,sy=src.world_to_pixel(sky)
                if not np.all(np.isfinite(sx)) or not np.all(np.isfinite(sy)):
                    raise ValueError("nonfinite source WCS")
                x0=max(0,math.floor(sx.min())-4); x1=min(nx,math.ceil(sx.max())+5)
                y0=max(0,math.floor(sy.min())-4); y1=min(ny,math.ceil(sy.max())+5)
                if not (0<x1-x0<=2048 and 0<y1-y0<=2048):
                    raise ValueError("section outside bounded dimensions")
                # section, not .data, avoids pulling the entire remote FITS.
                a=np.asarray(h.section[y0:y1,x0:x1],dtype=np.float32)
                sw=src.slice((slice(y0,y1),slice(x0,x1)))
                if a.shape!=(y1-y0,x1-x0):
                    raise ValueError("section shape mismatch")
                header=sw.to_header()
                for k in ("BUNIT","TELESCOP","INSTRUME","FILTER","ORIGIN"):
                    if k in h.header: header[k]=h.header[k]
                header.add_history("PNmap section from "+uri)
                p=OUT/f"{ident}-irac{ch}.fits"
                fits.PrimaryHDU(a,header=header).writeto(p,overwrite=True)
                b,fp=reproject_interp((a,sw),dst,shape_out=(512,512))
                valid=np.isfinite(b)&(fp>0)
                frac=float(valid.mean())
                rec["bands"].append({"channel":ch,"s3":uri,"bounds":[x0,x1,y0,y1],"section":p.name,"sectionSha256":digest(p),"coverage":frac})
                if frac<0.95 or not valid[256,256]:
                    raise ValueError("incomplete WCS coverage")
                masks.append(valid); planes.append(stretch(b,valid))
        good=np.logical_and.reduce(masks)
        rec["jointCoverage"]=float(good.mean())
        if good.mean()<0.95: raise ValueError("incomplete joint WCS coverage")
        rgb=np.uint8(np.clip(np.nan_to_num(np.stack(planes,axis=-1)),0,1)*255); rgb[~good]=0
        fn=OUT/f"{ident}.jpg"; Image.fromarray(rgb).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(fn,quality=95)
        rec.update(state="review_pending",image=fn.name,sha256=digest(fn),fovArcsec=fov,display="IRAC 8.0/4.5/3.6 micron RGB, independent asinh stretches, north up east left")
        images.append((ident,name,fn))
    except ValueError as e:
        rec["error"]=str(e)
    except Exception as e:
        rec.update(error=f"{type(e).__name__}: {e}",stopped=True)
    results.append(rec); savejson("results.json",results)
    if rec.get("stopped"): break
if images:
    sheet=Image.new("RGB",(1024,math.ceil(len(images)/4)*282),"#111111"); draw=ImageDraw.Draw(sheet)
    for i,(ident,name,fn) in enumerate(images):
        x,y=i%4*256,i//4*282
        with Image.open(fn) as im:
            im.thumbnail((256,256)); sheet.paste(im,(x,y+26))
        draw.text((x+3,y+3),f"{ident} {name}",fill="white")
    sheet.save(OUT/"review.jpg",quality=92)
savejson("summary.json",{"planned":len(TARGETS),"processed":len(results),"images":len(images),"stopped":any(r.get("stopped") for r in results)})
