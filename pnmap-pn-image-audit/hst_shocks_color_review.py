#!/usr/bin/env python3
"""Public proposal metadata and bounded HLA multiband cutout review. No publication."""
import argparse, hashlib, io, json, math, re, time
from pathlib import Path
from collections import defaultdict
from xml.etree import ElementTree as ET
import requests
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parent
API="https://mast.stsci.edu/api/v0/invoke"
SIA="https://hla.stsci.edu/cgi-bin/hlaSIAP.cgi"
CUT="https://hla.stsci.edu/cgi-bin/fitscut.cgi"
RIGHTS="https://archive.stsci.edu/publishing/data-use"
PAT=re.compile(r"\bhst_(\d{4,5})_([a-z0-9]+)_(wfpc2(?:_pc|_wf|_wfc)?|wfc3_uvis|acs_wfc|acs_hrc)_f(\d{3})[a-z0-9]+(?:_pc|_wf|_wfc)?\b",re.I)
def distance(t,r):
    a,b,c,d=map(math.radians,(t["ra"],t["dec"],float(r["s_ra"]),float(r["s_dec"])))
    return math.degrees(2*math.asin(min(1,math.sqrt(math.sin((b-d)/2)**2+math.cos(b)*math.cos(d)*math.sin((a-c)/2)**2))))*3600
def datasets(xml,proposal):
    root=ET.fromstring(xml)
    for info in root.findall(".//{*}INFO"):
        if info.get("name","").upper()=="QUERY_STATUS" and info.get("value","").upper() not in ("OK",""):
            raise ValueError("SIA query failed or incomplete")
    groups=defaultdict(set)
    for tr in root.findall(".//{*}TR"):
        for td in tr.findall("{*}TD"):
            for m in PAT.finditer(td.text or ""):
                if str(int(m.group(1)))!=str(int(proposal)):continue
                name=m.group(0).lower()
                groups[(m.group(2)+"_"+m.group(3)).lower()].add((int(m.group(4)),name))
    return groups
def choose(groups):
    eligible=[sorted(g) for g in groups.values() if len({w for w,n in g})>=2]
    if not eligible:return None
    bands=max(eligible,key=lambda g:(len({w for w,n in g}),g[-1][0]-g[0][0]))
    a,b=bands[0],bands[-1]
    mid=min(bands,key=lambda x:abs(x[0]-(a[0]+b[0])/2))
    return {"blue":a[1],"red":b[1],**({"green":mid[1]} if mid[0] not in (a[0],b[0]) else {})}
def selftest():
    xml='<VOTABLE><RESOURCE><TABLE><DATA><TABLEDATA><TR><TD>hst_11657_a1_wfc3_uvis_f502n</TD><TD>hst_11657_a1_wfc3_uvis_f814w</TD><TD>hst_12345_a1_wfc3_uvis_f435w</TD></TR></TABLEDATA></DATA></TABLE></RESOURCE></VOTABLE>'
    assert choose(datasets(xml,"11657"))=={"blue":"hst_11657_a1_wfc3_uvis_f502n","red":"hst_11657_a1_wfc3_uvis_f814w"}
    assert choose({"a":{(502,"x")},"b":{(814,"y")}}) is None
    wf=xml.replace("11657_a1_wfc3_uvis","9356_a1_wfpc2")
    assert choose(datasets(wf,"9356"))=={"blue":"hst_9356_a1_wfpc2_f502n","red":"hst_9356_a1_wfpc2_f814w"}
    assert distance({"ra":1,"dec":0},{"s_ra":1,"s_dec":0})==0
    plan=json.loads((ROOT/"hst-shocks-color-plan-20261212.json").read_text())
    assert len(plan["targets"])==18==len({t["id"] for t in plan["targets"]})
