function handoffOwner(jobs){
 const active=jobs.filter(j=>!j.cancelledHandoff&&(j.enabled||/^(?:専用タブ作成中|送信処理中|自動復旧処理中|引き継ぎ再送信中)/.test(j.status||'')));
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
function jobWarnings(j,s,now=Date.now()){
 const reasons=[];const status=String(j.status||'');
 if(duplicateHandoff(s.jobs||[],j,j.id))reasons.push('別ジョブと同一の引き継ぎ指示');
 if(s.paused&&s.pauseKind==='restriction'&&j.enabled)reasons.push('サービス側の制限により保留');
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
function effectiveInterval(j){const base=intervalFloor(j);const n=j.timing?.minutes;return j.adaptive===false||!Number.isFinite(n)?base:Math.max(base,Math.min(Math.max(base,TIMING_MAX_MINUTES),Math.ceil(n)));}
function timingState(j){if(!j.timing||typeof j.timing!=='object')j.timing={};const t=j.timing;t.minutes=effectiveInterval(j);if(!Array.isArray(t.log))t.log=[];return t;}
function resetTiming(j,resetLearned=false){const t=timingState(j);t.cycle=false;t.busyAt=0;t.clean=0;if(resetLearned){t.minutes=intervalFloor(j);t.samples=0;}return t;}
const TIMING_EVENTS=new Set('attempt submitted regular-enter-submitted regular-enter-unconfirmed busy editor-input-unacknowledged no-editor insert-empty insert-uncertain draft send-missing send-disabled ambiguous-editor send-ambiguous send-uncertain send-unavailable unknown-alert delivery-timeout delivery-retry-clicked network-error wrong-page limit temporary-restriction context script-error unknown tab-created tab-loading handoff-wait handoff-paced auto-recovery handoff-proof-wait handoff-proof-timeout handoff-proof-mismatch handoff-target-mismatch foreign-handoff cancel-recovery handoff-manual handoff-adopt continuation-scheduled continuation-submitted handoff-clicked handoff-enter handoff-enter-unsent handoff-same-tab-retry handoff-verified handoff-url-acquired handoff-url-only handoff-url-check handoff-start manual-run settings resume stop restriction-resume handoff-cancel handoff-confirm handoff-user-reviewed handoff-queued handoff-failed adaptive-on adaptive-off'.split(' '));
function recordTiming(j,event,now=Date.now(),operationMs=null,inputDiagnostic=null,alertDiagnostic=null){
 event=TIMING_EVENTS.has(event)?event:'unknown';const before=effectiveInterval(j);const t=timingState(j);const phase=j.transition||Number.isFinite(j.handoffQueuedAt)?'handoff':'regular';const base=intervalFloor(j);const max=Math.max(base,TIMING_MAX_MINUTES);const age=Number.isFinite(j.last)&&now>=j.last?Math.round((now-j.last)/1000):null;
 const eligible=j.adaptive!==false&&phase==='regular'&&t.cycle===true&&age!==null&&age>=Math.max(0,(before-1)*60)&&age<=(max+5)*60;
 if(event==='busy'){
  if(eligible)t.busyAt=Math.max(t.busyAt||0,age);else resetTiming(j);
 }else if(event==='submitted'){
  if(eligible&&t.busyAt>0){t.minutes=Math.min(max,Math.max(before,Math.ceil(t.busyAt/60)+2));t.samples=(t.samples||0)+1;t.clean=0;}
  else if(eligible&&age<=(before+3)*60){t.samples=(t.samples||0)+1;t.clean=(t.clean||0)+1;if(t.clean>=5){t.minutes=Math.max(base,Math.floor(before*0.8));t.clean=0;}}
  else t.clean=0;
  t.busyAt=0;t.cycle=phase==='regular'&&j.adaptive!==false;
 }else if(event!=='attempt')resetTiming(j);
 const after=effectiveInterval(j);const allowedStages=['existing-draft','settle','button-wait','before-click'];const allowedReasons=['editor-input-unacknowledged','unmatched-or-unverified','unowned-draft','editor-replaced','empty','text-mismatch','send-missing','send-disabled','editor-or-button-changed','editor-rebound','busy-before-click','unowned-matching-draft','marker-match','marker-rebound','marker-mismatch','marker-duplicate','marker-length-mismatch','marker-checksum-mismatch','stale-draft-replaced','stale-draft-changed','marker-start-mismatch','marker-end-mismatch','marker-body-empty','editor-page-changed','editor-multiple','editor-not-editable','editor-not-found','overwrite-not-authorized','overwrite-active-or-page','overwrite-editor-mismatch','overwrite-unmarked-protected'];const d=inputDiagnostic;const diagnostic=d&&allowedStages.includes(d.stage)&&allowedReasons.includes(d.reason)?{stage:d.stage,reason:d.reason,expected:Number.isSafeInteger(d.expected)&&d.expected>=0?d.expected:null,observed:Number.isSafeInteger(d.observed)&&d.observed>=0?d.observed:null}:null;const a=alertDiagnostic;const warning=a&&['context','limit','temporary-restriction','network-error','unknown-alert','delivery-timeout','handoff-proof'].includes(a.kind)?{kind:a.kind,text:String(a.text||'').slice(0,240)}:null;t.log.push({at:now,event,phase,base,before,after,elapsedSec:age,inputDiagnostic:diagnostic,alertDiagnostic:warning,operationMs:Number.isFinite(operationMs)&&!['handoff-start','handoff-adopt','handoff-failed','handoff-cancel','handoff-confirm'].includes(event)?Math.max(0,Math.round(operationMs)):null,handoffQueueMs:event==='handoff-start'&&Number.isFinite(operationMs)?Math.max(0,Math.round(operationMs)):null,handoffDurationMs:['handoff-adopt','handoff-failed','handoff-cancel','handoff-confirm'].includes(event)&&Number.isFinite(operationMs)?Math.max(0,Math.round(operationMs)):null});if(t.log.length>TIMING_LOG_LIMIT)t.log.splice(0,t.log.length-TIMING_LOG_LIMIT);
 return after;
}
function timingCsv(j){const rows=[['timestamp_iso','event','phase','configured_min_minutes','interval_before_minutes','interval_after_minutes','seconds_since_previous_submission','operation_ms','handoff_queue_ms','handoff_duration_ms','input_stage','input_reason','expected_chars','observed_chars','alert_kind','alert_text']];for(const e of j.timing?.log||[])rows.push([new Date(e.at).toISOString(),e.event,e.phase,e.base,e.before,e.after,e.elapsedSec??'',e.operationMs??'',e.handoffQueueMs??'',e.handoffDurationMs??'',e.inputDiagnostic?.stage??'',e.inputDiagnostic?.reason??'',e.inputDiagnostic?.expected??'',e.inputDiagnostic?.observed??'',e.alertDiagnostic?.kind??'',e.alertDiagnostic?.text??'']);const csv=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};return '\ufeff'+rows.map(r=>r.map(csv).join(',')).join('\r\n')+'\r\n';}
