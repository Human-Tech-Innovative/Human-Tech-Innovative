/* ---------- batch choice: Transfer lines, production material, and Master change on a posted transfer ---------- */
const cleanBatch=b=>/[×,]/.test(String(b||''))?'':String(b||'').trim();
const batchChoices=(item,wh)=>batchBal(item,wh).filter(x=>x.batch&&x.qty>1e-6);
const batchOptHTML=(opts,cur)=>opts.map(x=>`<option value="${esc(x.batch)}" ${x.batch===(cur||'')?'selected':''}>${esc(x.batch)}${x.sup?' · '+esc(x.sup):''} · ${q3(x.qty)} ${'avail'}</option>`).join('');
function batchSel(d,l,i,fro){if(!isStocked(l.item))return '<span class="muted">—</span>';const cur=l.batch||'',opts=batchChoices(l.item,l.wh||d.fromWh);
 if(cur&&!opts.some(x=>x.batch===cur)&&batchBal(l.item,l.wh||d.fromWh).some(x=>x.batch===cur))opts.unshift({batch:cur,sup:'',qty:0});
 return `<select data-li="${i}" data-lk="batch" aria-label="Batch line ${i+1}" ${fro?'disabled':''}><option value="">FIFO (automatic)</option>${batchOptHTML(opts,cur)}</select>`}
function batchPickSel(d,item){if(!isStocked(item))return '<span class="muted">—</span>';const cur=d.batchPick?.[item]||'',opts=batchChoices(item,d.rmWh);
 return `<select data-bp="${esc(item)}" aria-label="Batch for ${esc(item)}"><option value="">FIFO (automatic)</option>${batchOptHTML(opts,cur)}</select>`}
document.addEventListener('change',e=>{const it=e.target.dataset?.bp;if(it==null||!st.draft)return;st.draft.batchPick={...(st.draft.batchPick||{}),[it]:e.target.value}});
function openBatches(){const d=st.draft,rows=(d.lines||[]).map((l,i)=>{const outs=Object.values(S.ledger||{}).filter(e=>e.ref===d.no&&e.item===l.item&&e.type==='Transfer Out'),cur=outs[0]?.batch||'',q=outs.reduce((t,e)=>t-n(e.qty),0);
  const opts=batchChoices(l.item,l.wh||d.fromWh);if(cur&&!opts.some(x=>x.batch===cur))opts.unshift({batch:cur,sup:'',qty:0});
  return `<tr><td>${i+1}</td><td>${esc(get('items',l.item)?.name||l.item)}<div class="muted">${esc(l.item)}</div></td><td>${esc(get('items',l.item)?.uom||'')}</td><td class="num">${q3(q)}</td><td>${esc(cur||'—')}</td><td><select data-cbl="${i}" aria-label="New batch line ${i+1}"><option value="">Keep ${esc(cur||'FIFO')}</option>${batchOptHTML(opts.filter(x=>x.batch!==cur),'')}</select></td></tr>`}).join('');
 modal(`<h2>Change batch — ${esc(d.no)}</h2><p class="muted">Master role only. The new batch must have the qty in ${esc(d.fromWh||'the store')}, and the same qty must still be in ${esc(d.toWh||'WIP')} under the old batch. The store and WIP stock both move to the new batch.</p><div class="tablewrap"><table class="lines"><thead><tr><th>#</th><th>Item</th><th>Unit</th><th class="num">Qty</th><th>Current batch</th><th>New batch</th></tr></thead><tbody>${rows}</tbody></table></div><div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn pri" data-act="dochbatch">Save batch</button></div>`)}

