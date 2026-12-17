/* ---------- Phase 2: pallet labels (100 x 120 mm), bin-wise stock, pallet pick to WIP ---------- */
const C128=['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'];
// Code 128 subset B (letters, digits, symbols); each pattern char is one bar/space element, bars at even positions
function code128Svg(text){const s=String(text||'');const v=[104];for(const ch of s){const c=ch.charCodeAt(0);if(c<32||c>126)return ''}
 for(const ch of s)v.push(ch.charCodeAt(0)-32);
 let sum=v[0];for(let i=1;i<v.length;i++)sum+=v[i]*i;v.push(sum%103);v.push(106);
 let x=10,r='';for(const code of v){const w=C128[code];for(let k=0;k<w.length;k++){const wd=+w[k];if(k%2===0)r+='<rect x="'+x+'" y="0" width="'+wd+'" height="1"/>';x+=wd}}
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(x+10)+' 1" preserveAspectRatio="none" class="bcs"><g fill="#000">'+r+'</g></svg>'}

function labelHTML(p){const it=get('items',p.item)||{},w=get('warehouses',p.wh)||{},bn=p.bin||(p.status==='At WIP'?'At WIP (no bin)':'Not put away');
 return '<div class="lbl"><div class="lh"><span>'+esc(company?.name||'')+'</span><span class="tag">PALLET / LPN LABEL</span></div>'
 +'<div class="bc">'+code128Svg(p.lpn)+'</div><div class="lpn">'+esc(p.lpn)+'</div>'
 +'<div class="iname">'+esc(it.name||p.item||'')+'</div>'
 +'<table class="g"><tr><td><small>Quantity</small><b>'+esc(q3(p.qty))+' '+esc(it.uom||'')+'</b></td><td><small>Bin location</small><b class="bin">'+esc(bn)+'</b></td></tr>'
 +'<tr><td><small>Batch / Lot</small><b>'+esc(p.batch||'—')+'</b></td><td><small>Expiry</small><b>'+esc(p.exp?fmtD(p.exp):'—')+'</b></td></tr>'
 +'<tr><td><small>Document</small><b>'+esc(p.grn||p.pick||'—')+'</b></td><td><small>Warehouse</small><b>'+esc(w.name||p.wh||'')+'</b></td></tr>'
 +'<tr><td colspan="2"><small>Supplier</small><b>'+esc(supName(p.supplier)||p.supplier||'—')+'</b></td></tr></table>'
 +'<div class="ft">Printed '+esc(fmtD(today()))+'</div></div>'}

// Prints one or more labels on a 100 x 120 mm page via a hidden frame (no popup)
function printLabels(lpns){const pals=[...new Set(lpns)].map(x=>get('pallets',x)).filter(Boolean);
 if(!pals.length){toast('No LPN found to print.',1);return}
 const css='@page{size:100mm 120mm;margin:0}html,body{margin:0;padding:0;font-family:Arial,Helvetica,sans-serif;color:#000}'
 +'.lbl{width:100mm;height:120mm;box-sizing:border-box;padding:4mm;overflow:hidden;page-break-after:always;display:flex;flex-direction:column;gap:2mm}'
 +'.lh{display:flex;justify-content:space-between;font-size:9pt;font-weight:700;border-bottom:1px solid #000;padding-bottom:1mm}'
 +'.tag{font-size:8pt;letter-spacing:.5px}.bc{height:26mm;border:0}.bcs{width:100%;height:100%;display:block}'
 +'.lpn{font-size:16pt;font-weight:700;text-align:center;letter-spacing:1px}.iname{font-size:14pt;font-weight:700;line-height:1.15;max-height:17mm;overflow:hidden}'
 +'table.g{width:100%;border-collapse:collapse;font-size:9pt}table.g td{border:1px solid #000;padding:1.5mm 2mm;vertical-align:top;width:50%}'
 +'small{display:block;font-size:7pt;text-transform:uppercase}b{font-size:11pt}.bin{font-size:18pt}.ft{margin-top:auto;font-size:7pt;text-align:right}';
 const html='<!doctype html><html><head><meta charset="utf-8"><title>Labels</title><style>'+css+'</style></head><body>'+pals.map(labelHTML).join('')+'</body></html>';
 const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);
 window.__lastLabelHTML=html;const w=f.contentWindow;w.document.open();w.document.write(html);w.document.close();
 setTimeout(()=>{try{w.focus();w.print()}finally{setTimeout(()=>f.remove(),3000)}},300)}

// Bin-wise stock: one row per pallet in a bin, plus one row per empty bin (sorted by bin code)
function binRows(){const used=new Set();const rows=list('pallets').filter(p=>n(p.qty)>1e-9&&inF(p.wh)).map(p=>{used.add(p.bin||'');const it=get('items',p.item)||{};
  return {bin:p.bin||(p.status==='At WIP'?'(WIP, no bin)':''),zone:get('bins',p.bin)?.zone||'',wh:p.wh||'',lpn:p.lpn,item:p.item,name:it.name||'',batch:p.batch||'',qty:n(p.qty),uom:it.uom||'',exp:p.exp||'',status:p.bin?p.status:(p.status==='At WIP'?'At WIP':'Not put away')}});
 for(const b of list('bins'))if(!used.has(b.code)&&inF(b.warehouse))rows.push({bin:b.code,zone:b.zone||'',wh:b.warehouse||'',lpn:'',item:'',name:'',batch:'',qty:0,uom:'',exp:'',status:'Empty'});
 return rows.sort((a,b)=>a.bin.localeCompare(b.bin,undefined,{numeric:true})||a.lpn.localeCompare(b.lpn))}
