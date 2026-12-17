/* ---- Inventory transaction registers ----
   One report per stock transaction type (GRN, MIN, MTN, ...). Each reads the stock ledger
   for its own ledger types and has its own filters: date range, item, supplier, warehouse, search. */
const TXN_REG={
 reg_grn:{title:'GRN Register',file:'grn_register',types:['GRN','GRN (QC hold)','GRN Rejected'],desc:'Goods received against GRN: accepted stock, stock on QC hold and rejected quantity.'},
 reg_qc:{title:'QC Stock Movement Register',file:'qc_stock_register',types:['QC accepted','QC rejected','QC release'],desc:'Stock moved by QC decisions: accepted, rejected and released from hold.'},
 reg_min:{title:'Material Issue Register',file:'material_issue_register',types:['Material Issue'],desc:'Direct material issues from stores (MIN).'},
 reg_mret:{title:'Material Return Register',file:'material_return_register',types:['Material Return'],desc:'Material returned back to stores.'},
 reg_mtn:{title:'Material Transfer Register',file:'material_transfer_register',types:['Transfer Out','Transfer In'],desc:'Stock transferred between warehouses (MTN): out from the source and in to the destination.'},
 reg_prod:{title:'Production Register',file:'production_register',types:['Production Consumption','Production Receipt','Production Receipt (QC hold)'],desc:'Raw material consumed and finished goods received against production orders.'},
 reg_dn:{title:'Dispatch Register',file:'dispatch_register',types:['Dispatch'],desc:'Stock dispatched against dispatch notes.'},
 reg_exb:{title:'Ex-Bond Clearance Register',file:'exbond_clearance_register',types:['Ex-Bond Clearance','Ex-Bond Duty'],desc:'Stock cleared from bond against ex-bond clearance entries.'},
 reg_pick:{title:'Pallet Pick to WIP Register',file:'pallet_pick_register',types:['Pallet Pick to WIP','Pallet Return to Store'],desc:'Pallets picked from store to WIP and pallets returned from WIP to store.'},
 reg_sj:{title:'Stock Journal Register',file:'stock_journal_register',types:['Opening Stock','Stock Adjustment','Physical Count','Scrap Write-off'],desc:'Opening stock, stock adjustments, physical count and scrap write-off.'},
};

const txnSt=()=>{st.txnf=st.txnf||{};return st.txnf[st.view]??={from:'',to:'',item:[],sup:[],wh:[]}};
const txnNf=(x,d=2)=>n(x).toLocaleString('en-IN',{maximumFractionDigits:d});

function txnRows(){const R=TXN_REG[st.view],s=txnSt(),q=(st.q||'').toLowerCase().trim();
 return list('ledger').filter(l=>R.types.includes(l.type)
   &&(!s.from||String(l.date||'')>=s.from)&&(!s.to||String(l.date||'')<=s.to)
   &&(!s.item.length||s.item.includes(l.item))
   &&(!s.sup.length||s.sup.includes(l.sup||''))
   &&(!s.wh.length||s.wh.includes(l.wh)))
  .filter(l=>!q||[l.ref,l.type,l.item,itemNm(l.item),l.batch,supName(l.sup),whName(l.wh),supName(l.party)||whName(l.party)||l.party].join(' ').toLowerCase().includes(q))
  .sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.ref).localeCompare(String(b.ref))||n(a.ts)-n(b.ts))}

function txnMS(k,label,opts,ph){const s=txnSt(),sel=s[k],id='txn-'+k;
 const txt=!sel.length?ph:sel.length<=2?sel.join(', '):sel.length+' selected';
 return `<details class="msel" data-msid="${id}" ${st.msOpen===id?'open':''} style="flex:0 1 200px;margin-left:6px"><summary class="search" aria-label="${esc(label)}" title="${esc(txt)}">${esc(txt)}</summary><div class="msel-list"><div class="msel-top"><button type="button" class="btn" data-txnclr="${k}">Clear selection</button></div>${opts.map(([v,t])=>`<label class="msel-row"><input type="checkbox" data-txnms="${k}" value="${esc(v)}" ${sel.includes(v)?'checked':''}><span>${esc(t)}</span></label>`).join('')||'<span class="muted">Nothing to choose</span>'}</div></details>`}

