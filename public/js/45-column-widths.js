/* ---------- column widths: Setup → Column Widths. Set how wide each line column is (in characters), saved for the company ---------- */
// width (characters) per document and column, e.g. COLW.mtns.item = 40; blank = automatic
function colgroupFor(v,c){const w=COLW?.[v]||{};
 const keys=['#',...c.lines.flatMap(f=>uomCol(c)&&f.k==='item'?[f.k,'_unit']:[f.k]),...(showAmt(c)?['_amt']:[]),'_x'];
 return '<colgroup>'+keys.map(k=>w[k]?`<col style="width:${+w[k]}ch;min-width:${+w[k]}ch">`:'<col>').join('')+'</colgroup>'}
function colSetupHTML(){const ro=!isAdmin(),dis=ro?'disabled':'';
 const docs=Object.keys(ENT).filter(v=>ENT[v].lines&&ENT[v].lines.length);
 const cols=v=>{const c=ENT[v];return [{k:'#',l:'#'},...c.lines.map(f=>({k:f.k,l:f.l})),...(uomCol(c)?[{k:'_unit',l:'Unit'}]:[]),...(showAmt(c)?[{k:'_amt',l:'Amount'}]:[])]};
 const bar=ro?'<p class="hint"><b>Only the Admin role can save column widths.</b> Ask the Admin to set them, or to give you the Admin role.</p>'
  :'<div class="actions" style="position:sticky;top:0;z-index:5;padding:8px 0"><button class="btn pri" data-colact="colsave">Save column widths</button> <button class="btn" data-colact="colreset">Reset to automatic</button></div>';
 return `<div class="head"><div><div class="crumb">Setup</div><h1>Column Widths</h1></div></div>
 <div class="pane"><p class="hint">Set how many characters wide each line column should be. Leave blank for automatic. The width is applied to every line table in that document, for all users.</p>${bar}</div>
 ${docs.map(v=>`<section class="tab"><h2>${esc(ENT[v].one||v)}</h2><div class="tablewrap"><table><thead><tr><th>Column</th><th>Width (characters)</th></tr></thead><tbody>${cols(v).map(f=>`<tr><td>${esc(f.l)}</td><td><input type="number" min="3" max="200" step="1" class="search" style="flex:0 0 120px" ${dis} data-colw="${esc(v)}|${esc(f.k)}" value="${esc(COLW?.[v]?.[f.k]||'')}"></td></tr>`).join('')}</tbody></table></div></section>`).join('')}`}
document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-colact]');if(!b)return;e.preventDefault();
 try{
  if(b.dataset.colact==='colsave'){const next={};document.querySelectorAll('[data-colw]').forEach(i=>{const [v,k]=i.dataset.colw.split('|');if(i.value!==''&&+i.value>=3)(next[v]??={})[k]=Math.round(+i.value)});
   await API.j('PUT','/api/docs/settings/colwidths',next);COLW=next;toast('Column widths saved');render()}
  if(b.dataset.colact==='colreset'){await API.j('PUT','/api/docs/settings/colwidths',{});COLW={};toast('Reset to automatic');render()}
 }catch(x){wErr(x)}});
