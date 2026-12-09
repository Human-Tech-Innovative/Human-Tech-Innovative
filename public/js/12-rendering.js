/* ---------- rendering ---------- */
function renderWho(){const w=$('#who');if(!w)return;if(!me.id){w.innerHTML='';return}
 w.className='mg who'+(st.menu==='__me'?' open':'');
 const myE=get('employees',myEmp());
 w.innerHTML=`<button class="mgb" data-menu="__me" aria-label="Your account — ${esc(me.name)}" title="${esc(me.name)}" aria-expanded="${st.menu==='__me'}">${avHTML(myE,me.name)}</button>
 <div class="mdd"><div class="wb"><div class="wbt">${avHTML(myE,me.name,'av lg')}<div><b>${esc(myE?empFull(myE):me.name)}</b>${myE?.designation||me.designation?`<div class="muted" style="font-size:12px">${esc(myE?.designation||me.designation)}</div>`:''}</div></div><div class="muted" style="font-size:12px">${esc(me.email)}</div><div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px">${me.roles.map(r=>`<span class="pill p-acc">${esc(r)}</span>`).join('')}</div></div>
 <button class="ml" data-act="chpw">Change password</button>${canInstall()?'<button class="ml" data-act="installapp">Install app</button>':''}<button class="ml" data-act="logout">Sign out</button></div>`}
function setTitle(nm){nm=String(nm||'').trim();if(!nm)return;if(document.title!==nm)document.title=nm;try{localStorage.setItem('erp_title',nm)}catch(e){}}
function brandHTML(){const nm=company.name||'Human Tech Innovative Technology';if(company.name)setTitle(company.name);return (company.logo?`<img class="logo" src="${esc(company.logo)}" alt="">`:`<div class="mark">${esc(initials(nm))}</div>`)+`<span class="bt"><b>${esc(nm)}</b><span class="tag">Manufacturing ERP</span></span>`}
function navLinks(it){const secs=[...new Set(it.map(x=>x[2]||''))];return secs.map(sc=>(secs.length>1&&sc?`<div class="mh">${esc(sc)}</div>`:'')+it.filter(x=>(x[2]||'')===sc).map(([k,l])=>`<a href="#${k}" class="${st.view===k?'on':''}">${esc(l)}</a>`).join('')).join('')}
function renderChrome(){
 $('#brand').innerHTML=brandHTML();
 requestAnimationFrame(()=>{const h=$('#nav')?.offsetHeight;if(h)document.documentElement.style.setProperty('--navh',h+'px')});
 const groups=navOrdered().map(([g,it])=>[g,it.filter(([k])=>canSee(k))]).filter(([,it])=>it.length);
 $('#lnchBtn').innerHTML=LNCH_ICON('grid');
 $('#menus').innerHTML=groups.map(([g,it])=>g==='Home'?`<div class="mg ${st.view==='dash'?'on':''}" style="--gc:var(--g-home)"><a class="mgb" href="#dash">Home</a></div>`
  :`<div class="mg ${it.some(([k])=>k===st.view)?'on':''} ${st.menu===g?'open':''}" data-g="${esc(g)}" style="--gc:var(--g-${g.toLowerCase()})"><button class="mgb" data-menu="${esc(g)}" aria-expanded="${st.menu===g}">${esc(g)}<span class="cv">▼</span></button><div class="mdd">${navLinks(it)}</div></div>`).join('')
  +`<div class="mg more ${st.menu==='__more'?'open':''}" id="moreMg" hidden style="--gc:var(--g-setup)"><button class="mgb" data-menu="__more" aria-expanded="${st.menu==='__more'}">More<span class="cv">▼</span></button><div class="mdd">${groups.filter(([g])=>g!=='Home').map(([g,it])=>`<div class="mo" data-g="${esc(g)}" style="--gc:var(--g-${g.toLowerCase()})"><div class="mh">${esc(g)}</div>${it.map(([k,l])=>`<a href="#${k}" class="${st.view===k?'on':''}">${esc(l)}</a>`).join('')}</div>`).join('')}</div></div>`;
 fitMenus();
 renderWho();
 $('#sync').innerHTML=mode==='live'?(stale?'<span class="dot local"></span>Reconnecting…':'<span class="dot live"></span>Live'):'<span class="dot"></span>Connecting…';
}
// Groups that don't fit on the menu bar move, from the right, into "More".
function fitMenus(){const m=$('#menus'),more=$('#moreMg');if(!m||!more)return;const gs=[...m.querySelectorAll(':scope>.mg[data-g]')];
 gs.forEach(g=>g.classList.remove('ovf'));more.hidden=true;more.classList.remove('on');more.querySelectorAll('.mo').forEach(x=>x.classList.remove('show'));
 if(innerWidth<=760)return;const avail=m.clientWidth,gap=2;let total=[...m.children].filter(x=>!x.hidden).reduce((t,x)=>t+x.offsetWidth+gap,0);if(total<=avail)return;
 more.hidden=false;total+=more.offsetWidth+gap;
 for(let i=gs.length-1;i>=0&&total>avail;i--){total-=gs[i].offsetWidth+gap;gs[i].classList.add('ovf');more.querySelector(`.mo[data-g="${CSS.escape(gs[i].dataset.g)}"]`)?.classList.add('show');if(gs[i].classList.contains('on'))more.classList.add('on')}}
