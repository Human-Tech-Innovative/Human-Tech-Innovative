/* ---------- block designer: own layout for a printout (Setup → Print Design) ---------- */
const nl=s=>esc(s||'').replace(/\n/g,'<br>');
const kv=a=>a.filter(x=>x[1]!==''&&x[1]!=null).map(([k,v])=>`<div>${k}: <b>${esc(v)}</b></div>`).join('');
const COL=(id,label,num)=>({id,label,num});
// blocks: [id, name, width, align]; need = blocks / columns a legal document normally has to show
const LY={
 invoice:{blocks:[['title','Title','full','center'],['company','Company details','half'],['docinfo','Invoice no. & dates','half'],['billto','Bill to','half'],['shipto','Ship to','half'],['items','Item table'],['words','Amount in words','half'],['totals','Totals','half'],['taxsum','Tax summary'],['bank','Bank details','half'],['sign','Signature','half','right'],['terms','Terms'],['logo','Logo (separate)','full','left',false]],
  cols:{items:[COL('sr','#'),COL('desc','Description'),COL('code','Item code'),COL('hsn','HSN'),COL('qty','Qty',1),COL('uom','Unit'),COL('rate','Rate',1),COL('taxable','Taxable',1),COL('gst','GST %',1),COL('tax','Tax',1),COL('amount','Amount',1)]},
  need:['title','company','docinfo','billto','items','totals','taxsum','sign'],needCols:['desc','hsn','qty','rate','taxable','gst','amount']},
 payslip:{blocks:[['company','Company details','half'],['title','Title & month','half','right'],['employee','Employee details','half'],['bankinfo','Bank, PF & days','half'],['earn','Earnings','half'],['ded','Deductions','half'],['net','Net pay'],['note','Note'],['sign','Signature','full','right',false],['logo','Logo','full','left',false]],
  cols:{earn:[COL('name','Earnings'),COL('amt','₹',1)],ded:[COL('name','Deductions'),COL('amt','₹',1)]}},
 gatepass:{blocks:[['title','Title','full','center'],['company','Company details','half'],['docinfo','Gate pass no. & date','half'],['party','Party','half'],['transport','Request & transport','half'],['items','Item table'],['remarks','Remarks'],['sign','Signatures'],['logo','Logo (separate)','full','left',false]],
  cols:{items:[COL('sr','#'),COL('desc','Item / Description'),COL('code','Item code'),COL('hsn','HSN'),COL('qty','Qty',1),COL('uom','Unit'),COL('value','Approx. value ₹',1),COL('returned','Returned',1)]}},
 letter:{blocks:[['company','Company details','half'],['logo','Logo','half','right'],['refdate','Ref & date'],['address','Addressee'],['body','Letter text'],['sign','Signature'],['accept','Acceptance line']],cols:{}}};
