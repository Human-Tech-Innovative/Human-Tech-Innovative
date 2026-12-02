/* ---------- form ops ---------- */
// names of linked masters as they were when the document was made / last edited; later master changes don't rewrite old documents
function snapNames(c,d){const sn={};for(const f of c.fields)if(f.t==='ref'&&d[f.k]){const x=get(f.r,d[f.k]);const nm=x?(f.r==='employees'?empFull(x):(x.name||x.desc||x.title||'')):'';if(nm)sn[f.k]=nm}d.snap=sn}
const snapOf=(d,k)=>d?.snap?.[k]||'';
function logAct(d,act){d.log=[...(d.log||[]),{at:Date.now(),by:me.id||'',nm:myName(),act}].slice(-40)}
function openNew(v,preset){const c=ENT[v],d={};for(const f of c.fields)if(f.def!==undefined)d[f.k]=typeof f.def==='function'?f.def():f.def;if(c.lines)d.lines=[];
 st.draft=d;Object.assign(d,clone(preset||{}));st.autoCode='';if(c.auto&&!d[c.key]){d[c.key]=nextCode(c,v);st.autoCode=d[c.key]}if(c.lines&&!noAddL(c,d)&&!d.lines.length)d.lines.push({});
 st.isNew=true;for(const k in preset||{})if(k!=='lines')onField(v,k,d);c.onNew?.(d);
 st.q='';st.pop=false;if(st.view!==v){st.view=v;st.skip=(st.skip||0)+1;location.hash=v}{const d=st.draft;if(['prs','mrs'].includes(v)&&d.requestedBy&&!d.dept)d.dept=get('employees',d.requestedBy)?.dept||''}st.snap=JSON.stringify(st.draft);render();scrollTo(0,0)}
function openRec(v,id){const r=S[v][id];if(!r)return;if(st.view!==v){st.view=v;st.skip=(st.skip||0)+1;location.hash=v}st.isNew=false;st.draft=clone(r);for(const f of ENT[v].fields)if(f.dv&&(st.draft[f.k]==null||st.draft[f.k]===''))st.draft[f.k]=f.dv(st.draft);st.snap=JSON.stringify(st.draft);render();scrollTo(0,0)}
async function saveDraft(quiet){const v=st.view,c=ENT[v],d=st.draft;if(!(st.isNew?can(v,'c'):['e','a','p','c'].some(a=>can(v,a)))){toast('Your role can’t change '+c.title.toLowerCase()+'.',1);return false}
 if(st.isNew&&c.auto&&!String(d[c.key]??'').trim()){d[c.key]=nextCode(c,v);st.autoCode=d[c.key]}
 for(const f of c.fields){if(f.req&&shown(f,d)&&f.t!=='bool'&&!String(d[f.k]??'').trim()){toast(`${f.l} is required.`,1);return false}}
 {const be=backDateErr(v,d,st.isNew?null:S[v]?.[sid(d[c.key])]);if(be){toast(be,1);return false}}
 if((c.edit||[]).includes(d.status||'Draft')){const se=reqStockErr(v,d);if(se){toast(se,1);return false}}
 if(v==='items'){const ge=groupErr(d);if(ge){toast(ge,1);return false}}
 try{c.beforeSave?.(d)}catch(e){toast(e.message||String(e),1);return false}
 if(c.txn&&(st.isNew||!d.snap||!c.edit||c.edit.includes(d.status||'Draft')))snapNames(c,d);   // posted / approved documents keep the names they had
 for(const f of (c.lines||[]).filter(f=>f.calc))for(const l of d.lines||[])l[f.k]=f.calc(d,l);
 if(v==='supcodes'){const dup=list('supcodes').find(x=>x.supplier===d.supplier&&x.item===d.item&&x.id!==d.id);if(dup){toast(`${d.item} already has a code for this supplier (${dup.id}: ${dup.scode}).`,1);return false}}
 if((v==='suppliers'||v==='customers')&&isForeign(d.state)&&/^\s*india\s*$/i.test(d.country||'')){toast('This party is outside India. Enter its country.',1);return false}
 if(c.lines){const lk=(c.lines.find(f=>f.req)||c.lines[0]).k;d.lines=(d.lines||[]).filter(l=>l.item||l.desc||String(l[lk]??'').trim());for(const [i,l] of d.lines.entries())for(const f of c.lines)if(f.req&&!String(l[f.k]??'').trim()){toast(`Line ${i+1}: ${f.l} is required.`,1);return false}
  if(c.txn&&!c.linesOpt&&!d.lines.length){toast('Add at least one line.',1);return false}
  if(v==='routings'){const s=d.lines.map(l=>n(l.seq));if(new Set(s).size!==s.length){toast('Each operation needs a different Op No.',1);return false}}}
 const wasNew=st.isNew;let autoKey=false;
 if(wasNew){if(c.txn){d.no=docNo(c,v,d);d.createdBy=me.id||'';d.createdAt=Date.now()}else{d[c.key]=String(d[c.key]).trim();autoKey=!!c.auto&&d[c.key]===st.autoCode;
  if(S[v][sid(d[c.key])]){if(!autoKey){toast(`${c.one} ${d[c.key]} already exists.`,1);return false}d[c.key]=nextCode(c,v)}}}
 if(c.txn&&!quiet)logAct(d,wasNew?'Created':'Edited');else if(c.txn&&wasNew)logAct(d,'Created');
 d.updatedAt=Date.now();
 for(let i=0;;i++){try{await put(v,sid(d[c.key]),clone(d),wasNew);break}
  catch(e){if(e?.code==='exists'&&wasNew&&i<4&&(c.txn||autoKey)){await reloadCol(v);d[c.key]=c.txn?docNo(c,v,d):nextCode(c,v);continue}
   if(e?.code==='exists')toast(`${c.one} ${d[c.key]} already exists. Use a different code.`,1);if(wasNew&&c.txn)delete d.no;return false}}
 st.isNew=false;st.autoCode='';try{await c.afterSave?.(d)}catch(e){toast(e.message||String(e),1)}return true}
