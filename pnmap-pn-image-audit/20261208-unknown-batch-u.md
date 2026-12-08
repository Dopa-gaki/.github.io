# Unknown batch U — 2026-12-08 JST

Base: 20261208-reconciled-queue-unknown-t.json (3847f4de36adfcce26656c9a2acfcc052aab9f7b).
Twelve previously unattempted entries included in four grouped RP-number searches, four grouped exact RPJ-alias searches, one grouped image search, and 12 individual exact catalogue lookups. These are initial search attempts, not complete image vetting.

| HASH | RP | Original RPJ alias | H-alpha diameter (arcsec) | Original catalogue notes (paraphrased) |
|---:|---:|---|---:|---|
|7305|577|053632−702925|7.3|Faint diffuse elliptical, H-alpha only|
|7306|580|053638−702505|6.0|Faint diffuse elliptical; RP2006 I also reports point-like centre|
|7307|589|052637−702907|5.3|Bright round, emission toward east|
|7308|590|052223−703355|4.2|Faint diffuse irregular|
|7309|594|052711−702623|4.3|Faint elliptical, H-alpha only|
|7311|604|053328−712450|4.7|Faint diffuse round, H-alpha only; beware RP603 at separation ~7 arcsec|
|7312|607|052803−704239|4.0|Bright round, H-alpha only|
|7314|614|054206−703026|10.0|Elliptical, obscured by a star|
|7317|619|054153−710415|5.4|Faint elliptical, obscured by a star|
|7318|620|054553−705516|6.0|Faint diffuse round, H-alpha only|
|7320|622|054221−705708|7.4|Faint diffuse irregular, H-alpha only|
|7321|624|053935−704726|10.0|Faint diffuse irregular, H-alpha only|

Sources and verification:
- Reid & Parker 2006 II, Table 7 https://academic.oup.com/view-large/20896633 ; exact rows 339, 342, 236, 194, 242, 781, 249, 877, 875, 911, 879, 850 in retrieved HTML. All 12 have earlier RP-coordinate matches in the inherited rpIdentity ledger (confirm by ID when updating). No HASH diameter or classification edits.
- https://archive.stsci.edu/hst/mcpn/lmc_morph.html : actual returned image is SMP/J objects montage, not verified as any of these 12. Excluded.
- https://datalab.noirlab.edu/data/demcels : DR1 narrowband image access, approximately 1.1–1.3 arcsec median seeing; example SMP83 not among verified target aliases. Actual SIA request for RP577 https://datalab.noirlab.edu/sia/demcels_dr1?POS=84.13683,-70.49063&SIZE=0.01 inaccessible.
- RP577 DSS2 colour cutout https://alasky.cds.unistra.fr/hips-image-services/hips2fits?hips=CDS%2FP%2FDSS2%2Fcolor&width=256&height=256&fov=0.015&projection=TAN&ra=84.13683&dec=-70.49063&format=jpg inaccessible.
- HLA documented SIA endpoint https://hla.stsci.edu/hla_help.html ; new alternate observation-footprint request for RP604 https://hla.stsci.edu/cgi-bin/hlaSIAP.cgi?POS=83.36721,-71.41408&SIZE=0.01 inaccessible. It is a metadata query, not a photo. No non-detection conclusion.
- https://doi.org/10.1093/mnras/stt2385 article access failed; no supplementary imagery obtained. The 2024 OGLE paper search result is photometry, not a verified standalone image of these 12.

12 initial search attempts, 12 catalogue associations, zero direct individual target images inspected, zero full vetting, zero adoptions, zero permission-confirmed retry additions. Unknown initial attempts 316→328; provenance 244→256 (catalogue level); unresolved 72 unchanged; remaining 350→338. Representatives 173, retry 19 unchanged. No app/index edits, no public browser verification, 100-target goal not met, historic ledger exhaustive deduplication incomplete. Next RP637 onward. Archive access failures are not evidence of absence.
