# Unknown batch AK — 2026-12-08 JST

Base queue: 20261208-reconciled-queue-unknown-aj.json (d05cf9480c0b2c922a7f790b88aaa190f385ce6e). Twelve unattempted targets searched by RP number (individual or grouped), legacy name searches, HST gallery and image search, catalogue PDF screenshots. Reid & Parker 2006 Table6/7 printed pp21,24 (PDF index20,23): https://arxiv.org/pdf/astro-ph/0610152 .

| HASH | RP | Alias | Catalogue H-alpha diameter arcsec | Outcome |
|---|---|---|---:|---|
|7615|1676|RPJ 050454-704309|3.2|catalogue; strong [O III] and B/A continuum in Reid 2014|
|7617|1678|SMP17 / LM1-12 / N96|13.3|new coordinate match 0.006 arcsec; HST 9077 visit55 withdrawn|
|7619|1680|SMP20 / LM2-5|11|new match 0.004 arcsec; HST PC imaging measurement candidate|
|7620|1681|SMP22|8.6|new match 0.009 arcsec; HST 9077 visit56 withdrawn|
|7621|1682|SMP24|6.7|new match 0.014 arcsec; no target photo located|
|7623|1684|Sa105|6|new match 0.017 arcsec; visit4N withdrawn|
|7626|1687|Mo12|4.7|new match 0.004 arcsec; visit3E withdrawn|
|7627|1688|Mo13|5.4|new match 0.005 arcsec; visit3F withdrawn|
|7628|1689|Mo16|5.4|new match 0.005 arcsec; visit3I withdrawn|
|7629|1694|RPJ 045534-700220|4|existing match 0.064 arcsec; faint diffuse H-alpha|
|7630|1695|RPJ 045233-700043|11.5|existing match 0.040 arcsec; DSS2 retrieval inaccessible|
|7631|1696|RPJ 050446-695508|5.4|existing match 0.056 arcsec; H-alpha|

Coordinate verification: independently decoded current assets/pnmap-hashEmbedded-01.js and -02.js, compared eight Table6 J2000 positions; all separations <=0.017 arcsec. No changes to catalogue diameters or classification.
Sources:
- https://archive.stsci.edu/hst/mcpn/lmc_gallery.html : none of LMC SMP17/20/22/24 listed; gallery explicitly All Rights Reserved.
- https://www.stsci.edu/hst-program-info/visits/?program=9077 : visits for SMP17/22, Sa105, Mo12/13/16 withdrawn. Does not rule out other observations.
- SMP20 HST PC imaging measurement 0.21 x 0.43 arcsec in conference paper Table1 search index: https://www.cambridge.org/core/services/aop-cambridge-core/content/view/66F5316487E4D357E93F616A208C6D7F/S0074180900170743a.pdf/div-class-title-imaging-of-magellanic-cloud-planetary-nebulae-by-the-hubble-space-telescope-div.pdf . Original image/product ID not retrieved or rights confirmed; add as observation-source candidate, not a permission-confirmed retry.
- https://academic.oup.com/mnras/article/438/3/2642/973750 : RP1676 spectrum described; no classification edits.
- https://academic.oup.com/mnras/article/405/2/1349/1187543 : Sa105 and Mo12 photometry.
- https://scispace.com/pdf/accurate-positions-and-finding-charts-of-known-planetary-3znkhbk0sr.pdf#page=13 : Mo13/Mo16 position index; chart not visually checked.
- RP1695 CDS DSS2 colour request inaccessible: https://alasky.cds.unistra.fr/hips-image-services/hips2fits?hips=CDS%2FP%2FDSS2%2Fcolor&width=256&height=256&fov=0.012&projection=TAN&ra=73.14154&dec=-70.01215&format=jpg . Access failure not evidence of no detection.
- ESA montage https://esahubble.org/images/opo0009a/ includes other objects, excluded. SMC SMP17/20/22/24 are different targets, excluded.

12 first-search attempts, 12 catalogue associations, 8 newly independently coordinate matched, 0 target original photos viewed, 0 fully vetted, 0 adopted, 0 new permission-confirmed retries. Unknown 506→518/666; provenance 429→441; unresolved77; remaining160→148. Representatives173 and retries19 unchanged. App/index unchanged; public UI not tested; old ledger exhaustive dedup incomplete; 100-target goal not reached. Next RP1697 onward.

Parallel-update reconciliation: another AK worker committed the same 12 IDs while this independent audit was running. All counts above describe the shared batch, not additional progress. Canonical queue is 20261208-reconciled-queue-unknown-ak.json, blob 878e0b7bd2381351bca16a0e0e8cce7f8b8ea18d. This audit is supplemental; additional new attempts 0. SMP17/22 HST 9077 visit55/56 withdrawal and independent SMP20 imaging reference retained. No app changes.
