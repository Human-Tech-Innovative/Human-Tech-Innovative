/* ---------- batch + supplier on every record: read from the stock ledger (what was really moved), so old records show it too ---------- */
const BATCH_SIGN={mins:-1,mtns:-1,dispatches:-1,sinv:-1,prods:-1,grns:1,mrets:1,rgprets:1};
function lineBatchText(d,l,v){const sign=BATCH_SIGN[v]??(n(l.qty)>=0?1:-1);
 const rows=Object.values(S.ledger||{}).filter(e=>e.ref===d.no&&e.item===l.item&&Math.sign(n(e.qty))===sign);
 const m=new Map();for(const e of rows){const k=(e.batch||'')+'|'+(e.sup||'');const r=m.get(k)||{batch:e.batch||'',sup:e.sup||'',qty:0};r.qty+=Math.abs(n(e.qty));m.set(k,r)}
 if(!m.size){const b=String(l.batch||'');if(!b||/[×,]/.test(b))return '—';return esc(b)+(l.sup?' · '+esc(l.sup):'')}
 return [...m.values()].map(r=>`${esc(r.batch||'(no batch)')}${r.sup?' · '+esc(r.sup):''} × ${q3(r.qty)}`).join('<br>')}

