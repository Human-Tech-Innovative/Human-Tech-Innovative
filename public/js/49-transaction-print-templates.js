/* ---- Transaction documents (GRN, MTN, MIN, PO ...): sample template, uploaded HTML template, placeholders ----
   Admin uploads an HTML template for a document type in Setup → Print Design. When a template is set, Print uses it
   for that document type; otherwise the standard layout is used with that type's own header, footer, paper and notes. */
const txLineCols=v=>(ENT[v]?.lines||[]).filter(f=>!['scode','avail'].includes(f.k));
const txHdrFields=v=>(ENT[v]?.fields||[]).filter(f=>!TX_SKIP.includes(f.k)&&f.t!=='lines'&&!f.calc);
// preview data: latest real document of that type, or a sample when none exists yet
function txSampleDoc(v){const rec=list(v).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))[0];
 return rec||{no:'SAMPLE-0001',date:today(),status:'Posted',remarks:'Sample remarks',lines:[{item:'',qty:10,rate:100},{item:'',qty:5,rate:40}]}}

// Built-in layouts used when no template has been uploaded for a document type
const TX_DEFAULT_TPL={grns:`<!doctype html>
<html><head><meta charset="utf-8"><title>GRN {{no}}</title>
<style>body{font:11.5px/1.35 Arial,Helvetica,sans-serif;color:#000;margin:14px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #000;padding:3px 5px;vertical-align:top}
.lb{font-weight:bold;white-space:nowrap}.ttl{text-align:center;font-weight:bold;font-size:12.5px;padding:5px}.c{text-align:center}.r{text-align:right}.sm{font-size:10px}</style>
</head><body>
<table>
<tr><td rowspan="3" class="c" style="width:18%">{{company.logo}}</td>
<td rowspan="3" class="c" style="width:46%"><b style="font-size:14px">{{company.name}}</b><div>{{company.address}}</div><div>GSTIN: {{company.gstin}}</div></td>
<td class="lb">Document Format No.</td><td></td></tr>
<tr><td class="lb">Issue No./Date</td><td></td></tr>
<tr><td class="lb">Rev. No./Date</td><td></td></tr>
<tr><td colspan="6" class="ttl">GOODS / SERVICES RECEIPT / INWARD NOTE ( GRN NOTE )</td></tr>
<tr><td class="lb">Receipt Date</td><td>{{date}}</td><td class="lb">Supplier Code</td><td>{{supplier.code}}</td><td class="lb">Invoice / DC No.</td><td>{{invNo}}</td></tr>
<tr><td class="lb">Purchase Ref No. (PO / Indent)</td><td>{{po.code}}</td><td class="lb">Supplier Name</td><td>{{supplier.name}}</td><td class="lb">Invoice Date</td><td>{{invDate}}</td></tr>
<tr><td class="lb">GRN Number</td><td>{{no}}</td><td class="lb">Supplier GSTIN</td><td>{{supplier.gstin}}</td><td class="lb">Store Name</td><td>{{wh.name}}</td></tr>
<tr><td class="lb">Gate Entry Details</td><td colspan="3">{{gp}}</td><td class="lb">BOE Number</td><td>{{boe.no}}</td></tr>
<tr><td class="lb">BOE Type</td><td>{{boe.type}}</td><td class="lb">Port of Import</td><td>{{boe.port}}</td><td class="lb">BOE Date</td><td>{{boe.date}}</td></tr>
<tr><td class="lb">Port Code</td><td>{{boe.portCode}}</td><td class="lb">Mode</td><td>{{boe.mode}}</td><td class="lb">Airway Bill / BOL No.</td><td>{{boe.bl}}</td></tr>
<tr><td class="lb">IGM No.</td><td>{{boe.igm}}</td><td class="lb">IGM Date</td><td>{{boe.igmDate}}</td><td class="lb">Airway Bill / BOL Date</td><td>{{boe.blDate}}</td></tr>
<tr><td colspan="6" class="c"><b>Item Details</b></td></tr>
</table>
<table>
<thead><tr><th style="width:6%">Sr. No.</th><th>Item Code &amp; Description</th><th style="width:7%">UOM</th><th style="width:11%" class="r">PO Quantity</th><th style="width:11%" class="r">Received Qty</th><th style="width:15%">Batch Number</th></tr></thead>
<tbody>{{#lines}}<tr><td class="c">{{sr}}</td><td><b>{{item}}</b> - {{itemName}}<div class="sm">EXP : {{exp}}</div></td><td>{{uom}}</td><td class="r">{{poQty}}</td><td class="r">{{qty}}</td><td>{{batch}}</td></tr>{{/lines}}</tbody>
</table>
<table>
<tr><td colspan="3"><b>Remarks :</b> {{remarks}}&nbsp;</td></tr>
<tr><th style="width:33%">Prepared By (Store Incharge)</th><th style="width:33%">Reviewed By (Purchase Team)</th><th>Approved By (Account Team)</th></tr>
<tr><td style="height:50px">{{createdBy}}<br>{{date}}</td><td></td><td>{{approvedBy}}</td></tr>
</table>
</body></html>`};

