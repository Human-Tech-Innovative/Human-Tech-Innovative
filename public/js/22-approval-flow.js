/* ---------- approval flow ---------- */
// Documents that need approval: which statuses can be submitted, and the action that runs when the last level approves.
const APPR_DOCS={punchreqs:{draft:['Draft','Rejected'],final:'approve'},prs:{draft:['Draft','Rejected'],final:'approve'},mrs:{draft:['Draft','Rejected'],final:'approve'},mtrs:{draft:['Draft','Rejected'],final:'approve'},lvapps:{draft:['Draft','Rejected'],final:'approve'},claims:{draft:['Draft','Rejected'],final:'approve'},mprs:{draft:['Draft','Rejected'],final:'approve'},compoffs:{draft:['Draft','Rejected'],final:'approve'},eops:{draft:['Draft','Rejected'],final:'approve'},resigns:{draft:['Draft','Rejected'],final:'approve'},pos:{draft:['Draft','Rejected'],final:'approve'},
 sos:{draft:['Draft','Rejected'],final:'confirm'},prods:{draft:['Created','Rejected'],final:'release'},journals:{draft:['Draft','Rejected'],final:'post'},
 gatepasses:{draft:['Draft','Rejected'],final:'approve'},sinv:{draft:['Draft','Rejected'],final:'post'},pinv:{draft:['Draft','Rejected'],final:'post'}};
const APPR_LABEL={punchreqs:'Miss punch request',rgprets:'RGP return',prs:'Purchase requisition',mrs:'Material request',pos:'Purchase order',prods:'Production order',sos:'Sales order',journals:'Stock journal',gatepasses:'Material gate pass',sinv:'Sales invoice',pinv:'Purchase invoice',mtrs:'Transfer request',claims:'Insurance claim',mprs:'Manpower requisition',lvapps:'Leave application',compoffs:'Comp-off',eops:'Employee gate pass',resigns:'Resignation'};
const HAS_VALUE=['prs','pos','sos','sinv','pinv'];
let APPROVALS={};
// Leave & comp-off: reporting manager → HR Manager (final), until the Admin changes it in Setup → Approval Flow
// Miss punch beyond the monthly limit: reporting manager, then HR Manager. The punch time is applied only after final approval.
const DEF_FLOWS={punchreqs:{on:true,levels:[{name:'Reporting manager',type:'manager'},{name:'HR Manager (final)',type:'role',role:'HR Manager'}]},lvapps:{on:true,levels:[{name:'Reporting manager',type:'manager'},{name:'HR Manager (final)',type:'role',role:'HR Manager'}]},
 compoffs:{on:true,levels:[{name:'Reporting manager',type:'manager'},{name:'HR Manager (final)',type:'role',role:'HR Manager'}]},
 eops:{on:true,levels:[{name:'Reporting manager (HOD)',type:'manager'},{name:'HR Manager (final)',type:'role',role:'HR Manager'}]}};
const apprCfg=v=>APPROVALS[v]||DEF_FLOWS[v]||null;
const flowOn=v=>!!(APPR_DOCS[v]&&apprCfg(v)?.on&&(apprCfg(v).levels||[]).length);
// reporting manager of a document: the employee's Reporting Manager (Employee Master) → their login; else the creator's "Reports to"
const loginOfEmp=code=>code?Object.values(USERS).find(x=>x.active!==false&&String(empOfUser(x)?.code||'').toLowerCase()===String(code).toLowerCase()):null;
function mgrOf(d){const e=d.emp?get('employees',d.emp):null;if(e?.reportsTo){const u=loginOfEmp(e.reportsTo);if(u)return u.id}
 if(d.emp){const self=loginOfEmp(d.emp);if(self?.reportsTo)return self.reportsTo;return ''}
 const cu=USERS[d.createdBy],ce=empOfUser(cu);if(ce?.reportsTo){const u=loginOfEmp(ce.reportsTo);if(u)return u.id}return cu?.reportsTo||''}
const docValue=(v,d)=>ENT[v].gst?gstCalc(d).total:docTotal(d);
const curLevel=d=>d.appr?.levels?.[d.appr.at];
function wfFor(v,d){let l=(WF[v]?.(d)||[]).filter(Boolean);const A=APPR_DOCS[v];if(!A||!flowOn(v))return l;
 l=l.filter(x=>!(x[0]===A.final&&A.draft.includes(d.status))&&x[0]!=='submit'&&!(d.appr&&['approve','reject'].includes(x[0])));
 if(A.draft.includes(d.status))l.unshift(['fsubmit','Submit for approval','c']);
 if(d.status==='Pending Approval'&&d.appr)l.unshift(['fapprove',d.appr.levels.length>1?`Approve (level ${d.appr.at+1} of ${d.appr.levels.length})`:'Approve','f'],['freject','Reject','f']);
 return l}
function levelWho(d,L){if(!L)return '';if(L.type==='manager'){const m=mgrOf(d);if(m)return nameOf(m)+' (reporting manager)';const e=d.emp&&get('employees',d.emp);return e?.reportsTo?`${empName(e.reportsTo)} (reporting manager — has no ERP login yet, so any approver)`:'Reporting manager not set in Employee Master, so any approver'}if(L.type==='user')return nameOf(L.user);return 'Any '+(L.role||'approver')}
function canApproveNow(v,d){if(d.status!=='Pending Approval'||!d.appr)return false;if(isAdmin())return true;if(d.createdBy&&d.createdBy===me.id&&!(d.emp&&d.emp!==myEmp()))return false;
 const L=curLevel(d);if(!L)return false;if(L.type==='manager'){const m=mgrOf(d);return m?m===me.id:can(v,'a')}if(L.type==='user')return L.user===me.id;if(L.type==='role')return me.roles.includes(L.role);return false}
const FLOWACT={
 fsubmit:async(d,v)=>{if(ENT[v].lines&&!ENT[v].linesOpt&&!(d.lines||[]).length)fail('Add at least one line.');if(ACT[v]?.submit)await ACT[v].submit(d);const val=docValue(v,d);
  const lv=(apprCfg(v).levels||[]).filter(l=>!(n(l.min)>0)||val>n(l.min));
  if(!lv.length){d.appr={levels:[],at:0,hist:[{at:Date.now(),by:me.id||'',nm:myName(),act:'No approval needed at this value'}]};await ACT[v][APPR_DOCS[v].final](d);return}
  d.appr={levels:lv.map(l=>({name:l.name||'',type:l.type||'manager',user:l.user||'',role:l.role||''})),at:0,hist:[{at:Date.now(),by:me.id||'',nm:myName(),act:'Submitted for approval'}]};d.status='Pending Approval'},
 fapprove:async(d,v)=>{const L=curLevel(d);d.appr.hist.push({at:Date.now(),by:me.id||'',nm:myName(),act:'Approved'+(L?.name?' — '+L.name:'')});d.appr.at++;
  if(d.appr.at>=d.appr.levels.length){d.status=APPR_DOCS[v].draft[0];await ACT[v][APPR_DOCS[v].final](d)}},
 freject:(d,v)=>{const L=curLevel(d);d.appr.hist.push({at:Date.now(),by:me.id||'',nm:myName(),act:'Rejected'+(L?.name?' — '+L.name:''),note:st.rejNote||''});d.rejectNote=st.rejNote||'';d.status='Rejected'}};
function apprBanner(v,d){if(!d.appr||!d.appr.levels)return '';const L=curLevel(d),pend=d.status==='Pending Approval';
 return `<section class="tab"><h2>Approval${pend?` — waiting at level ${d.appr.at+1} of ${d.appr.levels.length}`:''}</h2><div class="body">
 ${pend?`<p style="margin:0 0 8px">Now with <b>${esc(L?.name||'Level '+(d.appr.at+1))}</b>: ${esc(levelWho(d,L))}</p>`:''}
 ${d.status==='Rejected'&&d.rejectNote?`<div class="note">Rejected: ${esc(d.rejectNote)}. Make the changes and submit again.</div>`:''}
 ${d.appr.levels.length?`<ol class="steps">${d.appr.levels.map((l,i)=>`<li class="${i<d.appr.at?'done':i===d.appr.at&&pend?'cur':''}">${esc(l.name||'Level '+(i+1))} <span class="muted">· ${esc(levelWho(d,l))}</span></li>`).join('')}</ol>`:''}
 <ul class="log" style="padding:0">${(d.appr.hist||[]).map(h=>`<li><time>${esc(fmtDT(h.at))}</time><span>${esc(h.act)}${h.note?' — '+esc(h.note):''}</span><span class="muted">by ${esc(byName(h))}</span></li>`).join('')}</ul></div></section>`}

const fail=m=>{throw new Error(m)};
function qcLinks(v,d){const qs=list('qcs').filter(q=>q.ref===d.no),need=v==='grns'?(d.lines||[]).some(l=>l.item&&isQC(l.item)):isQC(d.item);
 if(!qs.length&&!need)return '';
 return `<section class="tab"><h2>Quality inspection</h2>${qs.length?`<div class="tablewrap"><table><thead><tr><th>QC number</th><th>Date</th><th>Items</th><th>Status</th></tr></thead><tbody>${qs.map(q=>`<tr class="click" data-goto="qcs" data-id="${esc(sid(q.no))}"><td class="code">${esc(q.no)}</td><td>${esc(fmtD(q.date))}</td><td>${(q.lines||[]).map(l=>esc(l.item)).join(', ')}</td><td>${pill(q.status)}</td></tr>`).join('')}</tbody></table></div>`
  :`<div class="body muted">Items marked “QC Required” go to the Quality Hold store when this is posted. A QC inspection is created automatically; accepted stock is released only after it is posted.</div>`}</section>`}
function qcHoldWh(){const w=list('warehouses').find(w=>w.type==='Quality Hold');if(!w)fail('Some items need QC. Create a warehouse with type “Quality Hold” (for example QC) first.');return w.code}
async function createQC(o){const c=ENT.qcs;for(let i=0;i<4;i++){const qc={date:today(),status:'Pending',inspector:'',remarks:'',...o,createdBy:me.id||'',createdAt:Date.now(),log:[{at:Date.now(),by:me.id||'',act:`Created from ${o.source} ${o.ref}`}]};
  qc.no=docNo(c,'qcs',qc);try{await put('qcs',sid(qc.no),qc,true);toast(`${qc.no} created for quality inspection`);return qc}catch(e){if(e?.code!=='exists')throw e;await reloadCol('qcs')}}fail('Could not number the QC inspection. Try again.')}
