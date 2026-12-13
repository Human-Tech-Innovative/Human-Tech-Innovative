/* ---- Transaction documents (GRN, MTN, MIN, PO ...): sample template, uploaded HTML template, placeholders ----
   Admin uploads an HTML template for a document type in Setup → Print Design. When a template is set, Print uses it
   for that document type; otherwise the standard layout is used with that type's own header, footer, paper and notes. */
const txLineCols=v=>(ENT[v]?.lines||[]).filter(f=>!['scode','avail'].includes(f.k));
const txHdrFields=v=>(ENT[v]?.fields||[]).filter(f=>!TX_SKIP.includes(f.k)&&f.t!=='lines'&&!f.calc);
// preview data: latest real document of that type, or a sample when none exists yet
function txSampleDoc(v){const rec=list(v).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))[0];
 return rec||{no:'SAMPLE-0001',date:today(),status:'Posted',remarks:'Sample remarks',lines:[{item:'',qty:10,rate:100},{item:'',qty:5,rate:40}]}}

// Fills a template. {{key}} = value; {{#lines}}…{{/lines}} repeats the row for each line.
function txTemplate(tpl,v,d){
 const E=ENT[v]||{},co=company||{},cols=txLineCols(v),lines=(d.lines||[]).filter(l=>l.item||l.desc||n(l.qty));
 const V={title:esc(TXPRINT[v]||E.one||'Document'),no:esc(d.no||''),date:esc(fmtD(d.date)),status:esc(d.status||''),remarks:nl(d.remarks||d.purpose||''),
  'company.name':esc(co.legal||co.name||''),'company.address':nl(co.address||''),'company.gstin':esc(co.gstin||''),'company.pan':esc(co.pan||''),
  'company.phone':esc(co.phone||''),'company.email':esc(co.email||''),
  'company.logo':co.logo?`<img src="${esc(co.logo)}" alt="" style="max-height:64px;max-width:150px">`:'',
  createdBy:esc(d.createdBy?nameOf(d.createdBy):''),approvedBy:esc(d.approvedName||(d.approvedBy?nameOf(d.approvedBy):''))};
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
  Object.assign(lv,{sr:String(i+1),item:esc(l.item||''),itemName:esc(it.name||l.desc||''),uom:esc(it.uom||l.uom||''),amount:fmt(amt,2)});
  return inner.replace(/\{\{\s*([\w.]+)\s*\}\}/g,(_,k)=>lv[k]??'')}).join('');
 let out=tpl.replace(/\{\{#lines\}\}([\s\S]*?)\{\{\/lines\}\}/g,(_,inner)=>rows(inner));
 Object.assign(V,{totalQty:q3(tQty),totalAmount:fmt(tAmt,2),amountWords:tAmt>0?esc(words(tAmt)):''});
 out=out.replace(/\{\{\s*([\w.]+)\s*\}\}/g,(_,k)=>V[k]??'');
 if(!/<html/i.test(out))out=`<!doctype html><html><head><meta charset="utf-8"><title>${V.title} ${V.no}</title></head><body>${out}</body></html>`;
 return out}

// Starter template for a document type: download, edit in any HTML editor, upload again
function txSampleTemplate(v){const E=ENT[v]||{},lc=txLineCols(v);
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

function pdTplHTML(p,ro){if(!TX_KIND_SET.has(pdKind))return '';const tpl=p.templates?.[pdKind];
 const hk=txHdrFields(pdKind).map(f=>`{{${f.k}}}`).join(' '),lk=txLineCols(pdKind).map(f=>`{{${f.k}}}`).join(' ');
 return `<section class="tab"><h2>Document template (optional)</h2><div style="padding:16px;display:grid;gap:10px">
 <p class="muted" style="margin:0">Without a template, this document prints in the standard layout with the header, footer, notes and paper set above. To use your own format, download the sample, edit it in any HTML editor, and upload it here. Save design to keep it.</p>
 <div class="pane" style="flex-wrap:wrap"><button class="btn" data-act="pdtplsample">Download sample template</button>${ro?'':'<input type="file" id="pdtpl" accept=".html,text/html" style="max-width:260px">'}${tpl&&!ro?'<button class="btn" data-act="pdtpldel">Remove template</button>':''}<span class="muted">${tpl?'Your template is in use':'Standard layout in use'}</span></div>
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
 if(b.dataset.act==='pdtplsample'){saveFile(pdKind+'_template.html',txSampleTemplate(pdKind));return}
 if(pdDraft.templates)delete pdDraft.templates[pdKind];pdDirty=true;pdRefresh();render();
 toast('Template removed. Click Save design to keep this.')});
