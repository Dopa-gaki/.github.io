# Unknown batch AA — 2026-12-08 JST

Base 20261208-reconciled-queue-unknown-z.json (558c9e036f4b54aa0a89b79812c86bdab3233f83). 12 RP-number search requests, nine RPJ-coordinate alias queries, three known-name queries, two grouped image searches, 12 exact Table 7 lookups, original Table 6 screenshots (PDF indexes 20–22). Three Table 6 aliases independently matched to current HASH coordinates. No individual target image retrieved.

| HASH | RP | Original designation | H-alpha diameter arcsec | Result |
|---:|---:|---|---:|---|
|7442|1081|RPJ 052628−665621|5.4|Table 7, faint, star west|
|7443|1084|RPJ 053308−664806|20.0|Table 7, circular arc near bright star; DSS2 request inaccessible|
|7444|1088|RPJ 052946−664130|4.3|Table 7, [N II] only|
|7445|1089|RPJ 052938−664217|4.0|Table 7, L classification in original; close RP1090|
|7446|1090|RPJ 052937−664216|4.4|Table 7, close RP1089/RP1086|
|7447|1092|RPJ 052217−664350|9.5|Table 7|
|7449|1095|RPJ 052404−663502|4.3|Table 7|
|7450|1114|SMP32 / N192 / LM1-20 / WS10|12.1|Table 6; verified coordinates; SIMBAD alias and radio literature; no target photograph|
|7453|1117|MG30|4.7|Table 6; verified coordinates; HST visit 1I withdrawn|
|7454|1118|Mo20|5.5|Table 6; verified coordinates; HST visit 3M withdrawn|
|7455|1148|RPJ 051901−711535|10.0|Table 7, faint diffuse irregular|
|7456|1168|RPJ 051412−705533|5.0|Table 7|

Sources:
- https://academic.oup.com/view-large/20896633 : nine exact Table 7 records (rows 234,317,268,267,266,190,210,153,127); inherited coordinate matches. RP1089/1090 are separated by ~6.2 arcsec, so do not use a shared unlabelled image. No HASH classification or diameter edits.
- https://arxiv.org/pdf/astro-ph/0610152 : visually inspected Table 6 screenshots PDF indexes 20–22; three aliases on printed p21.
- https://www.stsci.edu/hst-program-info/visits/?program=9077 : MG30 visit 1I and Mo20 visit 3M withdrawn; no SMP32 match on this report. Does not establish absence of other programs.
- https://archive.stsci.edu/hst/mcpn/lmc_gallery.html : SMP32 not listed; https://archive.stsci.edu/hst/mcpn/lmc_morph.html : montage of unrelated SMP targets. Second image search returned Getty montage of different SMP targets, excluded.
- https://simbad.idia.ac.za/simbad/sim-id?Ident=%403155862&Name=SSTISAGEMC+J050937.20-704908.6&submit=submit : SMP LMC 32 alias index; https://academic.oup.com/mnras/article/506/3/3540/6313301 : radio survey literature result; neither a verified target photograph.
- https://doi.org/10.1093/mnras/stt1609 : MG30 included among confirmed PNe.
- RP1084 request https://alasky.cds.unistra.fr/hips-image-services/hips2fits?hips=CDS%2FP%2FDSS2%2Fcolor&width=256&height=256&fov=0.015&projection=TAN&ra=83.28638&dec=-66.80174&format=jpg inaccessible via web tool. Access failure not non-detection.
- Current HASH embedded data parsed jointly and matched to original Table 6:
[
  {
    "id": 7450,
    "alias": "SMP32 / N192 / LM1-20 / WS10",
    "localRa": 77.40513,
    "localDec": -70.81892,
    "originalRa": 77.405125,
    "originalDec": -70.81891666666667,
    "separationArcsec": 0.01338
  },
  {
    "id": 7453,
    "alias": "MG30",
    "localRa": 78.56121,
    "localDec": -70.84208,
    "originalRa": 78.56120833333333,
    "originalDec": -70.84208333333333,
    "separationArcsec": 0.01216
  },
  {
    "id": 7454,
    "alias": "Mo20",
    "localRa": 77.79533,
    "localDec": -71.174,
    "originalRa": 77.79533333333335,
    "originalDec": -71.174,
    "separationArcsec": 0.00387
  }
]

12 initial search attempts, 12 catalogue provenance associations, individual target photos inspected 0, full vetting 0, adoption 0, permission-confirmed retry additions 0. Unknown initial attempts 386→398, provenance 310→322, unresolved 76 unchanged, remaining 280→268. Representatives 173, retry 19 unchanged. No app/index changes; public browser verification not done; older-ledger exhaustive deduplication incomplete; 100-target goal not met. Next RP1183 onward.
