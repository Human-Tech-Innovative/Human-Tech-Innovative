let COLW={};
/* ---- form ---- */
const stageOk=(f,d)=>[].concat(f.stage).includes(d.status);
function editable(c,v,d){if(st.mEdit&&!st.isNew&&mEditOn(v,d))return true;return (st.isNew?can(v,'c'):can(v,'e'))&&(!c.txn||st.isNew||(c.edit||[]).includes(d.status))}
const canEA=(v,f,d)=>(!!f.editAfter?.(d)&&can(v,'p'))||(!!f.apprEdit&&d?.status==='Pending Approval'&&(d.appr?canApproveNow(v,d):can(v,'a'))),shown=(f,d)=>!f.when||f.when(d),noAddL=(c,d)=>typeof c.noAdd==='function'?c.noAdd(d):!!c.noAdd;
function fieldRO(c,v,f,d){if(canEA(v,f,d))return false;if(f.stage)return !(stageOk(f,d)&&can(v,'p'));if(!(st.isNew?can(v,'c'):can(v,'e')))return true;if(f.t==='ro'||f.ro||(!mRelax(v,f)&&f.roIf?.(d)))return true;if(f.k===c.key&&!st.isNew)return true;if(st.mEdit&&!st.isNew&&!mEditField(v,f))return true;return !editable(c,v,d)}
function refOpts(f,cur,d){const rc=ENT[f.r];let rs=list(f.r);if(f.flt)rs=rs.filter(x=>f.flt(x,d,LINE_CTX)||x[rc.key]===cur);
 rs.sort((a,b)=>String(a[rc.key]).localeCompare(String(b[rc.key]),undefined,{numeric:true}));
 const kw=f.r==='items'?x=>{const c=scodeMaps(x.code).map(m=>m.scode).join(' ');return c?` data-kw="${esc(c)}"`:''}:()=>'';
 return `<option value="">— Select —</option>`+rs.map(x=>`<option value="${esc(x[rc.key])}" ${x[rc.key]===cur?'selected':''}${kw(x)}>${esc(refText(f.r,x))}</option>`).join('')}
