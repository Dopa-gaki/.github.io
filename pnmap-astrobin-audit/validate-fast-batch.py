#!/usr/bin/env python3
"""Validate fast-path audit identity and minimal evidence before counting a batch.
Usage: python3 validate-fast-batch.py INPUT.json RESULT.json
Read-only. Does not query AstroBin or certify that observations are true.
"""
import collections
import json
import sys
from pathlib import Path

def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    source, audit = (json.loads(Path(p).read_text(encoding="utf-8")) for p in sys.argv[1:])
    expected = source if isinstance(source, list) else source.get("rows", source.get("results", []))
    actual = audit.get("results", audit.get("rows", []))
    eid = [r.get("h", r.get("hashId")) for r in expected]
    aid = [r.get("h", r.get("hashId")) for r in actual]
    errors = []
    if None in eid or None in aid:
        errors.append("missing HASH ID")
    for label, ids in (("input", eid), ("result", aid)):
        dup = sorted(h for h,n in collections.Counter(ids).items() if n > 1)
        if dup:
            errors.append(f"{label} duplicate HASH: {dup}")
    missing, unexpected = set(eid)-set(aid), set(aid)-set(eid)
    if missing:
        errors.append(f"assigned but missing: {sorted(missing)}")
    if unexpected:
        errors.append(f"unassigned result: {sorted(unexpected)}")
    # Reject the entire batch for set mismatch; no partial or speculative counting.
    if not errors:
        by_id = {r.get("h", r.get("hashId")): r for r in expected}
        for obs in actual:
            hid = obs.get("h", obs.get("hashId"))
            base = by_id[hid]
            verdict = str(obs.get("strict", obs.get("verdict", ""))).lower()
            if verdict not in {"confirmed", "complete", "hold"}:
                errors.append(f"{hid}: missing or unrecognized verdict")
                continue
            if verdict == "hold":
                if not (obs.get("reason") or obs.get("note") or obs.get("next") or obs.get("N") is not None):
                    errors.append(f"{hid}: HOLD without evidence or reason")
                continue
            if obs.get("mode") != "ANY" or obs.get("td") is not False:
                errors.append(f"{hid}: actual broad ANY/TD-off missing")
            if obs.get("N") == 0 and obs.get("visible0") is not True:
                errors.append(f"{hid}: zero not visibly verified")
            if isinstance(obs.get("N"), int) and 0 < obs["N"] <= 20:
                ids = obs.get("ids", [])
                if len(set(ids)) != obs["N"]:
                    errors.append(f"{hid}: incomplete or duplicate small-result IDs")
                if not all(k in obs for k in ("T","F","A","U")) or sum(obs.get(k,0) for k in ("T","F","A","U")) != obs["N"]:
                    errors.append(f"{hid}: classification counts missing/inconsistent")
            if not isinstance(obs.get("N"), int) or obs["N"] < 0:
                errors.append(f"{hid}: invalid actual result count")
            if "url" in obs and obs["url"] != base.get("broadURL"):
                errors.append(f"{hid}: URL differs from assigned broadURL (document new query separately)")
    if errors:
        print("FAIL — no batch count")
        print("\n".join(errors))
        return 1
    print(f"PASS — {len(eid)} distinct assigned HASH IDs match; human spot-check still required.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
