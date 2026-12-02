/* ---------- menu launcher: module tiles + search + section-wise links ---------- */
const LNCH_PATHS={grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
 Home:'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
 Masters:'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
 Procurement:'M3 4h2l2.4 11h11l2-8H6.2M9 20.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
 Stores:'M3 21V9l9-5 9 5v12M7 21v-8h10v8M7 17h10',Security:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',EXIM:'M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
 Quality:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6',Production:'M3 21V10l6 4V10l6 4V6h6v15zM7 17h2m3 0h2m3 0h2',
 Sales:'M3 20h18M5 16l5-5 4 4 6-7m-6 0h6v6',Inventory:'M3 7l9-4 9 4-9 4zm0 0v10l9 4 9-4V7m-9 4v10',
 HR:'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-6 9c0-3.3 2.7-6 6-6s6 2.7 6 6m2-9a2.5 2.5 0 1 0 0-5m4 14c0-2.8-1.8-5-4-5.6',
 Setup:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4 0a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
 link:'M5 19c1-6 5-9 11-9V6l5 6-5 6v-4c-5 0-8 1.5-11 5z',star:'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z'};
const LNCH_ICON=(k,cls='')=>`<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${LNCH_PATHS[k]||LNCH_PATHS.grid}"/></svg>`;
const LN={mod:null,q:''};
function lnchGroups(){return navOrdered().map(([g,it])=>[g,it.filter(([k])=>canSee(k))]).filter(([,it])=>it.length)}
function openLauncher(){const g=lnchGroups();LN.mod=g.find(([,it])=>it.some(([k])=>k===st.view))?.[0]||(g.find(([n])=>n!=='Home')||g[0])[0];LN.q='';
 let el=$('#launcher');if(!el){el=document.createElement('div');el.id='launcher';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','All menus');document.body.appendChild(el)}
 el.hidden=false;document.body.classList.add('lnch-open');st.menu=null;$('#nav').classList.remove('open');drawLauncher();setTimeout(()=>$('#lnq')?.focus(),30);ovSync()}
function closeLauncher(){const el=$('#launcher');if(el&&!el.hidden){el.hidden=true;document.body.classList.remove('lnch-open');ovSync()}}
function drawLauncher(){const el=$('#launcher');if(!el)return;const groups=lnchGroups(),q=LN.q.toLowerCase().trim();
 const sect=(title,items,hi)=>`<section class="lsec"><h3${hi?' class="hi"':''}>${esc(title)}</h3><div class="llinks">${items.map(([k,l])=>{const on=scHas(k);return `<div class="lrow"><a href="#${k}" class="${st.view===k?'on':''}">${LNCH_ICON('link','la')}<span>${esc(l)}</span></a><button type="button" class="lplus${on?' on':''}" data-sc-add="${esc(k)}" aria-pressed="${on}" aria-label="${on?'Remove':'Add'} ${esc(l)} ${on?'from':'to'} shortcuts" title="${on?'Shortcut se hatao':'Shortcut me add karo'}">${on?'✓':'+'}</button></div>`}).join('')}</div></section>`;
 let body='';
 if(q){for(const [g,it] of groups){const m=it.filter(([k,l,sc])=>(l+' '+g+' '+(sc||'')).toLowerCase().includes(q));if(m.length)body+=sect(g,m,true)}if(!body)body=`<p class="lempty">No menu matches “${esc(LN.q)}”.</p>`}
 else{const it=(groups.find(([g])=>g===LN.mod)||groups[0])[1],secs=[...new Set(it.map(x=>x[2]||LN.mod))];secs.forEach((sc,i)=>{body+=sect(sc,it.filter(x=>(x[2]||LN.mod)===sc),i>0)})}
 el.innerHTML=`<button class="lclose" data-lx aria-label="Close menu">✕</button><div class="lin">
 <div class="ltiles">${groups.map(([g])=>`<button class="ltile${!q&&g===LN.mod?' on':''}" data-lmod="${esc(g)}"><span class="lic">${LNCH_ICON(g)}</span><span class="lt">${esc(g)}</span></button>`).join('')}</div>
 <div class="lsearch"><input id="lnq" placeholder="Search here…" autocomplete="off" value="${esc(LN.q)}" aria-label="Search menus">${'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm9 3l-4.5-4.5"/></svg>'}</div>
 <div class="lbody">${body}</div></div>`}
document.addEventListener('click',e=>{const el=$('#launcher');if(!el||el.hidden)return;
 if(e.target.closest('[data-lx]')){closeLauncher();return}const t=e.target.closest('[data-lmod]');if(t){LN.mod=t.dataset.lmod;LN.q='';drawLauncher();return}
 if(e.target.closest('#launcher .llinks a'))closeLauncher()});
document.addEventListener('input',e=>{if(e.target.id==='lnq'){LN.q=e.target.value;const pos=e.target.selectionStart;drawLauncher();const i=$('#lnq');i.focus();i.setSelectionRange(pos,pos)}});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&me.id){e.preventDefault();$('#launcher')&&!$('#launcher').hidden?closeLauncher():openLauncher();return}
 if(e.key==='Escape'&&$('#launcher')&&!$('#launcher').hidden){e.stopPropagation();closeLauncher()}
 if(e.key==='Enter'&&e.target.id==='lnq'){const a=$('#launcher .llinks a');if(a){location.hash=a.getAttribute('href');closeLauncher()}}},true);

