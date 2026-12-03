/* ---------- import / export ---------- */
const norm=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]/g,'');
function flatHeaders(c){return [...c.fields.filter(f=>f.t!=='h'&&f.t!=='photo').flatMap(f=>f.r==='employees'?[f.l,f.l+' Name']:[f.l]),...(c.lines||[]).map(f=>'Line - '+f.l)]}
function flatRows(v,recs){const c=ENT[v],out=[];
 for(const r of recs){const base={};for(const f of c.fields){if(f.t==='h'||f.t==='photo')continue;if(f.t==='multi'){base[f.l]=(r[f.k]||[]).join(', ');continue}base[f.l]=f.t==='bool'?(r[f.k]===true||(r[f.k]==null&&f.def!==false)?'Yes':'No'):f.t==='num'?(r[f.k]===''||r[f.k]==null?'':n(r[f.k])):(r[f.k]??(f.dv?f.dv(r):''));if(f.r==='employees')base[f.l+' Name']=empName(r[f.k])}
  if(c.lines&&(r.lines||[]).length)for(const l of r.lines){const o={...base};for(const f of c.lines)o['Line - '+f.l]=f.t==='num'||f.t==='ro'?(l[f.k]===''||l[f.k]==null?'':n(l[f.k])):(l[f.k]??'');out.push(o)}
  else out.push(base)}return out}
async function saveFile(name,data){const ext=name.split('.').pop();const type={csv:'text/csv',html:'text/html',json:'application/json',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}[ext]||'application/octet-stream';
 const b=data instanceof Blob?data:new Blob([data],{type});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);toast('Downloaded '+name)}
// Excel files are written with ExcelJS (loaded on first use): standard .xlsx that opens in every Excel version from 2007,
// with real drop-down lists. Reading uses SheetJS (also reads old .xls files).
let excelLib=null;
function loadExcel(){if(window.ExcelJS)return Promise.resolve(window.ExcelJS);
 return excelLib??=new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='/vendor/exceljs.min.js';sc.onload=()=>ok(window.ExcelJS);sc.onerror=()=>{excelLib=null;no(new Error('load'))};document.head.appendChild(sc)})}
const xlName=s=>String(s).replace(/[\\\/\?\*\[\]:]/g,' ').slice(0,31)||'Sheet1';
function xlSheet(wb,name,head,rows,opt={}){const ws=wb.addWorksheet(xlName(name),{views:[{state:'frozen',ySplit:1}]});
 ws.addRow(head);rows.forEach(r=>ws.addRow(r.map(v=>v==null?'':v)));
 const hr=ws.getRow(1);hr.font={bold:true,color:{argb:'FFFFFFFF'}};hr.fill={type:'pattern',pattern:'solid',fgColor:{argb:opt.color||'FF1F4E79'}};hr.alignment={vertical:'middle',wrapText:true};
 head.forEach((h,i)=>{const w=Math.max(String(h).length,...rows.slice(0,300).map(r=>String(r[i]??'').length));ws.getColumn(i+1).width=Math.min(48,Math.max(10,w+2))});
 return ws}
async function exportAoa(base,head,rows,extra){let X;try{X=await loadExcel()}catch(e){toast('Excel library didn’t load. Check your connection and reload.',1);return}
 const wb=new X.Workbook();wb.creator=company.name||'Human Tech ERP';wb.created=new Date();
 const ws=xlSheet(wb,base,head,rows);if(extra)extra(wb,ws);
 const buf=await wb.xlsx.writeBuffer();saveFile(`${base}_${today()}.xlsx`,new Uint8Array(buf))}
function exportList(){const v=st.view,c=ENT[v];let h=flatHeaders(c),rs=rowsFor(v);
 if(c.gst){h=[...h,'Taxable (₹)','CGST (₹)','SGST (₹)','IGST (₹)','Invoice Total (₹)'];const fr=[];for(const r of rs){const g=gstCalc(r);for(const o of flatRows(v,[r]))fr.push({...o,'Taxable (₹)':+g.taxable.toFixed(2),'CGST (₹)':+g.cgst.toFixed(2),'SGST (₹)':+g.sgst.toFixed(2),'IGST (₹)':+g.igst.toFixed(2),'Invoice Total (₹)':g.total})}return exportAoa(v,h,fr.map(o=>h.map(k=>o[k]??'')),)}
 exportAoa(v,h,flatRows(v,rs).map(o=>h.map(k=>o[k]??'')))}