function binHTML(){const r=binRows(),occ=new Set(r.filter(x=>x.qty>0&&x.bin).map(x=>x.bin)),emp=r.filter(x=>x.status==='Empty').length;
 return `<div class="head"><div><div class="crumb">Inventory</div><h1>Bin-wise Stock</h1></div></div>
 <div class="tiles"><div class="tile"><div class="k">Bins</div><div class="v">${list('bins').length}</div></div><div class="tile"><div class="k">Occupied bins</div><div class="v">${occ.size}</div></div><div class="tile"><div class="k">Empty bins</div><div class="v">${emp}</div></div><div class="tile"><div class="k">Pallets on hand</div><div class="v">${r.filter(x=>x.lpn).length}</div></div></div>
 ${repPane('Search bin, LPN, item, batch…')}
 <div class="tablewrap"><table><thead><tr><th>Bin</th><th>Zone</th><th>Warehouse</th><th>LPN No.</th><th>Item Name</th><th>Batch / Lot</th><th class="num">Qty</th><th>Unit</th><th>Expiry</th><th>Status</th></tr></thead><tbody id="rrows"></tbody></table></div>
 <p class="hint">Each pallet sits in one bin. Empty bins are listed too. Pallets not yet put away show “Not put away”.</p>`}
function binFill(el,q,wait){let r=binRows();if(q)r=r.filter(x=>[x.bin,x.zone,x.lpn,x.name,x.item,x.batch,x.status].join(' ').toLowerCase().includes(q));
 el.innerHTML=r.length?r.map(x=>`<tr><td class="code">${esc(x.bin||'—')}</td><td>${esc(x.zone||'—')}</td><td>${whLbl(x.wh)}</td><td class="code">${esc(x.lpn||'—')}</td><td>${esc(x.name||'—')}</td><td class="code">${esc(x.batch||'—')}</td><td class="num">${x.lpn?q3(x.qty):'—'}</td><td>${esc(x.uom)}</td><td>${x.exp?esc(fmtD(x.exp)):'—'}</td><td>${esc(x.status)}</td></tr>`).join(''):`<tr><td colspan="10" class="empty">${wait?'No bins or pallets yet.':'Loading…'}</td></tr>`}
function binExport(){const r=binRows();exportAoa('bin_stock',['Bin','Zone','Warehouse','LPN No.','Item Name','Batch','Qty','Unit','Expiry','Status'],r.map(x=>[x.bin,x.zone,whName(x.wh)||x.wh,x.lpn,x.name,x.batch,x.lpn?+x.qty.toFixed(3):'',x.uom,x.exp,x.status]))}

// Warehouse is WIP, looked up by code
const whIsWip=c=>get('warehouses',c)?.type==='Work in Progress';
// Pallet pick to WIP (and return from WIP to a store): pallets move between warehouses as LPNs.
// Requirement: suggested pallets must add up to the requirement of each item (checked at post).
function pickSuggest(d){if(!d.wh){toast('Select the source warehouse first.',1);return}
 if(whIsWip(d.wh)){toast('Suggestion is for picking from a store. For a return from WIP, pick the LPNs on each line.',1);return}
 const req={};for(const l of d.lines||[])if(l.item&&n(l.qty)>0)req[l.item]=+((req[l.item]||0)+n(l.qty)).toFixed(3);
 d.reqs={...(d.reqs||{}),...req};
 const used={};for(const l of d.lines||[])if(l.lpn)used[l.lpn]=(used[l.lpn]||0)+n(l.qty);
 const byFefo=(a,b)=>(a.exp?0:1)-(b.exp?0:1)||String(a.exp||'').localeCompare(String(b.exp||''))||String(a.rcvd||'').localeCompare(String(b.rcvd||''))||a.lpn.localeCompare(b.lpn);
 const out=[];let short=0;
 for(const l of d.lines||[]){if(l.lpn||!l.item||n(l.qty)<=0){out.push(l);continue}
  let need=n(l.qty);
  const cand=list('pallets').filter(p=>p.item===l.item&&p.wh===d.wh&&p.status==='Put away'&&n(p.qty)-(used[p.lpn]||0)>1e-9).sort(byFefo);
  for(const p of cand){if(need<=1e-9)break;const q=+Math.min(n(p.qty)-(used[p.lpn]||0),need).toFixed(3);out.push({...l,lpn:p.lpn,qty:q});used[p.lpn]=(used[p.lpn]||0)+q;need=+(need-q).toFixed(3)}
  if(need>1e-9){short+=need;out.push({...l,lpn:'',qty:need})}}
 d.lines=out;
 toast(short>1e-9?'Short by '+q3(short)+' — no more pallets with stock for that item in this store.':'Pallets suggested (FEFO / FIFO).',short>1e-9?1:0)}

