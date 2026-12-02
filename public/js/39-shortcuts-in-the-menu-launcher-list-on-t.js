/* ---------- shortcuts: "+" in the menu launcher, list on the main screen (per user, this browser) ---------- */
const SC={open:false};
function scKey(){return 'erp_sc_'+(me.id||'x')}
function scList(){try{const a=JSON.parse(localStorage.getItem(scKey())||'[]');return Array.isArray(a)?a.filter(x=>typeof x==='string'):[]}catch(e){return []}}
function scSave(a){try{localStorage.setItem(scKey(),JSON.stringify(a))}catch(e){}}
function scHas(k){return scList().includes(k)}
function scLabel(k){for(const [,it] of NAV){const f=it.find(x=>x[0]===k);if(f)return f[1]}return k}
function scToggle(k){const a=scList(),i=a.indexOf(k);if(i<0)a.push(k);else a.splice(i,1);scSave(a);scBar();if($('#launcher')&&!$('#launcher').hidden)drawLauncher()}
function scBar(){
 if(!me.id){$('#scBtn')?.remove();$('#scPanel')?.remove();SC.open=false;return}
 let b=$('#scBtn');
 if(!b){b=document.createElement('button');b.id='scBtn';b.type='button';b.className='scbtn';b.title='Shortcuts';b.setAttribute('aria-label','Shortcuts');b.setAttribute('aria-haspopup','true');b.innerHTML=LNCH_ICON('star');document.body.appendChild(b)}
 b.setAttribute('aria-expanded',String(SC.open));
 let p=$('#scPanel');
 if(!SC.open){if(p)p.hidden=true;return}
 if(!p){p=document.createElement('div');p.id='scPanel';p.className='scpanel';document.body.appendChild(p)}
 const vis=scList().filter(k=>canSee(k));
 p.innerHTML='<div class="sch">Shortcuts</div>'+(vis.length?vis.map(k=>`<div class="scrow"><a href="#${esc(k)}" data-sc-go="1">${esc(scLabel(k))}</a><button type="button" class="scx" data-sc-rm="${esc(k)}" aria-label="Remove ${esc(scLabel(k))} from shortcuts" title="Remove">✕</button></div>`).join(''):'<p class="scempty">Koi shortcut nahi hai. Ctrl+K menu me page ke aage + dabayein.</p>');
 p.hidden=false}
document.addEventListener('click',e=>{
 const add=e.target.closest('[data-sc-add]');if(add){scToggle(add.dataset.scAdd);return}
 const rm=e.target.closest('[data-sc-rm]');if(rm){e.preventDefault();scSave(scList().filter(x=>x!==rm.dataset.scRm));scBar();return}
 if(e.target.closest('[data-sc-go]')){SC.open=false;scBar();return}
 if(e.target.closest('#scBtn')){SC.open=!SC.open;scBar();return}
 if(SC.open&&!e.target.closest('#scPanel')){SC.open=false;scBar()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SC.open){SC.open=false;scBar()}});
window.addEventListener('hashchange',()=>{if(SC.open){SC.open=false;scBar()}});

