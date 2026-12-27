// PNmap Imaging Advisor. Dimensions in mm, pixels in µm, angles in arcsec.
function mountPNAdvisor(api) {
  // Manufacturer-backed catalog; legacy 11 / 8 remain first in their original order.
  // Source records are also published in the separate catalog JSON files.
  const scopes = [{"name":"Sky-Watcher HAC125DX","D":125,"f":250,"opticalType":"Honders prime-focus astrograph","manufacturer":"Sky-Watcher","sourceURL":"https://www.skywatcher.jp/news/hac125dx.html","imageCircle":16,"obstructionDiameter":53,"verified":true,"id":"sSky-Watcher%20HAC125DX","cameraMount":"front-mounted astronomical CMOS; M42 male backfocus 6.5 mm, female 12.5 mm; 31.7 mm sleeve","blockedCameraGroups":["DSLR","mirrorless"],"mountEvidenceURL":"https://www.skywatcher.jp/product/telescope.ota/other.html","knownMountAliases":["hac125dx","hac125"]},{"name":"Vixen R200SS","D":200,"f":800,"opticalType":"Newtonian reflector","manufacturer":"Vixen","sourceURL":"https://global.vixen.co.jp/en/vixen_cms/wp-content/uploads/manual/Manual_R200SS_UGE.pdf#page=4","verified":true,"id":"sVixen%20R200SS"},{"name":"Sky-Watcher MAK127","D":127,"f":1500,"opticalType":"Maksutov-Cassegrain","manufacturer":"Sky-Watcher","sourceURL":"https://www.skywatcher.jp/product/astronomical_telescope_set/virtuoso_gtiseries.html","variant":"Japanese MAK127; USA Skymax127 lists 1540mm, not same specification","verified":true,"id":"sSky-Watcher%20MAK127"},{"name":"Askar 65PHQ","D":65,"f":416,"opticalType":"Quintuplet flat-field refractor","manufacturer":"Askar","sourceURL":"https://www.sharpstar-optics.com/Products_1/39.html","imageCircle":44,"verified":true,"id":"sAskar%2065PHQ"},{"name":"Takahashi FSQ-106ED","D":106,"f":530,"opticalType":"Petzval flat-field refractor","manufacturer":"Takahashi","sourceURL":"https://www.takahashijapan.com/ct-products/prod-pdf/FSQ-106ED.pdf#page=3","imageCircle":88,"verified":true,"id":"sTakahashi%20FSQ-106ED"},{"name":"ZWO FF80","D":80,"f":600,"opticalType":"APO refractor","manufacturer":"ZWO","sourceURL":"https://www.zwoastro.com/product/zwo-ff80-apo/","verified":false,"note":"Official product exists, numeric specs are not text-accessible from this source. Keep current values pending independent official numeric verification; do not label manufacturer verified.","id":"sZWO%20FF80"},{"name":"Sharpstar 15028HNT","D":150,"f":420,"opticalType":"Hyperbolic Newtonian astrograph","manufacturer":"Sharpstar","sourceURL":"https://www.sharpstar-optics.com/Products_1/27.html","imageCircle":44,"obstructionDiameter":70,"verified":true,"id":"sSharpstar%2015028HNT"},{"name":"Celestron RASA 8","D":203,"f":400,"opticalType":"Rowe-Ackermann Schmidt Astrograph","manufacturer":"Celestron","sourceURL":"https://www.celestron.com/products/8-rowe-ackermann-schmidt-astrograph-rasa-8-imaging-kit","imageCircle":22,"usableField":32,"obstructionDiameter":93,"verified":true,"id":"sCelestron%20RASA%208","cameraMount":"front-mounted; DSLR incompatible; mirrorless requires camera-specific attachment and size check","blockedCameraGroups":["DSLR"],"mountEvidenceURL":"https://www.celestron.com/products/8-rowe-ackermann-schmidt-astrograph-rasa-8-imaging-kit","knownMountAliases":["rasa 8","rasa8"]},{"name":"Sky-Watcher Quattro 250","D":254,"f":1000,"opticalType":"Newtonian reflector","manufacturer":"Sky-Watcher","sourceURL":"https://www.skywatcher.jp/product/telescope.ota/newtonhansya.html","oldD":250,"verified":true,"note":"Japan official effective diameter 254; change old rounded value.","id":"sSky-Watcher%20Quattro%20250"},{"name":"Celestron C8","D":203.2,"f":2032,"opticalType":"Schmidt-Cassegrain","manufacturer":"Celestron","sourceURL":"https://www.celestron.com/products/c8-optical-tube-assembly-cge-dovetail","oldD":203,"verified":true,"note":"minor rounding correction","id":"sCelestron%20C8"},{"name":"Celestron C11","D":279.4,"f":2800,"opticalType":"Schmidt-Cassegrain","manufacturer":"Celestron","sourceURL":"https://www.celestron.com/products/c11-optical-tube-assembly-cge-dovetail","obstructionDiameter":95,"verified":true,"id":"sCelestron%20C11"},{"name":"Sky-Watcher 130PDS","D":130,"f":650,"opticalType":"Newtonian reflector","sourceURL":"https://www.skywatcher.jp/product/telescope.ota/newtonhansya.html","manufacturer":"Sky-Watcher","variant":"native focus (Japan specification)","use":"general deep-sky","id":"sSky-Watcher%20130PDS"},{"name":"Sky-Watcher 150PDS","D":150,"f":750,"opticalType":"Newtonian reflector","sourceURL":"https://www.skywatcher.jp/product/telescope.ota/newtonhansya.html","manufacturer":"Sky-Watcher","variant":"native focus (Japan specification)","use":"general deep-sky","id":"sSky-Watcher%20150PDS"},{"name":"Sky-Watcher 200PDS","D":200,"f":1000,"opticalType":"Newtonian reflector","sourceURL":"https://www.skywatcher.jp/product/telescope.ota/newtonhansya.html","manufacturer":"Sky-Watcher","variant":"native focus (Japan specification)","use":"general deep-sky","id":"sSky-Watcher%20200PDS"},{"name":"Sky-Watcher 300PDS","D":300,"f":1500,"opticalType":"Newtonian reflector","sourceURL":"https://www.skywatcher.jp/product/telescope.ota/newtonhansya.html","manufacturer":"Sky-Watcher","variant":"native focus (Japan specification)","use":"small-object/detail, tracking-sensitive","id":"sSky-Watcher%20300PDS"},{"name":"Sky-Watcher Quattro 150P","D":150,"f":600,"opticalType":"Newtonian reflector","sourceURL":"https://www.skywatcher.jp/product/telescope.ota/newtonhansya.html","manufacturer":"Sky-Watcher","variant":"native focus (Japan specification)","correctedConfiguration":{"f":518,"variant":"included coma-corrector only; APS-C or smaller"},"use":"wide-field deep-sky","id":"sSky-Watcher%20Quattro%20150P"},{"name":"Sky-Watcher Quattro 200P","D":200,"f":800,"opticalType":"Newtonian reflector","sourceURL":"https://www.skywatcher.jp/product/telescope.ota/newtonhansya.html","manufacturer":"Sky-Watcher","variant":"native focus (Japan specification)","use":"general deep-sky","id":"sSky-Watcher%20Quattro%20200P"},{"name":"Sky-Watcher Quattro 300P","D":305,"f":1200,"opticalType":"Newtonian reflector","sourceURL":"https://www.skywatcherusa.com/collections/hohohota-savings/products/sky-watcher-quattro-300p-imaging-newtonian-12-305-mm","manufacturer":"Sky-Watcher","variant":"USA specification; native focus","use":"small-object/detail, tracking-sensitive","id":"sSky-Watcher%20Quattro%20300P"},{"name":"Sky-Watcher Esprit 100EDX","D":100,"f":550,"opticalType":"Triplet APO refractor","sourceURL":"https://www.skywatcherusa.com/collections/hoho-holiday-savings/products/esprit-100edx","manufacturer":"Sky-Watcher","use":"wide-field deep-sky","id":"sSky-Watcher%20Esprit%20100EDX"},{"name":"Sky-Watcher Esprit 120EDX","D":120,"f":840,"opticalType":"Triplet APO refractor","sourceURL":"https://www.skywatcherusa.com/products/esprit-120edx","manufacturer":"Sky-Watcher","use":"general deep-sky","id":"sSky-Watcher%20Esprit%20120EDX"},{"name":"Askar FRA300 Pro","D":60,"f":300,"opticalType":"Petzval-style flat-field refractor","sourceURL":"https://www.sharpstar-optics.com/Products_1/22.html","manufacturer":"Askar","imageCircle":44,"use":"wide-field deep-sky","id":"sAskar%20FRA300%20Pro"},{"name":"Askar FRA400","D":72,"f":400,"opticalType":"Petzval-style flat-field refractor","sourceURL":"https://www.sharpstar-optics.com/Products_1/34.html","manufacturer":"Askar","imageCircle":44,"use":"wide-field deep-sky","id":"sAskar%20FRA400"},{"name":"Askar FRA500","D":90,"f":500,"opticalType":"Petzval-style flat-field refractor","sourceURL":"https://www.sharpstar-optics.com/Products_1/35.html","manufacturer":"Askar","imageCircle":55,"use":"wide-field deep-sky","id":"sAskar%20FRA500"},{"name":"Askar FRA600","D":108,"f":600,"opticalType":"Petzval-style flat-field refractor","sourceURL":"https://www.sharpstar-optics.com/Products_1/36.html","manufacturer":"Askar","imageCircle":66,"use":"wide-field deep-sky","id":"sAskar%20FRA600"},{"name":"Sharpstar 61EDPH III","D":61,"f":360,"opticalType":"Triplet APO refractor","sourceURL":"https://www.sharpstar-optics.com/Products_1/72.html","manufacturer":"Sharpstar","use":"wide-field deep-sky","id":"sSharpstar%2061EDPH%20III"},{"name":"Sharpstar 76EDPH","D":76,"f":418,"opticalType":"Triplet APO refractor","sourceURL":"https://www.sharpstar-optics.com/Products_1/48.html","manufacturer":"Sharpstar","use":"wide-field deep-sky","modelStatus":"manufacturer discontinued section; retained for existing owners","id":"sSharpstar%2076EDPH"},{"name":"Sharpstar 94EDPH","D":94,"f":517,"opticalType":"Triplet APO refractor","sourceURL":"https://www.sharpstar-optics.com/Products_1/49.html","manufacturer":"Sharpstar","use":"wide-field deep-sky","modelStatus":"manufacturer discontinued section; retained for existing owners","id":"sSharpstar%2094EDPH"},{"name":"William Optics MiniCat 51 WIFD","D":51,"f":178,"opticalType":"Flat-field astrograph refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","variant":"exact family/model as manufacturer manual index","use":"very-wide / large nebulae","id":"sWilliam%20Optics%20MiniCat%2051%20WIFD"},{"name":"William Optics Cat 51 WIFD","D":51,"f":250,"opticalType":"Flat-field astrograph refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","variant":"exact family/model as manufacturer manual index","use":"very-wide / large nebulae","id":"sWilliam%20Optics%20Cat%2051%20WIFD"},{"name":"William Optics Cat 61 WIFD","D":61,"f":300,"opticalType":"Flat-field astrograph refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","variant":"exact family/model as manufacturer manual index","use":"wide-field deep-sky","id":"sWilliam%20Optics%20Cat%2061%20WIFD"},{"name":"William Optics Cat 71 WIFD","D":71,"f":350,"opticalType":"Flat-field astrograph refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","variant":"exact family/model as manufacturer manual index","use":"wide-field deep-sky","id":"sWilliam%20Optics%20Cat%2071%20WIFD"},{"name":"William Optics Cat 91 WIFD","D":91,"f":448,"opticalType":"Flat-field astrograph refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","variant":"exact family/model as manufacturer manual index","use":"wide-field deep-sky","id":"sWilliam%20Optics%20Cat%2091%20WIFD"},{"name":"William Optics Ultra-Cat 76","D":76,"f":365,"opticalType":"Flat-field astrograph refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","variant":"exact family/model as manufacturer manual index","use":"wide-field deep-sky","id":"sWilliam%20Optics%20Ultra-Cat%2076"},{"name":"William Optics Ultra-Cat 108","D":108,"f":518,"opticalType":"Flat-field astrograph refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","variant":"exact family/model as manufacturer manual index","use":"wide-field deep-sky","id":"sWilliam%20Optics%20Ultra-Cat%20108"},{"name":"William Optics Pleiades 68","D":68,"f":260,"opticalType":"Flat-field astrograph refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","variant":"exact family/model as manufacturer manual index","use":"very-wide / large nebulae","id":"sWilliam%20Optics%20Pleiades%2068"},{"name":"William Optics Pleiades 111","D":111,"f":528,"opticalType":"Flat-field astrograph refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","variant":"exact family/model as manufacturer manual index","use":"wide-field deep-sky","id":"sWilliam%20Optics%20Pleiades%20111"},{"name":"William Optics Pleiades 181","D":181,"f":998,"opticalType":"Flat-field astrograph refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","variant":"exact family/model as manufacturer manual index","use":"general deep-sky","id":"sWilliam%20Optics%20Pleiades%20181"},{"name":"William Optics Gran Turismo 71 II","D":71,"f":419,"opticalType":"APO refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","use":"wide-field deep-sky","id":"sWilliam%20Optics%20Gran%20Turismo%2071%20II"},{"name":"William Optics Gran Turismo 81 WIFD","D":81,"f":478,"opticalType":"APO refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","use":"wide-field deep-sky","id":"sWilliam%20Optics%20Gran%20Turismo%2081%20WIFD"},{"name":"William Optics Fluorostar 91","D":91,"f":540,"opticalType":"APO refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","use":"wide-field deep-sky","id":"sWilliam%20Optics%20Fluorostar%2091"},{"name":"William Optics Fluorostar 120","D":120,"f":780,"opticalType":"APO refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","use":"general deep-sky","id":"sWilliam%20Optics%20Fluorostar%20120"},{"name":"William Optics ZenithStar 61 II","D":61,"f":360,"opticalType":"APO refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","use":"wide-field deep-sky","id":"sWilliam%20Optics%20ZenithStar%2061%20II"},{"name":"William Optics ZenithStar 73 III","D":73,"f":430,"opticalType":"APO refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","use":"wide-field deep-sky","id":"sWilliam%20Optics%20ZenithStar%2073%20III"},{"name":"William Optics ZenithStar 81 WIFD","D":81,"f":559,"opticalType":"APO refractor","sourceURL":"https://support.williamoptics.com/products","manufacturer":"William Optics","use":"wide-field deep-sky","id":"sWilliam%20Optics%20ZenithStar%2081%20WIFD"},{"name":"Vixen SD81S","D":81,"f":625,"opticalType":"SD APO refractor","sourceURL":"https://global.vixen.co.jp/en/vixen_cms/wp-content/uploads/manual/Manual_SD_tube_UGE.pdf#page=8","manufacturer":"Vixen","use":"wide-field deep-sky","id":"sVixen%20SD81S"},{"name":"Vixen SD103S","D":103,"f":795,"opticalType":"SD APO refractor","sourceURL":"https://global.vixen.co.jp/en/vixen_cms/wp-content/uploads/manual/Manual_SD_tube_UGE.pdf#page=8","manufacturer":"Vixen","use":"general deep-sky","id":"sVixen%20SD103S"},{"name":"Vixen SD115S","D":115,"f":890,"opticalType":"SD APO refractor","sourceURL":"https://global.vixen.co.jp/en/vixen_cms/wp-content/uploads/manual/Manual_SD_tube_UGE.pdf#page=8","manufacturer":"Vixen","use":"general deep-sky","id":"sVixen%20SD115S"},{"name":"Vixen VC200L","D":200,"f":1800,"opticalType":"VISAC corrected Cassegrain","sourceURL":"https://global.vixen.co.jp/en/product/2632_02/","manufacturer":"Vixen","use":"small-object/detail, tracking-sensitive","id":"sVixen%20VC200L"},{"name":"Vixen VMC200L","D":200,"f":1950,"opticalType":"Maksutov-type Cassegrain","sourceURL":"https://global.vixen.co.jp/en/product/58291_0/","manufacturer":"Vixen","use":"small-object/detail, tracking-sensitive","id":"sVixen%20VMC200L"},{"name":"Takahashi Epsilon-130D","D":130,"f":430,"opticalType":"Hyperbolic astrograph","sourceURL":"https://www.takahashijapan.com/ct-products/products/E-130D.html","manufacturer":"Takahashi","imageCircle":44,"use":"wide-field deep-sky","id":"sTakahashi%20Epsilon-130D"},{"name":"Takahashi Epsilon-160ED","D":160,"f":530,"opticalType":"Hyperbolic astrograph","sourceURL":"https://www.takahashijapan.com/ct-products/new-catalog/202401_Catalog_web.pdf#page=46","manufacturer":"Takahashi","imageCircle":44,"use":"wide-field deep-sky","id":"sTakahashi%20Epsilon-160ED"},{"name":"Takahashi Epsilon-180ED","D":180,"f":500,"opticalType":"Hyperbolic astrograph","sourceURL":"https://www.takahashijapan.com/ct-products/products/E-180ED.html","manufacturer":"Takahashi","imageCircle":44,"use":"wide-field deep-sky","id":"sTakahashi%20Epsilon-180ED"},{"name":"Takahashi TSA-120","D":120,"f":900,"opticalType":"Triplet APO refractor","sourceURL":"https://www.takahashijapan.com/ct-products/prod-pdf/TSA-120.pdf#page=3","manufacturer":"Takahashi","use":"general deep-sky","id":"sTakahashi%20TSA-120"},{"name":"Takahashi FSQ-85ED","D":85,"f":450,"opticalType":"Petzval-style flat-field refractor","sourceURL":"https://www.takahashijapan.com/fsq85ed.html","manufacturer":"Takahashi","imageCircle":44,"use":"wide-field deep-sky","id":"sTakahashi%20FSQ-85ED"},{"name":"Takahashi TOA-130B","D":130,"f":1000,"opticalType":"Triplet APO refractor","sourceURL":"https://www.takahashijapan.com/ct-products/products/TOA-130B.html","manufacturer":"Takahashi","use":"general deep-sky","id":"sTakahashi%20TOA-130B"},{"name":"iOptron Photron RC6","D":150,"f":1370,"opticalType":"Ritchey-Chrétien","sourceURL":"https://www.ioptron.com/product-p/6111.htm","manufacturer":"iOptron","obstructionDiameter":67,"use":"small-object/detail, tracking-sensitive","id":"siOptron%20Photron%20RC6"},{"name":"iOptron Photron RC8","D":200,"f":1624,"opticalType":"Ritchey-Chrétien","sourceURL":"https://www.ioptron.com/product-p/6112.htm","manufacturer":"iOptron","obstructionDiameter":95,"use":"small-object/detail, tracking-sensitive","id":"siOptron%20Photron%20RC8"},{"name":"iOptron Photron RC10 (steel tube)","D":250,"f":2000,"opticalType":"Ritchey-Chrétien","sourceURL":"https://www.ioptron.com/product-p/6113.htm","manufacturer":"iOptron","obstructionDiameter":110,"use":"small-object/detail, tracking-sensitive","id":"siOptron%20Photron%20RC10%20(steel%20tube)"},{"name":"Celestron C6","D":150,"f":1500,"opticalType":"Schmidt-Cassegrain","sourceURL":"https://www.celestron.com/products/c6-optical-tube-assembly-cg-5-dovetail","manufacturer":"Celestron","use":"small-object/detail, tracking-sensitive","id":"sCelestron%20C6"},{"name":"Celestron RASA 11 V2","D":279,"f":620,"opticalType":"Rowe-Ackermann Schmidt Astrograph","sourceURL":"https://www.celestron.com/products/11-rowe-ackermann-schmidt-astrograph-rasa-11-v2-optical-tube-assembly-cge-dovetail","manufacturer":"Celestron","imageCircle":43.3,"usableField":52,"obstructionDiameter":114,"use":"wide-field deep-sky","id":"sCelestron%20RASA%2011%20V2"},{"name":"PlaneWave CDK12.5","D":318,"f":2541,"opticalType":"Corrected Dall-Kirkham","sourceURL":"https://planewave.com/products/cdk12-5-ota/?cp=2","manufacturer":"PlaneWave","imageCircle":52,"use":"small-object/detail, tracking-sensitive","obstructionFractionDiameter":0.42,"id":"sPlaneWave%20CDK12.5"}];
  const cameras = [{"name":"ASI715MC","pix":1.45,"w":3864,"h":2192,"manufacturer":"ZWO","color":"color","sensor":"IMX715","recommendationGroup":"lucky-imaging","id":"cASI715MC"},{"name":"ASI2600MM/MC","pix":3.76,"w":6248,"h":4176,"manufacturer":"ZWO","color":"both","sensor":"IMX571","recommendationGroup":"deep-sky-cooled","id":"cASI2600MM%2FMC"},{"name":"ASI6200MM/MC","pix":3.76,"w":9576,"h":6388,"manufacturer":"ZWO","color":"both","sensor":"IMX455","recommendationGroup":"deep-sky-cooled","id":"cASI6200MM%2FMC"},{"name":"ASI533MM/MC","pix":3.76,"w":3008,"h":3008,"manufacturer":"ZWO","color":"both","sensor":"IMX533","recommendationGroup":"deep-sky-cooled","id":"cASI533MM%2FMC"},{"name":"ASI585MC","pix":2.9,"w":3840,"h":2160,"manufacturer":"ZWO","color":"color","sensor":"IMX585","recommendationGroup":"lucky-imaging","id":"cASI585MC"},{"name":"ASI294MC","pix":4.63,"w":4144,"h":2822,"manufacturer":"ZWO","color":"color","sensor":"IMX294","recommendationGroup":"deep-sky","id":"cASI294MC"},{"name":"EOS RP","pix":5.76,"w":6240,"h":4160,"manufacturer":"Canon","color":"color","sensor":"CMOS","recommendationGroup":"mirrorless","pitchSource":"legacy nominal","id":"cEOS%20RP"},{"name":"EOS 6D","pix":6.54,"w":5472,"h":3648,"manufacturer":"Canon","color":"color","sensor":"CMOS","recommendationGroup":"DSLR","pitchSource":"legacy nominal","id":"cEOS%206D"},{"name":"Zeus 455M PRO","pix":3.76,"w":9576,"h":6388,"manufacturer":"Player One","color":"mono","sensor":"IMX455","use":"cooled DSO","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":36.006,"sensorHeightMm":24.019,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cZeus%20455M%20PRO"},{"name":"Zeus 455C PRO","pix":3.76,"w":9576,"h":6388,"manufacturer":"Player One","color":"color","sensor":"IMX455","use":"cooled DSO","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":36.006,"sensorHeightMm":24.019,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cZeus%20455C%20PRO"},{"name":"Poseidon-M PRO","pix":3.76,"w":6252,"h":4176,"manufacturer":"Player One","color":"mono","sensor":"IMX571","use":"cooled DSO","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":23.508,"sensorHeightMm":15.702,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cPoseidon-M%20PRO"},{"name":"Poseidon-C PRO","pix":3.76,"w":6252,"h":4176,"manufacturer":"Player One","color":"color","sensor":"IMX571","use":"cooled DSO","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":23.508,"sensorHeightMm":15.702,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cPoseidon-C%20PRO"},{"name":"Artemis-M PRO","pix":2.3,"w":8288,"h":5648,"manufacturer":"Player One","color":"mono","sensor":"IMX492","use":"cooled DSO bin1","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":19.062,"sensorHeightMm":12.99,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cArtemis-M%20PRO"},{"name":"Artemis-C PRO","pix":4.63,"w":4144,"h":2824,"manufacturer":"Player One","color":"color","sensor":"IMX294","use":"cooled DSO","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":19.187,"sensorHeightMm":13.075,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cArtemis-C%20PRO"},{"name":"Ares-M PRO","pix":3.76,"w":3008,"h":3008,"manufacturer":"Player One","color":"mono","sensor":"IMX533","use":"cooled DSO","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":11.31,"sensorHeightMm":11.31,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cAres-M%20PRO"},{"name":"Ares-C PRO","pix":3.76,"w":3008,"h":3008,"manufacturer":"Player One","color":"color","sensor":"IMX533","use":"cooled DSO","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":11.31,"sensorHeightMm":11.31,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cAres-C%20PRO"},{"name":"Uranus-M PRO","pix":2.9,"w":3856,"h":2180,"manufacturer":"Player One","color":"mono","sensor":"IMX585","use":"cooled DSO","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":11.182,"sensorHeightMm":6.322,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cUranus-M%20PRO"},{"name":"Uranus-C PRO","pix":2.9,"w":3856,"h":2180,"manufacturer":"Player One","color":"color","sensor":"IMX585","use":"cooled DSO","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":11.182,"sensorHeightMm":6.322,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cUranus-C%20PRO"},{"name":"Apollo-M MAX PRO","pix":9,"w":1608,"h":1104,"manufacturer":"Player One","color":"mono","sensor":"IMX432","use":"cooled solar/science","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":14.472,"sensorHeightMm":9.936,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"solar/science","id":"cApollo-M%20MAX%20PRO"},{"name":"Apollo 428M MAX PRO","pix":4.5,"w":3216,"h":2208,"manufacturer":"Player One","color":"mono","sensor":"IMX428","use":"cooled solar/science","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":14.472,"sensorHeightMm":9.936,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"solar/science","id":"cApollo%20428M%20MAX%20PRO"},{"name":"Saturn-M SQR","pix":3.76,"w":3008,"h":3008,"manufacturer":"Player One","color":"mono","sensor":"IMX533","use":"planetary/lucky DSO","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":11.31,"sensorHeightMm":11.31,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"lucky-imaging","id":"cSaturn-M%20SQR"},{"name":"Saturn-C SQR","pix":3.76,"w":3008,"h":3008,"manufacturer":"Player One","color":"color","sensor":"IMX533","use":"planetary/lucky DSO","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":11.31,"sensorHeightMm":11.31,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"lucky-imaging","id":"cSaturn-C%20SQR"},{"name":"Uranus-M","pix":2.9,"w":3856,"h":2180,"manufacturer":"Player One","color":"mono","sensor":"IMX585","use":"planetary/lucky DSO","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":11.182,"sensorHeightMm":6.322,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"lucky-imaging","id":"cUranus-M"},{"name":"Uranus-C","pix":2.9,"w":3856,"h":2180,"manufacturer":"Player One","color":"color","sensor":"IMX585","use":"planetary/lucky DSO","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":11.182,"sensorHeightMm":6.322,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"lucky-imaging","id":"cUranus-C"},{"name":"Neptune 664C","pix":2.9,"w":2704,"h":1540,"manufacturer":"Player One","color":"color","sensor":"IMX664","use":"planetary","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":7.842,"sensorHeightMm":4.466,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cNeptune%20664C"},{"name":"Neptune-C II","pix":2.9,"w":2712,"h":1538,"manufacturer":"Player One","color":"color","sensor":"IMX464","use":"planetary","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":7.865,"sensorHeightMm":4.46,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cNeptune-C%20II"},{"name":"Neptune-M","pix":2.4,"w":3096,"h":2078,"manufacturer":"Player One","color":"mono","sensor":"IMX178","use":"planetary","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":7.43,"sensorHeightMm":4.987,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cNeptune-M"},{"name":"Neptune-C","pix":2.4,"w":3096,"h":2078,"manufacturer":"Player One","color":"color","sensor":"IMX178","use":"planetary","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":7.43,"sensorHeightMm":4.987,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cNeptune-C"},{"name":"Mars-M II","pix":2.9,"w":1944,"h":1096,"manufacturer":"Player One","color":"mono","sensor":"IMX462","use":"planetary","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":5.638,"sensorHeightMm":3.178,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cMars-M%20II"},{"name":"Mars-C II","pix":2.9,"w":1936,"h":1100,"manufacturer":"Player One","color":"color","sensor":"IMX662","use":"planetary","sourceURL":"https://player-one-astronomy.com/download/manuals/2025New%20Player%20One%20Company%20and%20Products%20instroduction2025.pdf","sensorWidthMm":5.614,"sensorHeightMm":3.19,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cMars-C%20II"},{"name":"QHY600M PH","pix":3.76,"w":9576,"h":6388,"manufacturer":"QHYCCD","color":"mono","sensor":"IMX455","use":"cooled DSO","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":36.006,"sensorHeightMm":24.019,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cQHY600M%20PH"},{"name":"QHY600C PH","pix":3.76,"w":9576,"h":6388,"manufacturer":"QHYCCD","color":"color","sensor":"IMX455","use":"cooled DSO","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":36.006,"sensorHeightMm":24.019,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cQHY600C%20PH"},{"name":"QHY461PH","pix":3.76,"w":11760,"h":8896,"manufacturer":"QHYCCD","color":"mono","sensor":"IMX461","use":"cooled DSO","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":44.218,"sensorHeightMm":33.449,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cQHY461PH"},{"name":"QHY294M Pro","pix":4.63,"w":4164,"h":2796,"manufacturer":"QHYCCD","color":"mono","sensor":"IMX492","use":"cooled DSO 11.7MP mode","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":19.279,"sensorHeightMm":12.945,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cQHY294M%20Pro"},{"name":"QHY183M","pix":2.4,"w":5544,"h":3684,"manufacturer":"QHYCCD","color":"mono","sensor":"IMX183","use":"cooled DSO","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":13.306,"sensorHeightMm":8.842,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cQHY183M"},{"name":"QHY183C","pix":2.4,"w":5544,"h":3684,"manufacturer":"QHYCCD","color":"color","sensor":"IMX183","use":"cooled DSO","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":13.306,"sensorHeightMm":8.842,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cQHY183C"},{"name":"QHY367C PRO","pix":4.88,"w":7376,"h":4938,"manufacturer":"QHYCCD","color":"color","sensor":"IMX094","use":"cooled DSO","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":35.995,"sensorHeightMm":24.097,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cQHY367C%20PRO"},{"name":"QHY5III568M","pix":2.74,"w":2472,"h":2064,"manufacturer":"QHYCCD","color":"mono","sensor":"IMX568","use":"planetary/guiding","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":6.773,"sensorHeightMm":5.655,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cQHY5III568M"},{"name":"QHY5III568C","pix":2.74,"w":2472,"h":2064,"manufacturer":"QHYCCD","color":"color","sensor":"IMX568","use":"planetary/guiding","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":6.773,"sensorHeightMm":5.655,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cQHY5III568C"},{"name":"QHY5III715C","pix":1.45,"w":3840,"h":2192,"manufacturer":"QHYCCD","color":"color","sensor":"IMX715","use":"planetary/guiding","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":5.568,"sensorHeightMm":3.178,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cQHY5III715C"},{"name":"QHY5III678M","pix":2,"w":3856,"h":2180,"manufacturer":"QHYCCD","color":"mono","sensor":"IMX678","use":"planetary/guiding","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":7.712,"sensorHeightMm":4.36,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cQHY5III678M"},{"name":"QHY5III678C","pix":2,"w":3856,"h":2180,"manufacturer":"QHYCCD","color":"color","sensor":"IMX678","use":"planetary/guiding","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":7.712,"sensorHeightMm":4.36,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cQHY5III678C"},{"name":"QHY5III200M","pix":4,"w":1920,"h":1080,"manufacturer":"QHYCCD","color":"mono","sensor":"SC2210","use":"guiding","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":7.68,"sensorHeightMm":4.32,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"guiding","id":"cQHY5III200M"},{"name":"QHY5III585C","pix":2.9,"w":3856,"h":2180,"manufacturer":"QHYCCD","color":"color","sensor":"IMX585","use":"planetary/guiding","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":11.182,"sensorHeightMm":6.322,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cQHY5III585C"},{"name":"QHY5III462M","pix":2.9,"w":1920,"h":1080,"manufacturer":"QHYCCD","color":"mono","sensor":"IMX462","use":"planetary/guiding","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":5.568,"sensorHeightMm":3.132,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cQHY5III462M"},{"name":"QHY5III462C","pix":2.9,"w":1920,"h":1080,"manufacturer":"QHYCCD","color":"color","sensor":"IMX462","use":"planetary/guiding","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":5.568,"sensorHeightMm":3.132,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cQHY5III462C"},{"name":"QHY5III485C","pix":2.9,"w":3864,"h":2180,"manufacturer":"QHYCCD","color":"color","sensor":"IMX485","use":"planetary/guiding","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":11.206,"sensorHeightMm":6.322,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cQHY5III485C"},{"name":"QHY5III174M","pix":5.86,"w":1920,"h":1200,"manufacturer":"QHYCCD","color":"mono","sensor":"IMX174","use":"planetary/guiding","sourceURL":"https://www.qhyccd.com/specifications-comparison/","sensorWidthMm":11.251,"sensorHeightMm":7.032,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cQHY5III174M"},{"name":"QHY268M PH","pix":3.76,"w":6252,"h":4176,"manufacturer":"QHYCCD","color":"mono","sensor":"IMX571","use":"cooled DSO","sourceURL":"https://www.qhyccd.com/astronomical-camera-qhy268/","sensorWidthMm":23.508,"sensorHeightMm":15.702,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cQHY268M%20PH"},{"name":"QHY268C PH","pix":3.76,"w":6252,"h":4176,"manufacturer":"QHYCCD","color":"color","sensor":"IMX571","use":"cooled DSO","sourceURL":"https://www.qhyccd.com/astronomical-camera-qhy268/","sensorWidthMm":23.508,"sensorHeightMm":15.702,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cQHY268C%20PH"},{"name":"ATR585M","pix":2.9,"w":3840,"h":2160,"manufacturer":"ToupTek","color":"mono","sensor":"IMX585","use":"cooled DSO","sourceURL":"https://www.touptekastro.com/products/atr585m","sensorWidthMm":11.136,"sensorHeightMm":6.264,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cATR585M"},{"name":"ATR2600C","pix":3.76,"w":6224,"h":4168,"manufacturer":"ToupTek","color":"color","sensor":"IMX571","use":"cooled DSO","sourceURL":"https://www.touptekastro.com/products/atr2600c","sensorWidthMm":23.402,"sensorHeightMm":15.672,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cATR2600C"},{"name":"ASI662MM","pix":2.9,"w":1920,"h":1080,"manufacturer":"ZWO","color":"mono","sensor":"IMX662","use":"planetary","sourceURL":"https://www.zwoastro.com/product/asi662mc/","sensorWidthMm":5.568,"sensorHeightMm":3.132,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cASI662MM"},{"name":"ASI662MC","pix":2.9,"w":1920,"h":1080,"manufacturer":"ZWO","color":"color","sensor":"IMX662","use":"planetary","sourceURL":"https://www.zwoastro.com/product/asi662mc/","sensorWidthMm":5.568,"sensorHeightMm":3.132,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cASI662MC"},{"name":"ASI676MM","pix":2,"w":3552,"h":3552,"manufacturer":"ZWO","color":"mono","sensor":"IMX676","use":"planetary/allsky","sourceURL":"https://www.zwoastro.com/product/asi676/","sensorWidthMm":7.104,"sensorHeightMm":7.104,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cASI676MM"},{"name":"ASI676MC","pix":2,"w":3552,"h":3552,"manufacturer":"ZWO","color":"color","sensor":"IMX676","use":"planetary/allsky","sourceURL":"https://www.zwoastro.com/product/asi676/","sensorWidthMm":7.104,"sensorHeightMm":7.104,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cASI676MC"},{"name":"ASI678MM","pix":2,"w":3840,"h":2160,"manufacturer":"ZWO","color":"mono","sensor":"IMX678","use":"planetary","sourceURL":"https://us.zwoastro.com/products/zwo-asi678mc","sensorWidthMm":7.68,"sensorHeightMm":4.32,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cASI678MM"},{"name":"ASI678MC","pix":2,"w":3840,"h":2160,"manufacturer":"ZWO","color":"color","sensor":"IMX678","use":"planetary","sourceURL":"https://us.zwoastro.com/products/zwo-asi678mc","sensorWidthMm":7.68,"sensorHeightMm":4.32,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"planetary","id":"cASI678MC"},{"name":"ASI183MM Pro","pix":2.4,"w":5496,"h":3672,"manufacturer":"ZWO","color":"mono","sensor":"IMX183","use":"cooled DSO","sourceURL":"https://www.zwoastro.com/product/asi183/","sensorWidthMm":13.19,"sensorHeightMm":8.813,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cASI183MM%20Pro"},{"name":"ASI183MC Pro","pix":2.4,"w":5496,"h":3672,"manufacturer":"ZWO","color":"color","sensor":"IMX183","use":"cooled DSO","sourceURL":"https://www.zwoastro.com/product/asi183/","sensorWidthMm":13.19,"sensorHeightMm":8.813,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cASI183MC%20Pro"},{"name":"ASI294MM Pro (bin1)","pix":2.3,"w":8288,"h":5644,"manufacturer":"ZWO","color":"mono","sensor":"IMX492","use":"cooled DSO bin1","sourceURL":"https://us.zwoastro.com/products/asi294","sensorWidthMm":19.062,"sensorHeightMm":12.981,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cASI294MM%20Pro%20(bin1)"},{"name":"ASI1600MM Pro","pix":3.8,"w":4656,"h":3520,"manufacturer":"ZWO","color":"mono","sensor":"4/3 CMOS","use":"cooled DSO","sourceURL":"https://i.zwoastro.com/zwo-website/manuals/ASI1600_Manual_EN_V1.5.pdf","sensorWidthMm":17.693,"sensorHeightMm":13.376,"pitchSource":"manufacturer stated nominal pixel pitch","sensorSizeSource":"derived nominal pixel pitch × stated resolution","recommendationGroup":"deep-sky-cooled","id":"cASI1600MM%20Pro"},{"name":"EOS R5","pix":4.39,"w":8192,"h":5464,"manufacturer":"Canon","color":"color","sensor":"CMOS","use":"mirrorless","sourceURL":"https://cam.start.canon/en/C003/manual/html/UG-09_Reference_0100.html","sensorWidthMm":36,"sensorHeightMm":24,"pitchSource":"derived from manufacturer nominal sensor width / recorded RAW or full-size image width; approximate","sensorSizeSource":"manufacturer nominal sensor dimensions","recommendationGroup":"mirrorless","id":"cEOS%20R5"},{"name":"EOS R5 Mark II","pix":4.39,"w":8192,"h":5464,"manufacturer":"Canon","color":"color","sensor":"CMOS","use":"mirrorless","sourceURL":"https://cam.start.canon/en/C017/manual/html/UG-10_Reference_0110.html","sensorWidthMm":36,"sensorHeightMm":24,"pitchSource":"derived from manufacturer nominal sensor width / recorded RAW or full-size image width; approximate","sensorSizeSource":"manufacturer nominal sensor dimensions","recommendationGroup":"mirrorless","id":"cEOS%20R5%20Mark%20II"},{"name":"EOS R6","pix":6.56,"w":5472,"h":3648,"manufacturer":"Canon","color":"color","sensor":"CMOS","use":"mirrorless","sourceURL":"https://cam.start.canon/en/C004/manual/html/UG-09_Reference_0100.html","sensorWidthMm":35.9,"sensorHeightMm":23.9,"pitchSource":"derived from manufacturer nominal sensor width / recorded RAW or full-size image width; approximate","sensorSizeSource":"manufacturer nominal sensor dimensions","recommendationGroup":"mirrorless","id":"cEOS%20R6"},{"name":"EOS R6 Mark II","pix":6,"w":6000,"h":4000,"manufacturer":"Canon","color":"color","sensor":"CMOS","use":"mirrorless","sourceURL":"https://cam.start.canon/en/C012/manual/html/UG-10_Reference_0100.html","sensorWidthMm":36,"sensorHeightMm":24,"pitchSource":"derived from manufacturer nominal sensor width / recorded RAW or full-size image width; approximate","sensorSizeSource":"manufacturer nominal sensor dimensions","recommendationGroup":"mirrorless","id":"cEOS%20R6%20Mark%20II"},{"name":"EOS R7","pix":3.2,"w":6960,"h":4640,"manufacturer":"Canon","color":"color","sensor":"CMOS","use":"mirrorless","sourceURL":"https://cam.start.canon/en/C005/manual/html/UG-10_Reference_0100.html","sensorWidthMm":22.3,"sensorHeightMm":14.8,"pitchSource":"derived from manufacturer nominal sensor width / recorded RAW or full-size image width; approximate","sensorSizeSource":"manufacturer nominal sensor dimensions","recommendationGroup":"mirrorless","id":"cEOS%20R7"},{"name":"Z 6","pix":5.94,"w":6048,"h":4024,"manufacturer":"Nikon","color":"color","sensor":"CMOS","use":"mirrorless","sourceURL":"https://onlinemanual.nikonimglib.com/z7_z6/en/14_technical_notes_06.html","sensorWidthMm":35.9,"sensorHeightMm":23.9,"pitchSource":"derived from manufacturer nominal sensor width / recorded RAW or full-size image width; approximate","sensorSizeSource":"manufacturer nominal sensor dimensions","recommendationGroup":"mirrorless","id":"cZ%206"},{"name":"Z 7","pix":4.35,"w":8256,"h":5504,"manufacturer":"Nikon","color":"color","sensor":"CMOS","use":"mirrorless","sourceURL":"https://onlinemanual.nikonimglib.com/z7_z6/en/14_technical_notes_06.html","sensorWidthMm":35.9,"sensorHeightMm":23.9,"pitchSource":"derived from manufacturer nominal sensor width / recorded RAW or full-size image width; approximate","sensorSizeSource":"manufacturer nominal sensor dimensions","recommendationGroup":"mirrorless","id":"cZ%207"},{"name":"Z 6II","pix":5.94,"w":6048,"h":4024,"manufacturer":"Nikon","color":"color","sensor":"CMOS","use":"mirrorless","sourceURL":"https://onlinemanual.nikonimglib.com/z7II_z6II/en/15_technical_notes_08.html","sensorWidthMm":35.9,"sensorHeightMm":23.9,"pitchSource":"derived from manufacturer nominal sensor width / recorded RAW or full-size image width; approximate","sensorSizeSource":"manufacturer nominal sensor dimensions","recommendationGroup":"mirrorless","id":"cZ%206II"},{"name":"Z 7II","pix":4.35,"w":8256,"h":5504,"manufacturer":"Nikon","color":"color","sensor":"CMOS","use":"mirrorless","sourceURL":"https://onlinemanual.nikonimglib.com/z7II_z6II/en/15_technical_notes_08.html","sensorWidthMm":35.9,"sensorHeightMm":23.9,"pitchSource":"derived from manufacturer nominal sensor width / recorded RAW or full-size image width; approximate","sensorSizeSource":"manufacturer nominal sensor dimensions","recommendationGroup":"mirrorless","id":"cZ%207II"},{"name":"D850","pix":4.35,"w":8256,"h":5504,"manufacturer":"Nikon","color":"color","sensor":"CMOS","use":"DSLR","sourceURL":"https://onlinemanual.nikonimglib.com/d850/en/19_technical_notes_11.html","sensorWidthMm":35.9,"sensorHeightMm":23.9,"pitchSource":"derived from manufacturer nominal sensor width / recorded RAW or full-size image width; approximate","sensorSizeSource":"manufacturer nominal sensor dimensions","recommendationGroup":"DSLR","id":"cD850"},{"name":"α7 III","pix":5.93,"w":6000,"h":4000,"manufacturer":"Sony","color":"color","sensor":"CMOS","use":"mirrorless","sourceURL":"https://www.sony.com/electronics/support/e-mount-body-ilce-7-series/ilce-7m3/specifications","sensorWidthMm":35.6,"sensorHeightMm":23.8,"pitchSource":"derived from manufacturer nominal sensor width / recorded RAW or full-size image width; approximate","sensorSizeSource":"manufacturer nominal sensor dimensions","recommendationGroup":"mirrorless","id":"c%CE%B17%20III"},{"name":"α7R IV","pix":3.76,"w":9504,"h":6336,"manufacturer":"Sony","color":"color","sensor":"CMOS","use":"mirrorless","sourceURL":"https://www.sony.com/en-tn/electronics/interchangeable-lens-cameras/ilce-7rm4/specifications","sensorWidthMm":35.7,"sensorHeightMm":23.8,"pitchSource":"derived from manufacturer nominal sensor width / recorded RAW or full-size image width; approximate","sensorSizeSource":"manufacturer nominal sensor dimensions","recommendationGroup":"mirrorless","id":"c%CE%B17R%20IV"},{"name":"α7R V","pix":3.76,"w":9504,"h":6336,"manufacturer":"Sony","color":"color","sensor":"CMOS","use":"mirrorless","sourceURL":"https://www.sony.com/electronics/support/e-mount-body/ilce-7rm5/specifications","sensorWidthMm":35.7,"sensorHeightMm":23.8,"pitchSource":"derived from manufacturer nominal sensor width / recorded RAW or full-size image width; approximate","sensorSizeSource":"manufacturer nominal sensor dimensions","recommendationGroup":"mirrorless","id":"c%CE%B17R%20V"}];
  const customScope = "s-custom", customCamera = "c-custom";
  const scopeById = new Map(scopes.map(m => [m.id, m]));
  const cameraById = new Map(cameras.map(m => [m.id, m]));
  const legacyScope = i => i === 11 ? customScope : i>=0&&i<11 ? scopes[i]?.id : undefined;
  const legacyCamera = i => i === 8 ? customCamera : i>=0&&i<8 ? cameras[i]?.id : undefined;
  const ownId = g => "o:" + encodeURIComponent(JSON.stringify([g.name,+g.focal,+g.pixel,+g.width,+g.height]));
  const pairId = (s,c) => "p:" + s + "|" + c;
  const splitPair = id => typeof id === "string" && id.startsWith("p:") ? id.slice(2).split("|") : [];
  const modes = {
    // framing, resolution, speed, sampling
    Balanced: [0.32, 0.22, 0.28, 0.18],
    Deep: [0.18, 0.1, 0.6, 0.12],
    Detail: [0.15, 0.55, 0.1, 0.2],
    Halo: [0.44, 0.04, 0.45, 0.07],
    "Wide Field": [0.65, 0.05, 0.15, 0.15],
    Efficiency: [0.1, 0.04, 0.8, 0.06],
  };
  const key = "pnmap.imaging.v1";
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  // The old numeric choices used 11 / 8 for Custom; never reinterpret them
  // as newly inserted manufacturer models.
  if (saved.catalogVersion !== 2) {
    if (/^\d+$/.test(String(saved.scope))) saved.scope = legacyScope(+saved.scope) || "*";
    if (/^\d+$/.test(String(saved.camera))) saved.camera = legacyCamera(+saved.camera) || "*";
    const pair = String(saved.rig || "").match(/^p(\d+)-(\d+)$/);
    if (pair) {
      saved.reverseScope = legacyScope(+pair[1]) || scopes[0].id;
      saved.reverseCamera = legacyCamera(+pair[2]) || cameras[0].id;
      saved.rig = "catalog";
    } else if (/^o\d+$/.test(String(saved.rig))) {
      const gear = api.gear()[+saved.rig.slice(1)];
      if (gear) saved.rig = ownId(gear);
      else delete saved.rig;
    }
    saved.catalogVersion = 2;
  }
  // First-use target finder shows objects observable on the chosen date.
  // Retain any explicit condition stored by existing users.
  if(saved.tonight===undefined)saved.tonight=true;
  const esc = (v) =>
    String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const fmt = (v, d = 1) =>
    Number.isFinite(v) ? Number(v.toFixed(d)).toString() : "—";
  const time = (h) =>
    !(h > 0)
      ? "—"
      : h < 1 / 60
        ? Math.ceil(h * 3600) + " s"
        : h < 1
          ? Math.ceil(h * 60) + " min"
          : fmt(h, 2) + " h";
  const root = document.createElement("dialog");
  root.id = "pnAdvisor";
  root.setAttribute("aria-label", "Explore");
  document.body.append(root);
  const launch = document.createElement("button");
  launch.id = "pnAdvisorOpen";
  launch.type = "button";
  launch.textContent = "Compare equipment";
  launch.style.cssText =
    "background:#133f49;color:#abf6ea;border:1px solid #418e91;border-radius:7px;padding:8px 12px;cursor:pointer";
  document.getElementById("pnSelectedAltitude").after(launch);
  const el = (id) => root.querySelector("#ia-" + id);
  const state = () =>
    Object.fromEntries(
      [...root.querySelectorAll("[name]")].map((n) => [
        n.name,
        n.type === "checkbox"
          ? n.checked
          : n.type === "number"
            ? n.value === ""
              ? null
              : +n.value
            : n.value,
      ]),
    );
  let tab = 0,
    target,
    setups,
    objects,
    night,
    samples,
    cache,
    page,
    items,
    t;
  const dim = (p) => {
    const a = p?.major > 0 ? p.major : p?.theta > 0 ? 2 * p.theta : 0,
      b = p?.minor > 0 ? p.minor : a;
    return [Math.max(a, b), Math.min(a, b)];
  };
  const field = (k, label, v, min, max, optional = false) =>
    `<label>${label}<input name="${k}" type="number" step="${["width", "height"].includes(k) ? 1 : "any"}" min="${min}" max="${max}" ${optional ? "" : "required"} value="${esc(saved[k] ?? v)}"></label>`;
  const choice = (k, label, list, v) =>
    `<label>${label}<select name="${k}">${list.map(([id, n]) => `<option value="${esc(id)}" ${String(saved[k] ?? v) === String(id) ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
  function modelOptions(list,custom,all,selected){
    const option=(id,name)=>`<option value="${esc(id)}" ${String(id)===String(selected)?"selected":""}>${esc(name)}</option>`;
    const groups=new Map();
    for(const m of list){if(!groups.has(m.manufacturer))groups.set(m.manufacturer,[]);groups.get(m.manufacturer).push(m);}
    return (all?option("*",t("すべて","All")):"")+[...groups].sort(([a],[b])=>a.localeCompare(b)).map(([brand,models])=>`<optgroup label="${esc(brand)}">${models.map(m=>option(m.id,m.name)).join("")}</optgroup>`).join("")+option(custom,t("任意入力","Custom"));
  }
  const modelChoice=(k,label,list,custom,all,def)=>`<label>${label}<select name="${k}">${modelOptions(list,custom,all,saved[k]??def)}</select></label>`;
  let scopeMenuKey="",cameraMenuKey="";
  function updateCatalogMenus(c){
    const scopeList=scopes.filter(m=>fitsScope(m,c)||m.id===c.scope);
    // Keep an explicit planetary/guiding selection accessible regardless of
    // the initial recommendation subset. Manufacturer/color/size filters apply.
    const camList=cameras.filter(m=>fitsCamera(m,{...c,cameraPurpose:"all"})||m.id===c.camera);
    const sk=JSON.stringify([api.ja(),scopeList.map(m=>m.id),c.scope]);
    const ck=JSON.stringify([api.ja(),camList.map(m=>m.id),c.camera]);
    const s=root.querySelector("[name=scope]"),m=root.querySelector("[name=camera]");
    if(sk!==scopeMenuKey){s.innerHTML=modelOptions(scopeList,customScope,true,c.scope);scopeMenuKey=sk;}
    if(ck!==cameraMenuKey){m.innerHTML=modelOptions(camList,customCamera,true,c.camera);cameraMenuKey=ck;}
  }
  const check = (k, label) =>
    `<label class="check"><input type="checkbox" name="${k}" ${saved[k] ? "checked" : ""}>${label}</label>`;
  function conditions(c) {
    const wave = +c.line,
      seeing = Math.hypot(c.seeing, c.guide);
    const halo = c.mode === "Halo",
      wide = c.mode === "Wide Field";
    const region = halo ? c.halo : wide ? 2 : 1;
    const scale =
      seeing /
      (c.mode === "Detail"
        ? 3
        : ["Deep", "Halo", "Efficiency"].includes(c.mode)
          ? 2
          : 2.5);
    return {
      ...c,
      wave,
      seeing,
      region,
      scale,
      fill: c.fill / 100,
      weights: modes[c.mode],
    };
  }
  // Same angular footprint for exposure comparisons. Sky is incident band-integrated photon radiance.
  function evaluate(p, e, c) {
    const [a, b] = dim(p),
      { D, f, pix, w, h } = e;
    const s = (206.265 * pix) / f,
      x = s * Math.max(w, h),
      y = s * Math.min(w, h);
    const psf = Math.hypot(c.seeing, (0.212 * c.wave) / D);
    const bin = Math.max(1, c.scale / s);
    const occupancy = Math.max((a * c.region) / x, (b * c.region) / y);
    const area = (Math.PI * (D / 20) ** 2 * c.eff) / 100;
    const cell = Math.max(c.scale, s);
    const noise =
      c.sky * area * cell ** 2 + bin ** 2 * (c.dark + c.rn ** 2 / c.sub);
    const sb = api.sb(p),
      ratio = c.wave === 486.1 ? 1 : c.ratios[p.id]?.[c.line];
    const valid =
      Number.isFinite(sb) &&
      ratio > 0 &&
      a >= cell &&
      b >= cell &&
      c.mode !== "Halo";
    const rate = valid
      ? (10 ** sb * ratio * area * cell ** 2 * c.wave) / 1.98644586e-9
      : 0;
    const hours =
      rate > 0
        ? (Math.ceil((c.snr ** 2 * (rate + noise)) / rate ** 2 / c.sub) *
            c.sub) /
          3600
        : null;
    // Limit coarser systems to their native resolution. Never reward undersampling as extra signal.
    const speed =
      area /
      Math.sqrt(
        Math.max(
          1e-12,
          c.sky * area * c.scale ** 2 + bin ** 2 * (c.dark + c.rn ** 2 / c.sub),
        ),
      );
    const sampling = Math.min(1, c.scale / s),
      frame = Math.exp(-Math.abs(Math.log(occupancy / c.fill)) * 0.65);
    const resolution =
      (c.seeing / Math.max(psf, 2 * s)) *
      Math.min(1, a / Math.max(psf, 2 * s) / 8);
    const terms = [frame, resolution, speed / (speed + c.ref), sampling];
    const score =
      a > 0
        ? 100 *
          terms.reduce((v, z, i) => v + z * c.weights[i], 0) *
          sampling ** 0.5 *
          (occupancy > 1 ? 0.15 : occupancy > c.fill * 1.001 ? 0.85 : 1)
        : 0;
    return {
      p,
      e,
      s,
      x,
      y,
      psf,
      bin,
      occupancy,
      hours,
      score,
      rate,
      noise,
      relative: (c.ref / speed) ** 2,
    };
  }
  function ideal(p, c) {
    // Search feasible synthetic systems independently of the commercial presets.
    let best;
    const [a, b] = dim(p);
    for (const D of new Set([
      c.cap,
      ...[
        40, 60, 80, 100, 125, 150, 200, 250, 300, 400, 500, 600, 800, 1000,
      ].filter((d) => d < c.cap),
    ])) {
      const limit =
        ((206.265 * 1000 * c.fill) / c.region) * Math.min(c.sw / a, c.sh / b);
      for (const f of [
        D * c.fast,
        Math.max(D * c.fast, Math.min(15 * D, limit * 0.999)),
        D * 15,
      ]) {
        const pix = Math.max(1, Math.min(9, (c.scale * f) / 206.265));
        const e = {
          D,
          f,
          pix,
          w: Math.floor((c.sw * 1000) / pix),
          h: Math.floor((c.sh * 1000) / pix),
        };
        const r = evaluate(p, e, c);
        if (!best || r.score > best.score) best = r;
      }
    }
    return best;
  }
  const opticGroup = m => /refractor/i.test(m.opticalType) ? "refractor" :
    /Newtonian/i.test(m.opticalType) ? "newtonian" :
    /astrograph/i.test(m.opticalType) ? "astrograph" : "cassegrain";
  const apertureGroup = d => d < 80 ? "small" : d < 130 ? "medium" : d < 200 ? "large" : "very-large";
  const focalGroup = n => n < 3.5 ? "fast" : n < 6 ? "medium" : n < 8 ? "slow" : "very-slow";
  const sensorGroup = m => {
    const diagonal = Math.hypot(m.pix*m.w/1000,m.pix*m.h/1000);
    return diagonal >= 46 ? "medium-format" : diagonal >= 39 ? "full-frame" :
      diagonal >= 25 ? "aps-c" : diagonal >= 18 ? "four-thirds" :
      diagonal >= 12 ? "one-inch" : "small";
  };
  const deepGroups = new Set(["deep-sky-cooled","deep-sky","DSLR","mirrorless"]);
  function fitsScope(m,c){
    return (c.scopeMaker === "*" || c.scopeMaker === m.manufacturer) &&
      (c.opticalType === "*" || c.opticalType === opticGroup(m)) &&
      (c.apertureBand === "*" || c.apertureBand === apertureGroup(m.D)) &&
      (c.focalBand === "*" || c.focalBand === focalGroup(m.f*c.factor/m.D));
  }
  function fitsCamera(m,c){
    return (c.cameraMaker === "*" || c.cameraMaker === m.manufacturer) &&
      (c.cameraColor === "*" || m.color === "both" || c.cameraColor === m.color) &&
      (c.sensorBand === "*" || c.sensorBand === sensorGroup(m)) &&
      (c.cameraPurpose === "all" || deepGroups.has(m.recommendationGroup) ||
       c.cameraPurpose === "deepLucky" && m.recommendationGroup === "lucky-imaging");
  }
  function blockedCombination(scope,camera){
    if(!scope||!camera)return false;
    // Explicit manufacturer constraints only. Future integrated smart
    // systems can name their fixed partner without joining unrelated parts.
    return (scope.fixedCameraId&&scope.fixedCameraId!==camera.id)||
      (camera.fixedScopeId&&camera.fixedScopeId!==scope.id)||
      (scope.blockedCameraGroups||[]).includes(camera.recommendationGroup);
  }
  function buildOwn(c){
    return api.gear().map((g,i)=>{
      const e={name:g.name,D:+c["D"+i],f:+g.focal,pix:+g.pixel,w:+g.width,h:+g.height,own:true,id:ownId(g)};
      // Preserve owner-entered equipment. Warn only for clear named matches;
      // a different adapter or custom setup is not automatically deleted.
      const n=String(g.name).toLowerCase(),scope=scopes.find(s=>s.blockedCameraGroups?.length&&(n.includes(s.name.toLowerCase())||(s.knownMountAliases||[]).some(alias=>n.includes(alias)))),
        camera=cameras.find(m=>n.includes(m.name.toLowerCase()));
      if(blockedCombination(scope,camera))e.blockedConnection=true;
      return e;
    }).filter(validRig);
  }
  const validRig = e => [e.D,e.f,e.pix,e.w,e.h].every(x=>Number.isFinite(x)&&x>0);
  function preset(sid,cid,c){
    const s = sid===customScope?{id:customScope,name:t("任意鏡筒","Custom scope"),D:c.dia,f:c.focal}:scopeById.get(sid);
    const m = cid===customCamera?{id:customCamera,name:t("任意カメラ","Custom camera"),pix:c.pixel,w:c.width,h:c.height}:cameraById.get(cid);
    if(!s||!m||blockedCombination(s,m))return null;
    const e={name:s.name+" + "+m.name+(c.factor===1?"":" ×"+c.factor),D:s.D,f:s.f*c.factor,pix:m.pix,w:m.w,h:m.h,id:pairId(sid,cid),scopeMeta:s,cameraMeta:m};
    return validRig(e)?e:null;
  }
  let catalogCacheKey="",catalogCache=[];
  function buildCatalog(c){
    const keys=["scope","camera","scopeMaker","opticalType","apertureBand","focalBand","cameraMaker","cameraColor","sensorBand","cameraPurpose","factor","dia","focal","pixel","width","height"];
    const ck=JSON.stringify([api.ja(),...keys.map(k=>c[k])]);
    if(ck===catalogCacheKey)return catalogCache;
    const optics=c.scope===customScope?[customScope]:scopes.filter(m=>(c.scope==="*"||c.scope===m.id)&&fitsScope(m,c)).map(m=>m.id);
    // A specifically selected camera is available even for guiding/planetary use;
    // the default recommendation group only filters when All is selected.
    const sensors=c.camera===customCamera?[customCamera]:cameras.filter(m=>(c.camera==="*"||c.camera===m.id)&&fitsCamera(m,c.camera==="*"?c:{...c,cameraPurpose:"all"})).map(m=>m.id);
    catalogCacheKey=ck;
    catalogCache=optics.flatMap(sid=>sensors.map(cid=>preset(sid,cid,c))).filter(Boolean);
    return catalogCache;
  }
  function imageCircleWarning(e,c){
    if(e.blockedConnection)return t("公称取付条件に不適合（要確認）","Outside specified mounting conditions");
    const s=e.scopeMeta;
    if(!s||c.factor!==1||!(s.imageCircle>0))return "";
    const diagonal=Math.hypot(e.pix*e.w/1000,e.pix*e.h/1000);
    if(diagonal<=s.imageCircle+.05)return "";
    return s.usableField&&diagonal<=s.usableField+.05?
      t("最適像円を超える","Beyond optimal image circle"):
      t("公称像円を超える（非推奨）","Beyond specified image circle (not recommended)");
  }
  function hardCircleMismatch(e,c){
    if(e.blockedConnection)return true;
    const s=e.scopeMeta;
    if(!s||c.factor!==1||!(s.imageCircle>0))return false;
    return Math.hypot(e.pix*e.w/1000,e.pix*e.h/1000)>(s.usableField||s.imageCircle)+.05;
  }
  function uniqueGeometry(items){
    // Same scope and effectively identical pixel pitch / sensor dimensions.
    // Keep every model available via selection; group only ranking display.
    const groups=new Map();
    for(const r of items){
      const e=r.e, key=[e.scopeMeta?.id,e.f,e.pix.toFixed(2),(e.w*e.pix/1000).toFixed(1),(e.h*e.pix/1000).toFixed(1)].join("|");
      const prior=groups.get(key);
      if(prior){prior.similar=(prior.similar||0)+1;continue;}
      groups.set(key,r);
    }
    return [...groups.values()];
  }
  function metric(p, c) {
    const k = p.id + "|" + c.alt + "|" + c.moon;
    if (!cache.has(k)) cache.set(k, api.metric(p, samples, c.alt, c.moon));
    return cache.get(k);
  }
  const chart = document.getElementById("chartpanel"),
    bar = chart.querySelector(".projection-toggle");
  const explore = document.createElement("button");
  explore.id = "modeExplore";
  explore.type = "button";
  explore.setAttribute("aria-pressed", "false");
  bar.append(explore);
  const style = document.createElement("style");
  style.textContent = `
    body[data-pn-layout="mobile"] #chartpanel .projection-toggle button[id]{padding-inline:clamp(3px,1.6vw,12px)!important}
    @container (max-width:720px){#chartpanel .projection-toggle button[id]{padding-inline:5px;font-size:11px}}
    #chartpanel.exploring > :not(.projection-toggle):not(#pnAdvisor){visibility:hidden!important;pointer-events:none!important}
    #chartpanel.exploring > .projection-toggle{z-index:21}
    #chartpanel.exploring #pnAdvisor{position:absolute;inset:68px 0 0;width:100%;height:calc(100% - 68px);max-width:none;max-height:none;border:0;border-radius:0;z-index:20}
    body[data-pn-layout="mobile"] #chartpanel.exploring > :not(.projection-toggle):not(#pnAdvisor){display:none!important}
    body[data-pn-layout="mobile"] #chartpanel.exploring #pnAdvisor{position:relative;inset:auto;height:auto;max-height:78dvh}
    body[data-pn-layout="mobile"] #pnConditionsScroll .conditions-head > h2{display:none}
  `;
  document.head.append(style);
  let exploring = false,
    previous,
    full = false,
    compareTab = 0,
    targetPage = 0,
    targetSearch = "",
    rigDetail="",
    reverseNotice="",
    lastExploreTab = [0,1,2,3].includes(saved.exploreTab)?saved.exploreTab:3;
  const tabPages=[0,0,0,0], tabDetails=[false,false,false,false], tabScroll=[0,0,0,0], tabSettings=[false,false,false,false];
  function localize() {
    const ja = api.ja(),
      small = document.body.dataset.pnLayout === "mobile";
    explore.textContent = ja ? (small ? "探索" : "探索モード") : "Explore";
    explore.setAttribute("aria-label", ja ? "探索モード" : "Explore");
    launch.textContent = ja ? "撮影機材を比較" : "Compare equipment";
    launch.setAttribute("aria-label", ja ? "探索モードで撮影機材を比較" : "Compare equipment in Explore");
    root.setAttribute("aria-label", ja ? "探索モード" : "Explore");
  }
  localize();
  new MutationObserver(() => {
    localize();
    if (root.open && currentJa !== api.ja()) open(tab);
  }).observe(document.getElementById("modeSky"), { childList: true });
  function markMode() {
    if (!exploring) return;
    for (const b of bar.querySelectorAll("button")) {
      b.classList.toggle("active", b === explore);
      b.setAttribute("aria-pressed", String(b === explore));
    }
  }
  new MutationObserver(() => {
    if (exploring && bar.querySelector("button.active:not(#modeExplore)"))
      markMode();
  }).observe(bar, {
    subtree: true,
    attributes: true,
    attributeFilter: ["class"],
  });
  // One authoritative date / altitude / lunar-separation state belongs to
  // the existing observation planner. Explore never keeps stale copies.
  function syncSharedConditions(forceNight=false){
    if(!root.open)return;
    const alt=root.querySelector("[name=alt]"),moon=root.querySelector("[name=moon]"),date=el("date");
    if(alt)alt.value=String(api.alt());
    if(moon)moon.value=String(api.moon());
    const nextNight=api.night();
    if(date)date.value=nextNight?.date||"";
    if(forceNight||nextNight?.date!==night?.date){night=nextNight;samples=api.samples(night,10);cache?.clear();}
  }
  const sharedControlIds=[
    "pnObsNightPrev","pnObsNightNext","pnObsNightToday","pnObsNightDate",
    "pnAltDate","pnAltElevation","pnAltMoonAvoid","pnObsNightMinAlt","pnObsNightMoon",
    "obsLat","obsLon","obsUTC","resetDisplayFilters","applyFavoriteFilters"
  ];
  for(const id of sharedControlIds){
    const n=document.getElementById(id);
    n?.addEventListener(n.tagName==="BUTTON"?"click":"change",()=>{
      if(!exploring||!root.open)return;
      syncSharedConditions(true);page=0;render();
    });
  }
  function setSharedControl(id,value){
    const n=document.getElementById(id);
    if(!n)return false;
    n.value=String(value);
    n.dispatchEvent(new Event("change",{bubbles:true}));
    return true;
  }
  function leave() {
    if (!exploring) return;
    rememberTargets();
    rememberView();
    root.close();
    exploring = false;
    chart.classList.remove("exploring");
    explore.classList.remove("active");
    explore.setAttribute("aria-pressed", "false");
    if (previous) {
      previous.classList.add("active");
      previous.setAttribute("aria-pressed", "true");
    }
    document.body.append(root);
  }
  bar.addEventListener(
    "click",
    (e) => {
      const button = e.target.closest("button");
      if (button && button !== explore) leave();
    },
    true,
  );
  explore.onclick = () => {
    if (!exploring) open(api.current()?lastExploreTab:3);
  };
  let currentJa;
  function rememberView(){
    if(tab===null||tab===undefined||!root.open)return;
    tabPages[tab]=page||0;tabDetails[tab]=full;tabScroll[tab]=root.scrollTop||0;
    tabSettings[tab]=!el("settings").hidden;
    lastExploreTab=tab;saved.exploreTab=tab;
  }
  function rememberTargets() {
    if (tab === 3 && root.open) {
      targetPage = page;
      targetSearch = el("search").value;
    }
  }
  function open(start = 3) {
    const sameLanguage = currentJa === api.ja();
    if (exploring && root.open && sameLanguage) {
      if (api.current()) target = api.current();
      if(tab===start)render();else switchTab(start);
      return;
    }
    rememberTargets();
    rememberView();
    currentJa = api.ja();
    if (root.open) root.close();
    if (!exploring) {
      if (document.getElementById("modeDSO").classList.contains("active"))
        document.getElementById("modeSky").click();
      previous = bar.querySelector(".active");
      previous?.classList.remove("active");
      previous?.setAttribute("aria-pressed", "false");
      exploring = true;
      chart.classList.add("exploring");
      chart.append(root);
      explore.classList.add("active");
      explore.setAttribute("aria-pressed", "true");
    }
    t = (ja, en) => (api.ja() ? ja : en);
    saved.alt=api.alt();saved.moon=api.moon();
    night = api.night();
    samples = api.samples(night, 10);
    cache = new Map();
    page = 0;
    objects = api.objects;
    const previousTarget=target;
    target = api.current() || null;
    if(previousTarget&&previousTarget.id!==target?.id){tabPages[0]=tabPages[1]=tabPages[2]=0;tabScroll[0]=tabScroll[1]=tabScroll[2]=0;rigDetail="";}
    tab = null;
    const labels = [
      t("おすすめ", "Recommendation"),
      t("登録機材", "My equipment"),
      t("機材を探す", "Find equipment"),
    ];
    scopeMenuKey=cameraMenuKey="";
    const makers = list => [["*",t("すべて","All")],...[...new Set(list.map(m=>m.manufacturer))].sort().map(m=>[m,m])];
    const diameters = api
      .gear()
      .map((g, i) => {
        const match = [...scopes,{name:"R150S",D:150},{name:"Sigma 600mm F8",D:75}].find(
          ({name:n}) =>
            g.name.toLowerCase().includes(n.toLowerCase()) ||
            (["HAC125DX", "R200SS", "MAK127"].includes(n.split(" ").at(-1)) &&
              g.name.toLowerCase().includes(n.split(" ").at(-1).toLowerCase())),
        );
        const id = "aperture:" + g.name + "|" + g.focal;
        saved["D" + i] = saved[id] ?? match?.D ?? "";
        return field(
          "D" + i,
          esc(g.name) + " · mm",
          saved["D" + i],
          1,
          5000,
          true,
        );
      })
      .join("");
    root.innerHTML = `<style>
  #pnAdvisor{color-scheme:dark;background:#0b1829;color:#e0edf9;border:1px solid #406078;width:min(780px,96vw);max-width:96vw;max-height:93dvh;padding:0;border-radius:14px;font:14px/1.5 system-ui;text-align:left;overflow:auto;margin:auto}
  #pnAdvisor::backdrop{background:#020811bd}
  #pnAdvisor *{box-sizing:border-box}
  #pnAdvisor header,#pnAdvisor nav,#pnAdvisor .bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  #pnAdvisor header{position:sticky;top:0;z-index:2;background:#12273c;padding:12px 16px;justify-content:space-between}
  #pnAdvisor main{display:block;padding:16px;height:auto;overflow:visible;background:none}
  #pnAdvisor .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(146px,100%),1fr));gap:10px;margin:10px 0}
  #pnAdvisor label{display:block;font-size:12px;color:#bed2e4;min-width:0;overflow-wrap:anywhere}
  #pnAdvisor :is(button,input,select){font:inherit;color:#e3effa;background:#142b42;border:1px solid #3d5970;border-radius:6px;padding:7px;max-width:100%;height:auto;margin:0}
  #pnAdvisor input:not([type=checkbox]),#pnAdvisor select{display:block;width:100%;margin-top:4px}
  #pnAdvisor button,#pnAdvisor summary{cursor:pointer}
  #pnAdvisor button:hover,#pnAdvisor button.active{background:#23575d;border-color:#70dace;color:white}
  #pnAdvisor button:disabled{opacity:.45}
  #pnAdvisor details{margin:10px 0;border-top:1px solid #29435b;padding:9px 0 0}
  #pnAdvisor summary,#pnAdvisor strong{color:#82e1d2}
  #pnAdvisor p{margin:8px 0;color:#b7ccdf;font-size:13px}
  #pnAdvisor .card{background:#132940;border-radius:8px;padding:12px;overflow-wrap:anywhere}
  #pnAdvisor b{font-size:18px;display:block;color:#fafcff;font-weight:600}
  #pnAdvisor .scroll{overflow:auto;max-height:51vh}
  #pnAdvisor table{border-collapse:separate;border-spacing:0;width:100%;font:13px/1.45 system-ui;color:inherit;font-variant-numeric:tabular-nums}
  #pnAdvisor td,#pnAdvisor th{background:#0f2032;padding:9px;border:0;border-bottom:1px solid #29435b;text-align:right;white-space:nowrap}
  #pnAdvisor th{position:sticky;top:0;background:#1b344d}
  #pnAdvisor :is(td,th):first-child{text-align:left;white-space:normal;min-width:150px}
  #pnAdvisor .warn{color:#ffca87}
  #pnAdvisor [hidden]{display:none!important}
  @media(max-width:600px){#pnAdvisor main{padding:10px}#pnAdvisor nav button{flex:1 0 44%}#pnAdvisor header{font-size:12px}#pnAdvisor .grid{grid-template-columns:1fr 1fr}#pnAdvisor input,#pnAdvisor select{font-size:16px}}
  #pnAdvisor nav{gap:0;border-bottom:1px solid #304861;margin-bottom:12px}
  #pnAdvisor nav.subnav{margin:0 0 12px;border-bottom:0;gap:5px}
  #pnAdvisor nav.subnav button{font-size:12px;border:1px solid #3d5970;border-radius:6px;padding:7px 4px;flex:1 1 0}
  #pnAdvisor nav.subnav button.active{background:#23575d;border-color:#70dace;color:white}
  #pnAdvisor nav.mode-tabs button{flex:1 1 0;min-width:0;white-space:normal}
  #pnAdvisor nav button{flex:1;background:none;border:none;border-radius:0;padding:10px 4px;color:#abc1d5}
  #pnAdvisor nav button.active{background:transparent;color:#86ebdc;border-bottom:2px solid #63dec8;font-weight:650}
  #pnAdvisor main{max-width:960px;margin:auto;container-type:inline-size}
  #pnAdvisor .context-line{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;background:#10283b;border-radius:7px;margin:8px 0}
  #pnAdvisor .context-line>div{min-width:0}
  #pnAdvisor .context-line strong,#pnAdvisor .context-line span{display:block;overflow-wrap:anywhere}
  #pnAdvisor .context-line span{font-size:12px;color:#b7ccdf}
  #pnAdvisor .context-line button{flex:none;white-space:nowrap;font-size:12px}
  #pnAdvisor .result-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr));gap:6px}
  #pnAdvisor .result-card{background:#102438;border:1px solid #29435b;border-radius:8px;padding:8px;margin:0;overflow-wrap:anywhere}
  #pnAdvisor .result-card .card-action{font-size:12px;margin-top:4px;padding:4px 8px}
  #pnAdvisor .result-card .rig-extra{border-top:1px solid #29435b;margin:6px 0 0;padding-top:5px;font-size:12px}
  #pnAdvisor .active-filters{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px;color:#b7ccdf}
  #pnAdvisor .active-filters button{font-size:12px;flex:none;padding:4px 8px}
  #pnAdvisor #ia-filters{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin:6px 0 10px}
  #pnAdvisor #ia-filters>label:not(.check){display:flex;align-items:center;gap:4px}
  #pnAdvisor #ia-filters>label:not(.check) input{width:64px;margin:0}
  #pnAdvisor #ia-filters label.check{display:flex;align-items:center;gap:4px}
  #pnAdvisor #ia-page-number{display:inline-block;width:5em;font-size:13px;margin:0}
  #pnAdvisor .search-line{display:flex;align-items:end;gap:5px}
  #pnAdvisor .search-line label{flex:1;min-width:0}
  #pnAdvisor .search-line button{font-size:12px;white-space:nowrap}
  #pnAdvisor .result-card.best{border-left:3px solid #55cfbe}
  #pnAdvisor .result-card .result-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
  #pnAdvisor .result-head button{background:none;border:0;border-radius:0;text-align:left;padding:2px;min-width:0;flex:1;font-weight:650;overflow-wrap:anywhere}
  #pnAdvisor .result-head button:hover{text-decoration:underline;color:#85eee1;background:none}
  #pnAdvisor .fit-score{font-size:12px;white-space:nowrap;text-align:right;color:#82e1d2}
  #pnAdvisor .fit-score strong{font-size:17px;display:block;line-height:1.2}
  #pnAdvisor .result-metrics{display:flex;flex-wrap:wrap;gap:4px 13px;margin:4px 0;color:#bdcfe0;font-size:12px}
  #pnAdvisor .result-metrics span{white-space:nowrap}
  #pnAdvisor .result-warning{color:#ffca87;font-size:12px;margin:4px 0 0}
  #pnAdvisor .result-guide{font-size:12px;margin:6px 0;color:#b7ccdf}
  @container (max-width:650px){
    #pnAdvisor .scroll{overflow:visible;max-height:none}
    #pnAdvisor .scroll table,#pnAdvisor .scroll tbody{display:block}
    #pnAdvisor .scroll thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
    #pnAdvisor .scroll tr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1px;margin:8px 0;padding:2px;background:#29435b;border-radius:8px}
    #pnAdvisor .scroll td{min-width:0;white-space:normal;overflow-wrap:anywhere;text-align:left;border:0;padding:8px}
    #pnAdvisor .scroll td:first-child{grid-column:1/-1;min-width:0}
    #pnAdvisor .scroll td:not(:first-child)::before{content:attr(data-label);display:block;font-size:11px;color:#b2c9df}
    #pnAdvisor .context-line{align-items:flex-start}
    #pnAdvisor .context-line button{white-space:normal;max-width:42%}
  }
  #pnAdvisor .tools{display:flex;gap:10px;align-items:end;flex-wrap:wrap;margin:10px 0 16px}
  #pnAdvisor .tools label{flex:1;min-width:120px}
  #pnAdvisor .tools button{font-size:13px;min-height:36px}
  #pnAdvisor .lead{padding:18px 16px;background:#122c3d;border-left:3px solid #55cfbe;border-radius:6px;margin:14px 0}
  #pnAdvisor .lead b{margin:5px 0;font-size:clamp(17px,2vw,23px);overflow-wrap:anywhere}
  #pnAdvisor .row{display:flex;align-items:center;gap:12px;border-bottom:1px solid #25394d;padding:13px 3px}
  #pnAdvisor .row button{flex:1;min-width:0;text-align:left;overflow-wrap:anywhere;background:none;border:0;padding:0;font-weight:550}
  #pnAdvisor .row button:hover{color:#8aefdf;text-decoration:underline}
  #pnAdvisor .row span{font-size:13px;color:#b2c9df;text-align:right}
  #pnAdvisor .row strong{min-width:38px;text-align:right}
  #pnAdvisor .bar{justify-content:space-between;margin:16px 0 6px}
  #pnAdvisor .bar button{font-size:13px}
  #pnAdvisor #ia-settings{background:#101f31;border-radius:8px;padding:12px}
  #pnAdvisor #ia-reverse{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end}
  #pnAdvisor #ia-reverse input{font-size:13px}
  #pnAdvisor #ia-reverse label{font-size:13px}
  #pnAdvisor #ia-reverse-models{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:10px}
  #pnAdvisor #ia-catalog-controls{background:#101f31;padding:10px 12px;border-radius:8px;margin:0 0 12px}
  #pnAdvisor #ia-catalog-controls .grid{margin:6px 0}
  #pnAdvisor .small-note{font-size:11px;color:#b7ccdf}
  @media(max-width:430px){#pnAdvisor #ia-reverse-models,#pnAdvisor #ia-catalog-controls .grid{grid-template-columns:1fr}}
  #pnAdvisor #ia-title{max-width:52%;overflow-wrap:anywhere}
  #pnAdvisor header{flex-wrap:nowrap}
  #pnAdvisor .grid{grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr))}
  @media(max-width:560px){#pnAdvisor #ia-reverse{grid-template-columns:1fr}#pnAdvisor .row{gap:7px}#pnAdvisor .row button{font-size:13px}#pnAdvisor .lead{padding:12px}#pnAdvisor header{padding:8px}}
  </style>
  <main><nav class="mode-tabs" aria-label="${t("探索機能", "Explore tools")}"><button data-section="targets">${t("天体を探す", "Find targets")}</button><button data-section="compare">${t("撮影機材を比較", "Compare equipment")}</button></nav>
  <nav class="subnav" id="ia-compare-tabs" aria-label="${t("機材比較方法", "Comparison type")}" hidden>${labels.map((label, i) => `<button data-tab="${i}">${label}</button>`).join("")}</nav>
  <div id="ia-context" class="context-line" role="status" aria-live="polite"></div>
  <div class="tools">
  ${choice(
    "mode",
    t("撮影目的", "Goal"),
    Object.keys(modes).map((m, i) => [
      m,
      t(["総合", "淡い構造", "微細構造", "ハロー", "広域", "撮影効率"][i], m),
    ]),
    "Balanced",
  )}
  <button id="ia-config" aria-expanded="false" aria-controls="ia-settings">${t("条件", "Settings")}</button></div>
  <section id="ia-catalog-controls" hidden>
  <div class="grid">
  ${modelChoice("scope",t("鏡筒","Scope"),scopes,customScope,true,"*")}
  ${modelChoice("camera",t("カメラ","Camera"),cameras,customCamera,true,"*")}
  </div>
  <details id="ia-catalog-filters"><summary>${t("絞り込み","Filters")}</summary><div class="grid">
  ${choice("scopeMaker",t("鏡筒メーカー","Scope maker"),makers(scopes),"*")}
  ${choice("opticalType",t("光学方式","Optics"),[["*",t("すべて","All")],["refractor",t("屈折","Refractor")],["newtonian",t("ニュートン","Newtonian")],["astrograph",t("アストログラフ","Astrograph")],["cassegrain",t("カセグレン系","Cassegrain")]],"*")}
  ${choice("apertureBand",t("口径 mm","Aperture mm"),[["*",t("すべて","All")],["small","<80"],["medium","80–129"],["large","130–199"],["very-large","≥200"]],"*")}
  ${choice("focalBand",t("F値","f-number"),[["*",t("すべて","All")],["fast","<3.5"],["medium","3.5–<6"],["slow","6–<8"],["very-slow","≥8"]],"*")}
  ${choice("cameraMaker",t("カメラメーカー","Camera maker"),makers(cameras),"*")}
  ${choice("cameraColor",t("色方式","Color"),[["*",t("すべて","All")],["color",t("カラー","Color")],["mono",t("モノクロ","Mono")]],"*")}
  ${choice("sensorBand",t("センサー","Sensor"),[["*",t("すべて","All")],["small",t("小型","Small")],["one-inch","1″"],["four-thirds","4/3″"],["aps-c","APS-C"],["full-frame",t("フルサイズ","Full frame")],["medium-format",t("中判","Medium format")]],"*")}
  ${choice("cameraPurpose",t("用途","Use"),[["deep",t("深空・一般","Deep sky / general")],["deepLucky",t("短秒露光も含む","Include lucky imaging")],["all",t("全用途","All uses")]],"deep")}
  </div></details>
  <div id="ia-filter-summary" class="active-filters"><span id="ia-active-filters"></span><button data-clear-catalog>${t("解除","Clear filters")}</button></div>
  <p class="small-note">${t("寸法による比較．接続・合焦・補正範囲は別途確認．","Geometry comparison; verify adapters, focus and correction separately.")}</p>
  </section>
  <div id="ia-settings" hidden><div class="grid">
  ${field("seeing", t("シーイング ″", "Seeing ″"), 2.5, 0.1, 30)}
  ${field("guide", t("追尾誤差 FWHM ″", "Guiding FWHM ″"), 0.5, 0, 30)}
  ${field("fill", t("目標占有率 %", "Desired fill %"), 70, 5, 100)}
  <label>${t("観測日","Date")}<input id="ia-date" type="date" value="${esc(night?.date||"")}" aria-label="${t("観測日","Observing date")}"></label>
  ${choice("alt",t("最低高度","Min altitude"),[20,30,40,50].map(v=>[v,v+"°"]),api.alt())}
  ${choice("moon",t("月離角","Moon separation"),[[0,t("条件なし","Off")],[30,"30°"],[45,"45°"],[60,"60°"]],api.moon())}
  </div>
  <details id="ia-design"><summary>${t("理想機材の設計条件", "Design constraints")}</summary><div class="grid">
  ${field("cap", t("口径上限 mm", "Max aperture mm"), 300, 20, 2000)}
  ${field("fast", t("最小 F値", "Minimum f-number"), 2, 1, 15)}
  ${field("sw", t("センサー長辺 mm", "Sensor long mm"), 23.5, 1, 100)}
  ${field("sh", t("センサー短辺 mm", "Sensor short mm"), 15.7, 1, 100)}</div></details>
  <details id="ia-own"><summary>${t("登録機材の有効口径を入力・確認", "Check aperture of saved setups")}</summary>
  <p>${t("口径・センサー寸法が未入力の機材は除外します．画素数は機材登録画面で設定します．", "Incomplete rigs are omitted. Set sensor dimensions in Equipment.")}</p><div class="grid">${diameters}</div></details>
  <details id="ia-presets"><summary>${t("補正倍率・任意機材", "Multiplier / custom equipment")}</summary><div class="grid">
  ${field("factor", t("補正倍率 ×", "Reducer / Barlow ×"), 1, 0.1, 10)}
  </div><div class="grid">${field("dia", t("任意口径 mm","Custom aperture mm"), 200, 1, 5000)}${field("focal", t("任意焦点距離 mm","Custom focal length mm"), 1000, 5, 50000)}
  ${field("pixel", t("任意画素 µm","Custom pixel µm"), 3.76, 0.1, 50)}${field("width", t("長辺 px","Width px"), 4000, 1, 100000)}${field("height", t("短辺 px","Height px"), 3000, 1, 100000)}</div>
  <p>${t("倍率は市販・任意鏡筒に適用．補正後の像円は未評価．", "Multiplier applies to catalog/custom optics; corrected image circle unknown.")}</p></details>
  <details><summary>${t("フィルター・露光計算・ハローの仮定", "Passband, exposure and halo assumptions")}</summary>
  <div class="grid">${choice(
    "line",
    t("撮影輝線", "Emission line"),
    [
      ["486.1", "Hβ"],
      ["656.3", "Hα"],
      ["500.7", "[O III]"],
      ["658.3", "[N II]"],
    ],
    "486.1",
  )}
  ${field("snr", "S/N", 5, 1, 1000)}${field("sub", t("1枚の秒数", "Sub s"), 60, 0.001, 7200)}
  ${field("sky", t("帯域内の空", "Band sky") + " ph/cm²/s/arcsec²", 0.001, 0, 1000)}
  ${field("eff", t("総合効率 %", "Net efficiency %"), 35, 0.1, 100)}
  ${field("rn", t("読出し e⁻ rms", "Read noise e⁻ rms"), 1.5, 0, 100)}
  ${field("dark", t("暗電流 e⁻/px/s", "Dark e⁻/px/s"), 0.01, 0, 100)}
  ${field("halo", t("ハロー径の倍率", "Halo diameter ×"), 2, 1, 20)}</div>
  <div id="ia-lines" class="grid"></div>
  <p>${t("輝線比はこの天体の観測値のみ入力．空はフィルター帯域内の光子数です．効率は遮蔽・透過率・量子効率・ベイヤー配列を含みます．初期値は全機材共通の例です．", "Enter observed ratios for this object only. Efficiency includes obstruction, transmission, QE and Bayer sampling. Defaults are illustrative and shared by all rigs.")}</p></details>
  </div>
  <div id="ia-reverse"><label>${t("機材", "Equipment")}<select id="ia-rig"></select></label><div class="search-line"><label>${t("天体検索", "Search")}<input id="ia-search" aria-label="${t("天体検索","Search PN")}" placeholder="PN G / HASH / name"></label><button data-clear-search>${t("解除","Clear")}</button></div>
  <div id="ia-reverse-models" hidden>
    ${modelChoice("reverseScope",t("鏡筒","Scope"),scopes,customScope,false,scopes[0].id)}
    ${modelChoice("reverseCamera",t("カメラ","Camera"),cameras,customCamera,false,cameras[0].id)}
  </div></div>
  <div id="ia-filters">
  ${field("budget",t("撮影枠 h","Budget h"),3,0.01,1000)}
  ${check("tonight",t("観測可能のみ","Observable only"))}
  ${check("within",t("撮影枠内のみ","Within budget"))}
  ${check("fits",t("単写に収まる","Fits one frame"))}
  </div>
  <p id="ia-notice" class="result-guide" role="status" aria-live="polite"></p>
  <p id="ia-guide" class="result-guide" hidden>${t("機材を選び，天体を検索．結果を選ぶと機材比較へ進みます．","Choose equipment and find a target. Select a result to compare equipment.")}</p>
  <div id="ia-result"></div>
  <details><summary>${t("計算方法と制限", "Methods and limitations")}</summary><p>${t(
    "長径を画面長辺に合わせ，短径不明時は円と仮定．Wide Field は径の2倍，Halo は指定倍率の領域を評価します．理想機材は口径上限とセンサー寸法の範囲で F値上限15，画素1–9 µm を探索した一案です．",
    "Major axis aligned with long side. Missing minor axis assumes a circle. Wide Field doubles the diameter. Halo uses your multiplier. Ideal is a candidate within the selected constraints, f/15 maximum and 1–9 µm pixels.",
  )}</p>
  <p>${t("適合度は構図・解像度・感度・サンプリングの加重評価で，検出確率ではありません．逆検索では観測時間も加味します．", "Fit weights framing, resolution, sensitivity and sampling. It is not a detection probability. Reverse search also weights observing time.")} <span id="ia-weights"></span></p>
  <p>FWHM ≈ √(seeing² + guiding² + (0.212 λ[nm]/D[mm])²) · S/N = S√t / √(S + B + n(d + RN²/sub))</p>
  <p>${t("S，B は出力画素の天体と空の電子数/秒，n は合算画素数．平均 Hβ は既存の logF − log₁₀(πθ²)（θ は半径，単位は秒角）．露光は均一面の目安で，消光，恒星飽和，較正誤差，撮影間隔を含みません．ハロー，測光不足，出力画素未満の天体は算出対象外です．", "S and B are object and sky electrons/s per output pixel, n is native pixels combined. Mean Hβ uses logF − log₁₀(πθ²), radius in arcsec. Uniform surface only. Excludes extinction, saturation, calibration errors and overheads. No time for halos, missing photometry or subpixel targets.")}</p></details></main>`;
    el("config").onclick = () => setSettingsOpen(el("settings").hidden);
    el("search").value = targetSearch;
    el("search").oninput = () => {
      page = targetPage = 0;
      targetSearch = el("search").value;
      reverseNotice="";
      renderSoon();
    };
    root.oninput = (evt) => {
      if (evt.target.id!=="ia-page-number"&&evt.target.type==="number"&&evt.target.validity.valid)renderSoon();
    };
    root.onchange = (evt) => {
      if(evt.target.id==="ia-page-number"){
        const v=+evt.target.value;
        if(Number.isFinite(v)&&v>=1){page=Math.floor(v)-1;render();}
        return;
      }
      if (evt.target === el("search"))return;
      if(evt.target.name==="alt"){
        if(setSharedControl("pnAltElevation",evt.target.value))return;
      }
      if(evt.target.name==="moon"){
        if(setSharedControl("pnAltMoonAvoid",+evt.target.value===0?"off":evt.target.value))return;
      }
      if(evt.target.id==="ia-date"){
        if(setSharedControl("pnObsNightDate",evt.target.value))return;
      }
      if (evt.target === el("rig")){saved.rig=evt.target.value;reverseNotice="";}
      if (["scope","camera","reverseScope","reverseCamera"].includes(evt.target.name) &&
          [customScope,customCamera].includes(evt.target.value)) {
        if(el("settings").hidden)el("config").click();
        el("presets").hidden=false;el("presets").open=true;
      }
      page = 0;
      render();
    };
    root.onclick = click;
    root.onkeydown = (e) => e.stopPropagation();
    root.show();
    root.scrollTop = 0;
    switchTab(start);
  }
  function setSettingsOpen(open){
    el("settings").hidden=!open;
    el("config").setAttribute("aria-expanded",String(open));
    el("config").textContent=open?t("条件を閉じる","Hide settings"):t("条件","Settings");
    if(tab!==null&&tab!==undefined)tabSettings[tab]=open;
  }
  function switchTab(i) {
    if(tab===i&&root.open)return;
    rememberTargets();
    rememberView();
    full=tabDetails[i];
    tab=i;lastExploreTab=i;saved.exploreTab=i;
    if(i!==3)compareTab=i;
    setSettingsOpen(tabSettings[i]);
    el("filters").hidden = i !== 3;
    el("catalog-controls").hidden = i !== 2;
    el("compare-tabs").hidden = i === 3;
    page = i === 3 ? targetPage : tabPages[i];
    root.querySelectorAll("[data-section], [data-tab]").forEach((b) => {
      const selected = b.dataset.section
        ? b.dataset.section === (i === 3 ? "targets" : "compare")
        : i === +b.dataset.tab;
      b.classList.toggle("active", selected);
      b.setAttribute("aria-pressed", String(selected));
    });
    for (const [j, k] of ["design", "own", "presets", "reverse"].entries()) {
      el(k).hidden = j !== i && !(i === 3 && j > 0);
      if (j < 3) el(k).open = j === i;
    }
    render();
    root.scrollTop=tabScroll[i]||0;
  }
  function click(evt) {
    const b = evt.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.section) switchTab(d.section === "targets" ? 3 : compareTab);
    if (d.tab != null) switchTab(+d.tab);
    if(d.clearSearch!=null){
      el("search").value=targetSearch="";reverseNotice="";page=targetPage=0;render();return;
    }
    if(d.clearCatalog!=null){
      for(const k of ["scope","camera","scopeMaker","opticalType","apertureBand","focalBand","cameraMaker","cameraColor","sensorBand"]){root.querySelector("[name="+k+"]").value="*";}
      root.querySelector("[name=cameraPurpose]").value="deep";
      page=0;rigDetail="";render();return;
    }
    if(d.rigDetail){rigDetail=rigDetail===d.rigDetail?"":d.rigDetail;render();return;}
    if (d.full != null) {
      full = !full;
      page = 0;
      render();
    }
    if (d.page != null) {
      page += +d.page;
      render();
    }
    if(d.ownSettings!=null){
      setSettingsOpen(true);el("own").hidden=false;el("own").open=true;
      return;
    }
    if(d.manage!=null){
      leave();
      if(document.body.dataset.pnLayout==="mobile")document.getElementById("pnMobileInfo")?.click();
      const editor=document.getElementById("equipmentEditor");
      if(editor){editor.open=true;editor.scrollIntoView?.({block:"nearest"});editor.querySelector("summary")?.focus();}
      return;
    }
    if (d.rig) {
      const [sid,cid]=splitPair(d.rig);
      if(sid&&cid){
        saved.rig="catalog";
        root.querySelector("[name=reverseScope]").value=sid;
        root.querySelector("[name=reverseCamera]").value=cid;
      }else saved.rig=d.rig;
      if(el("search").value){
        el("search").value=targetSearch="";
        reverseNotice=t("機材を変更しました．天体名の検索は解除しました．","Equipment changed; target-name search cleared.");
      }else reverseNotice="";
      targetPage=0;tabPages[3]=0;tabScroll[3]=0;
      switchTab(3);
    }
    if (d.pick != null) {
      const picked=items[+d.pick]?.p;if(!picked)return;
      target=picked;
      tabPages[0]=tabPages[1]=tabPages[2]=0;
      tabScroll[0]=tabScroll[1]=tabScroll[2]=0;
      api.select(target);
      switchTab(0);
    }
    if (d.show != null && target) {
      leave();
      api.select(target);
      document.getElementById("modeSky").click();
    }
  }
  let renderTimer=null,rigListKey="";
  function renderSoon(){
    clearTimeout(renderTimer);
    renderTimer=setTimeout(()=>{renderTimer=null;if(root.open)render();},180);
  }
  function render() {
    clearTimeout(renderTimer);renderTimer=null;
    const out = el("result");
    if ([...root.querySelectorAll("input")].some(n=>n.id!=="ia-page-number"&&!n.validity.valid)) {
      out.textContent = t(
        "入力範囲を確認してください．",
        "Check the numeric inputs.",
      );
      return;
    }
    syncSharedConditions();
    const raw=state();raw.alt=+raw.alt;raw.moon=+raw.moon;
    saved = { ...saved, ...raw, ratios: saved.ratios || {} };
    api
      .gear()
      .forEach(
        (g, i) =>
          (saved["aperture:" + g.name + "|" + g.focal] = raw["D" + i] ?? ""),
      );
    const lines = el("lines");
    const bands = [
      ["656.3", "Hα"],
      ["500.7", "[O III]"],
      ["658.3", "[N II]"],
    ];
    if (target && lines.dataset.id === target.id) {
      saved.ratios[target.id] = Object.fromEntries(
        bands.map(([v]) => [v, raw["ratio" + v]]),
      );
    } else if (target) {
      lines.dataset.id = target.id;
      lines.innerHTML = bands
        .map(([v, n]) => {
          const k = "ratio" + v;
          saved[k] = saved.ratios[target.id]?.[v] ?? "";
          return field(
            k,
            esc(api.name(target)) + " · " + n + "/Hβ",
            saved[k],
            0.00001,
            10000,
            true,
          );
        })
        .join("");
    }
    lines.hidden = !target || tab === 3;
    const c = conditions(saved);
    if (tab === 0 && c.sw < c.sh) {
      out.textContent = t(
        "センサー長辺と短辺を確認してください．",
        "Long side must exceed short side.",
      );
      return;
    }
    const A = (Math.PI * 100 * c.eff) / 100;
    c.ref =
      A /
      Math.sqrt(
        Math.max(1e-12, c.sky * A * c.scale ** 2 + c.dark + c.rn ** 2 / c.sub),
      );
    // The reverse selector never contains a Cartesian product: it has only
    // saved rigs and one catalog/custom choice. Models are independent.
    const own = buildOwn(c),rig=el("rig");
    const rk=JSON.stringify([api.ja(),own.map(e=>[e.id,e.name])]);
    if(rk!==rigListKey||!rig.options.length){
      rig.replaceChildren(...own.map(e=>new Option("★ "+e.name,e.id)),
        new Option(t("市販・任意機材","Catalog / custom"),"catalog"));
      rigListKey=rk;
    }
    const desired=saved.rig;
    rig.value=desired==="catalog"||own.some(e=>e.id===desired)?desired:(own[0]?.id||"catalog");
    saved.rig=rig.value;
    el("reverse-models").hidden=rig.value!=="catalog"||tab!==3;
    el("guide").hidden=tab!==3;
    el("notice").textContent=tab===3?reverseNotice:"";
    el("notice").hidden=tab!==3||!reverseNotice;
    if(tab===2){
      updateCatalogMenus(c);
      const active=[];
      for(const k of ["scopeMaker","opticalType","apertureBand","focalBand","cameraMaker","cameraColor","sensorBand","cameraPurpose"]){
        const node=root.querySelector("[name="+k+"]"),v=node.value;
        if(v!=="*"&&!(k==="cameraPurpose"&&v==="deep"))active.push(node.selectedOptions?.[0]?.textContent||[...node.options].find(o=>o.value===v)?.textContent||v);
      }
      el("active-filters").textContent=active.length?active.join(" · "):c.camera!=="*"?t("機種指定","Model selected"):t("絞り込みなし（深空・一般）","No filters (deep sky/general)");
      const clear=el("filter-summary").querySelector("button");
      if(clear)clear.disabled=!active.length&&c.scope==="*"&&c.camera==="*";
    }
    setups=tab===1?own:tab===2?buildCatalog(c):[];
    const reverseRig=tab===3?(rig.value==="catalog"?preset(c.reverseScope,c.reverseCamera,c):own.find(e=>e.id===rig.value)):null;
    try {
      localStorage.setItem(key, JSON.stringify(saved));
    } catch {}
    el("weights").textContent = c.weights
      .map((n) => Math.round(n * 100) + "%")
      .join(" / ");
    const name = (p) => esc(api.name(p)) + " · PN G" + esc(p.id);

    const nightInfo=`<p>${esc(api.location())} · ${t("目標スケール","Target scale")} ${fmt(c.scale,3)}″/px</p>`;
    const targetLabel=tab===3?t("観測条件","Observing conditions"):(target?api.name(target):t("天体未選択","No target selected"));
    const shortConditions=`${esc(night?.date||"—")} · ${t("高度","Altitude")} ≥ ${c.alt}° · ${c.moon?"☾ ≥ "+c.moon+"°":t("月条件なし","Moon off")} · ${t("シーイング","Seeing")} ${fmt(saved.seeing)}″`;
    el("context").innerHTML=`<div><strong>${esc(targetLabel)}</strong><span>${shortConditions}</span></div>${tab===3||tab===1?`<button data-manage>${t("機材登録・編集","Manage equipment")}</button>`:""}`;
    if (tab !== 3 && !target) {
      out.innerHTML = `<p>${t("天体を選ぶと，その天体に合う機材を比較できます．", "Choose a target to compare equipment.")}</p><button data-tab="3">${t("天体を選択", "Select a PN")}</button>`;
      return;
    }
    let intro = "",
      context = nightInfo;
    const reason = (r) =>
      r.occupancy > 1
        ? t("画角に収まりません", "Exceeds field")
        : t("画面占有率 ", "Frame fill ") + fmt(100 * r.occupancy) + "%";

    const exposure = (r) =>
      r.hours
        ? t("総露光の目安 ", "Estimated exposure ") + time(r.hours)
        : t("露光時間は推定不可", "Exposure unavailable");
    if (tab !== 3) {
      const [a, b] = dim(target),
        m = metric(target, c),
        sb = api.sb(target);
      const ratios = c.ratios[target.id] || {};
      const strongest = [["486.1", "Hβ"], ...bands]
        .filter(([v]) => v === "486.1" || ratios[v] > 0)
        .sort(([u], [v]) => (ratios[v] || 1) * v - (ratios[u] || 1) * u);
      const filter =
        strongest.length > 1
          ? strongest[0][1] +
            t(
              "（入力済み輝線の光子数比較）",
              " by photon count among supplied lines",
            )
          : t("未判定．Hα と [O III] を試写", "Unknown. Test Hα and [O III]");
      intro = `<div class="bar"><span>${fmt(a)}″ × ${fmt(b)}″ · ${t("撮影可能","Available")} ${fmt(m.available,2)} h</span><button data-show>${t("天球で表示","Show on sky")}</button></div>`;
      context += `<p>PN G${esc(target.id)}</p>
   <p>log Hβ / arcsec² ${fmt(sb, 2)} · ${t("フィルター候補", "Filter")} ${filter} · ${t("露光試算", "Estimate")} ${c.line} nm · S/N ${c.snr}</p>`;
      if (!a) {
        out.innerHTML =
          intro +
          t("視直径不明のため評価できません．", "No angular size available.");
        return;
      }
      if (tab === 0) {
        const r = ideal(target, c),
          { D, f, pix } = r.e;
        const card = (k, v) => `<div class="card">${k}<b>${v}</b></div>`;
        out.innerHTML =
          intro +
          `<div class="lead"><strong>${t("推奨する光学系", "Suggested optics")}</strong>
          <b>${t("口径 ", "Aperture ")}${fmt(D)} mm　F${fmt(f / D, 1)}</b>
          ${t("焦点距離 ", "Focal length ")}${fmt(f, 0)} mm · ${t("画素 ", "Pixel ")}${fmt(pix, 2)} µm
          <p>${t("画角","FoV")} ${fmt(r.x/60)}′ × ${fmt(r.y/60)}′ · FWHM ${fmt(r.psf,2)}″</p>
          <p class="${r.occupancy > 1 ? "warn" : ""}">${reason(r)} · ${exposure(r)}</p></div>
          <button data-tab="2">${t("この天体に合う機材を探す", "Find equipment for this PN")} →</button>
          <details><summary>${t("計算結果の詳細", "Calculation details")}</summary>${context}
          <div class="grid">${[
            card(t("撮像面", "Sensor"), c.sw + " × " + c.sh + " mm"),
            card(t("画素スケール", "Sampling"), fmt(r.s, 3) + "″/px"),
          ].join("")}</div>
    <p class="${r.occupancy > 1 ? "warn" : ""}">${t("必要画角", "Desired field")} ${fmt((a * c.region) / 60 / c.fill, 2)}′ × ${fmt((b * c.region) / 60 / c.fill, 2)}′ · ${fmt(r.occupancy * 100)}% · ${r.occupancy > 1 ? t("モザイクまたはセンサー拡大が必要", "Mosaic or larger sensor needed") : r.occupancy > c.fill * 1.001 ? t("目標余白不足", "Reduced margin") : t("画角内", "Fits")} · ${t("推奨出力倍率", "Output scale")} ${fmt(100 / r.bin)}%</p>
    </details>`;
        return;
      }
      items = setups
        .filter((e) => !!e.own === (tab === 1))
        .map((e) => evaluate(target, e, c));
    } else {
      const e = reverseRig,
        q = el("search").value.toLowerCase().replace(/\s/g, "");
      if(!e){
        out.textContent=blockedCombination(scopeById.get(c.reverseScope),cameraById.get(c.reverseCamera))?t("この組み合わせは取付条件に適合しません．","This pair does not meet the mounting requirements."):t("機材の寸法を確認してください．","Check equipment specifications.");
        return;
      }
      items = [];
      for (const p of objects) {
        if (
          q &&
          ![
            api.name(p),
            "PNG" + p.id,
            p.hashId,
            p.name,
            ...(p.aliases || []),
          ].some((x) => String(x).toLowerCase().replace(/\s/g, "").includes(q))
        )
          continue;
        const r = evaluate(p, e, c),
          m = metric(p, c);
        if (c.fits && (!dim(p)[0] || r.occupancy > 1)) continue;
        if (c.tonight && m.available <= 0) continue;
        if (c.within && (!r.hours || r.hours > Math.min(c.budget, m.available)))
          continue;
        r.m = m;
        r.score *= 0.65 + 0.35 * Math.min(1, m.weightedHours / c.budget);
        items.push(r);
      }
      context += `<p>${esc(e.name)} · Ø${fmt(e.D)} / ${fmt(e.f)} mm${imageCircleWarning(e,c)?" · "+imageCircleWarning(e,c):""}</p><p>${t("視直径・露光推定不明の対象は該当する条件で除外．","Unknown size or exposure is excluded by the corresponding filter.")}</p>`;
    }
    items.sort((a,b)=>tab===2?(Number(hardCircleMismatch(a.e,c))-Number(hardCircleMismatch(b.e,c))||b.score-a.score):b.score-a.score);
    const pairCount=items.length;
    if(tab===2&&c.camera==="*")items=uniqueGeometry(items);
    const per = full ? 20 : 12,
      last = Math.max(0, Math.ceil(items.length / per) - 1);
    page = Math.min(page, last);
    const rows = items
      .slice(page * per, (page + 1) * per)
      .map((r, j) => {
        const { p, e, s, x, y, bin, occupancy, hours, score, psf } = r;
        const [a, b] = dim(p);
        const caution=imageCircleWarning(e,c);
        const sourceLinks=[e.scopeMeta?.sourceURL,e.cameraMeta?.sourceURL].filter(u=>/^https:\/\//i.test(u||"")).map((u,i)=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t("仕様","Specs")} ${i+1} ↗</a>`).join(" · ");
        return `<tr><td>${
          tab === 3
            ? `<button data-pick="${page * per + j}">${name(p)}</button><br>${fmt(a)}″ × ${fmt(b)}″ · ${esc(p.hashStatus)}`
            : `<strong>${esc(e.name)}</strong><br><button data-rig="${esc(e.id)}">${t("この機材で天体を探す","Find targets with this rig")}</button><br>Ø${fmt(e.D)} · ${fmt(e.f)} mm · F${fmt(e.f / e.D, 2)}${r.similar?" · "+t("同等","Similar")+" "+(r.similar+1):""}${caution?`<br><span class="warn">${caution}</span>`:""}${sourceLinks?"<br>"+sourceLinks:""}${e.cameraMeta?.pitchSource&&/calculat|deriv|approx/i.test(e.cameraMeta.pitchSource)?"<br>"+t("画素寸法は近似","Approx. pixel pitch"):""}${e.scopeMeta?.verified===false?"<br>"+t("仕様値は未確認","Specifications unverified"):""}`
        }</td>
   <td data-label="${t("適合度","Fit")}">${a ? fmt(score) : "—"}</td>
   ${tab === 3 ? `<td data-label="${t("時間／高度","Time / peak")}">${fmt(r.m.available, 2)} h<br>${r.m.peak > -90 ? fmt(r.m.peak) + "°" : "—"}</td>` : ""}
   <td data-label="${t("占有率／画角","Fill / FoV")}" class="${occupancy > c.fill * 1.001 ? "warn" : ""}">${a ? fmt(100 * occupancy) + "%" : "—"}${occupancy > 1 ? " · " + t("はみ出し", "Crop") : ""}<br>${fmt(x / 60)}′ × ${fmt(y / 60)}′</td>
   <td data-label="${t("スケール／縮小率","Scale / resize")}">${fmt(s, 3)}″ → ${fmt(s * bin, 3)}″<br>${fmt(100 / bin)}% ${s > c.scale * 1.1 ? " · " + t("粗い", "Coarse") : ""}</td>
   <td data-label="FWHM">${fmt(psf, 2)}″</td><td data-label="${t("総露光","Exposure")}">${hours?time(hours):t("未推定","Unknown")}</td><td data-label="${t("相対時間","Relative time")}">${s <= c.scale * 1.001 && c.sky + c.rn + c.dark > 0 ? fmt(r.relative, 3) + "×" : "—"}</td></tr>`;
      })
      .join("");
    if(tab===3){
      const warning=imageCircleWarning(reverseRig,c);
      const r=items[0]||(objects.length?evaluate(objects[0],reverseRig,c):null);
      if(r)intro+=`<div class="result-metrics"><span>F${fmt(reverseRig.f/reverseRig.D,1)}</span><span>${t("画角","FoV")} ${fmt(r.x/60)}′ × ${fmt(r.y/60)}′</span><span>FWHM ${fmt(r.psf,2)}″</span></div>`;
      if(warning)intro+=`<p class="warn">${warning}</p>`;
    }
    const list=items.slice(page*per,(page+1)*per).map((r,j)=>{
      const reverse=tab===3,e=r.e,[major,minor]=dim(r.p),fill=major?(r.occupancy>1?t("画角不足","Crop"):fmt(100*r.occupancy)+"%"):"—";
      const peak=reverse?`${t("撮影可能","Available")} ${fmt(r.m.available,1)} h`:`F${fmt(e.f/e.D,1)} · ${t("画角","FoV")} ${fmt(r.x/60)}′ × ${fmt(r.y/60)}′`;
      const exposureLabel=`${t("総露光","Exposure")} ${r.hours?time(r.hours):t("未推定","Unknown")}`;
      const warning=!reverse?imageCircleWarning(e,c):"";
      const relative=r.s<=c.scale*1.001&&c.sky+c.rn+c.dark>0?fmt(r.relative,3)+"×":"—";
      const sources=[e.scopeMeta?.sourceURL,e.cameraMeta?.sourceURL].filter(u=>/^https:\/\//i.test(u||"")).map((u,i)=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t("仕様","Specs")} ${i+1} ↗</a>`).join(" · ");
      const details=!reverse&&rigDetail===e.id;
      return `<article class="result-card ${!page&&!j&&!reverse&&r.occupancy<=1&&!hardCircleMismatch(e,c)?"best":""}"><div class="result-head"><button ${reverse?'data-pick="'+(page*per+j)+'"':'data-rig-detail="'+esc(e.id)+'" aria-expanded="'+details+'"'}>${esc(reverse?api.name(r.p):e.name)}${!reverse&&r.similar?` <small>（${t("同等","similar")} ${r.similar+1}）</small>`:""}</button><span class="fit-score">${t("適合度","Fit")}<strong>${major?fmt(r.score,0):"—"}</strong></span></div>
      <div class="result-metrics"><span>${reverse?`${fmt(major||NaN)}″ × ${fmt(minor||NaN)}″`:peak}</span><span>${reverse?peak:`FWHM ${fmt(r.psf,2)}″`}</span></div>
      <div class="result-metrics"><span>${t("占有率","Fill")} ${fill}</span><span>${exposureLabel}</span>${!reverse?`<span>${t("相対時間","Relative")} ${relative}</span>`:""}</div>
      ${warning?`<p class="result-warning">${warning}</p>`:""}${!reverse&&e.scopeMeta?.verified===false?`<p class="result-warning">${t("仕様値は未確認","Specifications unverified")}</p>`:""}${details?`<div class="rig-extra">Ø${fmt(e.D)} mm · ${fmt(e.f)} mm · ${fmt(r.s,3)}″/px · ${fmt(e.pix,2)} µm ${sources?" · "+sources:""}${e.cameraMeta?.pitchSource&&/calculat|deriv|approx/i.test(e.cameraMeta.pitchSource)?" · "+t("画素寸法は近似","Approx. pixel pitch"):""}</div>`:""}${!reverse?`<button class="card-action" data-rig="${esc(e.id)}">${t("この機材で天体を探す","Find targets with this rig")} →</button>`:""}</article>`;
    }).join("");
    const pager = last
      ? `<div class="bar"><button aria-label="${t("前のページ","Previous page")}" data-page="-1" ${page ? "" : "disabled"}>←</button><label>${t("ページ","Page")} <input id="ia-page-number" aria-label="${t("ページ番号","Page number")}" type="number" inputmode="numeric" min="1" max="${last+1}" value="${page+1}"> / ${last+1}</label><button aria-label="${t("次のページ","Next page")}" data-page="1" ${page < last ? "" : "disabled"}>→</button></div>`
      : "";
    out.innerHTML =
      intro +
      `<div class="bar"><span>${t("結果","Results")}　${items.length}${t("件", " results")}${tab===2&&pairCount!==items.length?` / ${pairCount}${t("組"," pairs")}`:""}</span><button data-full>${full ? t("簡易表示", "Compact") : t("詳細比較", "Compare details")}</button></div>`;
    if (!items.length) {
      out.innerHTML+=tab===1?`<p>${t("登録機材の口径・寸法を確認してください．","Check aperture and dimensions of registered equipment.")}</p><button data-own-settings>${t("口径を設定","Set aperture")}</button>`:
        tab===2&&blockedCombination(scopeById.get(c.scope),cameraById.get(c.camera))?`<p class="warn">${t("この組み合わせは取付条件に適合しないため候補外です．","This pair is excluded because it does not meet the mounting requirements.")}</p>`:
        `<p>${t("該当なし．条件を変更してください．","No results. Adjust filters.")}</p>`;
      return;
    }
    if (!full) {
      out.innerHTML += `<div class="result-grid">${list}</div>` + pager;
      return;
    }
    out.innerHTML +=
      context +
      `
  <p>${t("露光は出力画素あたりの例．— は推定不可．相対時間は目標画素スケールでの微弱信号について，口径200 mm・縮小なしを1倍とした値です．粗い行は対象外です．", "Exposure per output pixel. — unavailable. Relative time for faint emission vs a 200 mm aperture at target sampling without resizing. Excludes coarse rows.")}</p>
  <div class="scroll"><table><thead><tr><th>${tab === 3 ? "PN" : t("機材", "Setup")}</th><th>${t("適合度", "Fit")}</th>${tab === 3 ? "<th>" + t("時間 / 高度", "Time / peak") + "</th>" : ""}<th>${t("占有率 / 画角", "Fill / FoV")}</th><th>″/px · ${t("出力倍率", "Resize")}</th><th>FWHM</th><th>${t("総露光", "Time")}</th><th>${t("相対時間", "Relative time")}</th></tr></thead><tbody>${rows}</tbody></table></div>${pager}`;
  }
  launch.onclick = () => open(api.current() ? 0 : 3);
  root.addEventListener("keydown", (e) => {
    if (exploring && e.key === "Escape") {
      e.preventDefault();
      leave();
    }
  });
  new MutationObserver(() => {
    if (exploring && root.open && api.current() !== target && api.current()) {
      target = api.current();
      if(tab!==3){page=0;tabPages[0]=tabPages[1]=tabPages[2]=0;rigDetail="";}
      render();
    }
  }).observe(document.getElementById("photoTitle"), { childList: true });
}
