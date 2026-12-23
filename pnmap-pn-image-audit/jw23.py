import json,pathlib,math,time,re,io,hashlib,requests,numpy as np,sys
from astroquery.mast import Observations,Mast
from astropy.io import fits
from astropy.wcs import WCS
from astropy.coordinates import SkyCoord
from astropy.nddata import Cutout2D
import astropy.units as u
from PIL import Image
from urllib.parse import urlencode
from scipy.spatial import cKDTree
cat=json.load(open('pnmap-pn-image-audit/highres-20261223.json'))
targets={i:dict(id=i,name=n,ra=a,dec=b,major=m,status=s) for i,n,a,b,m,s in cat}
out=pathlib.Path('review');out.mkdir()
def dump(name,val):(out/name).write_text(json.dumps(val,ensure_ascii=False))
def rows(table):return [{str(k):str(r[k]) for k in table.colnames} for r in table]
def xyz(a,b):return SkyCoord(np.asarray(a,float),np.asarray(b,float),unit='deg').cartesian.xyz.value.T
tree=cKDTree(xyz(*zip(*[(r[2],r[3]) for r in cat])))
matches={int(i):v for i,v in json.load(open('pnmap-pn-image-audit/jw23.json')).items()}
rr=sum(matches.values(),[])
def exptime(r):
    try:return float(r['t_exptime'])
    except:return 0
# Favor exact pointings and longer exposures; all use direct image observations only.
sel=sorted(matches,key=lambda i:(targets[i]['status']!='T',min(r['distanceArcsec'] for r in matches[i]),i))[:160]
selected={i:sorted(matches[i],key=lambda r:(not re.search("F(502|656|658|673|657)",r["filters"]),r["distanceArcsec"]>2,-exptime(r),r['distanceArcsec']))[:3] for i in sel}
dump('selected.json',selected)
ids=list(dict.fromkeys(r['obsid'] for group in selected.values() for r in group if r.get('obsid')))
products=[];results=[]
if ids:
    time.sleep(1.5)
    products=rows(Observations.get_product_list(ids,batch_size=100))
dump('products.json',products)
order={'I2D':0,'CAL':1}
last=0.;stop=False
for i in sel:
    if stop or sum(r.get("state")=="review_pending" for r in results)>=65:break
    t=targets[i];rec=dict(target=t,state='unavailable',matches=selected[i]);results.append(rec)
    try:
        oid={r['obsid']:r for r in selected[i]}
        choices=[]
        for x in products:
            parent=x.get('parent_obsid') or x.get('obsID')
            if str(parent) not in oid and str(x.get('obsID')) not in oid:continue
            o=oid.get(str(parent),oid.get(str(x.get('obsID'))))
            typ=x.get('productSubGroupDescription','').upper()
            fn=x.get('productFilename','').lower()
            if x.get('dataRights','').upper()!='PUBLIC' or typ not in order or not fn.endswith('.fits') or x.get('productType','').upper()!='SCIENCE' or not x.get('dataURI','').startswith('mast:JWST/product/'):continue
            try:size=int(x.get('size',0))
            except:size=0
            if typ=='I2D' and o['obs_id'] not in fn:continue
            if size>290*1024*1024:continue
            choices.append(((0 if re.search("F(502|656|658|673|657)",o["filters"]) else 1,order[typ]),-exptime(o),o['distanceArcsec'],x,o))
        if not choices:raise ValueError('No bounded calibrated direct-imaging product')
        choices.sort(key=lambda z:z[:3]);_,_,_,x,o=choices[0]
        url='https://mast.stsci.edu/api/v0.1/Download/file?'+urlencode(dict(uri=x['dataURI']))
        rec.update(product=x,observation=o,url=url)
        time.sleep(max(0,last+1.5-time.monotonic()));last=time.monotonic()
        with requests.get(url,timeout=(10,60),stream=True,headers={'User-Agent':'PNmap bounded public archive review'}) as r:
            if r.status_code in (429,503):stop=True
            r.raise_for_status();bb=bytearray()
            for c in r.iter_content(65536):
                bb.extend(c)
                if len(bb)>290*1024*1024:raise ValueError('FITS size cap')
        bb=bytes(bb);center=SkyCoord(t['ra']*u.deg,t['dec']*u.deg)
        fov=min(90,max(5,(t.get('major') or 2)*2.8))
        cut=None;dq=None
        with fits.open(io.BytesIO(bb)) as h:
            for hd in h:
                if hd.data is None or hd.data.ndim!=2 or str(hd.header.get('EXTNAME','SCI')).upper() not in ('SCI','PRIMARY'):continue
                try:
                    w=WCS(hd.header,h).celestial
                    if not w.has_celestial:continue
                    xx,yy=w.world_to_pixel(center)
                    if not (0<=xx<hd.data.shape[1] and 0<=yy<hd.data.shape[0]):continue
                    cc=Cutout2D(np.asarray(hd.data,dtype=float),center,fov*u.arcsec,wcs=w,mode='strict')
                    if min(cc.data.shape)<16:continue
                    cut=cc;pixel=[float(xx),float(yy)];ext=str(hd.header.get('EXTNAME','PRIMARY'));break
                except Exception:continue
        if cut is None:raise ValueError('No calibrated science plane fully covers centered aperture')
        vals=cut.data[np.isfinite(cut.data)]
        if len(vals)<.98*cut.data.size:raise ValueError('Nonfinite coverage')
        lo,hi=np.percentile(vals,[20,100]);hi=max(hi,lo+1e-10)
        z=np.arcsinh(10*np.clip((cut.data-lo)/(hi-lo),0,1))/np.arcsinh(10)
        img=Image.fromarray(np.uint8(np.nan_to_num(z[::-1])*246)).resize((384,384),Image.Resampling.LANCZOS)
        name=f"{i}.png";img.save(out/name);fn=f"{i}-cutout.fits";fits.PrimaryHDU(cut.data,header=cut.wcs.to_header()).writeto(out/fn)
        rec.update(state='review_pending',image=name,imageSha256=hashlib.sha256((out/name).read_bytes()).hexdigest(),fits=fn,cutoutFitsSha256=hashlib.sha256((out/fn).read_bytes()).hexdigest(),sha256=hashlib.sha256(bb).hexdigest(),nativeShape=list(cut.data.shape),centerPixel=pixel,fovArcsec=fov,scienceExtension=ext,stretch=[float(lo),float(hi)],finiteFraction=len(vals)/cut.data.size)
    except Exception as e:
        if isinstance(e,(requests.ConnectionError,requests.Timeout)):stop=True
        rec['error']=str(e)[:250]
    dump('results.json',results)
dump('results.json',results)
dump('summary.json',dict(targets=len(targets),observations=len(rr),matched=len(matches),selected=len(sel),products=len(products),processed=len(results),images=sum(r['state']=='review_pending' for r in results),stopped=stop))
