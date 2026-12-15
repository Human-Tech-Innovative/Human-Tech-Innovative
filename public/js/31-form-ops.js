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
 try{c.beforeSave?.(d)}catch(e){if(e&&e.html){modal(e.html);return false}toast(e.message||String(e),1);return false}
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


/* ---------- Master edit of a posted entry ----------
   Non-stock details: saved directly, logged. Stock lines / warehouse / date (Stock Journal and Stock Transfer only):
   the old ledger lines are reversed, the entry is posted again with the new details, and every write is rolled back if anything fails. */
const MEDIT_STOCK=['journals','mtns','mins','mrets','dispatches','grns'];
// extra header fields that move stock or party on a document (only for that document)
const MEDIT_STOCK_EXTRA={grns:['supplier','po','against']};
const mStockHdr=(v,k)=>MEDIT_STOCK_HDR.includes(k)||(MEDIT_STOCK_EXTRA[v]||[]).includes(k);
const MEDIT_STOCK_HDR=['date','postDate','wh','fromWh','toWh','rmWh','fgWh','reason'];
const mEditOn=(v,d)=>!!ENT[v]?.txn&&!st.isNew&&R.canDelete(me.roles)&&!(ENT[v].edit||[]).includes(d?.status||'Draft');
function mEditField(v,f){const c=ENT[v];if(f.k===c.key||f.t==='ro')return false;if(mStockHdr(v,f.k))return MEDIT_STOCK.includes(v);return true}
// master edit of a stock document: the usual “read-only when…” rules don't apply (master can correct any detail)
const mRelax=(v,f)=>!!st.mEdit&&!st.isNew&&MEDIT_STOCK.includes(v)&&!f.ro&&f.t!=='ro'&&!f.calc&&f.k!==ENT[v]?.key;
let TXLOG=null;
const _put0=put,_del0=del;
put=async function(c,id,data,create){if(TXLOG)TXLOG.push({c,id,prev:S[c]?.[id]?clone(S[c][id]):null});return _put0(c,id,data,create)};
del=async function(c,id){if(TXLOG)TXLOG.push({c,id,prev:S[c]?.[id]?clone(S[c][id]):null});return _del0(c,id)};
// After a GRN master edit: posted QC inspections keep their results; their lines and ledger rows take the new batch / rate from the GRN.
async function grnSyncQc(x){
 const gl=(x.lines||[]).filter(g=>n(g.qty)>0&&isQC(g.item));
 for(const q of list('qcs').filter(q=>q.ref===x.no&&q.source==='GRN'&&q.status==='Completed')){
  const nq=clone(q),occ={};
  for(const l of nq.lines||[]){const k=occ[l.item]||0;occ[l.item]=k+1;const g=gl.filter(z=>z.item===l.item)[k];if(g){l.batch=g.batch||'';l.rate=n(g.rate);l.exp=g.exp||''}}
  await put('qcs',sid(nq.no),nq);
  for(const [id,e] of Object.entries(S.ledger||{})){
   if(!e||e.ref!==nq.no)continue;const k=Number(String(id).split('-').pop()),line=nq.lines?.[k];if(!line)continue;
   await put('ledger',id,{...e,batch:line.batch||'',exp:line.exp||'',rate:n(line.rate),value:+(n(e.qty)*n(line.rate)).toFixed(2)})}}
}
// Batch expiry changed (stock journal, qty 0 line): every ledger row and every document line of that batch takes the new expiry.
const BATCH_DOCS=['grns','mins','mrets','mtns','dispatches','sinv','pinv','qcs','journals','rgprets','gatepasses'];
async function batchExpiryPropagate(item,batch,sup,exp){
 const same=(x)=>x&&x.item===item&&String(x.batch||'').trim()===batch&&(!sup||!(x.sup||x.supplier)||(x.sup||x.supplier)===sup);
 let rows=0,docs=0;
 for(const [id,e] of Object.entries(S.ledger||{}))if(same(e)&&(e.exp||'')!==exp){await put('ledger',id,{...e,exp});rows++}
 for(const c of BATCH_DOCS)for(const d of list(c)){
  let ch=false;const ls=(d.lines||[]).map(l=>{if(same(l)&&(l.exp||'')!==exp){ch=true;return {...l,exp}}return l});
  if(ch){await put(c,sid(d.no||d.id),{...d,lines:ls});docs++}}
 return {rows,docs};
}
async function txRollback(){const log=(TXLOG||[]).reverse();TXLOG=null;for(const e of log){try{if(e.prev)await _put0(e.c,e.id,e.prev);else await _del0(e.c,e.id)}catch(x){}}}
// transfer: take the moved qty back off the request before the transfer is posted again
// take back, from the linked request / order, what this entry added when it was posted (same allocation rule as the post)
function unallocFrom(lines,item,qty,key){let left=qty;for(const z of lines.filter(x=>x.item===item).reverse()){const t=Math.min(left,n(z[key]));if(t>0){z[key]=+(n(z[key])-t).toFixed(3);left-=t}}return left}
async function unpostCounters(v,old,x){
 if(v==='grns'){
  if(old.billed)throw new Error(`${old.no} is already booked in a purchase invoice (${old.billed}). Cancel that invoice first.`);
  const qs=list('qcs').filter(q=>q.ref===old.no&&q.source==='GRN');
  const qty=ls=>{const m={};for(const l of ls||[])if(l.item)m[l.item]=(m[l.item]||0)+n(l.qty);return m};
  const a=qty(old.lines),b=qty(x?.lines);
  const qtyChg=Object.keys({...a,...b}).some(k=>Math.abs((a[k]||0)-(b[k]||0))>1e-6);
  if(qtyChg&&qs.some(q=>q.status==='Completed'))throw new Error(`QC is already posted for ${old.no}, so the received quantity can’t be changed. Batch, expiry, rate and remarks can still be edited.`);
  if(old.po&&old.against!=='Direct'){const p=get('pos',old.po);if(p){const y=clone(p);for(const l of old.lines||[])unallocFrom(y.lines,l.item,n(l.qty),'recv');
   y.status=y.lines.every(z=>n(z.recv)>=n(z.qty)-1e-6)?'Received':y.lines.some(z=>n(z.recv)>0)?'Partially Received':'Approved';await put('pos',sid(y.no),y)}}
  // QC still pending: it is opened again by the re-post. Posted QC stays and is synced below.
  for(const q of qs.filter(q=>q.status!=='Completed'))await del('qcs',sid(q.no));
  return}
 if(v==='mtns'){const m=get('mtrs',old.mtr);if(!m)return;const y=clone(m);
  for(const l of old.lines||[])unallocFrom(y.lines,l.item,n(l.qty),'moved');
  if(y.status==='Closed'){for(const z of y.lines)z.closed=Math.max(0,+(n(z.qty)-n(z.moved)).toFixed(3))}else y.status=y.lines.some(z=>n(z.moved)>0)?'Partially Transferred':'Approved';await put('mtrs',sid(y.no),y)}
 if(v==='mins'){const mr=get('mrs',old.mr);if(!mr)return;const m=clone(mr);
  for(const l of old.lines||[])unallocFrom(m.lines,l.item,n(l.qty),'issued');
  m.status=m.lines.every(z=>n(z.issued)>=n(z.qty)-1e-6)?'Issued':m.lines.some(z=>n(z.issued)>0)?'Partially Issued':'Approved';
  await put('mrs',sid(m.no),m);
  if(m.mo){const mo=get('prods',m.mo);if(mo){const o=clone(mo);o.issuedValue=+Math.max(0,n(o.issuedValue)-n(old.value)).toFixed(2);
   for(const l of old.lines||[]){const e=(o.issued||[]).find(y=>y.item===l.item);if(e)e.qty=+(n(e.qty)-n(l.qty)).toFixed(3)}
   await put('prods',sid(o.no),o)}}}
 if(v==='dispatches'){if(old.invoiced)throw new Error(`${old.no} is already billed on ${old.invoiced}. Cancel or correct the invoice first.`);
  const so=get('sos',old.so);if(!so)return;const s=clone(so);
  for(const l of old.lines||[])unallocFrom(s.lines,l.item,n(l.qty),'disp');
  s.status=s.lines.some(z=>n(z.disp)>0)?'Partially Dispatched':'Confirmed';await put('sos',sid(s.no),s)}}
