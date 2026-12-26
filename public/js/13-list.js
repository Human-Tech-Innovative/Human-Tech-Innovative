/* ---- list ---- */
function colLabel(c,k){return XCOL[k]||c.fields.find(f=>f.k===k)?.l||k}
const NUMCOL=['total','gtotal','nlines','onhand'];
function cell(c,r,k){
 if(k==='total')return `<td class="num">${fmt(docTotal(r))}</td>`;
 if(k==='gtotal')return `<td class="num">${fmt(gstCalc(r).total)}</td>`;
 if(k==='nlines')return `<td class="num">${(r.lines||[]).length}</td>`;
 if(k==='onhand')return `<td class="num">${q3(onHand(r.code))}</td>`;
 if(c===ENT.employees&&k==='name')return `<td>${esc(empFull(r))}</td>`;
 if(f0Emp(c,k)){const e=r[k];return `<td>${e?`${esc(snapOf(r,k)||empName(e))}${get('employees',e)?` <span class="muted code">${esc(e)}</span>`:''}`:''}</td>`}
 if(k==='stype'){const t=r.stype||(isForeign(r.state)?'Import':'Domestic');return `<td><span class="pill ${t==='Import'?'p-warn':'p-info'}">${esc(t)}</span></td>`}
 if(k==='schedEnd'){const e=Math.max(0,...(r.ops||[]).map(o=>n(o.end)));return `<td>${e?esc(fmtDT(e)):'<span class="muted">—</span>'}</td>`}
 if(k==='billed'||k==='invoiced')return `<td class="code">${r[k]?esc(r[k]):r.status==='Posted'?'<span class="pill p-warn">Pending</span>':''}</td>`;
 const f=c.fields.find(x=>x.k===k)||{},v0=r[k]??(f.dv?f.dv(r):undefined),v=Array.isArray(v0)?v0.join(', '):v0;
 if(k==='status'){const od=r.type===GP_TYPES[1]&&['Out','Partially Returned'].includes(v)&&r.expReturn&&r.expReturn<today();return `<td>${pill(v||'')}${od?' <span class="pill p-bad">Overdue</span>':''}</td>`}
 if(f.t==='bool')return `<td>${v===false||(v==null&&f.def===false)?'<span class="pill">No</span>':'<span class="pill p-good">Yes</span>'}</td>`;
 if(f.t==='num')return `<td class="num">${v===''||v==null?'':q3(v)}</td>`;
 if(f.t==='date')return `<td>${esc(fmtD(v))}</td>`;
 if(f.t==='ref'&&f.r==='suppliers')return `<td>${esc(get('suppliers',v)?.name||snapOf(r,k)||v||'')}</td>`;
 if(f.t==='ref'&&snapOf(r,k))return `<td><span class="code">${esc(v)}</span> <span class="muted">${esc(snapOf(r,k))}</span></td>`;
 if(k===c.key||f.t==='ref')return `<td class="code">${esc(v)}</td>`;
 return `<td>${esc(v)}</td>`;
}
function rowsFor(v){const c=ENT[v],q=st.q.toLowerCase().trim();
 let r=list(v);if(c.own&&!hrAll(v)){const m=myEmp();r=r.filter(x=>x.emp===m||(m&&x.reviewer===m)||(x.appr&&x.status==='Pending Approval'&&canApproveNow(v,x))||(x.appr?.hist||[]).some(h=>h.by===me.id))}if(q)r=r.filter(x=>JSON.stringify(x).toLowerCase().includes(q));
 return r.sort((a,b)=>c.txn?(String(b.date||'').localeCompare(String(a.date||''))||String(b[c.key]).localeCompare(String(a[c.key]),undefined,{numeric:true})):String(a[c.key]).localeCompare(String(b[c.key]),undefined,{numeric:true}))}
function listHTML(v){const c=ENT[v],ce=can(v,'c'),dv=!!(c.daily&&!st.pview),cols=dv?c.daily.cols:c.cols;
 return `<div class="head"><div><div class="crumb">${grpOf(v)}</div><h1>${esc(c.title)}</h1></div></div>
 <div class="pane">
  ${ce&&!c.noNew?'<button class="btn pri" data-act="new">+ New</button><span class="sep"></span>':''}
  ${c.imp&&ce?'<button class="btn" data-act="import">Import</button>':''}${c.listBtns?c.listBtns(ce):''}
  <button class="btn" data-act="pop">Export ▾</button>
  ${st.pop?`<div class="pop" style="left:${c.imp&&ce?'150px':ce?'80px':'6px'}"><button class="btn" data-act="exp-xlsx">Excel workbook (.xlsx)</button>${c.imp?'<button class="btn" data-act="template">Blank import template</button>':''}</div>`:''}
  <input class="search" id="q" placeholder="Search ${esc(c.title.toLowerCase())}…" value="${esc(st.q)}" aria-label="Search">
 </div>
 <div class="tablewrap"><table><thead><tr>${cols.map(k=>`<th class="${!dv&&(NUMCOL.includes(k)||c.fields.find(f=>f.k===k)?.t==='num')?'num':''}">${esc(dv?c.daily.labels[k]:colLabel(c,k))}</th>`).join('')}</tr></thead><tbody id="rows"></tbody></table></div>
 ${c.imp&&ce?`<p class="hint">Import accepts Excel files (.xlsx / .xls). Use “Blank import template” for the exact column headings. ${c.txn?'Imported documents come in as Draft.':`Rows with an existing ${esc(colLabel(c,c.key))} are updated; new ones are added.`}</p>`:''}`}
function fillRows(){const v=st.view,c=ENT[v],el=$('#rows');if(!el)return;if(c.daily&&!st.pview){punchDailyFill(c,el);return}const r=rowsFor(v);
 el.innerHTML=r.length?r.map(x=>`<tr class="click" data-open="${esc(sid(x[c.key]))}" tabindex="0">${c.cols.map(k=>cell(c,x,k)).join('')}</tr>`).join('')
 :`<tr><td colspan="${c.cols.length}" class="empty">${!ready&&mode!=='local'?'Loading…':st.q?'No records match your search.':`No ${esc(c.title.toLowerCase())} yet.${canEnt(v)?` Click “+ New”${c.imp?' or import from Excel':''} to add the first one.`:''}`}</td></tr>`}
function grpOf(v){return NAV.find(([,it])=>it.some(([k])=>k===v))?.[0]||''}

