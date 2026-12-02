/* ---------- scheduling ---------- */
function shiftMin(){const [h,m]=String(company.shiftStart||'09:00').split(':').map(Number);return (h||0)*60+(m||0)}
const isOff=t=>(company.weeklyOff||'Sunday')==='Sunday'&&t.getDay()===0;
const dayAt=(t,plus,min)=>new Date(t.getFullYear(),t.getMonth(),t.getDate()+plus,0,min);
function addWork(start,mins,hpd){let t=new Date(start),left=mins;const s0=shiftMin(),len=Math.max(1,Math.min(24,hpd||8))*60;
 for(let g=0;g<5000;g++){if(isOff(t)){t=dayAt(t,1,s0);continue}const m=t.getHours()*60+t.getMinutes();
  if(m<s0){t=dayAt(t,0,s0);continue}if(m>=s0+len){t=dayAt(t,1,s0);continue}
  const av=s0+len-m;if(left<=av)return t.getTime()+left*6e4;left-=av;t=dayAt(t,1,s0)}return t.getTime()}
function scheduleOps(d,from){const rt=get('routings',d.routing);if(!rt)return [];
 const busy={};for(const m of list('prods'))if(m.no!==d.no&&['Released','In Progress'].includes(m.status))for(const o of m.ops||[])if(o.status!=='Done')busy[o.wc]=Math.max(busy[o.wc]||0,n(o.end));
 const done=(d.ops||[]).filter(o=>o.status==='Done');let prev=Math.max(from,...done.map(o=>n(o.end)),0);
 const ops=[...done];
 for(const l of [...(rt.lines||[])].sort((a,b)=>n(a.seq)-n(b.seq))){if(done.some(o=>o.seq===n(l.seq)))continue;
  const wc=get('workcenters',l.wc),hpd=n(wc?.hoursDay)||8,mins=Math.max(1,Math.round(n(l.setup)+n(l.run)*n(d.qty)));
  const st=addWork(Math.max(prev,busy[l.wc]||0),0,hpd),en=addWork(st,mins,hpd);busy[l.wc]=en;prev=en;
  ops.push({seq:n(l.seq),op:l.op,wc:l.wc,mins,start:st,end:en,status:'Pending'})}
 return ops.sort((a,b)=>a.seq-b.seq)}
const allOps=()=>list('prods').filter(m=>['Released','In Progress','Finished'].includes(m.status)).flatMap(m=>(m.ops||[]).map(o=>({...o,mo:m.no,item:m.item,qty:m.qty,mst:m.status})));

