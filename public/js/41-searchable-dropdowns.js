/* ---------- searchable dropdowns ---------- */
let ssOpen=null;
function enhanceSelects(root){root.querySelectorAll('select:not([data-ss])').forEach(sel=>{sel.dataset.ss='1';
 const b=document.createElement('button');b.type='button';b.className='ss'+(sel.classList.contains('search')?' search':'');b.style.cssText=sel.style.cssText;
 b.setAttribute('aria-haspopup','listbox');const lab=sel.id&&root.querySelector(`label[for="${CSS.escape(sel.id)}"]`);b.setAttribute('aria-label',sel.getAttribute('aria-label')||lab?.textContent?.trim()||'Choose');
 b.disabled=sel.disabled;sel.after(b);sel.classList.add('ss-native');sel.tabIndex=-1;ssLabel(sel,b);
 b.addEventListener('click',()=>{if(ssOpen&&ssOpen.b===b){ssClose();return}ssShow(sel,b,'')});
 b.addEventListener('keydown',e=>{if(['ArrowDown','Enter',' '].includes(e.key)){e.preventDefault();ssShow(sel,b,'')}else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();ssShow(sel,b,e.key)}});
 sel.addEventListener('change',()=>ssLabel(sel,b));
 if(lab)lab.addEventListener('click',e=>{e.preventDefault();if(!b.disabled)b.focus()})})}
function ssLabel(sel,b){const o=sel.options[sel.selectedIndex];b.textContent=o?o.textContent:'';b.classList.toggle('ph',!sel.value);b.title=b.textContent}
function ssShow(sel,b,typed){ssClose();const pop=document.createElement('div');pop.className='sspop';
 pop.innerHTML=`<input class="ssq" placeholder="Type to search…" aria-label="Search options" autocomplete="off"><div class="ssl" role="listbox"></div>`;document.body.appendChild(pop);
 const place=()=>{const r=b.getBoundingClientRect(),vh=(window.visualViewport?.height)||innerHeight,w=Math.min(Math.max(r.width,260),innerWidth-16),left=Math.min(Math.max(8,r.left),innerWidth-w-8);pop.style.width=w+'px';pop.style.left=left+'px';
  const below=vh-r.bottom;pop.style.top=pop.style.bottom='';if(below<220&&r.top>below){pop.style.bottom=(innerHeight-r.top+4)+'px';pop.style.maxHeight=Math.max(160,Math.min(330,r.top-12))+'px'}else{pop.style.top=(r.bottom+4)+'px';pop.style.maxHeight=Math.max(160,Math.min(330,below-12))+'px'}};place();
 const q=pop.querySelector('.ssq'),lst=pop.querySelector('.ssl'),opts=[...sel.options].map((o,i)=>({i,t:o.textContent,k:(o.textContent+' '+(o.dataset.kw||'')).toLowerCase(),v:o.value,dis:o.disabled}));let items=[],act=0;
 const mark=()=>{lst.querySelectorAll('.sso').forEach((el,k)=>el.classList.toggle('act',k===act));lst.querySelector('.act')?.scrollIntoView({block:'nearest'})};
 const draw=keepSel=>{const s=q.value.toLowerCase().trim();items=opts.filter(o=>!s||o.k.includes(s));act=keepSel?Math.max(0,items.findIndex(o=>o.i===sel.selectedIndex)):0;
  lst.innerHTML=items.length?items.map((o,k)=>`<div class="sso${o.i===sel.selectedIndex?' sel':''}${!o.v||o.dis?' ph':''}" data-k="${k}" role="option" aria-selected="${o.i===sel.selectedIndex}">${esc(o.t)}</div>`).join(''):'<div class="ssn">No match</div>';mark()};
 const pick=k=>{const o=items[k];if(!o||o.dis)return;ssClose();b.focus();if(sel.selectedIndex!==o.i){sel.selectedIndex=o.i;sel.dispatchEvent(new Event('change',{bubbles:true}))}};
 q.addEventListener('input',()=>draw(false));
 q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();act=Math.min(items.length-1,act+1);mark()}else if(e.key==='ArrowUp'){e.preventDefault();act=Math.max(0,act-1);mark()}
  else if(e.key==='Enter'){e.preventDefault();pick(act)}else if(e.key==='Escape'){e.preventDefault();ssClose();b.focus()}else if(e.key==='Tab')ssClose()});
 lst.addEventListener('mousedown',e=>{const el=e.target.closest('.sso');if(el){e.preventDefault();pick(+el.dataset.k)}});
 ssOpen={pop,b,place};ovSync();q.value=typed||'';draw(!typed);if(typed||!matchMedia('(pointer:coarse)').matches)q.focus()}
function ssClose(){if(ssOpen){ssOpen.pop.remove();ssOpen=null;ovSync()}}
document.addEventListener('mousedown',e=>{if(ssOpen&&!e.target.closest('.sspop')&&e.target!==ssOpen.b)ssClose()},true);
// Keyboard opening / page scrolling on phones must not close the list: just move it with its button.
function ssMove(){if(!ssOpen)return;if(!ssOpen.b.isConnected){ssClose();return}ssOpen.place()}
window.addEventListener('resize',ssMove);window.visualViewport?.addEventListener('resize',ssMove);
document.addEventListener('scroll',e=>{if(ssOpen&&!ssOpen.pop.contains(e.target))ssMove()},true);

