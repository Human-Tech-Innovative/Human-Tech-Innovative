/* ---------- print design: the company's own look for every printout / PDF (Setup → Print Design) ---------- */
let PRINT={},pdDraft=null,pdDirty=false,pdKind='invoice';
// transaction documents get their own print design (header, footer, paper, notes) and an optional HTML template
const TX_PD_KINDS=[['pos','Purchase Order'],['prs','Purchase Requisition'],['grns','Goods Receipt (GRN)'],['mtns','Material Transfer Note'],['mins','Material Issue Note'],['mrets','Material Return Note'],['mrs','Material Request Note'],['journals','Stock Journal Voucher'],['qcs','QC Inspection Report'],['dispatches','Dispatch Note'],['rgprets','RGP Return Note']];
const TX_KIND_SET=new Set(TX_PD_KINDS.map(x=>x[0]));
const PD_KINDS=[['invoice','Tax Invoice'],['gatepass','Material Gate Pass'],['payslip','Salary Slip'],['letter','HR Letters'],['report','Reports / Lists'],...TX_PD_KINDS];
const PD_FONTS={'':'Keep current font',Arial:'Arial, Helvetica, sans-serif',Calibri:'Calibri, Carlito, sans-serif','Times New Roman':'"Times New Roman", Times, serif',Georgia:'Georgia, serif',Verdana:'Verdana, sans-serif'};
const PD_DEF={useColor:false,color:'#1b6f72',font:'',size:'',paper:'A4',orient:'portrait',reportOrient:'landscape',margin:10,header:'standard',letterhead:'',space:35,footer:'',watermark:'',notes:{},css:''};
const pdGet=p=>({...PD_DEF,...p,notes:{...(p?.notes||{})},layouts:clone(p?.layouts||{})});
// adds the company's design to a finished print page
function applyPrint(html,kind,design){const p=pdGet(design||PRINT),col=/^#[0-9a-f]{6}$/i.test(p.color)?p.color:PD_DEF.color,size=n(p.size),land=(kind==='report'?p.reportOrient:p.orient)==='landscape';
 let css=`@page{size:${['A4','A5','Letter','Legal'].includes(p.paper)?p.paper:'A4'} ${land?'landscape':'portrait'};margin:${Math.min(40,Math.max(0,n(p.margin)))}mm}
 *{-webkit-print-color-adjust:exact;print-color-adjust:exact}@media print{body{margin:0!important}}
 .pd-head img{width:100%;display:block;margin-bottom:8px}.pd-foot{margin-top:14px;border-top:1px solid #999;padding-top:6px;font-size:11px;text-align:center;white-space:pre-wrap}.pd-note{margin-top:12px;font-size:12px;white-space:pre-wrap}
 .pd-wm{position:fixed;top:45%;left:0;right:0;text-align:center;font-size:72px;font-weight:bold;color:#000;opacity:.08;transform:rotate(-30deg);pointer-events:none;z-index:9}`;
 if(PD_FONTS[p.font]&&p.font)css+=`body{font-family:${PD_FONTS[p.font]}!important}`;
 if(size>=8&&size<=18)css+=`body,td,th{font-size:${size}px!important}`;
 if(p.useColor)css+=`h1,h2{color:${col}!important}th{background:${col}!important;color:#fff!important}.t{background:${col};color:#fff;border-color:${col}!important}.lh{border-bottom-color:${col}!important}.pd-foot{border-top-color:${col}}`;
 let top='';const img=/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p.letterhead)?p.letterhead:'';
 if(p.header==='letterhead'&&img){top=`<div class="pd-head"><img src="${img}" alt=""></div>`;css+='.lh{display:none!important}'}
 else if(p.header==='preprinted'){top=`<div style="height:${Math.min(120,Math.max(0,n(p.space)))}mm"></div>`;css+='.lh{display:none!important}'}
 const note=p.notes[kind],end=(note?`<div class="pd-note">${esc(note)}</div>`:'')+(p.footer&&p.header!=='preprinted'?`<div class="pd-foot">${esc(p.footer)}</div>`:'');
 css+=String(p.css||'').replace(/</g,'');
 const wm=p.watermark?`<div class="pd-wm">${esc(p.watermark)}</div>`:'';
 return html.replace('</head>',()=>`<style>${css}</style></head>`).replace('<body>',()=>'<body>'+wm+top).replace('</body>',()=>end+'</body>')}