// supplier shown by name; the code is added only when two suppliers have the same name, so they can still be told apart
function supLabel(x){const dup=list('suppliers').filter(s=>s.name===x.name).length>1;return (x.name||x.code)+(dup?' ('+x.code+')':'')}
// items are shown by name only; the code is added only when two items have the same name
function itemLabel(x){const dup=list('items').filter(i=>i.name===x.name).length>1;return (x.name||x.code)+(dup?' ('+x.code+')':'')}
function refText(r,x){if(!x)return'';if(r==='pallets')return `${x.lpn} · ${itemNm(x.item)||x.item} · ${q3(x.qty)}`;if(r==='suppliers')return supLabel(x);if(r==='items')return itemLabel(x);if(r==='boes')return `${x.boeNo||x.no} · ${fmtD(x.boeDate)} · ${get('suppliers',x.supplier)?.name||x.supplier||''}`;const k=ENT[r].key;const nm=(r==='employees'?empFull(x):'')||x.name||(x.supplier?get('suppliers',x.supplier)?.name:x.customer?get('customers',x.customer)?.name:x.item?get('items',x.item)?.name:'');return x[k]+(nm?' · '+nm:'')}
function inputHTML(f,v,ro,attr){
 if(f.t==='dyn'){const d=st.draft||{},o=[...f.opts(d)],pl=f.needs&&(ENT[st.view]?.fields.find(x=>x.k===f.needs)?.l||f.needs);
  if(f.needs&&!d[f.needs])return `<select ${attr} disabled><option value="">— Select ${esc(pl)} first —</option></select>`;
  // a saved value that no longer belongs to its parent is shown, but can't be picked again
  const bad=v&&!o.includes(v)?`<option value="${esc(v)}" selected disabled>${esc(v)} (not under this ${esc(pl||'')})</option>`:'';
  if(!o.length&&!bad)return `<select ${attr} disabled><option value="">— None set up for this ${esc(pl||'')} —</option></select>`;
  return `<select ${attr} ${ro?'disabled':''}><option value="" ${bad?'':(v?'':'selected')}>— Select —</option>${bad}${o.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select>`}
 if(f.t==='sel')return `<select ${attr} ${ro?'disabled':''}><option value="">— Select —</option>${f.o.map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
 if(f.t==='ref')return ro?`<input ${attr} readonly value="${esc(v?(f.r==='suppliers'?(get('suppliers',v)?.name||snapOf(st.draft,f.k)||v):ENT[st.view]?.txn&&snapOf(st.draft,f.k)?snapOf(st.draft,f.k):refText(f.r,get(f.r,v))||v):'')}">`:`<select ${attr}>${refOpts(f,v,st.draft||{})}</select>`;
 if(f.t==='area')return `<textarea ${attr} ${ro?'readonly':''}>${esc(v)}</textarea>`;
 if(f.t==='num')return `<input ${attr} type="number" step="any" inputmode="decimal" ${ro?'readonly':''} value="${esc(v)}">`;
 if(f.t==='date'||f.t==='time')return `<input ${attr} type="${f.t}" ${ro?'readonly':''} value="${esc(v)}">`;
 return `<input ${attr} ${ro?'readonly':''} value="${esc(v)}">`}
function fieldHTML(c,v,f,d){if(!shown(f,d))return '';if(f.t==='h')return `<div class="fsec">${esc(f.l)}</div>`;
 if(f.t==='photo'){const ro=fieldRO(c,v,f,d),u=d[f.k]||'';return `<div class="fld photo"><span class="flab">${esc(f.l)}</span><div class="phw"><span class="phav">${u?`<img src="${esc(u)}" alt="Photo of ${esc(d.name||'employee')}">`:esc(initials(d.name||'?'))}</span>
  ${ro?'':`<div class="phb"><label class="btn">${u?'Change photo':'Upload photo'}<input type="file" accept="image/png,image/jpeg,image/webp" data-photo="${f.k}" hidden></label>${u?`<button type="button" class="btn" data-act="phdel" data-k="${f.k}">Remove</button>`:''}<span class="hint">JPG or PNG. Cropped to a square and saved small.</span></div>`}</div></div>`}
 if(f.t==='multi'){const ro=fieldRO(c,v,f,d),cur=Array.isArray(d[f.k])?d[f.k]:[];return `<div class="fld multi" role="group" aria-label="${esc(f.l)}"><div class="chips">${f.o.map(o=>`<label class="chip${cur.includes(o)?' on':''}"><input type="checkbox" data-mk="${f.k}" value="${esc(o)}" ${cur.includes(o)?'checked':''} ${ro?'disabled':''}>${esc(o)}</label>`).join('')}</div></div>`}const ro=fieldRO(c,v,f,d),id='f_'+f.k;
 if(f.t==='bool')return `<div class="fld chk"><input type="checkbox" id="${id}" data-k="${f.k}" ${d[f.k]===true||(d[f.k]==null&&f.def!==false)?'checked':''} ${ro?'disabled':''}><label for="${id}">${esc(f.l)}</label></div>`;
 return `<div class="fld ${f.w?'w2':''}"><label for="${id}">${esc(f.l)}${f.req&&!ro?' <i>*</i>':''}</label>${inputHTML(f,f.val?f.val(d):d[f.k]??'',ro,`id="${id}" data-k="${f.k}"`)}</div>`}
function wfList(v,d){return [...wfListBase(v,d),...(R.canDelete(me.roles)&&!st.isNew&&ENT[v]?.txn&&ENT[v].fields.some(f=>f.k==='date')&&!(ENT[v].edit||[]).includes(d.status)?[['chdate','Change dates','M']]:[]),...(R.canDelete(me.roles)&&!st.isNew&&v==='journals'&&d.status==='Posted'?[['chrate','Change rates','M']]:[]),...(R.canDelete(me.roles)&&!st.isNew&&v==='mtns'&&d.status==='Posted'?[['chbatch','Change batch','M']]:[])]}
function wfListBase(v,d){return wfFor(v,d).filter(([,,p])=>p==='f'?canApproveNow(v,d):p==='a'?can(v,'a'):p==='c'?can(v,'c'):p==='v'?can(v,'v'):p&&p.startsWith('x:')?can(p.slice(2),'c'):can(v,'p'))}
function formHTML(v){const c=ENT[v],d=st.draft,ed=editable(c,v,d),title=st.isNew?'New '+c.one:(d[c.key]||c.one);
 const wfs=wfList(v,d);
 const stageEd=!st.isNew&&([...c.fields,...(c.lines||[])].some(f=>canEA(v,f,d))||can(v,'p')&&(c.fields.some(f=>f.stage&&stageOk(f,d))||(c.lines||[]).some(f=>f.stage&&stageOk(f,d))));
 let h=`<div class="head"><div><div class="crumb">${esc(c.title)}</div><h1>${esc(title)} ${c.txn&&!st.isNew?pill(d.status):''}</h1></div></div>
 <div class="pane">
  ${ed||stageEd?'<button class="btn pri" data-act="save">Save</button>':''}
  ${wfs.map(([a,l])=>`<button class="btn wf" data-act="wf" data-wf="${a}">${esc(l)}</button>`).join('')}
  ${!st.isNew&&c.txn&&mEditOn(v,d)&&!st.mEdit?'<button class="btn" data-act="medit">Edit posted entry (Master)</button>':''}${st.mEdit?'<button class="btn" data-act="mcancel">Cancel edit</button>':''}
  ${!st.isNew&&can(v,'d')&&(!c.txn||(c.edit||[]).includes(d.status)||R.canDelete(me.roles))?'<button class="btn danger" data-act="delete">Delete</button>':''}
  <span class="sep"></span><button class="btn" data-act="close">← Back to list</button>
 </div>
 ${c.txn&&!st.isNew?apprBanner(v,d):''}
 <section class="tab"><h2>General</h2><div class="body"><div class="fgrid">${c.fields.map(f=>fieldHTML(c,v,f,d)).join('')}</div></div></section>`;
 if(c.lines){const lro=!ed||(st.mEdit&&!st.isNew&&!MEDIT_STOCK.includes(v));
  h+=`<section class="tab"><h2>${esc(c.linesTitle||'Lines')}<span class="sp"></span>${c.linesBtns?c.linesBtns(d,lro):''}${!lro&&!noAddL(c,d)?'<button class="btn" data-act="addline">+ Add line</button>':''}</h2>
  <div class="tablewrap"><table class="lines">${colgroupFor(v,c)}<thead><tr><th>#</th>${c.lines.map(f=>`<th class="${f.t==='num'||f.t==='ro'?'num':''}">${esc(f.l)}</th>`+(uomCol(c)&&f.k==='item'?'<th>Unit</th>':'')).join('')}${showAmt(c)?`<th class="num">${c.gst?'Taxable (₹)':'Amount (₹)'}</th>`:''}<th></th></tr></thead><tbody>
  ${(d.lines||[]).map((l,i)=>`<tr><td class="muted">${i+1}</td>${(LINE_CTX=l,'')}${c.lines.map(f=>{const uom=uomCol(c)&&f.k==='item'?`<td>${esc(get('items',l.item)?.uom||l.uom||'')}</td>`:'';const fro=canEA(v,f,d)?false:f.stage?!(can(v,'p')&&stageOk(f,d)):(lro||f.ro||(!mRelax(v,f)&&!!f.roIf?.(d,l)));return (f.calc?`<td class="scode" data-calc="${f.k}">${esc(f.calc(d,l)||'—').split('; ').join('<br>')}</td>`:`<td class="${f.t==='num'?'n':''}">${f.t==='ro'?`<span class="num" style="display:block">${q3(l[f.k]||0)}</span>`:(f.k==='batch'&&!(st.mEdit&&!st.isNew&&MEDIT_STOCK.includes(v))&&(lro||d.status==='Posted')?lineBatchText(d,l,v):f.k==='batch'&&v==='mtns'?batchSel(d,l,i,fro):inputHTML(f,l[f.k]??'',fro,`data-li="${i}" data-lk="${f.k}" aria-label="${esc(f.l)} line ${i+1}"`))}${f.k==='item'&&l.item?`<div class="wrapnote">${esc(refText('items',get('items',l.item))||'')}</div>`:''}</td>`)+uom}).join('')}
   ${showAmt(c)?`<td class="num" data-amt="${i}">${fmt(n(l.qty)*n(l.rate))}</td>`:''}<td class="x">${!lro&&c.splitLines&&l.item?`<button class="btn" data-act="splitline" data-i="${i}" title="Split this item across another store, supplier or batch">Split</button>`:''}${!lro&&(!noAddL(c,d)||c.delLine)?`<button class="xbtn" data-act="delline" data-i="${i}" aria-label="Remove line">✕</button>`:''}</td></tr>`).join('')||`<tr><td colspan="${c.lines.length+3}" class="empty">${{grns:d.against==='Direct'?'Click “+ Add line” to add the items received.':'Select a purchase order to load its pending lines.',dispatches:'Select a sales order to load its pending lines.',sinv:'Select a posted dispatch note to load its lines.',pinv:'Select a posted GRN to load its accepted lines.'}[v]||'No lines yet.'}</td></tr>`}${(LINE_CTX=null,'')}
  </tbody>${showAmt(c)&&!(c.total||c.gst)?`<tfoot><tr><td colspan="${1+c.lines.length+(uomCol(c)?1:0)}" class="num"><b>Total</b></td><td class="num"><b>${fmt((d.lines||[]).reduce((t,l)=>t+n(l.qty)*n(l.rate),0))}</b></td><td></td></tr></tfoot>`:''}</table></div><div id="totals">${totalsHTML(c,d)}</div>${c.linesHint?`<p class="hint" style="margin:10px 14px">${esc(c.linesHint)}</p>`:''}</section>`}
 if(v==='grns')h+=lpnHTML(d,ed);
 if(c.summary)h+=`<section class="tab"><h2>${esc(c.summaryTitle||'Summary')}</h2><div class="body" id="csum">${c.summary(d)}</div></section>`;
 if(v==='prods')h+=prodExtra(d);
 if(v==='grns'||v==='prods')h+=qcLinks(v,d);
 if(v==='boms')h+=bomExtra(d);
 if(v==='mrs'||v==='mins')h+=stockCheck(v,d);
 if(c.txn&&!st.isNew)h+=historyHTML(d);
 return h}
// Import GRN: must carry a final Bill of Entry of the same supplier; quantities can't exceed what the BOE still has; rate = BOE landed cost per unit.
function grnBoeCheck(d){const b=get('boes',d.boe);if(!b)fail('Select the Bill of Entry for this import receipt.');if(b.status!=='Final')fail(`Bill of Entry ${b.boeNo} is not finalised yet.`);
 if(b.supplier!==d.supplier)fail(`Bill of Entry ${b.boeNo} is for another supplier.`);const its=boeItems(b),recv=boeRecv(b.no,d.no),q={};
 for(const l of d.lines||[])if(n(l.qty)>0){const it=its[l.item];if(!it)fail(`${l.item} is not on Bill of Entry ${b.boeNo}.`);q[l.item]=(q[l.item]||0)+n(l.qty);l.rate=+it.rate.toFixed(6);l.gst=0;l.boeNo=b.boeNo}
 for(const [i,v] of Object.entries(q)){const left=its[i].qty-n(recv[i]);if(v>left+1e-6)fail(`${i}: ${q3(v)} received but only ${q3(Math.max(0,left))} is left on Bill of Entry ${b.boeNo}.`)}
 if(!String(d.invNo||'').trim()){d.docType='Bill of Entry';d.invNo=b.boeNo;d.invDate=b.boeDate}}
// ===== EXIM: Bill of Entry → duty and landed cost =====
// Assessable value = (FOB + freight + insurance) × customs exchange rate. BCD, AIDC, ADD, safeguard on assessable value; SWS on BCD;
// IGST and comp. cess on (assessable + all customs duties). Landed cost = assessable + customs duties + local charges (+ IGST/cess only when no credit).
const BOE_DUTY=[['bcd','BCD'],['aidc','AIDC'],['sws','SWS'],['add','ADD'],['sgd','SGD'],['igst','IGST'],['cess','Cess']];
const r2=v=>Math.round((v+Math.sign(v)*1e-9)*100)/100,r1=v=>Math.round((v+Math.sign(v)*1e-9)*10)/10;
function boeCalc(d){const L=(d.lines||[]).filter(l=>l.item),ex=n(d.exRate),fob=L.map(l=>n(l.qty)*n(l.rate)),F=fob.reduce((a,b)=>a+b,0);
 const pct=(l,k)=>l[k]===''||l[k]==null?n(d[k+'D']):n(l[k]);
 const frInc=boeHasFr(d),insInc=boeHasIns(d),frPct=!frInc&&d.frMode===BOE_FR[1],insPct=!insInc&&d.insMode===BOE_INS[1];
 const rows=L.map((l,i)=>{const sh=F?fob[i]/F:0;
  // Customs Valuation Rules 2007, rule 10: freight (actual, else 20% of FOB) and insurance (actual, else 1.125% of FOB) are added to the invoice value
  const fr=frInc?0:frPct?fob[i]*0.20:n(d.freight)*sh, ins=insInc?0:insPct?fob[i]*0.01125*ex:n(d.insurance)*sh;
  const av=r2((fob[i]+fr)*ex+ins);
  // As ICEGATE works it: BCD, AIDC, anti-dumping, safeguard on assessable value; SWS = 10% of (BCD + AIDC) — not on ADD, safeguard, IGST or cess.
  // Duties to 0.1 rupee (AIDC to the paisa), the way the BOE prints them.
  const bcd=r1(av*pct(l,'bcd')/100),aidc=r2(av*pct(l,'aidc')/100),sws=r1((bcd+aidc)*pct(l,'sws')/100),add=r1(av*pct(l,'add')/100+n(l.addPU)*n(l.qty)*ex),sgd=r1(av*pct(l,'sgd')/100);
  // IGST and compensation cess on assessable value + every customs duty above
  const base=r2(av+bcd+aidc+sws+add+sgd),igst=r1(base*pct(l,'igst')/100),cess=r1(base*pct(l,'cess')/100);
  return {l,item:l.item,qty:n(l.qty),rate:n(l.rate),fob:fob[i],fr,cif:fob[i]+fr,ins,av,bcd,aidc,sws,add,sgd,base,igst,cess,customs:r2(bcd+aidc+sws+add+sgd),pIgst:pct(l,'igst')}});
 const AV=rows.reduce((t,r)=>t+r.av,0),loc=n(d.cha)+n(d.portCh)+n(d.shipCh)+n(d.transport)+n(d.otherCh),itc=d.itc!==false;
 const dutyPaid=d.boeType!=='Into Bond (Warehousing)'; // home consumption / ex-bond BOE: duty already paid, so it is cost; into bond: paid at ex-bond clearance
 for(const r of rows){r.loc=r2(AV?loc*r.av/AV:0);r.landed=r2(r.av+r.loc+(dutyPaid?r.customs+(itc?0:r.igst+r.cess):0));r.lrate=r.qty?r.landed/r.qty:0}
 // BOE totals: IGST and cess are rounded to the rupee on their own, then the total duty to the nearest rupee (Section 154A)
 const T=k=>r2(rows.reduce((t,r)=>t+n(r[k]),0)),igR=Math.round(T('igst')),ceR=Math.round(T('cess')),exact=r2(T('customs')+igR+ceR),payable=Math.round(exact);
 return {rows,ex,F,fr:T('fr'),frInc,insInc,frPct,insPct,ins:T('ins'),cif:T('cif'),av:T('av'),bcd:T('bcd'),aidc:T('aidc'),sws:T('sws'),add:T('add'),sgd:T('sgd'),base:T('base'),igst:T('igst'),cess:T('cess'),igR,ceR,customs:T('customs'),loc,landed:T('landed'),itc,
  exact,payable,roundOff:r2(payable-r2(T('customs')+T('igst')+T('cess'))),extra:n(d.interest)+n(d.penalty),paid:payable+n(d.interest)+n(d.penalty)}}
function boeLine(d,l){return boeCalc(d).rows.find(r=>r.l===l)}
// stamp the worked-out values on the lines so GRNs and reports read the same figures
function boeStamp(d){const c=boeCalc(d);for(const r of c.rows)Object.assign(r.l,{av:r.av,duty:r2(r.customs),igstAmt:r.igst,cessAmt:r.cess,locAmt:r.loc,landed:r.landed,landRate:+r.lrate.toFixed(6)});
 d.assessable=r2(c.av);d.dutyTotal=c.payable;d.landedTotal=r2(c.landed);for(const l of d.lines||[])if(l.item&&!l.hsn)l.hsn=get('items',l.item)?.hsn||''}
// BOE item → qty already received on posted GRNs (optionally leaving one GRN out)
function boeRecv(no,skip){const m={};for(const g of list('grns'))if(g.boe===no&&g.no!==skip&&g.status==='Posted')for(const l of g.lines||[])if(n(l.qty)>0)m[l.item]=(m[l.item]||0)+n(l.qty);return m}
function boeItems(b){const m={};for(const l of b.lines||[])if(l.item){const x=m[l.item]||(m[l.item]={item:l.item,qty:0,landed:0,hsn:l.hsn||''});x.qty+=n(l.qty);x.landed+=n(l.landed)}
 for(const x of Object.values(m))x.rate=x.qty?x.landed/x.qty:0;return m}
function boePending(b,skip){const r=boeRecv(b.no,skip);return Object.values(boeItems(b)).reduce((t,x)=>t+Math.max(0,x.qty-n(r[x.item])),0)}
// Import GRN against a BOE: what is left of each BOE item after the GRNs already posted against it
function boeLineBal(d,l){if(!d.boe)return '';const b=get('boes',d.boe);if(!b)return '';const x=boeItems(b)[l.item];if(!x)return l.item?'Not in this BOE':'';
 const earlier=n(boeRecv(b.no,d.no)[l.item]),left=x.qty-earlier-n(l.qty);
 return `BOE ${q3(x.qty)}; received earlier ${q3(earlier)}; this GRN ${q3(n(l.qty))}; left ${q3(left)}`}
function boeQtyCheck(d){const b=get('boes',d.boe);if(!b)return;const its=boeItems(b),recv=boeRecv(b.no,d.no);
 for(const l of d.lines||[]){const q=n(l.qty);if(q<=0)continue;const x=its[l.item];
  if(!x)fail(`${l.item} is not in Bill of Entry ${b.boeNo}.`);
  const left=x.qty-n(recv[l.item]);
  if(q>left+1e-6)fail(`${l.item}: Bill of Entry ${b.boeNo} has only ${q3(Math.max(0,left))} left (BOE ${q3(x.qty)}, already received ${q3(recv[l.item]||0)}).`)}}
function boeSummaryHTML(d){const c=boeCalc(d),cur=d.currency||'FC',k=(l,v,h)=>`<div class="kpi"><span>${l}</span><b>${v}</b>${h?`<small>${h}</small>`:''}</div>`;
 if(!c.rows.length)return '<p class="muted">Add the imported items to see the duty and landed cost.</p>';
 const recv=d.no?boeRecv(d.no):{},its=boeItems({lines:d.lines}),f2=v=>fmt(v),u=i=>esc(get('items',i)?.uom||'');
 const frTxt=c.frInc?'freight in invoice price':c.frPct?`freight 20% of FOB = ${cur} ${f2(c.fr)}`:`freight ${cur} ${f2(c.fr)}`,insTxt=c.insInc?'insurance in invoice price':c.insPct?`insurance 1.125% of FOB = ${inr(c.ins)}`:`insurance ${inr(c.ins)}`;
 return `<div class="kpis">${k(`Invoice value (${esc(d.incoterm||'FOB')})`,`${cur} ${f2(c.F)}`,`${frTxt} · ${insTxt}`)}${k('Assessable value',inr(c.av),`(FOB + freight) × ₹${fmt(c.ex,4)} + insurance`)}
 ${k('Customs duty',inr(c.customs),`BCD ${inr(c.bcd)}${c.aidc?` · AIDC ${inr(c.aidc)}`:''} · SWS ${inr(c.sws)}${c.add?` · ADD ${inr(c.add)}`:''}${c.sgd?` · Safeguard ${inr(c.sgd)}`:''}`)}
 ${k('IGST + comp. cess',inr(c.igst+c.cess),`on ${inr(c.base)} · ${c.itc?'credit taken — not in landed cost':'no credit — in landed cost'}`)}
 ${k('Total duty payable',inr(c.payable),`customs ${inr(c.customs)} + IGST ${inr(c.igR)}${c.ceR?` + cess ${inr(c.ceR)}`:''}, rounded to the rupee`)}${c.extra?k('Total amount paid',inr(c.paid),`incl. interest ${inr(n(d.interest))} · penalty / fine ${inr(n(d.penalty))} (not in landed cost)`):''}
 ${k('Local charges',inr(c.loc),'CHA, port, shipping, transport, other')}${k('Landed cost',inr(c.landed),'goes to stock through the GRN')}</div>
 <div class="tablewrap"><table class="boet"><thead><tr><th>Item</th><th>Unit</th><th class="num">Qty</th><th class="num">Rate (${esc(cur)}/unit)</th><th class="num">Invoice value (${esc(cur)})</th><th class="num">Freight (${esc(cur)})</th><th class="num">Insurance ₹</th><th class="num">Assessable ₹</th><th class="num">BCD</th><th class="num">AIDC</th><th class="num">SWS</th><th class="num">ADD</th><th class="num">Safeguard</th><th class="num">IGST base</th><th class="num">IGST</th><th class="num">Cess</th><th class="num">Local ch.</th><th class="num">Landed ₹</th><th class="num">Landed ₹ / unit</th>${d.no?'<th class="num">Received (GRN)</th>':''}</tr></thead><tbody>
 ${c.rows.map(r=>`<tr><td><span class="code">${esc(r.item)}</span> ${esc(get('items',r.item)?.name||'')}</td><td>${u(r.item)}</td><td class="num">${q3(r.qty)}</td><td class="num">${fmt(r.rate,4)}</td><td class="num">${f2(r.fob)}</td><td class="num">${f2(r.fr)}</td><td class="num">${f2(r.ins)}</td><td class="num">${f2(r.av)}</td><td class="num">${f2(r.bcd)}</td><td class="num">${f2(r.aidc)}</td><td class="num">${f2(r.sws)}</td><td class="num">${f2(r.add)}</td><td class="num">${f2(r.sgd)}</td><td class="num">${f2(r.base)}</td><td class="num">${f2(r.igst)}<small class="muted"> @${fmt(r.pIgst,1)}%</small></td><td class="num">${f2(r.cess)}</td><td class="num">${f2(r.loc)}</td><td class="num"><b>${f2(r.landed)}</b></td><td class="num"><b>${fmt(r.lrate,4)}</b></td>${d.no?`<td class="num">${q3(n(recv[r.item]))} / ${q3(n(its[r.item]?.qty))}</td>`:''}</tr>`).join('')}
 <tr class="tot"><td><b>Total</b></td><td></td><td></td><td></td><td class="num"><b>${f2(c.F)}</b></td><td class="num"><b>${f2(c.fr)}</b></td><td class="num"><b>${f2(c.ins)}</b></td><td class="num"><b>${f2(c.av)}</b></td><td class="num"><b>${f2(c.bcd)}</b></td><td class="num"><b>${f2(c.aidc)}</b></td><td class="num"><b>${f2(c.sws)}</b></td><td class="num"><b>${f2(c.add)}</b></td><td class="num"><b>${f2(c.sgd)}</b></td><td class="num"><b>${f2(c.base)}</b></td><td class="num"><b>${f2(c.igst)}</b></td><td class="num"><b>${f2(c.cess)}</b></td><td class="num"><b>${f2(c.loc)}</b></td><td class="num"><b>${f2(c.landed)}</b></td><td></td>${d.no?'<td></td>':''}</tr></tbody></table></div>
 <details class="boerule"><summary>How customs duty is worked out</summary><ol>
 <li><b>Assessable value</b> = (FOB + freight) × customs exchange rate + insurance (₹). Freight not known → 20% of FOB; insurance not known → 1.125% of FOB. For CIF / CFR / DAP / DDP the freight (and for CIF, DAP, DDP the insurance) is already in the price. Freight and insurance are shared between items by FOB value.</li>
 <li><b>BCD</b>, <b>AIDC</b>, <b>Safeguard duty</b> and <b>Anti-dumping duty</b> (% of assessable value, or an amount per unit in invoice currency) are on the assessable value.</li>
 <li><b>SWS</b> (Social Welfare Surcharge, normally 10%) is on BCD + AIDC — not on anti-dumping, safeguard, IGST or cess.</li>
 <li><b>IGST</b> and <b>compensation cess</b> are on assessable value + BCD + AIDC + SWS + anti-dumping + safeguard. IGST % comes from the item’s GST rate in Item Master.</li>
 <li>Each duty is worked per item as on ICEGATE (to 0.1 rupee; AIDC to the paisa). IGST and cess totals are rounded to the rupee, and the total duty to the nearest rupee (Section 154A). Interest and penalty / fine are paid with the duty but are not part of the landed cost.</li>
 <li><b>Landed cost</b> = assessable value + customs duties + local charges shared by assessable value (+ IGST and cess only if their credit is not taken).</li></ol></details>`}

// ===== Gate Pass Dashboard (Stores) =====
// Outward gate passes only. "Created" = anything past Draft / Rejected. A line is pending while sent − returned > 0 and the RGP isn’t closed.
const GP_LIVE=g=>g.type!==GP_TYPES[0]&&!['Draft','Rejected','Cancelled'].includes(g.status||'Draft');
function gpData(month){const asOn=today(),m=month||asOn.slice(0,7),fy=fyCode(m+'-01'),fyS=company.fy==='January'?m.slice(0,4)+'-01':(+m.slice(5,7)>=4?m.slice(0,4):String(+m.slice(0,4)-1))+'-04';
 const addM=(ym,k)=>{const t=+ym.slice(0,4)*12+(+ym.slice(5,7)-1)+k;return `${Math.floor(t/12)}-${String(t%12+1).padStart(2,'0')}`};   // no time zones in month maths
 const months=[...Array(12)].map((_,i)=>addM(fyS,i)),prev=addM(m,-1);
 const all=list('gatepasses').filter(GP_LIVE),inFY=all.filter(g=>months.includes(String(g.date).slice(0,7))&&g.date<=asOn),isR=g=>g.type===GP_TYPES[1],L=g=>(g.lines||[]).length;
 const rets=list('rgprets').filter(r=>r.status==='Posted'),days=(a,b)=>Math.round((new Date(b+'T00:00')-new Date(a+'T00:00'))/864e5);
 // when did each RGP line come back in full?
 const fullOn={};for(const g of all.filter(isR)){const ev=rets.filter(r=>r.gp===g.no).sort((a,b)=>String(a.date).localeCompare(b.date));const cum={};
  for(const r of ev)for(const l of r.lines||[]){cum[l.ln]=(cum[l.ln]||0)+n(l.qty);const gl=g.lines?.[l.ln];if(gl&&!fullOn[g.no+'|'+l.ln]&&cum[l.ln]>=n(gl.qty)-1e-6)fullOn[g.no+'|'+l.ln]=r.date}}
 const lines=[];for(const g of all.filter(isR))(g.lines||[]).forEach((l,i)=>{const ret=n(l.returned),pend=Math.max(0,n(l.qty)-ret),closed=['Closed','Returned'].includes(g.status)||pend<=1e-9,od=!closed&&g.expReturn&&g.expReturn<asOn;
  const req=get('employees',g.reqBy);lines.push({g,i,no:g.no,date:g.date,req:req?empFull(req):(g.snap?.reqBy||''),party:gpParty(g),desc:l.desc||l.item||'',uom:l.uom||'',qty:n(l.qty),ret,pend:closed?0:pend,closed,
   status:closed?'Closed':od?'Overdue':ret>0?'Partially Returned':'Open',exp:g.expReturn||'',days:days(g.date,asOn),od:od?days(g.expReturn,asOn):0})});
 const openL=lines.filter(x=>!x.closed),openG=[...new Set(openL.map(x=>x.no))],odG=[...new Set(openL.filter(x=>x.status==='Overdue').map(x=>x.no))];
 const per=mm=>{const c=all.filter(g=>String(g.date).slice(0,7)===mm),rr=rets.filter(r=>String(r.date).slice(0,7)===mm);
  return {n:c.length,lines:c.reduce((t,g)=>t+L(g),0),rgp:c.filter(isR).length,nrgp:c.filter(g=>!isR(g)).length,ret:rr.length,retQty:rr.reduce((t,r)=>t+(r.lines||[]).reduce((a,l)=>a+n(l.qty),0),0),
   closedL:Object.entries(fullOn).filter(([,d])=>String(d).slice(0,7)===mm).length,rgpOpen:c.filter(isR).filter(g=>openG.includes(g.no)).length}};
 const st4=k=>{const x=lines.filter(l=>l.status===k);return {lines:x.length,qty:x.reduce((t,l)=>t+l.pend,0)}};
 const age=[[0,30,'0-30 Days'],[31,60,'31-60 Days'],[61,90,'61-90 Days'],[91,1e9,'Above 90 Days']].map(([a,b,lb])=>{const x=openL.filter(l=>l.days>=a&&l.days<=b);return {lb,lines:x.length,qty:x.reduce((t,l)=>t+l.pend,0)}});
 const trend=months.map(mm=>({mm,future:mm>asOn.slice(0,7),...per(mm)}));
 return {asOn,m,prev,fy:company.fy==='January'?fy:fy.slice(0,2)+'-'+fy.slice(2),months,
  A:{n:inFY.length,lines:inFY.reduce((t,g)=>t+L(g),0),rgp:inFY.filter(isR).length,nrgp:inFY.filter(g=>!isR(g)).length,open:openG.length,openL:openL.length,closedG:all.filter(isR).filter(g=>!openG.includes(g.no)).length,od:odG.length,odL:openL.filter(x=>x.status==='Overdue').length,fyFrom:months[0]},
  B:per(m),C:per(prev),D:{st:['Open','Partially Returned','Overdue','Closed'].map(k=>({k,...st4(k)})),age,trend},
  open:openL.sort((a,b)=>(b.od-a.od)||String(a.date).localeCompare(b.date)||a.no.localeCompare(b.no))}}
function gpdashHTML(){const g=gpData(st.gpm),A=g.A,B=g.B,C=g.C,pc=(a,b)=>b?Math.round(a*100/b)+'%':'0%',mn=mm=>monthName(mm),q=v=>v?q3(v):'–',ML=mm=>new Date(mm+'-01T00:00').toLocaleString('en-IN',{month:'short',year:'2-digit'}).replace(' ','-');
 const card=(c,l,v,s)=>`<div class="gpk" style="--c:${c}"><div class="h">${l}</div><b>${v}</b><small>${s}</small></div>`,band=(c,t)=>`<h2 class="gpb" style="--c:${c}">${t}</h2>`;
 const T=g.D.st.reduce((t,x)=>({lines:t.lines+x.lines,qty:t.qty+x.qty}),{lines:0,qty:0}),F=g.D.trend.filter(x=>!x.future).reduce((t,x)=>({rgp:t.rgp+x.rgp,nrgp:t.nrgp+x.nrgp,n:t.n+x.n,lines:t.lines+x.lines}),{rgp:0,nrgp:0,n:0,lines:0});
 const SC={Open:'var(--gp-blue)','Partially Returned':'var(--gp-orange)',Overdue:'var(--gp-red)',Closed:'var(--gp-green)'};
 return `<div class="head"><div><div class="crumb">Stores · Gate Pass</div><h1>Gate Pass Dashboard</h1><p class="muted" style="margin:2px 0 0">${esc(company.name||'')} · Stores Department · Financial Year ${esc(g.fy)} · as on ${esc(fmtD(g.asOn))}</p></div></div>
 <div class="pane gpbar"><label for="gpm"><b>Report month</b></label><input type="month" id="gpm" class="search" value="${esc(g.m)}" max="${g.asOn.slice(0,7)}"><span class="muted">Sections B and C follow the month; A, D and E show the position as on ${esc(fmtD(g.asOn))}.</span><span class="sp"></span><button class="btn" data-act="gpd-xlsx">Export open RGP (Excel)</button></div>
 <section class="gpsec">${band('var(--gp-navy)',`A. Overall summary — FY ${esc(g.fy)} <small>(${esc(fmtD(A.fyFrom+'-01'))} to ${esc(fmtD(g.asOn))})</small>`)}<div class="gpk5">
  ${card('var(--gp-navy)','Total gate passes',A.n,`Item lines: ${A.lines}`)}${card('var(--gp-teal)','RGP (returnable)',A.rgp,`${pc(A.rgp,A.n)} of all gate passes`)}${card('var(--gp-orange)','NRGP (non-returnable)',A.nrgp,`${pc(A.nrgp,A.n)} of all gate passes`)}
  ${card('var(--gp-blue)','RGP open (gate passes)',A.open,`Item lines pending: ${A.openL} · Closed RGP: ${A.closedG}`)}${card('var(--gp-red)','RGP overdue (gate passes)',A.od,`Overdue item lines: ${A.odL}`)}</div></section>
 <section class="gpsec">${band('var(--gp-navy2)',`B. This month — ${esc(mn(g.m))}`)}<div class="gpk5">
  ${card('var(--gp-navy)','Gate passes created',B.n,`Item lines: ${B.lines}`)}${card('var(--gp-teal)','RGP issued',B.rgp,'Returnable')}${card('var(--gp-orange)','NRGP issued',B.nrgp,'Non-returnable')}
  ${card('var(--gp-green)','Return receipts',B.ret,`Qty received: ${q3(B.retQty)}`)}${card('var(--gp-green)','RGP lines closed',B.closedL,'Fully returned this month')}</div></section>
 <section class="gpsec">${band('var(--gp-purple)',`C. Last month summary — ${esc(mn(g.prev))}`)}<div class="gpk5">
  ${card('var(--gp-purple)','Gate passes created',C.n,`Item lines: ${C.lines}`)}${card('var(--gp-teal)','RGP issued',C.rgp,'Returnable')}${card('var(--gp-orange)','NRGP issued',C.nrgp,'Non-returnable')}
  ${card('var(--gp-green)','Return receipts',C.ret,`Qty received: ${q3(C.retQty)}`)}${card('var(--gp-red)','Last month’s RGP still open',C.rgpOpen,`of ${C.rgp} RGP issued last month`)}</div></section>
 <section class="gpsec">${band('var(--gp-navy)',`D. RGP status, aging &amp; month-wise trend <small>(as on ${esc(fmtD(g.asOn))})</small>`)}<div class="gpd2"><div class="gpcol">
  <div class="tablewrap"><table class="gpt"><thead><tr><th>RGP status</th><th class="num">Item lines</th><th class="num">Pending qty</th></tr></thead><tbody>${g.D.st.map(x=>`<tr><td style="color:${SC[x.k]};font-weight:600">${x.k}</td><td class="num">${x.lines}</td><td class="num">${q(x.qty)}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td class="num">${T.lines}</td><td class="num">${q(T.qty)}</td></tr></tbody></table></div>
  <div class="tablewrap"><table class="gpt"><thead><tr><th>Aging (days out)</th><th class="num">Pending lines</th><th class="num">Pending qty</th></tr></thead><tbody>${g.D.age.map(x=>`<tr><td><b>${x.lb}</b></td><td class="num">${x.lines}</td><td class="num">${q(x.qty)}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="tablewrap"><table class="gpt"><thead><tr><th>Month</th><th class="num">RGP</th><th class="num">NRGP</th><th class="num">Total gate passes</th><th class="num">Item lines</th></tr></thead><tbody>
  ${g.D.trend.map(x=>`<tr${x.mm===g.m?' class="cur"':''}><td><b>${ML(x.mm)}</b></td>${x.future?'<td></td><td></td><td></td><td></td>':`<td class="num">${x.rgp}</td><td class="num">${x.nrgp}</td><td class="num"><b>${x.n}</b></td><td class="num">${x.lines}</td>`}</tr>`).join('')}
  <tr class="tot"><td>FY total</td><td class="num">${F.rgp}</td><td class="num">${F.nrgp}</td><td class="num">${F.n}</td><td class="num">${F.lines}</td></tr></tbody></table></div></div></section>
 <section class="gpsec">${band('var(--gp-red)',`E. Open RGP — all pending items as on ${esc(fmtD(g.asOn))} <small>(${g.open.length} item line${g.open.length===1?'':'s'} in ${new Set(g.open.map(x=>x.no)).size} gate pass${new Set(g.open.map(x=>x.no)).size===1?'':'es'})</small>`)}
  <div class="tablewrap"><table class="gpt wide"><thead><tr><th>Sr</th><th>RGP No.</th><th>GP Date</th><th>Requested By</th><th>Party Name</th><th>Item Name</th><th class="num">Qty Sent</th><th class="num">Returned</th><th class="num">Pending</th><th>Status</th><th>Exp. Return</th><th class="num">Days Out</th><th class="num">Overdue Days</th></tr></thead><tbody>
  ${g.open.length?g.open.map((x,i)=>`<tr><td>${i+1}</td><td><a href="#" data-goto="gatepasses" data-id="${esc(sid(x.no))}" class="code"><b>${esc(x.no)}</b></a></td><td>${esc(fmtD(x.date))}</td><td>${esc(x.req)}</td><td>${esc(x.party)}</td><td>${esc(x.desc)}</td><td class="num">${q3(x.qty)} ${esc(x.uom)}</td><td class="num">${q(x.ret)}</td><td class="num"><b>${q3(x.pend)}</b></td>
   <td style="color:${SC[x.status]};font-weight:700">${x.status}</td><td>${esc(fmtD(x.exp))}</td><td class="num">${x.days}</td><td class="num" style="color:var(--gp-red);font-weight:700">${x.od||'–'}</td></tr>`).join(''):'<tr><td colspan="13" class="muted">No returnable gate pass is pending. 🎉</td></tr>'}</tbody></table></div></section>
 <p class="hint">Counts outward gate passes from Approved onwards (Draft and Rejected left out). Returns come from posted RGP Returns. Overdue = still pending after the expected return date.</p>`}

// ===== Import stock register: BOE → GRN receipt → consumption → balance =====
// Balance stock of each import GRN line: batch-tracked items by their batch; others first-in-first-out against today's stock.
function importRows(){const rejW=new Set(list('warehouses').filter(w=>w.type==='Rejected / Scrap').map(w=>w.code));
 const lines=[];for(const g of list('grns'))if(g.status==='Posted')(g.lines||[]).forEach((l,i)=>{if(n(l.qty)<=0)return;const inStock=l.qc==='Pending'?n(l.qty):n(l.accepted);lines.push({g,l,i,item:l.item,date:g.postDate||g.date,inStock})});
 const byItem={};for(const x of lines)(byItem[x.item]??=[]).push(x);
 for(const [item,L] of Object.entries(byItem)){L.sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.g.no).localeCompare(String(b.g.no)));
  if(isTracked(item)){for(const x of L){let q=0;for(const m of list('ledger'))if(m.item===item&&m.batch===x.l.batch&&!rejW.has(m.wh))q+=n(m.qty);x.bal=Math.max(0,Math.min(x.inStock,q))}}
  else{let h=0;for(const m of list('ledger'))if(m.item===item&&!rejW.has(m.wh))h+=n(m.qty);for(let i=L.length-1;i>=0;i--){const b=Math.max(0,Math.min(L[i].inStock,h));L[i].bal=b;h-=b}}}
 const out=[];for(const b of list('boes').filter(b=>b.status==='Final')){const its=boeItems(b),grs=lines.filter(x=>x.g.boe===b.no);
  for(const it of Object.values(its)){const gl=grs.filter(x=>x.item===it.item),rec=gl.reduce((t,x)=>t+n(x.l.qty),0),acc=gl.reduce((t,x)=>t+x.inStock,0),bal=gl.reduce((t,x)=>t+x.bal,0),i=get('items',it.item)||{};
   out.push({boe:b.no,boeNo:b.boeNo,boeDate:b.boeDate,supplier:b.supplier,supName:get('suppliers',b.supplier)?.name||'',item:it.item,name:i.name||'',uom:i.uom||'',boeQty:it.qty,rate:it.rate,value:it.landed,
    rec,rej:rec-acc,pend:Math.max(0,it.qty-rec),grns:[...new Set(gl.map(x=>x.g.no))],cons:acc-bal,bal,balVal:bal*it.rate,duty:(b.lines||[]).filter(l=>l.item===it.item).reduce((t,l)=>t+n(l.duty)+n(l.igstAmt)+n(l.cessAmt),0)})}}
 return out.sort((a,b)=>String(b.boeDate).localeCompare(String(a.boeDate))||String(a.boeNo).localeCompare(String(b.boeNo))||a.item.localeCompare(b.item))}
function boeFiltered(){const f=st.boef||{},q=(st.q||'').toLowerCase().trim();return importRows().filter(r=>(!f.from||r.boeDate>=f.from)&&(!f.to||r.boeDate<=f.to)&&(!f.sup||r.supplier===f.sup)&&(!f.bal||r.bal>1e-9||r.pend>1e-9)&&(!q||[r.boeNo,r.boe,r.item,r.name,r.supplier,r.supName,...r.grns].join(' ').toLowerCase().includes(q)))}
function boeregHTML(){const f=st.boef||{},r=boeFiltered(),T=k=>r.reduce((t,x)=>t+n(x[k]),0),nb=new Set(r.map(x=>x.boe)).size;
 const sups=[...new Set(list('boes').map(b=>b.supplier))].filter(Boolean),k=(l,v,h,c='')=>`<div class="tile ${c}"><div class="k">${l}</div><div class="v">${v}</div>${h?`<div class="s">${h}</div>`:''}</div>`;
 return `<div class="head"><div><div class="crumb">EXIM</div><h1>Import Stock Register (BOE)</h1></div></div>
 <div class="tiles">${k('Bills of Entry',nb,`${r.length} item line${r.length===1?'':'s'}`)}${k('Landed value imported',inr(T('value')),`duty paid ${inr(T('duty'))}`)}${k('Received (GRN)',q3(T('rec')),`pending ${q3(T('pend'))}`,T('pend')>0?'alert':'')}${k('Consumed',q3(T('cons')),inr(r.reduce((t,x)=>t+x.cons*x.rate,0)))}${k('Balance stock',q3(T('bal')),inr(T('balVal')))}</div>
 <div class="pane boef"><button class="btn" data-act="boe-xlsx">Export Excel</button>
  <span class="bfp"><label class="muted" for="bf1">From</label><input type="date" id="bf1" class="search" data-boef="from" value="${esc(f.from||'')}"></span><span class="bfp"><label class="muted" for="bf2">To</label><input type="date" id="bf2" class="search" data-boef="to" value="${esc(f.to||'')}"></span>
  <select class="search" data-boef="sup" aria-label="Supplier"><option value="">All import suppliers</option>${sups.map(c=>`<option value="${esc(c)}" ${f.sup===c?'selected':''}>${esc(c)} · ${esc(get('suppliers',c)?.name||'')}</option>`).join('')}</select>
  <label class="muted chk"><input type="checkbox" data-boef="bal" ${f.bal?'checked':''}> Only with balance / pending</label>
  <input class="search" id="rq2" placeholder="Search BOE no., item, GRN…" value="${esc(st.q||'')}"></div>
 <div class="tablewrap"><table><thead><tr><th>BOE No.</th><th>BOE Date</th><th>Supplier</th><th>Item</th><th>UOM</th><th class="num">BOE Qty</th><th class="num">Landed ₹/unit</th><th class="num">Landed Value ₹</th><th class="num">Received (GRN)</th><th>GRN No.</th><th class="num">Pending Receipt</th><th class="num">Rejected</th><th class="num">Consumed</th><th class="num">Balance Stock</th><th class="num">Balance Value ₹</th></tr></thead>
 <tbody>${r.length?r.map(x=>`<tr><td><a href="#" data-goto="boes" data-id="${esc(sid(x.boe))}" class="code">${esc(x.boeNo)}</a></td><td>${esc(fmtD(x.boeDate))}</td><td>${esc(x.supName||x.supplier)}</td><td><span class="code">${esc(x.item)}</span> ${esc(x.name)}</td><td>${esc(x.uom)}</td>
  <td class="num">${q3(x.boeQty)}</td><td class="num">${fmt(x.rate,4)}</td><td class="num">${fmt(x.value)}</td><td class="num">${q3(x.rec)}</td><td>${x.grns.map(g=>`<a href="#" data-goto="grns" data-id="${esc(sid(g))}" class="code">${esc(g)}</a>`).join(', ')||'<span class="muted">—</span>'}</td>
  <td class="num ${x.pend>1e-9?'warnc':''}">${q3(x.pend)}</td><td class="num">${x.rej?q3(x.rej):''}</td><td class="num">${q3(x.cons)}</td><td class="num"><b>${q3(x.bal)}</b></td><td class="num">${fmt(x.balVal)}</td></tr>`).join(''):`<tr><td colspan="15" class="muted">No finalised Bill of Entry${list('boes').length?' matches the filter':' yet — add one in EXIM → Bill of Entry'}.</td></tr>`}</tbody>
 ${r.length?`<tfoot><tr><td colspan="5"><b>Total</b></td><td class="num"><b>${q3(T('boeQty'))}</b></td><td></td><td class="num"><b>${fmt(T('value'))}</b></td><td class="num"><b>${q3(T('rec'))}</b></td><td></td><td class="num"><b>${q3(T('pend'))}</b></td><td class="num"><b>${q3(T('rej'))}</b></td><td class="num"><b>${q3(T('cons'))}</b></td><td class="num"><b>${q3(T('bal'))}</b></td><td class="num"><b>${fmt(T('balVal'))}</b></td></tr></tfoot>`:''}</table></div>
 <p class="hint">Receipt comes from posted GRNs linked to each Bill of Entry. Balance stock: batch-tracked items by their own batch; other items first-in-first-out against today’s stock (rejected / scrap stores left out). Consumed = accepted into stock − balance.</p>`}
function totalsHTML(c,d){
 if(c.gst){const g=gstCalc(d);return `<div class="totals"><span class="muted">Taxable <b>${inr(g.taxable)}</b></span>${g.zero?`<span class="muted"><b>${g.zero==='export'?'Export — zero-rated, no GST (under LUT)':'Import — no GST on supplier bill (IGST paid on Bill of Entry)'}</b></span>`:g.intra?`<span class="muted">CGST <b>${inr(g.cgst)}</b></span><span class="muted">SGST <b>${inr(g.sgst)}</b></span>`:`<span class="muted">IGST <b>${inr(g.igst)}</b></span>`}<span class="muted">Round off <b>${fmt(g.round)}</b></span><span class="muted">Invoice total <b>${inr(g.total)}</b></span></div>
  <p class="hint" style="padding:0 14px 10px">${company.state?(g.intra?`Same state as your company (${esc(company.state)}): CGST + SGST.`:`Different state from your company (${esc(company.state)}): IGST.`):'Set your company’s state in Company Setup so CGST/SGST vs IGST is decided correctly.'}</p>`}
 if(c.total)return `<div class="totals"><span class="muted">Total quantity <b>${q3((d.lines||[]).reduce((s,l)=>s+n(l.qty),0))}</b></span><span class="muted">Total value <b>${inr(docTotal(d))}</b></span></div>`;return ''}
function historyHTML(d){const lg=d.log||[];if(!lg.length)return '';
 return `<section class="tab"><h2>History</h2><ul class="log">${[...lg].reverse().map(x=>`<li><time>${esc(fmtDT(x.at))}</time><span>${esc(x.act)}</span><span class="muted">by ${esc(byName(x))}</span></li>`).join('')}</ul></section>`}
function prodExtra(d){let h='';const req=d.issued||bomReq(d);
 if(!req.length)h+=`<section class="tab"><h2>Material requirement</h2><div class="body muted">Select an item, BOM and planned quantity to see the components needed.</div></section>`;
 else h+=`<section class="tab"><h2>Material requirement ${d.issued?pill('Issued'):''}</h2><div class="tablewrap"><table><thead><tr><th>Component</th><th>Description</th><th class="num">Required</th><th class="num">Stock in ${esc(d.rmWh||'RM warehouse')}</th><th>Batch</th><th>Availability</th></tr></thead><tbody>
 ${req.map(r=>{const it=get('items',r.item),oh=onHand(r.item,d.rmWh);return `<tr><td class="code">${esc(r.item)}</td><td>${esc(it?.name)}</td><td class="num">${q3(r.qty)} ${esc(it?.uom||'')}</td><td class="num">${q3(oh)}</td><td>${d.issued?lineBatchText(d,{item:r.item},-1):batchPickSel(d,r.item)}</td><td>${d.issued?pill('Issued'):oh>=r.qty?'<span class="pill p-good">Available</span>':`<span class="pill p-bad">Short ${q3(r.qty-oh)}</span>`}</td></tr>`}).join('')}
 </tbody></table></div>${d.issuedValue?`<div class="totals"><span class="muted">Material cost issued <b>${inr(d.issuedValue)}</b></span>${d.unitCost?`<span class="muted">Cost per unit <b>${inr(d.unitCost)}</b></span>`:''}</div>`:''}</section>`;
 const ops=d.ops&&d.ops.length?d.ops:(d.routing&&d.status==='Created'?scheduleOps(d,Math.max(Date.now(),Date.parse((d.date||today())+'T00:00'))):[]);
 const canOp=can('prods','p')&&d.status==='In Progress';
 h+=`<section class="tab"><h2>Operations &amp; schedule ${d.status==='Created'&&ops.length?'<span class="pill">Preview — fixed on release</span>':''}</h2>${ops.length?`<div class="tablewrap"><table><thead><tr><th>Op</th><th>Operation</th><th>Work center</th><th class="num">Minutes</th><th>Start</th><th>Finish</th><th>Status</th><th></th></tr></thead><tbody>
 ${ops.map((o,i)=>`<tr><td class="code">${o.seq}</td><td>${esc(o.op)}</td><td class="code">${esc(o.wc)}</td><td class="num">${fmt(o.mins,0)}</td><td>${esc(fmtDT(o.start))}</td><td>${esc(fmtDT(o.end))}</td><td>${pill(o.status)}${o.status!=='Done'&&n(o.end)<Date.now()&&d.status!=='Created'?' <span class="pill p-bad">Late</span>':''}</td><td>${canOp&&o.status!=='Done'?`<button class="btn sm" data-act="opdone" data-i="${i}">Mark done</button>`:o.doneAt?`<span class="muted">${esc(fmtDT(o.doneAt))}</span>`:''}</td></tr>`).join('')}
 </tbody></table></div>`:`<div class="body muted">${d.routing?'Routing has no operations.':'No routing selected. Add a routing to schedule this order on your machines.'}</div>`}</section>`;
 return h}


// LPN / pallet plan on GRN: each inward line's LPN quantities must add up to its received qty
function lpnHTML(d,ed){
 const L=d.lpns||[],lines=(d.lines||[]).map((l,i)=>({l,i})).filter(x=>x.l.item&&n(x.l.qty)>0);
 if(!lines.length)return '';
 const bins=list('bins').filter(b=>b.status!=='Blocked'&&(!d.wh||b.warehouse===d.wh));
 return `<section class="tab"><h2>LPN / pallet plan<span class="sp"></span>${!ed&&L.length?'<button class="btn" data-act="lpnlabels">Print all labels (100 × 120 mm)</button>':''}</h2><div class="body">
 <p class="hint">Split each inward line into LPNs (pallets). Any quantity per pallet is fine, but the LPN quantities of a line must add up exactly to its received qty. The bin can be left blank and set at put-away.</p>
 ${lines.map(({l,i})=>{const mine=L.map((x,j)=>({x,j})).filter(y=>y.x.line===i),tot=mine.reduce((s,y)=>s+n(y.x.qty),0),diff=+(n(l.qty)-tot).toFixed(3),ok=Math.abs(diff)<1e-6;
  return `<div class="lpnblk"><div class="lpnhd"><b>${esc(itemNm(l.item)||l.item)}</b> · Line qty <b>${q3(l.qty)}</b> · LPNs <b>${mine.length}</b> · Planned <b data-lpntot="${i}">${q3(tot)}</b> <span class="pill ${!mine.length?'':ok?'p-good':'p-bad'}" data-lpnst="${i}">${!mine.length?'No LPN planned (optional)':ok?'Matched':diff>0?q3(diff)+' not planned':q3(-diff)+' over-planned'}</span></div>
  <div class="tablewrap"><table><thead><tr><th>LPN No.</th><th class="num">Qty</th><th>Bin</th><th></th></tr></thead><tbody>
  ${mine.map(({x,j})=>`<tr><td>${ed?`<input class="search" data-pl="${j}" data-pk="lpn" value="${esc(x.lpn||'')}">`:`<span class="code">${esc(x.lpn||'')}</span>`}</td>
   <td class="num">${ed?`<input class="search" type="number" step="any" min="0" data-pl="${j}" data-pk="qty" value="${esc(x.qty)}" style="width:110px;text-align:right">`:q3(x.qty)}</td>
   <td>${ed?`<select class="search" aria-label="Bin" data-pl="${j}" data-pk="bin"><option value="">— at put-away —</option>${bins.map(b=>`<option value="${esc(b.code)}" ${x.bin===b.code?'selected':''}>${esc(b.code)}</option>`).join('')}</select>`:`<span class="code">${esc(x.bin||'—')}</span>`}</td>
   <td class="x">${ed?`<button class="xbtn" data-act="dellpn" data-j="${j}" aria-label="Remove LPN">✕</button>`:`<button class="btn" data-act="lpnlabel" data-lpn="${esc(x.lpn||'')}">Label</button>`}</td></tr>`).join('')||'<tr><td colspan="4" class="empty">No LPN yet.</td></tr>'}
  </tbody></table></div>${ed?`<div class="lpngen"><span class="muted">Generate LPNs:</span><label>No. of pallets <input class="search" type="number" min="1" step="1" data-gcount="${i}" style="width:100px"></label><label>Qty per pallet <input class="search" type="number" min="0" step="any" data-gqty="${i}" style="width:120px"></label><button class="btn pri" data-act="genlpn" data-i="${i}">+ Generate LPNs</button><button class="btn" data-act="addlpn" data-i="${i}">+ Add one LPN</button></div>`:''}</div>`}).join('')}
 </div></section>`;
}
function lpnRefresh(d){(d.lines||[]).forEach((l,i)=>{const el=document.querySelector(`[data-lpnst="${i}"]`);if(!el||!l.item)return;if(!(d.lpns||[]).some(x=>x.line===i)){el.className='pill';el.textContent='No LPN planned (optional)';const t0=document.querySelector(`[data-lpntot="${i}"]`);if(t0)t0.textContent=q3(0);return}
 const tot=(d.lpns||[]).filter(x=>x.line===i).reduce((s,x)=>s+n(x.qty),0),diff=+(n(l.qty)-tot).toFixed(3),ok=Math.abs(diff)<1e-6;
 el.className='pill '+(ok?'p-good':'p-bad');el.textContent=ok?'Matched':diff>0?q3(diff)+' not planned':q3(-diff)+' over-planned';
 const t=document.querySelector(`[data-lpntot="${i}"]`);if(t)t.textContent=q3(tot)})}

// next LPN number for a line: GRN-L<line>-<seq>, seq continues after the highest one already used on that line
function lpnNo(d,i){const seq=Math.max(0,...(d.lpns||[]).filter(x=>x.line===i).map(x=>parseInt(String(x.lpn).split('-').pop(),10)||0));return `${d.no||'GRN'}-L${i+1}-${seq+1}`}
