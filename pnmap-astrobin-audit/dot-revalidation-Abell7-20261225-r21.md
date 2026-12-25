# Abell 7 / HASH 753 — Dot priority64 revalidation, 2026-12-25 JST 21:30 batch

**Status: HOLD; not counted as completed.** PNe search optimization only, no public config change. Prior native-comparison-20261218.jsonl examined only first 20 cards. Fresh cloud browser checked all result titles/cards (105 broad, 48 filtered OR, 32 filtered AND), not all individual image detail/annotation. Target PN G215.5-30.8, PK215-30.1. Exact bounded title match was used, not prefix match.

|Query / scope|Results / title cards read|Explicit target titles|Wrong subjects|Unresolved broad-only|
|---|---:|---:|---:|---:|
|ANY `"Abell 7" "Abell7" "PN G215.5-30.8" "PNG 215.5-30.8" "PK215-30.1" "PK 215-30.1"`, broad|105/105|43|5|57|
|Same ANY, titles/descriptions only|48/48|43|5|0|
|ALL `"Abell 7" "planetary nebula"`, titles/descriptions only|32/32|28|4|0|

Fresh observed search URLs:
- Broad ANY: https://app.astrobin.com/search?p=eJy7xahQklpRYqtq7qRqZFSWmFOaCqRVjR1BpKkzkHRMSs3JUTUyMIdwgSwkcXTBAD8g093I0FTPVNfYQM8CQ9odyMYt7Q2UAkkYYkhAtKHIARGIkZtYkpwRUlmAcLejXyRcNj8vpzI4NbEoOcMzLySzJCe12DEvxSW1OLkos6AkMz%2BvGKIrLTGnOFXV3EWtIDE91dYQTAVnVgGZBgYAM9RJpA%3D%3D
- Filtered ANY: https://app.astrobin.com/search?p=eJy7xShfklpRYqtq7qRqZFSWmFOaCqRVjR1BpKkzkHRMSs3JUTUyMIdwgSwkcXTBAD8g093I0FTPVNfYQM8CQ9odyMYt7Q2UAkkYYkhAtKHIARGIkZtYkpwRUlmAcLejXyRcNj8vpzI4NbEoOcMzLySzJCe12DEvxSW1OLkos6AkMz%2BvGKKrpAjob3MXtYLE9FRbQzAVnFkFZBoYAADpsElY
- Filtered ALL: https://app.astrobin.com/search?p=eJxFjk0OgkAMhU8zrkeMYcVilI0JO7hAwUYmqWUyU4zjybyKt7FI1KR57%2Btv%2BnoK3qUy5cEUxQ1oRnWzc4vuj6quRyJT2HJNlVYIBIwCMWuFsZ8JvgMaC1xBhrHL4X%2FQNc2vOzHlFiEO44k7L4TJ8bnGNEQfxE%2Bc1i2J%2BlBZbwJcsNp%2BrPUPRWvfvjE3xg%3D%3D

43 explicit target titles (IDs; prepend https://app.astrobin.com/i/):
hi8pfc,dyzfrc,hxdurk,fgixux,283387,wg2bpm,ojxf92,168799,bhlbn6,6d0mk9,d5ug4c,8jep6l,d38hvi,wmgnmz,tqy0vr,muwq8o,7xaipo,svza7a,p9pn36,eoqmau,397758,37kb6g,0bal9v,b8iokf,y87sq3,3xvula,8cr32u,4uh04g,04rpdz,4m8ic7,rh72nj,87xlhq,322893,nzs4u5,wmugvi,b5yt9h,8xbk3b,zehxnf,275382,285458,276188,ot6hqn,gjgfyk.

Wrong main subjects (title/field evidence): cuhre1 Abell72; dkstbu SH2-115; sjnji8 and zbhfv7 M38; r1qv5m Abell68. Filtered ALL excludes cuhre1 only; four remain. These are not counted as target. Some are likely prefix collisions.

57 broad-only ID titles not matching bounded target name, need detail/annotation/sky coverage check:
330840,3b0c4x,yabpe0,294833,274069,8pda34,bb6o4a,bksgmc,tuyf7k,iq2qgw,zqj8in,377269,230287,323045,bzosp1,2use3b,66lvse,vnsock,arhsh3,70165,scvlmr,07hfwm,wpdolj,p3ji8t,159040,40ni9i,2n9n0u,64at2w,cxhbvh,9px5x3,sn1frf,w3yymp,mste1p,8z1nci,uae4fn,j7py7u,y9nkji,5ijily,z9suio,cytqwg,ker6kg,vfzaw3,iivb3j,y8dkd0,o9yyej,s39i6k,316964,6h74b1,03uxms,au902m,dca3mk,np9c4z,vwf2us,meyg8c,0s8twr,s1a2s4,2o7w1j. Detail 2o7w1j is a compilation titled "The 25 Worst DSOs to Image From Your Backyard"; its rendered description does not explicitly show Abell 7 string, so still unresolved, not rejected without visual/annotation verification.

ALL set IDs:
hxdurk,ojxf92,0bal9v,8jep6l,p9pn36,eoqmau,37kb6g,d38hvi,6d0mk9,muwq8o,wg2bpm,hi8pfc,bhlbn6,dyzfrc,svza7a,4m8ic7,7xaipo,tqy0vr,fgixux,8cr32u,wmgnmz,zehxnf,b5yt9h,283387,ot6hqn,gjgfyk,dkstbu,168799,d5ug4c,r1qv5m,sjnji8,zbhfv7.

Decision: provisional filtered ANY retains all 43 explicitly titled target works (43/48 =89.6% title-confirmed). ALL retains 28/32=87.5% title-confirmed and drops 15 explicit positives; reject ALL. Filtered ANY removes all 57 broad-only titles but possible true field detections not yet evaluated; do not certify full recall. Prior 2026-12-18 wide 105 result query additionally used Abell-7, ARO 215, PN A66 07; prior count alone does not prove same complete set. Next: check broad-only 57 via detail/annotation; compare old full alias OR exact sets. Next parallel targets Abell33/39/6. No access block at this checkpoint.

## r22 cross-reference (2026-12-25 JST)
Gary Imm's post [398152, Planetary Nebulae Types](https://app.astrobin.com/i/398152) was visually verified while auditing Abell33: the panel labelled Abell 7 row5 column1 genuinely depicts the object. See [Abell33 r22 detail](dot-revalidation-Abell33-20261225-r22-detail.md). This is an actual composite panel, not annotation-only, and should be added to the verified target union. It was not in the previously captured 105 broad OR IDs according to the prior nonmatching-card records. Test candidate exact phrase `"Planetary Nebulae Types"` and verify result-set difference rather than assuming it will be recovered. Do not claim a new independent exposure; it may duplicate an existing image. HOLD unchanged.