def main(out):
    out.mkdir(parents=True,exist_ok=True)
    plan=json.loads((ROOT/"hst-shocks-color-plan-20261212.json").read_text())
    start=time.monotonic();records=[];images=[]
    s=requests.Session();s.headers["User-Agent"]="PNmap bounded HST proposal research"
    def req(method,url,**kwargs):
        time.sleep(1.5)
        r=s.request(method,url,timeout=(10,60),**kwargs)
        if r.status_code in (429,503):raise RuntimeError("Upstream stop "+str(r.status_code))
        r.raise_for_status();return r
    rows=[]
    proposals=sorted({t["proposal"] for t in plan["targets"]})
    for page in range(1,11):
        q={"service":"Mast.Caom.Filtered","params":{"columns":"*","filters":[{"paramName":"obs_collection","values":["HST"]},{"paramName":"proposal_id","values":proposals},{"paramName":"dataproduct_type","values":["image"]}]},"format":"json","pagesize":500,"page":page}
        j=req("POST",API,data={"request":json.dumps(q)}).json()
        if j.get("status")!="COMPLETE":raise RuntimeError("MAST query not complete")
        batch=j["data"];rows.extend(batch)
        if len(batch)<500:break
    else:raise RuntimeError("Pagination safety cap")
    public=[r for r in rows if str(r.get("dataRights","")).upper()=="PUBLIC" and str(r.get("proposal_id")) in proposals]
    (out/"proposal-observations.json").write_text(json.dumps(public,indent=2))
    for t in plan["targets"]:
        rec={"target":t,"state":"not_approved","matches":[]}
        try:
            matched=[]
            for r in public:
                if str(r.get("proposal_id"))!=t["proposal"]:continue
                try:d=distance(t,r)
                except (ValueError,TypeError,KeyError):continue
                if d<=max(15,t["major"] or 0):matched.append((d,r))
            rec["matches"]=[{"distanceArcsec":d,**{k:r.get(k) for k in ("obsid","obs_id","target_name","filters","instrument_name","s_ra","s_dec","dataRights","proposal_id")}} for d,r in sorted(matched,key=lambda x:x[0])]
            if matched:
                response=req("GET",SIA,params={"POS":f'{t["ra"]},{t["dec"]}',"SIZE":"0.001","format":"image/fits","imagetype":"best","inst":"WFPC2","proprietary":"false"})
                (out/f'{t["id"]}-sia.xml').write_bytes(response.content)
                groups=datasets(response.content,t["proposal"]);rec["datasets"]={k:sorted(v) for k,v in groups.items()}
                bands=choose(groups)
                if bands:
                    size=max(192,min(1200,math.ceil((t["major"] or 10)*2.5/0.0455)))
                    params={**bands,"RA":t["ra"],"Dec":t["dec"],"size":size,"output_size":512,"Align":"yes","AutoscaleMax":"99.95","Asinh":"yes","Format":"jpg","TextErrors":"yes"}
                    with req("GET",CUT,params=params,stream=True) as r:
                        data=bytearray()
                        for chunk in r.iter_content(65536):
                            data.extend(chunk)
                            if len(data)>8*1024*1024:raise ValueError("byte cap")
                        url=r.url
                    with Image.open(io.BytesIO(data)) as im:
                        im.load()
                        if im.format!="JPEG" or min(im.size)<256 or im.convert("L").getextrema()[0]==im.convert("L").getextrema()[1]:raise ValueError("invalid image")
                        dim=im.size
                    name=f'{t["id"]}.jpg';(out/name).write_bytes(data)
                    rec.update({"image":name,"url":url,"sha256":hashlib.sha256(data).hexdigest(),"dimensions":dim,"bands":bands,"rightsPolicy":RIGHTS,"state":"review_pending"})
                    images.append((t,name))
        except (requests.ConnectionError,requests.Timeout,RuntimeError) as e:rec.update(error=str(e),stopped=True)
        except Exception as e:rec["error"]=str(e)
        records.append(rec)
        (out/"results.json").write_text(json.dumps(records,indent=2))
        if rec.get("stopped"):break
    for i in range(0,len(images),12):
        batch=images[i:i+12];sheet=Image.new("RGB",(1024,math.ceil(len(batch)/4)*282),"#111111");draw=ImageDraw.Draw(sheet)
        for n,(t,f) in enumerate(batch):
            x,y=n%4*256,n//4*282
            with Image.open(out/f) as im:
                im.thumbnail((256,256));sheet.paste(im,(x,y+25))
            draw.text((x+3,y+3),f'{t["id"]} {t["name"]}',fill="white")
        sheet.save(out/f"review-{i//12+1:03d}.jpg",quality=94)
    (out/"summary.json").write_text(json.dumps({"proposalRows":len(rows),"publicRows":len(public),"processed":len(records),"requested":len(plan["targets"]),"images":len(images),"stopped":any(r.get("stopped") for r in records),"elapsed":round(time.monotonic()-start,1)},indent=2))
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--self-test",action="store_true");p.add_argument("--out",type=Path);a=p.parse_args()
    if a.self_test:selftest()
    elif a.out:main(a.out)
    else:p.error("--out required")
