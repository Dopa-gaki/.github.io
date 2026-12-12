"""Publish only the manually reviewed Gemini atlas selections, from the pinned artifact."""
import hashlib, json, re, sys
from pathlib import Path
from PIL import Image

root=Path(".")
audit=root/"pnmap-pn-image-audit"
review_path=audit/"gemini-gmos-2026-atlas-review-20261212.json"
review=json.loads(review_path.read_text())
src=Path(sys.argv[1])
record=json.loads((src/"record.json").read_text())
results=json.loads((src/"results.json").read_text())
assert record["id"]==23402867 and record["metadata"]["license"]["id"]=="cc-by-4.0" and record["metadata"]["access_right"]=="open"
assert review["artifact_id"]==16593658934 and review["registered"]==0
assert len(results)==len(review["rows"])==54
lookup={r["target"]["id"]:r for r in results}
files={f["key"]:f for f in record["files"]}
assert len(lookup)==54
app=root/"assets/pnmap-app-20261205-dso-host-only.js"
index=root/"index.html"
s=app.read_text()
m=re.search(r"^const pnOverviewProfiles=\{\r?\n([\s\S]*?)^\};",s,re.M)
assert m
profiles=m.group(1)
existing=set(map(int,re.findall(r"^\s*(\d+):",profiles,re.M)))
featured=re.search(r"^const featuredImages = \{([\s\S]*?)^\};",s,re.M).group(1)
offline=re.search(r"^const PN_FEATURED_OFFLINE_SPECS=(.*?);\s*$",s,re.M).group(1)
dest=root/"assets/pnmap-gemini-atlas-20261212"
assert not dest.exists()
dest.mkdir(parents=True)
added=[]
lines=[]
for row in review["rows"]:
    i=row["id"]
    r=lookup[i]
    for key in ("id","png","name","ra","dec","major","classification"):
        assert r["target"][key]==row[key], (i,key)
    assert r["originalKey"]=="PN G"+row["png"]+" Ha.png",i
    meta=files[r["originalKey"]]
    raw=(src/r["file"]).read_bytes()
    assert len(raw)==meta["size"] and "md5:"+hashlib.md5(raw).hexdigest()==meta["checksum"]==r["md5"]
    assert hashlib.sha256(raw).hexdigest()==r["sha256"] and r["license"]=="CC BY 4.0"
    im=Image.open(src/r["file"])
    assert im.format=="PNG" and im.size==(1800,1500)
    row["original_sha256"]=r["sha256"]
    row["original_key"]=r["originalKey"]
    row["original_url"]=r["url"]
    if row["decision"]!="approved_pending_publication":
        continue
    assert row["classification"] in ("T","L") and (row["major"] is None or row["major"]<300)
    assert i not in existing and row["png"] not in featured and row["png"] not in offline, (i,"existing image")
    output=dest/f"{i}.jpg"
    crop=im.convert("RGB").crop(tuple(review["crop"]))
    assert crop.size==(1198,1198)
    crop.save(output,quality=92,subsampling=0,optimize=False)
    with Image.open(output) as check:
        assert check.size==(1198,1198) and check.format=='JPEG'
        check.load()
    sha=hashlib.sha256(output.read_bytes()).hexdigest()
    url="https://dopa-gaki.github.io/.github.io/"+output.as_posix()
    release={"label":row["name"]+" · Gemini GMOS Hα · single-band intensity pseudocolor · 1198×1198",
      "credit":"R. A. Pignata, W. A. Weidmann & D. Mast / Gemini GMOS · CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) · original intensity palette; axes cropped and JPEG encoded; original central-star candidate marks retained when present",
      "source":"https://doi.org/10.5281/zenodo.23402867","url":url,
      "field":"Author's target-centered Hα field","reviewedSha256":sha}
    profile={"size":1198,"surveys":["release"],"limited":True,"releases":[release]}
    lines.append("  "+str(i)+":"+json.dumps(profile,ensure_ascii=False,separators=(",",":")))
    row.update(decision="registered",asset=output.as_posix(),published_sha256=sha)
    added.append(i)
assert len(added)==46 and len(set(added))==46
new_profiles=profiles.rstrip().rstrip(",")+",\n"+",\n".join(lines)+"\n"
out=s[:m.start(1)]+new_profiles+s[m.end(1):]
assert len(set(map(int,re.findall(r"^\s*(\d+):",new_profiles,re.M))))==len(existing)+46
app.write_text(out)
old=index.read_text()
new,n=re.subn(r'(assets/pnmap-app-20261205-dso-host-only\.js\?v=[^"]+)(")',r'\1-gemini-atlas46\2',old,count=1)
assert n==1 and old!=new
index.write_text(new)
review.update(registered=46,publication="static cropped JPEG assets; profile and cache key updated in the same commit")
review_path.write_text(json.dumps(review,ensure_ascii=False,indent=2)+"\n")
handoff=audit/"HANDOFF.md"
h=handoff.read_text()
h+="\n- Gemini GMOS atlas publication (2026-12-12 JST): pinned artifact 16593658934 / run 48923511947, all 54 originals reviewed; 46 approved and 8 held. All file identities, size, MD5, SHA256, PNG dimensions, CC BY 4.0 metadata, existing profile/featured exclusions rechecked. Fixed 1198×1198 crop excludes coordinate axes; source palette/central-star marks retained; JPEG encoding and provisional single-band pseudocolor disclosed. Static assets, 46 new profiles, cache key, and per-target review updated atomically; no replacement. Baseline 1158/4692 per preceding ledger, +46 = 1204/4692 if no intervening registrations; residual 3488; large 31/88 unchanged. Public browser rendering and independent WCS remain unverified. See gemini-gmos-2026-atlas-review-20261212.json and Library /PNmap_Gemini_Atlas_20261212.zip. Next: re-fetch main, verify new profiles/assets and actual total, then seek further new multiband candidates. AstroBin and non-image UI untouched.\n"
handoff.write_text(h)
print("Prepared",len(added),"new profiles; all approved images verified; existing profiles",len(existing))
