#!/usr/bin/env python3
"""Bounded public HST nebular narrowband atlas PN observation reverse lookup; never publishes."""
import json, re, math, time, io, hashlib, sys
from pathlib import Path
from collections import defaultdict
import requests
from PIL import Image, ImageDraw
from hst_shocks_color_review import distance, datasets, choose, API, SIA, CUT, RIGHTS
root=Path(".")
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
def part(path):
    return json.loads(re.search(r'textContent\+=("(?:\\.|[^"\\])*")',path.read_text(),re.S)[1])
rows=json.loads("".join(part(root/f"assets/pnmap-hashEmbedded-0{i}.js") for i in (1,2)))
app=(root/"assets/pnmap-app-20261205-dso-host-only.js").read_text()
profiles=set(map(int,re.findall(r"^\s*(\d+):",re.search(r"^const pnOverviewProfiles=\{\r?\n([\s\S]*?)^\};",app,re.M).group(1),re.M)))
featured=re.search(r"^const featuredImages = \{([\s\S]*?)^\};",app,re.M).group(1)
offline=re.search(r"^const PN_FEATURED_OFFLINE_SPECS=(.*?);\s*$",app,re.M).group(1)
assert len(rows)==4692 and len({r["hashId"] for r in rows})==4692
s=requests.Session();s.headers["User-Agent"]="PNmap bounded HST public observation review"
started=time.monotonic()
def req(method,url,**kw):
    time.sleep(1.5)
    r=s.request(method,url,timeout=(10,45),**kw)
    if r.status_code in (429,503):raise RuntimeError("Upstream stop "+str(r.status_code))
    r.raise_for_status();return r
proposals=["8773","8390","6347"]
excluded_ids={201,778,153,251,747,996,660,819,1222,269,337,523,1204,58,74,580,125,134,140,151,161,4108,4109,210,1160,1185,482,1209,1239,1242,541,109,139,1295,114,106,1286,691,809,800,277,686,958,888,423,1100}
observations=[]
for page in range(1,11):
    q={"service":"Mast.Caom.Filtered","params":{"columns":"*","filters":[{"paramName":"obs_collection","values":["HST"]},{"paramName":"proposal_id","values":proposals},{"paramName":"dataproduct_type","values":["image"]}]},"format":"json","pagesize":500,"page":page}
    j=req("POST",API,data={"request":json.dumps(q)}).json()
    assert j.get("status")=="COMPLETE"
    observations.extend(j["data"])
    if len(j["data"])<500:break
else:raise RuntimeError("pagination cap")
public=[r for r in observations if str(r.get("dataRights","")).upper()=="PUBLIC" and str(r.get("proposal_id")) in proposals]
(out/"public-observations.json").write_text(json.dumps(public,indent=2))
matches=defaultdict(list)
unmatched=0
for obs in public:
    try:
        ra,dec=float(obs["s_ra"]),float(obs["s_dec"])
        near=sorted((distance(r,obs),r["hashId"],r) for r in rows if abs(r["dec"]-dec)<.03)
    except (TypeError,ValueError,KeyError):unmatched+=1;continue
    if not near or near[0][0]>8 or (len(near)>1 and near[1][0]<30):
        unmatched+=1;continue
    d,i,r=near[0]
    matches[i].append((d,obs))
by_id={r["hashId"]:r for r in rows}
queue=[];audit=[]
for i,obs in matches.items():
    if i in excluded_ids:continue
    r=by_id[i]
    target={"id":i,"png":r["id"],"name":r["name"],"ra":r["ra"],"dec":r["dec"],"major":r["major"],"classification":r["hashStatus"]}
    bands=sorted({str(o.get("filters","")) for d,o in obs if o.get("filters")})
    record={**target,"filters":bands,"proposals":sorted({str(o["proposal_id"]) for d,o in obs}),"closestArcsec":min(d for d,o in obs),"observations":[{"distanceArcsec":d,**{k:o.get(k) for k in ("obsid","obs_id","target_name","filters","instrument_name","s_ra","s_dec","dataRights","proposal_id")}} for d,o in obs]}
    if i in profiles or r["id"] in featured or r["id"] in offline:record["state"]="existing_profile"
    elif r["hashStatus"] not in ("T","L"):record["state"]="classification_hold"
    elif not any(re.search(r"F(?:502|656|658|673)N", b, re.I) for b in bands):record["state"]="no_nebular_band"
    else:record["state"]="candidate";queue.append(record)
    audit.append(record)
queue.sort(key=lambda r:(-int((r["major"] or 0) >= 300),-len(r["filters"]),-(r["major"] or 0),r["id"]))
(out/"match-audit.json").write_text(json.dumps({"publicRows":len(public),"unmatchedRows":unmatched,"rows":audit,"candidates":len(queue),"existingProfiles":len(profiles)},indent=2))
images=[];results=[]
for t in queue[:24]:
    rec={"target":t,"state":"not_approved"}
    try:
        response=req("GET",SIA,params={"POS":f'{t["ra"]},{t["dec"]}',"SIZE":"0.001","format":"image/fits","imagetype":"best","inst":"WFPC2","proprietary":"false"})
        (out/f'{t["id"]}-sia.xml').write_bytes(response.content)
        groups={}
        for p in t["proposals"]:
            groups.update({p+"_"+k:v for k,v in datasets(response.content,p).items()})
        rec["datasets"]={k:sorted(v) for k,v in groups.items()}
        groups={k:{(w,n) for w,n in g if w in (502,656,658,673)} for k,g in groups.items()}
        bands=choose(groups)
        if bands:
            mode="multiband"
        else:
            names=sorted({(w,n) for g in groups.values() for w,n in g if w in (502,656,658,673)})
            bands={"red":names[0][1],"green":names[0][1],"blue":names[0][1]} if names else None
            mode="single_emission_line"
        if bands:
            size=max(192,min(1200,math.ceil((t["major"] or 10)*2.5/.0455)))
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
            rec.update(image=name,url=url,sha256=hashlib.sha256(data).hexdigest(),dimensions=dim,bands=bands,mode=mode,rightsPolicy=RIGHTS,state="review_pending")
            images.append((t,name))
    except (requests.ConnectionError,requests.Timeout,RuntimeError) as e:rec.update(error=str(e),stopped=True)
    except Exception as e:rec["error"]=str(e)
    results.append(rec)
    (out/"results.json").write_text(json.dumps(results,indent=2))
    if rec.get("stopped"):break
for i in range(0,len(images),12):
    batch=images[i:i+12];sheet=Image.new("RGB",(1024,math.ceil(len(batch)/4)*282),"#111111");draw=ImageDraw.Draw(sheet)
    for n,(t,f) in enumerate(batch):
        x,y=n%4*256,n//4*282
        with Image.open(out/f) as im:
            im.thumbnail((256,256));sheet.paste(im,(x,y+25))
        draw.text((x+3,y+3),f'{t["id"]} {t["name"]}',fill="white")
    sheet.save(out/f"review-{i//12+1:03d}.jpg",quality=90)
(out/"summary.json").write_text(json.dumps({"publicRows":len(public),"matchedTargets":len(matches),"candidates":len(queue),"processed":len(results),"images":len(images),"stopped":any(r.get("stopped") for r in results),"elapsed":round(time.monotonic()-started,1)},indent=2))
