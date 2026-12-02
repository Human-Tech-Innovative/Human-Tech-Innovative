/* ---------- codes, products, requisitions & material requests ---------- */
function nextCode(c,v,d,used){return genNo(v,d||st.draft||{},used)}
let SERIES={};
const ITEM_SERIES=[['Raw Material','RM-'],['Packing Material','PM-'],['Semi-Finished','SFG-'],['Finished Good','FG-'],['Consumable','CON-'],['Spare Part','SP-']];
function seriesDefault(v){const c=ENT[v];
 if(v==='items')return {prefix:'ITM-',digits:4,start:1,rules:ITEM_SERIES.map(([val,prefix])=>({f:'type',val,prefix,digits:5,start:1}))};
 if(c.preFn)return {prefix:'INV/{FY}/',digits:4,start:1,rules:[]};
 if(v==='gatepasses')return {prefix:'GP/{FY}/',digits:4,start:1,rules:[{f:'type',val:GP_TYPES[1],prefix:'RGP/{FY}/',digits:4,start:1},{f:'type',val:GP_TYPES[2],prefix:'NRGP/{FY}/',digits:4,start:1},{f:'type',val:GP_TYPES[0],prefix:'IGP/{FY}/',digits:4,start:1}]};
 if(v==='rgprets')return {prefix:'RGPR/{FY}/',digits:4,start:1,rules:[]};
 return {prefix:(c.auto||c.pre)+'-',digits:4,start:1,rules:[]}}
// a series saved earlier (before RGP / NRGP series existed) still gets the type-wise series, unless the Admin set type rules of their own
const seriesOf=v=>{const s=SERIES[v];if(!s)return seriesDefault(v);if(v==='gatepasses'&&!(s.rules||[]).some(r=>r.f==='type'&&r.prefix)){const d=seriesDefault(v);return {...s,prefix:/^GP-?$/.test(s.prefix||'')?d.prefix:s.prefix,rules:[...d.rules,...(s.rules||[]).filter(r=>r.f!=='type')]}}return s};
function pickRule(v,d){const s=seriesOf(v),r=(s.rules||[]).find(r=>r.f&&r.val&&String(d?.[r.f]??'')===r.val);return r?{prefix:r.prefix,digits:r.digits||s.digits,start:r.start||1}:s}
const resolvePrefix=(p,d)=>{const dt=(d&&d.date)||today();return String(p||'').replace(/\{FY\}/g,fyCode(dt)).replace(/\{YYYY\}/g,dt.slice(0,4)).replace(/\{YY\}/g,dt.slice(2,4)).replace(/\{MM\}/g,dt.slice(5,7))};
function genWith(v,r,d,used){const c=ENT[v],p=resolvePrefix(r.prefix,d),dig=Math.min(10,Math.max(1,parseInt(r.digits,10)||4));let m=Math.max(0,(parseInt(r.start,10)||1)-1);
 for(const x of list(v)){const s=String(x[c.key]||'');if(s.startsWith(p)){const rest=s.slice(p.length);if(/^\d+$/.test(rest))m=Math.max(m,+rest)}}
 if(used&&used[p])m=Math.max(m,used[p]);const nn=m+1;if(used)used[p]=nn;return p+String(nn).padStart(dig,'0')}