const ACT={
 qcs:{post:async d=>{for(const l of d.lines){const a=n(l.accepted),r=n(l.rejected);if(a<0||r<0)fail('Quantities can’t be negative.');if(Math.abs(a+r-n(l.qty))>1e-6)fail(`${l.item}: accepted + rejected must equal ${q3(l.qty)}.`)}
   const rejWh=list('warehouses').find(w=>w.type==='Rejected / Scrap')?.code;if(d.lines.some(l=>n(l.rejected)>0)&&!rejWh)fail('Create a warehouse with type “Rejected / Scrap” for rejected stock.');
   for(const l of d.lines){if(!isStocked(l.item))continue;const have=batchQty(l.item,d.holdWh,l.batch||'',l.sup||'')||(l.batch?0:batchBal(l.item,d.holdWh).filter(x=>!x.batch&&x.sup===(l.sup||'')).reduce((t,x)=>t+x.qty,0));if(have<n(l.qty)-1e-6)fail(`${l.item}: only ${q3(have)} left in ${d.holdWh}.`)}
   const rows=[];d.lines.forEach((l,k)=>{const base={date:d.postDate||today(),ref:d.no,item:l.item,rate:n(l.rate),party:d.party||'',batch:l.batch||'',sup:l.sup||'',exp:l.exp||''};
    rows.push({...base,id:'QCO-'+d.no+'-'+k,type:'QC release',wh:d.holdWh,qty:-n(l.qty)});
    if(n(l.accepted)>0)rows.push({...base,id:'QCA-'+d.no+'-'+k,type:'QC accepted',wh:d.wh,qty:n(l.accepted)});
    if(n(l.rejected)>0)rows.push({...base,id:'QCR-'+d.no+'-'+k,type:'QC rejected',wh:rejWh,qty:n(l.rejected)})});
   await addLedger(rows);
   if(d.source==='GRN'){const g=get('grns',d.ref);if(g){const x=clone(g);for(const l of d.lines){const gl=(x.lines||[]).find(y=>y.item===l.item&&(y.batch||'')===(l.batch||'')&&y.qc==='Pending');if(gl){gl.accepted=n(l.accepted);gl.rejected=n(l.rejected);gl.qc='Done'}}
    x.qcPending=(x.lines||[]).some(y=>y.qc==='Pending');x.log=[...(x.log||[]),{at:Date.now(),by:me.id||'',act:`QC result posted on ${d.no}`}];await put('grns',sid(x.no),x)}}
   if(d.source==='Production'){const m=get('prods',d.ref);if(m){const x=clone(m);x.qcAccepted=n(d.lines[0]?.accepted);x.qcRejected=n(d.lines[0]?.rejected);x.qcPending=false;x.log=[...(x.log||[]),{at:Date.now(),by:me.id||'',act:`QC result posted on ${d.no}`}];await put('prods',sid(x.no),x)}}
   if(!d.inspector)d.inspector=me.name;d.status='Completed'}},
 prs:{submit:d=>{if(!d.lines?.length)fail('Add at least one item.');d.status='Pending Approval'},
  approve:d=>{d.status='Approved';d.approvedBy=me.id},reject:d=>{d.status='Rejected'},close:d=>{d.status='Closed'},
  mkpo:d=>{const p=d.lines.filter(l=>n(l.qty)-n(l.ordered)>1e-9);if(!p.length)fail('Every line is already ordered.');const sups=[...new Set(p.map(l=>l.supplier).filter(Boolean))];
   openNew('pos',{pr:d.no,supplier:sups.length===1?sups[0]:'',remarks:`Against ${d.no}`,lines:p.map(l=>({item:l.item,qty:+(n(l.qty)-n(l.ordered)).toFixed(3),rate:l.rate}))});
   if(sups.length>1)toast('Lines have different suggested suppliers. Choose one supplier, or make one PO per supplier.');return 'nav'}},
 mrs:{submit:d=>{if(!d.lines?.length)fail('Add at least one item.');const se=reqStockErr('mrs',d);if(se)fail(se);d.status='Pending Approval'},
  approve:d=>{d.status='Approved';d.approvedBy=me.id},reject:d=>{d.status='Rejected'},close:d=>{d.status='Closed'},
  mkmin:d=>{openNew('mins',{mr:d.no,issuedTo:d.requestedBy||''});return 'nav'},
  mkpr:d=>{const s=mrShort(d);if(!s.length)fail('No shortage: the store has enough stock for every pending line.');
   openNew('prs',{dept:d.dept,mr:d.no,priority:'Urgent',purpose:`Shortage for material request ${d.no}`,lines:s.map(x=>({item:x.item,qty:x.short,rate:n(get('items',x.item)?.stdCost)}))});return 'nav'}},
 mins:{post:async d=>{const mr=get('mrs',d.mr);if(!mr)fail('Material request not found.');if(!['Approved','Partially Issued'].includes(mr.status))fail(`${mr.no} is ${mr.status}; only approved requests can be issued.`);
   const m=clone(mr),need={};
   const W=l=>l.wh||d.wh;
   for(const l of d.lines)if(n(l.qty)>0){if(isStocked(l.item)&&!W(l))fail(`Select the store for ${l.item}.`);const k=l.item+'|'+W(l)+'|'+String(l.batch||'').trim()+'|'+(l.sup||'');need[k]=(need[k]||0)+n(l.qty)}
   if(!Object.keys(need).length)fail('Enter an issue quantity on at least one line.');
   for(const [k,q] of Object.entries(need)){const [it,w,b,sp]=k.split('|');if(!isStocked(it))continue;const have=batchBal(it,w).filter(x=>(!b||x.batch===b)&&(!sp||x.sup===sp)).reduce((t,x)=>t+x.qty,0);if(have<q-1e-6)fail(`${it}${b?' batch '+b:''}${sp?' (this supplier)':''}: only ${q3(have)} in ${w}, this issue needs ${q3(q)}.`)}
   for(const l of d.lines)if(n(l.qty)>0&&allocTo(m.lines,l.item,n(l.qty),'issued')>1e-6)fail(`${l.item}: issuing more than requested on ${mr.no}.`);
   let k=0,val=0;const done=[];
   for(const l of d.lines.filter(l=>n(l.qty)>0)){const al=alloc(l.item,W(l),n(l.qty),String(l.batch||'').trim(),l.sup||'');al.forEach(a=>a.rate=+issueRate(l.item,a.batch).toFixed(4));
    await addLedger(al.map(a=>({id:'MIN-'+d.no+'-'+(k++),date:d.postDate||d.date,type:'Material Issue',ref:d.no,item:l.item,wh:W(l),qty:-a.qty,rate:a.rate,party:deptName(d.dept),batch:a.batch,sup:a.sup,exp:a.exp})));
    val+=al.reduce((t,a)=>t+a.qty*a.rate,0);done.push({item:l.item,qty:n(l.qty)});l.sup=oneSup(al);const bs=al.filter(a=>a.batch);if(bs.length)l.batch=bs.map(a=>bs.length>1?`${a.batch}×${q3(a.qty)}`:a.batch).join(', ')}
   m.status=m.lines.every(x=>n(x.issued)>=n(x.qty)-1e-6)?'Issued':'Partially Issued';m.log=[...(m.log||[]),{at:Date.now(),by:me.id||'',act:`Issued on ${d.no}`}];await put('mrs',sid(m.no),m);
   if(m.mo){const mo=get('prods',m.mo);if(mo&&['Released','In Progress'].includes(mo.status)){const o=clone(mo);o.issuedValue=+(n(o.issuedValue)+val).toFixed(2);const iss=o.issued||[];
    for(const x of done){const e=iss.find(y=>y.item===x.item);if(e)e.qty=+(n(e.qty)+x.qty).toFixed(3);else iss.push({item:x.item,qty:x.qty})}o.issued=iss;if(o.status==='Released')o.status='In Progress';
    o.log=[...(o.log||[]),{at:Date.now(),by:me.id||'',act:`Material issued on ${d.no}`}];await put('prods',sid(o.no),o)}}
   d.value=+val.toFixed(2);d.status='Posted'}},
 mrets:{post:async d=>{if(!d.lines.some(l=>n(l.qty)>0))fail('Enter a return quantity on at least one line.');
   if(d.min){const mi=get('mins',d.min);if(mi){const got={};for(const l of mi.lines||[])got[l.item]=(got[l.item]||0)+n(l.qty);const back={};for(const l of d.lines)back[l.item]=(back[l.item]||0)+n(l.qty);
    for(const [it,q] of Object.entries(back))if(q>(got[it]||0)+1e-6)fail(`${it}: returning ${q3(q)} but only ${q3(got[it]||0)} was issued on ${mi.no}.`)}}
   let k=0;for(const [i,l] of d.lines.entries()){const q=n(l.qty);if(q<=0)continue;if(isTracked(l.item)&&!String(l.batch||'').trim())l.batch=`${d.no}-${i+1}`;
    await addLedger([{id:'MRN-'+d.no+'-'+(k++),date:d.postDate||d.date,type:'Material Return',ref:d.no,item:l.item,wh:d.wh,qty:q,rate:+issueRate(l.item,String(l.batch||'').trim()).toFixed(4),party:deptName(d.dept),batch:String(l.batch||'').trim(),sup:l.sup||'',exp:''}])}
   d.status='Posted'}},
 items:{mkbom:d=>{const b=bomOf(d.code);if(b)openRec('boms',sid(b.code));else openNew('boms',{item:d.code});return 'nav'}},
 pos:{approve:async d=>{if(!d.lines?.length)fail('Add at least one line before approving.');const lim=n(company.poLimit);if(lim>0&&docTotal(d)>lim&&!isAdmin()&&!flowOn('pos'))fail(`This PO is above the approval limit of ${inr(lim)}. An Admin must approve it.`);await prOrdered(d);d.status='Approved';d.approvedBy=me.id},
  close:d=>{d.status='Closed'},mkgrn:d=>{openNew('grns',{po:d.no});return 'nav'}},
 boes:{final:d=>{if(!d.boeNo)fail('Enter the BOE number.');if(!(n(d.exRate)>0))fail('Enter the customs exchange rate.');const L=(d.lines||[]).filter(l=>l.item);if(!L.length)fail('Add the imported items.');
   for(const l of L)if(!(n(l.qty)>0)||!(n(l.rate)>0))fail(`${l.item}: enter qty and rate.`);
   const dup=list('boes').find(x=>x.no!==d.no&&String(x.boeNo).trim().toLowerCase()===String(d.boeNo).trim().toLowerCase()&&String(x.boeDate).slice(0,4)===String(d.boeDate).slice(0,4));if(dup)fail(`BOE ${d.boeNo} is already entered as ${dup.no}.`);
   boeStamp(d);d.status='Final'},
  reopen:d=>{if(list('grns').some(g=>g.boe===d.no&&g.status!=='Cancelled'))fail('A GRN is already linked to this Bill of Entry.');d.status='Draft'}},
 grns:{post:async d=>{const direct=d.against==='Direct';let po=null;
  if(d.pos===IMPORT_ST&&!d.boe)fail('Import supplier: select the Bill of Entry first — each item’s landed cost is taken from it.');
  if(d.boe)grnBoeCheck(d);
  if(d.boe)boeQtyCheck(d);
  if(direct){if(!get('suppliers',d.supplier))fail('Select the supplier.');for(const l of d.lines)if(n(l.qty)>0&&!(n(l.rate)>0))fail(`${l.item}: enter the rate.`)}
  else{po=get('pos',d.po);if(!po)fail('Purchase order not found.');if(!['Approved','Partially Received'].includes(po.status))fail(`${po.no} is ${po.status}; only approved POs can be received.`)}
  const p=po?clone(po):null;
  // FOC: goods free of cost. Quantity still moves stock and PO/BOE balances; the value is zero, so stock valuation is unchanged.
  const foc=!!(po?.foc||(d.boe&&get('boes',d.boe)?.foc));d.foc=foc;if(foc)for(const l of d.lines)l.rate=0;
  if(d.lines.some(l=>n(l.qty)>0&&isQC(l.item)))qcHoldWh();
  for(const l of d.lines){const q=n(l.qty);if(q<=0)continue;
   if(isQC(l.item)){l.accepted='';l.rejected='';l.qc='Pending'}
   else{let a=l.accepted===''||l.accepted==null?q-n(l.rejected):n(l.accepted);const r=l.rejected===''||l.rejected==null?q-a:n(l.rejected);
   if(Math.abs(a+r-q)>1e-6)fail(`${l.item}: accepted + rejected must equal received qty.`);l.accepted=a;l.rejected=r}
   if(p){let left=q;for(const pl of p.lines.filter(x=>x.item===l.item)){const t=Math.min(left,n(pl.qty)-n(pl.recv));if(t>0){pl.recv=+(n(pl.recv)+t).toFixed(3);left-=t}}
   if(left>1e-6)fail(`${l.item}: receiving more than pending on ${po.no}.`)}}
  if(!d.lines.some(l=>n(l.qty)>0))fail('Enter a received quantity on at least one line.');
  d.lines.forEach((l,i)=>{if(isTracked(l.item)&&!String(l.batch||'').trim())l.batch=`${d.no}-${i+1}`;if(!l.exp&&l.batch)l.exp=expFor(l.item,d.date)});
  // LPN plan: each line's LPN quantities must add up exactly to its received qty; LPN numbers must be unique
  d.lpns=(d.lpns||[]).filter(x=>n(d.lines[x.line]?.qty)>0);
  for(const [i,l] of d.lines.entries()){const q=n(l.qty);if(q<=0)continue;const mine=d.lpns.filter(x=>x.line===i),tot=mine.reduce((s,x)=>s+n(x.qty),0);
   if(!mine.length)continue;
   if(mine.some(x=>!String(x.lpn||'').trim()||!(n(x.qty)>0)))fail(`${l.item}: every LPN needs a number and a quantity above zero.`);
   if(Math.abs(tot-q)>1e-6)fail(`${l.item}: LPNs add up to ${q3(tot)} but the received qty is ${q3(q)}.`)}
  d.lpns.forEach(x=>x.lpn=String(x.lpn).trim());
  if(new Set(d.lpns.map(x=>x.lpn)).size!==d.lpns.length)fail('Two LPNs have the same number.');
  for(const x of d.lpns){const p=get('pallets',x.lpn);if(p&&p.grn!==d.no)fail(`LPN ${x.lpn} is already used on ${p.grn}.`)}
  const rejWh=list('warehouses').find(w=>w.type==='Rejected / Scrap')?.code;
  await addLedger(d.lines.filter(l=>n(l.accepted)>0).map((l,i)=>({id:'GRN-'+d.no+'-'+i,date:d.postDate||d.date,type:'GRN',foc:!!d.foc,ref:d.no,item:l.item,wh:d.wh,qty:n(l.accepted),rate:n(l.rate),party:d.supplier,sup:d.supplier,batch:l.batch||'',exp:l.exp||''})));
  if(rejWh)await addLedger(d.lines.filter(l=>n(l.rejected)>0).map((l,i)=>({id:'GRNR-'+d.no+'-'+i,date:d.postDate||d.date,type:'GRN Rejected',foc:!!d.foc,ref:d.no,item:l.item,wh:rejWh,qty:n(l.rejected),rate:n(l.rate),party:d.supplier,sup:d.supplier,batch:l.batch||''})));
  const qcl=d.lines.filter(l=>l.qc==='Pending'&&n(l.qty)>0);
  if(qcl.length){const hold=qcHoldWh();
   await addLedger(qcl.map((l,i)=>({id:'GRNQ-'+d.no+'-'+i,date:d.postDate||d.date,type:'GRN (QC hold)',foc:!!d.foc,ref:d.no,item:l.item,wh:hold,qty:n(l.qty),rate:n(l.rate),party:d.supplier,sup:d.supplier,batch:l.batch||'',exp:l.exp||''})));
   const doneQ=new Set(list('qcs').filter(q=>q.ref===d.no&&q.source==='GRN'&&q.status==='Completed').flatMap(q=>(q.lines||[]).map(x=>x.item)));
   const pendL=qcl.filter(l=>!doneQ.has(l.item));
   if(pendL.length){await createQC({source:'GRN',ref:d.no,party:d.supplier,wh:d.wh,holdWh:hold,lines:pendL.map(l=>({item:l.item,batch:l.batch||'',exp:l.exp||'',sup:d.supplier,qty:n(l.qty),rate:n(l.rate),accepted:'',rejected:'',remarks:''}))});d.qcPending=true}else d.qcPending=false}
  if(p){p.status=p.lines.every(x=>n(x.recv)>=n(x.qty)-1e-6)?'Received':'Partially Received';await put('pos',sid(p.no),p)}for(const x of d.lpns){const l=d.lines[x.line];await put('pallets',sid(x.lpn),{lpn:x.lpn,grn:d.no,line:x.line,item:l.item,batch:l.batch||'',exp:l.exp||'',qty:n(x.qty),wh:d.wh,supplier:d.supplier||'',bin:x.bin||'',status:x.bin?'Put away':'Pending put-away',rcvd:d.postDate||d.date})}
  d.grand=gstCalc(d).total;d.status='Posted';
  if(d.pos===IMPORT_ST&&!d.boe)setTimeout(()=>toast('Import GRN posted without a Bill of Entry — link the BOE on this GRN before booking its invoice, so stock gets the landed cost.'),600)},
  mkpinv:d=>{if(d.pos===IMPORT_ST&&!d.boe)fail('Link the Bill of Entry on this import GRN first — its landed cost becomes the stock value.');openNew('pinv',{grn:d.no});return 'nav'}},
 payruns:{process:d=>{if(!(d.lines||[]).length)fail('Fetch employees first.');const dup=list('payruns').find(x=>x.no!==d.no&&x.month===d.month&&x.status!=='Cancelled');if(dup)fail(`${dup.no} already exists for ${monthName(d.month)}.`);
   for(const l of d.lines){const c=payCalc(l);Object.assign(l,{earned:c.earned,pf:c.pf,esic:c.esic,pt:c.pt,tdsAmt:c.tds,net:c.net})}d.status='Processed';d.approvedBy=me.id},
  paid:d=>{if(!d.payDate)d.payDate=today();d.status='Paid'},reopen:d=>{d.status='Draft'},
  release:d=>{const h=(d.lines||[]).filter(l=>l.hold==='Hold');for(const l of h){l.hold='';l.released=today()}toast(`${h.length} held salary released`)}},
 appraisals:{submit:d=>{const L=(d.lines||[]).filter(l=>l.kra);if(!L.length)fail('Add at least one goal / KRA.');const w=L.reduce((t,l)=>t+n(l.weight),0);if(Math.abs(w-100)>0.01)fail(`Weights add up to ${dq(w)}% — they must total 100%.`);
   if(L.some(l=>!l.self))fail('Give your self rating for every goal.');if(!d.reviewer)d.reviewer=get('employees',d.emp)?.reportsTo||'';d.status='Manager Review'},
  review:d=>{const L=(d.lines||[]).filter(l=>l.kra);if(L.some(l=>!l.mgr))fail('Give the manager rating for every goal.');if(!d.finalRating)fail('Pick the final rating.');if(d.type==='Probation Review'&&!d.outcome)fail('Pick the probation outcome.');d.score=pmsScore(d);d.status='Reviewed'},
  sendback:d=>{d.status='Draft'},
  close:async d=>{const e=get('employees',d.emp);if(e&&d.type==='Probation Review'){if(d.outcome==='Confirm')await put('employees',sid(e.code),{...e,confirmed:true,status:'Active'});
   else if(d.outcome==='Extend probation'&&d.extendTo)await put('employees',sid(e.code),empAuto({...e,probationTill:d.extendTo}))}d.status='Closed';d.approvedBy=me.id}},
 claims:{submit:d=>{if(!(n(d.amount)>0))fail('Enter the amount claimed.');d.status='Pending Approval'},approve:d=>{d.status='Submitted to Insurer';d.approvedBy=me.id},reject:d=>{d.status='Rejected'},
  settle:d=>{if(d.approvedAmt===''||d.approvedAmt==null)fail('Enter the amount settled (0 if repudiated).');if(!d.settledOn)d.settledOn=today();d.status='Settled'}},
 mprs:{submit:d=>{d.status='Pending Approval'},approve:d=>{d.status='Approved';d.approvedBy=me.id},reject:d=>{d.status='Rejected'},close:d=>{d.status='Closed'}},
 candidates:{mkemp:async d=>{if(d.empCode)fail('Employee already created: '+d.empCode);const m=get('mprs',d.mpr)||{},code=nextCode(ENT.employees,'employees');
   await put('employees',sid(code),{code,name:d.name,dept:d.dept||m.dept||'',designation:d.designation||m.designation||'',category:m.category||'On-roll',doj:d.joinDate||today(),phone:d.phone||'',email:d.email||'',status:'Active',active:true,probation:6,noticeDays:30},1);d.empCode=code},
  offerltr:d=>{openNew('letters',{type:'Offer Letter',cand:d.id,ctc:d.offeredCtc||'',effDate:d.joinDate||''});st.draft.body=letterText(st.draft);return 'nav'}},
 inductions:{start:d=>{d.status='In Progress'},complete:d=>{const p=(d.lines||[]).filter(l=>l.topic&&l.done!=='Done');if(p.length)fail('Still pending: '+p.map(l=>l.topic).join(', '));d.status='Completed'}},
 letters:{genltr:d=>{d.body=letterText(d)},prnltr:d=>{printLetter(d);return 'stay'}},
 lvapps:{submit:d=>{if(!d.from||!d.to)fail('Enter From and To dates.');if(d.to<d.from)fail('To date is before From date.');const lt=get('leavetypes',d.ltype);if(!lt)fail('Pick the leave type.');
   if(d.half&&d.from!==d.to)fail('Half day is only for a single date.');if(d.half&&lt.halfDay===false)fail(`${lt.name} can’t be taken as a half day.`);d.days=leaveDays(d);if(!(d.days>0))fail('These dates are all weekly offs / holidays — no leave needed.');
   const clash=list('lvapps').find(a=>a.no!==d.no&&a.emp===d.emp&&['Pending Approval','Approved'].includes(a.status)&&a.from<=d.to&&a.to>=d.from);if(clash)fail(`Overlaps ${clash.no} (${fmtD(clash.from)} → ${fmtD(clash.to)}).`);
   const b=leaveBal(d.emp,d.ltype,d.from.slice(0,4),d.no);if(b.limited&&d.days>b.balance+1e-9)fail(`Only ${dq(b.balance)} day(s) of ${lt.name} available.`);d.status='Pending Approval'},
  approve:d=>{const b=leaveBal(d.emp,d.ltype,d.from.slice(0,4),d.no);if(b.limited&&n(d.days)>b.balance+1e-9)fail(`Only ${dq(b.balance)} day(s) available.`);d.status='Approved';d.approvedBy=me.id},
  reject:d=>{d.status='Rejected'},cancel:d=>{d.status='Cancelled'}},
 compoffs:{submit:d=>{const e=get('employees',d.emp);if(!d.workDate)fail('Enter the date worked.');if(d.workDate>today())fail('Comp-off is for a day already worked.');
   if(!(isWO(e,d.workDate)||holidayOn(d.workDate)))fail(`${fmtD(d.workDate)} is not a weekly off or holiday for this employee.`);
   const pd=punchDay(d.emp,d.workDate),sh=empShift(e,d.workDate);if(!pd||pd.miss)fail(`No complete punch (in and out) on ${fmtD(d.workDate)}.`);if(pd.hrs<n(sh.halfHrs||4))fail(`Only ${pd.hrs.toFixed(1)} h worked — less than a half day.`);
   d.days=pd.hrs>=n(sh.fullHrs||8)?'1':'0.5';
   const dup=list('compoffs').find(c=>c.no!==d.no&&c.emp===d.emp&&c.workDate===d.workDate&&['Pending Approval','Approved'].includes(c.status));if(dup)fail(`Already applied: ${dup.no}.`);
   d.status='Pending Approval'},approve:d=>{d.status='Approved';d.approvedBy=me.id},reject:d=>{d.status='Rejected'}},
 eops:{submit:d=>{if(d.type==='Personal'&&egpUsed(d)>=EGP_PERSONAL_MAX)fail(`Only ${EGP_PERSONAL_MAX} personal gate passes are allowed in a month — ${EGP_PERSONAL_MAX} already used in ${monthName(String(d.date).slice(0,7))}. Choose Official, Early Going or Late Coming if it applies.`);d.status='Pending Approval'},
  approve:d=>{d.status='Approved';d.approvedBy=me.id},reject:d=>{d.status='Rejected'},
  markout:d=>{d.actOut=new Date().toTimeString().slice(0,5);d.outAt=new Date().toISOString();d.status=d.type==='Early Going'?'Completed':'Out'},
  markin:d=>{d.actIn=new Date().toTimeString().slice(0,5);d.inAt=new Date().toISOString();d.status=d.type==='Late Coming'?'Completed':'Returned'}},
 resigns:{submit:d=>{const open=list('resigns').find(r=>r.no!==d.no&&r.emp===d.emp&&['Pending Approval','Approved'].includes(r.status));if(open)fail(`Already open: ${open.no}.`);
   resCalc(d);d.status='Pending Approval'},
  approve:async d=>{d.status='Approved';d.approvedBy=me.id;if(!(d.lines||[]).length)d.lines=EXIT_AREAS.map(area=>({area,check:EXIT_CHECK[area]||'',cl:'Pending',remarks:''}));
   if(d.apprLastDay&&d.apprLastDay<d.date)fail('Approved leaving date can’t be before the resignation date.');const e=get('employees',d.emp);if(e)await put('employees',sid(e.code),{...e,status:'Notice Period',dol:resLeave(d)})},
  reject:d=>{d.status='Rejected'},
  complete:async d=>{const p=(d.lines||[]).filter(l=>(l.cl||'Pending')==='Pending');if(p.length)fail('Clearance pending: '+p.map(l=>l.area).join(', '));
   const e=get('employees',d.emp);if(e)await put('employees',sid(e.code),{...e,status:'Left',active:false,dol:resLeave(d)});d.status='Exit Completed'}},
 mtrs:{submit:d=>{if(!d.lines?.some(l=>n(l.qty)>0))fail('Add at least one item.');const se=reqStockErr('mtrs',d);if(se)fail(se);d.status='Pending Approval'},
  approve:d=>{d.status='Approved';d.approvedBy=me.id},reject:d=>{d.status='Rejected'},close:d=>{d.lines=(d.lines||[]).map(l=>({...l,closed:Math.max(0,+(n(l.qty)-n(l.moved)).toFixed(3))}));d.status='Closed';d.closedBy=me.id;d.closedAt=Date.now()},
  mkmtn:d=>{openNew('mtns',{mtr:d.no,receivedBy:d.requestedBy||''});return 'nav'}},
 mtns:{post:async d=>{const m=get('mtrs',d.mtr);if(!m)fail('Transfer request not found.');if(!['Approved','Partially Transferred'].includes(m.status))fail(`${m.no} is ${m.status}.`);
  const FW=l=>l.wh;if(!d.toWh)fail('The request has no WIP warehouse.');if(d.lines.some(l=>n(l.qty)>0&&!FW(l)))fail('Select the From (Store) on every transfer line.');if(d.lines.some(l=>n(l.qty)>0&&FW(l)===d.toWh))fail('From and To warehouse are the same.');const need={};for(const l of d.lines)if(n(l.qty)>0&&isStocked(l.item)){const k=[FW(l),l.item,cleanBatch(l.batch)||'',l.sup||''].join('|');need[k]=(need[k]||0)+n(l.qty)}for(const [k,q] of Object.entries(need)){const [w,it,b,sp]=k.split('|');const have=batchBal(it,w).filter(x=>(!b||x.batch===b)&&(!sp||x.sup===sp)).reduce((t,x)=>t+x.qty,0);if(have<q-1e-6)fail(`${it}${b?' batch '+b:''}${sp?' (this supplier)':''}: only ${q3(have)} in ${w}, this transfer needs ${q3(q)}.`)}
  const x=clone(m);let k=0;const lines=d.lines.filter(l=>n(l.qty)>0);if(!lines.length)fail('Enter a transfer qty on at least one line.');
  for(const l of lines){const left=x.lines.filter(y=>y.item===l.item).reduce((t,y)=>t+n(y.qty)-n(y.moved),0);if(n(l.qty)>left+1e-6)fail(`${l.item}: only ${q3(left)} pending on ${m.no}.`);
   if(isStocked(l.item)){const have=String(l.batch||'').trim()?batchQty(l.item,FW(l),cleanBatch(l.batch)):onHand(l.item,FW(l));if(have<n(l.qty)-1e-6)fail(`${l.item}: only ${q3(have)} in ${FW(l)}.`)}}
  for(const l of lines){const q=n(l.qty),al=alloc(l.item,FW(l),q,cleanBatch(l.batch),l.sup||'');al.forEach(a=>a.rate=+issueRate(l.item,a.batch).toFixed(4));const dt=d.postDate||d.date;
   await addLedger(al.flatMap(a=>[{id:'MTNO-'+d.no+'-'+k,date:dt,type:'Transfer Out',ref:d.no,item:l.item,wh:FW(l),qty:-a.qty,rate:a.rate,party:d.toWh,batch:a.batch,sup:a.sup,exp:a.exp},
    {id:'MTNI-'+d.no+'-'+(k++),date:dt,type:'Transfer In',ref:d.no,item:l.item,wh:d.toWh,qty:a.qty,rate:a.rate,party:FW(l),batch:a.batch,sup:a.sup,exp:a.exp}]));
   l.sup=oneSup(al);const bs=al.filter(a=>a.batch);if(bs.length&&!String(l.batch||'').trim())l.batch=bs.map(a=>`${a.batch}×${q3(a.qty)}`).join(', ');
   let left=q;for(const y of x.lines.filter(y=>y.item===l.item)){const t=Math.min(left,n(y.qty)-n(y.moved));if(t>0){y.moved=+(n(y.moved)+t).toFixed(3);left-=t}}}
  x.status=x.lines.every(y=>n(y.moved)>=n(y.qty)-1e-6)?'Transferred':'Partially Transferred';await put('mtrs',sid(x.no),x);d.status='Posted'}},
 prods:{mkmtr:d=>{const p=mtrPending(d.no);if(!p.length)fail('Every BOM material of this order is already requested.');
   openNew('mtrs',{against:'Production',mo:d.no,item:d.item,toWh:d.rmWh||wipWh(),lines:p});return 'nav'},
  mkmr:d=>{const req=bomReq(d);if(!req.length)fail('This order has no BOM components.');const dep=list('departments').find(x=>/prod/i.test(x.name||''));
   openNew('mrs',{mo:d.no,wh:d.rmWh,purpose:'Production',dept:dep?.code||'',lines:req.map(r=>({item:r.item,qty:r.qty}))});return 'nav'},
  release:d=>{const b=get('boms',d.bom);if(!b)fail('Select a BOM.');if(b.item!==d.item)fail(`BOM ${b.code} is for ${b.item}, not ${d.item}.`);if(n(d.qty)<=0)fail('Planned qty must be more than zero.');if(!b.lines?.length)fail(`BOM ${b.code} has no components.`);
   if(d.routing){const r=get('routings',d.routing);if(!r)fail('Routing not found.');if(r.item!==d.item)fail(`Routing ${r.code} is for ${r.item}, not ${d.item}.`)}
   d.ops=d.routing?scheduleOps(d,Math.max(Date.now(),Date.parse(d.date+'T00:00'))):[];d.status='Released';d.approvedBy=me.id},
  resched:d=>{d.ops=scheduleOps(d,Date.now())},
  issue:async d=>{const req=bomReq(d),sh=req.filter(r=>isStocked(r.item)&&onHand(r.item,d.rmWh)<r.qty-1e-6);
   if(sh.length)fail('Not enough stock in '+d.rmWh+': '+sh.map(r=>`${r.item} short ${q3(r.qty-onHand(r.item,d.rmWh))}`).join(', ')+'. Raise a material transfer request and transfer the material to '+d.rmWh+' first.');
   let k=0,val=0;for(const r of req){const al=alloc(r.item,d.rmWh,r.qty,d.batchPick?.[r.item]||'');al.forEach(a=>a.rate=+issueRate(r.item,a.batch).toFixed(4));
    await addLedger(al.map(a=>({id:'MOI-'+d.no+'-'+(k++),date:postDt(d),type:'Production Consumption',ref:d.no,item:r.item,wh:d.rmWh,qty:-a.qty,rate:a.rate,party:'',batch:a.batch,sup:a.sup,exp:a.exp})));val+=al.reduce((t,a)=>t+a.qty*a.rate,0);r.batches=al.filter(a=>a.batch).map(a=>`${a.batch}×${q3(a.qty)}`).join(', ')}
   d.issued=req;d.issuedValue=+val.toFixed(2);d.status='In Progress'},
  finish:async d=>{const g=n(d.goodQty);if(g<=0)fail('Enter the good quantity produced, then click “Report as finished”.');
   // unit cost = materials consumed + routing conversion (machine-hour rates, consumables) for every wafer processed
   const rt=get('routings',d.routing),rc=rt?rtgCalc(rt):null,conv=rc?(rc.conv+rc.cons)*(g+n(d.scrapQty))/rc.cpw:0;
   d.matCost=+n(d.issuedValue).toFixed(2);d.convCost=+conv.toFixed(2);d.unitCost=+((d.matCost+conv)/g).toFixed(4);if(rc?.wp)d.costWp=+(d.unitCost/rc.wp).toFixed(4);const b=isTracked(d.item)?d.no:'';
   const q=isQC(d.item),toWh=q?qcHoldWh():d.fgWh;
   await addLedger([{id:'MOF-'+d.no,date:postDt(d),type:q?'Production Receipt (QC hold)':'Production Receipt',ref:d.no,item:d.item,wh:toWh,qty:g,rate:d.unitCost,party:'',batch:b,exp:b?expFor(d.item,today()):''}]);
   if(q){await createQC({source:'Production',ref:d.no,party:'',wh:d.fgWh,holdWh:toWh,lines:[{item:d.item,batch:b,qty:g,rate:d.unitCost,accepted:'',rejected:'',remarks:''}]});d.qcPending=true}
   for(const o of d.ops||[])if(o.status!=='Done'){o.status='Done';o.doneAt=Date.now();o.doneBy=me.id}d.status='Finished'}},
 sos:{confirm:d=>{if(!d.lines?.length)fail('Add at least one line before confirming.');d.status='Confirmed';d.approvedBy=me.id},close:d=>{d.status='Closed'},
  mkdn:d=>{openNew('dispatches',{so:d.no});return 'nav'},
  mkmo:d=>{const l=d.lines.find(x=>isFG(get('items',x.item)?.type));if(!l)fail('This order has no finished-good item to produce.');openNew('prods',{item:l.item,qty:n(l.qty)-n(l.disp),so:d.no});return 'nav'}},
 dispatches:{post:async d=>{const so=get('sos',d.so);if(!so)fail('Sales order not found.');const s=clone(so);
  const need={};for(const l of d.lines)if(n(l.qty)>0){const k=l.item+'|'+(l.batch||'').trim();need[k]=(need[k]||0)+n(l.qty)}
  for(const [k,q] of Object.entries(need)){const [it,b]=k.split('|');if(!isStocked(it))continue;const have=b?batchQty(it,d.wh,b):onHand(it,d.wh);if(have<q-1e-6)fail(`${it}${b?' batch '+b:''}: only ${q3(have)} in ${d.wh}, dispatch needs ${q3(q)}.`)}
  for(const l of d.lines){let left=n(l.qty);for(const sl of s.lines.filter(x=>x.item===l.item)){const t=Math.min(left,n(sl.qty)-n(sl.disp));if(t>0){sl.disp=+(n(sl.disp)+t).toFixed(3);left-=t}}if(left>1e-6)fail(`${l.item}: dispatching more than pending on ${so.no}.`)}
  if(!Object.keys(need).length)fail('Enter a dispatch quantity on at least one line.');
  let k=0;for(const l of d.lines.filter(l=>n(l.qty)>0)){const al=alloc(l.item,d.wh,n(l.qty),String(l.batch||'').trim());al.forEach(a=>a.rate=+issueRate(l.item,a.batch).toFixed(4));
   await addLedger(al.map(a=>({id:'DN-'+d.no+'-'+(k++),date:d.postDate||d.date,type:'Dispatch',ref:d.no,item:l.item,wh:d.wh,qty:-a.qty,rate:a.rate,party:d.customer,batch:a.batch,sup:a.sup,exp:a.exp})));
   const bs=al.filter(a=>a.batch);if(bs.length)l.batch=bs.map(a=>bs.length>1?`${a.batch}×${q3(a.qty)}`:a.batch).join(', ')}
  s.status=s.lines.every(x=>n(x.disp)>=n(x.qty)-1e-6)?'Dispatched':'Partially Dispatched';await put('sos',sid(s.no),s);d.status='Posted'},
  mkgp:d=>{const c=get('customers',d.customer);openNew('gatepasses',{type:GP_TYPES[2],partyType:'Party',party:c?.name||d.customer,partyAddr:c?.shipAddress||c?.address||'',partyGstin:c?.gstin||'',refDoc:d.no,vehicle:d.vehicle||'',purpose:'Sales Dispatch',
   lines:d.lines.map(l=>({item:l.item,desc:get('items',l.item)?.name||l.item,qty:l.qty,uom:get('items',l.item)?.uom||''}))});return 'nav'},
  mkinv:d=>{openNew('sinv',{dn:d.no});return 'nav'}},
 journals:{post:async d=>{const out={};for(const l of d.lines)if(n(l.qty)<0){const k=l.item+'|'+(l.batch||'').trim()+'|'+(l.supplier||'');out[k]=(out[k]||0)-n(l.qty)}
  for(const [k,q] of Object.entries(out)){const [it,b,sp]=k.split('|');if(!isStocked(it))continue;const have=batchQty(it,d.wh,b,sp);if(have<q-1e-6)fail(`${it}${b?' batch '+b:''}${sp?' from '+sp:''}: only ${q3(have)} in ${d.wh}.`)}
  let k=0;for(const [i,l] of d.lines.entries()){const q=n(l.qty);
   if(!q){if(!l.item)continue;const b=String(l.batch||'').trim();if(!b||!l.exp)fail(`${l.item}: to update expiry enter the batch and the new expiry (qty 0).`);await batchExpiryPropagate(l.item,b,l.supplier||'',l.exp);continue}
   if(q>0){if(isTracked(l.item)&&!String(l.batch||'').trim())l.batch=`${d.no}-${i+1}`;if(!l.exp&&l.batch)l.exp=expFor(l.item,d.date);
    await addLedger([{id:'SJ-'+d.no+'-'+(k++),date:d.postDate||d.date,type:d.reason,ref:d.no,item:l.item,wh:d.wh,qty:q,rate:n(l.rate)||n(get('items',l.item)?.stdCost),party:l.supplier||'',sup:l.supplier||'',batch:String(l.batch||'').trim(),exp:l.exp||''}])}
   else{const al=alloc(l.item,d.wh,-q,String(l.batch||'').trim(),l.supplier||'');al.forEach(a=>a.rate=+issueRate(l.item,a.batch).toFixed(4));await addLedger(al.map(a=>({id:'SJ-'+d.no+'-'+(k++),date:d.postDate||d.date,type:d.reason,ref:d.no,item:l.item,wh:d.wh,qty:-a.qty,rate:a.rate,party:a.sup||'',batch:a.batch,sup:a.sup,exp:a.exp})))}}
  d.status='Posted';d.approvedBy=me.id}},
 sinv:{post:async d=>{const dn=get('dispatches',d.dn);if(!dn)fail('Dispatch note not found.');if(dn.invoiced&&dn.invoiced!==d.no)fail(`${dn.no} is already billed on ${dn.invoiced}.`);
   if(!company.state)fail('Set your company’s state in Company Setup before posting invoices.');if(!d.lines?.length)fail('Invoice has no lines.');
   await put('dispatches',sid(dn.no),{...clone(dn),invoiced:d.no});const g=gstCalc(d);d.taxable=+g.taxable.toFixed(2);d.taxAmt=+g.tax.toFixed(2);d.grand=g.total;d.status='Posted';d.approvedBy=me.id},
  dlinv:d=>{downloadInvoice(d);return 'stay'}},
 pinv:{post:async d=>{const g=get('grns',d.grn);if(!g)fail('GRN not found.');if(g.billed&&g.billed!==d.no)fail(`${g.no} is already booked on ${g.billed}.`);
   await put('grns',sid(g.no),{...clone(g),billed:d.no});const t=gstCalc(d);d.grand=t.total;d.status='Posted';d.approvedBy=me.id}},
 gatepasses:{approve:d=>{if(d.type===GP_TYPES[1]&&!d.expReturn)fail('Set the expected return date for a returnable gate pass.');if(!d.lines?.length)fail('Add at least one line.');d.status='Approved';d.approvedBy=me.id;d.approvedName=myName();d.approvedAt=Date.now()},
  mkret:d=>{openNew('rgprets',{gp:d.no,...rgpLines(d)});return 'nav'},print:d=>{gpPrint(d);return 'stay'},
  gatein:d=>{d.status='Closed';d.inAt=Date.now()},
  gateout:d=>{d.outAt=Date.now();d.status=d.type===GP_TYPES[1]?'Out':'Closed'},
  ret:d=>{for(const l of d.lines)if(n(l.returned)>n(l.qty)+1e-6)fail(`${l.desc}: returned qty is more than sent.`);
   if(!d.lines.some(l=>n(l.returned)>0))fail('Enter the returned quantity on the lines first.');d.status=d.lines.every(l=>n(l.returned)>=n(l.qty)-1e-6)?'Returned':'Partially Returned'},
  close:d=>{d.status='Closed'}},
 rgprets:{post:async d=>{const g=clone(get('gatepasses',sid(d.gp||''))||{});if(!g.no)fail('Select the returnable gate pass.');if(!['Out','Partially Returned'].includes(g.status))fail(`${g.no} is ${g.status} — nothing is pending to come back.`);
   const got=(d.lines||[]).filter(l=>n(l.qty)>0);if(!got.length)fail('Enter the quantity received back on at least one line.');
   for(const l of got){const gl=g.lines?.[l.ln];if(!gl)fail('This return no longer matches the gate pass lines — create it again.');const pend=n(gl.qty)-n(gl.returned);if(n(l.qty)>pend+1e-6)fail(`${gl.desc}: ${q3(l.qty)} received but only ${q3(pend)} is pending.`)}
   for(const l of got){const gl=g.lines[l.ln];gl.returned=+(n(gl.returned)+n(l.qty)).toFixed(3)}
   for(const gl of g.lines)Object.assign(gl,{retShow:q3(n(gl.returned)),pendShow:q3(Math.max(0,n(gl.qty)-n(gl.returned)))});
   g.status=g.lines.every(x=>n(x.returned)>=n(x.qty)-1e-6)?'Returned':'Partially Returned';logAct(g,`${d.no}: ${got.map(l=>q3(l.qty)+' '+(l.uom||'')+' '+l.desc).join(', ')} received back`);
   await put('gatepasses',sid(g.no),g);d.status='Posted'}},
};
// lines of an RGP still to come back
function rgpLines(g){return {lines:(g.lines||[]).map((l,i)=>({ln:i,desc:(l.item?l.item+' · ':'')+(l.desc||''),uom:l.uom||'',sent:q3(n(l.qty)),pend:q3(Math.max(0,n(l.qty)-n(l.returned))),qty:'',cond:'OK',note:''})).filter(l=>n(String(l.pend).replace(/,/g,''))>0)}}
// printable gate pass
function gpPrint(d){if(lyOn('gatepass'))return printDoc(layoutHTML('gatepass',d),sid(d.no)+'.html','gatepass');
 const co=company,rgp=d.type===GP_TYPES[1],sup=d.vendor?get('suppliers',d.vendor):null,req=get('employees',d.reqBy);
 const html=`<!doctype html><html><head><meta charset="utf-8"><title>${esc(d.no)}</title><style>body{font:13px/1.45 'Segoe UI',system-ui,sans-serif;color:#111;margin:24px}h1{font-size:18px;margin:0}.t{text-align:center;font-weight:bold;letter-spacing:.08em;border:1px solid #333;border-bottom:0;padding:6px;font-size:15px}
 .box{border:1px solid #333;padding:10px}.g{display:grid;grid-template-columns:1fr 1fr}.g>.box+.box{border-left:0}table{width:100%;border-collapse:collapse;margin-top:-1px}th,td{border:1px solid #333;padding:5px 6px;vertical-align:top}th{background:#eee;font-size:11px;text-transform:uppercase}.r{text-align:right}
 .sig{display:grid;grid-template-columns:repeat(5,1fr);border:1px solid #333;border-top:0}.sig div{padding:40px 6px 6px;text-align:center;font-size:12px;border-left:1px solid #333}.sig div:first-child{border-left:0}@media print{body{margin:8mm}}</style></head><body>
 <div class="t">${rgp?'RETURNABLE':'NON-RETURNABLE'} MATERIAL GATE PASS</div>
 <div class="g"><div class="box">${co.logo?`<img src="${esc(co.logo)}" alt="" style="float:right;max-height:50px;max-width:160px">`:''}<h1>${esc(co.legal||co.name||'')}</h1><div>${esc(co.address||'').replace(/\n/g,'<br>')}</div><div>GSTIN: ${esc(co.gstin||'')}</div></div>
 <div class="box"><div>Gate Pass No: <b>${esc(d.no)}</b></div><div>Date: <b>${esc(fmtD(d.date))}</b></div><div>Purpose: ${esc(d.purpose||'')}</div>${rgp?`<div>Expected return: <b>${esc(fmtD(d.expReturn))}</b></div>`:''}<div>Ref: ${esc(d.refDoc||'')}</div></div></div>
 <div class="g"><div class="box" style="border-top:0"><b>${d.vendor?'Vendor':'Party'}</b><div>${esc(gpParty(d))}</div><div>${esc(d.partyAddr||sup?.address||'').replace(/\n/g,'<br>')}</div><div>GSTIN: ${esc(d.partyGstin||sup?.gstin||'—')}</div><div>${esc(d.contact||'')}</div></div>
 <div class="box" style="border-top:0"><div>Requested by: <b>${esc(req?empFull(req):'')}</b> ${req?.dept?'('+esc(get('departments',req.dept)?.name||req.dept)+')':''}</div><div>Transport: ${esc(d.transport||'')} · Vehicle: ${esc(d.vehicle||'')}</div><div>Driver / carrier: ${esc(d.driver||'')}</div><div>E-way bill: ${esc(d.ewb||'')}</div></div></div>
 <table><thead><tr><th>#</th><th>Item / Description</th><th>HSN</th><th class="r">Qty</th><th>Unit</th><th class="r">Approx. value ₹</th>${rgp?'<th class="r">Returned</th>':''}</tr></thead><tbody>${(d.lines||[]).map((l,i)=>`<tr><td>${i+1}</td><td>${esc(l.desc||'')}${l.item?`<div style="font-size:11px;color:#555">${esc(l.item)}</div>`:''}</td><td>${esc(l.hsn||'')}</td><td class="r">${q3(l.qty)}</td><td>${esc(l.uom||'')}</td><td class="r">${l.value?fmt(l.value):''}</td>${rgp?`<td class="r">${q3(n(l.returned))}</td>`:''}</tr>`).join('')}</tbody></table>
 ${d.remarks?`<div class="box" style="border-top:0">Remarks: ${esc(d.remarks)}</div>`:''}
 <div class="sig"><div>Prepared by<br><b>${esc(d.createdBy?nameOf(d.createdBy):'')}</b></div><div>Requested by<br><b>${esc(req?empFull(req):'')}</b></div><div>Approved by<br><b>${esc(d.approvedName||(d.approvedBy?nameOf(d.approvedBy):''))}</b></div><div>Security</div><div>Receiver’s signature</div></div></body></html>`;
 printDoc(html,sid(d.no)+'.html','gatepass')}
