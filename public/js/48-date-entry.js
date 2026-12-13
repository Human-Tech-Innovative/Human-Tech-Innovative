/* ---- Date entry in DD-MM-YYYY ----
   Every date field shows a DD-MM-YYYY text box. The browser's own date input stays in place,
   hidden, and keeps the YYYY-MM-DD value, so saving, filters and all other code keep working.
   A calendar button opens the browser picker for mouse users. */
(()=>{
const dmy=iso=>{const [y,m,d]=String(iso||'').split('-');return y&&m&&d?`${d}-${m}-${y}`:''};
function dmyParse(t){const m=/^(\d{2})-(\d{2})-(\d{4})$/.exec(String(t||'').trim());if(!m)return null;
 const d=+m[1],mo=+m[2],y=+m[3];if(y<1900||y>2100||mo<1||mo>12||d<1)return null;
 const dt=new Date(Date.UTC(y,mo-1,d));if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)return null;
 return `${m[3]}-${m[2]}-${m[1]}`}
// keep digits only and place the dashes as the user types: 13122026 -> 13-12-2026
const dmyMask=v=>{const g=String(v||'').replace(/\D/g,'').slice(0,8);return g.slice(0,2)+(g.length>2?'-'+g.slice(2,4):'')+(g.length>4?'-'+g.slice(4,8):'')};

const css=document.createElement('style');
css.textContent=`.dd-native{position:absolute!important;width:1px!important;height:1px!important;opacity:0;pointer-events:none;border:0!important;padding:0!important;margin:0!important}
.ddw{position:relative;display:flex;align-items:center;gap:4px;min-width:0;max-width:100%}
.ddw>input[type=text]{flex:1 1 auto;min-width:0;width:100%}
.ddcal{flex:none;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:5px;padding:4px 6px;cursor:pointer;line-height:1;font-size:14px}`;
document.head.appendChild(css);

function fireEv(el,type){el.dispatchEvent(new Event(type,{bubbles:true}))}

function enhanceDates(root){
 (root||document).querySelectorAll('input[type="date"]:not([data-dd])').forEach(nat=>{
  if(!nat.parentNode)return;
  nat.dataset.dd='1';
  const t=document.createElement('input');t.type='text';t.className=nat.className;t.placeholder='DD-MM-YYYY';t.maxLength=10;
  t.inputMode='numeric';t.autocomplete='off';t.value=dmy(nat.value);t.dataset.ddt='1';
  const al=nat.getAttribute('aria-label');t.setAttribute('aria-label',al?al+' (DD-MM-YYYY)':'Date (DD-MM-YYYY)');
  const wrap=document.createElement('span');wrap.className='ddw';wrap.style.cssText=nat.style.cssText;nat.style.cssText='';
  const cal=document.createElement('button');cal.type='button';cal.className='ddcal';cal.title='Open calendar';cal.setAttribute('aria-label','Open calendar');cal.textContent='📅';
  nat.before(wrap);wrap.append(t,nat,cal);
  nat.classList.add('dd-native');nat.tabIndex=-1;nat.setAttribute('aria-hidden','true');
  t.__nat=nat;nat.__txt=t;cal.__nat=nat;
  // labels that point at the native input should focus the visible text box
  if(nat.id)document.querySelectorAll(`label[for="${CSS.escape(nat.id)}"]`).forEach(l=>l.htmlFor=t.id||(t.id='ddt-'+nat.id));
 })}

// typing: format only; the value is committed on blur or Enter (change)
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset||!t.dataset.ddt)return;
 const m=dmyMask(t.value);if(m!==t.value)t.value=m});

document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.ddt)return;
 const nat=t.__nat;if(!nat)return;const raw=t.value.trim();
 if(!raw){if(nat.value){nat.value='';fireEv(nat,'input');fireEv(nat,'change')}return}
 const iso=dmyParse(raw);
 if(!iso){toast('Enter the date as DD-MM-YYYY, e.g. 13-12-2026',1);t.value=dmy(nat.value);return}
 if(iso===nat.value){t.value=dmy(iso);return}
 nat.value=iso;t.value=dmy(iso);fireEv(nat,'input');fireEv(nat,'change')});

// picker or code changed the native value: show it in the text box (capture runs before app handlers)
document.addEventListener('change',e=>{const t=e.target;if(t.type==='date'&&t.__txt&&document.activeElement!==t.__txt)t.__txt.value=dmy(t.value)},true);

document.addEventListener('click',e=>{const b=e.target.closest?.('.ddcal');if(!b||!b.__nat)return;e.preventDefault();
 const nat=b.__nat;try{nat.showPicker?nat.showPicker():nat.focus()}catch(_){nat.focus()}});

// keep the text boxes in step with values set in code (e.g. auto dates), without disturbing typing
setInterval(()=>{document.querySelectorAll('input[data-ddt]').forEach(t=>{const nat=t.__nat;
 if(!nat||!nat.isConnected||document.activeElement===t)return;const want=dmy(nat.value);if(t.value!==want)t.value=want})},400);

new MutationObserver(ms=>{for(const m of ms)for(const x of m.addedNodes){if(x.nodeType!==1)continue;
 if(x.matches?.('input[type="date"]'))enhanceDates(x.parentNode||document);
 else if(x.querySelector?.('input[type="date"]'))enhanceDates(x)}}).observe(document.body,{childList:true,subtree:true});

enhanceDates(document);
})();