// values of one record, block by block
function lyData(kind,rec){const co=company,name=co.legal||co.name||'',logo=co.logo?`<img src="${esc(co.logo)}" alt="" style="max-height:60px;max-width:180px">`:'';
 const coBlock=`<h1>${esc(name)}</h1><div>${nl(co.address)}</div>${co.gstin?`<div>GSTIN: <b>${esc(co.gstin)}</b>${co.pan?' · PAN: '+esc(co.pan):''}</div>`:''}<div>${esc([co.phone,co.email].filter(Boolean).join(' · '))}</div>`;
 const sign=label=>`For <b>${esc(name)}</b><br><br><br>${label}`;
 const o={html:{company:coBlock,logo},tables:{},fields:{company:name}};
 if(kind==='invoice'){const d=rec,c=get('customers',d.customer)||{},g=gstCalc(d),dn=get('dispatches',d.dn)||{};
  const rows=(d.lines||[]).map((l,i)=>{const t=n(l.qty)*n(l.rate),tx=g.zero?0:t*n(l.gst)/100,it=get('items',l.item)||{};return {sr:i+1,desc:it.name||l.item,code:l.item,hsn:l.hsn,qty:q3(l.qty),uom:it.uom,rate:fmt(l.rate),taxable:fmt(t),gst:g.zero?'0% (LUT)':q3(l.gst)+'%',tax:fmt(tx),amount:fmt(t+tx)}});
  o.tables.items={rows,foot:{taxable:fmt(g.taxable),tax:fmt(g.tax),amount:fmt(g.taxable+g.tax)}};
  const amt=(a,b)=>`<div>${a}<span style="float:right">${b}</span></div>`;
  Object.assign(o.html,{title:'TAX INVOICE',docinfo:kv([['Invoice No',d.no],['Date',fmtD(d.date)],['Dispatch',d.dn],['Vehicle',dn.vehicle],['LR / E-way Bill',dn.lrNo],['Payment due',fmtD(d.due)]]),
   billto:`<b>Bill to</b><div>${esc(c.name||d.customer)}</div><div>${nl(c.address)}</div><div>GSTIN: ${esc(d.gstin||'Unregistered')}</div>`,
   shipto:`<b>Ship to</b><div>${esc(c.name||'')}</div><div>${nl(c.shipAddress||c.address)}</div><div>Place of supply: <b>${esc(d.pos)} (${stCode(d.pos)})</b></div>`,
   words:`<b>Amount in words:</b> ${esc(words(g.total))}`,
   taxsum:`<b>Tax summary</b><br>${g.zero==='export'?`Export of goods / services — supply meant for export under LUT without payment of IGST.${co.lut?' LUT ARN: '+esc(co.lut):''}`:Object.entries(g.rates).map(([r,x])=>`GST ${esc(r)}% on ₹${fmt(x.taxable)}: ${g.intra?`CGST ₹${fmt(x.tax/2)} + SGST ₹${fmt(x.tax/2)}`:`IGST ₹${fmt(x.tax)}`}`).join('<br>')}${c.country&&c.country!=='India'?'<br><b>Country of destination:</b> '+esc(c.country):''}`,
   totals:amt('Taxable value',inr(g.taxable))+(g.zero?amt('IGST (zero-rated)',inr(0)):g.intra?amt('CGST',inr(g.cgst))+amt('SGST',inr(g.sgst)):amt('IGST',inr(g.igst)))+amt('Round off',fmt(g.round))+`<div style="font-size:1.2em"><b>Invoice total<span style="float:right">${inr(g.total)}</span></b></div>`,
   bank:`<b>Bank details</b><div>${esc(co.bankName||'')}</div><div>A/c: ${esc(co.bankAcc||'')} · IFSC: ${esc(co.ifsc||'')}</div>`,terms:co.invTerms?`<b>Terms</b><div>${nl(co.invTerms)}</div>`:'',sign:sign('Authorised Signatory')});
  Object.assign(o.fields,{no:d.no,date:fmtD(d.date),party:c.name||d.customer,total:inr(g.total)})}
 if(kind==='payslip'){const {run,l}=rec,e=get('employees',l.emp)||{},{c,E,D}=psRows(l),tab=(a,total)=>({rows:a.map(([name,v])=>({name,amt:fmt(v)})),foot:{name:'Total',amt:fmt(total)}});
  o.tables={earn:tab(E,c.tot),ded:tab(D,c.ded)};
  Object.assign(o.html,{title:`<h2>Salary Slip</h2>${esc(monthName(run.month))}`,
   employee:kv([['Employee',empFull(e)+' ('+l.emp+')'],['Designation',e.designation],['Department',get('departments',e.dept)?.name],['Date of joining',e.doj?fmtD(e.doj):'']]),
   bankinfo:kv([['UAN / PF',e.uan],['ESIC No.',e.esic],['PAN',e.pan],['Bank A/c',[e.bankName,e.bankAc].filter(Boolean).join(' · ')],['Days in month / paid',`${n(l.days)} / ${dq(Math.min(n(l.paid),n(l.days)))}`]]),
   net:`Net pay: <b style="font-size:1.3em">${inr(c.net)}</b><div>${esc(words(Math.max(0,c.net)))}</div>${l.hold==='Hold'?'<em>Salary on hold — will be released by HR.</em>':''}`,
   note:'This is a computer-generated salary slip and does not need a signature.',sign:sign('Authorised Signatory')});
  Object.assign(o.fields,{no:l.emp,date:monthName(run.month),party:empFull(e),total:inr(c.net)})}
 if(kind==='gatepass'){const d=rec,rgp=d.type===GP_TYPES[1],sup=d.vendor?get('suppliers',d.vendor):null,req=get('employees',d.reqBy),who=req?empFull(req):'';
  o.tables.items={rows:(d.lines||[]).map((l,i)=>({sr:i+1,desc:l.desc,code:l.item,hsn:l.hsn,qty:q3(l.qty),uom:l.uom,value:l.value?fmt(l.value):'',returned:rgp?q3(n(l.returned)):''}))};
  const sg=[['Prepared by',d.createdBy?nameOf(d.createdBy):''],['Requested by',who],['Approved by',d.approvedName||(d.approvedBy?nameOf(d.approvedBy):'')],['Security',''],['Receiver’s signature','']];
  Object.assign(o.html,{title:`${rgp?'RETURNABLE':'NON-RETURNABLE'} MATERIAL GATE PASS`,docinfo:kv([['Gate Pass No',d.no],['Date',fmtD(d.date)],['Purpose',d.purpose],['Expected return',rgp?fmtD(d.expReturn):''],['Ref',d.refDoc]]),
   party:`<b>${d.vendor?'Vendor':'Party'}</b><div>${esc(gpParty(d))}</div><div>${nl(d.partyAddr||sup?.address)}</div><div>GSTIN: ${esc(d.partyGstin||sup?.gstin||'—')}</div><div>${esc(d.contact||'')}</div>`,
   transport:kv([['Requested by',who],['Transport',d.transport],['Vehicle',d.vehicle],['Driver / carrier',d.driver],['E-way bill',d.ewb]]),remarks:d.remarks?'Remarks: '+nl(d.remarks):'',
   sign:`<div style="display:flex;text-align:center">${sg.map(([a,b])=>`<div style="flex:1;padding-top:36px">${a}<br><b>${esc(b)}</b></div>`).join('')}</div>`});
  Object.assign(o.fields,{no:d.no,date:fmtD(d.date),party:gpParty(d),total:''})}
 if(kind==='letter'){const d=rec,off=d.type==='Offer Letter',e=off?(get('candidates',d.cand)||{}):(get('employees',d.emp)||{}),who=(off?e.name:empFull(e))||'';
  Object.assign(o.html,{refdate:`<div>Ref: ${esc(d.id)}<span style="float:right">Date: ${esc(fmtD(d.date))}</span></div>`,address:d.type==='Experience Letter'?'':`<b>${esc(who)}</b>${!off&&e.code?' ('+esc(e.code)+')':''}<br>${nl(e.address||e.permAddress)}`,
   body:`<div style="white-space:pre-wrap">${esc(d.body||letterText(d))}</div>`,sign:sign('Authorised Signatory<br>Human Resources'),accept:['Offer Letter','Appointment Letter'].includes(d.type)?'Accepted by: ____________________ &nbsp; Date: __________':''});
  Object.assign(o.fields,{no:d.id,date:fmtD(d.date),party:who,total:''})}
 return o}