// fields stamped when the record was first posted: a master edit must not change them
const POST_META=['postDate','approvedBy','approvedName','approvedAt','createdBy','createdAt','appr'];
function keepPostMeta(x,old){for(const k of POST_META)if(old[k]!==undefined)x[k]=old[k];else delete x[k]}
async function masterEditSave(){const v=st.view,c=ENT[v],d=st.draft,key=sid(d[c.key]),old=clone(S[v]?.[key]||null);
 if(!old){toast('Record not found.',1);return false}
 for(const f of c.fields)if(f.req&&shown(f,d)&&f.t!=='bool'&&!String(d[f.k]??'').trim()){toast(`${f.l} is required.`,1);return false}
 const diff=(a,b)=>String(a??'')!==String(b??'');
 const hdr=c.fields.filter(f=>f.t!=='ro'&&f.k!==c.key&&diff(d[f.k],old[f.k])).map(f=>f.l);
 const stockHdr=c.fields.filter(f=>mStockHdr(v,f.k)&&diff(d[f.k],old[f.k])).map(f=>f.l);
 const x=clone(d);if(c.lines)x.lines=(x.lines||[]).filter(l=>c.lines.some(f=>String(l[f.k]??'').trim()));
 const lineChg=!!c.lines&&(x.lines.length!==(old.lines||[]).length||x.lines.some((l,i)=>c.lines.some(f=>diff(l[f.k],old.lines[i]?.[f.k]))));
 const stock=stockHdr.length>0||lineChg;
 if(stock&&!MEDIT_STOCK.includes(v)){toast(`Stock details of this ${c.one||c.title} can’t be changed after posting yet. Only the non-stock details can be edited here.`,1);return false}
 if(!hdr.length&&!stock){toast('Nothing has changed.');return false}
 const note=[...hdr,...(stock?['stock lines / warehouse / date']:[])];
 if(stock){TXLOG=[];
  try{for(const l of x.lines||[])if(c.lines?.some(f=>f.k==='batch'))l.batch=cleanBatch(l.batch);
   if(v==='grns')(x.lines||[]).forEach((l,i)=>{if(!isQC(l.item)&&n(old.lines?.[i]?.qty)!==n(l.qty)){l.accepted='';l.rejected=''}});
   if(v==='grns')grnEditGuard(old,x);
   await unpostCounters(v,old,x);
   for(const [id,e] of Object.entries(S.ledger||{}))if(e&&e.ref===old.no)await del('ledger',id);
   await ACT[v].post(x);
   if(v==='grns')await grnSyncQc(x);
   keepPostMeta(x,old);snapNames(c,x);logAct(x,'Edited after posting (Master): '+note.join(', '));x.updatedAt=Date.now();await put(v,key,x);TXLOG=null}
  catch(e){await txRollback();toast(e.message||String(e),1);return false}}
 else{keepPostMeta(x,old);if(c.txn)snapNames(c,x);logAct(x,'Edited after posting (Master): '+note.join(', '));x.updatedAt=Date.now();await put(v,key,x)}
 st.draft=clone(x);st.snap=JSON.stringify(st.draft);return true}