const skipImp=f=>(f.t==='ro'&&f.k!=='no')||f.ro||f.stage||!!f.calc||f.t==='h'||f.t==='photo';
// In Excel, a master is chosen by its description (name). Two records with the same name get “Name (CODE)”.
function refLabels(r){const key=ENT[r].key,all=list(r),cnt={};const nm=x=>String(x.name||x.desc||x.title||x[key]).trim();for(const x of all)cnt[nm(x).toLowerCase()]=(cnt[nm(x).toLowerCase()]||0)+1;
 const m=new Map(all.map(x=>[x,cnt[nm(x).toLowerCase()]>1||nm(x)===String(x[key])?(nm(x)===String(x[key])?nm(x):`${nm(x)} (${x[key]})`):nm(x)]));return m}
// Import: accept the code, the description, or “Description (CODE)”.
const bareName=x=>String(x||'').toLowerCase().replace(/^\s*(mr|mrs|ms|miss|dr|shri|smt|er)\.?\s+/,'').replace(/\s+/g,' ').trim();
let IMP_PEND=null;   // optional links (e.g. Reporting Manager) that may point to a row in the same file
function refFind(r,v){const s=String(v).trim();if(get(r,s))return s;const key=ENT[r].key,all=list(r);
 const m=s.match(/\(([^()]+)\)\s*$/);if(m&&get(r,m[1].trim()))return m[1].trim();
 const byCode=all.find(x=>String(x[key]).toLowerCase()===s.toLowerCase());if(byCode)return String(byCode[key]);
 if(r==='employees'){const bp=all.find(x=>x.punchId&&String(x.punchId).toLowerCase()===s.toLowerCase());if(bp)return String(bp.code)}
 let hits=all.filter(x=>String(x.name||x.desc||x.title||'').trim().toLowerCase()===s.toLowerCase());if(!hits.length&&r==='employees'){const q=bareName(s);hits=all.filter(x=>bareName(x.name)===q)}return hits.length===1?String(hits[0][key]):hits.length>1?{many:hits.length}:null}
// Values a dropdown column accepts on import: [values, codes shown beside them (refs only)].
function importChoices(f){
 if(f.t==='sel'){const o=typeof f.o==='function'?f.o({}):f.o;return [(o||[]).map(String),null]}
 if(f.t==='bool')return [['Yes','No'],null];
 if(f.t==='ref'){let rs=list(f.r).filter(x=>x.active!==false);if(f.flt)rs=rs.filter(x=>{try{return f.flt(x,{})}catch(e){return true}});
  const lab=refLabels(f.r);rs.sort((a,b)=>lab.get(a).localeCompare(lab.get(b),undefined,{numeric:true}));return [rs.map(x=>lab.get(x)),rs.map(x=>String(x[ENT[f.r].key]))]}
 if(f.t==='dyn'){const ts=list('itemtypes').map(t=>t[ENT.itemtypes.key]);
  if(f.k==='group')return [[...new Set(ts.flatMap(groupsOf))].sort(),null];
  if(f.k==='subgroup')return [[...new Set(ts.flatMap(t=>groupsOf(t).flatMap(g=>subsOf(t,g))))].sort(),null];
  try{return [(f.opts({})||[]).map(o=>String(Array.isArray(o)?o[0]:o)),null]}catch(e){return [[],null]}}
 return null}
