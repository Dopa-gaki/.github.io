// Offline publication-staging delta checker. No network, no file writes.
// Usage: node pnmap-astrobin-audit/astrobin-stage-increment.mjs . [checkpoint-filename]
function decodeAstro(url){
 const raw=decodeURIComponent(url.split("p=")[1].split("&")[0]);const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let buf=[],acc=0,bits=0;for(const c of raw){if(c==="=")break;let x=alphabet.indexOf(c);if(x<0)throw Error("base64");acc=(acc<<6)|x;bits+=6;if(bits>=8){bits-=8;buf.push((acc>>bits)&255)}}
 if((buf[0]&15)!==8||((buf[0]<<8|buf[1])%31)!==0)throw Error("zlib");let pos=16,out=[];
 const read=(n)=>{let v=0;for(let j=0;j<n;j++){if((pos>>3)>=buf.length-4)throw Error("eof");v|=((buf[pos>>3]>>(pos&7))&1)<<j;pos++}return v};
 function tree(lens){let count=Array(16).fill(0),next=Array(16).fill(0),maps=Array.from({length:16},()=>new Map());for(let n of lens)if(n)count[n]++;let code=0;for(let n=1;n<=15;n++){code=(code+count[n-1])<<1;next[n]=code}for(let i=0;i<lens.length;i++){let n=lens[i];if(!n)continue;let c=next[n]++,rev=0;for(let k=0;k<n;k++)rev=(rev<<1)|((c>>k)&1);maps[n].set(rev,i)}return maps}
 function sym(t){let c=0;for(let n=1;n<=15;n++){c|=read(1)<<(n-1);if(t[n].has(c))return t[n].get(c)}throw Error("huff")}
 const lb=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],le=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],db=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],de=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
 let end=0;while(!end){end=read(1);let type=read(2);if(type===0){pos=(pos+7)&~7;let n=read(16),inv=read(16);if((n^inv)!==65535)throw Error("stored");for(let j=0;j<n;j++)out.push(read(8));continue}let lt,dt;if(type===1){lt=tree(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));dt=tree(Array(32).fill(5))}else if(type===2){let hlit=read(5)+257,hdist=read(5)+1,hclen=read(4)+4,order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],cl=Array(19).fill(0);for(let i=0;i<hclen;i++)cl[order[i]]=read(3);let ct=tree(cl),lens=[];while(lens.length<hlit+hdist){let a=sym(ct);if(a<=15)lens.push(a);else{let count=a===16?read(2)+3:a===17?read(3)+3:read(7)+11,val=a===16?lens[lens.length-1]:0;for(let j=0;j<count;j++)lens.push(val)}}lt=tree(lens.slice(0,hlit));dt=tree(lens.slice(hlit))}else throw Error("invalid block");
 while(true){let s=sym(lt);if(s<256)out.push(s);else if(s===256)break;else{let ix=s-257;if(ix>=lb.length)throw Error("len");let n=lb[ix]+read(le[ix]),j=sym(dt);if(j>=db.length)throw Error("dist");let dist=db[j]+read(de[j]);if(dist>out.length)throw Error("backref");for(let w=0;w<n;w++)out.push(out[out.length-dist])}if(out.length>1000000)throw Error("size")}}
 let a=1,b=0;for(let x of out){a=(a+x)%65521;b=(b+a)%65521}let chk=((buf.at(-4)<<24)|(buf.at(-3)<<16)|(buf.at(-2)<<8)|buf.at(-1))>>>0;if((((b<<16)|a)>>>0)!==chk)throw Error("adler");
 let p=0,n,head=out[p++];if((head&224)===160)n=head&31;else if(head===217)n=out[p++];else if(head===218)n=(out[p++]<<8)|out[p++];else if(head===219)n=(out[p++]<<24)|(out[p++]<<16)|(out[p++]<<8)|out[p++];else throw Error("msgpack");
 if(n!==out.length-p)throw Error("msgpack len");let t=String.fromCharCode(...out.slice(p));let m=t.match(/(?:^|&)text=([^&]+)/);if(!m)throw Error("payload");let f=JSON.parse(decodeURIComponent(m[1]));return {query:f.value,mode:f.matchType,td:f.onlySearchInTitlesAndDescriptions===true,all:f};
}
function extractIncrement(ledger, prior, canon, v1, v2, getSource, decodeAstro) {
 const map=(a,key)=>new Map(a.map(x=>[x[key],x])), ix=map(prior,"h"), cat=map(canon,"hashId"), seed=map(v1,"h"), variants=map(v2,"h");
 const latest=map(ledger,"h");if(latest.size!==ledger.length)throw Error("duplicate current ledger HASH"); 
 const stableKey=x=>JSON.stringify([x.state,x.source,x.N??null,x.p??null,x.n??null]);
 const delta=ledger.filter(r=>r.state==="confirmed"&&ix.get(r.h)?.ledgerKey!==stableKey(r));
 const result=[];
 const normTerms=x=>typeof x==="string"?[...x.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(m=>JSON.parse('"'+m[1]+'"')):null;
 const qstr=t=>t.map(s=>JSON.stringify(s)).join(" ");
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 for(const l of delta){
  const h=l.h, c=cat.get(h), old=ix.get(h), flags=[];
  let row={h,p:l.p,n:l.n,ledgerSource:l.source,ledgerKey:stableKey(l),oldQAFlags:old?.flags??[],flags};
  if(!c||c.id!==l.p||(l.n&&c.name!==l.n))flags.push("canonical_identity_mismatch");
  let src=getSource(l.source); row.sourceBlob=src?.sha??null;
  const arr=src?.data?.rows??src?.data?.results??(Array.isArray(src?.data)?src.data:null);
  const hit=arr?.filter(x=>(x.h??x.hashId)===h)??[];
  if(hit.length!==1){flags.push("unmatched_or_ambiguous_source_row");result.push(row);continue;}
  let r=hit[0]; if((r.p??r.png)!==c?.id||(r.n??r.name??r.primaryName)!==c?.name)flags.push("source_identity_mismatch");
  let selectedTerms=r.selectedTerms??r.recommendedTerms??r.acceptedTerms??r.selected?.terms??r.terms??null;
  let query=r.selectedQuery??r.recommendedQuery??r.acceptedQuery??r.selected?.query??(selectedTerms?qstr(selectedTerms):r.query??r.observedQuery??null);
  if(query&&(r.selectedQuery||r.recommendedQuery||r.acceptedQuery)&&!(r.selectedTerms||r.recommendedTerms||r.acceptedTerms||r.selected?.terms))selectedTerms=normTerms(query);
  if(!selectedTerms&&query)selectedTerms=normTerms(query);
  if(!query||!selectedTerms||!same(normTerms(query),selectedTerms))flags.push("selected_query_terms_mismatch");
  let comp=r.comparison;if(Array.isArray(comp))comp=comp.find(x=>x.query===query);if(!comp&&Array.isArray(r.comparisons))comp=r.comparisons.find(x=>x.query===query);
  let o=comp?.query===query?comp:r.selected?.query===query?r.selected:r;
  let mode=o.mode??o.matchType??o.observedMatchType??null,td=o.td??o.TD??o.titleDescriptionOnly??null;
  let urls=[o.actualURL,o.selectedURL,o.url,o.preparedURL,o.inputURL,r.selectedURL,r.actualURL].filter(Boolean);
  let decoded=null, url=null;for(let u of urls){try{let d=decodeAstro(u);if(d.query===query&&(!mode||mode===d.mode)&&(td===null||td===d.td)){decoded=d;url=u;break;}}catch(e){}}
  if(!decoded){flags.push("selected_URL_not_recovered");}else {mode=decoded.mode;td=decoded.td;}
  if(!["ANY","ALL"].includes(mode)||typeof td!=="boolean")flags.push("mode_TD_unknown");
  const N=o.N??o.count??null,ids=o.ids??null,explicitRecordedZero=N===0&&Array.isArray(ids)&&ids.length===0&&(/この検索に一致する結果はありません|^explicit zero\b/i.test(String(o.display??o.observedHeading??o.evidence??""))),T=o.T??(explicitRecordedZero?0:null),F=o.F??(explicitRecordedZero?0:null),A=o.A??(explicitRecordedZero?0:null),U=o.U??(explicitRecordedZero?0:null);
  if(!Number.isInteger(N)||!Array.isArray(ids)||ids.length!==N||new Set(ids.map(x=>typeof x==="string"?x:x.id??x.postId)).size!==N)flags.push("selected_full_ID_evidence_missing");
  if(![T,F,A,U].every(Number.isInteger)||T+F+A+U!==N)flags.push("selected_TFAU_count_basis");
  const observed=o.match===true||o.displayedQueryExact===true||o.queryExact===true||o.observedQuery===query||o.observed===true||((o.observedAt||typeof o.observedHeading==="string"&&/件の結果|結果ありません/.test(o.observedHeading))&&Boolean(url)&&Number.isInteger(N));
  if(!observed)flags.push("actual_browser_display_evidence_missing");
  if(N===0&&!(o.visible0===true||explicitRecordedZero&&observed||o===comp&&N===0&&Array.isArray(ids)&&ids.length===0&&[T,F,A,U].every(n=>n===0)&&Boolean(o.observedAt)&&Boolean(url)&&/^complete[- ](?:zero|contextual)/i.test(String(r.decision??""))))flags.push("explicit_zero_not_recovered");
  const reason=r.reason??r.decision??null;if(!reason)flags.push("decision_reason_missing");
  let required=[...new Set([...(seed.get(h)?.terms??[]),...(variants.get(h)?.add??[])])];
  if(!seed.has(h))flags.push("formal_seed_missing");
  let missing=required.filter(t=>!selectedTerms?.includes(t));if(missing.length)flags.push("current_v1v2_formal_term_missing");
  if(selectedTerms?.some(t=>/^PN G/i.test(t)&&!/^PN G\s*\d{1,3}\.\d\s*[+−-]\s*\d{1,2}\.\d(?:\s*[a-z])?$/i.test(t)))flags.push("malformed_PN_prefix");
  if(old?.flags?.length)flags.push("prior_QA_review_requires_explicit_resolution");
  if(o===r&&r.query&&query!==r.query&&!r.selectedURL)flags.push("selected_different_from_recorded_search");
  Object.assign(row,{query,terms:selectedTerms,url,mode,td,N,T,F,A,U,ids,reason,missingFormalTerms:missing,status:flags.length?"review_required":"extracted_for_staging",publicationReady:false,observedNewSearches:0});
  result.push(row);
 }
 const inactive=prior.filter(x=>!latest.has(x.h)||latest.get(x.h).state!=="confirmed").map(x=>x.h);
 const changed=new Set(delta.map(d=>d.h)), base=prior.filter(x=>!changed.has(x.h)), key=x=>JSON.stringify([x.query,x.mode,x.td]), queryKeys=new Map(base.filter(x=>x.queryKey&&latest.get(x.h)?.state==="confirmed").map(x=>[x.queryKey,x.h]));
 for(const r of result){if(r.query&&r.mode&&typeof r.td==="boolean"){let k=key(r);if(queryKeys.has(k)&&queryKeys.get(k)!==r.h){r.flags.push("duplicate_query_across_HASH");r.status="review_required";r.duplicateHASH=queryKeys.get(k);}else queryKeys.set(k,r.h);}}
 const nextIndex=[...base,...result.map(x=>({h:x.h,ledgerKey:x.ledgerKey,flags:[...new Set([...x.oldQAFlags,...x.flags])],stageSource:x.ledgerSource,queryKey:x.query?key(x):null}))];
 return {scope:"Incremental staging only; no publication or searches",counts:{ledger:ledger.length,confirmed:ledger.filter(x=>x.state==="confirmed").length,delta:result.length,candidates:result.filter(x=>!x.flags.length).length,review:result.filter(x=>x.flags.length).length,inactive:inactive.length},inactive,rows:result,index:nextIndex};
}

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const root=process.argv[2]??".";
const dir=path.join(root,"pnmap-astrobin-audit");
const read=(p)=>fs.readFileSync(path.join(dir,p),"utf8");
const jsonl=s=>s.trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
const blob=s=>crypto.createHash("sha1").update("blob "+Buffer.byteLength(s)+"\0").update(s).digest("hex");
const checkpoint=process.argv[3]??"astrobin-stage-increment-20261226-0441.json";
const prev=JSON.parse(read(checkpoint));
const prior=prev.index??prev;
const ledgerText=read("catalog-progress-ledger-20261225.jsonl"),ledger=jsonl(ledgerText);
const status=read("STATUS.md"),imageStatus=fs.readFileSync(path.join(root,"pnmap-pn-image-audit","STATUS.md"),"utf8");
const sourceFiles=fs.readdirSync(dir);
const seed=sourceFiles.filter(p=>/^fast-path-seeds-\d+\.jsonl$/.test(p)).sort().flatMap(p=>jsonl(read(p)));
const variants=sourceFiles.filter(p=>/^fast-path-seeds-v2-variants-\d+\.jsonl$/.test(p)).sort().flatMap(p=>jsonl(read(p)));
const hashText=["01","02"].map(n=>{
 const t=fs.readFileSync(path.join(root,"assets","pnmap-hashEmbedded-"+n+".js"),"utf8");
 const m=t.match(/e\.textContent\+=("(?:\\.|[^"\\])*")/);if(!m)throw Error("Cannot parse HASH source "+n);
 return JSON.parse(m[1]);}).join("");
const canon=JSON.parse(hashText);
if(canon.length!==4692||new Set(canon.map(x=>x.hashId)).size!==4692||seed.length!==4692)throw Error("HASH or seed mismatch; manual check required");
const cache=new Map();
const getSource=p=>{
 if(!p||path.basename(p)!==p)return null;
 if(!cache.has(p)){try{let t=read(p);cache.set(p,{sha:blob(t),data:p.endsWith(".jsonl")?jsonl(t):JSON.parse(t)});}catch(e){cache.set(p,null);}}
 return cache.get(p);
};
const result=extractIncrement(ledger,prior,canon,seed,variants,getSource,decodeAstro);
Object.assign(result,{checkpoint,ledgerBlob:blob(ledgerText),statusBlob:blob(status),imageStatusBlob:blob(imageStatus),generatedAt:new Date().toISOString(),publicChange:false});
// STDOUT only. Inspect and redirect to a new audit JSON. Never write application files.
// Unknown audit schema, prior QA flag, absent exact URL or count => review-required.
process.stdout.write(JSON.stringify(result,null,2)+"\n");