// saved settings merged with the block list, so every block is always listed once
function lyCfg(kind,saved){const def=LY[kind],s=saved||{},known=new Map(def.blocks.map(([id,label,w,align,show])=>[id,{id,label,w:w||'full',align:align||'left',size:'',show:show!==false}]));
 const blocks=[];for(const b of s.blocks||[]){if(String(b.id).startsWith('text-'))blocks.push({...b,label:'My text'});else if(known.has(b.id)){blocks.push({...known.get(b.id),...b,label:known.get(b.id).label});known.delete(b.id)}}
 blocks.push(...[...known.values()]);
 for(const b of blocks){const dc=def.cols[b.id];if(!dc)continue;const left=new Map(dc.map(c=>[c.id,c])),cols=[];for(const c of b.cols||[])if(left.has(c.id)){cols.push({...left.get(c.id),...c});left.delete(c.id)}
  cols.push(...[...left.values()].map(c=>({...c,show:!(kind==='invoice'&&c.id==='code'||kind==='gatepass'&&c.id==='code')})));b.cols=cols}
 return {on:!!s.on,boxed:s.boxed!==false,blocks}}
const lyOn=kind=>!!PRINT.layouts?.[kind]?.on;
function layoutHTML(kind,rec,saved){const cfg=lyCfg(kind,saved||PRINT.layouts?.[kind]),o=lyData(kind,rec);
 const fill=t=>nl(t).replace(/\{\{\s*(\w+)\s*\}\}/g,(m,k)=>k in o.fields?esc(o.fields[k]):m);
 const table=b=>{const t=o.tables[b.id],cols=b.cols.filter(c=>c.show!==false);if(!t||!cols.length)return '';const cl=c=>c.num?' class="r"':'';
  return `<table><thead><tr>${cols.map(c=>`<th${cl(c)}>${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r=>`<tr>${cols.map(c=>`<td${cl(c)}>${esc(r[c.id]??'')}</td>`).join('')}</tr>`).join('')}</tbody>${t.foot?`<tfoot><tr>${cols.map((c,i)=>`<td${cl(c)}><b>${esc(t.foot[c.id]??(i?'':'Total'))}</b></td>`).join('')}</tr></tfoot>`:''}</table>`};
 const parts=[];for(const b of cfg.blocks){if(!b.show)continue;const inner=b.id.startsWith('text-')?fill(b.text||''):o.tables[b.id]?table(b):o.html[b.id];if(!inner)continue;
  const size=n(b.size),align=['left','center','right'].includes(b.align)?b.align:'left';
  parts.push({half:b.w==='half',html:`<div class="bk bk-${b.id.replace(/\W/g,'')}${b.id==='title'&&kind!=='payslip'?' t':''}${o.tables[b.id]?' tb':''}" style="text-align:${align}${size?`;font-size:${size}px`:''}">${inner}</div>`})}
 let body='';for(let i=0;i<parts.length;i++){if(parts[i].half){const two=parts[i+1]?.half;body+=`<div class="row">${parts[i].html}${two?parts[i+1].html:'<div style="flex:1"></div>'}</div>`;if(two)i++}else body+=parts[i].html}
 return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(o.fields.no)}</title><style>body{font:13px/1.45 'Segoe UI',system-ui,sans-serif;color:#111;margin:24px}h1{font-size:18px;margin:0}h2{font-size:16px;margin:0}
 .row{display:flex;gap:${cfg.boxed?0:12}px;align-items:stretch}.row>div{flex:1;min-width:0}.bk{padding:8px 10px;${cfg.boxed?'border:1px solid #333;margin:-1px 0 0 0':'margin-bottom:8px'}}.row>.bk+.bk{${cfg.boxed?'margin-left:-1px':''}}.bk.tb{padding:0;${cfg.boxed?'':'border:0'}}
 .t{font-weight:bold;letter-spacing:.08em;font-size:15px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #333;padding:5px 6px;text-align:left;vertical-align:top}th{background:#eee;font-size:.85em;text-transform:uppercase}th.r,td.r{text-align:right}</style></head><body>${body}</body></html>`}