function pdSample(kind){const co=company,name=esc(co.legal||co.name||'Your Company'),title=PD_KINDS.find(k=>k[0]===kind)[1];
 const head=kind==='letter'?`<div class="lh" style="border-bottom:2px solid #1b6f72;padding-bottom:8px;margin-bottom:16px"><h1>${name}</h1><div>${esc(co.address||'Company address')}</div></div>`:`<div class="t" style="text-align:center;font-weight:bold;border:1px solid #333;padding:6px">${esc(title.toUpperCase())}</div><h1 style="font-size:18px">${name}</h1><div>${esc(co.address||'Company address')}</div>`;
 const body=kind==='letter'?'<p>Date: 01 Apr</p><p>Dear Employee,</p><p>This is a sample letter to show your design.</p><p>For the company<br><br>Authorised Signatory</p>':'<table style="width:100%;border-collapse:collapse;margin-top:12px"><thead><tr><th>#</th><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody><tr><td>1</td><td>Sample item A</td><td>10</td><td>100.00</td><td>1,000.00</td></tr><tr><td>2</td><td>Sample item B</td><td>5</td><td>40.00</td><td>200.00</td></tr></tbody></table>';
 return `<!doctype html><html><head><meta charset="utf-8"><style>body{font:13px/1.45 'Segoe UI',system-ui,sans-serif;color:#111;background:#fff;margin:24px}h1{margin:8px 0 2px}th,td{border:1px solid #333;padding:5px 6px;text-align:left}th{background:#eee}</style></head><body>${head}${body}</body></html>`}
function printDesignHTML(){if(!pdDirty||!pdDraft)pdDraft=pdGet(clone(PRINT));const p=pdDraft,ro=!isAdmin(),dis=ro?'disabled':'';
 const fld=(l,h,w)=>`<label style="display:flex;flex-direction:column;gap:4px${w?';grid-column:1/-1':''}"><span class="muted">${l}</span>${h}</label>`;
 const sel=(k,o)=>`<select data-pd="${k}" aria-label="${k}" ${dis}>${o.map(([v,t])=>`<option value="${esc(v)}" ${String(p[k])===v?'selected':''}>${esc(t)}</option>`).join('')}</select>`;
 const inp=(k,type,extra='')=>`<input type="${type}" data-pd="${k}" value="${esc(p[k])}" ${extra} ${dis}>`;
 const grid='display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;padding:16px';
 return `<div class="head"><div><div class="crumb">Setup</div><h1>Print Design</h1></div></div>
 ${ro?'<div class="note">Only an Admin can change the print design.</div>':'<div class="pane"><button class="btn pri" data-act="pdsave">Save design</button><span class="sep"></span><button class="btn" data-act="pdreset">Back to standard design</button></div>'}
 <section class="tab"><h2>Header &amp; footer</h2><div style="${grid}">
  ${fld('Header',sel('header',[['standard','Standard (company profile + logo)'],['letterhead','Our letterhead image'],['preprinted','Pre-printed paper (leave space)']]))}
  ${fld('Letterhead image (full width)',`<input type="file" id="pdlh" accept="image/png,image/jpeg" ${dis}>${p.letterhead&&!ro?'<button class="btn sm" data-act="pdlhdel">Remove image</button>':''}`)}
  ${fld('Space for pre-printed header (mm)',inp('space','number','min="0" max="120"'))}
  ${fld('Footer text',`<textarea data-pd="footer" rows="2" ${dis}>${esc(p.footer)}</textarea>`,1)}</div></section>
 <section class="tab"><h2>Look &amp; paper</h2><div style="${grid}">
  ${fld('Use company colour',`<input type="checkbox" data-pd="useColor" ${p.useColor?'checked':''} ${dis} style="width:20px;height:20px">`)}
  ${fld('Company colour',inp('color','color'))}
  ${fld('Font',sel('font',Object.keys(PD_FONTS).map(k=>[k,k||'Keep current font'])))}
  ${fld('Text size',sel('size',[['','Keep current size'],...[10,11,12,13,14,15].map(x=>[String(x),x+' px'])]))}
  ${fld('Paper',sel('paper',['A4','A5','Letter','Legal'].map(x=>[x,x])))}
  ${fld('Documents',sel('orient',[['portrait','Portrait'],['landscape','Landscape']]))}
  ${fld('Reports',sel('reportOrient',[['portrait','Portrait'],['landscape','Landscape']]))}
  ${fld('Page margin (mm)',inp('margin','number','min="0" max="40"'))}
  ${fld('Watermark text (blank = none)',inp('watermark','text'))}</div></section>
 <section class="tab"><h2>Terms / note at the bottom</h2><div style="${grid}">${PD_KINDS.map(([k,t])=>fld(t,`<textarea data-pdn="${k}" rows="3" ${dis}>${esc(p.notes[k]||'')}</textarea>`)).join('')}
  ${fld('Advanced: extra CSS (optional)',`<textarea data-pd="css" rows="3" ${dis} placeholder="h1{font-size:24px}">${esc(p.css)}</textarea>`,1)}</div></section>
 ${pdTplHTML(p,ro)}${designerHTML(p,ro)}
 <section class="tab"><h2>Preview</h2>
 <iframe id="pdprev" title="Print preview" sandbox="" style="width:100%;height:620px;border:0;background:#fff" srcdoc="${esc(pdPage(p))}"></iframe></section>`}