// Report layout: {{title}} {{company.name}} {{printed}} {{filters}} {{count}}; {{#head}}<th>{{h}}</th>{{/head}};
// {{#rows}}<tr>{{#cells}}<td>{{c}}</td>{{/cells}}</tr>{{/rows}} ({{i}} = row number); {{#foot}}<td>{{c}}</td>{{/foot}} for totals
const RPT_DEFAULT_TPL=`<!doctype html><html><head><meta charset="utf-8"><title>{{title}}</title>
<style>body{font:11px/1.4 Arial,sans-serif;color:#111;margin:18px}h1{font-size:17px;margin:0}table{width:100%;border-collapse:collapse;margin-top:10px}th,td{border:1px solid #666;padding:4px 5px;text-align:left;vertical-align:top}thead{display:table-header-group}th{background:#eee}tfoot td{font-weight:bold;background:#f6f6f6}</style>
</head><body><h1>{{company.name}}</h1><div>{{company.address}}</div><h2>{{title}}</h2>
<div>Printed on {{printed}} · {{count}} rows · Filters: {{filters}}</div>
<table><thead><tr>{{#head}}<th>{{h}}</th>{{/head}}</tr></thead>
<tbody>{{#rows}}<tr>{{#cells}}<td>{{c}}</td>{{/cells}}</tr>{{/rows}}</tbody>
<tfoot><tr>{{#foot}}<td>{{c}}</td>{{/foot}}</tr></tfoot></table></body></html>`;

// Filters shown on a report, taken from the screen's current filter state
function reportFilterText(){const parts=[];
 if(TXN_REG[st.view]){const s=txnSt();
  if(s.from||s.to)parts.push(`Date ${s.from?fmtD(s.from):'start'} to ${s.to?fmtD(s.to):'latest'}`);
  if(s.item.length)parts.push('Items: '+s.item.join(', '));
  if(s.sup.length)parts.push('Suppliers: '+s.sup.map(c=>supName(c)||c).join(', '));
  if(s.wh.length)parts.push('Warehouses: '+s.wh.map(c=>whName(c)||c).join(', '))}
 else if(st.view==='stock'&&st.month)parts.push('Month: '+monthName(st.month));
 if(!TXN_REG[st.view]&&Array.isArray(st.filt)&&st.filt.length)parts.push('Warehouses: '+st.filt.map(c=>whName(c)||c).join(', '));
 if(st.q)parts.push('Search: '+st.q);
 return parts.length?parts.join('  ·  '):'All records'}
// Data of the report on screen (first table), read from the page
function rptData(){const t=$('#view table');const cell=td=>td.textContent.replace(/\s+/g,' ').trim();
 const head=[...t.querySelectorAll('thead th')].map(cell);
 const rows=[...t.querySelectorAll('tbody tr')].filter(tr=>tr.children.length>1&&!tr.querySelector('td[colspan]')).map(tr=>[...tr.children].map(cell));
 const ft=t.querySelector('tfoot tr');const foot=ft?[...ft.children].map(cell):[];
 return {title:$('#view h1')?.textContent||'Report',head,rows,foot,filters:reportFilterText()}}
