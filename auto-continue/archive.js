// Independent cleanup of retired URLs using only the visible Archive menu.
async function archivePage(expected){
 const same=u=>{try{const p=new URL(u,location.origin);return p.origin==='https://chatgpt.com'&&p.pathname.replace(/\/$/,'')===new URL(expected).pathname;}catch{return false;}};
 const safe=()=>same(location.href)&&!document.hasFocus();
 const visible=e=>!!e&&e.isConnected&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
 const alerts=()=>[...document.querySelectorAll('[role="alert"],[role="alertdialog"],[role="dialog"],[data-sonner-toast],[role="status"]')].filter(e=>visible(e)&&!e.closest('[data-message-author-role]'));
 const label=e=>String(e.getAttribute('aria-label')||e.innerText||'').trim();
 const success=()=>alerts().some(e=>/^(?:chat archived|conversation archived|チャットをアーカイブしました|チャットがアーカイブされました|会話をアーカイブしました)(?:[。.!！\s]|$)/i.test(label(e)));
 const blocked=()=>alerts().some(e=>label(e)&&!success())||[...document.querySelectorAll('button[data-testid="stop-button"]')].some(visible);
 const menus=()=>[...document.querySelectorAll('[role="menu"]')].filter(visible);
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 if(!safe()||blocked()||success()||menus().length)return 'not-ready';
 const matches=[...new Set(document.querySelectorAll('nav a[href],aside a[href],#stage-slideover-sidebar a[href],[data-testid="history"] a[href]'))].filter(a=>visible(a)&&same(a.href)&&!a.closest('[data-message-author-role]'));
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
 button.click();
 let menu=null;
 for(let i=0;i<8;i++){if(!safe()||blocked())return 'not-ready';const m=menus();if(m.length>1)return 'ambiguous-menu';if(m.length===1){menu=m[0];break;}await sleep(150);}
 if(!menu||!link.isConnected||!button.isConnected||!same(link.href))return 'menu-not-found';
 const controls=button.getAttribute('aria-controls');
 if(controls&&menu.id!==controls)return 'ambiguous-menu';
 const options=[...menu.querySelectorAll('[role="menuitem"],button')].filter(e=>visible(e)&&/^(?:archive|archive chat|アーカイブ|アーカイブする|チャットをアーカイブ)$/i.test(label(e)));
 if(options.length!==1||!safe()||blocked()||menus().length!==1)return 'archive-not-found';
 options[0].click();
 for(let i=0;i<20;i++){if(success())return 'archived';await sleep(200);}
 // A click without positive evidence is never repeated automatically.
 return 'uncertain';
}
async function archiveOldChat(jobs){
 if((await get()).paused)return;
 const now=Date.now();
 let j,h;
 for(const job of jobs){const item=(job.chatHistory||[]).slice(1).find(x=>archiveEligible(job,x.url,jobs)&&!['inflight','uncertain','failed'].includes(x.archiveState)&&(!x.archiveNext||x.archiveNext<=now));if(item){j=job;h=item;break;}}
 if(!h)return;
 const u=h.url;
 const tabs=(await chrome.tabs.query({url:'https://chatgpt.com/*'})).filter(t=>chatURL(t.url)===u);
 if(tabs.some(t=>t.active||jobs.some(x=>x.tabId===t.id||x.handoffTabId===t.id))){h.archiveNext=now+60000;h.archiveState='waiting';await save(jobs,false);return;}
 let t=tabs.find(x=>x.status==='complete'&&(!x.pendingUrl||chatURL(x.pendingUrl)===u));
 if(!t){
  if(!tabs.length){
   if(h.archiveOpened){h.archiveState='failed';await save(jobs,false);return;}
   h.archiveOpened=true;h.archiveState='waiting';h.archiveNext=now+60000;await save(jobs,false);
   if(!(await get()).paused)await chrome.tabs.create({url:u,active:false});
  }else{h.archiveNext=now+60000;h.archiveState='waiting';await save(jobs,false);}
  return;
 }
 // Record before acting: if the worker stops after the click, do not retry blindly.
 h.archiveState='inflight';h.archiveAttempts=(h.archiveAttempts||0)+1;await save(jobs,false);
 if((await get()).paused){h.archiveState='waiting';await save(jobs,false);return;}
 let result='uncertain';
 try{const fresh=await chrome.tabs.get(t.id);if(fresh.active||chatURL(fresh.url)!==u||(fresh.pendingUrl&&chatURL(fresh.pendingUrl)!==u))result='not-ready';else result=(await chrome.scripting.executeScript({target:{tabId:t.id},func:archivePage,args:[u]}))[0]?.result||'uncertain';}catch{}
 h.archiveResult=result;
 if(result==='archived'){
  h.archivedAt=Date.now();h.archiveState='archived';await save(jobs,false);
  for(const old of tabs){try{const fresh=await chrome.tabs.get(old.id);if(!fresh.active&&chatURL(fresh.url)===u&&(!fresh.pendingUrl||chatURL(fresh.pendingUrl)===u))await chrome.tabs.remove(old.id);}catch{}}
 }else{
  h.archiveState=result==='uncertain'?'uncertain':h.archiveAttempts>=3?'failed':'waiting';
  h.archiveNext=Date.now()+300000;await save(jobs,false);
 }
}