const pdPage=p=>{const tpl=p.templates?.[pdKind];if(tpl&&pdKind==='report')return applyPrint(rptTemplate(tpl,rptSampleData()),pdKind,p);const dtpl=tpl||TX_DEFAULT_TPL[pdKind];if(dtpl&&TX_KIND_SET.has(pdKind))return applyPrint(txTemplate(dtpl,pdKind,txSampleDoc(pdKind)),pdKind,p);return applyPrint(LY[pdKind]&&p.layouts?.[pdKind]?.on?lyPreview(pdKind,p.layouts[pdKind]):pdSample(pdKind),pdKind,p)};
const pdRefresh=()=>{const f=$('#pdprev');if(f)f.srcdoc=pdPage(pdDraft)};
function pdInput(e){const t=e.target;if(st.view!=='printdesign'||!pdDraft)return;
 if(t.id==='pdkind'){if(pdKind!==t.value){pdKind=t.value;render()}return}
 if(t.dataset.pd)pdDraft[t.dataset.pd]=t.type==='checkbox'?t.checked:t.value;else if(t.dataset.pdn)pdDraft.notes[t.dataset.pdn]=t.value;else return;
 pdDirty=true;pdRefresh()}
document.addEventListener('input',pdInput);document.addEventListener('change',pdInput);
document.addEventListener('change',e=>{if(e.target.id!=='pdlh')return;const f=e.target.files[0];if(!f)return;const img=new Image(),url=URL.createObjectURL(f);
 img.onerror=()=>toast('Could not read that image. Use PNG or JPG.',1);
 img.onload=()=>{const k=Math.min(1,1600/img.width),cv=document.createElement('canvas');cv.width=Math.round(img.width*k);cv.height=Math.round(img.height*k);const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.drawImage(img,0,0,cv.width,cv.height);URL.revokeObjectURL(url);
  const data=cv.toDataURL('image/jpeg',.88);if(data.length>900000){toast('That image is too large. Use a smaller one.',1);return}pdDraft.letterhead=data;pdDraft.header='letterhead';pdDirty=true;render()};img.src=url});
document.addEventListener('click',async e=>{const a=e.target.closest('[data-act]')?.dataset.act;if(!a)return;
 if(a==='pdsave'){try{await API.j('PUT','/api/docs/settings/print',pdDraft);PRINT=clone(pdDraft);pdDirty=false;toast('Print design saved');render()}catch(x){wErr(x)}}
 if(a==='pdreset'){pdDraft=pdGet({});pdDirty=true;render();toast('Standard design restored. Click Save design to keep it.')}
 if(a==='pdlhdel'){pdDraft.letterhead='';pdDraft.header='standard';pdDirty=true;render()}
 if(a==='repprint')printReport()});
// any list / report on screen → Print / PDF with the same design
function printReport(){const rtpl=PRINT.templates?.report;if(rtpl&&$('#view table')){const dd=rptData();printDoc(rptTemplate(rtpl,dd),dd.title.replace(/[^\w-]+/g,'_')+'.html','report');return}
 const V0=$('#view'),title=V0.querySelector('h1')?.textContent||'Report';
 const tables=[...V0.querySelectorAll('table')].map(t=>{const c=t.cloneNode(true);c.querySelectorAll('button,.xbtn,input[type=checkbox]').forEach(x=>x.remove());c.querySelectorAll('input,select,textarea').forEach(x=>x.replaceWith(x.value||''));c.querySelectorAll('[style],[class]').forEach(x=>{if(!x.matches('.num,.n'))x.removeAttribute('class');x.removeAttribute('style')});c.removeAttribute('class');c.removeAttribute('style');return c.outerHTML});
 if(!tables.length){toast('Nothing to print on this page.',1);return}const co=company;
 printDoc(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font:11px/1.4 'Segoe UI',system-ui,sans-serif;color:#111;margin:20px}h1{font-size:17px;margin:0}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #666;padding:4px 5px;text-align:left;vertical-align:top}th{background:#eee}thead{display:table-header-group}tr{page-break-inside:avoid}.num,.n{text-align:right}svg{width:12px;height:12px}</style></head><body>
 <div class="lh"><h1>${esc(co.legal||co.name||'')}</h1><div>${esc(co.address||'').replace(/\n/g,', ')}</div></div><h2>${esc(title)}</h2><div>Printed on ${esc(fmtD(today()))} · Filters: ${esc(reportFilterText())}</div>${tables.join('')}</body></html>`,title.replace(/[^\w-]+/g,'_')+'.html','report')}