const genNo=(v,d,used)=>genWith(v,pickRule(v,d),d,used);
const SER_MASTERS=()=>Object.keys(ENT).filter(v=>ENT[v].auto),SER_TXNS=()=>Object.keys(ENT).filter(v=>ENT[v].txn);
let serDraft=null,serDirty=false;
function seriesHTML(){if(!serDirty)serDraft=clone(Object.fromEntries([...SER_MASTERS(),...SER_TXNS()].map(v=>[v,seriesOf(v)])));const ro=!isAdmin();
 const card=v=>{const c=ENT[v],s=serDraft[v],sels=c.fields.filter(f=>f.t==='sel'||(f.t==='dyn'&&!f.needs&&f.k==='type')||(f.t==='ref'&&f.r==='itemtypes')).map(f=>f.o?f:f.opts?{...f,o:[...new Set([...f.opts({}),...(v==='gatepasses'?GP_TYPES:[])])]}:{...f,o:list(f.r).map(x=>x[ENT[f.r].key]).sort()}),dis=ro?'disabled':'';
  const row=(r,i)=>`<tr><td>${i<0?'<b>Default</b>':`<select data-sv="${v}" data-si="${i}" data-sk="f" ${dis} aria-label="Field">${sels.map(f=>`<option value="${f.k}" ${r.f===f.k?'selected':''}>${esc(f.l)}</option>`).join('')}</select>`}</td>
   <td>${i<0?'<span class="muted">All other records</span>':`<select data-sv="${v}" data-si="${i}" data-sk="val" ${dis} aria-label="Value"><option value="">— Select —</option>${(sels.find(f=>f.k===r.f)?.o||[]).map(o=>`<option ${o===r.val?'selected':''}>${esc(o)}</option>`).join('')}</select>`}</td>
   <td><input data-sv="${v}" data-si="${i}" data-sk="prefix" value="${esc(r.prefix)}" ${dis} style="width:140px" aria-label="Prefix"></td>
   <td class="n"><input type="number" min="1" max="10" data-sv="${v}" data-si="${i}" data-sk="digits" value="${esc(r.digits)}" ${dis} aria-label="Digits"></td>
   <td class="n"><input type="number" min="1" data-sv="${v}" data-si="${i}" data-sk="start" value="${esc(r.start||1)}" ${dis} aria-label="Start at"></td>
   <td class="code">${r.prefix?esc(genWith(v,r,{date:today()})):'<span class="muted">—</span>'}</td>
   <td class="x">${i>=0&&!ro?`<button class="xbtn" data-act="serdel" data-sv="${v}" data-si="${i}" aria-label="Remove series">✕</button>`:''}</td></tr>`;
  return `<section class="tab"><h2>${esc(c.title)}<span class="sp"></span>${sels.length&&!ro?`<button class="btn sm" data-act="seradd" data-sv="${v}">+ Add series by ${esc(sels[0].l.toLowerCase())}</button>`:''}</h2>
  <div class="tablewrap"><table class="lines"><thead><tr><th>When</th><th>Is</th><th>Prefix</th><th>Digits</th><th>Start at</th><th>Next number</th><th></th></tr></thead><tbody>${(s.rules||[]).map(row).join('')}${row(s,-1)}</tbody></table></div></section>`};
 return `<div class="head"><div><div class="crumb">Setup</div><h1>Number Series</h1></div></div>
 ${ro?'':'<div class="pane"><button class="btn pri" data-act="sersave">Save series</button><span class="sep"></span><button class="btn" data-act="serreset">Restore defaults</button></div>'}
 <div class="note">Each new record takes the next free number for its series. Add a series by a field (for items: Item Type) to give records their own prefix, e.g. Raw Material → RM-00001, Packing Material → PM-00001. Records that match no series use the Default row. In a prefix, {FY} becomes the financial year (2627), {YYYY} the year, {MM} the month.</div>
 <h2 style="font-size:15px;margin:18px 0 10px">Masters</h2>${SER_MASTERS().map(card).join('')}
 <h2 style="font-size:15px;margin:18px 0 10px">Transactions</h2>${SER_TXNS().map(card).join('')}`}
const mrFor=mo=>list('mrs').filter(m=>m.mo===mo&&!['Rejected','Closed'].includes(m.status));
const deptName=c=>get('departments',c)?.name||c||'';
const mrPending=d=>(d.lines||[]).map(l=>({item:l.item,pend:+Math.max(0,n(l.qty)-n(l.issued)).toFixed(3)})).filter(x=>x.item&&x.pend>0);
const mrShort=d=>mrPending(d).filter(x=>isStocked(x.item)).map(x=>({...x,short:+Math.max(0,x.pend-Math.max(0,onHand(x.item,d.wh))).toFixed(3)})).filter(x=>x.short>0);
function allocTo(lines,item,qty,key){let left=qty;for(const l of lines.filter(x=>x.item===item)){const t=Math.min(left,n(l.qty)-n(l[key]));if(t>0){l[key]=+(n(l[key])+t).toFixed(3);left-=t}}return left}
async function prOrdered(po){if(!po.pr)return;const pr=get('prs',po.pr);if(!pr)return;const p=clone(pr);for(const l of po.lines||[])allocTo(p.lines,l.item,n(l.qty),'ordered');
 p.status=p.lines.every(x=>n(x.ordered)>=n(x.qty)-1e-6)?'Ordered':'Partially Ordered';p.log=[...(p.log||[]),{at:Date.now(),by:me.id||'',act:`Ordered on ${po.no}`}];await put('prs',sid(p.no),p)}
const bomOf=item=>list('boms').find(b=>b.item===item&&b.active!==false)||list('boms').find(b=>b.item===item);
function bomCost(b){if(!b)return 0;let s=0;for(const l of b.lines||[])s+=n(l.qty)*(1+n(l.scrap)/100)*avgCost(l.item);return s/(n(b.outQty)||1)}
function bomExtra(d){const ls=(d.lines||[]).filter(l=>l.item);if(!ls.length)return '';let tot=0;
 const rows=ls.map(l=>{const it=get('items',l.item)||{},q=n(l.qty)*(1+n(l.scrap)/100),c=avgCost(l.item),a=q*c;tot+=a;return `<tr><td class="code">${esc(l.item)}</td><td>${esc(it.name)}</td><td>${esc(it.type)}</td><td class="num">${q3(q)} ${esc(it.uom||'')}</td><td class="num">${fmt(c)}</td><td class="num">${fmt(a)}</td></tr>`}).join('');
 const per=tot/(n(d.outQty)||1),fg=get('items',d.item);
 return `<section class="tab"><h2>Material cost</h2><div class="tablewrap"><table><thead><tr><th>Component</th><th>Name</th><th>Type</th><th class="num">Qty incl. scrap</th><th class="num">Unit cost (₹)</th><th class="num">Cost (₹)</th></tr></thead><tbody>${rows}</tbody></table></div>
 <div class="totals"><span class="muted">Cost for ${q3(n(d.outQty)||1)} ${esc(fg?.uom||'unit')} <b>${inr(tot)}</b></span><span class="muted">Cost per unit <b>${inr(per)}</b></span>${n(fg?.salePrice)?`<span class="muted">Margin at sale price <b>${fmt((n(fg.salePrice)-per)/n(fg.salePrice)*100,1)}%</b></span>`:''}</div>
 <p class="hint" style="padding:0 14px 10px">Unit cost is the weighted average of receipts, or the item’s standard cost until it has been received.</p></section>`}
