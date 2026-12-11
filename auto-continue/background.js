importScripts('timing.js','archive.js');
const get=async()=>({jobs:[],paused:false,...await chrome.storage.local.get(['jobs','paused','pauseKind','restrictionCheckAt'])});
const save=async(jobs,paused)=>chrome.storage.local.set(paused?{jobs,paused:true}:{jobs});
const chatURL=u=>{try{const p=new URL(u);return p.origin==='https://chatgpt.com'&&/^\/c\/[a-z0-9-]+\/?$/i.test(p.pathname)?p.origin+p.pathname.replace(/\/$/,''):null}catch{return null}};
// Classify URL metadata only. Query strings and fragments do not change a route.
function route(u){try{const x=new URL(u);if(x.origin!=='https://chatgpt.com')return {kind:'other'};if(x.pathname==='/')return {kind:'home'};if(/^\/c\/local-chatgpt(?::|%3a)[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/?$/i.test(x.pathname))return {kind:'local-chat'};const c=chatURL(u);return c?{kind:'chat',url:c}:{kind:'same-origin-other',path:x.pathname.slice(0,200)};}catch{return {kind:'unknown'};}}
// Only tabs created for this transition in the current browser session are trusted.
// The new URL is accepted only with a matching session lease and local submission receipt.
// No assistant messages or response contents are retrieved.
const LEASE_VERSION=13;
const HANDOFF_URL_WAIT_MS=30*60000;
const PROOF_WAIT_MS=8*60000;
const RECOVERY_COOLDOWN=30*60000;
// Retry only statuses produced before a send click, with a bounded backoff.
const PRE_SEND_WAIT = Object.freeze({
 'editor-input-unacknowledged':'入力操作の反映を確認できません', 'no-editor':'入力欄の準備待ち', 'insert-empty':'入力できなかったため待機',
 'insert-uncertain':'入力未確認：下書きは保持', 'draft':'下書き上書き準備待ち',
 'send-missing':'送信ボタン準備待ち：下書きは保持', 'send-disabled':'送信ボタン無効：下書きは保持'
});
function schedulePreSendWait(j,st,now){
 if(!Object.hasOwn(PRE_SEND_WAIT,st))return false;
 j.readyRetries=(j.readyRetries||0)+1;
 const delay=preSendRetryMs(j);
 j.enabled=true;j.waitTab=false;j.next=now+delay;
 // No click occurred. Extend only the pre-submission preparation window;
 // never extend a submitted transition or relax its identity checks.
 if(j.transition==='new'&&!j.handoffSubmitted)j.handoffDeadline=j.next+300000;
 j.status=PRE_SEND_WAIT[st]+'：'+(delay<60000?delay/1000+'秒':delay/60000+'分')+'後に再確認（未送信・'+j.readyRetries+'回目）';
 return true;
}
const invalidTabs=new Set();
const viewedTabs=new Set();
const leaseKey=id=>'handoffLease:'+id;
async function leaseFor(j){return (await chrome.storage.session.get(leaseKey(j.id)))[leaseKey(j.id)];}
function leaseMatchesJob(j,lease){
 return !!(lease&&lease.version===LEASE_VERSION&&lease.jobId===j.id&&lease.sourceURL===j.url&&lease.message===j.handoff&&typeof j.handoff==='string'&&j.handoff.trim()&&j.handoffNonce&&lease.nonce===j.handoffNonce&&lease.markerVersion===1&&lease.tabId===j.handoffTabId&&lease.tabId===j.tabId);
}
function owned(j,tab,lease){return !!(tab&&leaseMatchesJob(j,lease)&&lease.tabId===tab.id&&!invalidTabs.has(tab.id));}
function exclusiveHandoffTab(j,tab,jobs){return !!tab&&!jobs.some(x=>x.id!==j.id&&(x.tabId===tab.id||x.handoffTabId===tab.id||x.sourceTabId===tab.id));}
function sendInitiated(r){return !!r&&(r.enter===true||r.clicked===true||r.reset===true);}
function receiptMatchesJob(j,r){return !!(r&&r.jobId===j.id&&r.nonce===j.handoffNonce&&r.from==='home'&&sendInitiated(r));}
// A loading flag can persist after the composer has become usable. Only probe a stable, leased new home tab.
function loadingHome(j,tab,now){return !!(j.transition==='new'&&!j.handoffSubmitted&&tab?.status==='loading'&&now<(j.handoffDeadline||0)&&route(tab.url).kind==='home'&&(!tab.pendingUrl||route(tab.pendingUrl).kind==='home'));}
function transitionDecision(j,tab,jobs,now,lease){
 if(!tab)return {kind:'manual',reason:'引き継ぎ専用タブが見つかりません'};
 if(!lease)return {kind:'manual',reason:'引き継ぎセッション記録がありません'};
 if(lease.version!==LEASE_VERSION)return {kind:'manual',reason:'引き継ぎセッションの版が一致しません'};
 if(!leaseMatchesJob(j,lease))return {kind:'manual',reason:'引き継ぎ指示・ジョブ・元URLの照合不一致'};
 if(!exclusiveHandoffTab(j,tab,jobs))return {kind:'manual',reason:'別ジョブと引き継ぎタブが重複'};
 if(lease.tabId!==tab.id||j.handoffTabId!==tab.id||j.tabId!==tab.id)return {kind:'manual',reason:'引き継ぎ専用タブIDが一致しません'};
 if(invalidTabs.has(tab.id))return {kind:'manual',reason:'引き継ぎタブの置換・終了を検出：手動確認が必要'};
 const current=route(tab.url), pending=tab.pendingUrl?route(tab.pendingUrl):null;
 const deadline=j.handoffDeadline||now;
 const known=u=>!u||jobs.some(y=>y.url===u)||(j.handoffKnownUrls||[]).includes(u);
 const receipt=lease.receipt;
 const validReceipt=j.transition==='await-url'&&j.handoffSubmitted===true&&receiptMatchesJob(j,receipt)&&Number.isFinite(receipt.at)&&receipt.at===j.handoffSentAt;
 const awaitingClick=validReceipt&&now<deadline&&sendInitiated(receipt);
 // Viewing is harmless after the click. Once a candidate is observed, do not follow a different chat.
 const pinned=receipt?.observedURL||receipt?.url;
 if(validReceipt&&pinned&&((current.kind==='chat'&&current.url!==pinned)||(pending?.kind==='chat'&&pending.url!==pinned)))return {kind:'manual',reason:'確認中の新規URLから別チャットへの移動を検出'};
 if(pending?.kind==='other'||current.kind==='other')return {kind:'manual',reason:'ChatGPT以外のページへの移動を検出'};
 if(pending?.kind==='chat'&&known(pending.url))return {kind:'manual',reason:'既知チャットへの移動を検出（移動先）'};
 if(current.kind==='chat'&&known(current.url))return {kind:'manual',reason:'既知チャットへの移動を検出（現在のURL）'};
 const intermediate=[current,pending].find(x=>x?.kind==='same-origin-other');
 if(intermediate)return {kind:'manual',reason:'対象外のChatGPTページ：'+intermediate.path};
 if([current,pending].some(x=>x?.kind==='local-chat'))return awaitingClick?{kind:'wait',reason:'送信操作済み：仮URL・正式URL確定待ち（再送信なし）'}:{kind:'manual',reason:now>=deadline?'仮URLの確定期限を超過（再送信禁止）':'仮URLと送信記録を照合できません'};
 if((tab.status!=='complete'&&!loadingHome(j,tab,now))||(pending&&pending.kind!=='unknown'&&(current.kind!==pending.kind||current.url!==pending.url)))return now<deadline?{kind:'wait',reason:'引き継ぎタブの読み込み中'}:{kind:'manual',reason:'引き継ぎタブの読み込み未完了'};
 if(current.kind==='unknown')return now<deadline?{kind:'wait',reason:'引き継ぎ先URLの準備待ち'}:{kind:'manual',reason:'引き継ぎ先URL未確定'};

 if(current.kind==='home'){
  if(j.transition==='new'&&handoffMayHaveSent(j,lease,tab))return {kind:'manual',reason:'送信結果未確認：再送信せずURLを確認してください'};
  if(validReceipt&&now<deadline&&(receipt.enter===true||receipt.clicked===true)&&receipt.reset!==true)return {kind:'verify',url:'https://chatgpt.com/'};
  return j.transition==='new'&&now<deadline?{kind:'prepare'}:now<deadline?{kind:'wait',reason:'新規URL確定待ち（再送信なし）'}:{kind:'manual',reason:'新規チャットURL未確認'};
 }
 if(current.kind!=='chat')return {kind:'manual',reason:'対象外URL：登録不可'};
 // Require the receipt from this exact new-tab operation, not old-version state.
 if(validReceipt&&(!receipt.url||receipt.url===current.url)){
  if(sendInitiated(receipt))return {kind:'adopt',url:current.url};
 }
 if(j.transition==='await-url'&&j.handoffSubmitted===true)return {kind:'manual',reason:'送信記録とURLの厳密な照合ができません',candidate:current.url};
 return {kind:'manual',reason:'送信記録と新規URLを関連付けられないため停止'};
}
// Manual recovery uses tab metadata and one explicit user review, not a lost lease.
function recoveryURL(j,tab,jobs){
 if(!['new','await-url'].includes(j.transition)||!Number.isInteger(j.handoffTabId)||j.handoffTabId!==j.tabId||tab?.id!==j.tabId||tab.status!=='complete')return null;
 const u=chatURL(tab.url);
 if(!u||u===j.url||(tab.pendingUrl&&chatURL(tab.pendingUrl)!==u)||jobs.some(y=>y.url===u)||(j.handoffKnownUrls||[]).includes(u))return null;
 return u;
}
// Track only URLs retired by a successful handoff, newest first.
function rememberRetired(j,nextURL,now=Date.now()){
 const old=chatURL(j.url);if(!old||old===nextURL)return;
 j.chatHistory=[{url:old,retiredAt:now},...(Array.isArray(j.chatHistory)?j.chatHistory:[]).filter(x=>x.url!==old&&x.url!==nextURL)];
}
function archiveEligible(j,u,jobs){
 return !!(!(j.contaminatedUrls||[]).includes(u)&&chatURL(u)===u&&u!==j.url&&Array.isArray(j.chatHistory)&&j.chatHistory.slice(1).some(x=>x.url===u&&!x.archivedAt)&&!jobs.some(x=>x.id!==j.id&&(x.url===u||x.handoffCandidate===u||(x.chatHistory||[]).some(h=>h.url===u))));
}
// A handoff may not be restarted once a send could have occurred.
function handoffMayHaveSent(j,lease,tab){
 if(j.transition==='await-url'||j.handoffSubmitted===true||j.handoffAttemptPending===true||Number.isFinite(j.handoffSentAt)||lease?.receipt)return true;
 if(!j.transition)return false;
 if(tab&&[route(tab.url),route(tab.pendingUrl)].some(r=>r.kind==='chat'||r.kind==='local-chat'))return true;
 if(j.handoffAttemptPending===false)return false;
 // Migrate unresolved attempts from older versions without inventing a receipt.
 const events=(j.timing?.log||[]).filter(e=>e.phase==='handoff'&&e.at>=(j.handoffStartedAt||Infinity));
 if(events.some(e=>e.event==='handoff-clicked'||e.event==='handoff-enter'||e.event==='submitted'))return true;
 const latest=events.filter(e=>['attempt','script-error','unknown','send-uncertain','busy','no-editor','insert-empty','insert-uncertain','draft','send-missing','send-disabled','ambiguous-editor','send-ambiguous','wrong-page','unknown-alert','context','limit','temporary-restriction'].includes(e.event)).at(-1);
 return ['attempt','script-error','unknown','send-uncertain'].includes(latest?.event)||/^(?:送信処理中|操作失敗|引き継ぎ送信操作の証跡不足|引き継ぎ送信の証跡不足)/.test(j.status||'');
}
// Resume an existing handoff at its recorded stage, never restart a possible send.
function planHandoffResume(j,tab,jobs,lease,now){
 if(!owned(j,tab,lease))throw Error('引き継ぎ記録または専用タブが確認できません。URL登録・再開を使用してください');
 if(!exclusiveHandoffTab(j,tab,jobs))throw Error('別ジョブとの専用タブ重複');
 if(j.transition==='await-url'){
  const r=lease.receipt;
  if(j.handoffSubmitted!==true||!receiptMatchesJob(j,r)||!Number.isFinite(r.at)||r.at!==j.handoffSentAt||!sendInitiated(r))throw Error('送信記録が確認できません。URL登録・再開を使用してください');
 }else if(j.transition!=='new'||handoffMayHaveSent(j,lease,tab))throw Error('送信結果が不明です。再送信せずURL登録・再開を使用してください');
 const proposed={...j,handoffDeadline:now+(j.transition==='await-url'?HANDOFF_URL_WAIT_MS:300000)};
 const d=transitionDecision(proposed,tab,jobs,now,lease);
 if(d.kind==='manual')throw Error(d.reason+'：URL登録・再開を使用してください');
 return {enabled:true,next:now,waitTab:true,readyRetries:0,handoffDeadline:proposed.handoffDeadline,...(j.transition==='new'?{handoffStartedAt:now,handoffAttemptPending:false}:{}),status:j.transition==='await-url'?'手動再開：新規URL確認のみ（再送信なし）':'手動再開：引き継ぎ準備'};
}
function clearTransition(j){for(const k of ['handoffQueuedAt','handoffStartedAt','transition','handoffDeadline','handoffSubmitted','handoffTabId','handoffKnownUrls','handoffCandidate','handoffInteracted','handoffNonce','handoffSentAt','handoffAttemptPending','handoffPriorTabs','proofFirstAt','proofReloaded','proofCandidate','observedHandoffURL','handoffIsolatedRecovery','handoffURLAcquired','handoffSameTabSends','handoffRetryAfter'])delete j[k];}
// Cancellation stops the job; an explicit restart queues a fresh handoff, never the old URL.
function endHandoff(j,uncertain,candidate){
 if(uncertain)j.cancelledHandoff={sourceURL:j.url,candidate:candidate||null};
 clearTransition(j);delete j.handoffLockAt;j.enabled=false;j.tabId=null;j.waitTab=false;
 j.status=uncertain?'引き継ぎ取消・停止中：再開すると別タブで引き継ぎをやり直します':'引き継ぎを取り消しました：停止中';
}
async function dropLease(j){await chrome.storage.session.remove(leaseKey(j.id));}
async function ensureAlarm(){const a=await chrome.alarms.get('tick');if(!a||a.periodInMinutes!==0.5)await chrome.alarms.create('tick',{periodInMinutes:0.5});}
chrome.runtime.onInstalled.addListener(()=>ensureAlarm().then(requestTick).catch(console.error));chrome.runtime.onStartup.addListener(()=>ensureAlarm().then(requestTick).catch(console.error));
ensureAlarm().catch(console.error);
// Open a normal, persistent tab; retain the originating chat as a suggestion.
chrome.action.onClicked.addListener(async tab=>{
 const source=chatURL(tab.url);
 if(source)await chrome.storage.local.set({sourceChat:{url:source,title:tab.title||'',tabId:tab.id,windowId:tab.windowId}});
 const base=chrome.runtime.getURL('popup.html');
 const tabs=await chrome.tabs.query({});
 const existing=tabs.find(t=>t.url===base);
 if(existing){await chrome.windows.update(existing.windowId,{focused:true});await chrome.tabs.update(existing.id,{active:true});}
 else await chrome.tabs.create({url:base});
});
let running=false;
let pendingTick=false;
let pendingCommands=0;
 const responseWakeHints=new Set();
 let dueTimer=null;
 async function armDueTimer(){
  if(dueTimer!==null){clearTimeout(dueTimer);dueTimer=null;}
  const s=await get();if(s.paused||pendingCommands>0)return;
  const owner=handoffOwner(s.jobs),now=Date.now();
  const active=s.jobs.filter(j=>j.enabled&&!j.cancelledHandoff&&!j.sendUncertainHold);
  if(!active.length)return;
  const due=Math.min(...active.map(j=>j.handoffHoldOwner&&(!owner||owner.id===j.id)?now:Number.isFinite(j.next)?j.next:now));
  dueTimer=setTimeout(()=>{dueTimer=null;requestTick();},Math.max(100,Math.min(RESPONSE_POLL_MS,due-now)));
 }
let queue=Promise.resolve();
const serialized=fn=>{const task=queue.then(fn);queue=task.catch(console.error);return task;};
async function boundedScript(spec,ms=READ_TIMEOUT_MS){
 let timer;try{return await Promise.race([chrome.scripting.executeScript(spec),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('script-timeout')),ms);})]);}finally{clearTimeout(timer);}
}
async function schedulerStage(j,stage){await chrome.storage.local.set({schedulerStage:{jobId:j?.id||null,name:j?.name||'',stage,at:Date.now()}});}
async function writeScript(spec,ms=25000){
 const deadline=Date.now()+ms;
 return boundedScript({...spec,args:[...spec.args,deadline]},ms+1000);
}
// Inspect only the composer and explicit status/alert UI, never assistant messages.
async function pageAction(message,expected,handoffNonce,allowPreparedDraft=false,verifyOnly=false,markerVersion=0,allowOverwrite=false,loadingProbe=false,handoffJobId=null,handoffMethod='enter',responseCheck=false,watchResponse=false,deadline=null,restoreBefore=null,restoreSentAt=null){
 if(location.origin!=='https://chatgpt.com'||location.pathname.replace(/\/$/,'')!==(new URL(expected)).pathname.replace(/\/$/,''))return {status:'wrong-page',beforeSend:true};
 const visible=e=>!!e&&e.getClientRects().length>0;
 let watching=false;
 const expired=()=>Number.isFinite(deadline)&&Date.now()>=deadline;
 const pageStatus=()=>{
 if(expired()&&!watching)return {status:'operation-expired'};
 const explicit=[...document.querySelectorAll('[role="alert"], [role="alertdialog"], [role="dialog"], [data-sonner-toast]')].filter(e=>visible(e)&&!e.closest('[data-message-author-role]')&&!e.querySelector('[data-message-author-role]'));
 const alerts=explicit.map(e=>e.innerText||'').join('\n');
 const contextNotice=/^(?:この(?:チャット|会話|スレッド)は長さの上限に(?:到達|達)してい(?:ます|る)|(?:This )?conversation (?:has reached (?:its|the) maximum length|is too long)|You've reached the maximum length for this conversation)/i;
 const deliveryNotice=/^(?:メッセージの配信がタイムアウトしました[。．]\s*もう一度お試しください[。．]?|(?:Message delivery timed out|The message delivery timed out)[.!]?\s*(?:Please try again[.!]?)?)(?:\s*(?:再試行|もう一度試す|Retry|Try again))?\s*$/i;
 const networkNotice=/^(?:Failed to fetch|Network error|A network error occurred|通信エラー|ネットワークエラー|取得に失敗しました)[.!。]?\s*$/i;
 // Only identified status/error UI and exact known notices; never read message bodies.
 const statusText=[...document.querySelectorAll('[role="status"], [data-testid*="error"], [data-testid*="alert"]')].filter(e=>visible(e)&&!e.closest('[data-message-author-role]')&&!e.querySelector('[data-message-author-role]')).map(e=>(e.innerText||'').trim()).filter(t=>t.length<=300&&(contextNotice.test(t)||networkNotice.test(t)));
 const contextButton=[...document.querySelectorAll('button, [role="button"]')].filter(e=>visible(e)&&!e.closest('[data-message-author-role]')&&/^(?:新しいチャットを開始|Start a new chat)$/i.test((e.innerText||e.getAttribute('aria-label')||'').trim())).some(e=>{for(let p=e.parentElement,n=0;p&&n<3;p=p.parentElement,n++){if(p.matches('main, body, html')||p.querySelector('[data-message-author-role]'))break;const t=(p.innerText||'').trim();if(t.length<=500&&contextNotice.test(t))return true;}return false;});
 const diagnostic=(kind,value)=>({status:kind,alertDiagnostic:{kind,text:String(value||'').replace(/https?:\/\/\S+/gi,'[URL]').replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi,'[email]').replace(/[\r\n\t]+/g,' ').trim().slice(0,240)}});
 const restriction=/一時的な制限により[、，,\s]*このチャットを読み込めません|(?:temporar(?:y|ily) (?:restriction|limit)|temporarily restricted).{0,100}(?:load|conversation|chat)|(?:cannot|can’t|can't|unable to) load (?:this |the )?(?:chat|conversation).{0,100}(?:temporar|restrict)/i;
 // Check explicit alert UI and the bounded container of a visible retry control.
 const retryNotice=[...document.querySelectorAll('button, [role="button"]')].filter(e=>visible(e)&&!e.closest('[data-message-author-role]')&&/^(?:もう一度試す|再試行|Try again|Retry)$/i.test((e.getAttribute('aria-label')||e.innerText||'').trim())).some(e=>{
  for(let p=e.parentElement,n=0;p&&n<3;p=p.parentElement,n++){if(p.matches('main, body, html')||p.querySelector('[data-message-author-role]'))break;if(restriction.test((p.innerText||'').slice(0,1200)))return true;}return false;
 });
 if(restriction.test(alerts)||retryNotice)return diagnostic('temporary-restriction',alerts||'一時的な読み込み制限');
 if(/(?:usage|rate|message|thinking|model)\s*(?:usage\s*)?limit|too many requests|利用(?:回数|量|枠|上限|制限)|使用(?:回数|量|枠|上限|制限)|上限に達しました.*(?:モデル|利用)|reset(?:s)? at/i.test(alerts))return diagnostic('limit',alerts);
 if(/maximum (?:length|context length) (?:of|for) (?:this |the )?conversation|conversation (?:is too long|has reached (?:its|the) maximum length)|(?:チャット|会話|スレッド).{0,25}(?:長さ|最大長|文字数).{0,20}(?:上限|制限|達し)/i.test(alerts))return diagnostic('context',alerts);
 // A mixed or unknown alert is never ignored to permit sending.
 if(alerts.trim()){
  const rows=alerts.split(/\n/).map(t=>t.trim()).filter(Boolean);
  if(deliveryNotice.test(alerts.trim()))return diagnostic('delivery-timeout',alerts);
  if(rows.length&&rows.every(t=>networkNotice.test(t)))return diagnostic('network-error',rows[0]);
  return diagnostic('unknown-alert',alerts);
 }
 if(contextButton||statusText.some(t=>contextNotice.test(t)))return diagnostic('context','会話の長さ上限');
 if(statusText.some(t=>networkNotice.test(t)))return diagnostic('network-error',statusText.find(t=>networkNotice.test(t)));
 if([...document.querySelectorAll('button[data-testid="stop-button"],button[data-testid="composer-stop-button"],button[aria-label="Stop generating"],button[aria-label="Stop response"],button[aria-label="Stop streaming"],button[aria-label="生成を停止"],button[aria-label="回答の生成を停止"],button[aria-label="応答を停止"],button[aria-label="停止"],[data-message-author-role="assistant"][data-is-streaming="true"],[data-message-author-role="assistant"] .result-streaming,[data-turn="assistant"] .result-streaming,[data-turn="assistant"][aria-busy="true"]')].some(visible))return {status:'busy'};
 return null;
 };
 // Inspect turn identifiers and explicit UI controls, never response text.
 const responseSnapshot=()=>{
  const assistants=[...document.querySelectorAll('[data-message-author-role="assistant"]')];
  const a=assistants.at(-1);
  const key=e=>e?.getAttribute('data-message-id')||e?.closest('[data-message-id]')?.getAttribute('data-message-id')||e?.closest('[data-testid^="conversation-turn-"]')?.getAttribute('data-testid')||null;
  const turn=a?.closest('[data-testid^="conversation-turn-"],[data-turn="assistant"],article')||a;
  const finalAction=!!turn&&[...turn.querySelectorAll('button[data-testid="copy-turn-action-button"],button[data-testid="good-response-turn-action-button"],button[data-testid="bad-response-turn-action-button"],button[data-testid="regenerate-turn-action-button"],button[aria-label="Copy response"],button[aria-label="回答をコピー"],button[aria-label="Good response"],button[aria-label="Bad response"],button[aria-label="Regenerate response"],button[aria-label="Read aloud"]')].some(visible);
  const allEditors=[...document.querySelectorAll('#prompt-textarea,#prompt-textarea [contenteditable="true"],#prompt-textarea textarea,[data-testid="prompt-textarea"],[data-testid="prompt-textarea"] [contenteditable="true"],[data-testid="prompt-textarea"] textarea')].filter(e=>visible(e)&&(e.isContentEditable||e.tagName==='TEXTAREA')&&!e.disabled&&!e.readOnly&&e.getAttribute('aria-disabled')!=='true'&&!e.closest('[inert],[aria-hidden="true"],[role="dialog"],[data-message-author-role]'));
  const editors=allEditors.filter(e=>!allEditors.some(x=>x!==e&&x.contains(e)));
  const ed=editors.length===1?editors[0]:null;
  const emptyComposer=!!ed&&!String(ed.tagName==='TEXTAREA'?ed.value:ed.textContent||'').replace(/[\s\u200b\ufeff]/gu,'');
  const idleControls=[...document.querySelectorAll('button#composer-submit-button,button[data-testid="send-button"],button[data-testid="composer-submit-button"],button[data-testid="voice-mode-button"],button[aria-label="Send message"],button[aria-label="メッセージを送信"],button[aria-label="Start voice mode"],button[aria-label="Use voice mode"],button[aria-label="音声モードを開始"],button[aria-label="音声モード"],button[aria-label="音声会話を開始"],button[aria-label="音声チャットを開始"]')].filter(e=>{
   if(!visible(e)||e.closest('[data-message-author-role],[role="dialog"],[inert],[aria-hidden="true"]'))return false;
   const label=[e.getAttribute('aria-label'),e.getAttribute('title'),e.getAttribute('data-testid')].filter(Boolean).join(' ');
   if(/stop|停止|cancel|キャンセル|interrupt/i.test(label))return false;
   const explicitSend=e.getAttribute('data-testid')==='send-button'||/^(?:Send(?: message)?|メッセージ(?:を)?送信|送信)$/i.test(e.getAttribute('aria-label')||'');
   return (!e.disabled&&e.getAttribute('aria-disabled')!=='true')||emptyComposer&&explicitSend;
  });
  const idleComposer=!!ed&&idleControls.length>0;
  const streaming=[...document.querySelectorAll('[data-message-author-role="assistant"][data-is-streaming="true"],[data-message-author-role="assistant"] .result-streaming,[data-turn="assistant"] .result-streaming,[data-turn="assistant"][aria-busy="true"]')].some(visible);
  return {assistants:assistants.length,assistantKey:key(a),finalAction,idleComposer,emptyComposer,streaming,busy:pageStatus()?.status==='busy'};
 };
 // An observer wakes the scheduler; it cannot send. Every wake still requires an independent
 // stable completion probe and all existing pre-send checks.
 const watchCompletion=(before,sentAt)=>{
  if(!watchResponse||!before||!Number.isFinite(sentAt))return;
  const watchKey=expected+'|'+sentAt;
  if(globalThis.__acWatchKey===watchKey||globalThis.__acWatchSentAt>sentAt)return;
  globalThis.__acWatchStop?.();globalThis.__acWatchKey=watchKey;globalThis.__acWatchSentAt=sentAt;
  let stopped=false,timer=null,candidate=null,observer=null,lastBusyAt=Number.isFinite(before.observedBusyAt)?before.observedBusyAt:null;
  const valid=()=>location.origin==='https://chatgpt.com'&&location.pathname.replace(/\/$/,'')===(new URL(expected)).pathname.replace(/\/$/,'');
  const stop=()=>{stopped=true;observer?.disconnect();if(timer!==null)clearTimeout(timer);if(globalThis.__acWatchKey===watchKey){delete globalThis.__acWatchKey;delete globalThis.__acWatchStop;}};
  globalThis.__acWatchStop=stop;
  const stableMs=400;
  const schedule=(ms=0)=>{if(!stopped&&timer===null)timer=setTimeout(check,ms);};
  function check(){
   timer=null;if(stopped)return;
   if(!valid()||Date.now()-sentAt>6*3600000){stop();return;}
   watching=true;let status,s;try{status=pageStatus();s=responseSnapshot();}finally{watching=false;}
   const newAssistant=(before.assistantKey&&s.assistantKey&&before.assistantKey!==s.assistantKey)||s.assistants>before.assistants;
   if(s.busy||s.streaming||status?.status==='busy')lastBusyAt=Date.now();
   const evidence=newAssistant&&s.finalAction?'reply':Number.isFinite(lastBusyAt)&&s.idleComposer?'busy-idle':before.submitted===true&&Date.now()-sentAt>=5000&&s.idleComposer&&s.emptyComposer?'recovered-idle':null;
   if(status||s.busy||s.streaming||!evidence){candidate=null;return;}
   const key=JSON.stringify([s.assistantKey,s.assistants,evidence]);
   const hold=evidence==='recovered-idle'?1200:stableMs;
   if(!candidate||candidate.key!==key){candidate={key,at:Date.now()};schedule(hold);return;}
   if(Date.now()-candidate.at<hold){schedule(hold-(Date.now()-candidate.at));return;}
   stop();try{chrome.runtime.sendMessage({type:'response-ready',url:expected,sentAt,readyAt:Date.now(),assistantKey:s.assistantKey,lastBusyAt}).catch(()=>{});}catch{}
  }
  try{observer=new MutationObserver(()=>schedule());observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-testid','aria-label','aria-hidden','disabled','data-message-id','data-message-author-role','aria-busy','data-state']});schedule(0);}catch{stop();}
 };
 if(responseCheck){
  const status=pageStatus();if(status&&status.status!=='busy')return status;
  if(restoreBefore&&Number.isFinite(restoreSentAt))watchCompletion(restoreBefore,restoreSentAt);
  const snapshot=responseSnapshot();
  return {status:status?.status==='busy'||snapshot.busy?'busy':'response-wait',response:snapshot};
 }
 const initial=pageStatus();
 // Do not replay an unknown prior message via a generic delivery retry button.
 if(initial)return {...initial,beforeSend:!verifyOnly};
 // For URL registration, check warnings only; never inspect the composer.
 if(verifyOnly)return {status:'verify-ready'};
 // A dedicated fresh handoff must not already contain a sent user turn.
 if(handoffNonce&&(!handoffJobId||markerVersion!==1||document.querySelector('[data-message-author-role="user"],[data-turn="user"],[data-testid="user-message"],[data-testid="user-message-bubble"],.user-message-bubble')))return {status:'handoff-target-mismatch',beforeSend:true};
 if(loadingProbe&&document.readyState==='loading')return {status:'handoff-loading',beforeSend:true};
 // Composer selection: prefer explicit identifiers, then a unique editable
 // control with composer-specific semantics. Never select arbitrary editors.
 const editable=e=>visible(e)&&!e.closest('[inert], [aria-hidden="true"], [role="dialog"], [data-message-author-role]')&&!e.disabled&&!e.readOnly&&(e.tagName==='TEXTAREA'||e.isContentEditable)&&e.getAttribute('aria-disabled')!=='true';
 const unique=els=>[...new Set(els)].filter(editable).filter((e,i,a)=>!a.some(other=>other!==e&&other.contains(e)));
 const knownEditors=()=>unique(document.querySelectorAll('#prompt-textarea, #prompt-textarea [contenteditable="true"], #prompt-textarea textarea, [data-testid="prompt-textarea"], [data-testid="prompt-textarea"] [contenteditable="true"], [data-testid="prompt-textarea"] textarea'));
 // Share the existing bounded composer discovery between initial selection and rebind.
 const composerCandidates=()=>{
  const explicit=knownEditors();if(explicit.length)return explicit;
  return unique(document.querySelectorAll('textarea, [contenteditable="true"], [contenteditable="plaintext-only"]')).filter(e=>{
   const hint=[e.getAttribute('placeholder'),e.getAttribute('data-placeholder'),e.getAttribute('aria-label'),e.getAttribute('aria-placeholder')].filter(Boolean).join(' ');
   const form=e.closest('form, [data-testid="composer"], [data-testid="composer-container"], [data-testid="composer-root"]');
   return /ChatGPT\s*に聞く|ChatGPT\s*に質問|Ask ChatGPT|Message ChatGPT|Ask anything|何でも聞いて/i.test(hint)||!!form?.querySelector('button[data-testid="send-button"], button#composer-submit-button, button[data-testid="voice-mode-button"]');
  });
 };
 const candidates=composerCandidates();
 if(candidates.length>1)return {status:'ambiguous-editor',beforeSend:true};
 let editor=candidates[0];
 if(!editor)return {status:loadingProbe?'handoff-loading':'no-editor',beforeSend:true,detail:'対応する編集可能な入力欄が見つかりません'};
 const value=()=>editor.tagName==='TEXTAREA'?editor.value:(editor.innerText??editor.textContent??'');
 const normalized=t=>String(t??'').replace(/\r\n?/g,'\n').replace(/\s+/gu,' ').trim();
 // Compare plain paragraph structure too, when the editor contains only simple
 // text blocks. Background tabs can expose different innerText line breaks.
 function structuralText(root){
  function walk(node){
   if(node.nodeType===3)return node.nodeValue||'';
   if(node.nodeType!==1)return null;
   if(node!==root&&(node.hidden||node.getAttribute('aria-hidden')==='true'||node.getAttribute('contenteditable')==='false'))return null;
   if(node!==root&& !['P','DIV','BR','SPAN'].includes(node.tagName))return null;
   if(node!==root){const style=getComputedStyle(node);if(style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse')return null;}
   if(node.tagName==='BR')return '\n';
   let out='';for(const child of node.childNodes){const part=walk(child);if(part===null)return null;const block=['P','DIV'].includes(child.tagName);out+=(block?'\n':'')+part+(block?'\n':'');}return out;
  }return walk(root);
 }
 // Use the per-transition nonce as an envelope, never a global or job-name ID.
 // Identify a handoff by its unique start and end markers.
 const marked=markerVersion===1&&!!handoffNonce;
 if(marked&&!/^[a-f0-9-]{36}$/i.test(handoffNonce))return {status:'wrong-page',beforeSend:true};
 const head='[[AC-HANDOFF-START:'+handoffNonce+']]';
 const tail='[[AC-HANDOFF-END:'+handoffNonce+']]';
 const compact=t=>String(t??'').replace(/\s+/gu,'');
 const payload=marked?head+'\n\n'+message+'\n\n'+tail:message;
 const target=normalized(payload);
 function checkMarker(text){
  const v=compact(text);
  const b=v.slice(head.length,v.length-tail.length);
  const reason=!v.startsWith(head)?'marker-start-mismatch':!v.endsWith(tail)?'marker-end-mismatch':!b.length?'marker-body-empty':/\[\[AC-HANDOFF-(?:START|END):/i.test(b)?'marker-duplicate':v!==compact(payload)?'text-mismatch':'marker-match';
  return {matched:reason==='marker-match',reason,observed:v.length};
 }
 const empty=()=>!normalized(value())&&(editor.tagName==='TEXTAREA'||!normalized(editor.textContent));
 function similarHandoffBody(actual,expected){
 const clean=s=>String(s??'').normalize('NFKC').replace(/[\s\u200b-\u200d\u2060\ufeff]/gu,'').replace(/\\(?=[\[\]#*_~>\x60-])/g,'').replace(/[*#_~\x60]/g,'');
 const a=clean(actual),e=clean(expected);
 if(!a||!e)return false;
 if(a===e)return true;
 if(e.length<100||a.length<e.length*.85||a.length>e.length*1.15)return false;
 const n=24;
 if(!a.includes(e.slice(0,n))||!a.includes(e.slice(-n)))return false;
 let hits=0;
 for(let i=1;i<=3;i++){const pos=Math.floor((e.length-n)*i/4);if(a.includes(e.slice(pos,pos+n)))hits++;}
 return hits>=2;
}
function markedHandoffMatches(text,nonce,message){
 const v=String(text??'').replace(/[\s\u200b-\u200d\u2060\ufeff]/gu,'').replace(/\\(?=[\[\]])/g,'');
 const head='AC-HANDOFF-START:'+nonce,tail='AC-HANDOFF-END:'+nonce;
 const m=v.match(/AC-HANDOFF-(?:START|END):[a-f0-9-]{36}/gi)||[];
 if(m.length!==2||m[0]!==head||m[1]!==tail)return false;
 const a=v.indexOf(head)+head.length,z=v.indexOf(tail);
 return z>a&&/^\[*$/.test(v.slice(0,v.indexOf(head)))&&/^\]*$/.test(v.slice(z+tail.length))&&similarHandoffBody(v.slice(a,z).replace(/^\]+|\[+$/g,''),message);
}

 const compare=()=>{
  if(marked){const rendered=value(),raw=editor.tagName==='TEXTAREA'?rendered:editor.textContent;const ok=markedHandoffMatches(rendered,handoffNonce,message)&&markedHandoffMatches(raw,handoffNonce,message);return {matched:ok,reason:ok?'marker-match':empty()?'empty':'text-mismatch',observed:compact(rendered).length};}
  const rendered=value(),raw=editor.tagName==='TEXTAREA'?rendered:structuralText(editor);
  const observed=compact(rendered).length;
  // Never accept one matching representation when another contains a different draft.
  if(raw===null||compact(rendered)!==compact(payload)||compact(raw)!==compact(payload))return {matched:false,reason:empty()?'empty':'text-mismatch',observed};
  if(editor.tagName!=='TEXTAREA'&&compact(editor.textContent)!==compact(payload))return {matched:false,reason:'text-mismatch',observed};
  if(marked)return checkMarker(rendered);
  if(normalized(rendered)!==target&&normalized(raw)!==target)return {matched:false,reason:'text-mismatch',observed};
  return {matched:true,reason:'rendered-match',observed};
 };
 const diagnostic=(stage,reason)=>({stage,reason,expected:marked?compact(payload).length:target.length,observed:editor.isConnected?compare().observed:null});
 const matches=()=>editor.isConnected&&editable(editor)&&compare().matched;
 // A framework render may replace the composer node after insertion. Rebind
 // only to a unique composer found by the same bounded discovery as initial selection.
 // Never insert again during rebind or adopt a draft without matching evidence.
 let rebound=false;
 let refreshFailure=null;
 function refreshEditor(){
  refreshFailure=null;
  if(location.origin!=='https://chatgpt.com'||location.pathname.replace(/\/$/,'')!==(new URL(expected)).pathname.replace(/\/$/,'')){refreshFailure={reason:'editor-page-changed',observed:null};return false;}
  const candidates=composerCandidates();
  if(candidates.length>1){refreshFailure={reason:'editor-multiple',observed:null};return false;}
  if(editor.isConnected&&candidates.length===1&&candidates[0]===editor){
   if(matches())return true;
   refreshFailure=editable(editor)?compare():{reason:'editor-not-editable',observed:null};return false;
  }
  if(candidates.length!==1||!candidates[0].isConnected){refreshFailure={reason:'editor-not-found',observed:null};return false;}
  const old=editor;editor=candidates[0];
  if(!matches()){refreshFailure=compare();editor=old;return false;}
  rebound=true;return true;
 }
 let replacedStale=false;
 const reboundDiagnostic=()=>replacedStale?diagnostic('before-click','stale-draft-replaced'):marked?diagnostic('before-click',rebound?'marker-rebound':'marker-match'):rebound?diagnostic('before-click','editor-rebound'):null;
 let ownDraft=false;
 // Write directly to the exact editor in this tab, without focusing another
 // control, global keyboard shortcuts, clipboard access, or document selections.
 const correctPage=()=>!expired()&&location.origin==='https://chatgpt.com'&&location.pathname.replace(/\/$/,'')===(new URL(expected)).pathname.replace(/\/$/,'');
 const hasSentUser=()=>!!document.querySelector('[data-message-author-role="user"],[data-turn="user"],[data-testid="user-message"],[data-testid="user-message-bubble"],.user-message-bubble');
 const writable=()=>correctPage()&&(!handoffNonce||marked&&!hasSentUser())&&editor.isConnected&&editable(editor)&&composerCandidates().length===1&&composerCandidates()[0]===editor;
 let writes=0,editAcknowledged=false;
 async function replaceDraft(){
  if(!writable()||(!allowOverwrite&&!empty()))return false;
  const replacing=!empty();if(replacing)replacedStale=true;editAcknowledged=false;
  ownDraft=true;writes++;
  // Use the editor's editing pipeline instead of replacing DOM nodes. A
  // matching DOM alone does not establish that the application received input.
  // Focus/selection are scoped to this document and verified before editing;
  // do not activate other tabs or use the system clipboard.
  function selectEditor(){
   if(!writable())return false;
   editor.focus({preventScroll:true});
   if(!writable()||document.activeElement!==editor)return false;
   if(editor.tagName==='TEXTAREA'){
    editor.setSelectionRange(0,editor.value.length);
    return editor.selectionStart===0&&editor.selectionEnd===editor.value.length;
   }
   const selection=window.getSelection();if(!selection)return false;
   const range=document.createRange();range.selectNodeContents(editor);
   selection.removeAllRanges();selection.addRange(range);
   if(selection.rangeCount!==1)return false;
   const selected=selection.getRangeAt(0);
   return selected.compareBoundaryPoints(0,range)===0&&selected.compareBoundaryPoints(2,range)===0;
  }
  function nativeEdit(command,text){
   if(!selectEditor())return false;
   let observed=false;
   const onInput=e=>{if(e.target===editor&&e.isTrusted)observed=true;};
   editor.addEventListener('input',onInput,true);
   let ok=false;try{ok=document.execCommand(command,false,text);}catch{}finally{editor.removeEventListener('input',onInput,true);}
   return ok===true&&observed;
  }
  // Try alternative editing paths if the displayed draft does not change.
  const method=(writes-1)%4;
  const reacquire=()=>{const list=composerCandidates();if(list.length!==1)return false;editor=list[0];return writable();};
  if(method>=2&&!empty()){
   nativeEdit('delete','');
   await new Promise(r=>setTimeout(r,200));
   if(!reacquire()||!empty())return false;
  }
  let acknowledged=false;
  if(method%2===1&&editor.tagName!=='TEXTAREA'){
   if(!selectEditor())return false;
   try{
    const data=new DataTransfer();data.setData('text/plain',payload);
    const event=new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true,composed:true});
    acknowledged=!editor.dispatchEvent(event)||event.defaultPrevented;
   }catch{}
  }else acknowledged=nativeEdit('insertText',payload);
  if(!acknowledged)return false;
  for(let i=0;i<8;i++){
   if(!correctPage()||(marked&&hasSentUser()))return false;
   if(reacquire()&&matches()){editAcknowledged=true;return true;}
   await new Promise(r=>setTimeout(r,150));
  }
  return false;
 }

 const preClick=(status,stage,reason)=>({status,beforeSend:true,draftAttempted:ownDraft,inputDiagnostic:refreshFailure&&status==='insert-uncertain'?{...diagnostic(stage,refreshFailure.reason),observed:refreshFailure.observed}:diagnostic(stage,reason)});
 // A restored draft from any job is replaced by the exact configured payload.
 // Reacquire a uniquely identified editor if the framework replaces the node.
 async function prepareAgain(){
  if(!correctPage()||(handoffNonce&&hasSentUser()))return false;
  const candidates=composerCandidates();if(candidates.length!==1)return false;
  if(editor!==candidates[0]){editor=candidates[0];rebound=true;}
  if(!writable())return false;
  if(matches()&&editAcknowledged)return true;
  while(writes<6){if(!writable())return false;const old=writes;if(await replaceDraft())return true;if(writes===old)return false;await new Promise(r=>setTimeout(r,250));const fresh=composerCandidates();if(fresh.length!==1)return false;editor=fresh[0];}
  return false;
 }
 if(!await prepareAgain())return preClick('editor-input-unacknowledged','existing-draft','overwrite-editor-mismatch');
 let settled=false,stable=0;
 // Retain the full settle window for handoffs or replaced editors; ordinary stable editors use a shorter check. If a
 // different job's draft reappears, replace it again and reset the settle count.
 for(let i=0;i<=40;i++){
  const st=pageStatus();if(st)return {...st,beforeSend:true};
  if(editAcknowledged&&refreshEditor()&&writable()){if(++stable>=(marked||rebound?7:3)){settled=true;break;}}
  else{stable=0;if(!await prepareAgain())return preClick('insert-uncertain','settle','text-mismatch');}
  if(i<40)await new Promise(r=>setTimeout(r,marked||rebound?250:125));
 }
 if(!settled)return preClick(empty()?'insert-empty':'insert-uncertain','settle','text-mismatch');
 // Handoff: use the unique editor's Enter handler instead of finding a button.
 // A synthetic key event is an attempt, not evidence of delivery.
 if(marked&&handoffMethod!=='click'){
  const finalStatus=pageStatus();if(finalStatus)return {...finalStatus,beforeSend:true};
  if(!refreshEditor()||!writable()||!editAcknowledged)return preClick('insert-uncertain','before-click','text-mismatch');
  editor.focus({preventScroll:true});
  if(!refreshEditor()||!writable()||!editAcknowledged||document.activeElement!==editor)return preClick('insert-uncertain','before-click','editor-not-editable');
  if(editor.tagName==='TEXTAREA')editor.setSelectionRange(editor.value.length,editor.value.length);
  else{
   const selection=window.getSelection();if(!selection)return preClick('insert-uncertain','before-click','editor-not-editable');
   const range=document.createRange();range.selectNodeContents(editor);range.collapse(false);selection.removeAllRanges();selection.addRange(range);
  }
  const lastStatus=pageStatus();if(lastStatus)return {...lastStatus,beforeSend:true};
  if(!writable()||!matches()||document.activeElement!==editor)return preClick('insert-uncertain','before-click','text-mismatch');
  const diagnosticBeforeEnter=reboundDiagnostic(),targetEditor=editor;
  const keyOptions={key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true,cancelable:true,composed:true,shiftKey:false,ctrlKey:false,altKey:false,metaKey:false,repeat:false,isComposing:false};
  const keydown=new KeyboardEvent('keydown',keyOptions);
  const attemptedAt=Date.now();
  if(expired())return {status:'operation-expired',beforeSend:true};targetEditor.dispatchEvent(keydown);
  // Exactly one Enter sequence, never fall through to button click.
  if(targetEditor.isConnected&&correctPage()&&!hasSentUser())targetEditor.dispatchEvent(new KeyboardEvent('keyup',keyOptions));
  return {status:'handoff-enter',receipt:{jobId:handoffJobId,nonce:handoffNonce,from:'home',enter:true,reset:false,keyHandled:keydown.defaultPrevented===true,attemptedAt},inputDiagnostic:diagnosticBeforeEnter};
 }
 // The composer may update asynchronously after the input event. Never click an
 // ambiguous, hidden, disabled, voice or stop control. Do not retry submission.
 const findSend=()=>{
  const sendLabel=/^(?:Send(?: message| prompt)?|メッセージ(?:を)?送信(?:する)?|プロンプト(?:を)?送信(?:する)?|送信(?:する)?)$/i;
  const exact=e=>['send-button','composer-submit-button'].includes(e.getAttribute('data-testid'))||e.id==='composer-submit-button';
  const all=[...document.querySelectorAll('button,[role="button"]')].filter(e=>visible(e)&&!e.closest('[inert], [aria-hidden="true"], [role="dialog"], [data-message-author-role]')&&!e.matches('[data-testid="stop-button"], [data-testid="voice-mode-button"]')&&!/voice|音声|停止|stop/i.test((e.getAttribute('aria-label')||'')+' '+(e.getAttribute('data-testid')||''))&&(exact(e)||sendLabel.test((e.getAttribute('aria-label')||'').trim())||sendLabel.test((e.getAttribute('title')||'').trim())||sendLabel.test((e.getAttribute('data-tooltip')||'').trim())));
  let scoped=null;
  for(let node=editor.parentElement,n=0;node&&n<12;node=node.parentElement,n++){
   if(node.matches('main,body,html'))break;
   if(node.matches('form,[data-testid="composer"],[data-testid="composer-container"],[data-testid="composer-root"]')&&all.some(e=>node.contains(e))){scoped=node;break;}
  }
  // The composer footer can be a sibling rather than a descendant of a named form.
  // Fall back only to the sole explicit, application-specific send control on this exact page.
  const explicit=all.filter(e=>exact(e)||sendLabel.test((e.getAttribute('aria-label')||'').trim()));
  const candidates=scoped?all.filter(e=>scoped.contains(e)):all.length===1&&explicit.length===1?explicit:[];
  const enabled=candidates.filter(e=>!e.disabled&&e.getAttribute('aria-disabled')!=='true'&&!e.hasAttribute('disabled'));
  return {send:enabled.length===1&&candidates.length===1?enabled[0]:null,count:candidates.length,enabled:enabled.length,total:all.length};
 };
 async function regularEnterFallback(){
  if(marked)return preClick('send-missing','button-wait','send-missing');
  const status=pageStatus();if(status)return {...status,beforeSend:true};
  if(!editAcknowledged||!refreshEditor()||!writable())return preClick('insert-uncertain','before-click','text-mismatch');
  // A recognized but disabled or ambiguous control is not a missing control.
  const control=findSend();if(control.total>0)return preClick(control.count>1?'send-ambiguous':'send-disabled','button-wait','send-disabled');
  editor.focus({preventScroll:true});
  if(!refreshEditor()||!writable()||document.activeElement!==editor)return preClick('insert-uncertain','before-click','editor-not-editable');
  if(editor.tagName==='TEXTAREA')editor.setSelectionRange(editor.value.length,editor.value.length);
  else{
   const selection=window.getSelection();if(!selection)return preClick('insert-uncertain','before-click','editor-not-editable');
   const range=document.createRange();range.selectNodeContents(editor);range.collapse(false);selection.removeAllRanges();selection.addRange(range);
  }
  const st=pageStatus();if(st)return {...st,beforeSend:true};
  if(!writable()||!matches()||document.activeElement!==editor||findSend().total>0)return preClick('insert-uncertain','before-click','editor-or-button-changed');
  const diagnosticBeforeEnter=reboundDiagnostic(),target=editor;
  const options={key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true,cancelable:true,composed:true,shiftKey:false,ctrlKey:false,altKey:false,metaKey:false,repeat:false,isComposing:false};
  const event=new KeyboardEvent('keydown',options);
  const beforeResponse=responseSnapshot(),sentAt=Date.now();
  if(expired())return {status:'operation-expired',beforeSend:true};target.dispatchEvent(event);
  if(target.isConnected&&correctPage())target.dispatchEvent(new KeyboardEvent('keyup',options));
  // A dispatch alone is not a submission. Check the current composer, including
  // a replacement node. Do not immediately click or dispatch a second Enter.
  for(let i=0;i<20;i++){
   await new Promise(r=>setTimeout(r,250));
   if(!correctPage())return {status:'regular-enter-unconfirmed',inputDiagnostic:diagnosticBeforeEnter,sentAt,beforeResponse,afterResponse:correctPage()?responseSnapshot():null};
   const after=pageStatus();
   if(after&&after.status!=='busy')return after;
   const fresh=composerCandidates();
   if(fresh.length===1){editor=fresh[0];if(empty()){watchCompletion({...beforeResponse,submitted:true},sentAt);return {status:'submitted',method:'enter',inputDiagnostic:diagnosticBeforeEnter,sentAt,beforeResponse,afterResponse:responseSnapshot()};}}
  }
  watchCompletion(beforeResponse,sentAt);return {status:'regular-enter-unconfirmed',inputDiagnostic:diagnosticBeforeEnter,sentAt,beforeResponse,afterResponse:correctPage()?responseSnapshot():null};
 }
 let send=null,reason='send-missing',buttonStable=0;
  const requiredButtonChecks=()=>marked||rebound?5:2;
 for(let i=0;i<=32;i++){
  const st=pageStatus();if(st)return st.status==='busy'?preClick('busy','button-wait','busy-before-click'):{...st,beforeSend:true};
  if(!editAcknowledged||!refreshEditor()||!writable()){
   buttonStable=0;send=null;if(!await prepareAgain())return preClick('insert-uncertain','button-wait','text-mismatch');
   if(i<32){await new Promise(r=>setTimeout(r,250));continue;}
   return preClick('insert-uncertain','button-wait','text-mismatch');
  }
  const found=findSend();
  if(found.count>1)return {status:'send-ambiguous',beforeSend:true};
  if(found.send){buttonStable=send===found.send?buttonStable+1:1;send=found.send;if(buttonStable>=requiredButtonChecks())break;}else{buttonStable=0;send=null;}
  reason=found.count?'send-disabled':'send-missing';
  if(i<32)await new Promise(r=>setTimeout(r,250));
 }
 if(!send||buttonStable<requiredButtonChecks()){if(!marked&&reason==='send-missing'&&findSend().total===0)return await regularEnterFallback();return preClick(reason,'button-wait',reason);}
 if(location.origin!=='https://chatgpt.com'||location.pathname.replace(/\/$/,'')!==(new URL(expected)).pathname.replace(/\/$/,''))return {status:'wrong-page',beforeSend:true};
 const finalStatus=pageStatus();if(finalStatus)return {...finalStatus,beforeSend:true};
 if(!refreshEditor()||!writable()||findSend().send!==send||!send.isConnected||send.disabled||send.getAttribute('aria-disabled')==='true')return preClick('insert-uncertain','before-click','editor-or-button-changed');
 const verifiedDiagnostic=reboundDiagnostic();
 if(handoffNonce&&document.querySelector('[data-message-author-role="user"],[data-turn="user"],[data-testid="user-message"],[data-testid="user-message-bubble"],.user-message-bubble'))return {status:'handoff-target-mismatch',beforeSend:true};
 const finalCheck=()=>!expired()&&editAcknowledged&&writable()&&matches()&&findSend().send===send;
 if(!finalCheck())return preClick('insert-uncertain','before-click','text-mismatch');
 // Last synchronous guard during click dispatch. Never allow a changed draft.
 let blocked=false;const guard=e=>{if(!finalCheck()){blocked=true;e.preventDefault();e.stopImmediatePropagation();}};
 send.addEventListener('click',guard,{capture:true});
 const beforeResponse=marked?null:responseSnapshot(),sentAt=Date.now();
 try{send.click();}finally{send.removeEventListener('click',guard,true);}
 if(blocked)return preClick('insert-uncertain','before-click','text-mismatch');
 if(marked)return {status:'handoff-clicked',receipt:{jobId:handoffJobId,nonce:handoffNonce,from:'home',clicked:true,reset:false,attemptedAt:Date.now()},inputDiagnostic:verifiedDiagnostic};
 // Return evidence of the local click immediately, before a framework render
 // or navigation can invalidate the old composer. Do not claim acceptance yet.
 await new Promise(r=>setTimeout(r,700));
 const st=pageStatus();if(st&&st.status!=='busy')return st;
 const freshEditors=composerCandidates(),afterResponse=responseSnapshot();
  const freshEmpty=freshEditors.length===1&&(editor=freshEditors[0],empty());
  const submitted=freshEmpty||afterResponse.busy||afterResponse.streaming;
  watchCompletion({...beforeResponse,submitted,observedBusyAt:afterResponse.busy||afterResponse.streaming?Date.now():null},sentAt);return {status:submitted?'submitted':'send-uncertain',inputDiagnostic:verifiedDiagnostic,sentAt,beforeResponse,afterResponse};
}
// Read only the first user-authored message of the candidate, not assistant responses.
// The full message was compared immediately before the click; matching both unique
// envelope markers proves the candidate belongs to that operation, even when the
// rendered UI escapes markdown or modifies whitespace. Never return message text.
async function verifyHandoffProof(expected,nonce,message){
 function similarHandoffBody(actual,expected){
 const clean=s=>String(s??'').normalize('NFKC').replace(/[\s\u200b-\u200d\u2060\ufeff]/gu,'').replace(/\\(?=[\[\]#*_~>\x60-])/g,'').replace(/[*#_~\x60]/g,'');
 const a=clean(actual),e=clean(expected);
 if(!a||!e)return false;
 if(a===e)return true;
 if(e.length<100||a.length<e.length*.85||a.length>e.length*1.15)return false;
 const n=24;
 if(!a.includes(e.slice(0,n))||!a.includes(e.slice(-n)))return false;
 let hits=0;
 for(let i=1;i<=3;i++){const pos=Math.floor((e.length-n)*i/4);if(a.includes(e.slice(pos,pos+n)))hits++;}
 return hits>=2;
}
function markedHandoffMatches(text,nonce,message){
 const v=String(text??'').replace(/[\s\u200b-\u200d\u2060\ufeff]/gu,'').replace(/\\(?=[\[\]])/g,'');
 const head='AC-HANDOFF-START:'+nonce,tail='AC-HANDOFF-END:'+nonce;
 const m=v.match(/AC-HANDOFF-(?:START|END):[a-f0-9-]{36}/gi)||[];
 if(m.length!==2||m[0]!==head||m[1]!==tail)return false;
 const a=v.indexOf(head)+head.length,z=v.indexOf(tail);
 return z>a&&/^\[*$/.test(v.slice(0,v.indexOf(head)))&&/^\]*$/.test(v.slice(z+tail.length))&&similarHandoffBody(v.slice(a,z).replace(/^\]+|\[+$/g,''),message);
}

 try{
  if(location.origin!=='https://chatgpt.com'||location.pathname.replace(/\/$/,'')!==(new URL(expected)).pathname.replace(/\/$/,'')||!(/^[a-f0-9-]{36}$/i.test(nonce)))return 'wrong-page';
  const selector='[data-message-author-role="user"],[data-turn="user"],[data-role="user"],[data-author-role="user"],[data-testid="user-message"],[data-testid="user-message-bubble"],.user-message-bubble';
  const findTurns=()=>{
   const found=[...document.querySelectorAll(selector)].filter(e=>!e.closest('[data-message-author-role="assistant"],[data-turn="assistant"],[contenteditable="true"],[role="dialog"],[data-testid="composer"],#prompt-textarea')&&!e.querySelector('[data-message-author-role="assistant"],[data-turn="assistant"]'));
   return found.filter(e=>!found.some(parent=>parent!==e&&parent.contains(e)));
  };
  let turns=findTurns();
  if(!turns.length){
   // A long answer can virtualize the first message. Scroll the conversation
   // to its beginning, not the composer or arbitrary page elements.
   const main=document.querySelector('main');
   const containers=main?[main,...main.querySelectorAll('[data-testid="conversation-turns"],[data-scroll-container],.overflow-y-auto,.overflow-auto')]:[];
   const scrollable=containers.filter(e=>e.clientHeight>100&&e.scrollHeight>e.clientHeight+50&&['auto','scroll'].includes(getComputedStyle(e).overflowY));
   const scroller=scrollable.sort((a,b)=>b.scrollHeight-a.scrollHeight)[0]||document.scrollingElement;
   if(scroller&&scroller.scrollTop>0){
    const prior=scroller.scrollTop;scroller.scrollTop=0;
    try{for(let i=0;i<5&&!turns.length;i++){await new Promise(r=>setTimeout(r,250));turns=findTurns();}}
    finally{if(scroller.isConnected&&scroller.scrollTop===0)scroller.scrollTop=prior;}
   }
  }
  if(location.origin!=='https://chatgpt.com'||location.pathname.replace(/\/$/,'')!==(new URL(expected)).pathname.replace(/\/$/,''))return 'wrong-page';
  if(!turns.length)return 'no-user-turn';
  const turn=turns[0],nodes=[turn,...turn.querySelectorAll('[data-message-content],.whitespace-pre-wrap,.user-message-bubble,[data-testid="user-message"],[data-testid="user-message-bubble"]')];
  const normalize=s=>String(s??'').replace(/[\s\u200b\u200c\u200d\ufeff]/gu,'').replace(/\\(?=[\[\]])/g,'');
  const wanted=normalize(message),head='AC-HANDOFF-START:'+nonce,tail='AC-HANDOFF-END:'+nonce;
  const texts=nodes.flatMap(e=>[e.innerText,e.textContent]).filter(t=>typeof t==='string').map(normalize);
  const pattern=/AC-HANDOFF-(?:START|END):[a-f0-9-]{36}/gi;
  const allUserText=turns.flatMap(e=>[e.innerText,e.textContent]).filter(t=>typeof t==='string').map(normalize);
  if([...texts,...allUserText].some(t=>(t.match(pattern)||[]).some(m=>m!==head&&m!==tail)))return 'mismatch';
  if(texts.some(t=>markedHandoffMatches(t,nonce,message)))return 'matched';
  if(wanted.length>=100&&texts.some(t=>t.replace(/\[*(?:AC-HANDOFF-(?:START|END):[a-f0-9-]{36})\]*/gi,'')===wanted))return 'matched-body';
  return texts.some(t=>t.includes(head)&&t.includes(tail))?'body-mismatch':texts.some(t=>t.includes(head)||t.includes(tail))?'partial-marker':'unrecognized-text';
 }catch{return 'probe-error';}
}
function detectForeignHandoff(expected,own,others){
 try{
  if(location.origin!=='https://chatgpt.com'||location.pathname.replace(/\/$/,'')!==(new URL(expected)).pathname.replace(/\/$/,''))return 'wrong-page';
  const norm=s=>String(s??'').replace(/[\s\u200b\u200c\u200d\ufeff]/gu,'').replace(/\\(?=[\[\]])/g,'');
  const strip=s=>norm(s).replace(/\[*(?:AC-HANDOFF-(?:START|END):[a-f0-9-]{36})\]*/gi,'');
  const wanted=norm(own),foreign=others.map(norm).filter(s=>s.length>=40&&s!==wanted);
  if(!foreign.length)return 'clear';
  const turns=[...document.querySelectorAll('[data-message-author-role="user"],[data-turn="user"],[data-testid="user-message"],[data-testid="user-message-bubble"],.user-message-bubble')].filter(e=>!e.closest('[data-message-author-role="assistant"],[data-turn="assistant"],form,[contenteditable="true"],[role="dialog"]')&&!e.querySelector('[data-message-author-role="assistant"],[data-turn="assistant"]'));
  for(const turn of turns){
   const nodes=[turn,...turn.querySelectorAll('[data-message-content],.whitespace-pre-wrap,.user-message-bubble')];
   for(const node of nodes)for(const s of [node.innerText,node.textContent])if(typeof s==='string'&&foreign.includes(strip(s)))return 'foreign';
  }
  return 'clear';
 }catch{return 'unknown';}
}
// A service restriction is a hold, not a change to the user's enabled settings.
// Keep a post-click result quarantined; never resume an uncertain submission.
function applyRestrictionHold(j,result,reason){
 j.waitTab=false;
 j.enabled=result.beforeSend===true;
 j.status=reason+(j.enabled?'：制限解除待ち（送信前・設定維持）':'：送信結果不明（手動確認）');
}
function resumeHeldJobs(jobs,now){
 let slot=0;
 for(const j of jobs){
  if(!j.enabled)continue;
  j.next=Math.max(j.next||0,now+(++slot)*60000);
  j.waitTab=false;
  if(j.transition==='new'&&!j.handoffSubmitted){j.handoffDeadline=j.next+300000;j.handoffStartedAt=now;}else if(j.transition==='await-url')j.handoffDeadline=j.next+HANDOFF_URL_WAIT_MS;
  j.status='制限の解除を再確認予定';recordTiming(j,'restriction-resume',now);
 }
}
// Only one handoff may write in a fresh chat at a time.
const HANDOFF_PREP_MAX_MS=5*60000;
// Shared new-chat drafts can race across tabs. Only one transition may write
// until the previous one is adopted or abandoned. Verification remains read-only.
const HANDOFF_GAP_MS=10000, HANDOFF_ISOLATION_MS=8*60000;
const HANDOFF_FIRST_URL_DELAY_MS=10000;
function firstURLCheckAt(j){return j.transition==='await-url'&&Number.isFinite(j.handoffSentAt)?j.handoffSentAt+HANDOFF_FIRST_URL_DELAY_MS:0;}
function scheduleURLCheck(j,now=Date.now()){
 j.next=Math.max(now,firstURLCheckAt(j));j.waitTab=true;
}
async function wakeForURLCheck(j){
 const at=firstURLCheckAt(j);
 if(at>Date.now()){
  await chrome.alarms.create('handoff-url-wake:'+j.id,{when:at});
  setTimeout(requestTick,Math.max(0,at-Date.now()));
 }else requestTick();
}

async function handoffGapUntil(){
 const {handoffQuietUntil}=await chrome.storage.local.get('handoffQuietUntil');
 return Number.isFinite(handoffQuietUntil)?handoffQuietUntil:0;
}
async function extendHandoffGap(now=Date.now()){
 const until=Math.max(await handoffGapUntil(),now+HANDOFF_GAP_MS);
 await chrome.storage.local.set({handoffQuietUntil:until});await chrome.alarms.create('handoff-wake',{when:until});return until;
}
async function handoffWriteGate(j,jobs,now=Date.now()){
 const owner=handoffOwner(jobs);
 if(owner&&owner.id!==j.id)return {ok:false,at:now,owner:owner.id,ownerName:owner.name||owner.id,reason:'別タスクの固有URL取得待ち'};
 const until=await handoffGapUntil();
 if(until>now)return {ok:false,at:until,reason:'引き継ぎの時間差待ち'};
 return {ok:true,at:now};
}
function holdHandoffWrite(j,gate){
 if(gate.owner){holdForOwner(j,{id:gate.owner});const status=gate.reason+'（'+gate.ownerName+'）';if(j.status!==status){j.status=status;recordTiming(j,'handoff-paced');}return;}
 delete j.handoffHoldOwner;
 j.next=gate.at;j.waitTab=false;j.status=gate.reason+'：'+new Date(gate.at).toLocaleTimeString()+'以降';
 recordTiming(j,'handoff-paced');
}

function queuedHandoff(j){return Number.isFinite(j.handoffQueuedAt)&&!j.transition;}
// Only the serialized worker can click Send. Waiting tabs do not own a global slot.
function handoffDue(j,now=Date.now()){return !!(j.enabled&&!j.cancelledHandoff&&queuedHandoff(j)&&(!Number.isFinite(j.next)||j.next<=now));}
function handoffElapsed(j,now=Date.now()){return Number.isFinite(j.handoffStartedAt)?Math.max(0,now-j.handoffStartedAt):null;}
function enqueueHandoff(j,now=Date.now()){delete j.responsePending;delete j.continuationPending;j.recoveryCount=0;j.handoffQueuedAt=now;j.enabled=true;j.waitTab=false;j.next=now;j.status='引き継ぎ順番待ち';recordTiming(j,'handoff-queued',now);}
// v0.28.2: recover legacy cancellation locks without guessing a candidate's ownership.
function resumeCancelled(j,now=Date.now()){
 if(!j.cancelledHandoff)return false;
 const cancelled=j.cancelledHandoff;
 const known=[...new Set([...(j.handoffKnownUrls||[]),chatURL(cancelled.sourceURL),chatURL(cancelled.candidate),chatURL(j.url)].filter(Boolean))];
 clearTransition(j);delete j.cancelledHandoff;j.tabId=null;j.readyRetries=0;j.networkChecks=0;j.recoveryCount=0;
 if(j.handoff?.trim()){
  enqueueHandoff(j,now);j.handoffKnownUrls=known;
  j.status='取消状態を解除：別タブで引き継ぎ再試行（重複チャットの可能性あり）';
 }else{
  j.enabled=true;j.waitTab=false;j.next=now;j.status='取消状態を解除：登録済みチャットを再確認（引き継ぎ指示なし）';
 }
 recordTiming(j,'cancel-recovery',now);return true;
}
function legacyCancelled(j){
 return !!j.cancelledHandoff&&j.status==='引き継ぎ取消・停止中：送信済みの可能性あり。編集で正しい新規URLを設定してください';
}
function logHandoffFailure(j){if((j.transition||queuedHandoff(j))&&!j.enabled){recordTiming(j,'handoff-failed',Date.now(),handoffElapsed(j));}}
async function startQueuedHandoff(j,jobs){
 if(!j.handoff?.trim())throw Error('引き継ぎ指示が空欄です');
 const known=[...(j.handoffKnownUrls||[]),...(await chrome.tabs.query({url:'https://chatgpt.com/*'})).map(t=>chatURL(t.url)).filter(Boolean)];
 if((await get()).paused)return;
 const targetWindow=await jobWindow(j);if(targetWindow!==null)j.windowId=targetWindow;
 const gate=await handoffWriteGate(j,jobs);if(!gate.ok){holdHandoffWrite(j,gate);await save(jobs,false);return;}
 await extendHandoffGap();
 const started=Date.now(),wait=Math.max(0,started-j.handoffQueuedAt);j.handoffLockAt=j.handoffLockAt||started;
 // Persist a safe stop marker before creating a tab; a crash cannot retry blindly.
 j.handoffStartedAt=started;j.enabled=false;j.transition='new';j.handoffAttemptPending=false;j.handoffSubmitted=false;j.tabId=null;j.waitTab=false;j.status='専用タブ作成中（中断時は手動確認）';recordTiming(j,'handoff-start',started,wait);await save(jobs,false);
 if((await get()).paused){j.enabled=true;delete j.transition;delete j.handoffStartedAt;j.status='引き継ぎ順番待ち（制限・停止中）';await save(jobs,false);return;}
 const t=await createJobTab(j,'https://chatgpt.com/');if(!Number.isInteger(t?.id)||!exclusiveHandoffTab(j,t,jobs))throw Error('新規専用タブIDを確保できません');j.tabId=t.id;j.handoffTabId=t.id;j.handoffKnownUrls=[...new Set([...known,...jobs.map(y=>y.url)])];j.handoffNonce=crypto.randomUUID();await chrome.storage.session.set({[leaseKey(j.id)]:{version:LEASE_VERSION,jobId:j.id,sourceURL:j.url,message:j.handoff,nonce:j.handoffNonce,tabId:t.id,markerVersion:1}});j.handoffSubmitted=false;j.handoffInteracted=false;j.handoffDeadline=Date.now()+300000;j.waitTab=false;j.enabled=true;j.next=await extendHandoffGap();j.status='新規タブ作成済み：10秒の安定待ち';delete j.handoffQueuedAt;await save(jobs,false);
}
// Window affinity is per job, not the settings tab or the last focused window.
function rememberJobWindow(j,tab){
 if(Number.isInteger(tab?.windowId)&&tab.windowId>=0)j.windowId=tab.windowId;
}
function matchingJobTab(j,tabs){
 const candidates=tabs.filter(t=>chatURL(t.url)===j.url&&(!t.pendingUrl||chatURL(t.pendingUrl)===j.url));
 return candidates.find(t=>t.id===j.tabId)||candidates.find(t=>t.id===j.sourceTabId)||candidates.find(t=>t.windowId===j.windowId)||candidates[0]||null;
}
async function jobWindow(j){
 const tabs=await chrome.tabs.query({url:'https://chatgpt.com/*'});
 // A live source takes precedence, including when it was moved to another window.
 const source=matchingJobTab(j,tabs);
 if(source&&Number.isInteger(source.windowId)&&source.windowId>=0)return source.windowId;
 // The source may have been closed during a handoff. Keep its last known window.
 if(Number.isInteger(j.windowId)&&j.windowId>=0){
  try{const w=await chrome.windows.get(j.windowId);if(w?.type==='normal')return w.id;}catch{}
 }
 // Older jobs may not yet have a saved window. Use an existing dedicated tab.
 const current=tabs.find(t=>t.id===j.handoffTabId&&t.id===j.tabId&&['home','local-chat','chat'].includes(route(t.url).kind));
 if(current&&Number.isInteger(current.windowId)&&current.windowId>=0)return current.windowId;
 for(const h of j.chatHistory||[]){
  const t=tabs.find(t=>chatURL(t.url)===h.url);
  if(t&&Number.isInteger(t.windowId)&&t.windowId>=0)return t.windowId;
 }
 try{const w=await chrome.windows.getLastFocused({windowTypes:['normal']});if(Number.isInteger(w?.id)&&w.id>=0)return w.id;}catch{}
 return null;
}
async function createJobTab(j,url,active=false,remember=true){
 const windowId=await jobWindow(j);
 let tab;
 if(windowId!==null){
  try{tab=await chrome.tabs.create({url,active,windowId});}
  catch(e){
   // Only fall back if the selected window actually disappeared; let other errors retry normally.
   let exists=false;try{exists=!!(await chrome.windows.get(windowId));}catch{}
   if(exists)throw e;
   const replacement=await jobWindow(j);
   tab=await chrome.tabs.create({url,active,...(replacement!==null?{windowId:replacement}:{})});
  }
 }else tab=await chrome.tabs.create({url,active});
 if(remember)rememberJobWindow(j,tab);
 return tab;
}
// Recover an already identified URL before considering a fresh handoff.
function pinnedURL(j,lease,jobs){
 const r=lease?.receipt,u=chatURL(r?.observedURL||r?.url);
 return j.transition==='await-url'&&j.handoffSubmitted===true&&leaseMatchesJob(j,lease)&&receiptMatchesJob(j,r)&&r.at===j.handoffSentAt&&r.proofVerified===true&&u&&!jobs.some(y=>y.url===u)&&!(j.handoffKnownUrls||[]).includes(u)?u:null;
}
function continuationDue(sentAt,minutes,now=Date.now()){
 return Math.max(now,(Number.isFinite(sentAt)?sentAt:now)+minutes*60000);
}
function adoptVerifiedHandoff(j,tab,url,now=Date.now()){
 const sentAt=j.handoffSentAt;
 recordTiming(j,'handoff-adopt',now,handoffElapsed(j,now));rememberRetired(j,url,now);
 delete j.handoffLockAt;j.url=url;j.tabId=tab.id;j.sourceTabId=tab.id;rememberJobWindow(j,tab);clearTransition(j);
 j.waitTab=false;j.readyRetries=0;j.recoveryCount=0;j.enabled=true;j.last=Number.isFinite(sentAt)?sentAt:now;
 j.continuationPending=true;j.next=j.adaptive===false?continuationDue(j.last,effectiveInterval(j),now):now;
 j.status='引き継ぎ先登録済み：初回の定期送信待ち';
 recordTiming(j,'continuation-scheduled',now);
}
function recoveryDelay(n){return n%3===0?RECOVERY_COOLDOWN:60000*2**((n-1)%3);}
function probeUnsentHandoff(message,nonce){
 function similarHandoffBody(actual,expected){
 const clean=s=>String(s??'').normalize('NFKC').replace(/[\s\u200b-\u200d\u2060\ufeff]/gu,'').replace(/\\(?=[\[\]#*_~>\x60-])/g,'').replace(/[*#_~\x60]/g,'');
 const a=clean(actual),e=clean(expected);
 if(!a||!e)return false;
 if(a===e)return true;
 if(e.length<100||a.length<e.length*.85||a.length>e.length*1.15)return false;
 const n=24;
 if(!a.includes(e.slice(0,n))||!a.includes(e.slice(-n)))return false;
 let hits=0;
 for(let i=1;i<=3;i++){const pos=Math.floor((e.length-n)*i/4);if(a.includes(e.slice(pos,pos+n)))hits++;}
 return hits>=2;
}
function markedHandoffMatches(text,nonce,message){
 const v=String(text??'').replace(/[\s\u200b-\u200d\u2060\ufeff]/gu,'').replace(/\\(?=[\[\]])/g,'');
 const head='AC-HANDOFF-START:'+nonce,tail='AC-HANDOFF-END:'+nonce;
 const m=v.match(/AC-HANDOFF-(?:START|END):[a-f0-9-]{36}/gi)||[];
 if(m.length!==2||m[0]!==head||m[1]!==tail)return false;
 const a=v.indexOf(head)+head.length,z=v.indexOf(tail);
 return z>a&&/^\[*$/.test(v.slice(0,v.indexOf(head)))&&/^\]*$/.test(v.slice(z+tail.length))&&similarHandoffBody(v.slice(a,z).replace(/^\]+|\[+$/g,''),message);
}

 if(location.origin!=='https://chatgpt.com'||location.pathname!=='/')return 'navigated';
 const visible=e=>e.getClientRects().length>0;
 if(document.querySelector('[data-message-author-role="user"],[data-turn="user"],[data-testid="user-message"],[data-testid="user-message-bubble"],.user-message-bubble'))return 'user-turn';
 if([...document.querySelectorAll('button[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="生成を停止"],[role="alert"],[role="alertdialog"],[role="dialog"],[data-sonner-toast]')].some(visible))return 'busy-or-alert';
 const nodes=[...new Set(document.querySelectorAll('#prompt-textarea,#prompt-textarea [contenteditable="true"],#prompt-textarea textarea,[data-testid="prompt-textarea"],[data-testid="prompt-textarea"] [contenteditable="true"],[data-testid="prompt-textarea"] textarea'))].filter(e=>visible(e)&&(e.tagName==='TEXTAREA'||e.isContentEditable)&&!e.disabled&&!e.readOnly&&!e.closest('[inert],[aria-hidden="true"],[role="dialog"],[data-message-author-role]'));
 const editors=nodes.filter(e=>!nodes.some(x=>x!==e&&x.contains(e)));if(editors.length!==1)return 'unknown';
 const e=editors[0],norm=s=>String(s??'').replace(/\s+/gu,'');
 const wanted=norm('[[AC-HANDOFF-START:'+nonce+']]\n\n'+message+'\n\n[[AC-HANDOFF-END:'+nonce+']]'),actual=norm(e.tagName==='TEXTAREA'?e.value:e.innerText??e.textContent);
 return markedHandoffMatches(actual,nonce,message)&&(e.tagName==='TEXTAREA'||markedHandoffMatches(e.textContent,nonce,message))?'unchanged-draft':actual?'different-draft':'empty';
}
function sameHandoffHome(j,tab,jobs,lease){
 return owned(j,tab,lease)&&exclusiveHandoffTab(j,tab,jobs)&&route(tab.url).kind==='home'&&(!tab.pendingUrl||route(tab.pendingUrl).kind==='home');
}
async function autoRecover(j,jobs,reason){
 if(j.sendUncertainHold||j.cancelledHandoff||(await get()).paused)return false;
 const n=(j.recoveryCount||0)+1,delay=recoveryDelay(n);
 j.recoveryCount=n;j.waitTab=false;j.enabled=false;
 j.status='自動復旧処理中';await save(jobs,false);
 if(j.transition||queuedHandoff(j)){
  if(j.transition)await extendHandoffGap();
  const lease=await leaseFor(j),u=pinnedURL(j,lease,jobs),old=j.tabId;
  if(!j.handoffURLAcquired&&!j.handoffIsolatedRecovery&&(!handoffOwner(jobs)||handoffOwner(jobs)?.id===j.id))j.handoffLockAt=j.handoffLockAt||Date.now();
  let current;try{current=await chrome.tabs.get(old);}catch{}
  if(sameHandoffHome(j,current,jobs,lease)){
   // Keep the existing tab and lease. A pre-send failure does not justify a new tab.
   j.enabled=true;j.waitTab=false;j.next=Date.now()+Math.min(delay,60000);
   j.handoffStartedAt=Date.now();j.handoffDeadline=j.next+(j.transition==='await-url'?HANDOFF_URL_WAIT_MS:300000);
   if(j.transition==='await-url')j.handoffSentAt=lease.receipt?.at||j.handoffSentAt;
   if(j.transition==='new'&&!lease.receipt&&j.handoffAttemptPending){
    let draft='unknown';try{draft=(await boundedScript({target:{tabId:old},func:probeUnsentHandoff,args:[lease.message,j.handoffNonce]}))[0]?.result;}catch{}
    if(draft==='unchanged-draft')j.handoffAttemptPending=false;
   }
   j.status='同じタブで引き継ぎ再試行：'+reason;recordTiming(j,'handoff-same-tab-retry');await save(jobs,false);return true;
  }
  if(u){
   try{
    const t=await createJobTab(j,u);
    if(!Number.isInteger(t?.id))throw Error('tab ID');
    await chrome.storage.session.set({[leaseKey(j.id)]:{...lease,tabId:t.id,receipt:{...lease.receipt,observedURL:u}}});
    j.handoffPriorTabs=[...new Set([...(j.handoffPriorTabs||[]),old])];j.tabId=t.id;j.handoffTabId=t.id;
   }catch(e){/* keep the pinned URL; retry next cycle */}
   j.handoffIsolatedRecovery=true;j.handoffDeadline=Date.now()+delay+HANDOFF_URL_WAIT_MS;j.proofFirstAt=Date.now();j.proofReloaded=false;
   j.status='同じ正式URLを別タブで登録再確認：'+reason;
  }else{
   const known=[...new Set([...(j.handoffKnownUrls||[]),j.handoffCandidate].filter(Boolean))];
   clearTransition(j);j.tabId=null;j.handoffKnownUrls=known;j.handoffQueuedAt=Date.now();
   await dropLease(j);j.status='別の新規タブで引き継ぎ再試行：'+reason+'（重複の可能性あり）';
  }
 }else{j.tabId=null;j.status='自動再試行：'+reason+'（重複送信の可能性あり）';}
 j.enabled=true;j.next=Date.now()+delay;j.status+='／'+Math.round(delay/60000)+'分後・'+n+'回目';recordTiming(j,'auto-recovery');await save(jobs,false);return true;
}
async function restrictionHold(j,jobs,reason,result,phase,tab){
 const at=Date.now(),entry=restrictionRecord(j,result,phase,tab,at);
 const {restrictionHistory=[]}=await chrome.storage.local.get('restrictionHistory');
 j.lastRestriction=entry;j.restrictionCount=(j.restrictionCount||0)+1;
 j.enabled=true;j.waitTab=false;j.status=reason+'：30分後に再確認';
 recordTiming(j,'restriction-detected',at,null,null,{kind:entry.kind,text:entry.notice||restrictionType(entry.kind)});
 await chrome.storage.local.set({jobs,paused:true,pauseKind:'restriction',pauseReason:reason+'（検出元：'+entry.jobName+'）',restrictionCheckAt:at+RECOVERY_COOLDOWN,activeRestriction:entry,lastRestriction:entry,restrictionHistory:[...restrictionHistory,entry].slice(-100)});
}
function acquiredHandoffURL(j,tab,jobs,lease,now=Date.now()){
 if(now<firstURLCheckAt(j))return null;
 if(j.transition!=='await-url'||!owned(j,tab,lease)||!exclusiveHandoffTab(j,tab,jobs)||!receiptMatchesJob(j,lease.receipt))return null;
 if(tab.status!=='complete')return null;
 const u=chatURL(tab.url);if(!u||u===j.url||(tab.pendingUrl&&chatURL(tab.pendingUrl)!==u))return null;
 if((j.handoffKnownUrls||[]).includes(u)||jobs.some(x=>x.id!==j.id&&x.url===u))return null;
 const d=transitionDecision(j,tab,jobs,now,lease);
 return d.kind==='adopt'&&d.url===u?u:null;
}
async function tick(){if(running||pendingCommands>0)return;running=true;try{
 const s=await get();const now=Date.now();await schedulerStage(null,'実行確認');if(s.paused){if(s.pauseKind!=='restriction')return;if(!Number.isFinite(s.restrictionCheckAt)){await chrome.storage.local.set({restrictionCheckAt:now+RECOVERY_COOLDOWN});return;}if(now<s.restrictionCheckAt)return;resumeHeldJobs(s.jobs,now);await chrome.storage.local.set({jobs:s.jobs,paused:false,pauseKind:'',pauseReason:'',restrictionCheckAt:null,activeRestriction:null});return;}
 const first=handoffOwner(s.jobs);if(first&&!Number.isFinite(first.handoffLockAt)){first.handoffLockAt=Date.now();await save(s.jobs,false);}const order=[...s.jobs].sort((a,b)=>Number(b.id===first?.id)-Number(a.id===first?.id)||Number(handoffDue(b))-Number(handoffDue(a))||Number(responseWakeHints.has(b.tabId)||!!b.responsePending?.readyAt)-Number(responseWakeHints.has(a.tabId)||!!a.responsePending?.readyAt)||((a.next||0)-(b.next||0)));
 for(const j of order){if(pendingCommands>0)return;if((await get()).paused)return;if(pendingCommands>0)return;
  if(j.sendUncertainHold&&recoverRegularUncertain(j)){await save(s.jobs,false);}
  if(!j.enabled||j.cancelledHandoff||j.sendUncertainHold)continue;
  try{
  const owner=handoffOwner(s.jobs);
  // All message-writing jobs wait, including ordinary continuation sends. Other
  // post-click checks are read-only and may proceed. Keep due times unchanged.
  if(owner&&owner.id!==j.id&&j.transition!=='await-url'&&!j.responsePending){if(!(j.next>Date.now())||j.handoffHoldOwner&&j.handoffHoldOwner!==owner.id){holdHandoffWrite(j,{owner:owner.id,ownerName:owner.name||owner.id,reason:'別タスクの固有URL取得待ち'});await save(s.jobs,false);}continue;}
   if(releaseOwnerHold(j,owner)){j.status='引き継ぎ待ち解除：実行確認';await save(s.jobs,false);}
  if(j.transition==='new'&&(!Number.isFinite(j.handoffStartedAt)||handoffElapsed(j)>=HANDOFF_PREP_MAX_MS)){j.enabled=false;j.waitTab=false;j.status='引き継ぎ準備の期限超過：別タブで自動復旧';await save(s.jobs,false);continue;}
  if(j.transition==='await-url'&&Date.now()<firstURLCheckAt(j)){j.next=Math.max(j.next||0,firstURLCheckAt(j));continue;}
  // Migrate normal waits only, not recovery or restriction waits.
  if(!j.responseTimingV8){j.responseTimingV8=true;if(j.enabled&&!j.transition&&j.responsePending)j.next=Date.now();await save(s.jobs,false);}
  if(!j.responseTimingV7){j.responseTimingV7=true;if(j.enabled&&!j.transition&&j.adaptive!==false&&j.responsePending)j.next=Date.now();await save(s.jobs,false);}
  if(!j.responseTimingV6){j.responseTimingV6=true;if(j.responsePending&&j.enabled&&!j.transition){j.responsePending.submitted=locallySubmitted(j,j.responsePending);delete j.responsePending.idleCandidate;}await save(s.jobs,false);}
  if(!j.responseTimingV5){j.responseTimingV5=true;if(j.enabled&&!j.transition&&j.adaptive!==false&&(j.responsePending||Object.values(PRE_SEND_WAIT).some(v=>(j.status||'').startsWith(v))))j.next=Date.now();await save(s.jobs,false);}
  if(!j.responseTimingV4){j.responseTimingV4=true;if(j.enabled&&!j.transition&&j.responsePending){j.responsePending.submitted=locallySubmitted(j,j.responsePending);delete j.responsePending.idleCandidate;j.next=Date.now();}await save(s.jobs,false);}
  if(!j.responseTimingV3){j.responseTimingV3=true;if(j.adaptive!==false&&!j.transition&&!queuedHandoff(j)&&(j.responsePending||Object.values(PRE_SEND_WAIT).some(v=>(j.status||'').startsWith(v))))j.next=Date.now();await save(s.jobs,false);}
   if(!j.responseTimingV2){j.responseTimingV2=true;if(j.adaptive!==false&&!j.transition&&!queuedHandoff(j)&&/^(?:送信操作完了|回答中：延期|引き継ぎ先：回答完了後)/.test(j.status||''))j.next=Date.now();await save(s.jobs,false);}
  if(j.next>Date.now())continue;
  await schedulerStage(j,j.responsePending?'回答完了確認':j.transition?'引き継ぎ確認':'送信準備');
  if((queuedHandoff(j)||j.transition==='new')&&duplicateHandoff(s.jobs,j,j.id)){j.enabled=false;j.waitTab=false;j.status='別ジョブと同一の引き継ぎ指示：編集して確認してください';await save(s.jobs,false);continue;}
  if(queuedHandoff(j)){if(handoffDue(j))await startQueuedHandoff(j,s.jobs);continue;}
  let tab;try{if(j.tabId)tab=await chrome.tabs.get(j.tabId)}catch{}
  if(j.transition){
   if(!j.handoffDeadline)j.handoffDeadline=Date.now()+(j.transition==='await-url'?HANDOFF_URL_WAIT_MS:300000);
   if(j.transition==='await-url'&&!j.handoffIsolatedRecovery&&!j.handoffURLAcquired&&Number.isFinite(j.handoffSentAt)&&!j.handoffRetryAfter)j.handoffDeadline=Math.max(j.handoffDeadline,j.handoffSentAt+HANDOFF_ISOLATION_MS);
   const transitionLease=await leaseFor(j);
   if(owned(j,tab,transitionLease)&&exclusiveHandoffTab(j,tab,s.jobs)&&j.transition==='await-url'&&receiptMatchesJob(j,transitionLease.receipt))j.observedHandoffURL=chatURL(tab.url)||null;
   const acquired=acquiredHandoffURL(j,tab,s.jobs,transitionLease);
   if(acquired&&j.handoffURLAcquired!==acquired){
    // A dedicated conversation URL ends the shared-home draft exclusion. It is
    // not yet proof that the message is correct; registration remains separate.
    j.handoffURLAcquired=acquired;j.observedHandoffURL=acquired;delete j.handoffLockAt;
    j.handoffDeadline=Date.now()+PROOF_WAIT_MS;
    await chrome.storage.session.set({[leaseKey(j.id)]:{...transitionLease,receipt:{...transitionLease.receipt,observedURL:acquired}}});
    j.status='固有URL取得済み：他タスク再開・内容照合中';recordTiming(j,'handoff-url-acquired');await save(s.jobs,false);
    requestTick();
   }
   const d=transitionDecision(j,tab,s.jobs,Date.now(),transitionLease);
   if(d.kind==='wait'){j.next=Date.now()+60000;j.waitTab=true;j.status=d.reason;recordTiming(j,'handoff-wait');await save(s.jobs,false);continue;}
   if(d.kind==='manual'){j.enabled=false;j.waitTab=false;j.handoffCandidate=d.candidate||null;j.status=d.reason+'（引き継ぎを確認）';recordTiming(j,'handoff-manual');await save(s.jobs,false);continue;}
   if(d.kind==='verify'||d.kind==='adopt'){
    // Pin the new URL; check explicit warnings, not composer state or generation state.
    const candidate=chatURL(d.url);
    if(candidate){
     const lease=await leaseFor(j);
     if(!owned(j,tab,lease)||!receiptMatchesJob(j,lease.receipt)){j.enabled=false;j.waitTab=false;j.status='送信記録の照合失敗';await save(s.jobs,false);continue;}
     let proof='missing';
     try{proof=(await boundedScript({target:{tabId:tab.id},func:verifyHandoffProof,args:[candidate,j.handoffNonce,lease.message]}))[0]?.result||'missing';}catch{}
     // The unique newly assigned URL and this job's send receipt are sufficient
     // to switch the scheduled destination. Missing DOM evidence is not a
     // contradictory message and must not block continuation indefinitely.
     if(['mismatch','body-mismatch'].includes(proof)){
      j.enabled=false;j.waitTab=false;j.status='別タスクまたは本文不一致を検出：登録せず復旧';recordTiming(j,'handoff-proof-mismatch');await save(s.jobs,false);continue;
     }
     const latest=await chrome.tabs.get(tab.id),freshLease=await leaseFor(j);
     if(proof!=='wrong-page'&&acquiredHandoffURL(j,latest,s.jobs,freshLease)===candidate){
      if((await get()).paused)return;
      const verified=['matched','matched-body'].includes(proof);
      if(!verified)recordTiming(j,'handoff-url-only',Date.now(),null,null,{kind:'handoff-proof',text:proof});
      adoptVerifiedHandoff(j,latest,candidate);
      j.status=verified?'引き継ぎ先登録済み：初回の定期送信待ち':'新しい定期送信先を自動登録済み（専用タブ・送信記録・URL照合、本文表示未確認）';
      await save(s.jobs,false);await dropLease(j);requestTick();continue;
     }
     // Retry the metadata check without discarding a potentially valid chat.
     j.next=Date.now()+30000;j.waitTab=true;j.status='固有URLの再確認待ち';await save(s.jobs,false);continue;
    }
    // A home URL still cannot be adopted. Continue checking limits while waiting.
    let check;try{check=(await boundedScript({target:{tabId:tab.id},func:pageAction,args:['',d.url,null,false,true]}))[0]?.result;}catch{}
    const st=check?.status;
    if(check?.alertDiagnostic)recordTiming(j,st,Date.now(),null,null,check.alertDiagnostic);
    if(st==='limit'||st==='temporary-restriction'){await restrictionHold(j,s.jobs,'引き継ぎ送信後にサービス制限を検出',check,'引き継ぎ後の確認',tab);return;}
    const lease=await leaseFor(j);let draft='unknown';
    if(st==='verify-ready'&&sameHandoffHome(j,tab,s.jobs,lease)&&!lease.receipt?.observedURL){
     try{draft=(await boundedScript({target:{tabId:tab.id},func:probeUnsentHandoff,args:[lease.message,j.handoffNonce]}))[0]?.result||'unknown';}catch{}
    }
    if(draft==='unchanged-draft'||draft==='different-draft'){
     const fresh=await chrome.tabs.get(tab.id);
     if((await get()).paused)return;
     if(sameHandoffHome(j,fresh,s.jobs,lease)&&fresh.status==='complete'){
      const n=(j.handoffSameTabSends||0)+1;
      // First retry uses the explicit send button instead of repeating an ignored Enter.
      if(n<=3||Date.now()>=(j.handoffRetryAfter||Infinity)){
       j.handoffSameTabSends=n>3?1:n;j.handoffRetryAfter=0;
       j.status='引き継ぎ再送信中：正しい文章に上書きして送信';j.writeInFlight={at:Date.now(),kind:'handoff-retry'};recordTiming(j,'handoff-enter-unsent');await save(s.jobs,false);
       let fallback;try{fallback=(await writeScript({target:{tabId:fresh.id},func:pageAction,args:[lease.message,'https://chatgpt.com/',j.handoffNonce,true,false,1,true,false,j.id,'click',false,false]}))[0]?.result;}catch{quarantineSend(j,'引き継ぎ再送信結果不明：重複防止のため停止（手動確認）');await save(s.jobs,false);continue;}
       delete j.writeInFlight;
        if(fallback?.status==='limit'||fallback?.status==='temporary-restriction'){await restrictionHold(j,s.jobs,'引き継ぎ再試行中にサービス制限を検出',fallback,'引き継ぎ再試行',fresh);return;}
       if(fallback?.status==='handoff-clicked'&&receiptMatchesJob(j,fallback.receipt)){
        j.handoffSentAt=Date.now();await chrome.storage.session.set({[leaseKey(j.id)]:{...lease,receipt:{...fallback.receipt,at:j.handoffSentAt}}});
        j.handoffDeadline=Date.now()+HANDOFF_URL_WAIT_MS;j.status='同じタブで送信操作済み：10秒後に固有URL確認';recordTiming(j,'handoff-clicked');scheduleURLCheck(j);await save(s.jobs,false);await wakeForURLCheck(j);continue;
       }
       j.status='同じタブで再試行：'+(fallback?.status||'結果未確認');j.next=Date.now()+60000;j.waitTab=false;recordTiming(j,'handoff-same-tab-retry');await save(s.jobs,false);continue;
      }
      if(!j.handoffRetryAfter)j.handoffRetryAfter=Date.now()+RECOVERY_COOLDOWN;
      j.status='下書き残存：同じタブで再試行待ち';j.next=j.handoffRetryAfter;j.waitTab=false;await save(s.jobs,false);continue;
     }
    }
    j.status='送信操作済み：固有URL待ち（'+draft+'）';j.next=Date.now()+60000;j.waitTab=true;recordTiming(j,'handoff-url-check');await save(s.jobs,false);continue;
   }
  }else if(!tab||chatURL(tab.url)!==j.url){
   const tabs=await chrome.tabs.query({url:'https://chatgpt.com/*'});tab=matchingJobTab(j,tabs);if(!tab){tab=await createJobTab(j,j.url);j.tabId=tab.id;j.next=Date.now()+60000;j.waitTab=true;j.status='タブ準備中';recordTiming(j,'tab-created');await save(s.jobs,false);continue;}j.tabId=tab.id;
  }
  if(!j.transition&&chatURL(tab.url)===j.url)rememberJobWindow(j,tab);
  const loadingProbe=false;
  if(tab.status!=='complete'&&!loadingProbe){j.next=Date.now()+60000;j.waitTab=true;j.status='タブ読み込み中';recordTiming(j,'tab-loading');await save(s.jobs,false);continue;}
  if((await get()).paused)return;
  if(!exclusiveHandoffTab(j,tab,s.jobs)){j.enabled=false;j.status='別タスクの専用タブと重複：送信せず復旧';await save(s.jobs,false);continue;}
  if(!j.transition&&j.responsePending){
   if(j.responsePending.url!==j.url){delete j.responsePending;j.next=Date.now()+RESPONSE_POLL_MS;j.status='対象URL変更：計測終了';await save(s.jobs,false);continue;}
   // At the deadline skip response measurement; use the ordinary guarded send path.
   if(fallbackDue(j)){
    j.responsePending.interrupted=true;j.next=Date.now();
    j.status='定時送信：回答・前回送信結果の照合を省略';recordTiming(j,'fallback-send');await save(s.jobs,false);
   }else{
    let probe;try{probe=(await boundedScript({target:{tabId:tab.id},func:pageAction,args:['',j.url,null,false,true,0,false,false,null,'enter',true,true,Date.now()+READ_TIMEOUT_MS,{...j.responsePending.before,observedBusyAt:j.responsePending.lastBusyAt,submitted:locallySubmitted(j,j.responsePending)},j.responsePending.sentAt]}))[0]?.result;}catch(e){probe={status:String(e.message||e).includes('script-timeout')?'監視タイムアウト':'監視取得不可'};}
    if(probe?.status==='limit'||probe?.status==='temporary-restriction'){j.responsePending.interrupted=true;await restrictionHold(j,s.jobs,'回答監視中にサービス側の制限を検出',probe,'回答監視',tab);return;}
    if(probe?.status==='context'&&j.handoff?.trim()){enqueueHandoff(j);await save(s.jobs,false);continue;}
    const snapshot=stabilizeResponse(j,probe?.response);const obs=responseObservation(j,snapshot);
    if(obs.kind!=='complete'){
     j.next=nextResponseCheckAt(j,snapshot);const elapsed=Date.now()-j.responsePending.sentAt;
     j.status=(obs.kind==='busy'?'回答中：完了を監視':'定時送信まで監視（'+responseWaitReason(j,snapshot,probe?.status)+'）')+'／'+Math.round(elapsed/1000)+'秒';await save(s.jobs,false);continue;
    }
    j.next=j.adaptive===false?Math.max(Date.now(),(j.last||Date.now())+effectiveInterval(j)*60000):Date.now();
    j.status='回答完了確認：'+Math.round(obs.ms/1000)+'秒'+(obs.measured?'（観測値）':'（学習対象外）');await save(s.jobs,false);
   }
   if(owner&&owner.id!==j.id&&j.next<=Date.now()){holdHandoffWrite(j,{owner:owner.id,ownerName:owner.name||owner.id,reason:'別タスクの固有URL取得待ち'});await save(s.jobs,false);continue;}
    if(j.next>Date.now())continue;
   if((await get()).paused||pendingCommands>0)return;
  }
  if(!j.transition&&j.handoff?.trim()){
   let audit='unknown';try{audit=(await boundedScript({target:{tabId:tab.id},func:detectForeignHandoff,args:[j.url,j.handoff,s.jobs.filter(x=>x.id!==j.id&&x.handoff?.trim()).map(x=>x.handoff)]}))[0]?.result||'unknown';}catch{}
   if(audit==='foreign'){j.contaminatedUrls=[...new Set([...(j.contaminatedUrls||[]),j.url])];enqueueHandoff(j);j.status='別タスクの送信済み文章を検出：正しい指示で新規引き継ぎ';recordTiming(j,'foreign-handoff');await save(s.jobs,false);continue;}
   if(audit==='wrong-page'){j.enabled=false;j.status='対象URL変更：送信せず自動復旧';await save(s.jobs,false);continue;}
  }
  if(j.transition==='new'){const gate=await handoffWriteGate(j,s.jobs);if(!gate.ok){holdHandoffWrite(j,gate);await save(s.jobs,false);continue;}await extendHandoffGap();}
  j.waitTab=false;
  // Persist an in-flight stop marker before any click: after crashes, never retry blindly.
  if(j.transition==='new')j.handoffAttemptPending=true;
  j.enabled=false;j.status='送信処理中（中断時は手動確認）';recordTiming(j,'attempt');await save(s.jobs,false);const operationStarted=Date.now();
  const draftLease=j.transition==='new'?await leaseFor(j):null;
  try{tab=await chrome.tabs.get(tab.id);}catch{j.status='送信直前にタブが消失：自動復旧';await save(s.jobs,false);continue;}
  if(tab.status!=='complete'||!exclusiveHandoffTab(j,tab,s.jobs)){j.status='送信直前のタブ確認失敗：自動復旧';await save(s.jobs,false);continue;}
  if(j.transition==='new'&&(!owned(j,tab,draftLease)||!exclusiveHandoffTab(j,tab,s.jobs)||draftLease.receipt)){j.status='送信前のジョブ・タブ・指示照合失敗';await save(s.jobs,false);continue;}
  const allowPreparedDraft=owned(j,tab,draftLease)&&draftLease.preClickDraft===true;
  const overwriteAllowed=j.transition==='new'&&owned(j,tab,draftLease)&&draftLease.markerVersion===1&&!draftLease.receipt&&!j.handoffSubmitted&&route(tab.url).kind==='home'&&(!tab.pendingUrl||route(tab.pendingUrl).kind==='home');
  const allowOverwrite=overwriteAllowed||(!j.transition&&chatURL(tab.url)===j.url&&(!tab.pendingUrl||chatURL(tab.pendingUrl)===j.url));
  if(!allowOverwrite){j.status='対象タブ再照合失敗：入力せず復旧';await save(s.jobs,false);continue;}
  j.writeInFlight={at:Date.now(),kind:j.transition?'handoff':'regular'};await save(s.jobs,false);
  let result;try{result=(await writeScript({target:{tabId:tab.id},func:pageAction,args:[j.transition==='new'?draftLease.message:j.message,j.transition==='new'?'https://chatgpt.com/':j.url,j.transition==='new'?j.handoffNonce:null,allowPreparedDraft,false,draftLease?.markerVersion===1?1:0,allowOverwrite,loadingProbe,j.transition==='new'?j.id:null,'enter',false,!j.transition&&j.adaptive!==false]}))[0]?.result}catch(e){recordTiming(j,'script-error',Date.now(),Date.now()-operationStarted);if(!recoverRegularUncertain(j))quarantineSend(j,'送信操作の結果不明：重複防止のため停止（手動確認）');if(j.transition==='new')await extendHandoffGap();await save(s.jobs,false);continue;}
  delete j.writeInFlight;
  if(j.transition==='new')await extendHandoffGap();
  const st=result?.status;recordTiming(j,st,Date.now(),Date.now()-operationStarted,result?.inputDiagnostic,result?.alertDiagnostic);
  if(!j.transition&&st==='submitted'&&Number.isFinite(result.sentAt))noteNextSubmission(j,result.sentAt);
  if(st==='operation-expired'){if(!recoverRegularUncertain(j,Date.now(),'送信操作の期限超過'))quarantineSend(j,'送信操作の期限超過：手動確認');await save(s.jobs,false);continue;}
   if(st!=='network-error')j.networkChecks=0;
  if(j.transition==='new'&&result?.beforeSend===true)j.handoffAttemptPending=false;
  if(j.transition==='new'&&result?.beforeSend!==true&&!['handoff-enter','handoff-clicked','submitted','limit','temporary-restriction'].includes(st)){quarantineSend(j,'引き継ぎ送信結果未確認：手動でURL・送信状況を確認');await save(s.jobs,false);continue;}
  if(j.transition==='new'&&result?.beforeSend===true&&result.draftAttempted===true&&owned(j,tab,draftLease)){
   await chrome.storage.session.set({[leaseKey(j.id)]:{...draftLease,preClickDraft:true}});
  }
  if(st==='limit'||st==='temporary-restriction'){
   const reason=st==='limit'?'利用上限を検出':'一時的な読み込み制限を検出（適用範囲不明）';
   await restrictionHold(j,s.jobs,reason,result,j.transition?'引き継ぎ送信':'通常送信',tab);return;
  }
  if(st==='context'&&result?.beforeSend===true&&!j.transition&&j.handoff?.trim()){
   enqueueHandoff(j);await save(s.jobs,false);continue;
  }
  if((st==='handoff-enter'||st==='handoff-clicked')&&j.transition==='new'){
   const lease=await leaseFor(j),receipt=result?.receipt;
   if(!owned(j,tab,lease)||!receiptMatchesJob(j,receipt)||!sendInitiated(receipt)){j.enabled=false;j.waitTab=false;j.status='引き継ぎ送信操作の証跡不足：手動確認';await save(s.jobs,false);continue;}
   j.handoffSentAt=Date.now();await chrome.storage.session.set({[leaseKey(j.id)]:{...lease,preClickDraft:false,receipt:{...receipt,at:j.handoffSentAt}}});
   j.transition='await-url';j.handoffSubmitted=true;j.handoffDeadline=Date.now()+HANDOFF_URL_WAIT_MS;j.enabled=true;scheduleURLCheck(j);j.status='Enter操作済み：10秒後に固有URL確認（配信未確認）';await save(s.jobs,false);await wakeForURLCheck(j);continue;
  }
  if(['regular-enter-unconfirmed','send-uncertain'].includes(st)&&!j.transition){
   if(beginResponse(j,result,Date.now(),true)){j.enabled=true;j.waitTab=false;j.last=result.sentAt;j.status='送信結果未確認：再送信せず回答を監視';}
   else if(!recoverRegularUncertain(j))quarantineSend(j,'送信結果未確認：重複防止のため停止（手動確認）');
   await save(s.jobs,false);continue;
  }
  if(st==='submitted'){if(!j.transition&&j.responsePending){recordTiming(j,'response-unmeasured');delete j.responsePending;}delete j.blankReloadCount;delete j.blankReloadAt;if(result?.method==='enter')recordTiming(j,'regular-enter-submitted');if(!j.transition&&j.continuationPending){delete j.continuationPending;recordTiming(j,'continuation-submitted');}j.readyRetries=0;j.recoveryCount=0;j.enabled=true;j.last=result?.sentAt||Date.now();j.next=j.last+effectiveInterval(j)*60000;j.status='送信操作完了（応答・実作業は未検証）';if(!j.transition&&j.adaptive!==false&&beginResponse(j,result)){j.status='送信操作完了：回答完了を監視';}if(j.transition==='new'){
    const lease=await leaseFor(j);const receipt=result?.receipt;
    if(!owned(j,tab,lease)||!receiptMatchesJob(j,receipt)||receipt.reset!==true){j.enabled=false;j.waitTab=false;j.status='引き継ぎ送信の証跡不足：手動確認';await save(s.jobs,false);continue;}
    j.handoffSentAt=Date.now();await chrome.storage.session.set({[leaseKey(j.id)]:{...lease,preClickDraft:false,receipt:{...receipt,at:j.handoffSentAt}}});
    j.transition='await-url';j.handoffSubmitted=true;j.handoffDeadline=Date.now()+HANDOFF_URL_WAIT_MS;scheduleURLCheck(j);j.status='引き継ぎ送信操作完了：10秒後に固有URL確認';await wakeForURLCheck(j);
   }await save(s.jobs,false);continue;}
  if(j.transition==='new'&&result?.beforeSend===true&&['editor-input-unacknowledged','insert-empty','insert-uncertain','send-missing','send-disabled','draft','ambiguous-editor','send-ambiguous','network-error','wrong-page','handoff-target-mismatch'].includes(st)){if(await autoRecover(j,s.jobs,'新規タブ準備失敗：'+st))continue;}
  if((st==='handoff-loading'||st==='no-editor')&&j.transition==='new'&&result.beforeSend===true){j.enabled=true;j.waitTab=false;j.next=Date.now()+60000;j.status='引き継ぎ入力欄の準備待ち（未送信）';await save(s.jobs,false);continue;}
  if(st==='busy'){j.enabled=true;j.waitTab=false;j.next=Date.now()+(!j.transition&&j.adaptive!==false?ADAPTIVE_CHECK_MS:60000);if(j.transition==='new'&&!j.handoffSubmitted)j.handoffDeadline=j.next+300000;j.status=j.continuationPending?'引き継ぎ先：回答完了後に初回定期送信':'回答中：延期';await save(s.jobs,false);continue;}
  if(st==='delivery-timeout'||st==='delivery-retry-clicked'){
   j.recoveryCount=(j.recoveryCount||0)+1;j.enabled=true;j.waitTab=false;j.next=Date.now()+Math.max(effectiveInterval(j)*60000,recoveryDelay(j.recoveryCount));
   if(st==='delivery-timeout'){try{const fresh=await chrome.tabs.get(tab.id);if(!j.transition&&chatURL(fresh.url)===j.url&&(!fresh.pendingUrl||chatURL(fresh.pendingUrl)===j.url))await chrome.tabs.reload(tab.id);}catch{}j.status='配信タイムアウト：同じチャットを再読み込み・再確認待ち';}
   else j.status='配信タイムアウト：既存メッセージの再試行操作済み';
   if(j.transition==='new'){j.enabled=false;j.status='引き継ぎ配信タイムアウト：別タブ復旧';}
   await save(s.jobs,false);continue;
  }
  if(st==='network-error'){
    if(result?.beforeSend===true){j.networkChecks=(j.networkChecks||0)+1;if(j.networkChecks<=3){j.enabled=true;j.waitTab=false;j.next=Date.now()+Math.max(effectiveInterval(j),3*2**(j.networkChecks-1))*60000;if(j.transition==='new')j.handoffDeadline=j.next+300000;j.status='通信エラー：解消確認待ち（未送信・'+j.networkChecks+'/3）';await save(s.jobs,false);continue;}}
    j.enabled=false;j.waitTab=false;j.status=result?.beforeSend===true?'通信エラーが継続：手動確認':'通信エラー：送信結果不明・再送信禁止（手動確認）';await save(s.jobs,false);continue;
   }
   if(result?.beforeSend===true&&schedulePreSendWait(j,st,Date.now())){
     if(st==='draft'&&result?.inputDiagnostic?.reason)j.status+=' ／ '+result.inputDiagnostic.reason;
     if(st==='no-editor'&&blankTabReloadDue(j)){
      try{const fresh=await chrome.tabs.get(tab.id);
       if(!fresh.active&&fresh.status==='complete'&&chatURL(fresh.url)===j.url&&(!fresh.pendingUrl||chatURL(fresh.pendingUrl)===j.url)&&exclusiveHandoffTab(j,fresh,s.jobs)&&!(await get()).paused){
        j.blankReloadAt=Date.now();j.blankReloadCount=(j.blankReloadCount||0)+1;j.next=Date.now()+ADAPTIVE_CHECK_MS;j.waitTab=true;j.status='入力欄を取得できないため対象タブを再読み込み';await save(s.jobs,false);await chrome.tabs.reload(fresh.id);
       }
      }catch(e){j.status='入力欄未検出：再読み込み不可・再確認';}
     }
     await save(s.jobs,false);continue;
    }
  j.status='停止：'+({ 'no-editor':'入力欄が見つかりません', 'ambiguous-editor':'入力欄の候補が複数あります（誤送信防止）', 'draft':'下書きがあります', 'unknown-alert':'未確認の警告画面', 'wrong-page':'対象と異なるページ', 'insert-uncertain':'入力を確認できません', 'send-unavailable':'送信ボタンが利用できません', 'send-missing':'入力後8秒待っても送信ボタンを認識できません（下書きを確認）', 'send-disabled':'入力後8秒待っても送信ボタンが有効になりません（下書きを確認）', 'send-ambiguous':'送信ボタン候補が複数あります（誤送信防止）', 'send-uncertain':'送信結果を確認できません'}[st]||st||'unknown')+'（手動確認）';await save(s.jobs,false);
  }catch(e){j.enabled=false;j.waitTab=false;j.status='個別ジョブの処理失敗：手動確認';recordTiming(j,'script-error');await save(s.jobs,false);console.error('Job failed',e);}
  finally{if(!j.enabled&&!j.cancelledHandoff&&!j.sendUncertainHold&&!(await get()).paused){const reason=j.status||'処理失敗';if(j.transition||queuedHandoff(j))logHandoffFailure(j);await autoRecover(j,s.jobs,reason);}}
 }
 await save(s.jobs,false);
 const ownerAfter=handoffOwner(s.jobs);
 const ready=s.jobs.some(j=>j.enabled&&!j.cancelledHandoff&&(!ownerAfter||ownerAfter.id===j.id||j.responsePending||j.transition==='await-url')&&(j.next<=Date.now()||j.handoffHoldOwner&&!ownerAfter));
 if(!ready&&!responseWakeHints.size&&pendingCommands===0&&!ownerAfter&&!s.jobs.some(j=>j.enabled&&!j.transition&&j.adaptive!==false&&j.next-Date.now()<15000))try{await schedulerStage(null,'旧チャット整理');await archiveOldChat(s.jobs);}catch(e){console.warn('Archive cleanup:',e);}
 }finally{running=false;await schedulerStage(null,'待機');}}
function requestTick(){
 if(pendingTick)return;
 pendingTick=true;
 serialized(async()=>{pendingTick=false;try{await tick();}finally{await armDueTimer();}}).catch(console.error);
}
chrome.tabs.onUpdated.addListener((id,change)=>{if(change.status!=='complete'&&!change.url)return;serialized(async()=>{const s=await get();if(s.paused)return;let changed=false;for(const j of s.jobs){if(j.enabled&&j.tabId===id&&(j.waitTab||j.transition==='await-url'||j.transition==='new')){j.next=Math.max(Date.now(),firstURLCheckAt(j));j.waitTab=false;changed=true;}}if(changed){await save(s.jobs,false);requestTick();}}).catch(console.error);});
// Activation alone is not invalidation. Before sending, prevent draft replacement in a viewed tab.
chrome.tabs.onActivated.addListener(({tabId})=>{viewedTabs.add(tabId);serialized(async()=>{const s=await get();let changed=false;for(const j of s.jobs){if(j.transition==='new'&&j.tabId===tabId&&!j.handoffInteracted){j.handoffInteracted=true;changed=true;}}if(changed)await save(s.jobs,false);}).catch(console.error);});
chrome.tabs.onRemoved.addListener(id=>invalidTabs.add(id));
chrome.tabs.onAttached.addListener((id,info)=>{serialized(async()=>{const s=await get();let changed=false;let tab;try{tab=await chrome.tabs.get(id);}catch{return;}for(const j of s.jobs){if((j.tabId===id||j.sourceTabId===id)&&!j.transition&&chatURL(tab.url)===j.url){rememberJobWindow(j,tab);changed=true;}}if(changed)await save(s.jobs,false);}).catch(console.error);});
chrome.tabs.onReplaced.addListener((added,removed)=>{invalidTabs.add(removed);invalidTabs.add(added);});
// Old-version transition metadata is not sufficient proof of tab ownership.
async function quarantineLegacy(){
 const s=await get();let migrated=false;
 // Migrate only the old locked cancellation status; keep explicit stops in the new version.
 for(const j of s.jobs){if(legacyCancelled(j)){resumeCancelled(j);migrated=true;}}
 if(migrated){await save(s.jobs,false);for(const j of s.jobs){if(j.status?.startsWith('取消状態を解除：')){try{await dropLease(j);}catch(e){console.warn('Lease cleanup',e);}}}}
 // Even a paused browser must quarantine an interrupted write before a later resume.
 for(const j of s.jobs){if(j.writeInFlight){if(!recoverRegularUncertain(j,Date.now(),'前回の送信処理が中断'))quarantineSend(j,'前回の送信処理が中断：重複防止のため停止（手動確認）');await save(s.jobs,false);}}
 if(s.paused)return;
 for(const j of s.jobs){
   if(j.sendUncertainHold||j.cancelledHandoff||(!j.enabled&&/^(?:手動停止|引き継ぎを取り消しました|引き継ぎ取消|対象URL変更)/.test(j.status||'')))continue;
  if(j.transition&&!leaseMatchesJob(j,await leaseFor(j))){await autoRecover(j,s.jobs,'再起動後の引き継ぎ復旧');continue;}
  if(j.enabled&&j.transition==='await-url'){scheduleURLCheck(j);await save(s.jobs,false);await wakeForURLCheck(j);}
  if(j.enabled&&!j.transition&&!queuedHandoff(j)&&/^(?:送信ボタン準備待ち|送信ボタン無効)/.test(j.status||'')){j.next=Date.now();await save(s.jobs,false);}
   if(j.enabled&&!j.transition&&j.responsePending){j.responsePending.interrupted=true;delete j.responsePending.idleCandidate;j.next=Date.now();await save(s.jobs,false);}
  if(!j.enabled&&/^(?:停止：|送信処理中|専用タブ作成中|操作失敗|自動復旧処理中|個別ジョブの処理失敗|引き継ぎ先の|引き継ぎ送信|送信結果未確認|通信エラー|対象外のChatGPTページ|旧版または再起動後|引き継ぎ準備が)/.test(j.status||''))await autoRecover(j,s.jobs,j.status);
 }
}
serialized(quarantineLegacy).then(requestTick).catch(console.error);
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='tick'||a.name==='handoff-wake'||a.name.startsWith('handoff-url-wake:'))requestTick()});
chrome.runtime.onMessage.addListener((m,sender,respond)=>{
 if(sender.id!==chrome.runtime.id||!m)return;
 if(m.type==='response-ready'){
  if(sender.frameId!==0||!Number.isInteger(sender.tab?.id)||!Number.isFinite(m.sentAt)||!Number.isFinite(m.readyAt)||m.readyAt<m.sentAt||m.readyAt>Date.now()||Date.now()-m.readyAt>120000)return;
  responseWakeHints.add(sender.tab.id);
  serialized(async()=>{
   const s=await get();if(s.paused)return;
   const j=s.jobs.find(x=>x.enabled&&!x.transition&&x.tabId===sender.tab.id&&x.url===chatURL(sender.tab.url)&&x.url===chatURL(m.url)&&x.responsePending?.sentAt===m.sentAt);
   if(!j||j.adaptive===false)return;
   const q=j.responsePending;
   if(Number.isFinite(m.lastBusyAt)&&m.lastBusyAt>=q.sentAt&&m.lastBusyAt<=m.readyAt)q.lastBusyAt=Math.max(q.lastBusyAt??q.sentAt,m.lastBusyAt);
   if(typeof m.assistantKey==='string'){q.readyAt=m.readyAt;q.readyAssistantKey=m.assistantKey;}
   j.next=Date.now();await save(s.jobs,false);requestTick();
  }).then(()=>respond({ok:true}),()=>respond({ok:false})).finally(()=>responseWakeHints.delete(sender.tab.id));return true;
 }
 if(m.type!=='job-command')return;
 // Pause can be written immediately, even while another job is in progress.
 if(m.action==='pause'){chrome.storage.local.set({paused:true,pauseKind:'manual',pauseReason:'手動で全停止',restrictionCheckAt:null,activeRestriction:null}).then(()=>respond({ok:true}),e=>respond({error:String(e)}));return true;}
 pendingCommands++;
 serialized(async()=>{
  const s=await get();const j=s.jobs.find(x=>x.id===m.id);
  let kick=false;
  if(m.action==='add'){
   const x=m.job;const url=chatURL(x?.url);
   if(!url||!Number.isInteger(x.interval)||x.interval<1||!x.message?.trim())throw Error('入力内容を確認してください');
   if(s.jobs.some(y=>y.url===url))throw Error('このチャットは登録済みです');
   if(duplicateHandoff(s.jobs,x,null))throw Error('別ジョブと同一の引き継ぎ指示です。対象ごとの文章を指定してください');
   const job={id:crypto.randomUUID(),name:x.name||url,url,interval:x.interval,message:x.message,handoff:x.handoff||'',enabled:true,next:Date.now()+(m.immediate?0:x.interval*60000),status:m.immediate?'初回実行待ち':'登録済み'};
   const {sourceChat}=await chrome.storage.local.get('sourceChat');if(sourceChat?.url===url)job.sourceTabId=sourceChat.tabId;if(Number.isInteger(x.sourceTabId))job.sourceTabId=x.sourceTabId;
   const source=matchingJobTab(job,await chrome.tabs.query({url:'https://chatgpt.com/*'}));if(source){job.sourceTabId=source.id;job.tabId=source.id;rememberJobWindow(job,source);}
   s.jobs.push(job);kick=!!m.immediate;
  }else if(m.action==='resume-all'){
   if(m.reviewed!==true)throw Error('制限解除を確認してください');
   if(s.paused&&s.pauseKind==='restriction')resumeHeldJobs(s.jobs,Date.now());
   await chrome.storage.local.set({jobs:s.jobs,paused:false,pauseKind:'',pauseReason:'',restrictionCheckAt:null,activeRestriction:null});await ensureAlarm();requestTick();return {ok:true};}
  else if(!j)throw Error('ジョブが見つかりません');
  else if(m.action==='open-job-chat'){
   const u=chatURL(m.url||j.url);if(!u||!(u===j.url||(j.chatHistory||[]).some(h=>h.url===u)))throw Error('登録済みのチャットではありません');
   const tabs=await chrome.tabs.query({url:'https://chatgpt.com/*'});const target=u===j.url?matchingJobTab(j,tabs):tabs.find(t=>chatURL(t.url)===u&&t.windowId===j.windowId)||tabs.find(t=>chatURL(t.url)===u);
   const tab=target||await createJobTab(j,u,true,u===j.url);if(u===j.url){j.sourceTabId=tab.id;rememberJobWindow(j,tab);}
   await chrome.windows.update(tab.windowId,{focused:true});await chrome.tabs.update(tab.id,{active:true});
  }
  else if(m.action==='delete'){if(j.transition)await extendHandoffGap();await dropLease(j);s.jobs=s.jobs.filter(x=>x.id!==j.id);}
  else if(m.action==='toggle'||m.action==='set-enabled'){
   const desired=m.action==='set-enabled'?m.enabled:!j.enabled;
   if(desired&&j.sendUncertainHold){if(m.reviewed!==true)throw Error('送信済みか確認してから再開してください');delete j.sendUncertainHold;}
   if(typeof desired!=='boolean')throw Error('稼働状態が不正です');
   // Explicit desired state makes repeated resume/stop commands idempotent.
   if(desired===j.enabled&&!j.cancelledHandoff)return {ok:true};
   if(desired&&!j.enabled&&j.cancelledHandoff){resumeCancelled(j);await dropLease(j);kick=true;}
   else if(desired&&!j.enabled&&j.transition){
    let tab;try{tab=await chrome.tabs.get(j.handoffTabId)}catch{}
    try{Object.assign(j,planHandoffResume(j,tab,s.jobs,await leaseFor(j),Date.now()));}catch(e){if(!await autoRecover(j,s.jobs,'再開時の引き継ぎ確認失敗')){j.enabled=true;j.next=Date.now();j.status='全体停止解除後に復旧を再試行';}}
    recordTiming(j,'resume');kick=true;
   }else{j.enabled=desired;recordTiming(j,j.enabled?'resume':'stop');if(j.enabled){j.readyRetries=0;j.networkChecks=0;j.next=Date.now();j.status='手動再開：実行待ち';kick=true;}else{delete j.handoffLockAt;j.status='手動停止';kick=true;}}
  }
  else if(m.action==='cancel-handoff'){
   if(!j.transition&&!queuedHandoff(j))throw Error('引き継ぎ中ではありません');
   let handoffTab;try{if(j.handoffTabId)handoffTab=await chrome.tabs.get(j.handoffTabId);}catch{}
   const uncertain=handoffMayHaveSent(j,await leaseFor(j),handoffTab);
   const candidate=chatURL(handoffTab?.url);
   await extendHandoffGap();recordTiming(j,'handoff-cancel',Date.now(),handoffElapsed(j));endHandoff(j,uncertain,candidate&&candidate!==j.url?candidate:null);
   await save(s.jobs,false);await dropLease(j);
  }
  else if(m.action==='confirm-handoff'){
   if(m.reviewed!==true)throw Error('引き継ぎ先の作業が正しいことを確認してください');
   let tab;try{tab=await chrome.tabs.get(j.handoffTabId)}catch{}
   const u=recoveryURL(j,tab,s.jobs);
   if(!u||u!==chatURL(m.url))throw Error('引き継ぎ先のURLが未確定または変更されています。再確認してください');
   const lease=await leaseFor(j);
   if(!owned(j,tab,lease)||!exclusiveHandoffTab(j,tab,s.jobs)||!receiptMatchesJob(j,lease.receipt)||j.handoffURLAcquired!==u)throw Error('専用タブ・送信操作・取得済みURLを確認できません');
   let proof='missing';try{proof=(await boundedScript({target:{tabId:tab.id},func:verifyHandoffProof,args:[u,j.handoffNonce,j.handoff]}))[0]?.result;}catch{}
   if(['mismatch','body-mismatch','wrong-page'].includes(proof))throw Error('別タスクの文章またはURLの不一致を検出しました');
   // Explicit user review is accepted only for the already owned, acquired URL.
   if(!['matched','matched-body'].includes(proof))recordTiming(j,'handoff-user-reviewed');
   recordTiming(j,'handoff-confirm',Date.now(),handoffElapsed(j));delete j.sendUncertainHold;delete j.writeInFlight;adoptVerifiedHandoff(j,tab,u);
   await chrome.storage.local.set({jobs:s.jobs});await dropLease(j);await ensureAlarm();requestTick();return {ok:true};
  }
  else if(m.action==='archive-retry'){
   const u=chatURL(m.url);if(!archiveEligible(j,u,s.jobs))throw Error('整理対象の旧チャットではありません');
   const h=j.chatHistory.find(x=>x.url===u);if(!archiveRetryable(h))throw Error('操作済みまたは結果不明のため自動再試行できません');
   resetArchiveAttempt(h);kick=true;
  }
  else if(m.action==='archive-confirmed'){
   const u=chatURL(m.url);if(m.reviewed!==true||!archiveEligible(j,u,s.jobs))throw Error('整理対象の旧チャットではありません');
   j.chatHistory.find(x=>x.url===u).archivedAt=Date.now();
   await save(s.jobs,false);
   // The user has archived the exact chat manually. Close only matching inactive tabs.
   try{for(const t of await chrome.tabs.query({url:'https://chatgpt.com/*'})){if(t.active||chatURL(t.url)!==u||s.jobs.some(x=>x.tabId===t.id||x.handoffTabId===t.id))continue;try{const fresh=await chrome.tabs.get(t.id);if(!fresh.active&&chatURL(fresh.url)===u&&(!fresh.pendingUrl||chatURL(fresh.pendingUrl)===u))await chrome.tabs.remove(t.id);}catch{}}}catch{}
   return {ok:true};
  }
  else if(m.action==='edit'){
   const x=m.job;const url=chatURL(x?.url);
   if(!url||typeof x.name!=='string'||!x.name.trim()||!Number.isInteger(x.interval)||x.interval<1||typeof x.message!=='string'||!x.message.trim()||typeof x.handoff!=='string')throw Error('編集内容を確認してください');
   if(j.url!==m.expectedUrl)throw Error('編集中に対象URLが変更されました。編集を開き直してください');
   if(s.jobs.some(y=>y.id!==j.id&&y.url===url))throw Error('このチャットは別のジョブに登録済みです');
   if(j.transition||queuedHandoff(j))throw Error('新規チャットへの移行中または順番待ちです。移行を確認・取り消してから編集してください');
   if(duplicateHandoff(s.jobs,x,j.id))throw Error('別ジョブと同一の引き継ぎ指示です。対象ごとの文章を指定してください');
   const urlChanged=j.url!==url,intervalChanged=j.interval!==x.interval,messageChanged=j.message!==x.message.trim();
   Object.assign(j,{name:x.name.trim(),url,interval:x.interval,message:x.message.trim(),handoff:x.handoff.trim()});
   if(urlChanged||messageChanged)resetTiming(j,true);recordTiming(j,'settings');if(intervalChanged)j.next=Date.now()+(j.adaptive===false?effectiveInterval(j)*60000:RESPONSE_POLL_MS);
   if(urlChanged){delete j.handoffHoldOwner;delete j.lastResponseCompletion;delete j.responsePending;delete j.continuationPending;delete j.windowId;delete j.sourceTabId;if(j.cancelledHandoff){delete j.cancelledHandoff;}else delete j.chatHistory;j.enabled=false;j.tabId=null;j.waitTab=false;j.readyRetries=0;j.last=null;j.next=Date.now()+effectiveInterval(j)*60000;j.status='対象URL変更：手動確認後に再開';}
  }
  else if(m.action==='interval'){if(!Number.isInteger(m.interval)||m.interval<1)throw Error('1分以上の整数を指定してください');j.interval=m.interval;recordTiming(j,'settings');j.next=Date.now()+(j.adaptive===false?effectiveInterval(j)*60000:RESPONSE_POLL_MS);}
  else if(m.action==='adaptive'){if(j.transition)throw Error('移行中は変更できません');j.adaptive=m.enabled===true;recordTiming(j,j.adaptive?'adaptive-on':'adaptive-off');if(j.responsePending){j.next=Date.now()+RESPONSE_POLL_MS;}else j.next=j.adaptive?Date.now():Math.max(Date.now(),(j.last||Date.now())+effectiveInterval(j)*60000);kick=true;}
  else if(m.action==='start-handoff'){
   if(j.sendUncertainHold)throw Error('送信状況を確認し再開してから引き継ぎを開始してください');
   if(s.paused)throw Error('全体停止中または制限再確認待ちです');
   if(!j.handoff?.trim())throw Error('引き継ぎ指示が空欄です');
   if(duplicateHandoff(s.jobs,j,j.id))throw Error('別ジョブと同一の引き継ぎ指示です');
   if(j.cancelledHandoff){resumeCancelled(j);await dropLease(j);}
   else if(!j.transition&&!queuedHandoff(j)){enqueueHandoff(j);}
   j.enabled=true;j.next=Date.now();j.readyRetries=0;j.waitTab=false;
   j.status=j.transition==='await-url'?'既存の引き継ぎ先を確認予定（再送信なし）':j.transition==='new'?'既存の専用タブを確認予定':'新規チャット引き継ぎ開始待ち';
   recordTiming(j,'manual-run');kick=true;
  }
  else if(m.action==='now'){
   if(j.sendUncertainHold)throw Error('送信状況を確認し再開してください');
   if(s.paused)throw Error('全体停止中または制限再確認待ちです');
   if(j.cancelledHandoff){resumeCancelled(j);await dropLease(j);}else if(!j.enabled)throw Error('停止中です');
   recordTiming(j,'manual-run');j.next=Date.now();j.readyRetries=0;j.waitTab=false;
   j.status=j.transition==='await-url'?'新規URL確認を実行予定':queuedHandoff(j)||j.transition==='new'?'引き継ぎ実行予定':'手動実行待ち';kick=true;
  }
  else throw Error('未対応の操作');
  await chrome.storage.local.set({jobs:s.jobs});
  await ensureAlarm();if(kick)requestTick();
  return {ok:true};
 }).then(respond,e=>respond({error:e.message||String(e)})).finally(()=>{pendingCommands=Math.max(0,pendingCommands-1);if(pendingCommands===0)requestTick();});return true;
});