function rptSampleData(){return {title:'Sample report',head:['Item','Qty','Value (₹)'],rows:[['Sample item A','10','1,000.00'],['Sample item B','5','200.00']],foot:['Total','15','1,200.00'],filters:'Date 01-12-2026 to 13-12-2026'}}
function rptTemplate(tpl,data){const co=company||{};const V={title:esc(data.title||''),'company.name':esc(co.legal||co.name||''),'company.address':nl(co.address||''),printed:esc(fmtD(today())),filters:esc(data.filters||''),count:String((data.rows||[]).length)};
 let out=tpl.replace(/\{\{#head\}\}([\s\S]*?)\{\{\/head\}\}/g,(_,inner)=>(data.head||[]).map(h=>inner.replace(/\{\{\s*h\s*\}\}/g,esc(h))).join(''));
 out=out.replace(/\{\{#rows\}\}([\s\S]*?)\{\{\/rows\}\}/g,(_,inner)=>(data.rows||[]).map((r,i)=>inner.replace(/\{\{#cells\}\}([\s\S]*?)\{\{\/cells\}\}/g,(__,c)=>r.map(x=>c.replace(/\{\{\s*c\s*\}\}/g,esc(x))).join('')).replace(/\{\{\s*i\s*\}\}/g,String(i+1))).join(''));
 out=out.replace(/\{\{#foot\}\}([\s\S]*?)\{\{\/foot\}\}/g,(_,inner)=>(data.foot||[]).map(x=>inner.replace(/\{\{\s*c\s*\}\}/g,esc(x))).join(''));
 out=out.replace(/\{\{\s*([\w.]+)\s*\}\}/g,(_,k)=>V[k]??'');
 if(!/<html/i.test(out))out=`<!doctype html><html><head><meta charset="utf-8"><title>${V.title}</title></head><body>${out}</body></html>`;
 return out}

// Fills a template. {{key}} = value; {{#lines}}…{{/lines}} repeats the row for each line.
function txTemplate(tpl,v,d){
 const E=ENT[v]||{},co=company||{},cols=txLineCols(v),lines=(d.lines||[]).filter(l=>l.item||l.desc||n(l.qty));
 const V={title:esc(TXPRINT[v]||E.one||'Document'),no:esc(d.no||''),date:esc(fmtD(d.date)),status:esc(d.status||''),remarks:nl(d.remarks||d.purpose||''),
  'company.name':esc(co.legal||co.name||''),'company.address':nl(co.address||''),'company.gstin':esc(co.gstin||''),'company.pan':esc(co.pan||''),
  'company.phone':esc(co.phone||''),'company.email':esc(co.email||''),
  'company.logo':co.logo?`<img src="${esc(co.logo)}" alt="" style="max-height:64px;max-width:150px">`:'',
  createdBy:esc(d.createdBy?nameOf(d.createdBy):''),approvedBy:esc(d.approvedName||(d.approvedBy?nameOf(d.approvedBy):''))};
 for(const f of (E.fields||[]))if(f.t==='ref'&&f.r&&d[f.k]){const rec=get(f.r,d[f.k]);V[f.k+'.code']=esc(d[f.k]);V[f.k+'.name']=esc(rec?.name||'');V[f.k+'.gstin']=esc(rec?.gstin||'')}
 const bx=d.boe?get('boes',d.boe):null;
 if(bx)Object.assign(V,{'boe.no':esc(bx.boeNo||''),'boe.date':esc(fmtD(bx.boeDate)),'boe.type':esc(bx.boeType||''),'boe.port':esc(bx.port||''),'boe.portCode':esc(bx.portCode||''),'boe.mode':esc(bx.mode||''),'boe.bl':esc(bx.blNo||''),'boe.blDate':esc(fmtD(bx.blDate)),'boe.igm':esc(bx.igmNo||''),'boe.igmDate':esc(fmtD(bx.igmDate))});
 const partyF=(E.fields||[]).find(f=>f.t==='ref'&&['suppliers','customers'].includes(f.r)&&d[f.k]);
 const party=partyF?get(partyF.r,d[partyF.k]):null;
 if(party)Object.assign(V,{'party.name':esc(party.name||party.code||''),'party.address':nl(party.address||''),'party.gstin':esc(party.gstin||''),'party.state':esc(party.state||'')});
 for(const f of txHdrFields(v))if(!(f.k in V))V[f.k]=txVal(f,d[f.k]);
 const lineVal=(f,l)=>{const x=f.calc?(()=>{try{return f.calc(d,l)}catch(e){return ''}})():l[f.k];
  if(f.t==='num'||['qty','accepted','rejected','rate'].includes(f.k))return x===''||x==null?'':(f.k==='rate'?fmt(x,2):q3(x));
  if(f.t==='date')return esc(fmtD(x));if(f.t==='ref')return esc(txRefName(f,x)||x||'');return esc(x??'')};
 let tQty=0,tAmt=0;
 const rows=inner=>lines.map((l,i)=>{const it=get('items',l.item)||{},amt=n(l.qty)*n(l.rate);tQty+=n(l.qty);tAmt+=amt;
  const lv={};for(const f of cols)lv[f.k]=lineVal(f,l);
  const pl=d.po?(get('pos',d.po)?.lines||[]).find(x=>x.item===l.item):null;lv.poQty=pl?q3(pl.qty):'';
  Object.assign(lv,{sr:String(i+1),item:esc(l.item||''),itemName:esc(it.name||l.desc||''),uom:esc(it.uom||l.uom||''),amount:fmt(amt,2)});
  return inner.replace(/\{\{\s*([\w.]+)\s*\}\}/g,(_,k)=>lv[k]??'')}).join('');
 let out=tpl.replace(/\{\{#lines\}\}([\s\S]*?)\{\{\/lines\}\}/g,(_,inner)=>rows(inner));
 Object.assign(V,{totalQty:q3(tQty),totalAmount:fmt(tAmt,2),amountWords:tAmt>0?esc(words(tAmt)):''});
 out=out.replace(/\{\{\s*([\w.]+)\s*\}\}/g,(_,k)=>V[k]??'');
 if(!/<html/i.test(out))out=`<!doctype html><html><head><meta charset="utf-8"><title>${V.title} ${V.no}</title></head><body>${out}</body></html>`;
 return out}

// Starter template for a document type: download, edit in any HTML editor, upload again
function txSampleTemplate(v){if(TX_DEFAULT_TPL[v])return TX_DEFAULT_TPL[v];const E=ENT[v]||{},lc=txLineCols(v);
 const heads=lc.map(f=>`<th>${esc(f.l)}</th>`).join(''),cells=lc.map(f=>`<td>{{${f.k}}}</td>`).join('');
 return `<!doctype html>
<html><head><meta charset="utf-8"><title>{{title}} {{no}}</title>
<style>body{font:12px/1.45 Arial,sans-serif;color:#111;margin:18px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #444;padding:4px 6px;vertical-align:top}th{background:#f0f0f0;text-align:left}.c{text-align:center}</style>
</head><body>
<div class="c"><div>{{company.logo}}</div><h2 style="margin:4px 0">{{company.name}}</h2><div>{{company.address}}</div><div>GSTIN: {{company.gstin}}</div></div>
<h3 class="c">{{title}}</h3>
<table><tr><th>Document No.</th><td>{{no}}</td><th>Date</th><td>{{date}}</td></tr>
<tr><th>Party</th><td colspan="3">{{party.name}} {{party.address}}</td></tr></table>
<table style="margin-top:10px"><thead><tr><th>#</th><th>Item</th>${heads}</tr></thead>
<tbody>{{#lines}}<tr><td>{{sr}}</td><td><b>{{item}}</b> {{itemName}}</td>${cells}</tr>{{/lines}}</tbody></table>
<p><b>Total qty:</b> {{totalQty}} &nbsp; <b>Total amount:</b> {{totalAmount}}</p>
<p>{{amountWords}}</p>
<p><b>Remarks:</b> {{remarks}}</p>
<table style="margin-top:30px"><tr><td style="height:60px">Prepared by<br>{{createdBy}}</td><td>Checked by</td><td>Approved by<br>{{approvedBy}}</td></tr></table>
</body></html>`}

function pdTplHTML(p,ro){if(pdKind==='report')return rptTplHTML(p,ro);if(!TX_KIND_SET.has(pdKind))return '';const tpl=p.templates?.[pdKind];
 const label=tpl?'Your template is in use':(TX_DEFAULT_TPL[pdKind]?'Built-in layout in use':'Standard layout in use');
 const hk=txHdrFields(pdKind).map(f=>`{{${f.k}}}`).join(' '),lk=txLineCols(pdKind).map(f=>`{{${f.k}}}`).join(' ');
 return `<section class="tab"><h2>Document template (optional)</h2><div style="padding:16px;display:grid;gap:10px">
 <p class="muted" style="margin:0">Without a template, this document prints in the standard layout with the header, footer, notes and paper set above. To use your own format, download the sample, edit it in any HTML editor, and upload it here. Save design to keep it.</p>
 <div class="pane" style="flex-wrap:wrap"><button class="btn" data-act="pdtplsample">Download sample template</button>${ro?'':'<input type="file" id="pdtpl" accept=".html,text/html" style="max-width:260px">'}${tpl&&!ro?'<button class="btn" data-act="pdtpldel">Remove template</button>':''}<span class="muted">${label}</span></div>
 <p class="hint"><b>Placeholders:</b> {{title}} {{no}} {{date}} {{status}} {{remarks}} {{company.name}} {{company.address}} {{company.gstin}} {{company.pan}} {{company.phone}} {{company.email}} {{company.logo}} {{party.name}} {{party.address}} {{party.gstin}} {{party.state}} {{createdBy}} {{approvedBy}} {{totalQty}} {{totalAmount}} {{amountWords}}<br>
 <b>Header fields:</b> ${esc(hk)}<br><b>Line table:</b> put one row between {{#lines}} and {{/lines}}. Inside the row use {{sr}} {{item}} {{itemName}} {{uom}} {{amount}} and ${esc(lk)}</p></div></section>`}

document.addEventListener('change',e=>{const t=e.target;if(t.id!=='pdtpl'||!pdDraft)return;const f=t.files[0];if(!f)return;
 if(f.size>150e3){toast('Template is too large (max 150 KB).',1);t.value='';return}
 const rd=new FileReader();rd.onload=()=>{const txt=String(rd.result||'');
  if(!/<(html|body|table|div|p|h1|h2)\b/i.test(txt)){toast('This does not look like an HTML template.',1);return}
  pdDraft.templates={...(pdDraft.templates||{}),[pdKind]:txt};pdDirty=true;pdRefresh();render();
  toast('Template loaded. Click Save design to keep it.')};
 rd.readAsText(f)});

document.addEventListener('click',e=>{const b=e.target.closest?.('[data-act="pdtplsample"],[data-act="pdtpldel"]');if(!b||st.view!=='printdesign'||!pdDraft)return;e.preventDefault();
 if(b.dataset.act==='pdtplsample'){if(pdKind==='report')return;saveFile(pdKind+'_template.html',txSampleTemplate(pdKind));return}
 if(pdDraft.templates)delete pdDraft.templates[pdKind];pdDirty=true;pdRefresh();render();
 toast('Template removed. Click Save design to keep this.')});

function rptTplHTML(p,ro){const tpl=p.templates?.report;
 return `<section class="tab"><h2>Report layout (optional)</h2><div style="padding:16px;display:grid;gap:10px">
 <p class="muted" style="margin:0">Used by Export PDF on every report and register. Without a template the standard report layout is used, with the company header, the filters used on screen, and the table header repeated on each page. To use your own layout, download the sample, edit it, and upload it here.</p>
 <div class="pane" style="flex-wrap:wrap"><button class="btn" data-act="pdtplsample">Download sample template</button>${ro?'':'<input type="file" id="pdtpl" accept=".html,text/html" style="max-width:260px">'}${tpl&&!ro?'<button class="btn" data-act="pdtpldel">Remove template</button>':''}<span class="muted">${tpl?'Your template is in use':'Standard layout in use'}</span></div>
 <p class="hint"><b>Placeholders:</b> {{title}} {{company.name}} {{company.address}} {{printed}} {{filters}} {{count}}<br><b>Header row:</b> {{#head}}<th>{{h}}</th>{{/head}}<br><b>Data rows:</b> {{#rows}}<tr>{{#cells}}<td>{{c}}</td>{{/cells}}</tr>{{/rows}} ({{i}} = row number)<br><b>Totals row:</b> {{#foot}}<td>{{c}}</td>{{/foot}}</p></div></section>`}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-act="pdtplsample"]');if(!b||pdKind!=='report'||st.view!=='printdesign')return;e.preventDefault();saveFile('report_template.html',RPT_DEFAULT_TPL)});