/* read-only values taken from masters / calculated, shown while the entry is being made (not only after Save) */
function canteenCalc(d){const m=get('meals',d.meal);if(!m){d.rate='';d.amount='';return}d.rate=n(m.rate);d.amount=Math.round(n(d.qty||1)*d.rate*100)/100}
function liveCalc(){const v=st.view,d=st.draft;if(!d)return;let keys;
 if(v==='canteen'){canteenCalc(d);keys=['rate','amount']}
 else if(v==='ctcs'){const x=ctcCalc(clone(d));keys=['gross','net','ctcMonthly'];for(const k of keys)d[k]=x[k]||''}
 else if(v==='appraisals'){d.score=pmsScore(d)||'';keys=['score']}
 else return;
 for(const k of keys){const el=document.querySelector(`[data-k="${k}"]`);if(el)el.value=d[k]??''}}
for(const ev of ['input','change'])document.addEventListener(ev,e=>{if(e.target.closest?.('input,select'))liveCalc()});
// calculated columns of a line (Earned, OT Amount, PF, Net Pay…) follow what is typed in that line, without waiting for Save
document.addEventListener('input',e=>{const t=e.target,d=st.draft;if(!d||t.dataset?.li==null||t.tagName==='SELECT')return;const l=d.lines?.[+t.dataset.li],tr=t.closest('tr');if(!l||!tr)return;
 ENT[st.view]?.lines?.forEach(f=>{const td=f.calc?tr.querySelector(`td[data-calc="${f.k}"]`):null;if(td)td.innerHTML=esc(f.calc(d,l)||'—').split('; ').join('<br>')})});
