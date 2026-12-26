/* ---- reports ---- *//* ---- reports ---- */
const byCode=(a,b)=>String(a.item).localeCompare(String(b.item),undefined,{numeric:true});
const itemNm=c=>get('items',c)?.name||'';
function whLbl(c){return c?esc(whName(c)||c):'—'}
function stockRows(){const m={};for(const l of list('ledger')){const k=l.item+'|'+l.wh;const r0=(m[k]??={item:l.item,wh:l.wh,qty:0,v:0});r0.qty+=n(l.qty);r0.v+=n(l.value)}
 return Object.values(m).filter(r=>Math.abs(r.qty)>1e-9).map(r=>{const it=get('items',r.item)||{},tr=isTracked(r.item),rate=tr?(Math.abs(r.qty)>1e-9?r.v/r.qty:0):avgCost(r.item);return {...r,name:it.name||'',type:it.type||'',uom:it.uom||'',rate,value:tr?r.v:r.qty*rate,low:n(it.reorder)>0&&onHand(r.item)<n(it.reorder)}})
 .sort((a,b)=>byCode(a,b)||a.wh.localeCompare(b.wh))}
const fsel=()=>Array.isArray(st.filt)?st.filt:(st.filt?[st.filt]:[]);
const inF=c=>{const f=fsel();return !f.length||f.includes(c)};
const msel=(id,label,opts,ph,style='')=>{const sel=fsel(),txt=!sel.length?ph:sel.length<=2?sel.join(', '):sel.length+' selected';
 return `<details class="msel" data-msid="${id}" ${st.msOpen===id?'open':''} style="${style}"><summary class="search" aria-label="${esc(label)}" title="${esc(txt)}">${esc(txt)}</summary><div class="msel-list"><div class="msel-top"><button type="button" class="btn" data-msclr="${id}">Clear selection</button></div>${opts.map(([v,t])=>`<label class="msel-row"><input type="checkbox" data-ms="${id}" value="${esc(v)}" ${sel.includes(v)?'checked':''}><span>${esc(t)}</span></label>`).join('')||'<span class="muted">Nothing to choose</span>'}</div></details>`};
const whSel=()=>msel('whf','Warehouse filter',list('warehouses').map(w=>[w.code,w.code+' · '+w.name]),'All warehouses','flex:0 1 200px;margin-left:auto');
const repPane=(ph,extra='')=>`<div class="pane"><button class="btn" data-act="rep-xlsx">Export Excel</button>${extra}${whSel()}<input class="search" id="rq" placeholder="${ph}" value="${esc(st.q)}" style="margin-left:0" aria-label="Search"></div>`;
// Stock on Hand: one row per item + supplier for the chosen month (all warehouses, or the one picked).
const curMonth=()=>payMonthOf(today());
const monthName=m=>{const [y,mo]=m.split('-').map(Number);return new Date(y,mo-1,1).toLocaleDateString('en-IN',{month:'short',year:'numeric'})};
// QC hold → store moves only shift stock between warehouses; across all warehouses they are not real inward / issue.
const INTERNAL_MOVES=new Set(['QC release','QC accepted','QC rejected','Transfer Out','Transfer In','Pallet Pick to WIP','Pallet Return to Store']);
const whName=c=>list('warehouses').find(w=>w.code===c)?.name||'';
const storeCell=c=>c?`<span class="code">${esc(c)}</span>${whName(c)?` <span class="muted">${esc(whName(c))}</span>`:''}`:'<span class="muted">—</span>';
function stockRepRows(month,wh){const start=month+'-01',[y,mo]=month.split('-').map(Number),next=new Date(Date.UTC(y,mo,1)).toISOString().slice(0,10),m={},avg={};
 for(const l of list('ledger')){if(!inF(l.wh))continue;const d=String(l.date||''),q=n(l.qty);if(d>=next)continue;
  const r=(m[l.item+'|'+(l.sup||'')+'|'+(l.wh||'')]??={item:l.item,sup:l.sup||'',wh:l.wh||'',open:0,inw:0,out:0,vt:0});r.vt+=n(l.value);if(d<start)r.open+=q;else if(q>0)r.inw+=q;else r.out-=q}
 // average cost as at the end of the chosen month (all receipts up to then, any warehouse)
 for(const l of list('ledger'))if(n(l.qty)>0&&String(l.date||'')<next&&!INTERNAL_MOVES.has(l.type)){const x=(avg[l.item]??={q:0,v:0});x.q+=n(l.qty);x.v+=n(l.qty)*n(l.rate)}
 return Object.values(m).map(r=>{const it=get('items',r.item)||{},bal=r.open+r.inw-r.out,rate=isTracked(r.item)?(Math.abs(bal)>1e-9?r.vt/bal:0):(avg[r.item]?.q?avg[r.item].v/avg[r.item].q:avgCost(r.item));
  return {...r,bal,type:it.type||'',group:it.group||'',name:it.name||'',supName:supName(r.sup),uom:it.uom||'',rate,value:isTracked(r.item)?r.vt:bal*rate}})
  .filter(r=>[r.open,r.inw,r.out,r.bal].some(x=>Math.abs(x)>1e-9))
  .sort((a,b)=>byCode(a,b)||a.wh.localeCompare(b.wh)||a.supName.localeCompare(b.supName))}