window.addEventListener('resize',()=>{cancelAnimationFrame(fitMenus.r);fitMenus.r=requestAnimationFrame(fitMenus)});
// Desktop: only one menu open at a time. Moving to another menu while one is open (by click) switches to it;
// after picking a page the dropdown hides until the mouse leaves the menu bar.
$('#nav').addEventListener('mouseover',e=>{if(innerWidth<=760||!matchMedia('(hover:hover)').matches)return;const g=e.target.closest('#nav .mg');
 if(g&&st.menu&&g.querySelector(':scope>.mgb')?.dataset.menu!==st.menu){st.menu=null;renderChrome()}});
$('#nav').addEventListener('mouseleave',()=>$('#menus').classList.remove('picked'));
$('#menus').addEventListener('mouseleave',()=>$('#menus').classList.remove('picked'));
function render(){
 renderChrome();queueMicrotask(ovSync);const v=st.view;let h='';
 if(me.id&&!ready&&mode!=='local'){V.innerHTML=`<div class="pload">${loaderHTML('Loading…')}</div>`;return}
 if(mode==='live'&&ready&&viewerOnly())h+=`<div class="note">You can view this ERP but can’t make changes yet. Ask the ERP admin to give you a role under Users &amp; Roles.</div>`;
 if(me.id&&!canSee(v))h+=noAccessHTML();
 else if(ENT[v])h+=st.draft?formHTML(v):listHTML(v);
 else if(TXN_REG[v])h+=txnHTML();
 else h+=({expiry:expiryHTML,gpdash:gpdashHTML,boereg:boeregHTML,exbondreg:exbondRegHTML,roles:rolesHTML,apprflow:apprHTML,series:seriesHTML,printdesign:printDesignHTML,colsetup:colSetupHTML,binstock:binHTML,products:productsHTML,dash:homeHTML,company:companyHTML,users:usersHTML,stock:stockHTML,batches:batchHTML,ledger:ledgerHTML,plan:planHTML,sched:schedHTML,attreg:attRegHTML,leavebal:leaveBalHTML,payslips:payslipsHTML,orgchart:orgChartHTML,hrdash:hrDashHTML,plantdash:dashHTML,menuorder:menuOrderHTML,roster:rosterHTML,auditlog:auditHTML}[v])();
 $('#view').innerHTML=h;if(v==='dash')fitHub();
 $('#view').querySelectorAll('[data-p]').forEach(el=>{if(!canSee(el.dataset.p))el.remove()});
 enhanceSelects($('#view'));
 if(!st.draft&&!['dash','company','users','roles','apprflow','series','menuorder','printdesign','colsetup'].includes(v)&&$('#view table')){const pane=$('#view .pane'),hasX=[...document.querySelectorAll('#view .btn')].some(b=>/excel/i.test(b.textContent)),btn=(hasX?'':'<button class="btn" data-act="tbl-xlsx">Export Excel</button>')+'<button class="btn" data-act="repprint">Export PDF</button>';if(pane)pane.insertAdjacentHTML('beforeend',btn);else $('#view .head')?.insertAdjacentHTML('afterend',`<div class="pane">${btn}</div>`)}
 $('#view').style.setProperty('--gc',`var(--g-${(grpOf(v)||'Home').toLowerCase()})`);
 if(ENT[v]&&!st.draft)fillRows();
 if(['stock','ledger','batches','expiry','binstock'].includes(v)||TXN_REG[v])fillReport();
}

