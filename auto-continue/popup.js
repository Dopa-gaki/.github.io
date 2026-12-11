const $=id=>document.getElementById(id);
const get=async()=>({jobs:[],paused:false,...await chrome.storage.local.get(['jobs','paused','pauseReason','pauseKind','restrictionCheckAt','schedulerStage','activeRestriction','lastRestriction','restrictionHistory'])});
const fields=['name','url','interval','message','handoff','immediate'];
const defaults={name:'',url:'',interval:'30',message:'続けて',handoff:'',immediate:true};
const chatURL=u=>{try{const p=new URL(u);return p.origin==='https://chatgpt.com'&&/^\/c\/[a-z0-9-]+\/?$/i.test(p.pathname)?p.origin+p.pathname.replace(/\/$/,''):null}catch{return null}};
function isHome(u){try{const p=new URL(u);return p.origin==='https://chatgpt.com'&&p.pathname==='/';}catch{return false}}
function readDraft(){return Object.fromEntries(fields.map(k=>[k,k==='immediate'?$(k).checked:$(k).value]));}
function setDraft(d){for(const k of fields){if(k==='immediate')$(k).checked=d[k]??defaults[k];else $(k).value=d[k]??defaults[k];}}
let boundUrl=null;
const persist=()=>chrome.storage.local.set({formDraft:{...readDraft(),boundUrl}});
function bindTarget(url,title=''){if(boundUrl&&boundUrl!==url){$('handoff').value='';$('message').value=defaults.message;$('name').value=title;}else if(title&&!$('name').value)$('name').value=title;boundUrl=url;}
const pendingUI=new Map();
const actionLabels={'set-enabled':'稼働状態変更','now':'今すぐ実行','start-handoff':'引き継ぎ開始','open-job-chat':'チャットを開く','adaptive':'自動調整変更','pause':'全停止','resume-all':'全体再開','delete':'削除','add':'登録','cancel-handoff':'引き継ぎ取消','confirm-handoff':'URL登録','archive-retry':'旧チャット整理','archive-confirmed':'旧チャット整理'};
function renderPending(){
 const list=[...pendingUI.values()];
 $('commandStatus').textContent=list.length?list.map(x=>x.label+'：受付済み・処理待ち（'+Math.floor((Date.now()-x.at)/1000)+'秒）').join(' ／ '):'';
 // Controls outside job cards are kept usable; deduplication is per target.
}
async function command(action,extra={}){
 const key=action==='pause'?'global-pause':extra.id||'global:'+action;
 if(pendingUI.has(key))return false;
 const name=dashboardState?.jobs?.find(j=>j.id===extra.id)?.name;
 const label=(name?name+'：':'')+(action==='set-enabled'?(extra.enabled?'再開':'停止'):(actionLabels[action]||action));
 pendingUI.set(key,{label,at:Date.now()});renderPending();
 const card=extra.id?[...$('jobs').querySelectorAll('article')].find(e=>e.dataset.jobId===extra.id):null;
 if(card)for(const btn of card.querySelectorAll('button[data-command]'))btn.disabled=true;
 try{
  const r=await chrome.runtime.sendMessage({type:'job-command',action,...extra});
  if(!r?.ok)throw Error(r?.error||'操作結果を確認できません');
  $('error').textContent='';$('lastCommand').textContent=label+'：完了 '+new Date().toLocaleTimeString();return true;
 }catch(e){$('error').textContent=label+'：'+e.message;return false;}
 finally{pendingUI.delete(key);renderPending();await render();}
}
let dashboardState=null;
function renderHandoffOverview(s=dashboardState,now=Date.now()){
 if(!s)return null;
 const d=handoffDashboard(s,now),name=j=>j.name||j.id,set=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v;};
 set('handoffCurrent',d.owner?'引き継ぎ担当：'+name(d.owner):'現在の引き継ぎ担当：なし');
 set('handoffPhase',d.phase+(d.remaining>0&&!s.paused?' ／ 残り約 '+d.remaining+' 秒':''));
 const j=d.owner;
 set('handoffDetails',j?[j.status,Number.isInteger(j.handoffTabId)?'タブID '+j.handoffTabId:''].filter(Boolean).join(' ／ '):'');
 set('handoffWaiting','引き継ぎ待ち：'+(d.waiting.map(name).join('、')||'なし'));
 set('handoffVerifying','URL・内容照合中：'+(d.verifying.map(name).join('、')||'なし'));
 set('handoffHeld','他タスク送信保留：'+(d.held.map(name).join('、')||'なし'));
 return d;
}
let pointerInJobs=false,renderDeferred=false,renderGeneration=0;
$('jobs').addEventListener('pointerdown',()=>{pointerInJobs=true;});
function finishPointer(){pointerInJobs=false;if(renderDeferred){renderDeferred=false;setTimeout(()=>render(),0);}}
window.addEventListener('pointerup',finishPointer);window.addEventListener('pointercancel',finishPointer);window.addEventListener('blur',finishPointer);
function renderRestrictionInfo(s){
 const el=$('restrictionInfo'),r=s.paused&&s.pauseKind==='restriction'?s.activeRestriction:null,last=s.lastRestriction;
 el.replaceChildren();
 const line=document.createElement('div');line.textContent=r?'今回の制限検出元：'+restrictionLabel(r):s.paused&&s.pauseKind==='restriction'?'今回の制限検出元：不明（旧版の記録）':last?'直近の制限：'+restrictionLabel(last):'制限検出記録なし';el.append(line);
 if(r?.notice||(!r&&last?.notice)){const n=document.createElement('small');n.textContent=(r||last).notice;el.append(n);}
 const history=Array.isArray(s.restrictionHistory)?s.restrictionHistory:[];
 const d=$('restrictionHistory');const open=d.open;d.replaceChildren();const heading=document.createElement('summary');heading.textContent='制限検出履歴（'+history.length+'件）';d.append(heading);
 for(const e of history.slice().reverse()){const row=document.createElement('div');row.textContent=restrictionLabel(e)+(e.notice?' ／ '+e.notice:'');d.append(row);}d.open=open;
}
async function render(){if(pointerInJobs){renderDeferred=true;return;}const generation=++renderGeneration;const s=await get();if(generation!==renderGeneration)return;if(pointerInJobs){renderDeferred=true;return;}dashboardState=s;const d=renderHandoffOverview(s);$('global').textContent=s.paused?(s.pauseKind==='restriction'?'制限再確認待ち（'+(s.restrictionCheckAt?new Date(s.restrictionCheckAt).toLocaleString():'時刻設定待ち')+'）':'全体停止中')+(s.pauseReason?'：'+s.pauseReason:''):'全体稼働可能';renderRestrictionInfo(s);const openLogs=new Set([...$('jobs').querySelectorAll('details[open]')].map(e=>e.dataset.id));$('jobs').replaceChildren();if(!s.jobs.length){$('jobs').textContent='まだ登録されていません。';return;}for(const j of s.jobs){const a=document.createElement('article');a.dataset.jobId=j.id;const processing=!j.enabled&&!j.cancelledHandoff&&/^(?:送信処理中|専用タブ作成中|自動復旧処理中|引き継ぎ再送信中)/.test(j.status||'');const runningJob=j.enabled||processing;if(pendingUI.has(j.id)){const w=document.createElement('small');w.textContent=pendingUI.get(j.id).label+'：操作待ち';a.append(w);}if(d.owner?.id===j.id)a.classList.add('job-handoff-current');const warnings=jobWarnings(j,s);const title=document.createElement('b');if(warnings.length){a.classList.add('job-warning');title.title=warnings.join('／');}title.textContent=(d.owner?.id===j.id?'【引き継ぎ担当】':'')+(warnings.length?'⚠️ ':'')+j.name+' ／ '+(j.adaptive===false?effectiveInterval(j)+'分（固定）':'自動・回答完了後に送信');a.append(title);if(j.lastRestriction){const r=document.createElement('small');r.textContent='このタスクの制限検出：'+(j.restrictionCount||1)+'回 ／ 最終 '+restrictionLabel(j.lastRestriction);a.append(r);}if(warnings.length){const w=document.createElement('div');w.className='warning-reason';w.textContent='要確認：'+warnings.join('／');a.append(w);}for(const t of [j.url,j.handoff?.trim()?'引き継ぎ指示：'+j.handoff.trim().replace(/\s+/gu,' ').slice(0,120)+(j.handoff.trim().length>120?'…':''):'引き継ぎ指示なし',Number.isFinite(j.handoffQueuedAt)&&!j.transition&&j.enabled?'引き継ぎ開始待ち（新規書き込みは1件ずつ）': '',j.transition?'引き継ぎ段階：'+(j.transition==='new'?'送信前・未確認':'送信操作後・URL確認'):'',j.recoveryCount?'自動復旧：'+j.recoveryCount+'回':'',j.continuationPending?'引き継ぎ後の初回定期送信：未完了':'',j.observedHandoffURL?'取得済み引き継ぎ先URL（未登録）：'+j.observedHandoffURL:'',j.handoffCandidate?'新規URL候補：'+j.handoffCandidate:'',j.cancelledHandoff?.candidate?'取消時のURL候補（要確認）：'+j.cancelledHandoff.candidate:'',j.status||'', j.last?'前回送信操作 '+new Date(j.last).toLocaleString():'未送信',j.tabId?'対象タブ ID: '+j.tabId:'対象タブ未確定',Number.isInteger(j.windowId)?'対象ウィンドウ ID: '+j.windowId:'']){if(!t)continue;const x=document.createElement('small');x.textContent=t;a.append(x)}
const dueLabel=document.createElement('small');dueLabel.dataset.dueJob=j.id;dueLabel.textContent=j.enabled?nextCheckLabel(j,s):processing?'処理中（停止状態ではありません）':'停止中';a.append(dueLabel);
const log=j.timing?.log||[];const details=document.createElement('details');details.dataset.id=j.id;details.open=openLogs.has(j.id);const summary=document.createElement('summary');const stats=responseStats(j),fmt=ms=>ms==null?'未計測':Math.round(ms/1000)+'秒';summary.textContent='実行ログ '+log.length+'件・回答計測 '+stats.count+'件';const statsLine=document.createElement('small');statsLine.textContent='回答時間（観測上限）：中央値 '+fmt(stats.median)+'／P90 '+fmt(stats.p90)+'／P95 '+fmt(stats.p95);details.append(summary,statsLine);if(j.timing?.lastCycle){const c=j.timing.lastCycle,x=document.createElement('small');x.textContent='直近周期：回答 '+fmt(c.responseMs)+'／完了後 '+fmt(c.waitMs)+'／全体 '+fmt(c.cycleMs)+(c.measured?'':'（参考値）');details.append(x);}for(const e of log.slice(-12).reverse()){const x=document.createElement('small');x.textContent=new Date(e.at).toLocaleString()+' ／ '+e.event+' ／ '+e.before+'→'+e.after+'分'+(e.event==='response-complete'?' ／ 回答時間 '+Math.round((e.responseDurationMs??e.operationMs)/1000)+'秒':e.elapsedSec===null?'':' ／ 前回送信から '+e.elapsedSec+'秒')+(Number.isFinite(e.handoffQueueMs)?' ／ 順番待ち '+Math.round(e.handoffQueueMs/1000)+'秒':'')+(Number.isFinite(e.handoffDurationMs)?' ／ 移行 '+Math.round(e.handoffDurationMs/1000)+'秒':'')+(e.inputDiagnostic?' ／ 入力確認 '+e.inputDiagnostic.stage+'/'+e.inputDiagnostic.reason+'（予定 '+(e.inputDiagnostic.expected??'?')+'字／観測 '+(e.inputDiagnostic.observed??'?')+'字）':'')+(e.alertDiagnostic?' ／ 警告 '+e.alertDiagnostic.kind+'：'+e.alertDiagnostic.text:'');details.append(x);}a.append(details);
const history=Array.isArray(j.chatHistory)?j.chatHistory:[];
if(history.length){const h=document.createElement('details');h.dataset.id=j.id+'-history';h.open=openLogs.has(h.dataset.id);const heading=document.createElement('summary');heading.textContent='旧チャット '+history.length+'件 ／ 整理候補 '+history.slice(1).filter(x=>!x.archivedAt).length+'件';h.append(heading);history.forEach((x,i)=>{const line=document.createElement('div');const u=chatURL(x.url);if(!u)return;const label=document.createElement('small');label.textContent=(i+1)+'個前 ／ '+(i===0?'保持':x.archivedAt?'アーカイブ済み':({inflight:'結果未確認',uncertain:'結果未確認',failed:'自動整理できず',waiting:'自動整理待ち'}[x.archiveState]||'自動整理予定')+(x.archiveResult?' ('+x.archiveResult+')':''));line.append(label);const open=document.createElement('button');open.textContent='開く';open.onclick=()=>command('open-job-chat',{id:j.id,url:u});line.append(open);if(i>0&&!x.archivedAt){if(['failed','waiting'].includes(x.archiveState)){const retry=document.createElement('button');retry.textContent='自動整理を再試行';retry.onclick=()=>command('archive-retry',{id:j.id,url:u});line.append(retry);}const done=document.createElement('button');done.textContent='アーカイブ済み・タブ整理';done.onclick=()=>{if(confirm('ChatGPTの公式メニューでこの旧チャットをアーカイブ済みですか？ 非アクティブな該当タブを閉じます。'))command('archive-confirmed',{id:j.id,url:u,reviewed:true});};line.append(done);}h.append(line);});a.append(h);}

const addButton=(label,fn,disabled=false)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;const local=['ログCSV','編集','引き継ぎ先を開く'].includes(label);if(!local)b.dataset.command='true';b.disabled=disabled||(!local&&pendingUI.has(j.id));a.append(b)};
addButton('チャットを開く',()=>command('open-job-chat',{id:j.id}));addButton(runningJob?'停止':'再開',()=>{if(!runningJob&&j.sendUncertainHold&&!confirm('対象チャットで送信済みか確認しましたか？ 再開すると送信する可能性があります。'))return;command('set-enabled',{id:j.id,enabled:!runningJob,reviewed:!!j.sendUncertainHold});});addButton('今すぐ実行',()=>command('now',{id:j.id}),s.paused||(!j.cancelledHandoff&&!j.enabled));addButton('引き継ぎ開始',()=>command('start-handoff',{id:j.id}),s.paused||!!j.sendUncertainHold||!j.handoff?.trim());if(!j.transition&&Number.isFinite(j.handoffQueuedAt)){addButton('移行を取り消す',()=>{if(confirm('待機中の引き継ぎを取り消しますか？'))command('cancel-handoff',{id:j.id});});}if(j.transition){
 async function recoveryTab(){if(!Number.isInteger(j.handoffTabId)||j.tabId!==j.handoffTabId)throw Error('引き継ぎ先タブが未確定です');const t=await chrome.tabs.get(j.handoffTabId);const u=chatURL(t.url);if(!u||u===j.url||s.jobs.some(y=>y.url===u)||(j.handoffKnownUrls||[]).includes(u)||t.status!=='complete'||(t.pendingUrl&&chatURL(t.pendingUrl)!==u))throw Error('新規URLが未確定です。引き継ぎ先のタブを確認してください');return {t,u};}
 addButton('引き継ぎ先を開く',async()=>{try{let t;try{({t}=await recoveryTab());}catch(e){const key='handoffLease:'+j.id;const lease=(await chrome.storage.session.get(key))[key];if(!lease||lease.version!==13||lease.nonce!==j.handoffNonce||lease.tabId!==j.handoffTabId||j.tabId!==lease.tabId)throw e;t=await chrome.tabs.get(lease.tabId);if(!isHome(t.url))throw e;}await chrome.tabs.update(t.id,{active:true});}catch(e){$('error').textContent=e.message;}});
 addButton('URL登録・再開',async()=>{try{const {u}=await recoveryTab();if(confirm(j.name+' の引き継ぎ文が送信済みで、次のURLが正しいことを確認してください。\n'+u+'\n登録して通常運転を再開します（全体停止・利用制限は維持）。'))await command('confirm-handoff',{id:j.id,url:u,reviewed:true});}catch(e){$('error').textContent=e.message;}},!j.handoffURLAcquired);
 addButton('移行を取り消す',()=>{if(confirm('引き継ぎを終了して停止します。チャットや送信済み文章は削除しません。再開すると別タブで引き継ぎをやり直せます。以前の送信が成功していた場合は重複チャットが発生する可能性があります。'))command('cancel-handoff',{id:j.id});});
 }addButton(j.adaptive===false?'自動調整を開始':'自動調整を停止',()=>command('adaptive',{id:j.id,enabled:j.adaptive===false}),!!j.transition);addButton('ログCSV',()=>{const u=URL.createObjectURL(new Blob([timingCsv(j)],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=u;link.download='auto-continue-log.csv';link.click();setTimeout(()=>URL.revokeObjectURL(u),1000);},!log.length);addButton('編集',()=>openEditor(j));addButton('削除',()=>{if(confirm(j.name+' の登録を削除しますか？'))command('delete',{id:j.id})});$('jobs').append(a)}}
let editing=null;
function openEditor(j){
 if($("editSave").disabled)return;
 if(editing&& !confirm('編集中の変更を破棄して開き直しますか？'))return;
 editing={id:j.id,url:j.url};
 for(const [field,key] of [['Name','name'],['Url','url'],['Interval','interval'],['Message','message'],['Handoff','handoff']])$('edit'+field).value=j[key]??'';
 $('editError').textContent='';$('editPanel').hidden=false;$('editPanel').scrollIntoView({block:'nearest'});$('editName').focus();
}
function closeEditor(){editing=null;$('editPanel').hidden=true;$('editError').textContent='';}
$('editCancel').onclick=closeEditor;
$('editForm').onsubmit=async event=>{
 event.preventDefault();if(!editing)return;
 const job={name:$('editName').value.trim(),url:chatURL($('editUrl').value.trim()),interval:Number($('editInterval').value),message:$('editMessage').value.trim(),handoff:$('editHandoff').value.trim()};
 if(!job.url||!job.name||!job.message||!Number.isInteger(job.interval)||job.interval<1){$('editError').textContent='名前、通常のチャットURL、1分以上の整数、送信文を確認してください。';return;}
 if(job.url!==editing.url&&!confirm('対象URLを変更すると停止します。保存後に対象チャットを確認して再開してください。'))return;
 $('editSave').disabled=true;$('editCancel').disabled=true;
 try{const r=await chrome.runtime.sendMessage({type:'job-command',action:'edit',id:editing.id,expectedUrl:editing.url,job});if(!r?.ok)throw Error(r?.error||'保存できませんでした');closeEditor();await render();}catch(e){$('editError').textContent=e.message;}finally{$('editSave').disabled=false;$('editCancel').disabled=false;}
};
async function listTabs(){const ts=await chrome.tabs.query({url:'https://chatgpt.com/*'});const el=$('tabs');el.replaceChildren(new Option('チャットを選択',''));const seen=new Set();for(const t of ts){const u=chatURL(t.url);if(!u||seen.has(u))continue;seen.add(u);const o=new Option(t.title||u,u);o.dataset.title=t.title||'';o.dataset.tabId=String(t.id);el.add(o)}}
function selectChat(url,title){bindTarget(url,title||'');$('url').value=url;persist();}
$('pause').onclick=()=>command('pause');$('resume').onclick=()=>{if(confirm('利用上限や一時的な制限が解除され、元のチャットが正常に開けることを確認しましたか？'))command('resume-all',{reviewed:true});};$('current').onclick=async()=>{const {sourceChat}=await chrome.storage.local.get('sourceChat');if(sourceChat?.url)selectChat(sourceChat.url,sourceChat.title);else $('error').textContent='対象のチャットでSafariの機能拡張メニューからAuto Continueを開くか、一覧から選択してください。';};
$('tabs').onchange=()=>{const o=$('tabs').selectedOptions[0];if(o?.value)selectChat(o.value,o.dataset.title);};$('refreshTabs').onclick=listTabs;
$('clear').onclick=()=>{boundUrl=null;setDraft(defaults);persist();$('error').textContent='';};
$('add').onclick=async()=>{try{const url=chatURL($('url').value);if(!url)throw Error('通常の既存チャットURL /c/... を指定してください');const interval=Number($('interval').value),message=$('message').value.trim();if(!Number.isInteger(interval)||interval<1||!message)throw Error('1分以上の整数と送信文を入力してください');if(boundUrl!==url){bindTarget(url);await persist();throw Error('対象URLを変更しました。引き継ぎ指示を確認して再度登録してください');}$('add').disabled=true;const snapshot=JSON.stringify(readDraft());const ok=await command('add',{job:{name:$('name').value.trim()||url,url,interval,message,handoff:$('handoff').value.trim(),sourceTabId:$('tabs').selectedOptions[0]?.value===url?Number($('tabs').selectedOptions[0].dataset.tabId):null},immediate:$('immediate').checked});if(ok&&JSON.stringify(readDraft())===snapshot){boundUrl=null;setDraft(defaults);await persist();}}catch(e){$('error').textContent=e.message}finally{$('add').disabled=false;}};
async function openSettingsTab(){
 const url=chrome.runtime.getURL('popup.html'),tabs=await chrome.tabs.query({});
 const existing=tabs.find(t=>t.url===url);
 if(existing)await chrome.tabs.update(existing.id,{active:true});else await chrome.tabs.create({url,active:true});
}
$('openSettingsTab').onclick=()=>openSettingsTab().catch(e=>$('error').textContent='設定タブを開けません：'+e.message);
async function init(){
 $('versionLabel').textContent='Safari v'+chrome.runtime.getManifest().version;
 try{const tabs=await chrome.tabs.query({active:true,currentWindow:true});const tab=tabs.find(t=>chatURL(t.url));if(tab)await chrome.storage.local.set({sourceChat:{url:chatURL(tab.url),title:tab.title||'',tabId:tab.id,windowId:tab.windowId}});}catch{}
 const {formDraft,sourceChat}=await chrome.storage.local.get(['formDraft','sourceChat']);const savedUrl=chatURL(formDraft?.url);const verified=!!savedUrl&&savedUrl===formDraft?.boundUrl;if(verified){boundUrl=savedUrl;setDraft(formDraft);}else{if(formDraft?.handoff?.trim())await chrome.storage.local.set({legacyFormDraft:formDraft});setDraft({...defaults,interval:formDraft?.interval??defaults.interval,immediate:formDraft?.immediate??defaults.immediate});}if(!$('url').value&&sourceChat?.url)selectChat(sourceChat.url,sourceChat.title);for(const k of fields)$(k).addEventListener('input',()=>{if(k==='url'){const u=chatURL($('url').value);if(u)bindTarget(u);else if(!$('url').value.trim()&&boundUrl){$('handoff').value='';$('message').value=defaults.message;$('name').value='';boundUrl=null;}}persist();});await listTabs();await render();}
init().catch(e=>$('error').textContent=e.message);setInterval(()=>{renderHandoffOverview();renderPending();if(dashboardState){const st=dashboardState.schedulerStage;if(st&&!dashboardState.paused)$('global').textContent='全体稼働可能 ／ '+st.stage+(st.name?'：'+st.name:'')+'（'+Math.max(0,Math.floor((Date.now()-st.at)/1000))+'秒）';}if(dashboardState)for(const e of $('jobs').querySelectorAll('[data-due-job]')){const j=dashboardState.jobs.find(x=>x.id===e.dataset.dueJob);if(j?.enabled)e.textContent=nextCheckLabel(j,dashboardState);}},1000);chrome.storage.onChanged.addListener(changes=>{if(changes.jobs||changes.paused||changes.pauseReason||changes.pauseKind||changes.activeRestriction||changes.lastRestriction||changes.restrictionHistory||changes.restrictionCheckAt)render();if(changes.schedulerStage&&dashboardState)dashboardState.schedulerStage=changes.schedulerStage.newValue;if(changes.sourceChat)listTabs();});