function stockHTML(){st.month=st.month||curMonth();const pm=(()=>{const [y,m]=st.month.split('-').map(Number);return monthName(new Date(Date.UTC(y,m-2,1)).toISOString().slice(0,7))})(),cm=monthName(st.month);
 return `<div class="head"><div><div class="crumb">Inventory</div><h1>Stock on Hand</h1></div></div>${repPane('Search item, group, supplier…',`<label class="muted" for="mf" style="margin-left:auto">Month</label><input type="month" id="mf" class="search" style="flex:0 0 160px;margin-left:6px" value="${esc(st.month)}" max="${curMonth()}">`)}
 <div class="tablewrap"><table class="soh"><thead><tr><th>Item Type</th><th>Item Group</th><th>Item Name</th><th>Warehouse</th><th>Supplier</th><th class="num">Closing ${esc(pm)}</th><th class="num">Inward ${esc(cm)}</th><th class="num">Issued ${esc(cm)}</th><th class="num">Balance Stock</th><th>UOM</th><th class="num">Avg Cost (₹)</th><th class="num">Stock Value (₹)</th></tr></thead><tbody id="rrows"></tbody><tfoot id="rfoot"></tfoot></table></div>
 <p class="hint">Closing = stock at the end of the previous month. Inward / Issued = all receipts and issues in the chosen month (GRN, returns, production, opening stock / adjustments, issues, dispatches). Balance = closing + inward − issued. Average cost is the weighted cost of all receipts of the item up to the end of the chosen month; stock value = balance × average cost.</p>`}
const BUCKETS=[[30,'0–30 days'],[60,'31–60 days'],[90,'61–90 days'],[180,'91–180 days'],[1e9,'Over 180 days']];
const f0Emp=(c,k)=>c.fields.some(f=>f.k===k&&f.r==='employees');
const f0Order=(k,a)=>{const f=ENT[st.view]?.fields.find(x=>x.k===k);return f?f.o.filter(o=>a.includes(o)):a};
const supName=c=>c?(get('suppliers',c)?.name||''):'';
function batchRows(){const m={},t=Date.parse(today()+'T00:00');for(const l of list('ledger')){const k=l.item+'|'+l.wh+'|'+(l.batch||'')+'|'+(l.sup||'');const r=(m[k]??={item:l.item,wh:l.wh,batch:l.batch||'',sup:l.sup||'',qty:0,first:'',exp:''});r.qty+=n(l.qty);
  if(!r.sup&&!r.sup0&&n(l.qty)>0&&get('suppliers',l.party))r.sup0=l.party;   // older entries: supplier from the receipt
  if(n(l.qty)>0){if(!r.first||l.date<r.first)r.first=l.date;if(l.exp&&(!r.exp||l.exp<r.exp))r.exp=l.exp}}
 return Object.values(m).filter(r=>r.qty>1e-9).map(r=>{const it=get('items',r.item)||{},age=r.first?Math.max(0,Math.round((t-Date.parse(r.first+'T00:00'))/DAYMS)):0,ed=r.exp?Math.round((Date.parse(r.exp+'T00:00')-t)/DAYMS):null;
  const sp=r.sup||r.sup0||'';return {...r,supplier:sp,supName:supName(sp),name:it.name||'',uom:it.uom||'',age,bucket:BUCKETS.find(b=>age<=b[0])[1],ed,value:r.qty*issueRate(r.item,r.batch)}}).sort((a,b)=>byCode(a,b)||a.wh.localeCompare(b.wh)||String(a.batch).localeCompare(String(b.batch))||String(a.exp).localeCompare(String(b.exp)))}
