/* ---- dashboard ---- */
function dashHTML(){
 const items=list('items');let sv=0;for(const it of items)sv+=isTracked(it.code)?list('ledger').filter(l=>l.item===it.code).reduce((t,l)=>t+n(l.value),0):Math.max(0,onHand(it.code))*avgCost(it.code);
 const openPO=list('pos').filter(p=>['Approved','Partially Received'].includes(p.status));
 const mos=list('prods'),wip=mos.filter(m=>['Released','In Progress'].includes(m.status));
 const openSO=list('sos').filter(s=>['Confirmed','Partially Dispatched'].includes(s.status));
 const mon=today().slice(0,7),inv=list('sinv').filter(i=>i.status==='Posted'&&String(i.date).startsWith(mon));
 const rgp=list('gatepasses').filter(g=>g.type===GP_TYPES[1]&&['Out','Partially Returned'].includes(g.status)),rgpOd=rgp.filter(g=>g.expReturn&&g.expReturn<today());
 const low=items.filter(i=>i.active!==false&&n(i.reorder)>0&&onHand(i.code)<n(i.reorder));
 const lateOps=allOps().filter(o=>o.status!=='Done'&&o.mst!=='Finished'&&n(o.end)<Date.now());
 const appr=myApprovals();
 const flow=[['prs','Requisition',`${list('prs').filter(p=>p.status==='Pending Approval').length} to approve · ${list('prs').filter(p=>['Approved','Partially Ordered'].includes(p.status)).length} to order`],['pos','Purchase',`${list('pos').filter(p=>p.status==='Draft').length} draft · ${openPO.length} open`],['grns','Goods receipt',`${list('grns').filter(g=>g.status==='Draft').length} to post`],['mrs','Material request',`${list('mrs').filter(p=>p.status==='Pending Approval').length} to approve · ${list('mrs').filter(p=>['Approved','Partially Issued'].includes(p.status)).length} to issue`],
  ['prods','Production',`${mos.filter(m=>m.status==='Created').length} planned · ${wip.length} on floor`],['sos','Sales order',`${openSO.length} open`],['dispatches','Dispatch',`${list('dispatches').filter(g=>g.status==='Draft').length} to post`],['sinv','Invoice',`${list('dispatches').filter(g=>g.status==='Posted'&&!g.invoiced).length} to bill`]];
 return `<div class="head"><div><div class="crumb">${esc(new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</div><h1>Plant Dashboard</h1></div></div>
 <div class="flow">${flow.filter(([k])=>canSee(k)).map(([k,nm,ct],i)=>`<a href="#${k}"><div class="st">STEP ${i+1}</div><div class="nm">${nm}</div><div class="ct">${ct}</div></a>`).join('')}</div>
 <div class="tiles">
  <div class="tile" data-p="stock"><div class="k">Inventory value</div><div class="v">${crore(sv)}</div><div class="s">${items.length} items · ${list('warehouses').length} warehouses</div></div>
  <div class="tile" data-p="sinv"><div class="k">Sales invoiced this month</div><div class="v">${crore(inv.reduce((s,i)=>s+gstCalc(i).total,0))}</div><div class="s">${inv.length} invoices incl. GST</div></div>
  <div class="tile" data-p="pos"><div class="k">Open purchase orders</div><div class="v">${openPO.length}</div><div class="s">${crore(openPO.reduce((s,p)=>s+docTotal(p),0))} awaiting receipt</div></div>
  <div class="tile ${lateOps.length?'alert':''}" data-p="prods"><div class="k">Production on floor</div><div class="v">${wip.length}</div><div class="s">${lateOps.length?`${lateOps.length} operations running late`:'No operations late'}</div></div>
  <div class="tile" data-p="sos"><div class="k">Open sales orders</div><div class="v">${openSO.length}</div><div class="s">${crore(openSO.reduce((s,p)=>s+docTotal(p),0))} to dispatch</div></div>
  <div class="tile ${list('qcs').some(q=>q.status==='Pending')?'alert':''}" data-p="qcs"><div class="k">Waiting for QC</div><div class="v">${list('qcs').filter(q=>q.status==='Pending').length}</div><div class="s">${list('qcs').filter(q=>q.status==='Pending').reduce((t,q)=>t+(q.lines||[]).length,0)} item lines on hold</div></div>
  <div class="tile ${rgpOd.length?'alert':''}" data-p="gatepasses"><div class="k">Returnable gate passes out</div><div class="v">${rgp.length}</div><div class="s">${rgpOd.length?`${rgpOd.length} past return date`:'None overdue'}</div></div>
 </div>
 ${appr.length?`<section class="tab"><h2>Waiting for your approval (${appr.length})</h2><div class="tablewrap"><table><thead><tr><th>Document</th><th>Type</th><th>Date</th><th>Party / item</th><th class="num">Value (₹)</th><th>Created by</th></tr></thead><tbody>
  ${appr.slice(0,12).map(({v,l,d})=>`<tr class="click" data-goto="${v}" data-id="${esc(sid(d.no))}"><td class="code">${esc(d.no)}</td><td>${l}</td><td>${esc(fmtD(d.date))}</td><td>${esc(d.supplier||d.customer||d.party||d.item||(d.emp?(get('employees',d.emp)?.name||d.emp):'')||d.wh||'')}</td><td class="num">${ENT[v].gst?fmt(gstCalc(d).total):d.lines?fmt(docTotal(d)):''}</td><td>${uname(d.createdBy)}</td></tr>`).join('')}</tbody></table></div></section>`:''}
 <div class="cols2">
  <section class="tab" data-p="stock"><h2>Below reorder level<span class="sp"></span><a class="btn" href="#plan">Material planning →</a></h2>
   ${low.length?`<div class="tablewrap"><table><thead><tr><th>Item</th><th>Name</th><th class="num">On hand</th><th class="num">Reorder</th></tr></thead><tbody>${low.slice(0,10).map(i=>`<tr><td class="code">${esc(i.code)}</td><td>${esc(i.name)}</td><td class="num">${q3(onHand(i.code))}</td><td class="num">${q3(i.reorder)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="body muted">Every item with a reorder level is above it.</div>'}
  </section>
  <section class="tab" data-p="ledger"><h2>Recent stock movements<span class="sp"></span><a class="btn" href="#ledger">Stock ledger →</a></h2>
   ${list('ledger').length?`<div class="tablewrap"><table><thead><tr><th>Date</th><th>Document</th><th>Item</th><th class="num">Qty</th></tr></thead><tbody>${list('ledger').sort((a,b)=>n(b.ts)-n(a.ts)).slice(0,8).map(l=>`<tr><td>${esc(fmtD(l.date))}</td><td class="code">${esc(l.ref)}</td><td class="code">${esc(l.item)}</td><td class="num" style="color:var(${n(l.qty)<0?'--bad':'--good'})">${n(l.qty)>0?'+':''}${q3(l.qty)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="body muted">No movements yet. Post a GRN or an opening-stock journal to start.</div>'}
  </section>
 </div>
 ${!items.length&&ready?`<section class="tab"><h2>Getting started</h2><div class="body"><ol style="margin:0;padding-left:18px;line-height:1.9">
  <li>Fill in <a href="#company">Company Profile</a> (with your logo) — name, GSTIN, state, shift timing and PO approval limit.</li><li>Set permissions in <a href="#roles">Role Center</a>, add your team in <a href="#users">User Master</a> with their reporting manager, turn on any <a href="#apprflow">Approval Flow</a>, and your <a href="#departments">Departments</a> (Production, Stores, Maintenance, Quality…).</li><li>Add what you manufacture in <a href="#products">Product Master</a> and map each product to its BOM.</li>
  <li>Add <a href="#items">Items</a>, <a href="#suppliers">Suppliers</a>, <a href="#customers">Customers</a> — or import them from Excel.</li>
  <li>Set up <a href="#workcenters">Work Centers</a>, a <a href="#boms">BOM</a> and a <a href="#routings">Routing</a> for each finished good.</li>
  <li>Load opening stock with a <a href="#journals">Stock Journal</a>, then run PO → GRN → Production → SO → Dispatch → Invoice.</li></ol></div></section>`:''}`}

