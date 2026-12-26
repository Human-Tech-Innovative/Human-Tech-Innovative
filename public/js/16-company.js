/* ---- company ---- */
const UI_FONTS={'Aptos Display':'','Aptos':'','Segoe UI':'','Calibri':'','Arial':'','Verdana':'','Inter':'Inter:wght@400;500;600;700','Roboto':'Roboto:wght@400;500;700','Poppins':'Poppins:wght@400;500;600;700','Open Sans':'Open+Sans:wght@400;500;600;700','Noto Sans':'Noto+Sans:wght@400;500;600;700','Nunito Sans':'Nunito+Sans:wght@400;600;700','IBM Plex Sans':'IBM+Plex+Sans:wght@400;500;600;700','Lato':'Lato:wght@400;700'};
// Laptop / desktop: the home screen fits the screen height exactly — six boxes in two rows, each box scrolls inside.
// Smaller screens (tablet / phone): boxes stack, each shows about 10 rows and scrolls.
function fitHub(){const h=$('.hub');if(!h)return;const z=n(document.documentElement.style.zoom)||1,fit=innerWidth/z>1000&&innerHeight/z>=560;h.classList.toggle('fit',fit);
 if(!fit){h.style.height='';return}const pb=parseFloat(getComputedStyle($('.main')||document.body).paddingBottom)||0;h.style.height=Math.max(380,(innerHeight-h.getBoundingClientRect().top)/z-pb-2)+'px';
 const de=document.documentElement;for(let i=0;i<3;i++){const ov=de.scrollHeight-de.clientHeight;if(ov<=1)break;h.style.height=Math.max(380,parseFloat(h.style.height)-ov/z)+'px'}}
