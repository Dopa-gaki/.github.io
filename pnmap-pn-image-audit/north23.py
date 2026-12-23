import requests,numpy as np,io,json,hashlib,time,pathlib,concurrent.futures,threading
from astropy.io import fits
from astropy.wcs import WCS
from PIL import Image
out=pathlib.Path('review');out.mkdir()
import sys
mode=sys.argv[1]
cat=json.load(open('pnmap-pn-image-audit/north23.json'))[mode]
stop=threading.Event()
def sha(b):return hashlib.sha256(b).hexdigest()
def run(t):
    i,n,a,b,m,s=t
    r=dict(target=t)
    if stop.is_set():return r
    try:
        time.sleep(1.1)
        m=m or 8;f=max(36,m*2.9)
        if mode=='dss':
            x=requests.get('https://alasky.cds.unistra.fr/hips-image-services/hips2fits',params=dict(hips='CDS/P/DSS2/color',width=320,height=320,projection='TAN',ra=a,dec=b,fov=round(f/3600,8),coordsys='icrs',format='jpg'),timeout=(8,30))
            if x.status_code in (429,503):stop.set()
            x.raise_for_status();im=Image.open(io.BytesIO(x.content));im.load();assert im.size==(320,320)
            (out/f'{i}.jpg').write_bytes(x.content);r.update(url=x.url,jpg=sha(x.content));return r
        x=requests.get('https://alasky.cds.unistra.fr/hips-image-services/hips2fits',params=dict(hips='CDS/P/VPHAS/DR4/Halpha' if mode=='vphas' else 'CDS/P/IPHAS/DR2/halpha',width=320,height=320,projection='TAN',ra=a,dec=b,fov=round(f/3600,8),coordsys='icrs',format='fits'),timeout=(8,32))
        if x.status_code in (429,503):stop.set()
        r.update(url=x.url,field=f)
        x.raise_for_status()
        data,h=fits.getdata(io.BytesIO(x.content),header=True)
        xx,yy=WCS(h).world_to_pixel_values(a,b)
        assert abs(xx-159.5)<1.2 and abs(yy-159.5)<1.2 and data.shape==(320,320)
        d=data.astype(float)
        r.update(dtype=str(data.dtype),fitsSha=sha(x.content),levels=len(np.unique(data)))
        if not np.isfinite(d).all() or r['levels']<32:raise ValueError('coverage')
        y,z=np.indices(d.shape);rad=np.hypot(y-159.5,z-159.5)
        sky=d[rad>100];q=np.median(sky);sig=max(1e-8,np.median(abs(sky-q))*1.4826)
        roi=d[rad<160*m/f+4]
        lo=q-1.2*sig;hi=max(q+12*sig,roi.max(),np.percentile(d,99.8))
        val=np.arcsinh(np.maximum(0,d-lo)/(1.35*sig))/np.arcsinh((hi-lo)/(1.35*sig))
        buf=io.BytesIO();Image.fromarray(np.uint8(np.clip(val[::-1],0,1)*248)).save(buf,format='PNG')
        r.update(lo=float(lo),hi=float(hi),sigma=float(sig),peak=float(roi.max()),above=float((roi>q+4*sig).mean()),png=sha(buf.getvalue()))
        (out/f'{i}.png').write_bytes(buf.getvalue())
        
    except Exception as e:r['error']=str(e)[:180]
    return r
with concurrent.futures.ThreadPoolExecutor(2) as pool:
    for k in range(0,len(cat),42):
        rows=list(pool.map(run,cat[k:k+42]))
        (out/f'b{k}.json').write_text(json.dumps(rows))
        print(k,len(rows),sum('png'in r for r in rows),rows[0])
        if stop.is_set() or not any('jpg' in r or 'png'in r for r in rows):break
