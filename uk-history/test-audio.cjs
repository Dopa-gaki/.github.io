// Node.js 18+; no dependencies or network. Run: node uk-history/test-audio.cjs
const fs = require("node:fs");
const path = require("node:path");
function runRegression(html){
 const script=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].find(x=>x[1].includes("function playbackTime()"))?.[1];if(!script)throw Error("audio script missing");
 const entry='if(data&&valid(data))availableVoices.set("male3",{d:data,kind:sourceKind});';const start=script.indexOf(entry);if(start<0)throw Error("entry missing");
 // Exercise the actual inline player code; skip only automatic network polling.
 const source="return "+script.slice(0,start).trim()+'return {configure,playAt,seek,save,move,matchesNarration,positionInVoice,playbackTime,availableVoices};})()';
 const map=new Map(),store=new Map(),handlers={};
 function node(id,tag="DIV",txt=""){let listeners={};return {id,tagName:tag,textContent:txt,options:[],value:"1",paused:true,ended:false,currentTime:0,readyState:0,classList:{add(){},remove(){},contains(){return false}},addEventListener(k,f){(listeners[k]??=[]).push(f)},emit(k){for(const f of listeners[k]||[])f()},click(){this.emit("click")},play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},removeAttribute(){},cloneNode(){return this},querySelectorAll(){return []},matches(){return false},getBoundingClientRect(){return {top:100,bottom:120,height:20}}}}
 const intro=node("intro","H2","序 テスト"),chap=node("chapter","H2","第1章 テスト");map.set("intro",intro);map.set("chapter",chap);
 const doc={getElementById(id){if(!map.has(id))map.set(id,node(id));return map.get(id)},querySelectorAll(){return []},querySelector(){return {children:[intro,chap]}},baseURI:"https://example.test/",body:node("body"),hidden:false,addEventListener(){}};
 const win={innerHeight:800,matchMedia(){return {matches:true}},scrollBy(){},addEventListener(){}};
 const nav={mediaSession:{setActionHandler(k,f){handlers[k]=f}}};
 const api=new Function("document","window","navigator","localStorage",source)(doc,win,nav,{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)});
 const d={file:"audiobook-0123456789abcdef.m4a",duration:100,chapters:[{id:"intro",title:"序",time:0},{id:"chapter",title:"第1章",time:40}],paragraphs:[{id:"intro",text:intro.textContent,time:0},{id:"chapter",text:chap.textContent,time:40}],voice_key:"male3",version:"test"};
 const results=[];const check=(name,actual,expected)=>results.push({name,pass:actual===expected,actual,expected});
 check("configure",api.configure(d),true);
 check("matching narration",api.matchesNarration(d),true);
 check("reject changed narration",api.matchesNarration({...d,paragraphs:[d.paragraphs[0],{...d.paragraphs[1],text:"旧本文"}]}),false);
 for(const bad of [0,-1,100,NaN])check("reject timestamp "+String(bad),api.matchesNarration({...d,paragraphs:[d.paragraphs[0],{...d.paragraphs[1],time:bad}]}),false);
 api.playAt(40);check("pending chapter start",api.playbackTime(),40);
 handlers.seekforward({seekOffset:15});check("media seek forward while loading",api.playbackTime(),55);
 api.seek(55);handlers.seekbackward({seekOffset:15});check("media seek backward while loading",api.playbackTime(),40);
 api.seek(55);api.save();check("save pending position",JSON.parse(store.get("uk-history-audio-position-v1")).time,55);
 api.move(-1);check("previous chapter while loading",api.playbackTime(),0);
 api.move(1);check("next chapter while loading",api.playbackTime(),40);
 const audio=doc.getElementById("tts-audio");audio.readyState=1;audio.emit("loadedmetadata");check("apply pending seek",audio.currentTime,40);
 const female={...d,duration:200,chapters:[d.chapters[0],{...d.chapters[1],time:80}],paragraphs:[d.paragraphs[0],{...d.paragraphs[1],time:80}]};
 check("map position across voices",api.positionInVoice(d,female,70),140);
 const other={...female,file:"audiobook-fedcba9876543210.m4a",voice_key:"female1"};
 api.availableVoices.set("male3",{d,kind:"release"});
 api.availableVoices.set("female1",{d:other,kind:"release"});
 const voice=doc.getElementById("tts-voice"),resume=doc.getElementById("tts-audio-resume");
 const savedPosition=()=>JSON.parse(store.get("uk-history-audio-position-v1"));
 api.seek(70);doc.getElementById("tts-stop").click();
 check("stop saves position",savedPosition().time,70);
 voice.value="female1";voice.emit("change");
 check("stopped voice switch saves new file",savedPosition().file,other.file);
 check("stopped voice switch maps saved time",savedPosition().time,140);
 check("resume remains enabled after stopped voice switch",resume.disabled,false);
 check("stopped voice switch does not autoplay",audio.paused,true);
 resume.click();
 check("resume plays mapped position",api.playbackTime(),140);
 audio.readyState=0;voice.value="male3";voice.emit("change");
 check("active switch maps position back",api.playbackTime(),70);
 check("active switch persists new file immediately",savedPosition().file,d.file);
 check("active switch persists position immediately",savedPosition().time,70);
 return results;
}
const results = runRegression(fs.readFileSync(path.join(__dirname,"index.html"),"utf8"));
for (const r of results) console.log((r.pass?"PASS":"FAIL")+" "+r.name+" (actual "+r.actual+", expected "+r.expected+")");
if(results.some(r=>!r.pass)) process.exitCode=1;
