/* ---------- column widths: Setup → Column Widths. Width of each line column (in characters), saved for the company ---------- */
// default width (characters) for a column when nothing is saved yet; the setup page shows these pre-filled
function colDefault(f,key){
 const k=key??f?.k??'';
 if(k==='#'||k==='_x')return 4;
 if(k==='_unit')return 7;
 if(k==='_amt')return 14;
 if(!f)return 16;
 if(f.calc)return k==='avail'?36:16;
 if(k==='item')return 40;
 if(f.t==='num'||f.t==='ro')return 12;
 if(f.t==='ref')return 20;
 return 18;
}
// width in characters for a column: saved value, else the default
function colW(v,k,f){const s=COLW?.[v]?.[k];return s?+s:colDefault(f,k)}
function colgroupFor(v,c){
 const cols=[{k:'#'},...c.lines.flatMap(f=>uomCol(c)&&f.k==='item'?[{k:f.k,f},{k:'_unit'}]:[{k:f.k,f}]),...(showAmt(c)?[{k:'_amt'}]:[]),{k:'_x'}];
 return '<colgroup>'+cols.map(x=>{const w=colW(v,x.k,x.f);return `<col style="width:${w}ch;min-width:${w}ch">`}).join('')+'</colgroup>';
}
function colSetupHTML(){const ro=!isAdmin(),dis=ro?'disabled':'';
 const docs=Object.keys(ENT).filter(v=>ENT[v].lines&&ENT[v].lines.length);
 const cols=v=>{const c=ENT[v];return [{k:'#',l:'#'},...c.lines.map(f=>({k:f.k,l:f.l,f})),...(uomCol(c)?[{k:'_unit',l:'Unit'}]:[]),...(showAmt(c)?[{k:'_amt',l:'Amount'}]:[])]};
 const bar=ro?'<p class="hint"><b>Only the Admin role can save column widths.</b> Ask the Admin to set them, or to give you the Admin role.</p>'
  :'<div class="actions" style="position:sticky;top:0;z-index:5;padding:8px 0"><button class="btn pri" data-colact="colsave">Save column widths</button> <button class="btn" data-colact="colreset">Reset to default widths</button></div>';
 return `<div class="head"><div><div class="crumb">Setup</div><h1>Column Widths</h1></div></div>
 <div class="pane"><p class="hint">Each column is pre-filled with its default width in characters. Change any value and save. Text longer than the width wraps inside the column. The width applies to every line table in that document, for all users.</p>${bar}</div>
 ${docs.map(v=>`<section class="tab"><h2>${esc(ENT[v].one||v)}</h2><div class="tablewrap"><table><thead><tr><th>Column</th><th>Width (characters)</th></tr></thead><tbody>${cols(v).map(f=>`<tr><td>${esc(f.l)}</td><td><input type="number" min="3" max="200" step="1" class="search" style="flex:0 0 120px" ${dis} data-colw="${esc(v)}|${esc(f.k)}" value="${esc(colW(v,f.k,f.f))}"></td></tr>`).join('')}</tbody></table></div></section>`).join('')}`}
document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-colact]');if(!b)return;e.preventDefault();
 try{
  if(b.dataset.colact==='colsave'){const next={};document.querySelectorAll('[data-colw]').forEach(i=>{const [v,k]=i.dataset.colw.split('|');if(i.value!==''&&+i.value>=3)(next[v]??={})[k]=Math.round(+i.value)});
   await API.j('PUT','/api/docs/settings/colwidths',next);COLW=next;toast('Column widths saved');render()}
  if(b.dataset.colact==='colreset'){await API.j('PUT','/api/docs/settings/colwidths',{});COLW={};toast('Reset to default widths');render()}
 }catch(x){wErr(x)}});