/* autofill on change */
const LIVE_K={employees:['probation','sameAddr','address','annualCtc','tds','name'],resigns:['noticeDays'],boes:['bcdD','aidcD','swsD','addD','sgdD','igstD','cessD']};   // non-select fields that recalculate other fields
function onField(v,k,d){let r=0;const c=ENT[v];
 if(st.isNew&&c.auto&&d[c.key]===st.autoCode&&(seriesOf(v).rules||[]).some(x=>x.f===k)){const nc=genNo(v,d);if(nc!==d[c.key]){d[c.key]=nc;st.autoCode=nc;r=1}}
 return onField0(v,k,d)||r||(c.fields.some(f=>f.when||f.val)?1:0)}   // forms with show/hide or computed fields redraw on a select or date change
function onField0(v,k,d){
 if(v==='compoffs'&&['emp','workDate'].includes(k)){coAuto(d);return 1}
 if(v==='lvapps'&&['from','to','half','ltype','emp'].includes(k)){lvCalc(d);return 1}
 if(v==='employees'&&['gender','marital','name'].includes(k)){empTitle(d,k!=='name');return 1}
 if(v==='employees'&&['doj','probation','sameAddr','address'].includes(k)){empAuto(d);return 1}
 if(v==='resigns'&&['date','noticeDays','emp'].includes(k)){resCalc(d);return 1}
 if(v==='appraisals'&&k==='emp'){d.reviewer=get('employees',d.emp)?.reportsTo||d.reviewer||'';return 1}
 if(v==='letters'&&['type','emp','cand'].includes(k)&&d.type){if(k==='cand'&&!n(d.ctc))d.ctc=get('candidates',d.cand)?.offeredCtc||'';return 1}
 if((v==='suppliers'||v==='customers')&&k==='state'){if(isForeign(d.state)){if(/^\s*india\s*$/i.test(d.country||''))d.country=''}else d.country='India';if(v==='suppliers')d.stype=isForeign(d.state)?'Import':'Domestic';return 1}
 if(v==='suppliers'&&k==='stype'){if(d.stype==='Import'){d.state=IMPORT_ST;if(/^\s*india\s*$/i.test(d.country||''))d.country=''}else if(isForeign(d.state)){d.state='';d.country='India'}return 1}
 if(v==='items'&&k==='type'){const t=get('itemtypes',d.type);d.stocked=t?t.inventory!==false:true;if(!groupsOf(d.type).includes(d.group)){d.group='';d.subgroup=''}else if(d.subgroup&&!subsOf(d.type,d.group).includes(d.subgroup))d.subgroup='';applyGroup(d);return 1}
 if(v==='items'&&(k==='group'||k==='subgroup')){if(k==='group'&&!subsOf(d.type,d.group).includes(d.subgroup))d.subgroup='';applyGroup(d);return 1}
 const wh=t=>list('warehouses').find(w=>w.type===t)?.code;
 if(v==='mins'&&k==='mr'){const m=get('mrs',d.mr);d.dept=m?.dept||'';if(m&&!d.issuedTo)d.issuedTo=m.requestedBy||'';d.lines=m?mrPending(m).map(x=>({item:x.item,qty:x.pend,batch:'',wh:d.wh||''})):[];return 1}
 if(v==='mrets'&&k==='min'){const m=get('mins',d.min);if(m){d.dept=m.dept;d.wh=d.wh||m.wh;d.lines=(m.lines||[]).filter(l=>n(l.qty)>0).map(l=>({item:l.item,qty:l.qty,batch:/[×,]/.test(String(l.batch||''))?'':(l.batch||''),sup:l.sup||''}))}return 1}
 if(v==='mrs'&&k==='mo'){const m=get('prods',d.mo);if(m){if(!(d.lines||[]).some(l=>l.item))d.lines=bomReq(m).map(r=>({item:r.item,qty:r.qty}))}return 1}
 if((v==='mrs'||v==='mins')&&k==='wh')return 1;
 if(k==='requestedBy'&&['prs','mrs'].includes(v)){const e=get('employees',d.requestedBy);if(e?.dept&&!d.dept)d.dept=e.dept;return 1}
 if(v==='mtrs'&&k==='mo'){const m=get('prods',d.mo);d.item=m?.item||'';if(m?.rmWh)d.toWh=m.rmWh;d.lines=m?mtrPending(m.no,d.no):[];return 1}
 if(v==='mtrs'&&k==='against'){if(d.against!=='Production'){d.mo='';d.item=''}if(!(d.lines||[]).length)d.lines=[{}];return 1}
 if(v==='mtns'&&k==='mtr'){const m=get('mtrs',d.mtr);d.mo=m?.mo||'';d.against=m?.against||'Production';d.toWh=m?.toWh||'';d.receivedBy=d.receivedBy||m?.requestedBy||'';
  d.lines=(m?.lines||[]).filter(l=>n(l.qty)-n(l.moved)>0).map(l=>({item:l.item,qty:+(n(l.qty)-n(l.moved)).toFixed(3),batch:'',wh:''}));return 1}
 if(v==='grns'&&k==='against'){if(d.against==='Direct'){d.lpns=[];if(d.po){d.po='';d.supplier='';d.pos='';d.lines=[]}if(!(d.lines||[]).length)d.lines=[{}]}
  else if(!d.po){d.supplier='';d.pos='';d.lines=[]}return 1}
 if(v==='gatepasses'&&k==='vendor'){const x=get('suppliers',d.vendor);if(x){d.party=x.name;d.partyAddr=x.address||d.partyAddr||'';d.partyGstin=x.gstin||'';d.contact=d.contact||[x.contact,x.phone].filter(Boolean).join(' · ')}return 1}
 if(v==='gatepasses'&&k==='partyType'){if(d.partyType!=='Vendor'){d.vendor=''}else{d.party='';d.partyAddr='';d.partyGstin=''}return 1}
 if(v==='gatepasses'&&k==='type'){if(!(d.type===GP_TYPES[2]?GP_PURP_NRGP:GP_PURP_RGP).includes(d.purpose))d.purpose='';if(d.type!==GP_TYPES[1])d.expReturn='';return 1}
 if(v==='rgprets'&&k==='gp'){const g=get('gatepasses',sid(d.gp||''));Object.assign(d,g?rgpLines(g):{lines:[]});return 1}
 if(v==='grns'&&k==='supplier'){d.pos=get('suppliers',d.supplier)?.state||'';if(d.boe&&get('boes',d.boe)?.supplier!==d.supplier)d.boe='';return 1}
 if(v==='boes'&&/^(bcd|aidc|sws|add|sgd|igst|cess)D$/.test(k)){const f=k.slice(0,-1);for(const l of d.lines||[])l[f]=d[k];return 1}   // header duty % → every item; lines stay editable
 if(v==='boes'&&k==='po'){const p=get('pos',d.po);if(p){d.supplier=p.supplier;if(!(d.lines||[]).some(l=>l.item))d.lines=(p.lines||[]).map(l=>({item:l.item,hsn:get('items',l.item)?.hsn||'',qty:n(l.qty)-n(l.recv),rate:'',...Object.fromEntries(BOE_DUTY.map(([f])=>[f,d[f+'D']??''])),...(get('items',l.item)?.gst!=null&&get('items',l.item)?.gst!==''?{igst:get('items',l.item).gst}:{})})).filter(l=>l.qty>0)}return 1}
 if(v==='grns'&&k==='boe'&&d.status==='Posted'){const old=get('grns',sid(d.no))||{};if(!d.boe){d.boe=old.boe||'';toast('A linked Bill of Entry can be changed, not removed.',1);return 1}
  try{grnBoeCheck(d);toast(`Rates taken from Bill of Entry ${get('boes',d.boe).boeNo} — Save to update the stock value.`)}catch(x){d.boe=old.boe||'';for(const l of d.lines||[]){const o=(old.lines||[]).find(z=>z.item===l.item&&(z.batch||'')===(l.batch||''));if(o)l.rate=o.rate}toast(x.message,1)}return 1}
 if(v==='grns'&&k==='boe'){const b=get('boes',d.boe);if(!b)return 1;const its=boeItems(b),recv=boeRecv(b.no,d.no);if(!String(d.invNo||'').trim()){d.docType='Bill of Entry';d.invNo=b.boeNo;d.invDate=b.boeDate}
  if(d.against==='Direct')d.lines=Object.values(its).map(x=>{const q=+Math.max(0,x.qty-n(recv[x.item])).toFixed(3),it=get('items',x.item)||{};return {item:x.item,hsn:x.hsn||it.hsn||'',qty:q,accepted:q,rejected:0,rate:+x.rate.toFixed(6),gst:0,batch:'',exp:''}}).filter(l=>l.qty>0);
  else for(const l of d.lines||[])if(its[l.item]){l.rate=+its[l.item].rate.toFixed(6);l.gst=0}
  if(!d.wh)d.wh=wh('Raw Material')||'';return 1}
 if(v==='grns'&&k==='po'){const p=get('pos',d.po);d.supplier=p?.supplier||'';if(d.boe&&get('boes',d.boe)?.supplier!==d.supplier)d.boe='';d.pos=get('suppliers',d.supplier)?.state||'';d.lpns=[];d.lines=(p?.lines||[]).filter(l=>n(l.qty)-n(l.recv)>0).map(l=>{const q=+(n(l.qty)-n(l.recv)).toFixed(3),it=get('items',l.item)||{};return {item:l.item,hsn:it.hsn||'',qty:q,accepted:q,rejected:0,rate:l.rate,gst:it.gst??'',batch:'',exp:''}});if(!d.wh)d.wh=wh('Raw Material')||'';return 1}
 if(v==='dispatches'&&k==='so'){const s=get('sos',d.so);d.customer=s?.customer||'';d.lines=(s?.lines||[]).filter(l=>n(l.qty)-n(l.disp)>0).map(l=>({item:l.item,qty:+(n(l.qty)-n(l.disp)).toFixed(3),rate:l.rate,batch:''}));if(!d.wh)d.wh=wh('Finished Goods')||'';return 1}
 if(v==='prods'&&k==='item'){const it=get('items',d.item);d.bom=list('boms').find(b=>b.item===d.item&&b.active!==false)?.code||'';d.routing=list('routings').find(b=>b.item===d.item&&b.active!==false)?.code||'';
  if(it?.defWh)d.fgWh=it.defWh;if(!d.rmWh)d.rmWh=wh('Raw Material')||'';if(!d.fgWh)d.fgWh=wh('Finished Goods')||'';return 1}
 if(v==='prods'&&['bom','routing','qty','rmWh','date'].includes(k))return 1;
 if(v==='sinv'&&k==='dn'){const dn=get('dispatches',d.dn),c=get('customers',dn?.customer);d.customer=dn?.customer||'';d.gstin=c?.gstin||'';d.pos=c?.state||'';d.due=c?.payDays?addDays(d.date||today(),n(c.payDays)):'';
  d.lines=(dn?.lines||[]).filter(l=>n(l.qty)>0).map(l=>{const it=get('items',l.item)||{};return {item:l.item,hsn:it.hsn||'',qty:l.qty,rate:l.rate,gst:it.gst??''}});return 1}
 if(v==='pinv'&&k==='grn'){const g=get('grns',d.grn),s=get('suppliers',g?.supplier);d.supplier=g?.supplier||'';d.supInv=d.supInv||g?.invNo||'';d.supInvDate=d.supInvDate||g?.invDate||'';d.pos=s?.state||g?.pos||'';d.due=s?.payDays?addDays(d.date||today(),n(s.payDays)):'';
  d.lines=(g?.lines||[]).filter(l=>n(l.accepted)>0).map(l=>{const it=get('items',l.item)||{};return {item:l.item,hsn:l.hsn||it.hsn||'',qty:l.accepted,rate:l.rate,gst:l.gst!==''&&l.gst!=null?l.gst:(it.gst??'')}});return 1}
 if(['sinv','pinv'].includes(v)&&k==='pos')return 1;
 return 0}