/* ----- sample / latest record for the preview ----- */
function lyPreview(kind,cfg){let rec;
 if(kind==='invoice')rec=list('sinv').at(-1)||{no:'SAMPLE-001',date:today(),pos:company.state||'Gujarat',lines:[{item:'Sample item',hsn:'0000',qty:10,rate:100,gst:18}]};
 if(kind==='gatepass')rec=list('gatepasses').at(-1)||{no:'SAMPLE-001',date:today(),purpose:'Sample',lines:[{desc:'Sample item',qty:2,uom:'NOS',value:500}]};
 if(kind==='letter')rec=list('letters').at(-1)||{id:'SAMPLE-001',type:'Appointment Letter',date:today(),body:'Dear Employee,\n\nThis is a sample letter.'};
 if(kind==='payslip'){const run=list('payruns').filter(r=>r.lines?.length).at(-1);rec=run?{run,l:run.lines[0]}:{run:{month:today().slice(0,7)},l:{emp:'SAMPLE',days:30,paid:30,gross:30000,basic:15000,hra:7500,special:7500,pfOn:true,ptOn:true,canteen:500}}}
 return layoutHTML(kind,rec,cfg)}
/* ----- designer panel ----- */
const lyDraft=()=>{pdDraft.layouts=pdDraft.layouts||{};return pdDraft.layouts[pdKind]=lyCfg(pdKind,pdDraft.layouts[pdKind])};
function designerHTML(p,ro){const dis=ro?'disabled':'',pick=`<select id="pdkind" aria-label="Document">${PD_KINDS.map(([k,t])=>`<option value="${k}" ${k===pdKind?'selected':''}>${t}</option>`).join('')}</select>`;
 const head=`<h2>Block designer<span class="sp"></span>${pick}</h2>`;
 if(!LY[pdKind])return `<section class="tab">${head}<p style="padding:16px" class="muted">Reports keep their table layout. Use the header, colour and paper settings above for them.</p></section>`;
 const cfg=lyCfg(pdKind,p.layouts?.[pdKind]),def=LY[pdKind];
 const chk=(attr,on,text)=>`<label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" ${attr} ${on?'checked':''} ${dis} style="width:18px;height:18px">${text}</label>`;
 const sel=(attr,label,val,o)=>`<select ${attr} aria-label="${label}" ${dis}>${o.map(([v,t])=>`<option value="${v}" ${String(val)===v?'selected':''}>${t}</option>`).join('')}</select>`;
 const mv=(attr,i,len)=>`<button class="btn sm" ${attr} data-dir="-1" ${i===0||ro?'disabled':''} aria-label="Move up">↑</button> <button class="btn sm" ${attr} data-dir="1" ${i===len-1||ro?'disabled':''} aria-label="Move down">↓</button>`;
 const row='display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 16px;border-top:1px solid #ddd';
 const missing=[...(def.need||[]).filter(id=>!cfg.blocks.find(b=>b.id===id)?.show),...(def.needCols||[]).filter(id=>cfg.blocks.find(b=>b.id==='items')?.cols.find(c=>c.id===id)?.show===false).map(id=>id+' column')];
 return `<section class="tab">${head}<div style="${row}">${chk('data-ly="on"',cfg.on,'<b>Use my own layout for this document</b>')}${chk('data-ly="boxed"',cfg.boxed,'Boxes / borders')}<span class="sp" style="flex:1"></span>${ro?'':'<button class="btn sm" data-lyact="addtext">+ Add my text</button><button class="btn sm" data-lyact="reset">Reset this layout</button>'}</div>
 ${cfg.on&&missing.length?`<div class="note">A GST tax invoice normally has to show these, which are hidden now: <b>${esc(missing.join(', '))}</b>. Please check with your accountant.</div>`:''}
 ${cfg.blocks.map((b,i)=>`<div style="${row}">${mv(`data-lyact="move" data-i="${i}"`,i,cfg.blocks.length)}<span style="min-width:190px">${chk(`data-lyb="show" data-i="${i}"`,b.show,esc(b.label))}</span>
  ${sel(`data-lyb="w" data-i="${i}"`,'Width',b.w,[['full','Full width'],['half','Half (side by side)']])}${sel(`data-lyb="align" data-i="${i}"`,'Alignment',b.align,[['left','Left'],['center','Centre'],['right','Right']])}${sel(`data-lyb="size" data-i="${i}"`,'Text size',b.size,[['','Normal size'],['11','Small'],['16','Large'],['20','Very large']])}
  ${b.id.startsWith('text-')?`${ro?'':`<button class="btn sm" data-lyact="del" data-i="${i}">Delete</button>`}<textarea data-lyb="text" data-i="${i}" rows="2" style="flex-basis:100%" placeholder="Your text. You can use {{company}} {{no}} {{date}} {{party}} {{total}}" ${dis}>${esc(b.text||'')}</textarea>`:''}
  ${b.cols?`<details style="flex-basis:100%" data-lyopen="${b.id}" ${lyOpen.has(pdKind+b.id)?'open':''}><summary>Columns: show, rename, reorder</summary>${b.cols.map((c,j)=>`<div style="display:flex;gap:8px;align-items:center;padding:4px 0">${mv(`data-lyact="cmove" data-i="${i}" data-j="${j}"`,j,b.cols.length)}${chk(`data-lyc="show" data-i="${i}" data-j="${j}"`,c.show!==false,'')}<input type="text" data-lyc="label" data-i="${i}" data-j="${j}" value="${esc(c.label)}" aria-label="Column heading" ${dis}></div>`).join('')}</details>`:''}</div>`).join('')}</section>`}
