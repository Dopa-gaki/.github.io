#!/usr/bin/env python3
"""Bounded PS1 stack colour cutouts for human review; no publication."""
import hashlib, io, json, math, re, sys, time
from pathlib import Path
from collections import defaultdict
import requests
from PIL import Image, ImageDraw

ROOT=Path(".")
OUT=Path(sys.argv[1]); OUT.mkdir(parents=True,exist_ok=True)
BASE="https://ps1images.stsci.edu/cgi-bin/"
RIGHTS="https://registry.opendata.aws/mast-panstarrs/"
def write(name,obj):
    (OUT/name).write_text(json.dumps(obj,indent=2,ensure_ascii=False)+"\n")
def part(p):
    return json.loads(re.search(r'textContent\+=("(?:\\.|[^"\\])*")',p.read_text(),re.S)[1])
rows=json.loads("".join(part(ROOT/f"assets/pnmap-hashEmbedded-0{i}.js") for i in (1,2)))
assert len(rows)==len({r["hashId"] for r in rows})==4692
app=(ROOT/"assets/pnmap-app-20261205-dso-host-only.js").read_text()
profiles=set(map(int,re.findall(r"^\s*(\d+):",re.search(r"^const pnOverviewProfiles=\{\r?\n([\s\S]*?)^\};",app,re.M)[1],re.M)))
featured=re.search(r"^const featuredImages = \{([\s\S]*?)^\};",app,re.M)[1]
offline=re.search(r"^const PN_FEATURED_OFFLINE_SPECS=(.*?);\s*$",app,re.M)[1]
q=[r for r in rows if r["hashId"] not in profiles and r["id"] not in featured and r["id"] not in offline and r["hashStatus"] in ("T","L") and r["dec"]>=-29 and (r["major"] or 0)>=15]
# Classification conflict noted in previous audit; no image approval.
reviewed=set()
for file in ("ps1-trial-review-20261213.json","ps1-batch2-review-20261213.json","ps1-batch3-review-20261213.json","ps1-batch4-review-20261213.json"):
    ledger=json.loads((ROOT/"pnmap-pn-image-audit"/file).read_text())
    reviewed.update(r["id"] for r in ledger.get("results",[]))
    reviewed.update(r if isinstance(r,int) else r["id"] for r in ledger.get("registered",[]))
    if isinstance(ledger.get("held"),list):
        reviewed.update(ledger["held"])
    else:
        assert len(ledger["results"])==ledger["processed"], "incomplete trial ledger"
assert len(reviewed)==544, "review ledger inconsistency"
q=[r for r in q if r["hashId"]!=2573 and r["hashId"] not in reviewed]
def lat(r):
    m=re.search(r"[+-](\d+(?:\.\d+)?)(?:[A-Za-z]*)$",r["id"])
    return float(m.group(1)) if m else -1.0
# All large eligible targets, then moderate extended targets away from the plane.
large=sorted((r for r in q if r["major"]>=300),key=lambda r:-r["major"])
medium=sorted((r for r in q if 20<=r["major"]<=150),key=lambda r:(r["hashStatus"]!="T",-lat(r),-r["major"]))
rest=sorted((r for r in q if r["major"]<300 and not 20<=r["major"]<=150),key=lambda r:(r["hashStatus"]!="T",-lat(r),-r["major"]))
targets=(large+medium+rest)[:200]
assert len(targets)==len({r["hashId"] for r in targets})
write("candidate-plan.json",{"eligible":len(q),"targets":targets,"existingProfiles":len(profiles),"rights":RIGHTS})
s=requests.Session();s.headers["User-Agent"]="PNmap bounded PS1 public image review"
start=time.monotonic()
def req(method,url,**kw):
    time.sleep(1.5)
    r=s.request(method,url,timeout=(10,60),**kw)
    if r.status_code in (429,503):raise RuntimeError("Upstream stop "+str(r.status_code))
    r.raise_for_status()
    return r
result=[]; images=[]
if targets:
    coords="".join(f'{t["ra"]:.8f} {t["dec"]:.8f}\n' for t in targets)
    table=req("POST",BASE+"ps1filenames.py",data={"filters":"gri","type":"stack"},files={"file":("positions.txt",coords,"text/plain")}).text
    (OUT/"ps1-filenames.txt").write_text(table)
    lines=[l.split() for l in table.splitlines() if l.strip()]
    assert lines and {"ra","dec","filter","filename","projcell","subcell"}<=set(lines[0]),"unexpected filename response"
    cols=lines[0]; entries=[dict(zip(cols,l)) for l in lines[1:] if len(l)==len(cols)]
    for t in targets:
        rec={"id":t["hashId"],"png":t["id"],"target":t,"state":"not_approved","rights":RIGHTS}
        try:
            bands=defaultdict(dict)
            for e in entries:
                if abs(float(e["ra"])-t["ra"])>0.0001 or abs(float(e["dec"])-t["dec"])>0.0001:continue
                if e["filter"] in "gri" and e["filename"].startswith("/") and e["filename"].endswith(".fits"):
                    bands[(e["projcell"],e["subcell"])][e["filter"]]=e["filename"]
            choices=[(k,v) for k,v in bands.items() if set(v)==set("gri")]
            if len(choices)!=1:raise ValueError("no unique three-filter stack skycell")
            cell,b=choices[0]
            size=min(4000,max(240,math.ceil(t["major"]*2.5/0.25)))
            params={"ra":t["ra"],"dec":t["dec"],"size":size,"output_size":640,"format":"jpg","red":b["i"],"green":b["r"],"blue":b["g"]}
            with req("GET",BASE+"fitscut.cgi",params=params,stream=True) as r:
                data=bytearray()
                for chunk in r.iter_content(65536):
                    data.extend(chunk)
                    if len(data)>8*1024*1024:raise ValueError("byte cap")
                url=r.url
            with Image.open(io.BytesIO(data)) as im:
                im.load()
                if im.format!="JPEG" or min(im.size)<256 or im.convert("L").getextrema()[0]==im.convert("L").getextrema()[1]:raise ValueError("invalid image")
                dim=im.size
            name=f'{t["hashId"]}.jpg';(OUT/name).write_bytes(data)
            rec.update(state="review_pending",image=name,sha256=hashlib.sha256(data).hexdigest(),dimensions=dim,url=url,skycell=cell,bands=b,fovArcsec=size*.25)
            images.append((t,name))
        except (requests.ConnectionError,requests.Timeout,RuntimeError) as e:rec.update(error=str(e),stopped=True)
        except Exception as e:rec["error"]=str(e)
        result.append(rec);write("results.json",result)
        if rec.get("stopped"):break
for i in range(0,len(images),12):
    batch=images[i:i+12];sheet=Image.new("RGB",(1024,math.ceil(len(batch)/4)*282),"#111111");draw=ImageDraw.Draw(sheet)
    for n,(t,f) in enumerate(batch):
        x,y=n%4*256,n//4*282
        with Image.open(OUT/f) as im:
            im.thumbnail((256,256));sheet.paste(im,(x,y+25))
        draw.text((x+3,y+3),f'{t["hashId"]} {t["name"]}',fill="white")
    sheet.save(OUT/f"review-{i//12+1:03d}.jpg",quality=90)
write("summary.json",{"eligible":len(q),"planned":len(targets),"processed":len(result),"images":len(images),"stopped":any(r.get("stopped") for r in result),"elapsedSeconds":round(time.monotonic()-start,1)})