function onLine(v,k,l){if(v==='routings'&&k==='process'){const w=wcsFor(l.process);if(w.length===1)l.wc=w[0].code;else if(l.wc&&w.length&&!w.some(x=>x.code===l.wc))l.wc='';return}
 if(v==='routings'&&k==='wc'&&!l.process){const p=get('workcenters',l.wc)?.processes||[];if(p.length===1)l.process=p[0];return}
 if(k==='item'&&v==='boes'&&st.draft){const d=st.draft;l.hsn=l.hsn||get('items',l.item)?.hsn||'';for(const [f] of BOE_DUTY)if(l[f]===''||l[f]==null)l[f]=d[f+'D']??'';const g=get('items',l.item)?.gst;if(g!==''&&g!=null)l.igst=g}   // IGST % = item’s GST rate
 if(k==='item'){const it=get('items',l.item);if(v==='grns'){l.hsn=it?.hsn||'';l.gst=it?.gst??'';if(!st.draft?.boe)l.rate=it?.stdCost??''}if(['prs','pos','journals'].includes(v))l.rate=it?.stdCost??'';if(v==='sos')l.rate=it?.salePrice??'';
 if(v==='gatepasses'&&it){l.desc=it.name;l.uom=it.uom}}}


/* ---------- store documents: printable note for each transaction (GRN, transfer, issue, return, journal, QC, request, dispatch, RGP return) ---------- */
const TXPRINT={pos:'PURCHASE ORDER',prs:'PURCHASE REQUISITION',grns:'GOODS RECEIPT NOTE (GRN)',mtns:'MATERIAL TRANSFER NOTE',mins:'MATERIAL ISSUE NOTE',mrets:'MATERIAL RETURN NOTE',mrs:'MATERIAL REQUEST NOTE',journals:'STOCK JOURNAL VOUCHER',qcs:'QC INSPECTION REPORT',dispatches:'DISPATCH NOTE',rgprets:'RGP RETURN NOTE'};
const TX_SKIP=['no','status','log','lines','appr','createdBy','approvedBy','approvedName','postDate','ts'];
function txRefName(f,v){const r=f.r&&get(f.r,v);return r?(r.name||''):''}
function txVal(f,v){if(v===''||v==null)return '';if(f.t==='bool')return v?'Yes':'No';if(f.t==='date')return fmtD(v);if(f.t==='num')return q3(v);const nm=txRefName(f,v);if(f.r==='suppliers')return esc(nm||v);return esc(v)+(nm?` <span class="muted">${esc(nm)}</span>`:'')}
function txPrint(v,d){
 const co=company,E=ENT[v]||{},title=(TXPRINT[v]||E.one||'Document').toUpperCase();
 const logo=co.logo?`<img src="${esc(co.logo)}" alt="" class="logo">`:'';
 const contact=[co.gstin&&`GSTIN: ${esc(co.gstin)}`,co.pan&&`PAN: ${esc(co.pan)}`,co.phone&&`Ph: ${esc(co.phone)}`,co.email&&`Email: ${esc(co.email)}`].filter(Boolean).join(' &nbsp;|&nbsp; ');
 const partyF=(E.fields||[]).find(f=>f.t==='ref'&&['suppliers','customers'].includes(f.r)&&d[f.k]);
 const party=partyF?get(partyF.r,d[partyF.k]):null;
 const partyBox=party?`<div class="box"><div class="lbl">${partyF.r==='customers'?'Customer':'Supplier'}</div><div class="pn">${esc(party.name||party.code)}</div><div>${nl(party.address||'')}</div>${party.gstin?`<div>GSTIN: ${esc(party.gstin)}</div>`:''}${party.state?`<div>State: ${esc(party.state)}</div>`:''}</div>`:'';
 // details: number, date, status and every other filled header field
 const hf=(E.fields||[]).filter(f=>!TX_SKIP.includes(f.k)&&!['date','status','postDate','remarks','purpose'].includes(f.k)&&!f.calc&&f.t!=='lines'&&f.k!==partyF?.k&&String(d[f.k]??'')!=='');
 const det=[['Document No.',esc(d.no||'')],['Date',esc(fmtD(d.date))],['Status',esc(d.status||'')],...hf.map(f=>[esc(f.l),txVal(f,d[f.k])])];
 const detRows=[];for(let i=0;i<det.length;i+=2)detRows.push(`<tr><th>${det[i][0]}</th><td>${det[i][1]}</td>${det[i+1]?`<th>${det[i+1][0]}</th><td>${det[i+1][1]}</td>`:'<th></th><td></td>'}</tr>`);
 // items
 const cols=(E.lines||[]).filter(f=>!['scode','avail'].includes(f.k));
 const numK=f=>f.t==='num'||['qty','accepted','rejected','rate','recv','ordered'].includes(f.k);
 const hasAmt=cols.some(f=>f.k==='rate')&&cols.some(f=>f.k==='qty');
 const val=(f,l)=>{const x=f.calc?(()=>{try{return f.calc(d,l)}catch(e){return ''}})():l[f.k];return x};
 const itemCell=l=>{const it=get('items',l.item)||{};return `<b>${esc(l.item||'')}</b>${it.name||l.desc?`<div class="sm">${esc(it.name||l.desc||'')}</div>`:''}`};
 const sums={};let amtTotal=0;
 const body=(d.lines||[]).filter(l=>l.item||l.desc||n(l.qty)).map((l,i)=>{
  const amt=hasAmt?n(l.qty)*n(l.rate):null;if(amt!=null)amtTotal+=amt;
  const tds=cols.map(f=>{const x=val(f,l);if(f.k==='item')return `<td>${itemCell(l)}</td>`;if(numK(f)){if(['qty','accepted','rejected'].includes(f.k))sums[f.k]=(sums[f.k]||0)+n(x);return `<td class="r">${x===''||x==null?'':(f.k==='rate'?fmt(x,2):q3(x))}</td>`}
   if(f.t==='ref')return `<td>${esc(txRefName(f,x)||x||'')}</td>`;if(f.t==='date')return `<td>${esc(fmtD(x))}</td>`;return `<td>${esc(x??'')}</td>`}).join('');
  return `<tr><td class="r">${i+1}</td>${tds}${hasAmt?`<td class="r">${fmt(amt,2)}</td>`:''}</tr>`}).join('');
 const headCols=cols.map(f=>`<th class="${numK(f)?'r':''}">${esc(f.k==='item'?'Item':f.l)}</th>`).join('');
 const foot=(d.lines||[]).length?`<tfoot><tr><td></td>${cols.map((f,i)=>`<td class="${numK(f)?'r':''}"><b>${i===0?'Total':(['qty','accepted','rejected'].includes(f.k)?q3(sums[f.k]||0):'')}</b></td>`).join('')}${hasAmt?`<td class="r"><b>${fmt(amtTotal,2)}</b></td>`:''}</tr></tfoot>`:'';
 const amtWords=hasAmt&&amtTotal>0?`<div class="words"><b>Amount in words:</b> ${esc(words(amtTotal))}</div>`:'';
 const remarks=(d.remarks||d.purpose)?`<div class="box" style="border-top:0"><b>Remarks:</b> ${nl(d.remarks||d.purpose)}</div>`:'';
 const html=`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)} ${esc(d.no||'')}</title><style>
 body{font:12px/1.45 'Segoe UI',Arial,sans-serif;color:#111;margin:18px}
 .lh{display:grid;grid-template-columns:150px 1fr 150px;align-items:center;gap:10px;padding-bottom:8px;border-bottom:2px solid #222}
 .lh .logo{max-height:64px;max-width:150px}.lh .cc{text-align:center}.lh h1{font-size:19px;margin:0 0 3px;letter-spacing:.02em}.lh .cc div{font-size:11.5px}
 .ttl{text-align:center;font-weight:bold;font-size:14px;letter-spacing:.12em;border:1px solid #222;border-top:0;padding:5px}
 table{width:100%;border-collapse:collapse}th,td{border:1px solid #444;padding:5px 6px;vertical-align:top}th{background:#f0f0f0;font-size:11px;text-align:left}
 .det th{width:17%}.det td{width:33%}.r{text-align:right}.sm{font-size:11px;color:#444}.items th{text-transform:uppercase;font-size:10.5px}
 .grid{display:grid;grid-template-columns:1fr 1fr;gap:0}.box{border:1px solid #444;padding:7px 8px;margin-top:-1px}.lbl{font-size:10.5px;text-transform:uppercase;color:#555}.pn{font-weight:bold;font-size:13px}
 .words{border:1px solid #444;border-top:0;padding:6px 8px}
 .sig{display:grid;grid-template-columns:repeat(4,1fr);margin-top:0;border:1px solid #444;border-top:0}.sig div{height:70px;padding:6px;font-size:11px;border-left:1px solid #444;display:flex;flex-direction:column;justify-content:flex-end}.sig div:first-child{border-left:0}
 .fine{font-size:10px;color:#555;text-align:center;margin-top:8px}@media print{body{margin:0}}</style></head><body>
 <div class="lh">${logo||'<div></div>'}<div class="cc"><h1>${esc(co.legal||co.name||'')}</h1>${co.address?`<div>${nl(co.address)}</div>`:''}${contact?`<div>${contact}</div>`:''}</div><div></div></div>
 <div class="ttl">${esc(title)}</div>
 <div class="grid" style="margin-top:0">${partyBox||'<div></div>'}<div><table class="det">${detRows.join('')}</table></div></div>
 <table class="items" style="margin-top:0"><thead><tr><th class="r" style="width:34px">#</th>${headCols}${hasAmt?'<th class="r">Amount ₹</th>':''}</tr></thead><tbody>${body||`<tr><td colspan="${cols.length+2}">No lines</td></tr>`}</tbody>${foot}</table>
 ${amtWords}${remarks}
 <div class="sig"><div>Prepared by<br><b>${esc(d.createdBy?nameOf(d.createdBy):'')}</b></div><div>Checked by</div><div>Approved by<br><b>${esc(d.approvedName||(d.approvedBy?nameOf(d.approvedBy):''))}</b></div><div>For ${esc(co.legal||co.name||'')}<br>Authorised signatory</div></div>
 <div class="fine">This is a computer generated ${esc(title.toLowerCase())}.</div></body></html>`;
 {const tpl=PRINT.templates?.[v]||TX_DEFAULT_TPL[v];printDoc(tpl&&TX_KIND_SET.has(v)?txTemplate(tpl,v,d):html,sid(d.no||v)+'.html',v)}
}
// Print action on every store document
FLOWACT.txprint=(d,v)=>{txPrint(v,d);return 'stay'};
const _wfFor0=wfFor;
wfFor=function(v,d){const l=_wfFor0(v,d);return TXPRINT[v]&&d.no?[...l,['txprint','Print '+(TXPRINT[v].split(' (')[0].toLowerCase()),'v']]:l};