const lyOpen=new Set();
document.addEventListener('toggle',e=>{const id=e.target.dataset?.lyopen;if(id)e.target.open?lyOpen.add(pdKind+id):lyOpen.delete(pdKind+id)},true);
function lyChange(e){const t=e.target;if(st.view!=='printdesign'||!pdDraft||!(t.dataset.ly||t.dataset.lyb||t.dataset.lyc))return;const cfg=lyDraft(),val=t.type==='checkbox'?t.checked:t.value;
 if(t.dataset.ly)cfg[t.dataset.ly]=val;else if(t.dataset.lyb)cfg.blocks[+t.dataset.i][t.dataset.lyb]=val;else cfg.blocks[+t.dataset.i].cols[+t.dataset.j][t.dataset.lyc]=val;
 pdDirty=true;if(t.type==='checkbox'&&e.type==='change')render();else pdRefresh()}
document.addEventListener('input',lyChange);document.addEventListener('change',lyChange);
document.addEventListener('click',e=>{const b=e.target.closest('[data-lyact]');if(!b||st.view!=='printdesign')return;e.preventDefault();const a=b.dataset.lyact,i=+b.dataset.i,cfg=lyDraft();
 const swap=(arr,x,y)=>{if(y>=0&&y<arr.length)[arr[x],arr[y]]=[arr[y],arr[x]]};
 if(a==='move')swap(cfg.blocks,i,i+ +b.dataset.dir);if(a==='cmove')swap(cfg.blocks[i].cols,+b.dataset.j,+b.dataset.j+ +b.dataset.dir);
 if(a==='addtext')cfg.blocks.push({id:'text-'+Date.now(),label:'My text',w:'full',align:'left',size:'',show:true,text:''});if(a==='del')cfg.blocks.splice(i,1);
 if(a==='reset')delete pdDraft.layouts[pdKind];pdDirty=true;render()});

