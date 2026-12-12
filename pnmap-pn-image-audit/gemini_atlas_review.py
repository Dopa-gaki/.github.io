#!/usr/bin/env python3
"""Review only: exact atlas filename match, rights and checksum verification."""
import hashlib,json,re,time,io,math
from pathlib import Path
from urllib.parse import urlparse
import requests
from PIL import Image,ImageDraw
import argparse
def main(out):
    out.mkdir(parents=True,exist_ok=True)
    plan=json.loads(Path(__file__).with_name("gemini-gmos-2026-atlas-candidates.json").read_text())
    targets=[t for t in plan["rows"] if t["state"]=="candidate"]
    assert len(targets)==54==len({t["id"] for t in targets})
    s=requests.Session();s.headers["User-Agent"]="PNmap scientific atlas review"
    start=time.monotonic()
    def get(url):
        time.sleep(1.5)
        r=s.get(url,timeout=(10,60),stream=True)
        if r.status_code in (429,503):raise RuntimeError("Upstream stop: "+str(r.status_code))
        r.raise_for_status()
        return r
    with get("https://zenodo.org/api/records/23402867") as response:
        j=response.json()
    m=j["metadata"]
    assert m["doi"]=="10.5281/zenodo.23402867" and m["license"]["id"]=="cc-by-4.0" and m["access_right"]=="open"
    (out/"record.json").write_text(json.dumps(j,indent=2))
    files={f["key"]:f for f in j["files"]}
    records=[];images=[]
    for t in targets:
        rec={"target":t,"state":"not_approved"}
        try:
            key="PN G"+t["png"]+" Ha.png"
            assert re.fullmatch(r"PN G\d{3}\.\d[+-]\d{2}\.\d Ha\.png",key)
            f=files.get(key)
            if f is None:rec["reason"]="No exact filename"
            else:
                url=f["links"]["self"];u=urlparse(url)
                assert u.scheme=="https" and u.hostname=="zenodo.org" and u.path.startswith("/api/records/23402867/files/") and u.path.endswith("/content")
                assert 0<int(f["size"])<=12*1024*1024 and f["checksum"].startswith("md5:")
                data=bytearray()
                with get(url) as r:
                    for chunk in r.iter_content(65536):
                        data.extend(chunk)
                        if len(data)>12*1024*1024:raise ValueError("size cap")
                assert len(data)==f["size"] and hashlib.md5(data).hexdigest()==f["checksum"][4:]
                with Image.open(io.BytesIO(data)) as im:
                    im.load()
                    assert im.format=="PNG" and min(im.size)>=128 and im.convert("L").getextrema()[0]!=im.convert("L").getextrema()[1]
                    dim=im.size
                name=str(t["id"])+".png";(out/name).write_bytes(data)
                rec.update(state="review_pending",file=name,url=url,originalKey=key,md5=f["checksum"],sha256=hashlib.sha256(data).hexdigest(),dimensions=dim,license="CC BY 4.0")
                images.append((t,name))
        except (requests.Timeout,requests.ConnectionError,RuntimeError) as e:rec.update(error=str(e),stopped=True)
        except Exception as e:rec["error"]=repr(e)
        records.append(rec);(out/"results.json").write_text(json.dumps(records,indent=2))
        if rec.get("stopped"):break
    for offset in range(0,len(images),12):
        batch=images[offset:offset+12];sheet=Image.new("RGB",(1200,math.ceil(len(batch)/4)*280),"#111111");draw=ImageDraw.Draw(sheet)
        for i,(t,name) in enumerate(batch):
            x,y=i%4*300,i//4*280
            with Image.open(out/name) as im:
                im=im.convert("RGB");im.thumbnail((300,250));sheet.paste(im,(x+(300-im.width)//2,y+25))
            draw.text((x+4,y+3),str(t["id"])+" "+t["name"],fill="white")
        sheet.save(out/f"review-{offset//12+1:03d}.jpg",quality=94)
    (out/"summary.json").write_text(json.dumps({"requested":len(targets),"processed":len(records),"images":len(images),"stopped":any(r.get("stopped") for r in records),"elapsed":round(time.monotonic()-start,1)},indent=2))
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--out",type=Path,required=True);main(p.parse_args().out)