// Shelf life & expiry: every batch on hand, with its expiry (from the receipt) and days left
const EXP_BUCKETS=['Expired','Within 30 days','31–90 days','More than 90 days','No expiry set'];
function expStatus(x){return !x.exp?'No expiry set':x.ed<0?'Expired':x.ed<=30?'Within 30 days':x.ed<=90?'31–90 days':'More than 90 days'}
function expiryRows(){let r=batchRows().filter(x=>expOn(x.item));r=r.filter(x=>inF(x.wh));
 return r.map(x=>({...x,shelf:n(get('items',x.item)?.shelfDays),status:expStatus(x)})).sort((a,b)=>byCode(a,b)||String(a.batch).localeCompare(String(b.batch))||a.wh.localeCompare(b.wh)||(a.ed??0)-(b.ed??0))}
function expiryHTML(){const r=expiryRows(),tot=r.reduce((s,x)=>s+x.value,0)||1;
 return `<div class="head"><div><div class="crumb">Inventory</div><h1>Shelf Life &amp; Expiry</h1></div></div>
 <div class="tiles">${EXP_BUCKETS.map(b=>{const g=r.filter(x=>x.status===b),v=g.reduce((s,x)=>s+x.value,0);return `<div class="tile ${(b==='Expired'||b==='Within 30 days')&&v>0?'alert':''}"><div class="k">${b}</div><div class="v">${inr(v)}</div><div class="s">${g.length} batch${g.length===1?'':'es'} · ${fmt(v/tot*100,0)}% of stock value</div></div>`}).join('')}</div>
 ${repPane('Search item, batch or warehouse…')}
 <div class="tablewrap"><table><thead><tr><th>Item Name</th><th>Batch / Lot</th><th>Warehouse</th><th class="num">Qty</th><th>Received</th><th class="num">Shelf life (days)</th><th>Expiry</th><th class="num">Days left</th><th>Status</th></tr></thead><tbody id="rrows"></tbody></table></div>
 <p class="hint">Expiry comes from the receipt batch (set from the item’s Shelf Life when it was received). Only items with “Expiry Date Required” switched on in Item Master appear here.</p>`}
function expiryFill(el,q,wait){let r=expiryRows();if(q)r=r.filter(x=>(x.item+' '+x.name+' '+x.batch+' '+x.wh).toLowerCase().includes(q));
 el.innerHTML=r.length?r.map(x=>`<tr><td>${esc(x.name||x.item)}</td><td class="code">${esc(x.batch||'—')}</td><td>${whLbl(x.wh)}</td><td class="num">${q3(x.qty)} ${esc(x.uom)}</td><td>${esc(fmtD(x.first))}</td><td class="num">${x.shelf||'—'}</td><td>${x.exp?esc(fmtD(x.exp)):'<span class="muted">—</span>'}</td><td class="num">${x.exp?x.ed:'—'}</td><td>${x.status==='Expired'?'<span class="pill p-bad">Expired</span>':x.status==='Within 30 days'?'<span class="pill p-warn">Within 30 days</span>':esc(x.status)}</td></tr>`).join(''):`<tr><td colspan="9" class="empty">${wait?'No batches with stock.':'Loading…'}</td></tr>`}
