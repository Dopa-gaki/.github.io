#!/usr/bin/env python3
"""Coverage-first PNmap review; no publication or app edits."""
import concurrent.futures, hashlib, io, json, math, pathlib, time
from urllib.parse import urlencode
import numpy as np
import requests
from astropy.coordinates import SkyCoord
import astropy.units as u
from mocpy import MOC
from PIL import Image
import survey_cutout_batch as b

root=pathlib.Path(__file__).resolve().parent
plan=json.loads((root/'all-survey-coverage-plan-20261221.json').read_text())
targets=plan['targets']
assert len(targets)==2385 and len({t['id'] for t in targets})==2385
assert sum(t['priorityGap'] for t in targets)==446
out=pathlib.Path('review');out.mkdir(exist_ok=True)
start=time.monotonic()
sources={s['key']:s for s in plan['sources']}
def write(name,obj):
    (out/name).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')))
def fetch(url,cap=32*1024*1024):
    with b.LOCK:
        time.sleep(max(0,b.NEXT_REQUEST-time.monotonic()))
        if b.STOP.is_set():raise RuntimeError('Stopped on upstream failure')
        b.NEXT_REQUEST=time.monotonic()+1.5
    try:
        with requests.get(url,timeout=(10,35),stream=True,headers={'User-Agent':'PNmap-survey-review/1.0 (bounded manual research review)'}) as r:
            if r.status_code in (429,503):
                b.STOP.set()
            r.raise_for_status()
            buf=bytearray()
            for chunk in r.iter_content(65536):
                buf.extend(chunk)
                if len(buf)>cap:raise ValueError('Response size limit')
            return bytes(buf)
    except (requests.ConnectionError,requests.Timeout):
        b.STOP.set()
        raise
def fov(t,s):
    major=t.get('major') or 0
    small=s['key'].startswith('hst')
    if not major:major=6 if small else 25
    return min(5,max(10 if small else 45,2.8*major)/3600)
# Discover exact published HiPS service roots once; the direct Moc.fits files are spatial MOCs.
# The MocServer get=smoc endpoint returned SF-MOCs/HTTP 413 in the initial run.
registry_url='https://alasky.cds.unistra.fr/hipslist'
registry_data=fetch(registry_url)
(out/'hipslist.txt').write_bytes(registry_data)
registry={}
for block in registry_data.decode('utf-8',errors='replace').replace('\r','').split('\n\n'):
    props={}
    for line in block.splitlines():
        if '=' not in line or line.lstrip().startswith('#'):continue
        k,v=line.split('=',1);props[k.strip()]=v.strip()
    name=props.get('creator_did','').removeprefix('ivo://')
    if name:registry[name]=props
known={
'hstcolor':'https://alasky.cds.unistra.fr/HST-hips/color',
'hstha':'https://alasky.cds.unistra.fr/HST-hips/filter_Halpha_hips',
'legacy10':'https://alasky.cds.unistra.fr/DESI-legacy-surveys/DR10/CDS_P_DESI-Legacy-Surveys_DR10_color',
'sdss':'https://alasky.cds.unistra.fr/SDSS/DR9/color-alt',
'sky':'https://alasky.cds.unistra.fr/Skymapper/DR4/CDS_P_Skymapper_DR4_color',
'nsns':'https://alasky.cds.unistra.fr/simg.de/simg.de_P_NSNS_DR0_2_ohs8'}
# Fix catalog identifier confirmed by the existing SDSS registry/plan.
sources['sdss']['hips']='CDS/P/SDSS9/color-alt'
coverage={}
coordinates=SkyCoord([t['ra'] for t in targets]*u.deg,[t['dec'] for t in targets]*u.deg)
for s in plan['sources']:
    if b.STOP.is_set():break
    key=s['key']
    props=registry.get(s['hips'],{})
    mirrors=[v for k,v in props.items() if k.startswith('hips_service_url') and v.startswith('https://alasky.cds.unistra.fr/')]
    base=mirrors[0] if mirrors else known.get(key)
    url=base.rstrip('/')+'/Moc.fits' if base else None
    rec=dict(source=s,mocUrl=url,state='failed')
    try:
        if not url:raise ValueError('Exact HiPS service root not found in CDS registry')
        data=fetch(url)
        path=out/(key+'-moc.fits');path.write_bytes(data)
        moc=MOC.from_fits(path)
        if float(moc.sky_fraction)<=0:raise ValueError('Empty MOC; do not treat as no coverage')
        expected=props.get('moc_sky_fraction')
        if expected:
            estimate=float(expected)
            if estimate>0 and not (0.7*estimate<=float(moc.sky_fraction)<=1.3*estimate):raise ValueError('Unexpected MOC coverage relative to registry')
        fv=np.array([fov(t,s) for t in targets])
        # Nine-point coverage test, not a guarantee that pixels are finite.
        half=np.repeat(fv/2,9)
        coords=coordinates[np.repeat(np.arange(len(targets)),9)]
        pos=coords.spherical_offsets_by(half*np.tile([-1,0,1,-1,0,1,-1,0,1],len(targets))*u.deg,half*np.tile([-1,-1,-1,0,0,0,1,1,1],len(targets))*u.deg)
        mask=np.asarray(moc.contains_lonlat(pos.ra,pos.dec)).reshape((len(targets),9))
        rows=[dict(id=t['id'],center=bool(m[4]),samples=int(m.sum()),fovDeg=float(f)) for t,m,f in zip(targets,mask,fv)]
        rec.update(state='covered_checked',sha256=hashlib.sha256(data).hexdigest(),skyFraction=float(moc.sky_fraction),center=sum(r['center'] for r in rows),full=sum(r['samples']==9 for r in rows),priorityFull=sum(r['samples']==9 and t['priorityGap'] for r,t in zip(rows,targets)),results=rows)
    except Exception as e:rec['error']=str(e)[:240]
    coverage[key]=rec
    write('coverage.json',coverage)