function stockCheck(v,d){if(!d.wh||['Posted','Issued','Closed','Rejected'].includes(d.status))return '';
 const rows=(d.lines||[]).filter(l=>l.item&&isStocked(l.item)).map(l=>({item:l.item,need:v==='mrs'?Math.max(0,n(l.qty)-n(l.issued)):n(l.qty)}));if(!rows.length)return '';
 return `<section class="tab"><h2>Stock in ${esc(d.wh)}</h2><div class="tablewrap"><table><thead><tr><th>Item</th><th>Name</th><th class="num">${v==='mrs'?'Still to issue':'To issue now'}</th><th class="num">In store</th><th>Availability</th></tr></thead><tbody>
 ${rows.map(r=>{const it=get('items',r.item)||{},oh=onHand(r.item,d.wh);return `<tr><td class="code">${esc(r.item)}</td><td>${esc(it.name)}</td><td class="num">${q3(r.need)} ${esc(it.uom||'')}</td><td class="num">${q3(oh)}</td><td>${oh>=r.need-1e-9?'<span class="pill p-good">Available</span>':`<span class="pill p-bad">Short ${q3(r.need-oh)}</span>`}</td></tr>`}).join('')}
 </tbody></table></div>${v==='mrs'&&mrShort(d).length?'<p class="hint" style="padding:0 14px 10px">Short items can be bought with “Raise PR for shortage” once this request is approved.</p>':''}</section>`}
function productRows(){const q=st.q.toLowerCase().trim();return list('items').filter(i=>isFG(i.type)).filter(i=>!q||(i.code+' '+i.name).toLowerCase().includes(q))
 .sort((a,b)=>String(a.code).localeCompare(String(b.code),undefined,{numeric:true}))
 .map(i=>{const b=bomOf(i.code),r=list('routings').find(x=>x.item===i.code&&x.active!==false),c=b?bomCost(b):0;return {i,b,r,c,m:n(i.salePrice)&&b?(n(i.salePrice)-c)/n(i.salePrice)*100:null}})}
function productsHTML(){const rows=productRows(),ce=can('items','c'),cb=can('boms','c')||can('boms','e');
 return `<div class="head"><div><div class="crumb">Masters</div><h1>Product Master</h1></div></div>
 <div class="pane">${ce?'<button class="btn pri" data-act="newprod">+ New product</button><span class="sep"></span>':''}<button class="btn" data-act="rep-xlsx">Export Excel</button><input class="search" id="pq" placeholder="Search products…" value="${esc(st.q)}" aria-label="Search products"></div>
 <div class="tablewrap"><table><thead><tr><th>Product code</th><th>Name</th><th>Type</th><th>Unit</th><th>BOM</th><th class="num">Components</th><th>Routing</th><th class="num">Material cost / unit (₹)</th><th class="num">Sale price (₹)</th><th class="num">Margin</th><th></th></tr></thead><tbody>
 ${rows.length?rows.map(({i,b,r,c,m})=>`<tr class="click" data-goto="items" data-id="${esc(sid(i.code))}"><td class="code">${esc(i.code)}</td><td>${esc(i.name)}</td><td>${esc(i.type)}</td><td>${esc(i.uom)}</td>
  <td>${b?`<span class="pill p-good">${esc(b.code)}</span>`:'<span class="pill p-warn">Not mapped</span>'}</td><td class="num">${b?(b.lines||[]).length:''}</td><td>${r?`<span class="code">${esc(r.code)}</span>`:'<span class="muted">—</span>'}</td>
  <td class="num">${b?fmt(c):''}</td><td class="num">${i.salePrice!=null&&i.salePrice!==''?fmt(i.salePrice):''}</td><td class="num">${m==null?'':`<span class="pill ${m<0?'p-bad':m<15?'p-warn':'p-good'}">${fmt(m,1)}%</span>`}</td>
  <td>${cb?(b?`<button class="btn sm" data-goto="boms" data-id="${esc(sid(b.code))}">Edit BOM</button>`:`<button class="btn sm wf" data-act="newbom" data-item="${esc(i.code)}">Map BOM</button>`):''}</td></tr>`).join('')
 :`<tr><td colspan="11" class="empty">${ready?'No products yet. Click “+ New product” to add what you manufacture, then map its BOM.':'Loading…'}</td></tr>`}
 </tbody></table></div>
 <p class="hint">Products are items of type Finished Good or Semi-Finished. Map each product to a BOM (its components) and a routing (its operations) before making production orders.</p>`}

