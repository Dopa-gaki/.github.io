# Priority-catalog pass 2 — 2026-12-08 JST

13 newly searched priority objects; no prior logged priority target repeated. 3 optical portraits adopted, 10 not adopted. Direct JPEGs of adopted entries inspected. Existing survey fallbacks preserved. No actual AstroBin search UI testing or public PNmap browser runtime test.

## Adopted (3)
- 611 | NGC 7139 | 86 arcsec | PN G104.1+07.9 | https://www.astropix.org/image/noirlab/noao-n7139gottschalk | https://storage.noirlab.edu/media/archives/images/screen/noao-n7139gottschalk.jpg | optical LRGB, 3.5′×3.5′; native 621×621, preview 1000×1000. Clear complete red circular shell; KPNO/NOIRLab/NSF/AURA/Gert Gottschalk and Sibylle Froehlich/Adam Block, explicit CC BY 4.0 in AstroPix metadata. Rejected alternative Commons wide-field image (https://commons.wikimedia.org/wiki/File:Planetary_Nebula_NGC_7139_in_Cepheus.jpg), as nebula occupies only ~4% of image width.
- 775 | NGC 2438 | 80.7 arcsec | PN G231.8+04.1 | https://commons.wikimedia.org/wiki/File:Noao-n2438bies.jpg | https://storage.noirlab.edu/media/archives/images/screen/noao-n2438bies.jpg | clear red-green circular shell, 1000×1005 source, KPNO/NOIRLab/NSF/AURA/Nicole Bies and Esidro Hernandez/Adam Block, CC BY 4.0 per file page and metadata. Liverpool alternative rejected because file description incorrectly names NGC 5746. NASA Hubble WFPC2 image has stepped frame; selected clean KPNO image instead.
- 94 | NGC 6369 | 72 arcsec | PN G002.4+05.8 | https://esahubble.org/images/opo0225a/ | https://cdn.esahubble.org/archives/images/large/opo0225a.jpg | original 1450×1450, directly inspected JPEG; colored ring and outer extensions visible, NASA/ESA and The Hubble Heritage Team (STScI/AURA), CC BY 4.0 per ESA/Hubble copyright policy https://esahubble.org/copyright/. ESO MUSE alternative 1.03′×1.04′ is narrower than HASH major extent.

## Candidate not adopted (7)
- 475 | Abell 46 | 97 arcsec | https://app.astrobin.com/i/ws6ht2 | image lead, reuse not verified; title is relevant, actual AstroBin search UI not tested.
- 466 | Abell 59 | 94 arcsec | https://app.astrobin.com/i/9701jb | image lead, reuse not verified.
- 1274 | NGC 6563 | 92 arcsec | https://www.eso.org/public/images/eso1724j/ and https://www.eso.org/public/images/eso1724c/ | MUSE comparison/single view field ~62 arcsec narrower than catalog extent; not chosen for full-nebula portrait.
- 4107 | M 1-28 | 87 arcsec | https://app.astrobin.com/i/i5yeca | exact Minkowski designation lead, reuse not verified.
- 369 | NGC 6772 | 80.7 arcsec | https://apod.nasa.gov/apod/ap030614.html | animated multi-object compilation; https://academic.oup.com/mnras/article/429/2/973/1033039 infrared/optical scientific composite; no independently verified suitable optical portrait.
- 756 | Abell 18 | 80 arcsec | https://app.astrobin.com/i/xf3vgc | image lead, reuse not verified.
- 1097 | NGC 6072 | 74.3 arcsec | https://esawebb.org/images/weic2514a/ | NIRCam infrared image available, but optical representative prioritized; no qualifying optical portrait verified.

## No qualifying image in initial search (3)
- 321 | Abell 60 | 94 arcsec | exact-name and grouped search; no eligible portrait identified.
- 593 | Abell 73 | 80 arcsec | https://www.reinervogel.net/Abell_PN/Abell_PN.html | observational catalogue; exact-name/grouped search no qualifying portrait verified.
- 733 | Abell 19 | 75 arcsec | same observational catalogue; exact-name/grouped search no qualifying portrait verified.

Counts: 13 initial searches (not 13 full visual audits), 3 adopted; priority passes 1–2 cumulative 26 initial searches, 6 adopted. Small manual passes 1–3 plus priority passes 1–2 cumulative 113 initial searches. Small representative registrations 76/3053 per prior baseline 73 +3; large 30/88 unchanged. Current queue re-extraction using direct HASH names + embedded aliases, prior small/priority logs, large cutoff, registered release/featured and preliminary IDs yielded 305 pending out of 393 before this pass; 292 after. This differs from previously reported 299 because previous exclusion parsing was broader; denominator and remaining counts provisional until historical crossmatches and all older records reconcile. Do not repeat any of these 13 IDs, whether adopted or not.

App commit 27ae49c74ea671a2bd79d113abddb812d70b4433; index commit c916ead59104a65b2ed2fdb86c264408cef88894. Both exact re-fetch verified; profile JSON parsing checked. Browser runtime not tested.