/* ---------- ex-bond clearance: duty paid on bonded stock → stock leaves the bond, duty is recorded against the original BOE ---------- */
// Duty per unit that the BOE charges for an item (customs, plus IGST and cess when they are not claimed as credit)
function boeDutyPerUnit(b,item){const c=boeCalc(b),R=c.rows.filter(r=>r.item===item);const q=R.reduce((t,r)=>t+r.qty,0);const duty=R.reduce((t,r)=>t+r.customs+(c.itc?0:r.igst+r.cess),0);return q?duty/q:0}
ACT.punchreqs={approve:async d=>{if(!d.inTime&&!d.outTime)fail('No In or Out time to apply.');const id=`PRA-${d.no}`;
 await put('punches',sid(id),{id,emp:d.emp,date:d.date,inTime:d.inTime||'',outTime:d.outTime||'',source:'Regularised',remarks:'Approved miss punch '+d.no+(d.reason?' — '+d.reason:'')},1);d.status='Approved';d.approvedBy=me.id}};
ACT.exbonds={post:async d=>{
 const b=get('boes',d.boe);if(!b)fail('Select the original Bill of Entry.');if(b.status!=='Final')fail(`${b.boeNo} is not final yet.`);
 if(b.boeType!=='Into Bond (Warehousing)')fail(`${b.boeNo} is not an Into Bond BOE, so there is no ex-bond clearance for it.`);
 if(!d.wh)fail('Select the bonded warehouse.');
 const lines=(d.lines||[]).filter(l=>l.item);if(!lines.length)fail('Add at least one item.');
 const need={};
 for(const l of lines){const q=n(l.qty),bt=String(l.batch||'').trim();if(q<=0)fail(`${l.item}: qty cleared must be more than 0.`);if(!bt)fail(`${l.item}: enter the batch.`);if(!isTracked(l.item))fail(`${l.item}: duty can be added to cost only for batch-tracked items.`);if(n(l.duty)<0)fail(`${l.item}: duty paid cannot be negative.`);
  if(!(b.lines||[]).some(x=>x.item===l.item))fail(`${l.item} is not an item of ${b.boeNo}.`);
  const k=l.item+'|'+bt;need[k]=(need[k]||0)+q}
 for(const [k,q] of Object.entries(need)){const [it,bt]=k.split('|');if(!isStocked(it))continue;const have=batchQty(it,d.wh,bt,'');if(have<q-1e-6)fail(`${it} batch ${bt}: only ${q3(have)} in ${d.wh}, cannot clear ${q3(q)}.`)}
 let k=0;for(const l of lines){const q=n(l.qty),bt=String(l.batch||'').trim(),al=alloc(l.item,d.wh,q,bt,'');
  // Ind AS 2: the duty paid on the cleared qty is added to the cost of that qty before it leaves the bond. The batch's own average is unchanged.
  const dutyAll=n(l.duty)>0?n(l.duty):boeDutyPerUnit(b,l.item)*q;
  for(const a of al){const r=batchRate(l.item,a.batch),dAmt=+(dutyAll*a.qty/q).toFixed(2),dPU=a.qty?dAmt/a.qty:0;
   await put('ledger',sid('EXBD-'+d.no+'-'+k),{item:l.item,wh:d.wh,date:d.dutyDate||d.date,type:'Ex-Bond Duty',ref:d.no,party:a.sup||'',sup:a.sup||'',batch:a.batch||'',exp:a.exp||'',qty:0,rate:0,value:dAmt,ts:Date.now(),by:me.id||''});
   await addLedger([{id:'EXB-'+d.no+'-'+(k++),date:d.dutyDate||d.date,type:'Ex-Bond Clearance',ref:d.no,item:l.item,wh:d.wh,qty:-a.qty,rate:+(r+dPU).toFixed(4),party:a.sup||'',batch:a.batch,sup:a.sup,exp:a.exp}])}}
 d.status='Posted';d.approvedBy=me.id}};

