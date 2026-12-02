/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sid=v=>{let s=String(v??'').trim().replace(/[^A-Za-z0-9_\-.~:@+]/g,'_');if(!s||s==='.'||s==='..')s='_'+s;return s.slice(0,180)};
const today=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const addDays=(ds,k)=>{const d=new Date(ds+'T00:00');d.setDate(d.getDate()+k);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const DAYMS=864e5;
const n=v=>{const x=parseFloat(String(v??'').replace(/,/g,''));return isFinite(x)?x:0};
const fmt=(v,d=2)=>Number(v||0).toLocaleString('en-IN',{minimumFractionDigits:d,maximumFractionDigits:d});
const q3=v=>fmt(v,Number.isInteger(+v)?0:3);
const inr=v=>'₹'+fmt(v);
// Dashboard money in crore (₹1 Cr = 1,00,00,000); hover shows the full amount.
const crore=v=>{v=n(v);const c=v/1e7,d=Math.abs(c)>=0.01||c===0?2:4;return `<span title="${inr(v)}">₹${c.toLocaleString('en-IN',{minimumFractionDigits:d,maximumFractionDigits:d})} Cr</span>`};
const clone=o=>JSON.parse(JSON.stringify(o??{}));
const fmtDT=ms=>ms?new Date(ms).toLocaleString('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hour12:false}):'';
const fmtD=s=>s?new Date(s+'T00:00').toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}):'';
function toast(msg,err){const t=document.createElement('div');t.className='t'+(err?' err':'');t.textContent=msg;$('#toast').appendChild(t);setTimeout(()=>t.remove(),err?5200:2600)}

