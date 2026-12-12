#!/usr/bin/env python3
"""Bounded public HST preview discovery. Never publishes or approves images."""
import hashlib, io, json, math, re, time
from pathlib import Path
import argparse
import requests
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parent
API="https://mast.stsci.edu/api/v0/invoke"
DOWNLOAD="https://mast.stsci.edu/api/v0.1/Download/file"
RIGHTS="https://archive.stsci.edu/publishing/data-use"
MAX_BYTES=12*1024*1024
def distance(t,r):
    a,b,c,d=map(math.radians,(t["ra"],t["dec"],float(r["s_ra"]),float(r["s_dec"])))
    return math.degrees(2*math.asin(min(1,math.sqrt(math.sin((b-d)/2)**2+math.cos(b)*math.cos(d)*math.sin((a-c)/2)**2))))*3600
def public(r):
    return str(r.get("dataRights","")).upper()=="PUBLIC"
def candidate(r,t):
    try:
        return public(r) and r.get("obs_collection")=="HST" and r.get("dataproduct_type")=="image" and distance(t,r)<=max(12,t["major"])
    except (ValueError,TypeError,KeyError): return False
def uri_ok(uri):
    return isinstance(uri,str) and re.fullmatch(r"mast:HST/product/[A-Za-z0-9_.-]+\.(?:jpg|jpeg|png)",uri,re.I) is not None
def score(r):
    filt=str(r.get("filters","")).upper()
    return (0 if "656" in filt or "658" in filt or "502" in filt else 1, -float(r.get("t_exptime") or 0))
def self_test():
    t={"ra":359.999,"dec":0,"major":4}
    r={"s_ra":0.001,"s_dec":0,"dataRights":"PUBLIC","obs_collection":"HST","dataproduct_type":"image"}
    assert 7<distance(t,r)<8 and candidate(r,t)
    assert not candidate(dict(r,dataRights="EXCLUSIVE ACCESS"),t)
    assert not candidate(dict(r,s_ra=0.1),t)
    assert uri_ok("mast:HST/product/a_drz.jpg") and not uri_ok("https://example.com/a.jpg") and not uri_ok("mast:HST/product/../a.jpg")
    plan=json.loads((ROOT/"hst-public-preview-pilot-20261212.json").read_text())
    assert len(plan["targets"])==24 and len({t["id"] for t in plan["targets"]})==24
    print("HST pilot synthetic checks passed")
def main(out):
    out.mkdir(parents=True,exist_ok=True)
    plan=json.loads((ROOT/"hst-public-preview-pilot-20261212.json").read_text())
    records=[]; images=[]; started=time.monotonic()
    with requests.Session() as s:
        s.headers["User-Agent"]="PNmap HST public preview research pilot"
        def request(method,url,**kw):
            time.sleep(1.5)
            r=s.request(method,url,timeout=(10,45),**kw)
            if r.status_code in (429,503): raise RuntimeError(f"Upstream stop HTTP {r.status_code}")
            r.raise_for_status()
            return r
        def query(service,params):
            q={"service":service,"params":params,"format":"json","pagesize":200,"page":1}
            data=request("POST",API,data={"request":json.dumps(q)}).json()
            if data.get("status")!="COMPLETE": raise RuntimeError("MAST response not COMPLETE")
            return data
        for t in plan["targets"]:
            rec={"target":t,"state":"not_approved","observations":[],"previews":[]}
            try:
                d=query("Mast.Caom.Filtered.Position",{"columns":"*","filters":[{"paramName":"obs_collection","values":["HST"]},{"paramName":"dataproduct_type","values":["image"]}],"position":f'{t["ra"]}, {t["dec"]}, 0.0083333333'})
                rows=[r for r in d["data"] if candidate(r,t)]
                rows.sort(key=lambda r:(score(r),distance(t,r)))
                rec["observationCount"]=len(rows);rec["paging"]=d.get("paging")
                rec["observations"]=[{k:r.get(k) for k in ("obsid","obs_id","target_name","s_ra","s_dec","instrument_name","filters","t_exptime","proposal_id","dataRights","previewURI")} for r in rows[:10]]
                seen=set()
                for obs in rows[:2]:
                    p=query("Mast.Caom.Products",{"obsid":obs["obsid"]})
                    options=[x for x in p["data"] if public(x) and uri_ok(x.get("dataURI")) and str(x.get("productType","")).upper() in ("PREVIEW","PREVIEW_FULL") and re.search(r"_(?:drz|drc|color)\.(?:jpg|jpeg|png)$",x["dataURI"],re.I)]
                    options.sort(key=lambda x: (0 if "color" in x["dataURI"].lower() else 1, -float(x.get("size") or 0)))
                    for x in options[:1]:
                        uri=x["dataURI"]
                        if uri in seen: continue
                        seen.add(uri)
                        with request("GET",DOWNLOAD,params={"uri":uri},stream=True) as response:
                            data=bytearray()
                            for chunk in response.iter_content(65536):
                                data.extend(chunk)
                                if len(data)>MAX_BYTES: raise ValueError("preview exceeds byte cap")
                        with Image.open(io.BytesIO(data)) as im:
                            if im.format not in ("JPEG","PNG") or min(im.size)<128: raise ValueError("invalid or tiny preview")
                            im.load(); size=im.size
                            if im.convert("L").getextrema()[0]==im.convert("L").getextrema()[1]: raise ValueError("blank preview")
                            suffix="jpg" if im.format=="JPEG" else "png"
                        filename=f'{t["id"]}-{len(seen)}.{suffix}'
                        (out/filename).write_bytes(data)
                        rec["previews"].append({"uri":uri,"file":filename,"sha256":hashlib.sha256(data).hexdigest(),"size":size,"obsid":obs["obsid"],"product":x,"rightsPolicy":RIGHTS,"state":"review_pending"})
                        images.append((t,filename))
            except (requests.ConnectionError,requests.Timeout,RuntimeError) as exc:
                rec["error"]=str(exc);rec["stopped"]=True
            except Exception as exc:
                rec["error"]=str(exc)
            records.append(rec)
            (out/"results.json").write_text(json.dumps(records,indent=2,ensure_ascii=False))
            print(json.dumps({"processed":len(records),"requested":len(plan["targets"]),"previews":len(images),"elapsed":round(time.monotonic()-started,1)}),flush=True)
            if rec.get("stopped"): break
    for offset in range(0,len(images),12):
        batch=images[offset:offset+12];sheet=Image.new("RGB",(960,math.ceil(len(batch)/4)*270),"#111111");draw=ImageDraw.Draw(sheet)
        for i,(t,name) in enumerate(batch):
            with Image.open(out/name) as im:
                im=im.convert("RGB");im.thumbnail((240,240))
                x,y=(i%4)*240,(i//4)*270
                sheet.paste(im,(x+(240-im.width)//2,y+30+(240-im.height)//2))
                draw.text((x+3,y+3),f'HASH {t["id"]} {t["name"]}',fill="white")
        sheet.save(out/f"review-{offset//12+1:03d}.jpg",quality=94)
    (out/"summary.json").write_text(json.dumps({"processed":len(records),"requested":len(plan["targets"]),"previews":len(images),"elapsed":round(time.monotonic()-started,1),"stopped":any(r.get("stopped") for r in records)},indent=2))
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--self-test",action="store_true");p.add_argument("--out",type=Path);a=p.parse_args()
    if a.self_test:self_test()
    elif a.out:main(a.out)
    else:p.error("--out required")
