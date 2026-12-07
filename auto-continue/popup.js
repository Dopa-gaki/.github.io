const $=id=>document.getElementById(id);
const get=async()=>({jobs:[],paused:false,...await chrome.storage.local.get(['jobs','paused','pauseReason','pauseKind'])});
const fields=['name','url','interval','message','handoff','immediate'];
const defaults={name:'',url:'',interval:'30',message:'続けて',handoff:'',immediate:true};
const chatURL=u=>{try{const p=new URL(u);return p.origin==='https://chatgpt.com'&&/^\/c\/[a-z0-9-]+\/?$/i.test(p.pathname)?p.origin+p.pathname.replace(/\/$/,''):null}catch{return null}};
function isHome(u){try{const p=new URL(u);return p.origin==='https://chatgpt.com'&&p.pathname==='/';}catch{return false}}
function readDraft(){return Object.fromEntries(fields.map(k=>[k,k==='immediate'?$(k).checked:$(k).value]));}
function setDraft(d){for(const k of fields){if(k==='immediate')$(k).checked=d[k]??defaults[k];else $(k).value=d[k]??defaults[k];}}
const persist=()=>chrome.storage.local.set({formDraft:readDraft()});
async function command(action,extra={}){try{const r=await chrome.runtime.sendMessage({type:'job-command',action,...extra});if(!r?.ok)throw Error(r?.error||'操作結果を確認できません');$('error').textContent='';await render();return true;}catch(e){$('error').textContent=e.message;return false;}}
async function render(){const s=await get();$('global').textContent=s.paused?(s.pauseKind==='restriction'?'制限解除待ち（登録・稼働設定を維持）':'全体停止中')+(s.pauseReason?'：'+s.pauseReason:''):'全体稼働可能';const openLogs=new Set([...$('jobs').querySelectorAll('details[open]')].map(e=>e.dataset.id));$('jobs').replaceChildren();if(!s.jobs.length){$('jobs').textContent='まだ登録されていません。';return;}for(const j of s.jobs){const a=document.createElement('article');const title=document.createElement('b');title.textContent=j.name+' ／ '+effectiveInterval(j)+'分'+(j.adaptive===false?'（固定）':'（自動・下限 '+intervalFloor(j)+'分）');a.append(title);for(const t of [j.url,j.transition?'引き継ぎ段階：'+(j.transition==='new'?'送信前・未確認':'送信操作後・URL確認'):'',j.handoffCandidate?'新規URL候補：'+j.handoffCandidate:'',j.status||'',j.enabled?(s.paused?'送信保留中（稼働設定は有効）':'次回 '+new Date(j.next).toLocaleString()):'停止中',j.last?'前回送信操作 '+new Date(j.last).toLocaleString():'未送信',j.tabId?'対象タブ ID: '+j.tabId:'対象タブ未確定']){if(!t)continue;const x=document.createElement('small');x.textContent=t;a.append(x)}
const log=j.timing?.log||[];const details=document.createElement('details');details.dataset.id=j.id;details.open=openLogs.has(j.id);const summary=document.createElement('summary');summary.textContent='実行ログ '+log.length+'件・学習 '+(j.timing?.samples||0)+'周期';details.append(summary);for(const e of log.slice(-12).reverse()){const x=document.createElement('small');x.textContent=new Date(e.at).toLocaleString()+' ／ '+e.event+' ／ '+e.before+'→'+e.after+'分'+(e.elapsedSec===null?'':' ／ 前回送信から '+e.elapsedSec+'秒');details.append(x);}a.append(details);
const addButton=(label,fn,disabled=false)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;b.disabled=disabled;a.append(b)};
addButton('チャットを開く',async()=>{const tabs=await chrome.tabs.query({url:'https://chatgpt.com/*'});const t=tabs.find(t=>chatURL(t.url)===j.url);if(t){await chrome.windows.update(t.windowId,{focused:true});await chrome.tabs.update(t.id,{active:true});}else await chrome.tabs.create({url:j.url});});addButton(j.enabled?'停止':'再開',()=>command('toggle',{id:j.id}),!!j.transition&&!j.enabled);addButton('今すぐ実行',()=>command('now',{id:j.id}),s.paused||!j.enabled||!!j.transition);if(j.transition){
 addButton('引き継ぎ先を開く',async()=>{const key='handoffLease:'+j.id;const lease=(await chrome.storage.session.get(key))[key];if(!lease||lease.version!==12||lease.nonce!==j.handoffNonce||lease.tabId!==j.handoffTabId){$('error').textContent='専用タブの作成元を確認できません。移行を取り消してください。';return;}try{const t=await chrome.tabs.get(lease.tabId);if(!isHome(t.url)&&(!chatURL(t.url)||t.url===j.url||(j.handoffKnownUrls||[]).includes(chatURL(t.url))))throw Error('引き継ぎ先ではない可能性があります');await chrome.windows.update(t.windowId,{focused:true});await chrome.tabs.update(t.id,{active:true});}catch(e){$('error').textContent=e.message;}});
 addButton('引き継ぎを確認',async()=>{const u=prompt('専用タブで引き継ぎ指示が送信済みで、対象作業が正しいことを確認し、URLをアドレスバーからコピーして入力してください。','');if(!u)return;if(confirm(j.name+' の新しいチャットであることを確認しましたか？'))await command('confirm-handoff',{id:j.id,url:u,reviewed:true});},j.enabled);
 addButton('移行を取り消す',()=>{if(confirm('移行を取り消し、旧URLのまま停止します。チャットは削除しません。'))command('cancel-handoff',{id:j.id});});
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
async function listTabs(){const ts=await chrome.tabs.query({url:'https://chatgpt.com/*'});const el=$('tabs');el.replaceChildren(new Option('チャットを選択',''));const seen=new Set();for(const t of ts){const u=chatURL(t.url);if(!u||seen.has(u))continue;seen.add(u);const o=new Option(t.title||u,u);o.dataset.title=t.title||'';el.add(o)}}
function selectChat(url,title){$('url').value=url;if(!$('name').value)$('name').value=title||'';persist();}
$('pause').onclick=()=>command('pause');$('resume').onclick=()=>{if(confirm('利用上限や一時的な制限が解除され、元のチャットが正常に開けることを確認しましたか？'))command('resume-all',{reviewed:true});};$('current').onclick=async()=>{const {sourceChat}=await chrome.storage.local.get('sourceChat');if(sourceChat?.url)selectChat(sourceChat.url,sourceChat.title);else $('error').textContent='対象のチャットで拡張機能アイコンを押すか、一覧から選択してください。';};
$('tabs').onchange=()=>{const o=$('tabs').selectedOptions[0];if(o?.value)selectChat(o.value,o.dataset.title);};$('refreshTabs').onclick=listTabs;
$('clear').onclick=()=>{setDraft(defaults);persist();$('error').textContent='';};
$('add').onclick=async()=>{try{const url=chatURL($('url').value);if(!url)throw Error('通常の既存チャットURL /c/... を指定してください');const interval=Number($('interval').value),message=$('message').value.trim();if(!Number.isInteger(interval)||interval<1||!message)throw Error('1分以上の整数と送信文を入力してください');$('add').disabled=true;await command('add',{job:{name:$('name').value.trim()||url,url,interval,message,handoff:$('handoff').value.trim()},immediate:$('immediate').checked});}catch(e){$('error').textContent=e.message}finally{$('add').disabled=false;}};
async function init(){const {formDraft,sourceChat}=await chrome.storage.local.get(['formDraft','sourceChat']);setDraft(formDraft||defaults);if(!$('url').value&&sourceChat?.url)selectChat(sourceChat.url,sourceChat.title);for(const k of fields)$(k).addEventListener('input',persist);await listTabs();await render();}
init().catch(e=>$('error').textContent=e.message);chrome.storage.onChanged.addListener(changes=>{if(changes.jobs||changes.paused||changes.pauseReason||changes.pauseKind)render();if(changes.sourceChat)listTabs();});