addEventListener('resize',()=>requestAnimationFrame(fitHub));
let MODRAG=null;
document.addEventListener('dragstart',e=>{const li=e.target.closest?.('#molist li');if(!li)return;MODRAG=li.dataset.g;li.classList.add('drag');e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',MODRAG)}catch(x){}});
document.addEventListener('dragover',e=>{const li=e.target.closest?.('#molist li');if(!li||!MODRAG)return;e.preventDefault();document.querySelectorAll('#molist li.over').forEach(x=>x.classList.remove('over'));li.classList.add('over')});
document.addEventListener('drop',e=>{const li=e.target.closest?.('#molist li');if(!li||!MODRAG)return;e.preventDefault();const L=st.mo,from=L.indexOf(MODRAG),to=L.indexOf(li.dataset.g);if(from>=0&&to>=0&&from!==to){L.splice(from,1);L.splice(to,0,MODRAG)}MODRAG=null;render()});
document.addEventListener('dragend',()=>{MODRAG=null;document.querySelectorAll('#molist li').forEach(x=>x.classList.remove('drag','over'))});
function menuOrderHTML(){if(!st.mo)st.mo=navOrdered().map(x=>x[0]);const L=st.mo,ro=!isAdmin(),cnt=g=>(NAV.find(x=>x[0]===g)?.[1]||[]).length;
 return `<div class="head"><div><div class="crumb">Setup</div><h1>Menu Order</h1></div></div>
 ${ro?'':`<div class="pane"><button class="btn pri" data-act="mo-save">Save</button><button class="btn" data-act="mo-reset">Reset to standard order</button><span class="muted" style="margin-left:auto">Drag a row, or use ↑ ↓</span></div>`}
 <section class="tab"><h2>Main menu order (All menus)</h2><div class="body"><ol class="molist" id="molist">${L.map((g,i)=>`<li draggable="${!ro}" data-g="${esc(g)}"><span class="mgrip" aria-hidden="true">⋮⋮</span><span class="mic2">${LNCH_ICON(LNCH_PATHS[g]?g:'grid')}</span><b>${esc(g)}</b><span class="muted">${cnt(g)} page${cnt(g)===1?"":"s"}</span><span class="sp"></span>
  ${ro?'':`<button class="btn sm" data-act="mo-mv" data-i="${i}" data-d="-1" ${i?'':'disabled'} aria-label="Move ${esc(g)} up">↑</button><button class="btn sm" data-act="mo-mv" data-i="${i}" data-d="1" ${i<L.length-1?'':'disabled'} aria-label="Move ${esc(g)} down">↓</button>`}</li>`).join('')}</ol>
 <p class="hint">This order is used for the module tiles in “All menus” for every user, after you click Save. Each user still sees only the modules their role allows.</p></div></section>`}
function loaderLogo(){let src=company.logo||'';if(!src)try{src=localStorage.getItem('erp_logo')||''}catch(e){}return src?`<img src="${esc(src)}" alt="">`:`<b>${esc(initials(company.name||'Human Tech'))}</b>`}
function loaderHTML(msg){return `<div class="ldr" role="status"><div class="lspin"><span class="lring"></span><span class="llogo">${loaderLogo()}</span></div>${msg?`<span class="lmsg">${esc(msg)}</span>`:''}</div>`}
const UI_SIZES=['12','13','14','15','16','17','18'];
const OT_F=[{k:'otBase',l:'OT rate based on',t:'sel',o:['Gross','Basic + DA']},{k:'otDays',l:'÷ days per month',t:'num'},{k:'otHrsDay',l:'÷ hours per day',t:'num'},{k:'otMult',l:'× multiplier (Factories Act = 2)',t:'num'},{k:'otMin',l:'Minimum OT counted (minutes)',t:'num'}];
const OT_DEF={otBase:'Gross',otDays:'26',otHrsDay:'8',otMult:'2',otMin:'30'};
const LOOK_F=[{k:'uiFont',l:'Font',t:'sel',o:Object.keys(UI_FONTS)},{k:'uiSize',l:'Font size (px) — 14 is standard',t:'sel',o:UI_SIZES}];
function applyLook(c){c=c||company;const f=UI_FONTS[c.uiFont]!==undefined?c.uiFont:'Aptos Display',g=UI_FONTS[f],r=document.documentElement;
 if(g){let l=document.getElementById('uifont');if(!l){l=document.createElement('link');l.id='uifont';l.rel='stylesheet';document.head.appendChild(l)}const href=`https://fonts.googleapis.com/css2?family=${g}&display=swap`;if(l.href!==href)l.href=href}
 r.style.setProperty('--f-ui',`"${f}",${f==='Aptos Display'?'"Aptos",':''}"Segoe UI Variable Display","Segoe UI",system-ui,-apple-system,sans-serif`);
 const z=Math.min(18,Math.max(12,n(c.uiSize)||14))/14;r.style.setProperty('--zoom',z);r.style.zoom=z===1?'':z;
 try{localStorage.setItem('erp_look',JSON.stringify({uiFont:f,uiSize:c.uiSize||''}))}catch(e){}}
const CO_F=[{k:'name',l:'Company Name',req:1,w:2},{k:'legal',l:'Legal Name',w:2},{k:'gstin',l:'GSTIN'},{k:'pan',l:'PAN'},{k:'state',l:'State (for GST)',t:'sel',o:STATE_N},{k:'lut',l:'LUT ARN (for exports)'},{k:'backdate',l:'Back-dated entries allowed for',t:'sel',o:['Master role only','Everyone']},{k:'phone',l:'Phone'},{k:'email',l:'Email'},
 {k:'address',l:'Registered Address',t:'area',w:2},{k:'plant',l:'Plant Address',t:'area',w:2},{k:'fy',l:'Financial Year Starts',t:'sel',o:['April','January']},
 {k:'shiftStart',l:'Shift Starts At',t:'time'},{k:'weeklyOff',l:'Weekly Off',t:'sel',o:['Sunday','None']},{k:'poLimit',l:'PO Approval Limit (₹) — above this only Admin approves',t:'num',w:2},
 {k:'bankName',l:'Bank Name'},{k:'bankAcc',l:'Bank Account No.'},{k:'ifsc',l:'IFSC'},{k:'invTerms',l:'Invoice Terms & Conditions',t:'area',w:2}];
let coDraft=null;
function companyHTML(){if(!coDirty){coDraft=clone(company);if(!coDraft.fy)coDraft.fy='April';if(!coDraft.shiftStart)coDraft.shiftStart='09:00';if(!coDraft.weeklyOff)coDraft.weeklyOff='Sunday'}
 const ro=!isAdmin();
 return `<div class="head"><div><div class="crumb">Setup</div><h1>Company Profile</h1></div></div>
 ${ro?'':'<div class="pane"><button class="btn pri" data-act="cosave">Save</button><span class="sep"></span><button class="btn" data-act="backup">Download full backup (JSON)</button></div>'}
 <section class="tab"><h2>Company logo</h2><div class="body"><div class="logobox"><div class="lp">${coDraft.logo?`<img src="${esc(coDraft.logo)}" alt="Company logo">`:'<span class="muted">No logo</span>'}</div>
  ${ro?'':`<div><input type="file" id="clogo" accept="image/png,image/jpeg,image/webp,image/svg+xml" aria-label="Upload company logo"><p class="hint">PNG or JPG, ideally on a white or transparent background. It shows in the top bar, on the sign-in page and on printed invoices. Click Save after choosing.</p>${coDraft.logo?'<button class="btn danger" data-act="logodel">Remove logo</button>':''}</div>`}</div></div></section>
 <section class="tab"><h2>Payroll cycle</h2><div class="body"><div class="fgrid"><div class="fld"><label for="c_payStart">Cycle starts on day of month</label>${inputHTML({k:'payStart',t:'num'},coDraft.payStart??'26',ro,`id="c_payStart" data-ck="payStart"`)}</div></div><p class="hint">Pay month M runs from this day of the previous month to the day before it in M. 26 gives 26th to 25th (pay month Jan 2027 = 26 Dec 2026 to 25 Jan 2027). Enter 1 for calendar months.</p></div></section>
 <section class="tab"><h2>Overtime (OT)</h2><div class="body"><div class="fgrid">${OT_F.map(f=>`<div class="fld"><label for="c_${f.k}">${esc(f.l)}</label>${inputHTML(f,coDraft[f.k]??OT_DEF[f.k],ro,`id="c_${f.k}" data-ck="${f.k}"`)}</div>`).join('')}</div>
  <p class="hint">OT per hour = ${esc(coDraft.otBase||'Gross')} ÷ ${esc(coDraft.otDays||26)} ÷ ${esc(coDraft.otHrsDay||8)} × ${esc(coDraft.otMult??2)}. Counted only for employees ticked “Eligible for overtime” in Employee Master. On a working day OT = hours beyond the shift; on a weekly off / holiday all hours count, unless a comp-off is taken for that day.</p></div></section>
 <section class="tab"><h2>Font & text size</h2><div class="body"><div class="fgrid">${LOOK_F.map(f=>`<div class="fld"><label for="c_${f.k}">${esc(f.l)}</label>${inputHTML(f,coDraft[f.k]||(f.k==='uiFont'?'Aptos Display':'14'),ro,`id="c_${f.k}" data-ck="${f.k}"`)}</div>`).join('')}
  <div class="fld w2"><label>Preview</label><div class="fprev" style="font-family:'${esc(coDraft.uiFont||'Aptos Display')}',sans-serif">Human Tech — Purchase Order PO-0001 · ₹ 12,34,567.00 · TOPCon cell line</div></div></div>
  <p class="hint">Applies to every user and every screen after you click Save. Aptos fonts show on Windows / Office computers; other devices use a close system font.</p></div></section>
 <section class="tab"><h2>Company details</h2><div class="body"><div class="fgrid">${CO_F.map(f=>`<div class="fld ${f.w?'w2':''}"><label for="c_${f.k}">${esc(f.l)}</label>${inputHTML(f,coDraft[f.k]??'',ro,`id="c_${f.k}" data-ck="${f.k}"`)}</div>`).join('')}</div></div></section>${resetSectionHTML()}`}