function batchHTML(){let r=batchRows();r=r.filter(x=>inF(x.wh));
 const tot=r.reduce((s,x)=>s+x.value,0)||1;
 return `<div class="head"><div><div class="crumb">Inventory</div><h1>Batch Stock &amp; Aging</h1></div></div>
 <div class="tiles">${BUCKETS.map(([,b])=>{const v=r.filter(x=>x.bucket===b).reduce((s,x)=>s+x.value,0);return `<div class="tile ${b==='Over 180 days'&&v>0?'alert':''}"><div class="k">${b}</div><div class="v">${inr(v)}</div><div class="s">${fmt(v/tot*100,0)}% of stock value</div></div>`}).join('')}</div>
 ${repPane('Search item or batch…')}
 <div class="tablewrap"><table><thead><tr><th>Item Name</th><th>Supplier</th><th>Batch / Lot</th><th>Warehouse</th><th class="num">Qty</th><th>Received</th><th class="num">Age (days)</th><th>Bucket</th><th>Expiry</th></tr></thead><tbody id="rrows"></tbody></table></div>
 <p class="hint">Issues and dispatches use the batch expiring first, then the oldest (FEFO / FIFO), unless a batch is entered on the dispatch line. Search a batch number in the Stock Ledger to trace where it went.</p>`}
function ledgerRows(){return list('ledger').sort((a,b)=>byCode(a,b)||String(a.date).localeCompare(String(b.date))||n(a.ts)-n(b.ts))}
function ledgerHTML(){return `<div class="head"><div><div class="crumb">Inventory</div><h1>Stock Ledger</h1></div></div>${repPane('Search item, batch, document…')}
 <div class="tablewrap"><table><thead><tr><th>Date</th><th>Type</th><th>Document</th><th>Item</th><th>Batch</th><th>Supplier</th><th>Warehouse</th><th>Party</th><th class="num">In</th><th class="num">Out</th><th class="num">Rate (₹)</th><th class="num">Value (₹)</th></tr></thead><tbody id="rrows"></tbody></table></div>`}
function fillReport(){const q=st.q.toLowerCase().trim(),el=$('#rrows');if(!el)return;const wait=ready||mode==='local';
 if(TXN_REG[st.view]){txnFill(el,wait);return}
 if(st.view==='expiry'){expiryFill(el,q,wait);return}
 if(st.view==='binstock'){binFill(el,q,wait);return}
 if(st.view==='stock'){let r=stockRepRows(st.month||curMonth(),st.filt);if(q)r=r.filter(x=>[x.item,x.name,x.type,x.group,x.sup,x.supName,scodeFor(x.item,x.sup)].join(' ').toLowerCase().includes(q));
  el.innerHTML=r.length?r.map(x=>`<tr><td>${esc(x.type)}</td><td>${esc(x.group||'—')}</td><td>${esc(x.name||x.item)}</td><td>${whLbl(x.wh)}</td><td>${x.sup?esc(x.supName||'—'):'<span class="muted">—</span>'}</td><td class="num">${q3(x.open)}</td><td class="num">${q3(x.inw)}</td><td class="num">${q3(x.out)}</td><td class="num"><b>${q3(x.bal)}</b></td><td>${esc(x.uom)}</td><td class="num">${fmt(x.rate)}</td><td class="num">${fmt(x.value)}</td></tr>`).join(''):`<tr><td colspan="12" class="empty">${wait?'No stock for this month.':'Loading…'}</td></tr>`;
  $('#rfoot').innerHTML=r.length?`<tr><td colspan="11"><b>Total stock value</b></td><td class="num"><b>${fmt(r.reduce((s,x)=>s+x.value,0))}</b></td></tr>`:''}
 else if(st.view==='batches'){let r=batchRows();r=r.filter(x=>inF(x.wh));if(q)r=r.filter(x=>(x.item+' '+x.name+' '+x.batch+' '+x.supplier+' '+x.supName+' '+scodeFor(x.item,x.supplier)).toLowerCase().includes(q));
  el.innerHTML=r.length?r.map(x=>`<tr><td>${esc(x.name||x.item)}</td><td>${x.supplier?esc(x.supName||'—'):'<span class="muted">—</span>'}</td><td class="code">${esc(x.batch||'—')}</td><td>${whLbl(x.wh)}</td><td class="num">${q3(x.qty)} ${esc(x.uom)}</td><td>${esc(fmtD(x.first))}</td><td class="num">${x.age}</td><td>${esc(x.bucket)}</td><td>${x.exp?esc(fmtD(x.exp))+' '+(x.ed<0?'<span class="pill p-bad">Expired</span>':x.ed<=30?`<span class="pill p-warn">${x.ed} days left</span>`:''):'<span class="muted">—</span>'}</td></tr>`).join(''):`<tr><td colspan="9" class="empty">${wait?'No stock yet.':'Loading…'}</td></tr>`}
 else{let r=ledgerRows();r=r.filter(x=>inF(x.wh));if(q)r=r.filter(x=>[x.item,x.ref,x.wh,x.type,x.party,x.batch,x.sup].join(' ').toLowerCase().includes(q));
  el.innerHTML=r.length?r.slice(0,500).map(x=>`<tr><td>${esc(fmtD(x.date))}</td><td>${esc(x.type)}</td><td class="code">${esc(x.ref)}</td><td>${esc(itemNm(x.item)||x.item)}</td><td class="code">${esc(x.batch||'')}</td><td>${esc(supName(x.sup)||'')}</td><td>${whLbl(x.wh)}</td><td>${esc(supName(x.party)||x.party||'')}</td><td class="num">${n(x.qty)>0?q3(x.qty):''}</td><td class="num">${n(x.qty)<0?q3(-x.qty):''}</td><td class="num">${fmt(x.rate)}</td><td class="num">${fmt(x.value)}</td></tr>`).join(''):`<tr><td colspan="12" class="empty">${wait?'No movements yet.':'Loading…'}</td></tr>`}}
