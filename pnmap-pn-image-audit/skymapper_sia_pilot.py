#!/usr/bin/env python3
"""Bounded public SkyMapper DR4 SIA metadata pilot; no image publishing."""
import csv, io, json, sys, time
from pathlib import Path
import requests
OUT=Path(sys.argv[1]); OUT.mkdir(parents=True,exist_ok=True)
plan=json.loads(Path("pnmap-pn-image-audit/skymapper-dr4-pilot-plan-20261213.json").read_text())
targets=plan["targets"]
assert len(targets)<=12 and len({t["hashId"] for t in targets})==len(targets)
s=requests.Session(); s.headers["User-Agent"]="PNmap bounded SkyMapper DR4 SIA research review"
base="https://api.skymapper.nci.org.au/public/siap/dr4/query"
result=[]
start=time.monotonic()
for t in targets:
    rec={"id":t["hashId"],"target":t,"state":"metadata_only_not_approved"}
    try:
        time.sleep(1.5)
        params={"POS":f'{t["ra"]},{t["dec"]}',"SIZE":t["fovDeg"],"BAND":"g,r,i","FORMAT":"image/fits","INTERSECT":"COVERS","RESPONSEFORMAT":"CSV","VERB":3}
        with s.get(base,params=params,timeout=(10,45),stream=True) as r:
            if r.status_code in (429,503):raise RuntimeError("upstream stop "+str(r.status_code))
            r.raise_for_status()
            data=bytearray()
            for chunk in r.iter_content(65536):
                data.extend(chunk)
                if len(data)>4*1024*1024:raise ValueError("metadata byte cap")
            rec["query"]=r.url
        (OUT/f'{rec["id"]}.csv').write_bytes(data)
        tab=csv.DictReader(io.StringIO(data.decode("utf-8-sig")))
        rows=list(tab)
        rec.update(columns=tab.fieldnames,rows=len(rows),state="metadata_returned_not_approved")
    except (requests.ConnectionError,requests.Timeout,RuntimeError) as e:
        rec.update(error=str(e),stopped=True)
    except Exception as e:rec["error"]=str(e)
    result.append(rec)
    (OUT/"results.json").write_text(json.dumps(result,indent=2)+"\n")
    if rec.get("stopped"):break
(OUT/"summary.json").write_text(json.dumps({"planned":len(targets),"processed":len(result),"metadataReturned":sum(x.get("state")=="metadata_returned_not_approved" for x in result),"elapsedSeconds":round(time.monotonic()-start,1),"stopped":any(x.get("stopped") for x in result)},indent=2)+"\n")
