/* ---------- one action at a time ----------
   From the first click until the work is finished, further clicks are ignored and (after a moment) a loader covers the screen.
   This stops double-clicks from saving the same entry twice. */
const BUSY={n:0};
// Rate corrected on a posted GRN: update its stock ledger values, its QC inspection and the ledger entries that QC made.
async function grnResync(d,old){const key=l=>l.item+'|'+(l.batch||''),rate={};for(const l of d.lines||[])rate[key(l)]=n(l.rate);
 const changed=(d.lines||[]).some((l,i)=>n(l.rate)!==n(old.lines?.[i]?.rate));
 if(changed){for(const [id,l] of Object.entries(S.ledger||{}))if(l.ref===d.no&&rate[key(l)]!=null&&n(l.rate)!==rate[key(l)])await put('ledger',id,{...l,rate:rate[key(l)],value:+(n(l.qty)*rate[key(l)]).toFixed(2)});
  for(const q of list('qcs').filter(q=>q.ref===d.no&&q.source==='GRN')){const x=clone(q);let ch=false;for(const l of x.lines||[])if(rate[key(l)]!=null&&n(l.rate)!==rate[key(l)]){l.rate=rate[key(l)];ch=true}
   if(ch){await put('qcs',sid(x.no),x);for(const [id,l] of Object.entries(S.ledger||{}))if(l.ref===x.no&&rate[key(l)]!=null&&n(l.rate)!==rate[key(l)])await put('ledger',id,{...l,rate:rate[key(l)],value:+(n(l.qty)*rate[key(l)]).toFixed(2)})}}}
 const x=clone(d);x.grand=gstCalc(x).total;const what=[['boe','bill of entry'],['docType','document type'],['invNo','document no.'],['invDate','document date'],['ewb','e-way bill no.'],['vehicle','vehicle no.'],['remarks','remarks']].filter(([k])=>(old[k]||'')!==(x[k]||'')).map(([,l])=>l);if(changed)what.push('rates');
 if(what.length){logAct(x,'Corrected after posting: '+what.join(', '));await put('grns',sid(x.no),x);st.draft=x}}