function planRows(){const need={};
 for(const m of list('prods'))if(['Created','Released'].includes(m.status))for(const r of bomReq(m))if(isStocked(r.item))need[r.item]=(need[r.item]||0)+r.qty;
 for(const it of list('items'))if(it.active!==false&&n(it.reorder)>0&&!isFG(it.type)&&it.stocked!==false)need[it.code]=need[it.code]||0;
 return Object.entries(need).map(([item,req])=>{const it=get('items',item)||{},oh=onHand(item),po=openPoQty(item),ro=n(it.reorder);
  const short=Math.max(0,req+ro-oh-po);return {item,name:it.name||'',uom:it.uom||'',req,oh,po,ro,short,rate:n(it.stdCost)}})
  .filter(r=>r.req>0||r.short>0).sort((a,b)=>byCode(a,b))}
function planHTML(){const r=planRows(),sh=r.filter(x=>x.short>0);
 return `<div class="head"><div><div class="crumb">Production</div><h1>Material Planning</h1></div></div>
 <div class="pane">${can('prs','c')?`<button class="btn pri" data-act="mkprplan" ${sh.length?'':'disabled'}>Raise purchase requisition (${sh.length})</button>`:''}${can('pos','c')?`<button class="btn" data-act="mkpo" ${sh.length?'':'disabled'}>Create draft PO directly</button>`:''}<span class="sep"></span><button class="btn" data-act="rep-xlsx">Export Excel</button></div>
 <div class="tablewrap"><table><thead><tr><th>Item Name</th><th class="num">Needed for open MOs</th><th class="num">Reorder level</th><th class="num">On hand</th><th class="num">On open POs</th><th class="num">To purchase</th><th>Unit</th></tr></thead><tbody>
 ${r.length?r.map(x=>`<tr><td>${esc(x.name||x.item)}</td><td class="num">${q3(x.req)}</td><td class="num">${q3(x.ro)}</td><td class="num">${q3(x.oh)}</td><td class="num">${q3(x.po)}</td><td class="num">${x.short>0?`<span class="pill p-bad">${q3(x.short)}</span>`:'<span class="pill p-good">0</span>'}</td><td>${esc(x.uom)}</td></tr>`).join(''):`<tr><td colspan="7" class="empty">Nothing to plan. Requirements appear here when production orders are created or released, and for items with a reorder level.</td></tr>`}
 </tbody></table></div><p class="hint">To purchase = needed for created/released production orders + reorder level − on hand − quantity still due on approved POs.</p>`}
