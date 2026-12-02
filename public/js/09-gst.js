/* ---------- GST ---------- */
const sameState=(a,b)=>a&&b&&String(a).toLowerCase()===String(b).toLowerCase();
function gstCalc(d){const zero=d.pos===EXPORT_ST?'export':d.pos===IMPORT_ST?'import':'',intra=!zero&&sameState(company.state,d.pos);let tx=0,tax=0;const rates={};
 for(const l of d.lines||[]){const t=n(l.qty)*n(l.rate),g=zero?0:t*n(l.gst)/100;tx+=t;tax+=g;const k=n(l.gst);(rates[k]??={taxable:0,tax:0});rates[k].taxable+=t;rates[k].tax+=g}
 const gross=tx+tax,total=Math.round(gross);return {zero,intra,taxable:tx,tax,cgst:intra?tax/2:0,sgst:intra?tax/2:0,igst:intra?0:tax,round:total-gross,total,rates}}
function words(num){const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
 const two=x=>x<20?a[x]:b[Math.floor(x/10)]+(x%10?' '+a[x%10]:''),three=x=>(x>=100?a[Math.floor(x/100)]+' Hundred'+(x%100?' ':''):'')+(x%100?two(x%100):'');
 let x=Math.floor(num),r='';const cr=Math.floor(x/1e7);x%=1e7;const lk=Math.floor(x/1e5);x%=1e5;const th=Math.floor(x/1e3);x%=1e3;
 if(cr)r+=three(cr)+' Crore ';if(lk)r+=two(lk)+' Lakh ';if(th)r+=two(th)+' Thousand ';if(x)r+=three(x);return 'Rupees '+(r.trim()||'Zero')+' Only'}