function txnHTML(){const R=TXN_REG[st.view],s=txnSt();
 const byC=(a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true});
 const items=list('items').slice().sort((a,b)=>byC(a.code,b.code)).map(i=>[i.code,i.code+' · '+(i.name||'')]);
 const sups=list('suppliers').slice().sort((a,b)=>byC(a.name||a.code,b.name||b.code)).map(x=>[x.code,x.code+' · '+(x.name||'')]);
 const whs=list('warehouses').slice().sort((a,b)=>byC(a.code,b.code)).map(w=>[w.code,w.code+' · '+(w.name||'')]);
 return `<div class="head"><div><div class="crumb">Inventory · Transaction Registers</div><h1>${esc(R.title)}</h1></div></div>
 <div class="pane" style="flex-wrap:wrap">
  <button class="btn" data-act="rep-xlsx">Export Excel</button>
  <label class="muted" for="txn-from" style="margin-left:6px">From</label><input type="date" id="txn-from" class="search" data-txnd="from" value="${esc(s.from)}" style="flex:0 1 160px;margin-left:4px" aria-label="From date">
  <label class="muted" for="txn-to" style="margin-left:6px">To</label><input type="date" id="txn-to" class="search" data-txnd="to" value="${esc(s.to)}" style="flex:0 1 160px;margin-left:4px" aria-label="To date">
  ${txnMS('item','Item filter',items,'All items')}
  ${txnMS('sup','Supplier filter',sups,'All suppliers')}
  ${txnMS('wh','Warehouse filter',whs,'All warehouses')}
  <input class="search" id="rq" placeholder="Search document, item, batch…" value="${esc(st.q)}" style="margin-left:0" aria-label="Search">
  <button class="btn" data-txnclr="all">Reset filters</button>
 </div>
 <p class="hint">${esc(R.desc)} Filters combine: date range, item, supplier and warehouse. Export Excel or Export PDF gives the register as currently filtered.</p>
 <div class="tablewrap"><table><thead><tr><th>Date</th><th>Document</th><th>Type</th><th>Item</th><th>Batch / Lot</th><th>Supplier</th><th>Warehouse</th><th>Party / To</th><th class="num">In Qty</th><th class="num">Out Qty</th><th class="num">Rate (₹)</th><th class="num">Value (₹)</th></tr></thead><tbody id="rrows"></tbody><tfoot id="rfoot"></tfoot></table></div>`}

function txnType(l){return (l.type||'')+(l.foc?' (FOC)':'')}
function txnFill(el,wait){const rows=txnRows();
 el.innerHTML=rows.length?rows.map(l=>{const q=n(l.qty);return `<tr><td>${fmtD(l.date)}</td><td>${esc(l.ref||'')}</td><td>${esc(txnType(l))}</td><td>${esc(itemNm(l.item)||l.item||'')}<div class="muted" style="font-size:11px">${esc(l.item||'')}</div></td><td>${esc(l.batch||'')}</td><td>${esc(supName(l.sup)||'')}</td><td>${whLbl(l.wh)}</td><td>${esc(supName(l.party)||whName(l.party)||l.party||'')}</td><td class="num">${q>0?txnNf(q,3):''}</td><td class="num">${q<0?txnNf(-q,3):''}</td><td class="num">${txnNf(l.rate)}</td><td class="num">${txnNf(l.value)}</td></tr>`}).join('')
  :`<tr><td colspan="12" class="muted">${wait?'No transactions match these filters.':'Loading…'}</td></tr>`;
 const tin=rows.reduce((t,l)=>t+Math.max(0,n(l.qty)),0),tout=rows.reduce((t,l)=>t+Math.max(0,-n(l.qty)),0),tval=rows.reduce((t,l)=>t+n(l.value),0);
 const f=$('#rfoot');if(f)f.innerHTML=`<tr><th colspan="8">Total · ${rows.length} entries</th><th class="num">${txnNf(tin,3)}</th><th class="num">${txnNf(tout,3)}</th><th></th><th class="num">${txnNf(tval)}</th></tr>`}

function txnExport(){const R=TXN_REG[st.view],s=txnSt(),rows=txnRows();
 const tag=(s.from||s.to)?'_'+(s.from||'start')+'_to_'+(s.to||'latest'):'';
 exportAoa(R.file+tag,['Date','Document','Type','Item Code','Item Name','Batch / Lot','Supplier','Warehouse','Party / To','In Qty','Out Qty','Rate (₹)','Value (₹)'],
  rows.map(l=>{const q=n(l.qty);return [l.date||'',l.ref||'',txnType(l),l.item||'',itemNm(l.item),l.batch||'',supName(l.sup)||'',whName(l.wh)||l.wh||'',supName(l.party)||whName(l.party)||l.party||'',q>0?+q.toFixed(3):'',q<0?+(-q).toFixed(3):'',+n(l.rate).toFixed(2),+n(l.value).toFixed(2)]}))}

// Filter events: date inputs and multi-select checkboxes update the state of the open register.
document.addEventListener('change',e=>{const t=e.target,k=t.dataset?.txnms,d=t.dataset?.txnd;if(!TXN_REG[st.view]||(!k&&!d))return;const s=txnSt();
 if(d)s[d]=t.value||'';
 else s[k]=[...document.querySelectorAll(`input[data-txnms="${k}"]:checked`)].map(x=>x.value);
 st.msOpen=k?'txn-'+k:null;render()});
document.addEventListener('click',e=>{const c=e.target.closest?.('[data-txnclr]');if(!c||!TXN_REG[st.view])return;e.preventDefault();e.stopPropagation();
 const s=txnSt(),k=c.dataset.txnclr;
 if(k==='all'){Object.assign(s,{from:'',to:'',item:[],sup:[],wh:[]});st.q=''}else s[k]=[];
 st.msOpen=k==='all'?null:'txn-'+k;render()});