write('coverage.json',coverage)
# One candidate per unique target initially. Prioritize open/clearer routes, recent gap targets,
# and likely resolved objects. Limit uncertain-rights pilots to 12 per source.
eligible={}
for key,rec in coverage.items():
    if rec['state']!='covered_checked' or not sources[key]['acquire']:continue
    for t,r in zip(targets,rec['results']):
        assert t['id']==r['id']
        if r['samples']!=9 or t['id'] in plan['exclusion'] or key in t['prior']:continue
        if key.startswith('hst') and t['major'] and t['major']>300:continue
        eligible.setdefault(t['id'],[]).append((key,r['fovDeg']))
def priority(t):
    options=eligible[t['id']]
    has_secure=any(k.startswith('hst') or k=='legacy11' for k,_ in options)
    has_hst=any(k.startswith('hst') for k,_ in options)
    baseline=t['baseline']=='baseline_morphology_candidate'
    size=t['major'] or 0
    return (not t['priorityGap'], not baseline, not has_secure, not has_hst, t['status']!='T', t['status']=='P', size<3, not bool(size), -min(size,90),t['id'])
jobs=[]; counts={}
caps={'des':12,'sky':12}
for t in sorted((t for t in targets if t['id'] in eligible),key=priority):
    options=sorted(eligible[t['id']],key=lambda p:sources[p[0]]['rank'])
    for key,f in options:
        if counts.get(key,0)>=caps.get(key,plan['maxImages']):continue
        jobs.append(dict(target=t,source=key,fovDeg=f))
        counts[key]=counts.get(key,0)+1
        break
    if len(jobs)>=plan['maxImages']:break
write('queue.json',dict(eligibleUnique=len(eligible),eligiblePairs=sum(map(len,eligible.values())),jobs=jobs,selectedBySource=counts))
def retrieve(job):
    t=job['target'];key=job['source'];s=sources[key];f=job['fovDeg']
    if key=='legacy11':
        n=512
        url='https://www.legacysurvey.org/viewer/jpeg-cutout?'+urlencode(dict(ra=f"{t['ra']:.7f}",dec=f"{t['dec']:.7f}",layer='ls-dr11',pixscale=f"{f*3600/n:.8f}",size=n))
        ext='jpg'
    else:
        n=640
        url=b.ENDPOINT+'?'+urlencode(dict(hips=s['hips'],width=n,height=n,projection='TAN',ra=f"{t['ra']:.7f}",dec=f"{t['dec']:.7f}",fov=f"{f:.7f}",coordsys='icrs',format='png'))
        ext='png'
    r=dict(**job,url=url,state='failed',metadata=s['metadata'])
    try:
        data=fetch(url,8*1024*1024)
        im=Image.open(io.BytesIO(data));assert im.size==(n,n)
        assert im.format==('JPEG' if ext=='jpg' else 'PNG')
        im.load()
        a=np.asarray(im.convert('RGBA'))
        valid=a[:,:,3]>=250
        lum=a[:,:,:3].max(axis=2)
        mid=np.s_[n//4:3*n//4,n//4:3*n//4]
        if valid.mean()<.95 or valid[mid].mean()<.99:raise ValueError('Transparent or incomplete coverage')
        if np.ptp(lum)<3 or np.std(lum)<1 or (lum==0).mean()>.75:raise ValueError('Blank or mostly zero')
        name=f"{t['id']}-{key}.{ext}";(out/name).write_bytes(data)
        r.update(state='review_pending',image=name,sha256=hashlib.sha256(data).hexdigest(),size=n,quality=dict(opaque=float(valid.mean()),zero=float((lum==0).mean()),nearWhite=float((a[:,:,:3].min(axis=2)>=249).mean())))
    except Exception as e:r['error']=str(e)[:240]
    return r
results=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
    for i in range(0,len(jobs),2):
        if b.STOP.is_set():break
        results.extend(pool.map(retrieve,jobs[i:i+2]))
        write('results.json',results)
write('results.json',results)
write('summary.json',dict(targets=len(targets),coverageSources=len(coverage),coverageSuccess=sum(v['state']=='covered_checked' for v in coverage.values()),eligibleUnique=len(eligible),eligiblePairs=sum(map(len,eligible.values())),selected=len(jobs),processed=len(results),reviewPending=sum(r['state']=='review_pending' for r in results),stopped=b.STOP.is_set(),elapsed=round(time.monotonic()-start,2)))
if b.STOP.is_set():raise RuntimeError('Upstream failure, stop and review partial results')
