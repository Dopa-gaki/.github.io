#!/usr/bin/env python3
"""DeMCELS/SMASH research-only SIA pilot; no automatic publication."""
import io,json,math,pathlib,time,re,hashlib
from urllib.parse import urlencode,urlparse
import requests,numpy as np
from astropy.io import votable,fits
from astropy.wcs import WCS
from astropy.coordinates import SkyCoord
import astropy.units as u
from astropy.nddata import Cutout2D
from PIL import Image
root=pathlib.Path(__file__).resolve().parent
plan=json.loads((root/'demcels-sia-pilot-20261221.json').read_text())
out=pathlib.Path('review');out.mkdir(exist_ok=True)
last=0.;stopped=False
def fetch(url,cap):
    global last,stopped
    host=urlparse(url).hostname or ''
    if urlparse(url).scheme not in ('http','https') or not (host=='noirlab.edu' or host.endswith('.noirlab.edu') or host.endswith('.noao.edu')):raise ValueError('Non NOIRLab public URL')
    if urlparse(url).scheme=='http':url='https:'+url[5:]
    if stopped:raise RuntimeError('Upstream stopped')
    time.sleep(max(0,last+1.5-time.monotonic()));last=time.monotonic()
    try:
        with requests.get(url,timeout=(10,45),stream=True,headers={'User-Agent':'PNmap-research-review/1.0 (small public data pilot)'}) as r:
            if r.status_code in (429,503):stopped=True
            r.raise_for_status()
            finalhost=urlparse(r.url).hostname or ''
            if not (finalhost.endswith('.noirlab.edu') or finalhost.endswith('.noao.edu')):raise ValueError('Unexpected redirect')
            data=bytearray()
            for c in r.iter_content(65536):
                data.extend(c)
                if len(data)>cap:raise ValueError('Size limit')
            return bytes(data)
    except (requests.ConnectionError,requests.Timeout):
        stopped=True;raise
def s(v):
    return v.decode(errors='replace') if isinstance(v,bytes) else str(v)
def band(row):
    x=row.get('obs_bandpass','').lower()
    if re.search(r'halpha|h.alpha|h-alpha|n662|h\s*a\b|^ha$',x):return 'ha'
    if re.search(r'sii|s.ii|n673|n671|^s2$',x):return 'sii'
    if x.strip().startswith('r'):return 'r'
    return ''
def save():
    (out/'results.json').write_text(json.dumps(records,indent=2,ensure_ascii=False))
records=[]
for t in plan['targets']:
    if stopped:break
    # SIA requires RA-coordinate box width corrected for declination.
    fov=30/3600
    url=plan['sia']+'?'+urlencode(dict(POS=f"{t['ra']},{t['dec']}",SIZE=f"{fov/math.cos(math.radians(t['dec']))},{fov}",FORMAT='image/fits',VERB=2))
    rec=dict(target=t,siaUrl=url,status='failed',bands={})
    records.append(rec)
    try:
        raw=fetch(url,6*1024*1024);(out/f"{t['id']}.xml").write_bytes(raw)
        tab=votable.parse_single_table(io.BytesIO(raw)).to_table(use_names_over_ids=True)
        rows=[{str(k):s(row[k]) for k in tab.colnames} for row in tab]
        (out/f"{t['id']}-rows.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2))
        rec.update(status='metadata',columns=tab.colnames,rows=len(rows))
        if not rows:save();continue
        candidates=[r for r in rows if r.get('access_url') and r.get('prodtype','image').lower()=='image' and str(r.get('proctype','stack')).lower()=='stack']
        for key in ['ha','sii']:
            group=[r for r in candidates if band(r)==key]
            if not group:continue
            # Prefer a continuum-subtracted science image if explicit in returned metadata.
            group.sort(key=lambda r: not bool(re.search(r'continuum.sub|contsub|subtracted',json.dumps(r).lower())))
            row=group[0]
            br=dict(url=row['access_url'],metadata=row,status='failed')
            rec['bands'][key]=br
            try:
                data=fetch(br['url'],8*1024*1024)
                name=f"{t['id']}-{key}.fits";(out/name).write_bytes(data)
                with fits.open(io.BytesIO(data)) as hdus:
                    hdu=next(h for h in hdus if h.data is not None and h.data.ndim==2)
                    im=np.array(hdu.data,dtype=float);w=WCS(hdu.header).celestial
                    c=SkyCoord(t['ra']*u.deg,t['dec']*u.deg)
                    x,y=w.world_to_pixel(c)
                    if not (0<=x<im.shape[1] and 0<=y<im.shape[0]):raise ValueError('Target not in cutout WCS')
                    cut=Cutout2D(im,c,30*u.arcsec,wcs=w,mode='strict')
                    vals=cut.data[np.isfinite(cut.data)]
                    if len(vals)<.95*cut.data.size or len(vals)<20:raise ValueError('Incomplete finite coverage')
                    lo,hi=np.percentile(vals,[10,99.99]);hi=max(hi,lo+1e-10)
                    z=np.clip((cut.data-lo)/(hi-lo),0,1)
                    z=np.arcsinh(12*z)/np.arcsinh(12)
                    img=Image.fromarray(np.uint8(np.nan_to_num(z[::-1])*255)).resize((320,320),Image.Resampling.NEAREST)
                    png=f"{t['id']}-{key}.png";img.save(out/png)
                    br.update(status='review_pending',fits=name,sha256=hashlib.sha256(data).hexdigest(),image=png,imageSha256=hashlib.sha256((out/png).read_bytes()).hexdigest(),wcsCenterPixel=[float(x),float(y)],nativeShape=list(cut.data.shape),stretch={'low':float(lo),'high':float(hi),'asinh':12},finiteFraction=float(len(vals)/cut.data.size))
            except Exception as e:br['error']=str(e)[:250]
        if any(b.get('status')=='review_pending' for b in rec['bands'].values()):rec['status']='review_pending'
    except Exception as e:rec['error']=str(e)[:250]
    save()
save()
(out/'summary.json').write_text(json.dumps(dict(targets=len(plan['targets']),attempted=len(records),metadata=sum('rows' in r for r in records),imageTargets=sum(r['status']=='review_pending' for r in records),images=sum(b['status']=='review_pending' for r in records for b in r['bands'].values()),stopped=stopped)))
