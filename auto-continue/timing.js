function handoffOwner(jobs){
 const active=jobs.filter(j=>!j.sendUncertainHold&&!j.cancelledHandoff&&(j.enabled||/^(?:専用タブ作成中|送信処理中|自動復旧処理中|引き継ぎ再送信中)/.test(j.status||'')));
 const order=(a,b)=>(a.handoffLockAt||a.handoffStartedAt||0)-(b.handoffLockAt||b.handoffStartedAt||0)||String(a.id).localeCompare(String(b.id));
 const locked=active.filter(j=>Number.isFinite(j.handoffLockAt)&&(j.transition||Number.isFinite(j.handoffQueuedAt))&&!chatURL(j.handoffURLAcquired)&&!j.handoffIsolatedRecovery).sort(order);
 if(locked.length)return locked[0];
 const pending=active.filter(j=>j.transition==='new'||(j.transition==='await-url'&&!j.handoffIsolatedRecovery&&!chatURL(j.handoffURLAcquired)));
 return pending.filter(j=>j.transition==='await-url').sort(order)[0]||pending.filter(j=>j.transition==='new').sort(order)[0]||null;
}
function handoffDashboard(s,now=Date.now()){
 const jobs=s.jobs||[],owner=handoffOwner(jobs);
 const waiting=jobs.filter(j=>j.id!==owner?.id&&j.enabled&&!j.cancelledHandoff&&(j.transition==='new'||(!j.transition&&Number.isFinite(j.handoffQueuedAt))));
 const verifying=jobs.filter(j=>j.id!==owner?.id&&j.enabled&&j.transition==='await-url');
 const held=owner?jobs.filter(j=>j.id!==owner.id&&j.enabled&&!j.cancelledHandoff&&j.transition!=='await-url'):[];
 let phase='引き継ぎなし',remaining=0;
 if(owner){if(s.paused)phase='全体停止・制限により保留';
 else if(!owner.enabled)phase=owner.status||'送信処理中';
 else if(!owner.transition)phase='同じタスクのタブ再準備待ち';
 else if(owner.transition==='await-url'){remaining=Math.max(0,Math.ceil(((owner.handoffSentAt||0)+10000-now)/1000));phase=remaining?'送信操作後・固有URL確認まで待機':'固有URL取得・送信結果確認中';}
 else phase='同じタブで引き継ぎ文の入力・送信準備';
 }else if(verifying.length)phase='固有URL・内容照合中';else if(waiting.length)phase='引き継ぎ開始待ち';
 return {owner,phase,remaining,waiting,verifying,held};
}
// Compare only user-supplied local configuration, not chat content.
function duplicateHandoff(jobs,job,id){const key=String(job.handoff||'').replace(/\s+/gu,' ').trim();return !!key&&jobs.some(y=>y.id!==id&&String(y.handoff||'').replace(/\s+/gu,' ').trim()===key);}
// Classify the latest saved status, not historical errors or chat content.
function restrictionType(kind){return kind==='limit'?'利用上限':kind==='temporary-restriction'?'一時的な読み込み制限':'制限（種類不明）';}
function restrictionRecord(j,result,phase,tab,now=Date.now()){
 const kind=['limit','temporary-restriction'].includes(result?.status)?result.status:'unknown';
 return {jobId:j.id,jobName:j.name||j.id,at:now,kind,phase,tabId:tab?.id??j.tabId??null,url:chatURL(tab?.url)||chatURL(j.url)||null,notice:String(result?.alertDiagnostic?.text||'').slice(0,240)};
}
function restrictionLabel(r){return r?new Date(r.at).toLocaleString()+' ／ '+r.jobName+' ／ '+restrictionType(r.kind)+' ／ '+r.phase:'記録なし';}
function jobWarnings(j,s,now=Date.now()){
 const reasons=[];const status=String(j.status||'');
 if(duplicateHandoff(s.jobs||[],j,j.id))reasons.push('別ジョブと同一の引き継ぎ指示');
 if(s.paused&&s.pauseKind==='restriction'&&j.enabled)reasons.push(s.activeRestriction?.jobId===j.id?'このタスクで制限を検出：'+restrictionType(s.activeRestriction.kind):s.activeRestriction?'別タスク（'+s.activeRestriction.jobName+'）で制限を検出したため保留':'サービス側の制限により保留（検出元不明）');
 if(!j.enabled&&status!=='手動停止'){
  const inFlight=/^(?:送信処理中|専用タブ作成中)/.test(status);
  if(!inFlight||!Number.isFinite(j.timing?.log?.at(-1)?.at)||now-j.timing.log.at(-1).at>120000)reasons.push(status||'異常停止・要確認');
 }else if(j.enabled&&/^(?:入力欄の準備待ち|入力できなかったため待機|入力未確認|下書き保持|送信ボタン準備待ち|送信ボタン無効)/.test(status))reasons.push(status);
 if(j.enabled&&j.transition&&j.handoffCandidate)reasons.push('引き継ぎ先の確認が必要');
 return [...new Set(reasons)];
}
// Local timing metadata and bounded explicit UI warning excerpts; never log chat messages or prompts.
const TIMING_LOG_LIMIT=300;
const TIMING_MAX_MINUTES=180;
function intervalFloor(j){return Number.isInteger(j.interval)&&j.interval>=1?j.interval:30;}
const RESPONSE_POLL_MS=30000;
const RESPONSE_STABLE_MS=400;
const READ_TIMEOUT_MS=6000;
const RECOVER_IDLE_GRACE_MS=5000;
const ADAPTIVE_CHECK_MS=5000;
// The configured interval is the fallback deadline, not an adaptive minimum.
function fallbackSendAt(j){
 const q=j.responsePending;
 return q&&q.url===j.url&&Number.isFinite(q.sentAt)?q.sentAt+intervalFloor(j)*60000:null;
}
function fallbackDue(j,now=Date.now()){
 const due=fallbackSendAt(j);
 return due!==null&&now>=due&&!j.transition&&!j.cancelledHandoff&&!j.sendUncertainHold;
}
function nextResponseCheckAt(j,s,now=Date.now()){
 const due=fallbackSendAt(j),regular=now+responseProbeDelay(j,s);
 return due!==null&&due>now?Math.min(regular,due):regular;
}
function recoverRegularUncertain(j,now=Date.now(),reason='送信結果不明'){
 if(j.transition||Number.isFinite(j.handoffQueuedAt)||j.cancelledHandoff||j.adaptive===false||!chatURL(j.url)||/^手動停止/.test(j.status||''))return false;
 const sentAt=Number.isFinite(j.writeInFlight?.at)?j.writeInFlight.at:Number.isFinite(j.responsePending?.sentAt)?j.responsePending.sentAt:now;
 delete j.sendUncertainHold;delete j.writeInFlight;delete j.lastResponseCompletion;
 j.responsePending={url:j.url,sentAt,before:{assistantKey:null,assistants:0},lastProbeAt:now,lastBusyAt:null,submitted:false,interrupted:true};
 j.enabled=true;j.waitTab=false;j.next=Math.min(Math.max(now,sentAt+intervalFloor(j)*60000),now+ADAPTIVE_CHECK_MS);j.status=reason+'：送信可能状態を自動再確認';
 return true;
}
function blankTabReloadDue(j,now=Date.now()){
 return !!(j.adaptive!==false&&!j.transition&&j.readyRetries>=3&&(j.blankReloadCount||0)<2&&(!j.blankReloadAt||now-j.blankReloadAt>=120000));
}
const RECOVER_IDLE_STABLE_MS=1200;
function locallySubmitted(j,q){
 if(q.submitted===true)return true;
 // Legacy versions recorded the result one minute after the click. Match the
 // first outcome for this attempt, never an earlier successful send or later attempt.
 if(q.url!==j.url||!Number.isFinite(q.sentAt)||j.last!==q.sentAt)return false;
 for(const e of j.timing?.log||[]){
  if(e.at<q.sentAt||e.phase==='handoff')continue;
  if(e.at-q.sentAt>120000)return false;
  if(e.event==='attempt'&&e.at>q.sentAt)return false;
  if(['submitted','send-uncertain','regular-enter-unconfirmed','script-error'].includes(e.event))return e.event==='submitted';
 }
 return false;
}
function completionEvidence(q,s,now=Date.now()){
 if(!q||!s||s.busy||s.streaming)return false;
 if(newAssistantTurn(q,s)&&s.finalAction)return 'reply';
 if(Number.isFinite(q.lastBusyAt)&&s.idleComposer)return 'busy-idle';
 if(q.submitted===true&&now-q.sentAt>=RECOVER_IDLE_GRACE_MS&&s.idleComposer&&s.emptyComposer)return 'recovered-idle';
 return false;
}
function preSendRetryMs(j){
 const n=Math.max(1,j.readyRetries||1);
 return j.adaptive!==false&&!j.transition?Math.min(30000,2000*2**Math.min(n-1,4)):Math.max(3,effectiveInterval(j),Math.min(30,3*2**Math.min(n-1,4)))*60000;
}
function stabilizeResponse(j,s,now=Date.now()){
 const q=j.responsePending;if(!q)return s;
 q.submitted=locallySubmitted(j,q);
 const evidence=completionEvidence(q,s,now);
 if(!evidence){delete q.idleCandidate;return s;}
 const key=JSON.stringify([s.assistantKey,s.assistants,evidence]);
 const signaled=Number.isFinite(q.readyAt)&&q.readyAt>=Math.max(q.sentAt,q.lastBusyAt??0)&&q.readyAt<=now&&now-q.readyAt<=120000&&typeof s.assistantKey==='string'&&q.readyAssistantKey===s.assistantKey;
 if(q.idleCandidate?.key!==key)q.idleCandidate={key,at:now};
 const stableMs=evidence==='recovered-idle'?RECOVER_IDLE_STABLE_MS:RESPONSE_STABLE_MS;
 return {...s,evidence,idleStable:(evidence!=='recovered-idle'&&signaled)||now-q.idleCandidate.at>=stableMs};
}
function responseProbeDelay(j,s){return s&&!s.busy&&j.responsePending?.idleCandidate?(s.evidence==='recovered-idle'?RECOVER_IDLE_STABLE_MS:RESPONSE_STABLE_MS):j.adaptive!==false?ADAPTIVE_CHECK_MS:RESPONSE_POLL_MS;}
function responseWaitReason(j,s,status){
 const q=j.responsePending;
 if(!s)return status||'画面取得不可';
 if(s.busy)return '回答生成中';
 if(!completionEvidence(q,s))return (locallySubmitted(j,q)?'完了待ち：':'前回送信結果不明：自動復旧待ち／')+'生成='+Number(!!s.busy)+'／ストリーム='+Number(!!s.streaming)+'／入力可='+Number(!!s.idleComposer)+'／空欄='+Number(!!s.emptyComposer)+'／回答操作='+Number(!!s.finalAction)+'／回答数='+s.assistants+'／送信記録='+Number(!!q.submitted);
 if(!s.idleStable)return '完了状態の安定確認';
 return '新規回答の識別未確認';
}
function quarantineSend(j,reason){
 j.sendUncertainHold=true;j.enabled=false;j.waitTab=false;delete j.writeInFlight;j.status=reason;
}
function noteNextSubmission(j,sentAt){
 if(!Number.isFinite(sentAt)||!j.lastResponseCompletion)return;
 const c=j.lastResponseCompletion;if(c.url===j.url&&sentAt>=c.confirmedAt){
  const t=timingState(j);t.lastCycle={responseMs:c.observedAt-c.sentAt,waitMs:sentAt-c.observedAt,cycleMs:sentAt-c.sentAt,measured:c.measured};
  const e=t.log.at(-1);if(e){e.postResponseWaitMs=t.lastCycle.waitMs;e.cycleDurationMs=t.lastCycle.cycleMs;}
 }
 delete j.lastResponseCompletion;
}
const RESPONSE_SAMPLE_LIMIT=50;
function holdForOwner(j,owner,now=Date.now()){
 if(j.handoffHoldOwner!==owner.id||!Number.isFinite(j.next)||j.next<=now){j.handoffHoldOwner=owner.id;j.next=now+RESPONSE_POLL_MS;return true;}
 return false;
}
function releaseOwnerHold(j,owner,now=Date.now()){
 if(!j.handoffHoldOwner||owner&&owner.id!==j.id)return false;
 delete j.handoffHoldOwner;j.next=now;return true;
}
function nextCheckLabel(j,s,now=Date.now()){
 if(s.paused)return '送信保留中（全体停止・制限）';
 const owner=handoffOwner(s.jobs||[]),due=Number.isFinite(j.next)?j.next:now;
 const held=owner&&owner.id!==j.id&&(j.handoffHoldOwner||due<=now&&!j.responsePending&&j.transition!=='await-url');
 const what=held?'引き継ぎ待ち（'+(owner.name||owner.id)+'）・再確認':j.responsePending?'次回送信試行（送信可否確認）':j.transition?'引き継ぎ再確認':'次回実行確認';
 const format=at=>{const d=new Date(at);return d.toDateString()===new Date(now).toDateString()?d.toLocaleTimeString():d.toLocaleString();};
 const duration=ms=>{const sec=Math.floor(Math.max(0,ms)/1000),h=Math.floor(sec/3600),m=Math.floor(sec%3600/60);return (h?h+'時間':'')+(m||h?m+'分':'')+sec%60+'秒';};
 const fallback=fallbackSendAt(j);
 const checks=[{at:due,label:what+' '+format(due)+(due<=now?'（実行待ち・'+duration(now-due)+'超過）':'（'+Math.ceil((due-now)/1000)+'秒後）')}];
 if(fallback!==null)checks.push({at:fallback,label:(fallback<=now?'本来の定時送信予定 ':'定時送信期限 ')+format(fallback)+(fallback<=now?'（'+duration(now-fallback)+'超過・送信可能時に実行）':'')});
 return checks.sort((a,b)=>a.at-b.at).map(x=>x.label).join(' ／ ');
}
// The configured interval is used in fixed mode and for recovery, not as an adaptive wait floor.
function effectiveInterval(j){return intervalFloor(j);}
function responseStats(j){
 const a=(j.timing?.responseSamples||[]).map(x=>x.ms).filter(x=>Number.isFinite(x)&&x>=0).sort((x,y)=>x-y);
 const q=p=>a.length?a[Math.ceil(a.length*p)-1]:null;
 return {count:a.length,median:a.length?(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2:null,p90:q(.9),p95:q(.95)};
}
// Only assistant-side structural evidence is required. Old saved user-turn identifiers are ignored.
function newAssistantTurn(q,s){const a=q.before;return !!s&&!!a&&!!((a.assistantKey&&s.assistantKey&&a.assistantKey!==s.assistantKey)||s.assistants>a.assistants);}
function beginResponse(j,r,now=Date.now(),force=false){
 if(j.adaptive===false&&!force||!Number.isFinite(r?.sentAt)||!r?.beforeResponse)return false;
 const q=j.responsePending={sentAt:r.sentAt,url:j.url,before:{assistantKey:r.beforeResponse.assistantKey??null,assistants:r.beforeResponse.assistants},lastProbeAt:r.sentAt,lastBusyAt:null,submitted:r.status==='submitted',interrupted:false};
 const s=r.afterResponse;if(s?.busy)q.lastBusyAt=now;
 j.next=nextResponseCheckAt(j,s,now);return true;
}
function responseObservation(j,s,now=Date.now()){
 const q=j.responsePending;if(!q||q.url!==j.url)return {kind:'unknown'};
 if(!s){q.interrupted=true;delete q.idleCandidate;return {kind:'unknown'};}
 if(now-q.lastProbeAt>RESPONSE_POLL_MS*3)q.interrupted=true;
 q.lastProbeAt=now;
 if(s.busy||s.streaming){q.lastBusyAt=now;delete q.readyAt;delete q.readyAssistantKey;delete q.idleCandidate;return {kind:'busy'};}
 const evidence=completionEvidence(q,s,now);
 if(!evidence||!s.idleStable)return {kind:'unknown'};
 if(evidence==='recovered-idle')q.interrupted=true;
 const observedAt=Number.isFinite(q.readyAt)&&q.readyAt>=Math.max(q.sentAt,q.lastBusyAt??0)&&q.readyAt<=now&&now-q.readyAt<=120000&&typeof s.assistantKey==='string'&&q.readyAssistantKey===s.assistantKey?q.readyAt:now;
 const ms=Math.max(0,observedAt-q.sentAt),uncertainty=Math.max(0,observedAt-(q.lastBusyAt??q.sentAt));
 if(!q.interrupted){const t=timingState(j);t.responseSamples.push({at:now,ms,uncertainty});if(t.responseSamples.length>RESPONSE_SAMPLE_LIMIT)t.responseSamples.shift();t.samples=t.responseSamples.length;recordTiming(j,'response-complete',now,ms);const e=t.log.at(-1);e.responseDurationMs=ms;e.responseUncertaintyMs=uncertainty;}
 else recordTiming(j,'response-unmeasured',now);
 j.lastResponseCompletion={url:j.url,sentAt:q.sentAt,observedAt,confirmedAt:now,measured:!q.interrupted};delete j.responsePending;return {kind:'complete',ms,uncertainty,measured:!q.interrupted};
}
function timingState(j){if(!j.timing||typeof j.timing!=='object')j.timing={};const t=j.timing;t.minutes=effectiveInterval(j);if(!Array.isArray(t.log))t.log=[];if(!Array.isArray(t.responseSamples))t.responseSamples=[];t.samples=t.responseSamples.length;return t;}
function resetTiming(j,resetLearned=false){const t=timingState(j);t.cycle=false;t.busyAt=0;t.clean=0;if(resetLearned){t.minutes=intervalFloor(j);t.samples=0;t.responseSamples=[];}return t;}
const TIMING_EVENTS=new Set('attempt submitted regular-enter-submitted regular-enter-unconfirmed busy editor-input-unacknowledged no-editor insert-empty insert-uncertain draft send-missing send-disabled ambiguous-editor send-ambiguous send-uncertain send-unavailable unknown-alert delivery-timeout delivery-retry-clicked network-error wrong-page limit temporary-restriction context script-error unknown tab-created tab-loading handoff-wait handoff-paced auto-recovery handoff-proof-wait handoff-proof-timeout handoff-proof-mismatch handoff-target-mismatch foreign-handoff cancel-recovery handoff-manual handoff-adopt continuation-scheduled continuation-submitted handoff-clicked handoff-enter handoff-enter-unsent handoff-same-tab-retry handoff-verified handoff-url-acquired handoff-url-only handoff-url-check handoff-start manual-run settings resume stop restriction-resume handoff-cancel handoff-confirm handoff-user-reviewed handoff-queued handoff-failed adaptive-on adaptive-off response-complete response-unmeasured fallback-send restriction-detected'.split(' '));
function recordTiming(j,event,now=Date.now(),operationMs=null,inputDiagnostic=null,alertDiagnostic=null){
 event=TIMING_EVENTS.has(event)?event:'unknown';const before=effectiveInterval(j);const t=timingState(j);const phase=j.transition||Number.isFinite(j.handoffQueuedAt)?'handoff':'regular';const base=intervalFloor(j);const max=Math.max(base,TIMING_MAX_MINUTES);const age=Number.isFinite(j.last)&&now>=j.last?Math.round((now-j.last)/1000):null;
 const after=effectiveInterval(j);const allowedStages=['existing-draft','settle','button-wait','before-click'];const allowedReasons=['editor-input-unacknowledged','unmatched-or-unverified','unowned-draft','editor-replaced','empty','text-mismatch','send-missing','send-disabled','editor-or-button-changed','editor-rebound','busy-before-click','unowned-matching-draft','marker-match','marker-rebound','marker-mismatch','marker-duplicate','marker-length-mismatch','marker-checksum-mismatch','stale-draft-replaced','stale-draft-changed','marker-start-mismatch','marker-end-mismatch','marker-body-empty','editor-page-changed','editor-multiple','editor-not-editable','editor-not-found','overwrite-not-authorized','overwrite-active-or-page','overwrite-editor-mismatch','overwrite-unmarked-protected'];const d=inputDiagnostic;const diagnostic=d&&allowedStages.includes(d.stage)&&allowedReasons.includes(d.reason)?{stage:d.stage,reason:d.reason,expected:Number.isSafeInteger(d.expected)&&d.expected>=0?d.expected:null,observed:Number.isSafeInteger(d.observed)&&d.observed>=0?d.observed:null}:null;const a=alertDiagnostic;const warning=a&&['context','limit','temporary-restriction','network-error','unknown-alert','delivery-timeout','handoff-proof'].includes(a.kind)?{kind:a.kind,text:String(a.text||'').slice(0,240)}:null;t.log.push({at:now,event,phase,base,before,after,elapsedSec:age,inputDiagnostic:diagnostic,alertDiagnostic:warning,operationMs:Number.isFinite(operationMs)&&!['handoff-start','handoff-adopt','handoff-failed','handoff-cancel','handoff-confirm'].includes(event)?Math.max(0,Math.round(operationMs)):null,handoffQueueMs:event==='handoff-start'&&Number.isFinite(operationMs)?Math.max(0,Math.round(operationMs)):null,handoffDurationMs:['handoff-adopt','handoff-failed','handoff-cancel','handoff-confirm'].includes(event)&&Number.isFinite(operationMs)?Math.max(0,Math.round(operationMs)):null});if(t.log.length>TIMING_LOG_LIMIT)t.log.splice(0,t.log.length-TIMING_LOG_LIMIT);
 return after;
}
function timingCsv(j){const rows=[['timestamp_iso','event','phase','configured_min_minutes','interval_before_minutes','interval_after_minutes','seconds_since_previous_submission','operation_ms','response_duration_ms','response_uncertainty_ms','post_response_wait_ms','cycle_duration_ms','handoff_queue_ms','handoff_duration_ms','input_stage','input_reason','expected_chars','observed_chars','alert_kind','alert_text']];for(const e of j.timing?.log||[])rows.push([new Date(e.at).toISOString(),e.event,e.phase,e.base,e.before,e.after,e.elapsedSec??'',e.event==='response-complete'?'':e.operationMs??'',e.responseDurationMs??'',e.responseUncertaintyMs??'',e.postResponseWaitMs??'',e.cycleDurationMs??'',e.handoffQueueMs??'',e.handoffDurationMs??'',e.inputDiagnostic?.stage??'',e.inputDiagnostic?.reason??'',e.inputDiagnostic?.expected??'',e.inputDiagnostic?.observed??'',e.alertDiagnostic?.kind??'',e.alertDiagnostic?.text??'']);const csv=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};return '\ufeff'+rows.map(r=>r.map(csv).join(',')).join('\r\n')+'\r\n';}