function exportTemplate(){const v=st.view,c=ENT[v],hf=c.fields.filter(f=>!skipImp(f)),lf=(c.lines||[]).filter(f=>!skipImp(f));
 const cols=[...hf.map(f=>[f,f.l]),...lf.map(f=>[f,'Line - '+f.l])],h=cols.map(x=>x[1]);
 // One column (two for master references: code + name) per drop-down field on the Lists sheet.
 const L=[],dvs=[];cols.forEach(([f,label],ci)=>{const ch=importChoices(f);if(!ch||!ch[0].length)return;
  const li=L.length;L.push([label,...ch[0]]);if(ch[1]&&ch[1].some((x,i)=>x&&x!==ch[0][i]))L.push([label+' – Code',...ch[1]]);
  dvs.push({ci,li,n:ch[0].length})});
 const has=f=>{const ch=importChoices(f);return !!(ch&&ch[0].length)},listNote=f=>has(f)?' — pick from the drop-down or see the Lists sheet':'';
 const notes=[];
 for(const f of hf)notes.push([f.l,f.req&&!(f.k===c.key&&c.auto)?'Yes':'',(f.t==='multi'?'One or more, separated by commas: '+f.o.join(', '):f.t==='sel'?'One of the listed values':f.t==='ref'?`Name (description) or code from ${ENT[f.r].title}`:f.t==='dyn'?'Must belong to the chosen type / group — see the Type-Group-Subgroup sheet':f.t==='bool'?'Yes / No':f.t==='date'?'Date (YYYY-MM-DD)':f.t==='num'?'Number':f.k===c.key&&c.auto?`Optional: leave blank to create the code automatically (${c.auto}-0001, ${c.auto}-0002…)`:f.k==='no'?'Optional: leave blank to number automatically. Rows with the same number become one document; a row with only the Line columns filled is added to the document above it.':'')+listNote(f)]);
 for(const f of lf)notes.push(['Line - '+f.l,f.req?'Yes':'',(f.t==='ref'?`Name (description) or code from ${ENT[f.r].title}. One row per line.`:f.t==='sel'?'One of the listed values':f.t==='num'?'Number':f.t==='date'?'Date (YYYY-MM-DD)':'')+listNote(f)]);
 exportAoa(v+'_template',h,[],(wb,ws)=>{
  // Fill only this first sheet, keep the heading row as it is. Text columns stay text (codes like 00012 keep their zeros).
  cols.forEach(([f],ci)=>{if(!['num','date','bool'].includes(f.t))ws.getColumn(ci+1).numFmt='@'});
  cols.forEach(([f],ci)=>{if(f.req&&!(f.k===c.key&&c.auto)&&f.k!=='no')ws.getCell(1,ci+1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFC00000'}}});
  xlSheet(wb,'Instructions',['Column','Required','Allowed values / notes'],[...notes,[],['Fill the first sheet only, one record per row (documents: one row per line).'],['Red headings are required. Columns with a drop-down only accept values from the Lists sheet.'],['Save as Excel workbook (.xlsx) and import it on the same page.']],{color:'FF385723'});
  if(v==='items'){const g=[];for(const t of list('itemtypes'))for(const l of t.lines||[])if(l.group)g.push([t[ENT.itemtypes.key],l.group,l.subgroup||'',l.gst??'',l.hsn||'',l.qc==='Yes'||l.qc===true?'Yes':'No']);
   g.sort((a,b)=>a.join('|').localeCompare(b.join('|')));xlSheet(wb,'Type-Group-Subgroup',['Item Type','Item Group','Sub-group','GST %','HSN','QC Required'],g,{color:'FF0F766E'})}
  if(L.length){const rows=Math.max(...L.map(c=>c.length))-1,ls=xlSheet(wb,'Lists',L.map(c=>c[0]),Array.from({length:rows},(_,r)=>L.map(c=>c[r+1]??'')),{color:'FF7030A0'});
   for(const d of dvs){const col=ls.getColumn(d.li+1).letter,nm='List_'+(d.li+1);wb.definedNames.add(`Lists!$${col}$2:$${col}$${d.n+1}`,nm);
    const cl=ws.getColumn(d.ci+1).letter;ws.dataValidations.add(`${cl}2:${cl}2000`,{type:'list',allowBlank:true,formulae:[nm],showErrorMessage:true,errorStyle:'stop',errorTitle:'Not in the list',error:'Pick a value from the drop-down (see the Lists sheet).'})}}})}
function exportReport(){const v=st.view;
 if(v==='stock'){const mo=st.month||curMonth(),[y,m]=mo.split('-').map(Number),pm=monthName(new Date(Date.UTC(y,m-2,1)).toISOString().slice(0,7)),cm=monthName(mo);const r=stockRepRows(mo,st.filt);
  exportAoa('stock_on_hand_'+mo+(st.filt?'_'+st.filt:''),['Item Type','Item Group','Item Code','Description','Supplier Code','Supplier Name','Supplier Item Code',`Closing ${pm}`,`Inward ${cm}`,`Issued ${cm}`,'Balance Stock','UOM','Avg Cost (₹)','Stock Value (₹)'],r.map(x=>[x.type,x.group,x.item,x.name,x.sup,x.supName,x.sup?scodeFor(x.item,x.sup):'',+x.open.toFixed(3),+x.inw.toFixed(3),+x.out.toFixed(3),+x.bal.toFixed(3),x.uom,+x.rate.toFixed(2),+x.value.toFixed(2)]))}
 if(v==='expiry'){const r=expiryRows();exportAoa('shelf_life_expiry',['Item Code','Item Name','Batch','Warehouse','Qty','Unit','Received','Shelf Life (days)','Expiry','Days Left','Status','Value (₹)'],r.map(x=>[x.item,x.name,x.batch||'',x.wh,n(x.qty),x.uom,x.first||'',x.shelf||'',x.exp||'',x.exp?x.ed:'',x.status,+x.value.toFixed(2)]))}
 if(v==='batches'){let r=batchRows();if(st.filt)r=r.filter(x=>x.wh===st.filt);exportAoa('batch_aging',['Item Code','Item Name','Supplier Code','Supplier Name','Supplier Item Code','Batch','Warehouse','Qty','Unit','Received','Age (days)','Bucket','Expiry','Value'],r.map(x=>[x.item,x.name,x.supplier,x.supName,x.supplier?scodeFor(x.item,x.supplier):'',x.batch,x.wh,+x.qty.toFixed(3),x.uom,x.first,x.age,x.bucket,x.exp,+x.value.toFixed(2)]))}
 if(v==='ledger'){let r=ledgerRows();if(st.filt)r=r.filter(x=>x.wh===st.filt);exportAoa('stock_ledger',['Date','Type','Document','Item','Batch','Supplier','Warehouse','Party','Qty','Rate','Value'],r.map(x=>[x.date,x.type,x.ref,x.item,x.batch||'',x.sup||'',x.wh,x.party,n(x.qty),n(x.rate),n(x.value)]))}
 if(v==='products')exportAoa('product_master',['Product Code','Name','Type','Unit','BOM','Components','Routing','Material Cost / Unit','Sale Price','Margin %'],productRows().map(({i,b,r,c,m})=>[i.code,i.name,i.type,i.uom,b?.code||'',b?(b.lines||[]).length:'',r?.code||'',b?+c.toFixed(2):'',n(i.salePrice),m==null?'':+m.toFixed(1)]));
 if(v==='plan')exportAoa('material_planning',['Item Code','Item Name','Needed for MOs','Reorder Level','On Hand','On Open POs','To Purchase','Unit'],planRows().map(x=>[x.item,x.name,x.req,x.ro,x.oh,x.po,x.short,x.uom]))}
function coerce(f,raw,errs,row){let v=raw;
 if(f.t==='time'&&v!==''&&v!=null){if(v instanceof Date)return String(v.getUTCHours()).padStart(2,'0')+':'+String(v.getUTCMinutes()).padStart(2,'0');if(typeof v==='number'){const m=Math.round((v%1)*1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
  const m=String(v).match(/(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?\s*(am|pm)?/i);if(!m){errs.push(`Row ${row}: “${v}” isn’t a time (HH:MM).`);return ''}let h=+m[1];if(m[3]){const pm=m[3].toLowerCase()==='pm';if(pm&&h<12)h+=12;if(!pm&&h===12)h=0}return String(h).padStart(2,'0')+':'+m[2]}if(v instanceof Date){const d=new Date(v.getTime()-v.getTimezoneOffset()*60000);v=d.toISOString().slice(0,10)}
 v=typeof v==='string'?v.trim():v;if(v===''||v==null)return f.t==='bool'?(f.def!==false):'';
 if(f.t==='num'){if(!isFinite(parseFloat(String(v).replace(/,/g,''))))errs.push(`Row ${row}: “${f.l}” must be a number.`);return n(v)}
 if(f.t==='bool')return !['no','n','false','0','inactive'].includes(String(v).toLowerCase());
 if(f.t==='multi'){const out=[];for(const x of String(v).split(/[,;\n]/).map(x=>x.trim()).filter(Boolean)){const o=f.o.find(o=>o.toLowerCase()===x.toLowerCase());if(o)out.push(o);else errs.push(`Row ${row}: “${x}” isn’t a valid ${f.l}.`)}return out}
 if(f.t==='sel'){const o=f.o.find(o=>o.toLowerCase()===String(v).toLowerCase());if(!o)errs.push(`Row ${row}: “${v}” isn’t a valid ${f.l}.`);return o||''}
 if(f.t==='ref'){const s=String(v),k=refFind(f.r,s);if(k&&k.many){errs.push(`Row ${row}: ${f.l} “${s}” matches ${k.many} records in ${ENT[f.r].title}. Pick it from the drop-down (it adds the code).`);return s}
  if(!k&&f.soft&&IMP_PEND){const p={pend:s.trim(),row,f};IMP_PEND.push(p);return p}
  if(!k)errs.push(`Row ${row}: ${f.l} “${s}” not found in ${ENT[f.r].title}.`);return k||s}
 if(f.t==='date'&&typeof v==='number'){const d=XLSX.SSF.parse_date_code(v);return `${d.y}-${String(d.m).padStart(2,'0')}-${String(d.d).padStart(2,'0')}`}
 if(f.t==='date'){const x=normD(v);if(!x){errs.push(`Row ${row}: “${v}” isn’t a date (use DD-MM-YYYY).`);return ''}return x}
 return String(v)}
async function importFile(file){const v=st.view,c=ENT[v];if(!window.XLSX){toast('Excel library didn’t load. Check your connection and reload.',1);return}
 if(!/\.(xlsx|xlsm|xls)$/i.test(file.name)){toast('Please import an Excel file (.xlsx or .xls). Download the import template to start.',1);return}
 let rows;try{const wb=XLSX.read(await file.arrayBuffer(),{cellDates:true});rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''})}catch(e){toast('Couldn’t read that Excel file. Save it as .xlsx and try again.',1);return}
 if(!rows.length){toast('The file has no data rows.',1);return}
 const map={};for(const h of Object.keys(rows[0])){const k=norm(h);let f=c.fields.find(f=>norm(f.l)===k||norm(f.k)===k)||c.fields.find(f=>norm(f.l.replace(/\s*\(.*\)\s*$/,''))===k||(f.al||[]).some(a=>norm(a)===k));if(f){map[h]={f};continue}
  f=(c.lines||[]).find(f=>norm('Line - '+f.l)===k||norm('line'+f.k)===k||(!c.fields.some(x=>norm(x.l)===norm(f.l))&&norm(f.l)===k));if(f)map[h]={f,line:1}}
 const keyF=c.fields.find(f=>f.k===c.key),errs=[],docs={},order=[];
 if(!c.txn&&!c.auto&&!Object.values(map).some(m=>m.f===keyF)){toast(`Column “${keyF.l}” is missing. Download the blank template to see the headings.`,1);return}
 let autoN=null,lastKey=null;IMP_PEND=[];const warns=[];
 rows.forEach((r,i)=>{const row=i+2,hd={},ln={},hg=new Set(),lg=new Set();let any=false;
  for(const [h,m] of Object.entries(map)){if(skipImp(m.f))continue;const raw=r[h];if(raw==null||String(raw).trim()==='')continue;any=true;
   const val=m.f.k==='no'?String(raw??'').trim():coerce(m.f,raw,errs,row);(m.line?ln:hd)[m.f.k]=val;(m.line?lg:hg).add(m.f.k)}
  if(!any)return;let key=hd[c.key];if(!c.txn&&!key&&c.auto){key=hd[c.key]=genNo(v,hd,autoN||(autoN={}))}if(!c.txn&&!key){errs.push(`Row ${row}: ${keyF.l} is empty.`);return}
  // documents: a row with only line columns filled continues the document above it
  // a row with no document number joins the document above when its header columns are blank or the same as that document's
  if(c.txn&&!key){const prev=lastKey&&docs[lastKey];key=prev&&[...hg].every(k=>String(prev[k]??'')===String(hd[k]??''))?lastKey:'__new'+row}lastKey=key;
  if(!docs[key]){docs[key]={...hd,lines:[],_row:row,_given:hg};order.push(key)}
  if(c.lines&&lg.size){Object.defineProperty(ln,'_given',{value:lg});docs[key].lines.push(ln)}});
 // optional links not in the system yet: match a row of this same file, else leave blank and warn
 {const inFile=order.map(k=>docs[k]);for(const d of inFile)for(const [k,x] of Object.entries(d))if(x&&typeof x==='object'&&'pend' in x){const q=x.pend,hit=inFile.find(o=>o!==d&&(String(o[c.key]||'').toLowerCase()===q.toLowerCase()||bareName(o.name)===bareName(q)));
   if(hit&&hit[c.key])d[k]=String(hit[c.key]);else{d[k]='';warns.push(`Row ${x.row}: ${x.f.l} “${q}” not found — left blank. Set it later in the form.`)}}}
 IMP_PEND=null;
 let add=0,upd=0;const writes=[];
 for(const key of order){const d=docs[key],row=d._row,given=d._given;delete d._row;delete d._given;
  const exR=c.txn?(d.no?get(v,d.no):null):get(v,d[c.key]);
  {const be=backDateErr(v,d,exR);if(be)errs.push(`Row ${row}: ${be}`)}
  if(c.txn){const se=reqStockErr(v,d);if(se)errs.push(`Row ${row}: ${se}`)}
  if(v==='supcodes'&&d.supplier&&d.item){const dup=list('supcodes').find(x=>x.supplier===d.supplier&&x.item===d.item&&x.id!==d.id);if(dup)errs.push(`Row ${row}: ${d.item} already has a code for ${d.supplier} (${dup.id}). Put ${dup.id} in Mapping ID to update it.`)}
  if(v==='suppliers'&&d.stype==='Import'&&!d.state)d.state=IMPORT_ST;
  if(v==='suppliers'&&d.stype&&d.state&&(d.stype==='Import')!==isForeign(d.state))errs.push(`Row ${row}: Supplier Type “${d.stype}” doesn’t match State “${d.state}”.`);
  for(const f of c.fields)if(f.req&&f.t!=='bool'&&f.k!=='no'&&!String(d[f.k]??exR?.[f.k]??'').trim()&&f.def===undefined)errs.push(`Row ${row}: ${f.l} is required.`);
  if(v==='items'){const ge=groupErr({type:d.type??exR?.type,group:d.group??exR?.group,subgroup:d.subgroup??(d.group!=null&&d.group!==exR?.group?'':exR?.subgroup)});if(ge)errs.push(`Row ${row}: ${ge}`)}
  if((v==='suppliers'||v==='customers')&&!isForeign(d.state)&&!String(d.country||'').trim())d.country='India';
  if((v==='suppliers'||v==='customers')&&isForeign(d.state)&&/^\s*india\s*$/i.test(d.country||'India'))errs.push(`Row ${row}: State is “${d.state}” — enter the Country.`);
  if(!c.lines)delete d.lines;
  if(c.txn){if(key.startsWith('__new'))d.no=null;const ex=d.no?get(v,d.no):null;if(ex&&ex.status!=='Draft'){errs.push(`Row ${row}: ${d.no} is ${ex.status} and can’t be overwritten.`);continue}
   for(const f of c.fields)if(f.def!==undefined&&!d[f.k])d[f.k]=typeof f.def==='function'?f.def():f.def;fillLinked(v,c,d,given);d.status=c.fields.find(f=>f.k==='status').def;d.createdBy=me.id||'';d.createdAt=Date.now();d.log=[{at:Date.now(),by:me.id||'',act:'Imported'}];writes.push(d)}
  else{const ex=get(v,d[c.key]);if(!ex)for(const f of c.fields){if(f.k in d)continue;if(f.t==='bool')d[f.k]=f.def!==false;else if(f.def!==undefined)d[f.k]=typeof f.def==='function'?f.def():f.def}
   if(c.lines&&!d.lines.length&&ex)d.lines=ex.lines;const rec=ex?{...ex,...d}:d;fillLinked(v,c,rec,given);if(v==='employees'){empTitle(rec);empAuto(rec)}writes.push(rec);ex?upd++:add++}}
 if(errs.length){modal(`<h2>Import stopped — ${errs.length} problem${errs.length>1?'s':''} found</h2><p class="muted">Nothing was saved. Fix these rows in your file and import again.</p><ul>${errs.slice(0,25).map(e=>`<li>${esc(e)}</li>`).join('')}</ul>${errs.length>25?`<p class="muted">…and ${errs.length-25} more.</p>`:''}<div class="acts"><button class="btn pri" data-act="mclose">OK</button></div>`);return}
 modal(`<h2>Importing ${writes.length} record${writes.length>1?'s':''}…</h2><p class="muted" id="iprog">Saving 0 of ${writes.length}</p>`);
 let done=0;try{for(let i=0;i<writes.length;i+=8){await Promise.all(writes.slice(i,i+8).map(async d=>{if(c.txn){if(!d.no){d.no=docNo(c,v,d);S[v][sid(d.no)]=d}add++}d.updatedAt=Date.now();await put(v,sid(d[c.key]),d);done++}));const p=$('#iprog');if(p)p.textContent=`Saving ${done} of ${writes.length}`}
 if(v==='employees'&&can('ctcs','c'))for(const d of writes)if(n(d.annualCtc)>0)await empSalarySync(d)}
 catch(e){modal(`<h2>Import interrupted</h2><p>${done} of ${writes.length} records were saved before an error: ${esc(e?.message||e)}</p><div class="acts"><button class="btn pri" data-act="mclose">OK</button></div>`);render();return}
 modal(`<h2>Import complete</h2><p>${c.txn?`${writes.length} draft document${writes.length>1?'s':''} created or updated.`:`${add} added, ${upd} updated.`}</p>${warns.length?`<p class="muted">${warns.length} note${warns.length>1?'s':''} — saved anyway:</p><ul>${warns.slice(0,25).map(w=>`<li>${esc(w)}</li>`).join('')}</ul>${warns.length>25?`<p class="muted">…and ${warns.length-25} more.</p>`:''}`:''}<div class="acts"><button class="btn pri" data-act="mclose">Done</button></div>`);render()}

/* Import: fill the details that come from linked masters, the same way the form does when you pick a value
   (item type / group → GST slab, HSN, QC, inventory; party → country; line item → unit, HSN, GST, rate).
   Anything typed in the Excel file wins over the linked value. */
function fillLinked(v,c,d,given){given=given||new Set();const keep={};for(const k of given)keep[k]=d[k];
 const ul=(d.lines||[]).slice();
 for(const f of c.fields)if(given.has(f.k)&&!f.ro)onField0(v,f.k,d);
 if(ul.length)d.lines=ul;                                   // lines typed in the file stay as they are
 if(v==='canteen')canteenCalc(d);if(v==='ctcs')ctcCalc(d);
 for(const k of given)d[k]=keep[k];
 if(v==='items'&&(given.has('type')||given.has('group')||given.has('subgroup'))){const g={...d};applyGroup(g);for(const k of ['gst','hsn','qc'])if(!given.has(k)&&g[k]!==undefined)d[k]=g[k]}
 for(const l of d.lines||[]){const lg=l._given||new Set();if(!l.item)continue;const it=get('items',l.item);if(!it)continue;
  const lk=new Set((c.lines||[]).map(f=>f.k)),put1=(k,val)=>{if(lk.has(k)&&!lg.has(k)&&val!==undefined&&val!=='')l[k]=val};
  put1('uom',it.uom);put1('hsn',it.hsn);put1('gst',it.gst);put1('desc',it.name);
  if(!lg.has('rate'))onLine(v,'item',l)}}


// Any report or list page: every table on the page becomes a sheet (headings from the table head, numbers kept as numbers)
async function tblXlsx(){const V0=$('#view'),title=(V0.querySelector('h1')?.textContent||'Report').trim();
 const tabs=[...V0.querySelectorAll('table')].filter(t=>t.querySelector('tbody tr'));
 if(!tabs.length){toast('Nothing to export on this page.',1);return}
 let X;try{X=await loadExcel()}catch(e){toast('Excel library didn’t load. Check your connection and reload.',1);return}
 const wb=new X.Workbook();wb.creator=company.name||'Human Tech ERP';wb.created=new Date();
 const num=s=>{const t=s.replace(/[₹,\s]/g,'');return /^-?\d+(\.\d+)?$/.test(t)?+t:s};
 const cell=td=>{const t=td.innerText.replace(/\s+/g,' ').trim();return t==='—'?'':num(t)};
 tabs.forEach((t,i)=>{const head=[...t.querySelectorAll('thead th')].map(th=>th.innerText.replace(/\s+/g,' ').trim());
  const rows=[...t.querySelectorAll('tbody tr')].filter(tr=>!tr.querySelector('.empty,[colspan]')).map(tr=>[...tr.children].map(cell));
  const w=t.closest('section,.tablewrap,div')?.previousElementSibling;const sn=(t.caption?.innerText||w?.innerText||'').trim().split('\n')[0]||`Sheet ${i+1}`;
  if(!head.length)head.push(...rows[0]?.map((_,k)=>'Column '+(k+1))||[]);
  xlSheet(wb,(tabs.length>1?`${i+1} ${sn}`:title),head,rows)});
 const buf=await wb.xlsx.writeBuffer();saveFile(`${title.replace(/[^\w-]+/g,'_')}_${today()}.xlsx`,new Uint8Array(buf))}