// Editing a posted GRN re-posts its receipt. If the old batch (or qty) was already issued by other documents,
// the change would leave that batch negative. Check the balances first and block such edits.
function grnEditGuard(old,x){const key=(item,wh,batch,sup)=>[item,wh,String(batch||'').trim(),sup||''].join('|');
 const others={},keys=new Set();const contrib=(g,lines)=>{const m={};for(const [i,l] of (lines||[]).entries()){if(!l.item||n(l.accepted)<=0&&n(l.qty)<=0)continue;
   const b=String(l.batch||'').trim()||(isTracked(l.item)?`${g.no}-${i+1}`:'');const q=n(l.accepted)>0?n(l.accepted):n(l.qty);const k=key(l.item,g.wh,b,g.supplier);m[k]=(m[k]||0)+q}return m};
 const oldC=contrib(old,old.lines),newC=contrib(x,x.lines);
 for(const k of [...Object.keys(oldC),...Object.keys(newC)])keys.add(k);
 for(const e of Object.values(S.ledger||{}))if(e&&e.ref!==old.no){const k=key(e.item,e.wh,e.batch,e.sup);others[k]=(others[k]||0)+n(e.qty)}
 for(const k of keys){const bal=(others[k]||0)+(newC[k]||0);if(bal<-1e-6){const [item,wh,batch]=k.split('|');
   fail(`Batch ${batch||'(no batch)'} of ${itemNm(item)||item} in ${wh} has already been issued or moved; this GRN line’s quantity or batch can’t be changed. Post a stock adjustment instead.`)}}}