function schedHTML(){const t0=new Date();t0.setHours(0,0,0,0);const S0=t0.getTime(),SPAN=7*DAYMS,now=Date.now();
 const ops=allOps().filter(o=>n(o.end)>S0-DAYMS||o.status!=='Done');
 const wcs=list('workcenters').filter(w=>inF(w.code)).sort((a,b)=>a.code.localeCompare(b.code));
 const days=[...Array(7)].map((_,i)=>new Date(S0+i*DAYMS));
 const pend=ops.filter(o=>o.status!=='Done'&&o.mst!=='Finished'&&inF(o.wc)).sort((a,b)=>n(a.start)-n(b.start));
 const gantt=wcs.length?`<div class="tablewrap" style="margin-bottom:14px"><div class="gantt">
  <div class="g-row g-head"><div class="g-lab muted">Work center</div><div class="g-track">${days.map((d,i)=>`<span class="g-day" style="left:${i/7*100}%">${esc(d.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'}))}</span>`).join('')}</div></div>
  ${wcs.map(w=>{const mine=ops.filter(o=>o.wc===w.code),load=mine.filter(o=>o.status!=='Done'&&o.mst!=='Finished').reduce((s,o)=>s+n(o.mins),0)/60;
   return `<div class="g-row"><div class="g-lab"><b class="code">${esc(w.code)}</b><small>${esc(w.name)} · ${fmt(load,1)} h queued</small></div><div class="g-track">
   ${mine.filter(o=>n(o.end)>S0&&n(o.start)<S0+SPAN).map(o=>{const l=Math.max(0,(n(o.start)-S0)/SPAN*100),r=Math.min(100,(n(o.end)-S0)/SPAN*100);const cls=o.status==='Done'?'done':n(o.end)<now?'late':o.mst==='In Progress'?'ip':'';
    return `<span class="g-bar ${cls}" style="left:${l}%;width:${Math.max(.8,r-l)}%" data-goto="prods" data-id="${esc(sid(o.mo))}" title="${esc(`${o.mo} · Op ${o.seq} ${o.op} · ${fmtDT(o.start)} → ${fmtDT(o.end)}`)}">${esc(o.mo)} · ${esc(o.op)}</span>`}).join('')}
   <span class="g-now" style="left:${(now-S0)/SPAN*100}%"></span></div></div>`}).join('')}
 </div></div>`:'<div class="note">Add work centers and routings to see the machine schedule.</div>';
 return `<div class="head"><div><div class="crumb">Production</div><h1>Machine Schedule</h1></div></div>
 <div class="pane"><span class="muted" style="padding:0 6px">Next 7 days · shift from ${esc(company.shiftStart||'09:00')}${(company.weeklyOff||'Sunday')==='Sunday'?' · Sunday off':''}</span>
 ${msel('wcf','Work center filter',list('workcenters').map(w=>[w.code,w.code+' · '+w.name]),'All work centers','flex:0 1 220px')}</div>
 ${gantt}
 <section class="tab"><h2>Upcoming operations (${pend.length})</h2><div class="tablewrap"><table><thead><tr><th>Start</th><th>Finish</th><th>Work center</th><th>Order</th><th>Item</th><th class="num">Qty</th><th>Operation</th><th class="num">Hours</th><th>Status</th></tr></thead><tbody>
 ${pend.length?pend.map(o=>`<tr class="click" data-goto="prods" data-id="${esc(sid(o.mo))}"><td>${esc(fmtDT(o.start))}</td><td>${esc(fmtDT(o.end))}</td><td class="code">${esc(o.wc)}</td><td class="code">${esc(o.mo)}</td><td class="code">${esc(o.item)}</td><td class="num">${q3(o.qty)}</td><td>${o.seq} · ${esc(o.op)}</td><td class="num">${fmt(o.mins/60,1)}</td><td>${n(o.end)<now?'<span class="pill p-bad">Late</span>':pill(o.mst)}</td></tr>`).join(''):'<tr><td colspan="9" class="empty">No operations scheduled. Release a production order that has a routing.</td></tr>'}
 </tbody></table></div></section>
 <p class="hint">Each operation starts after the previous one on the order finishes and after the work center is free, within its working hours per day. Mark operations done on the production order.</p>`}