/* ---------- Ex-Bond Register: batch-wise tracking of every BOE (into bond) ---------- */
function exbondRows(){
 const rows=new Map();
 for(const b of list('boes').filter(b=>b.status==='Final')){
  const its=boeItems(b),dutyPer={};
  for(const it of Object.values(its))dutyPer[it.item]=it.qty?(b.lines||[]).filter(l=>l.item===it.item).reduce((t,l)=>t+n(l.duty)+n(l.igstAmt)+n(l.cessAmt),0)/it.qty:0;
  for(const g of list('grns').filter(g=>g.status==='Posted'&&g.boe===b.no))for(const l of g.lines||[]){
   if(!l.item||n(l.qty)<=0)continue;const bt=String(l.batch||'').trim(),key=[b.no,l.item,bt,g.wh].join('|');
   if(!rows.has(key)){const it=get('items',l.item)||{};rows.set(key,{boe:b.no,boeNo:b.boeNo,boeDate:b.boeDate,boeType:b.boeType||'',supplier:b.supplier,supName:get('suppliers',b.supplier)?.name||'',item:l.item,name:it.name||'',uom:it.uom||'',batch:bt,wh:g.wh||'',grns:new Set(),rec:0,dutyPer:dutyPer[l.item]||0})}
   const r=rows.get(key);r.rec+=n(l.qty);r.grns.add(g.no)}}
 const ledg=list('ledger'),exb=list('exbonds').filter(x=>x.status==='Posted');
 for(const r of rows.values()){
  const mv=ledg.filter(e=>e.item===r.item&&String(e.batch||'').trim()===r.batch&&e.wh===r.wh);
  r.dutyQty=-mv.filter(e=>e.type==='Ex-Bond Clearance').reduce((t,e)=>t+n(e.qty),0);
  r.cons=-mv.filter(e=>e.type!=='Ex-Bond Clearance'&&n(e.qty)<0).reduce((t,e)=>t+n(e.qty),0);
  r.bal=batchQty(r.item,r.wh,r.batch,'');
  r.inBond=r.boeType!=='Home Consumption'&&r.boeType!=='Ex-Bond';
  r.pendQty=r.inBond?Math.max(0,r.bal):0;
  r.pendAmt=r.pendQty*r.dutyPer;
  r.dutyAmt=0;r.exbs=[];
  for(const x of exb)for(const l of x.lines||[])if(l.item===r.item&&String(l.batch||'').trim()===r.batch&&x.wh===r.wh){r.dutyAmt+=n(l.duty);if(!r.exbs.includes(x.no))r.exbs.push(x.no)}
  r.grns=[...r.grns];}
 return [...rows.values()].sort((a,b)=>a.item.localeCompare(b.item,undefined,{numeric:true})||a.batch.localeCompare(b.batch)||String(a.boeDate).localeCompare(String(b.boeDate))||String(a.boeNo).localeCompare(String(b.boeNo))||a.wh.localeCompare(b.wh))}
