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
mission=sys.argv[1]
matches={}
err=[]
if mission=='ESO':
    import pyvo
    from astropy.table import Table
    svc=pyvo.dal.TAPService('https://archive.eso.org/tap_obs')
    t=Table(rows=[(i,a,b) for i,n,a,b,m,s in cat],names=['hid','ra0','dec0'])
    q="""SELECT TOP 200000 obs_publisher_did,instrument_name,target_name,s_ra,s_dec,access_url,em_min,em_max,s_resolution,t_exptime FROM ivoa.ObsCore WHERE dataproduct_type='image' AND calib_level>=2 AND data_rights='public' AND instrument_name IN ('FORS2','FORS1','HAWKI','NACO','SPHERE','VISIR','SOFI','EFOSC2','WFI') AND s_ra IS NOT NULL AND s_dec IS NOT NULL"""
    tab=svc.run_async(q,maxrec=200000).to_table()
    print(len(tab))
    if len(tab):
        d,idx=tree.query(xyz(tab['s_ra'],tab['s_dec']),k=2)
        for j in np.where(d[:,0]*206265<100)[0]:
            i=cat[idx[j,0]][0]
            r={k:str(tab[k][j]) for k in tab.colnames}
            r.update(distanceArcsec=float(d[j,0]*206265),nextDistanceArcsec=float(d[j,1]*206265))
            matches.setdefault(i,[]).append(r)
    dump('eso.json',matches)
    dump('count.json',len(tab))
    sys.exit()
for l in range(0,360,30):
    try:
        tab=Mast.service_request('Mast.Caom.Filtered',{'columns':'obsid,obs_id,target_name,s_ra,s_dec,t_exptime,filters,proposal_id,instrument_name,dataRights,obs_collection,provenance_name','filters':[{'paramName':'obs_collection','values':[mission]},{'paramName':'dataproduct_type','values':['image']},{'paramName':'dataRights','values':['PUBLIC']},{'paramName':'s_ra','values':[{'min':l,'max':l+30}]}]})
        print(l,len(tab),flush=True)
        if not len(tab):continue
        d,idx=tree.query(xyz(tab['s_ra'],tab['s_dec']),k=2)
        for j in np.where(d[:,0]*206265<100)[0]:
            i=cat[idx[j,0]][0]
            r={k:str(tab[k][j]) for k in tab.colnames}
            r.update(distanceArcsec=float(d[j,0]*206265),nextDistanceArcsec=float(d[j,1]*206265))
            matches.setdefault(i,[]).append(r)
    except Exception as e:
        print(str(e)[:300]);err.append([l,str(e)[:300]])
        if len(err)>=3:break
    time.sleep(1)
dump('errors.json',err);dump('all.json',matches)
if err:print(err,flush=True)
if mission!='HST' or not matches:sys.exit()
prior=set()
for f in pathlib.Path('pnmap-pn-image-audit').glob('*review*.json'):
    prior.update(re.findall(r'mast:HST/product/([\w.-]+)',f.read_text()))
dump('prior.json',sorted(prior))
for i in list(matches):
    matches[i]=[r for r in matches[i] if not re.search('GRISM|PRISM|G[0-9]{3}|POL',r['filters']) and r['distanceArcsec']<45 and r['nextDistanceArcsec']>r['distanceArcsec']*1.4 and (targets[i]['major'] or 2)<38]
    if not matches[i]:del matches[i]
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
order={'DRC':0,'DRZ':1,'CRJ':2,'CRC':2,'FLT':3,'FLC':3,'C0M':4,'C0F':5}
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
            if x.get('dataRights','').upper()!='PUBLIC' or typ not in order or not fn.endswith('.fits') or x.get('productType','').upper()!='SCIENCE' or not x.get('dataURI','').startswith('mast:HST/product/'):continue
            try:size=int(x.get('size',0))
            except:size=0
            if fn in prior:continue
            if size>110*1024*1024:continue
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
                if len(bb)>110*1024*1024:raise ValueError('FITS size cap')
        bb=bytes(bb);center=SkyCoord(t['ra']*u.deg,t['dec']*u.deg)
        fov=min(90,max(7,(t.get('major') or 2)*2.8))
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
