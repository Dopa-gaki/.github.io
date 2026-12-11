// Independent cleanup of retired URLs using only the visible Archive menu.
async function archivePage(expected,deadline){
 const same=u=>{try{const p=new URL(u,location.origin);return p.origin==='https://chatgpt.com'&&p.pathname.replace(/\/$/,'')===new URL(expected).pathname;}catch{return false;}};
 const safe=()=>Date.now()<deadline&&same(location.href)&&!document.hasFocus();
 const visible=e=>!!e&&e.isConnected&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
 const alerts=()=>[...document.querySelectorAll('[role="alert"],[role="alertdialog"],[role="dialog"],[data-sonner-toast],[role="status"]')].filter(e=>visible(e)&&!e.closest('[data-message-author-role]'));
 const label=e=>String(e.getAttribute('aria-label')||e.innerText||'').trim();
 const notice=e=>[e.innerText,e.getAttribute('aria-label')].filter(Boolean).join(' ').trim();
 const success=()=>alerts().some(e=>/^(?:(?:chat|conversation) (?:has been |was )?archived|archived (?:chat|conversation)|(?:チャット|会話)(?:をアーカイブしました|がアーカイブされました)|アーカイブしました)(?:[。.!！\s]|$)/i.test(notice(e)));
 const blocked=()=>alerts().some(e=>{const t=notice(e);return t&&!success()&&(e.getAttribute('role')!=='status'||e.matches('[data-sonner-toast]')||/limit|restrict|error|warning|利用|制限|上限|エラー|警告/i.test(t));})||[...document.querySelectorAll('button[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="生成を停止"]')].some(visible);
 const menus=()=>[...document.querySelectorAll('[role="menu"]')].filter(visible);
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 if(!safe()||blocked()||success()||menus().length)return 'not-ready';
 const matches=[...new Set(document.querySelectorAll('nav a[href],aside a[href],#stage-slideover-sidebar a[href],[data-testid="history"] a[href],a[data-testid^="history-item"][href],[data-testid^="history-item"] a[href]'))].filter(a=>visible(a)&&same(a.href)&&!a.closest('[data-message-author-role]'));
 if(matches.length!==1)return 'target-not-visible';
 const link=matches[0];
 // Hover-only controls may already exist at opacity zero, or be rendered on hover.
 const menuTrigger=e=>visible(e)&&!e.disabled&&e.getAttribute('aria-disabled')!=='true'&&!e.closest('[inert],[aria-hidden="true"]')&&(e.getAttribute('aria-haspopup')==='menu'||/^(?:more options|conversation options|open conversation menu|open conversation options|chat options|その他のオプション|会話のオプション|チャットのオプション)$/i.test(label(e))||/^history-item-[\w-]+-options$/i.test(e.getAttribute('data-testid')||''));
 const rows=[];
 for(let row=link,i=0;row&&i<4;row=row.parentElement,i++){
  if(row.matches('nav,aside,main,body,html')||[...row.querySelectorAll('a[href]')].some(a=>/\/c\/[a-z0-9-]+\/?$/i.test(a.pathname)&&!same(a.href)))break;
  rows.push(row);
 }
 const findButton=()=>{for(const row of rows){const b=[...row.querySelectorAll('button,[role="button"]')].filter(menuTrigger);if(b.length>1)return {ambiguous:true};if(b.length===1)return {button:b[0]};}return {};};
 let found=findButton();
 if(!found.button&&!found.ambiguous){
  // Standard DOM events can reveal JS-managed controls, but do not simulate native CSS :hover.
  for(const row of rows){if(!safe()||blocked()||!link.isConnected||!same(link.href))return 'not-ready';
   if(typeof PointerEvent==='function'){row.dispatchEvent(new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}));row.dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'}));}
   row.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));row.dispatchEvent(new MouseEvent('mouseenter'));
   await sleep(150);found=findButton();if(found.button||found.ambiguous)break;
  }
 }
 if(found.ambiguous)return 'ambiguous-menu';
 const button=found.button;
 if(!button||!safe()||blocked()||!link.isConnected||!same(link.href))return 'menu-not-found';
 // Keyboard focus is a normal way to reveal hover/focus menu controls.
 button.focus({preventScroll:true});
 if(!safe()||blocked()||!menuTrigger(button)||findButton().button!==button)return 'not-ready';
 // Some menus open on pointerdown, others on click. Never toggle an already-open menu.
 if(typeof PointerEvent==='function'){
  button.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,button:0,buttons:1,pointerType:'mouse',isPrimary:true}));
  await sleep(150);
 }
 if(!safe()||blocked())return 'not-ready';
 if(!menus().length&&button.getAttribute('aria-expanded')!=='true')button.click();
 let menu=null;
 for(let i=0;i<20;i++){if(!safe()||blocked())return 'not-ready';const m=menus();if(m.length>1)return 'ambiguous-menu';if(m.length===1){menu=m[0];break;}await sleep(150);}
 if(!menu||!link.isConnected||!button.isConnected||!same(link.href))return 'menu-not-found';
 const controls=button.getAttribute('aria-controls');
 if(controls&&menu.id!==controls)return 'ambiguous-menu';
 const options=[...menu.querySelectorAll('[role="menuitem"],button')].filter(e=>visible(e)&&/^(?:archive|archive chat|アーカイブ|アーカイブする|チャットをアーカイブ)$/i.test(label(e)));
 if(options.length!==1||!safe()||blocked()||menus().length!==1)return 'archive-not-found';
 if(!safe())return 'not-ready';options[0].click();
 for(let i=0;i<40;i++){if(success())return 'archived';await sleep(200);}
 // A click without positive evidence is never repeated automatically.
 return link.isConnected?'uncertain':'row-removed-unconfirmed';
}
// Only retry outcomes known to have occurred before clicking Archive.
function archiveRetryable(h){return !h.archivedAt&&!['inflight','uncertain'].includes(h.archiveState)&&(!h.archiveResult||['not-ready','target-not-visible','ambiguous-menu','menu-not-found','archive-not-found','tab-missing'].includes(h.archiveResult));}
function resetArchiveAttempt(h){h.archiveState='waiting';h.archiveAttempts=0;h.archiveOpened=false;h.archiveNext=0;h.archiveRetryVersion=1;delete h.archiveResult;}
async function archiveOldChat(jobs){
 if((await get()).paused)return;
 const now=Date.now();
 // Recover pre-click failures once on upgrade; never retry uncertain clicks.
 let migrated=false;
 for(const job of jobs)for(const h of (job.chatHistory||[]).slice(1))if(archiveEligible(job,h.url,jobs)&&h.archiveState==='failed'&&h.archiveRetryVersion!==1&&archiveRetryable(h)){resetArchiveAttempt(h);migrated=true;}
 if(migrated)await save(jobs,false);
 const queue=[];
 for(const job of jobs)for(const h of (job.chatHistory||[]).slice(1))if(archiveEligible(job,h.url,jobs)&&archiveRetryable(h)&&h.archiveState!=='failed'&&(!h.archiveNext||h.archiveNext<=now))queue.push({j:job,h});
 queue.sort((a,b)=>(a.h.archiveLastTried||0)-(b.h.archiveLastTried||0)||(a.h.retiredAt||0)-(b.h.retiredAt||0));
 const {j,h}=queue[0]||{};
 if(!h)return;
 const u=h.url;h.archiveLastTried=now;h.archiveRetryVersion=1;
 const tabs=(await chrome.tabs.query({url:'https://chatgpt.com/*'})).filter(t=>chatURL(t.url)===u);
 if(tabs.some(t=>t.active||jobs.some(x=>x.tabId===t.id||x.handoffTabId===t.id))){h.archiveNext=now+60000;h.archiveState='waiting';await save(jobs,false);return;}
 let t=tabs.find(x=>x.status==='complete'&&(!x.pendingUrl||chatURL(x.pendingUrl)===u));
 if(!t){
  if(!tabs.length){
   if(h.archiveOpened){h.archiveState='failed';h.archiveResult='tab-missing';await save(jobs,false);return;}
   h.archiveOpened=true;h.archiveState='waiting';h.archiveNext=now+60000;await save(jobs,false);
   if(!(await get()).paused)await createJobTab(j,u,false,false);
  }else{h.archiveNext=now+60000;h.archiveState='waiting';await save(jobs,false);}
  return;
 }
 // Record before acting: if the worker stops after the click, do not retry blindly.
 h.archiveState='inflight';h.archiveAttempts=(h.archiveAttempts||0)+1;await save(jobs,false);
 if((await get()).paused){h.archiveState='waiting';await save(jobs,false);return;}
 let result='uncertain';
 try{const fresh=await chrome.tabs.get(t.id);if(fresh.active||chatURL(fresh.url)!==u||(fresh.pendingUrl&&chatURL(fresh.pendingUrl)!==u))result='not-ready';else result=(await writeScript({target:{tabId:t.id},func:archivePage,args:[u]},12000))[0]?.result||'uncertain';}catch{}
 h.archiveResult=result;
 if(result==='archived'){
  h.archivedAt=Date.now();h.archiveState='archived';await save(jobs,false);
  for(const old of tabs){try{const fresh=await chrome.tabs.get(old.id);if(!fresh.active&&chatURL(fresh.url)===u&&(!fresh.pendingUrl||chatURL(fresh.pendingUrl)===u))await chrome.tabs.remove(old.id);}catch{}}
 }else{
  h.archiveState=['uncertain','row-removed-unconfirmed'].includes(result)?'uncertain':h.archiveAttempts>=3?'failed':'waiting';
  h.archiveNext=Date.now()+300000;await save(jobs,false);
 }
}