async function runWF(a){const v=st.view,label=(wfFor(v,st.draft).find(x=>x&&x[0]===a)||[])[1]||a;
 const needSave=st.isNew||editable(ENT[v],v,st.draft)||ENT[v].fields.some(f=>f.stage&&stageOk(f,st.draft))||(ENT[v].lines||[]).some(f=>f.stage&&stageOk(f,st.draft));
 if(needSave&&!(await saveDraft(true)))return;const d=st.draft;const before=clone(d);
 if(a==='post'&&v!=='prods'&&ENT[v].fields.some(f=>f.k==='postDate'))d.postDate=postDt(d);
 try{const r=await (ACT[v]?.[a]?ACT[v][a](d):FLOWACT[a](d,v));if(r==='nav'||r==='stay')return;logAct(d,label);for(const f of (ENT[v].lines||[]).filter(f=>f.calc))for(const l of d.lines||[])l[f.k]=f.calc(d,l);d.updatedAt=Date.now();await put(v,sid(d[ENT[v].key]),clone(d));st.snap=JSON.stringify(d);toast(`${d[ENT[v].key]} — ${d.status}`)}
 catch(e){st.draft=before;if(!e?.code)toast(e.message||String(e),1)}render()}
function inUse(v,code){const refs=[];for(const [cv,c] of Object.entries(ENT)){for(const r of list(cv)){if(c.fields.some(f=>f.t==='ref'&&f.r===v&&r[f.k]===code)||(c.lines||[]).some(f=>f.t==='ref'&&f.r===v&&(r.lines||[]).some(l=>l[f.k]===code))){refs.push(r[c.key]);if(refs.length>3)return refs}}}
 if(v==='items'&&list('ledger').some(l=>l.item===code))refs.push('stock ledger');if(v==='warehouses'&&list('ledger').some(l=>l.wh===code))refs.push('stock ledger');return refs}
function askDelete(){const v=st.view,c=ENT[v],d=st.draft,k=d[c.key];
 if(!c.txn){const u=inUse(v,k);if(u.length){toast(`${k} is used in ${u.slice(0,3).join(', ')} and can’t be deleted. Mark it inactive instead.`,1);return}}
 modal(`<h2>Delete ${esc(c.one.toLowerCase())} ${esc(k)}?</h2><p class="muted">This removes it for everyone using the ERP and can’t be undone.${c.txn&&!(c.edit||[]).includes(d.status)?' Posted entry: its stock ledger lines (same reference) will also be removed.':''}</p><div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn pri" style="background:var(--bad)" data-act="dodelete">Delete</button></div>`)}
function modal(h){ssClose();const m=$('#modal');m.innerHTML=`<div class="dlg" role="dialog" aria-modal="true">${h}</div>`;m.hidden=false;enhanceSelects(m);ovSync()}
function mclose(){ssClose();$('#modal').hidden=true;ovSync()}