ACT.lpnpicks={
 post:async d=>{
  const back=whIsWip(d.wh);
  if(!d.wh)fail('Select the source warehouse.');if(!d.toWh)fail('Select the destination warehouse.');if(d.toWh===d.wh)fail('Source and destination must be different.');
  const L=(d.lines||[]).filter(l=>l.lpn||n(l.qty)>0);if(!L.length)fail('Add the pallets to move.');
  const per={};
  for(const l of L){const p=get('pallets',l.lpn);if(!p)fail((l.item?itemNm(l.item)+': ':'')+'select the LPN (pallet) for this line.');
   if(p.wh!==d.wh)fail(p.lpn+' is not in '+d.wh+'.');
   const okSt=back?'At WIP':'Put away';if(p.status!==okSt||(!back&&!p.bin))fail(p.lpn+' is '+p.status+'; '+(back?'only pallets at WIP can be returned.':'only pallets put away in a bin can be picked.'));
   const q=n(l.qty);if(!(q>0))fail(p.lpn+': enter the qty to move.');
   per[p.lpn]=(per[p.lpn]||0)+q;if(per[p.lpn]>n(p.qty)+1e-6)fail(p.lpn+': moving '+q3(per[p.lpn])+' but only '+q3(p.qty)+' is on the pallet.');
   l.item=p.item}
  if(d.reqs){const got={};for(const l of L)got[l.item]=+((got[l.item]||0)+n(l.qty)).toFixed(3);
   for(const it of Object.keys(d.reqs)){const g=got[it]||0;if(Math.abs(g-n(d.reqs[it]))>1e-6)fail(itemNm(it)+': requirement is '+q3(d.reqs[it])+' but pallets picked add up to '+q3(g)+'. Fix the pallet lines or press Suggest again.')}}
  d.lines=L;const dt=d.postDate||d.date,type=back?'Pallet Return to Store':'Pallet Pick to WIP';
  for(const [i,l] of L.entries()){const p=get('pallets',l.lpn),q=n(l.qty),rate=issueRate(p.item,p.batch||'');
   await addLedger([{id:'PKO-'+d.no+'-'+i,date:dt,type,ref:d.no,item:p.item,wh:d.wh,qty:-q,rate,party:d.toWh,batch:p.batch||'',sup:p.supplier||'',exp:p.exp||''},
    {id:'PKI-'+d.no+'-'+i,date:dt,type,ref:d.no,item:p.item,wh:d.toWh,qty:q,rate,party:d.wh,batch:p.batch||'',sup:p.supplier||'',exp:p.exp||''}]);
   const wl=p.lpn+'-'+d.no+'-'+(i+1);l.wipLpn=wl;
   await put('pallets',sid(wl),{lpn:wl,grn:p.grn||'',line:p.line??'',item:p.item,batch:p.batch||'',exp:p.exp||'',qty:q,wh:d.toWh,supplier:p.supplier||'',bin:l.wipBin||'',status:back?(l.wipBin?'Put away':'Pending put-away'):'At WIP',from:p.lpn,pick:d.no,rcvd:dt})}
  const left={};for(const l of L)left[l.lpn]=(left[l.lpn]||0)+n(l.qty);
  for(const lpn of Object.keys(left)){const p=get('pallets',lpn),rem=+(n(p.qty)-left[lpn]).toFixed(3);
   await put('pallets',sid(lpn),{...clone(p),qty:rem,status:rem<=1e-9?'Picked':(back?'At WIP':'Put away')})}
  d.status='Posted'},
 // Reverse a posted pick/return: only possible while the moved pallets are still untouched at their destination
 cancel:async d=>{
  const L=(d.lines||[]).filter(l=>l.lpn&&l.wipLpn);
  for(const l of L){const w=get('pallets',l.wipLpn);if(!w)fail(l.wipLpn+' not found.');if(n(w.qty)<n(l.qty)-1e-6)fail(l.wipLpn+' has already been used or moved; this pick can’t be cancelled.')}
  for(const l of L){const w=get('pallets',l.wipLpn),p=get('pallets',l.lpn);
   if(p){const back=whIsWip(p.wh);await put('pallets',sid(p.lpn),{...clone(p),qty:+(n(p.qty)+n(l.qty)).toFixed(3),status:back?'At WIP':(p.bin?'Put away':'Pending put-away')})}
   await del('pallets',sid(l.wipLpn))}
  for(const [id,e] of Object.entries(S.ledger||{}))if(e&&e.ref===d.no&&/^PK[OI]-/.test(id))await del('ledger',id);
  d.status='Cancelled'}};
WF.lpnpicks=d=>[d.status==='Draft'&&['post','Post pick to WIP','p'],d.status==='Posted'&&!whIsWip(d.wh)&&['cancel','Cancel pick (reverse)','p'],d.status==='Posted'&&whIsWip(d.wh)&&['cancel','Cancel return (reverse)','p']];