function exbondFiltered(){const f=st.boef||{},q=(st.q||'').toLowerCase().trim();return exbondRows().filter(r=>(!f.from||r.boeDate>=f.from)&&(!f.to||r.boeDate<=f.to)&&(!f.sup||r.supplier===f.sup)&&(!f.bal||r.bal>1e-9||r.pendQty>1e-9)&&(!q||[r.boeNo,r.boe,r.item,r.name,r.batch,r.supplier,r.supName,r.wh,...r.grns,...r.exbs].join(' ').toLowerCase().includes(q)))}
function exbondRegHTML(){const f=st.boef||{},r=exbondFiltered(),T=k=>r.reduce((t,x)=>t+n(x[k]),0),nb=new Set(r.map(x=>x.boe)).size;
 const sups=[...new Set(list('boes').map(b=>b.supplier))].filter(Boolean),k=(l,v,h,c='')=>`<div class="tile ${c}"><div class="k">${l}</div><div class="v">${v}</div>${h?`<div class="s">${h}</div>`:''}</div>`;
 return `<div class="head"><div><div class="crumb">EXIM</div><h1>Ex-Bond Register (BOE tracking)</h1></div></div>
 <div class="tiles">${k('Bills of Entry',nb,`${r.length} batch line${r.length===1?'':'s'}`)}${k('Received (GRN)',q3(T('rec')),'against BOE')}${k('Consumed from bond',q3(T('cons')),'issued / transferred out')}${k('Duty paid (ex-bond)',q3(T('dutyQty')),inr(T('dutyAmt'))+' duty')}${k('Duty pending',q3(T('pendQty')),inr(T('pendAmt'))+' est. duty',T('pendQty')>0?'alert':'')}${k('Balance stock',q3(T('bal')),'in warehouses')}</div>
 <div class="pane boef">
  <span class="bfp"><label class="muted" for="bf1">BOE from</label><input type="date" id="bf1" class="search" data-boef="from" value="${esc(f.from||'')}"></span><span class="bfp"><label class="muted" for="bf2">BOE to</label><input type="date" id="bf2" class="search" data-boef="to" value="${esc(f.to||'')}"></span>
  <select class="search" data-boef="sup" aria-label="Supplier"><option value="">All import suppliers</option>${sups.map(c=>`<option value="${esc(c)}" ${f.sup===c?'selected':''}>${esc(c)} · ${esc(get('suppliers',c)?.name||'')}</option>`).join('')}</select>
  <label class="muted chk"><input type="checkbox" data-boef="bal" ${f.bal?'checked':''}> Only with balance / duty pending</label>
  <input class="search" id="rq2" placeholder="Search BOE no., item, batch, GRN, ex-bond no…" value="${esc(st.q||'')}"></div>
 <div class="tablewrap"><table><thead><tr><th>BOE No.</th><th>BOE Date</th><th>BOE Type</th><th>Supplier</th><th>Item</th><th>Batch</th><th>Warehouse</th><th>GRN No.</th><th class="num">Received qty</th><th class="num">Consumed qty</th><th class="num">Duty paid qty</th><th class="num">Duty pending qty</th><th class="num">Balance stock</th><th class="num">Pending duty ₹ (est.)</th><th class="num">Duty paid ₹</th><th>Ex-Bond No.</th></tr></thead>
 <tbody>${r.length?r.map(x=>`<tr><td><a href="#" data-goto="boes" data-id="${esc(sid(x.boe))}" class="code">${esc(x.boeNo)}</a></td><td>${esc(fmtD(x.boeDate))}</td><td>${esc(x.boeType)}</td><td>${esc(x.supName||x.supplier)}</td><td>${esc(x.name||x.item)}</td><td class="code">${esc(x.batch||'—')}</td><td>${whLbl(x.wh)}</td>
  <td>${x.grns.map(g=>`<a href="#" data-goto="grns" data-id="${esc(sid(g))}" class="code">${esc(g)}</a>`).join(', ')}</td>
  <td class="num">${q3(x.rec)}</td><td class="num">${q3(x.cons)}</td><td class="num">${q3(x.dutyQty)}</td><td class="num ${x.pendQty>1e-9?'warnc':''}">${q3(x.pendQty)}</td><td class="num"><b>${q3(x.bal)}</b></td><td class="num">${fmt(x.pendAmt)}</td><td class="num">${fmt(x.dutyAmt)}</td>
  <td>${x.exbs.map(g=>`<a href="#" data-goto="exbonds" data-id="${esc(sid(g))}" class="code">${esc(g)}</a>`).join(', ')||'<span class="muted">—</span>'}</td></tr>`).join(''):`<tr><td colspan="16" class="muted">No Bill of Entry stock${list('boes').length?' matches the filter':' yet — add one in EXIM → Bill of Entry, then receive it on a GRN'}.</td></tr>`}</tbody></table></div>
 <p class="hint">Received = GRN qty against the BOE batch. Consumed = issued / transferred out of the bonded warehouse. Duty paid = qty cleared through an Ex-Bond Clearance. Pending duty qty = balance still in bond for an “Into Bond” BOE (duty not yet paid); pending duty ₹ is an estimate at the BOE’s duty per unit.</p></div>`}

/* ---------- MTN save-time stock check: list every short item/batch at once ---------- */
function mtnShortages(d){
  const need={},rows=[];
  // older drafts kept one header store (fromWh) and left the line store blank: take it onto the line so the check sees it
  for(const l of d.lines||[])if(!l.wh&&d.fromWh&&n(l.qty)>0)l.wh=d.fromWh;
  for(const [i,l] of (d.lines||[]).entries())if(n(l.qty)>0&&!l.wh)throw new Error(`Line ${i+1} (${itemNm(l.item)||l.item||'no item'}): select the From (Store).`);
  for(const l of d.lines||[]){
    if(!(n(l.qty)>0)||!isStocked(l.item))continue;
    const k=[l.wh||'',l.item,cleanBatch(l.batch)||'',l.sup||''].join('|');
    const g=need[k]??={item:l.item,wh:l.wh||'',batch:cleanBatch(l.batch)||'',sup:l.sup||'',qty:0};
    g.qty+=n(l.qty);
  }
  for(const g of Object.values(need)){
    if(!g.wh)continue;
    const have=batchBal(g.item,g.wh).filter(x=>(!g.batch||x.batch===g.batch)&&(!g.sup||x.sup===g.sup)).reduce((t,x)=>t+x.qty,0);
    if(have<g.qty-1e-6)rows.push({...g,have,short:g.qty-have});
  }
  return rows;
}
function mtnShortHTML(rows){
  const tr=rows.map(r=>`<tr><td>${esc(itemNm(r.item)||r.item)}</td><td>${r.batch?esc(r.batch):'<i>FIFO</i>'}</td><td>${whLbl(r.wh)}</td><td>${r.sup?esc(supName(r.sup)||r.sup):'—'}</td><td class="num">${q3(Math.max(0,r.have))}</td><td class="num">${q3(r.qty)}</td><td class="num"><b>${q3(r.short)}</b></td></tr>`).join('');
  return `<h3>Stock short for ${rows.length} item${rows.length>1?'s':''}</h3><p>The batch(es) below do not have enough stock for the transfer quantity. Reduce the transfer qty, pick another batch or store, then save again.</p><div class="tablewrap"><table class="grid"><thead><tr><th>Item</th><th>Batch</th><th>From store</th><th>Supplier</th><th class="num">Available</th><th class="num">Transfer qty</th><th class="num">Short by</th></tr></thead><tbody>${tr}</tbody></table></div><div class="acts"><button class="btn" data-act="mclose">OK</button></div>`;
}
