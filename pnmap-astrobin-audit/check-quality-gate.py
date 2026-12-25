#!/usr/bin/env python3
"""Validate compact audit summaries; report exceptions rather than re-searching.
Usage: python check-quality-gate.py summary.json [other.json ...]
Each file contains an object or a list of objects; verify evidence independently only for exceptions/sample.
"""
import argparse,json,sys
from pathlib import Path
def check(row):
    errors=[]
    for key in ("name","hash_id","png","queries","N","T","F","A","U","K","R","lost_ids","verdict","evidence"):
        if key not in row: errors.append("missing "+key)
    if errors:return errors
    if not all(isinstance(row[k],int) and not isinstance(row[k],bool) and row[k]>=0 for k in ("N","T","F","A","U","K","R")):
        return ["counts must be nonnegative integers"]
    if row["N"]!=sum(row[k] for k in ("T","F","A","U")):errors.append("N != T+F+A+U")
    if not 0<=row["R"]<=row["K"] or row["R"]>row["T"]:errors.append("invalid known true recall R/K")
    lost=row["lost_ids"]
    if not isinstance(lost,list) or len(set(map(str,lost)))!=row["K"]-row["R"]:errors.append("lost IDs inconsistent with K-R")
    q=row["queries"]
    if not isinstance(q,list) or not q:errors.append("missing query records")
    else:
        modes=set()
        for a in q:
            if not isinstance(a,dict) or not all(k in a for k in ("mode","url","title_description_only","terms","total","checked")):
                errors.append("incomplete query record");continue
            modes.add(a["mode"])
            if not str(a["url"]).startswith("https://app.astrobin.com/"):errors.append("missing native AstroBin URL")
            if not isinstance(a["title_description_only"],bool):errors.append("title_description_only requires boolean")
            if not all(isinstance(a[k],int) and not isinstance(a[k],bool) and a[k]>=0 for k in ("total","checked")) or a["checked"]>a["total"]:errors.append("invalid query coverage")
        if "ANY" not in modes:errors.append("missing ANY comparison")
        if "ALL" not in modes and not row.get("and_unnecessary_reason"):errors.append("missing ALL comparison or reason")
    if row["verdict"] not in ("complete","hold"):errors.append("verdict invalid")
    if row["verdict"]=="complete":
        if row["K"]!=row["R"]:errors.append("complete loses known images")
        if row["U"] and not row.get("uncertainty_does_not_affect_decision_reason"):errors.append("complete with unresolved cards")
        if not row.get("decision_reason"):errors.append("complete missing decision reason")
    if not row["evidence"]:errors.append("missing evidence")
    return errors
def main():
    p=argparse.ArgumentParser();p.add_argument("files",nargs="+");args=p.parse_args()
    count=complete=hold=bad=0;seen=set()
    for f in args.files:
        try:
            data=json.loads(Path(f).read_text(encoding="utf-8")); rows=data if isinstance(data,list) else [data]
        except Exception as ex: print(f"{f}: parse error: {ex}");bad+=1;continue
        for row in rows:
            if not isinstance(row,dict):print(f"{f}: non-object");bad+=1;continue
            count+=1;errs=check(row);ident=row.get("hash_id")
            if ident in seen:errs.append("duplicate HASH across inputs")
            seen.add(ident)
            if errs:bad+=1;print(f"{row.get('name','?')} ({ident}): "+ "; ".join(errs))
            elif row["verdict"]=="complete":complete+=1
            else:hold+=1
    print(f"records={count}, structurally_valid_complete={complete}, valid_hold={hold}, exceptions={bad}")
    return int(bool(bad))
if __name__=="__main__":raise SystemExit(main())
