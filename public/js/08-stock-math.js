/* ---------- stock math ---------- */
function onHand(item,wh){let q=0;for(const l of list('ledger'))if(l.item===item&&(!wh||l.wh===wh))q+=n(l.qty);return q}
// Batch costing: a batch-tracked item is costed batch by batch (moving average of that batch's own receipts and issues).
// Items not tracked by batch use the item's weighted average.
function batchRate(item,batch){const b=String(batch||'');if(!b)return avgCost(item);let q=0,v=0;for(const l of list('ledger'))if(l.item===item&&String(l.batch||'')===b){q+=n(l.qty);v+=n(l.value)}return q>1e-9?v/q:avgCost(item)}
function issueRate(item,batch){return isTracked(item)?batchRate(item,batch):avgCost(item)}
function avgCost(item){let q=0,v=0;for(const l of list('ledger'))if(l.item===item&&n(l.qty)>0){q+=n(l.qty);v+=n(l.qty)*n(l.rate)}return q?v/q:n(get('items',item)?.stdCost)}
function openPoQty(item){let q=0;for(const p of list('pos'))if(['Approved','Partially Received'].includes(p.status))for(const l of p.lines||[])if(l.item===item)q+=Math.max(0,n(l.qty)-n(l.recv));return q}
function docTotal(d){return (d.lines||[]).reduce((s,l)=>s+n(l.qty)*n(l.rate),0)}
function bomReq(d){const b=get('boms',d.bom);if(!b)return[];const f=n(d.qty)/(n(b.outQty)||1);
 return (b.lines||[]).filter(l=>l.item).map(l=>({item:l.item,qty:+(n(l.qty)*f*(1+n(l.scrap)/100)).toFixed(3)}))}
// Stock is kept per item + warehouse + batch + supplier (l.sup; older entries have none).
function batchBal(item,wh){const m={};for(const l of list('ledger'))if(l.item===item&&l.wh===wh){const b=l.batch||'',sp=l.sup||'';const r=(m[b+'|'+sp]??={batch:b,sup:sp,qty:0,first:'9999',exp:''});r.qty+=n(l.qty);if(n(l.qty)>0){if(String(l.date)<r.first)r.first=l.date;if(l.exp)r.exp=l.exp}}
 return Object.values(m).filter(r=>r.qty>1e-9).sort((a,b)=>(a.exp||'9999').localeCompare(b.exp||'9999')||a.first.localeCompare(b.first))}
const batchQty=(item,wh,batch,sup)=>batchBal(item,wh).filter(x=>(!batch||x.batch===batch)&&(!sup||x.sup===sup)).reduce((t,x)=>t+x.qty,0);
// Take qty out FEFO / FIFO, optionally only from one batch and / or one supplier's stock.
function alloc(item,wh,qty,pref,sup){if(!isStocked(item))return [{batch:'',sup:sup||'',qty,exp:''}];
 const bal=batchBal(item,wh).filter(x=>(!pref||x.batch===pref)&&(!sup||x.sup===sup)),tot=bal.reduce((s,b)=>s+b.qty,0);
 if(tot<qty-1e-6)fail(`${item}${pref?' batch '+pref:''}${sup?' from '+sup:''}: only ${q3(tot)} in ${wh}, need ${q3(qty)}.`);
 const out=[];let left=qty;for(const b of bal){if(left<=1e-9)break;const t=Math.min(left,b.qty);out.push({batch:b.batch,sup:b.sup,qty:+t.toFixed(3),exp:b.exp});left-=t}return out}
const oneSup=al=>{const u=[...new Set(al.map(a=>a.sup||''))];return u.length===1?u[0]:''};
const isTracked=item=>!!get('items',item)?.batchTracked;
const expOn=item=>{const it=get('items',item);if(!it)return false;return it.expReq===undefined||it.expReq===null?n(it.shelfDays)>0:!!it.expReq};
const expFor=(item,date)=>{if(!expOn(item))return '';const s=n(get('items',item)?.shelfDays);return s>0?addDays(date,s):''};
async function addLedger(rows){for(const r of rows.filter(r=>isStocked(r.item))){const id=sid(r.id);delete r.id;await put('ledger',id,{batch:'',exp:'',...r,value:+(n(r.qty)*n(r.rate)).toFixed(2),ts:Date.now(),by:me.id||''})}}

