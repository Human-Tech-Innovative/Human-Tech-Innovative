/* ---------- HR: leave, attendance ---------- */
const dq=x=>String(+(+x||0).toFixed(2));
const dayName=d=>WEEKDAYS[new Date(d+'T00:00:00Z').getUTCDay()];
const hrAll=v=>isAdmin()||can(v,'a')||can('employees','e')||(['attreg','leavebal'].includes(v)&&can('lvapps','a'));
const rosterOn=(emp,d)=>emp&&d?S.rosters?.[sid(emp+'@'+payMonthOf(d))]?.days?.[d.slice(8,10)]||'':'';
const empShift=(e,d)=>(d&&rosterOn(e?.code,d)&&rosterOn(e?.code,d)!=='WO'&&get('shifts',rosterOn(e?.code,d)))||get('shifts',e?.shift)||list('shifts').filter(x=>x.active!==false)[0]||{start:company.shiftStart||'09:00',end:'17:30',grace:10,fullHrs:8,halfHrs:4};
const isWO=(e,d)=>{const r=rosterOn(e?.code,d);if(r)return r==='WO';const w=e?.weeklyOff||company.weeklyOff||'Sunday';return w!=='None'&&dayName(d)===w};
const holidayOn=d=>list('holidays').find(h=>h.date===d&&h.active!==false);
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
function normD(v){if(v==null||v==='')return '';if(v instanceof Date){const d=new Date(v.getTime()-v.getTimezoneOffset()*60000);return d.toISOString().slice(0,10)}const s=String(v).trim();let m;
 if(m=s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
 if(m=s.match(/^(\d{1,2})[-\/. ](\d{1,2})[-\/. ](\d{2,4})/)){const y=m[3].length===2?'20'+m[3]:m[3];return `${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}
 if(m=s.match(/^(\d{1,2})[-\/. ]([A-Za-z]{3})[A-Za-z]*[-\/. ,]+(\d{2,4})/)){const mo=MON[m[2].toLowerCase()];if(mo){const y=m[3].length===2?'20'+m[3]:m[3];return `${y}-${String(mo).padStart(2,'0')}-${m[1].padStart(2,'0')}`}}
 return ''}
const tmin=t=>{const m=String(t||'').match(/^(\d{1,2}):(\d{2})/);return m?(+m[1])*60+(+m[2]):null};
function leaveDays(d){if(!d.from||!d.to||d.to<d.from)return 0;if(d.half&&d.from===d.to)return 0.5;const lt=get('leavetypes',d.ltype),e=get('employees',d.emp);let k=0;
 for(let x=d.from;x<=d.to;x=addDays(x,1))if(lt?.sandwich||!(isWO(e,x)||holidayOn(x)))k++;return k}
// Leave year = January–December. In the joining year the quota is pro-rata: months from joining to December
// (joined on or before the 15th → that month counts; after the 15th → from the next month), rounded to the nearest ½ day.
// EL: 1 day for every 20 days attended — present days, weekly offs, public holidays, approved leave and comp-offs (the paid days of the payroll).
// A month counts only after its salary is processed; the balance grows month by month.
const ltAccrual=lt=>lt.accrual||(lt.code==='EL'?'Earned on days attended':'Fixed days per year');
function earnedLeave(lt,emp,year){const per=n(lt.perDays)||20,y=String(year);let days=0;const months=[];
 for(const r of list('payruns'))if(['Processed','Paid'].includes(r.status)&&String(r.month||'').startsWith(y)){const l=(r.lines||[]).find(x=>x.emp===emp);if(l){days+=n(l.paid);months.push(r.month)}}
 return {q:Math.floor(days/per),days,per,months:months.sort(),rem:Math.round((days%per)*100)/100}}
function leaveQuota(lt,emp,year){if(ltAccrual(lt)==='Earned on days attended'){const x=earnedLeave(lt,emp,year);return {q:x.q,pro:false,earned:x}}const q=n(lt.quota);if(!q||lt.prorata===false)return {q,pro:false};const e=get('employees',emp),doj=e?.doj||'';
 if(!doj||doj.slice(0,4)!==String(year))return {q:String(year)<doj.slice(0,4)?0:q,pro:String(year)<doj.slice(0,4)};
 const m=+doj.slice(5,7)+(+doj.slice(8,10)>15?1:0),months=Math.max(0,13-m);return {q:Math.round(q*months/12*2)/2,pro:true,months}}
// carry forward: last year's closing balance comes in, up to the limit (C-Off 20, EL 40 by default); anything above is paid in December salary
function ltRule(lt){const co=!!lt.fromCredit||lt.code==='CO',el=lt.code==='EL',carry=lt.carry??(co||el),max=lt.carryMax===''||lt.carryMax==null?(co?20:el?40:0):n(lt.carryMax);
 return {carry,max,encash:lt.encash??(carry&&max>0),base:lt.encBase||(co?'Gross ÷ 30':'Basic + DA ÷ 26')}}
function leaveStart(emp){const e=get('employees',emp);let y=+String(e?.doj||'').slice(0,4)||0;if(!y){const ys=[...list('lvapps').filter(a=>a.emp===emp).map(a=>+String(a.from).slice(0,4)),...list('compoffs').filter(c=>c.emp===emp).map(c=>+String(c.workDate).slice(0,4))].filter(Boolean);y=ys.length?Math.min(...ys):+today().slice(0,4)}return y}
function leaveOpen(emp,ltype,year){const lt=get('leavetypes',ltype)||{},R0=ltRule(lt);if(!R0.carry||+year<=leaveStart(emp))return {open:0,lapsed:0};
 const p=leaveBal(emp,ltype,+year-1),close=Math.max(0,p.entitled-p.taken),open=R0.max>0?Math.min(R0.max,close):close;return {open,lapsed:close-open}}
function leaveBal(emp,ltype,year,skipNo){const lt=get('leavetypes',ltype)||{},y=String(year),apps=list('lvapps').filter(a=>a.emp===emp&&a.ltype===ltype&&String(a.from||'').slice(0,4)===y&&a.no!==skipNo);
 const taken=apps.filter(a=>a.status==='Approved').reduce((t,a)=>t+n(a.days),0),pending=apps.filter(a=>a.status==='Pending Approval').reduce((t,a)=>t+n(a.days),0);
 const credit=lt.fromCredit?list('compoffs').filter(c=>c.emp===emp&&c.status==='Approved'&&String(c.workDate||'').slice(0,4)===y).reduce((t,c)=>t+n(c.days),0):0;
 const op=leaveOpen(emp,ltype,y),lq=leaveQuota(lt,emp,y),entitled=lq.q+credit+op.open,limited=n(lt.quota)>0||!!lt.fromCredit||!!lq.earned;
 return {entitled,taken,pending,balance:entitled-taken-pending,limited,credit,open:op.open,pro:lq.pro,months:lq.months,full:n(lt.quota),earned:lq.earned}}
// December: days above the carry-forward limit, to be paid in salary
function encashDays(emp,ltype,year){const lt=get('leavetypes',ltype)||{},R0=ltRule(lt);if(!R0.carry||!R0.encash||!(R0.max>0))return 0;const b=leaveBal(emp,ltype,year);return Math.max(0,Math.round((b.entitled-b.taken-R0.max)*2)/2)}
// half day only when From = To and the leave type allows it; days worked out live as dates change
const lvHalfOK=d=>!!d.from&&d.from===d.to&&get('leavetypes',d.ltype)?.halfDay!==false;
function lvCalc(d){if(d.from&&(!d.to||d.to<d.from))d.to=d.from;if(!lvHalfOK(d))d.half=false;d.days=leaveDays(d);return d}
// comp-off: what the punch machine shows for the day worked
function coCheck(d){const e=get('employees',d.emp);if(!d.emp||!d.workDate)return null;const sh=empShift(e,d.workDate),pd=punchDay(d.emp,d.workDate),hol=holidayOn(d.workDate),wo=isWO(e,d.workDate);
 return {e,sh,pd,hol,wo,off:!!(hol||wo),hrs:pd&&!pd.miss?pd.hrs:0,full:n(sh.fullHrs||8),half:n(sh.halfHrs||4)}}
function coAuto(d){const c=coCheck(d);if(c&&c.hrs>0)d.days=c.hrs>=c.full?'1':c.hrs>=c.half?'0.5':d.days;return d}
const hhmm=m=>m==null?'—':String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
function coSummaryHTML(d){const c=coCheck(d);if(!c)return '<p class="muted">Pick the employee and the date worked to check the punch.</p>';const k=(l,v,h,bad)=>`<div class="kpi${bad?' bad':''}"><span>${l}</span><b>${v}</b>${h?`<small>${h}</small>`:''}</div>`;
 const okDay=c.off,okP=c.pd&&!c.pd.miss,okH=c.hrs>=c.half;
 return `<div class="kpis">${k('Day type',c.hol?'Holiday':c.wo?'Weekly off':'Working day',c.hol?esc(c.hol.name):(rosterOn(d.emp,d.workDate)?`${esc(dayName(d.workDate))} · shift schedule: ${esc(rosterOn(d.emp,d.workDate))}`:`${esc(dayName(d.workDate))} · weekly off: ${esc(c.e?.weeklyOff||company.weeklyOff||'Sunday')}`),!okDay)}
 ${k('Punch in / out',c.pd?`${hhmm(c.pd.i)} – ${hhmm(c.pd.o)}`:'No punch',c.pd?.miss?'in or out missing':'',!okP)}${k('Hours worked',c.hrs?c.hrs.toFixed(1)+' h':'—',`full day ${c.full} h · half day ${c.half} h`,!okH)}
 ${k('Eligible',okDay&&okP&&okH?(c.hrs>=c.full?'1 day':'½ day'):'Not eligible',okDay?(okP?(okH?'':'less than a half day'):'add the punch in Punch Data'):'comp-off is only for work on a weekly off or holiday')}</div>`}
function lvSummaryHTML(d){if(!d.emp||!d.ltype)return '<p class="muted">Pick the employee and leave type to see the balance.</p>';const y=(d.from||today()).slice(0,4),b=leaveBal(d.emp,d.ltype,y,d.no),days=leaveDays(d);
 const k=(l,v,h)=>`<div class="kpi"><span>${l}</span><b>${v}</b>${h?`<small>${h}</small>`:''}</div>`;
 return `<div class="kpis">${k('Entitled '+y,b.limited?dq(b.entitled):'No limit',[b.earned?`earned ${dq(b.earned.q)} from ${dq(b.earned.days)} days (${b.earned.months.length} month${b.earned.months.length===1?'':'s'} paid) · ${dq(b.earned.rem)} days towards the next`:'',b.open?`incl. ${dq(b.open)} carried from ${+y-1}`:'',b.pro?`pro-rata: ${b.months} of 12 months (full year ${dq(b.full)})`:'',b.credit?`incl. ${dq(b.credit)} comp-off credit`:''].filter(Boolean).join(' · '))}${k('Taken',dq(b.taken))}${k('Pending approval',dq(b.pending))}${k('Available',b.limited?dq(b.balance):'—')}${k('This application',dq(days)+' day(s)',d.from&&d.to?`${fmtD(d.from)} → ${fmtD(d.to)}`:'')}</div>`}
// Out time of an entry in minutes. 00:00 after an In time means "not punched out yet".
function outMin(p){const o=tmin(p.outTime);return o===0&&tmin(p.inTime)>0?null:o}
function punchDay(emp,d,P){const r=P?P[emp+'|'+d]:list('punches').filter(p=>p.emp===emp&&(normD(p.date)||p.date)===d);if(!r||!r.length)return null;
 const ins=r.map(p=>tmin(p.inTime)).filter(x=>x!=null),outs=r.map(outMin).filter(x=>x!=null);const i=ins.length?Math.min(...ins):null;let o=outs.length?Math.max(...outs):null;
 if(i!=null&&o!=null&&o<i)o+=1440;return {i,o,hrs:i!=null&&o!=null?(o-i)/60:0,miss:i==null||o==null}}
/* Punch Data daily view: app punches are saved as separate In and Out rows, so group them per employee per date.
   Status follows the same rule as the attendance register: no In or no Out means a miss punch. */
function punchDaily(){const G={};for(const p of list('punches')){const d=normD(p.date)||p.date,k=p.emp+'|'+d;const g=(G[k]??={emp:p.emp,date:d,ins:[],outs:[],src:[],rem:[]});const i=tmin(p.inTime);if(i!=null)g.ins.push(i);const o=outMin(p);if(o!=null)g.outs.push(o);if(p.source&&!g.src.includes(p.source))g.src.push(p.source);if(p.remarks)g.rem.push(p.remarks)}
 return Object.values(G).map(g=>{const i=g.ins.length?Math.min(...g.ins):null,o=g.outs.length?Math.max(...g.outs):null;const e=get('employees',g.emp)||{};return {...g,i,o,name:e.name||'',status:i==null&&o==null?'No punch':i==null?'Miss In':o==null?'Miss Out':'Complete',pend:get('punchreqs',`PR-${g.emp}-${g.date}`)?.status==='Pending Approval'}})}
// Regularise a miss punch: HR enters the missing In / Out time with a reason; saved as a 'Regularised' punch entry
function punchRegulModal(emp,date,status){if(!can('punches','c')){toast('Only HR can regularise a punch.',1);return}
 st.preg={emp,date};const e=get('employees',emp)||{};const needIn=status==='Miss In'||status==='No punch',needOut=status==='Miss Out'||status==='No punch';
 modal(`<h2>Regularise punch — ${esc(e.name||emp)}</h2><p class="muted">${esc(fmtD(date))} · ${esc(status)}. Enter the missing time. It is saved as a Regularised punch entry, with the reason in Remarks.</p>
 <div class="fgrid">${needIn?`<div class="fld"><label for="pg-in">In Time</label><input type="time" id="pg-in"></div>`:''}${needOut?`<div class="fld"><label for="pg-out">Out Time</label><input type="time" id="pg-out"></div>`:''}<div class="fld" style="grid-column:1/-1"><label for="pg-why">Reason</label><input id="pg-why" placeholder="e.g. Forgot to punch out; approved by supervisor"></div></div>
 <div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn pri" data-act="pregsave">Save</button></div>`)}
async function punchRegulSave(){const g=st.preg||{},inT=document.getElementById('pg-in')?.value||'',outT=document.getElementById('pg-out')?.value||'',why=(document.getElementById('pg-why')?.value||'').trim();
 if(!g.emp){toast('Open Regularise from a miss punch row.',1);return}
 if(!inT&&!outT){toast('Enter the missing In or Out time.',1);return}
 if(!why){toast('Enter the reason.',1);return}
 if(inT&&outT&&outT<=inT){toast('Out time must be after In time.',1);return}
 const hms=new Date().toTimeString().slice(0,8).replace(/:/g,''),id=`RG-${g.emp}-${g.date}-${hms}`;
 try{await put('punches',sid(id),{id,emp:g.emp,date:g.date,inTime:inT,outTime:outT,source:'Regularised',remarks:'Regularised: '+why},1);st.preg=null;mclose();toast('Punch regularised');render()}catch(x){toast(x.message,1)}}
// Process miss punches for the current payroll cycle: first 2 per employee are auto-regularised (time from shift);
// the rest go to approval as Miss Punch Requests. Running it again does not repeat any day.
async function processMissPunches(M=curMonth()){if(!can('punches','c')){toast('Only HR can process miss punches.',1);return}
 const days=monthDays(M),td=today();
 const items=punchDaily().filter(g=>(g.status==='Miss In'||g.status==='Miss Out')&&days.includes(g.date)&&g.date<=td)
  .sort((a,b)=>String(a.emp).localeCompare(String(b.emp),undefined,{numeric:true})||String(a.date).localeCompare(String(b.date)));
 const used={};for(const p of list('punches'))if(p.source==='Auto-Regularised'&&days.includes(normD(p.date)||p.date))used[p.emp]=(used[p.emp]||0)+1;
 let auto=0,req=0,skip=0;
 for(const g of items){const e=get('employees',g.emp)||{},arId=`AR-${g.emp}-${g.date}`,prId=`PR-${g.emp}-${g.date}`;
  if(get('punches',arId)||get('punchreqs',prId)){skip++;continue}
  const sh=empShift(e,g.date),tIn=g.i==null?(sh.start||''):'',tOut=g.o==null?(sh.end||''):'';
  if((used[g.emp]||0)<2){used[g.emp]=(used[g.emp]||0)+1;
   await put('punches',sid(arId),{id:arId,emp:g.emp,date:g.date,inTime:tIn,outTime:tOut,source:'Auto-Regularised',remarks:`Auto-regularised: miss punch ${used[g.emp]} of 2 allowed in this cycle; time from shift ${sh.name||sh.code||''}`},1);auto++}
  else{const doc={no:prId,emp:g.emp,date:g.date,inTime:tIn,outTime:tOut,reason:'Miss punch beyond the 2 allowed in this payroll cycle',status:'Draft'};
   await FLOWACT.fsubmit(doc,'punchreqs');await put('punchreqs',sid(prId),doc,1);req++}}
 toast(`${auto} auto-regularised, ${req} sent for approval, ${skip} already processed`);render()}
function punchDailyFill(c,el){const q=st.q.toLowerCase().trim();
 const rows=punchDaily().filter(g=>(!q||(g.emp+' '+g.name+' '+g.date+' '+g.status).toLowerCase().includes(q))&&(!st.pmiss||g.status!=='Complete'))
  .sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(a.emp).localeCompare(String(b.emp),undefined,{numeric:true}));
 const K={emp:g=>`<td class="code">${esc(g.emp)}</td>`,name:g=>`<td>${esc(g.name)}</td>`,date:g=>`<td>${esc(fmtD(g.date))}</td>`,
  inTime:g=>`<td class="code">${g.i==null?'<span class="muted">—</span>':hhmm(g.i)}</td>`,outTime:g=>`<td class="code">${g.o==null?'<span class="muted">—</span>':hhmm(g.o)}</td>`,
  source:g=>`<td>${esc(g.src.join(', ')||'—')}</td>`,
  status:g=>`<td>${g.pend?'<span class="pill p-warn">Pending approval</span>':`<span class="pill ${g.status==='Complete'?'p-good':g.status==='No punch'?'':'p-bad'}">${esc(g.status)}</span>`}${g.status!=='Complete'&&!g.pend&&can('punches','c')?` <button class="btn" data-act="pregul" data-emp="${esc(g.emp)}" data-date="${esc(g.date)}" data-st="${esc(g.status)}">Regularise</button>`:''}</td>`,
  remarks:g=>`<td>${esc(g.rem.join('; '))}</td>`};
 el.innerHTML=rows.length?rows.map(g=>`<tr>${c.daily.cols.map(k=>K[k](g)).join('')}</tr>`).join(''):`<tr><td colspan="${c.daily.cols.length}" class="empty">${st.pmiss?'No miss punches.':'No punch data yet.'}</td></tr>`}
function attDay(e,d,ctx){if(e.doj&&d<e.doj)return {c:'',paid:0};if(e.dol&&d>e.dol)return {c:'',paid:0};if(d>today())return {c:'',paid:0};
 const sh=ctx.shift(e,d),pd=punchDay(e.code,d,ctx.P),hol=ctx.hol[d],wo=isWO(e,d),lv=ctx.lv(e.code,d),ot=otHours(e,d,sh,pd,!!(hol||wo),ctx);
 const late=!!(pd&&pd.i!=null&&pd.i>tmin(sh.start)+n(sh.grace))&&!ctx.LC?.has(e.code+'|'+d);let st=null;
 if(pd&&!pd.miss)st=pd.hrs>=n(sh.fullHrs||8)?'P':pd.hrs>=n(sh.halfHrs||4)?'HD':'A';else if(pd&&pd.miss)st='MP';
 const w=st==='P'||st==='HD';
 if(hol)return {c:w?'H*':'H',paid:1,worked:w,ot};
 if(wo)return {c:w?'WO*':'WO',paid:1,worked:w,ot};
 if(lv){const lt=get('leavetypes',lv.ltype)||{},half=lv.half&&lv.from===lv.to,code=lt.code||lv.ltype||'L';
  if(half)return {c:(w?'HD':'A')+'/'+code,paid:(lt.paid!==false?0.5:0)+(w?0.5:0),leave:0.5,late};
  return {c:code,paid:lt.paid!==false?1:0,leave:1}}
 return {c:st||'A',paid:st==='P'?1:st==='HD'?0.5:0,late,ot}}
// Overtime: on a working day, hours beyond the shift length; on a weekly off / holiday, all hours worked — unless a comp-off is taken for that day.
// Only for employees marked “Eligible for overtime”, in shifts that count OT; below the company minimum it is ignored; rounded down to ½ hour.
function shiftLen(sh){const a=tmin(sh.start),b=tmin(sh.end);if(a==null||b==null)return n(sh.fullHrs||8);return ((b-a+1440)%1440||1440)/60}
function otHours(e,d,sh,pd,off,ctx){if(!e?.otEligible||sh?.otAllowed===false||!pd||pd.miss)return 0;if(off&&ctx?.CO?.has(e.code+'|'+d))return 0;
 const x=off?pd.hrs:pd.hrs-shiftLen(sh);if(x*60<(company.otMin===''||company.otMin==null?30:n(company.otMin)))return 0;return Math.floor(x*2)/2}
function attCtx(){const P={};for(const p of list('punches'))(P[p.emp+'|'+(normD(p.date)||p.date)]??=[]).push(p);const hol={};for(const h of list('holidays'))if(h.active!==false)hol[h.date]=h;
 const L={};for(const a of list('lvapps'))if(a.status==='Approved')(L[a.emp]??=[]).push(a);const lvCount=(a,d)=>{const lt=get('leavetypes',a.ltype);return lt?.sandwich||!(isWO(get('employees',a.emp),d)||hol[d])};
 const CO=new Set(list('compoffs').filter(c=>!['Rejected','Cancelled'].includes(c.status)).map(c=>c.emp+'|'+c.workDate));
 const LC=new Set(list('eops').filter(x=>x.type==='Late Coming'&&['Approved','Completed'].includes(x.status)).map(x=>x.emp+'|'+x.date));
 return {P,hol,CO,LC,shift:empShift,lv:(emp,d)=>(L[emp]||[]).find(a=>a.from<=d&&a.to>=d&&lvCount(a,d))}}
// Payroll cycle: pay month M runs from the cycle start day of the previous month to the day before it in M.
// Company Profile → Payroll cycle (default 26): 26 → 26 Dec to 25 Jan for pay month Jan. 1 = calendar month.
const payStartDay=()=>{const v=parseInt(company?.payStart,10);return v>=1&&v<=28?v:26};
const monthDays=m=>{const [y,mo]=m.split('-').map(Number),s=payStartDay(),a=s===1?Date.UTC(y,mo-1,1):Date.UTC(y,mo-2,s),b=s===1?Date.UTC(y,mo,0):Date.UTC(y,mo-1,s-1),out=[];for(let t=a;t<=b;t+=864e5)out.push(new Date(t).toISOString().slice(0,10));return out};
const cycleLabel=m=>{const dd=monthDays(m);return dd.length?fmtD(dd[0])+' to '+fmtD(dd.at(-1)):''};
// Pay month of a date (YYYY-MM-DD): on or after the cycle start day, the date belongs to the next month's cycle
const payMonthOf=iso=>{const s=payStartDay(),[y,mo,dd]=String(iso).split('-').map(Number);const k=s>1&&dd>=s?mo+1:mo;return new Date(Date.UTC(y,k-1,1)).toISOString().slice(0,7)};
const shiftMonth=(m,k)=>{const [y,mo]=m.split('-').map(Number);return new Date(Date.UTC(y,mo-1+k,1)).toISOString().slice(0,7)};
const ATT_CLS={P:'a-p',HD:'a-hd',A:'a-a',MP:'a-mp',WO:'a-wo','WO*':'a-wow',H:'a-h','H*':'a-hw'};
function attRows(month,dept,q,every){const ctx=attCtx(),days=monthDays(month),me0=myEmp(),all=every||hrAll('attreg');
 return list('employees').filter(e=>(all||e.code===me0)&&(!dept||e.dept===dept)&&(!q||(e.code+' '+e.name).toLowerCase().includes(q))&&!(e.doj&&e.doj>days.at(-1))&&!(e.dol&&e.dol<days[0]))
  .sort((a,b)=>String(a.code).localeCompare(String(b.code),undefined,{numeric:true})).map(e=>{const cells=days.map(d=>attDay(e,d,ctx)),t={P:0,HD:0,A:0,L:0,WO:0,H:0,MP:0,late:0,paid:0,ot:0};
   for(const c of cells){if(!c.c)continue;const k=c.c.split('/')[0].replace('*','');if(c.leave)t.L+=c.leave;if(c.leave===0.5)t[k==='HD'?'P':'A']+=0.5;else if(k in t&&!c.leave)t[k]++;if(c.late)t.late++;t.ot+=c.ot||0;t.paid+=c.paid||0}return {e,cells,t}})}
function attRegHTML(){st.month=st.month||curMonth();const r=attRows(st.month,st.dfilt||'',(st.q||'').toLowerCase().trim()),days=monthDays(st.month);
 return `<div class="head"><div><div class="crumb">HR</div><h1>Attendance Register — ${esc(cycleLabel(st.month))}</h1></div></div>
 <div class="pane"><button class="btn" data-act="att-xlsx">Export Excel</button><label class="muted" for="mf2" style="margin-left:auto">Month</label><input type="month" id="mf2" class="search" style="flex:0 0 160px" value="${esc(st.month)}" max="${curMonth()}">
 <select class="search" id="dfilt" style="flex-basis:200px" aria-label="Department"><option value="">All departments</option>${list('departments').map(d=>`<option value="${esc(d.code)}" ${st.dfilt===d.code?'selected':''}>${esc(d.name)}</option>`).join('')}</select>
 <input class="search" id="rq2" placeholder="Search employee…" value="${esc(st.q||'')}"></div>
 <div class="tablewrap att"><table class="att"><thead><tr><th class="stick">Employee</th>${days.map(d=>`<th class="c${dayName(d)==='Sunday'?' wo':''}">${+d.slice(8)}<br><small>${dayName(d).slice(0,2)}</small></th>`).join('')}<th class="num">P</th><th class="num">½</th><th class="num">A</th><th class="num">Leave</th><th class="num">WO</th><th class="num">H</th><th class="num">MP</th><th class="num">Late</th><th class="num">OT h</th><th class="num">Paid days</th></tr></thead>
 <tbody>${r.map(x=>`<tr><td class="stick"><b>${esc(empFull(x.e))}</b><br><small class="muted code">${esc(x.e.code)}${x.e.dept?' · '+esc(get('departments',x.e.dept)?.name||x.e.dept):''}</small></td>${x.cells.map((c,i)=>`<td class="c ${ATT_CLS[c.c.split('/')[0]]&&!c.leave?ATT_CLS[c.c.split('/')[0]]:(c.leave?'a-l':'')}${c.late?' late':''}" title="${esc(rosterOn(x.e.code,days[i])?'Shift '+rosterOn(x.e.code,days[i]):'')}${c.ot?' · OT '+dq(c.ot)+' h':''}">${esc(c.c)}${c.ot?`<sup class="ot">${dq(c.ot)}</sup>`:''}</td>`).join('')}
  <td class="num">${dq(x.t.P)}</td><td class="num">${x.t.HD}</td><td class="num">${dq(x.t.A)}</td><td class="num">${dq(x.t.L)}</td><td class="num">${x.t.WO}</td><td class="num">${x.t.H}</td><td class="num">${x.t.MP}</td><td class="num">${x.t.late}</td><td class="num">${x.t.ot?dq(x.t.ot):''}</td><td class="num"><b>${dq(x.t.paid)}</b></td></tr>`).join('')||`<tr><td colspan="${days.length+11}" class="empty">No employees for this month.</td></tr>`}</tbody></table></div>
 <p class="hint">P present · HD / ½ half day · A absent · MP miss punch (in or out missing — add a Regularised punch) · CL / SL / EL / CO … approved leave · WO weekly off · H holiday · * worked on weekly off / holiday (comp-off or OT) · small blue number = OT hours · red corner = late beyond grace. Shifts and weekly offs follow the Shift Schedule where one is uploaded. Paid days = present + ½ half days + paid leave + weekly offs + holidays.</p>`}
function leaveBalHTML(){const y=st.year||today().slice(0,4),types=list('leavetypes').filter(t=>t.active!==false),me0=myEmp(),all=hrAll('leavebal'),q=(st.q||'').toLowerCase().trim();
 const emps=list('employees').filter(e=>(e.active!==false||String(e.dol||'').slice(0,4)>=y)&&(all||e.code===me0)&&(!st.dfilt||e.dept===st.dfilt)&&(!q||(e.code+' '+e.name).toLowerCase().includes(q))).sort((a,b)=>String(a.code).localeCompare(String(b.code),undefined,{numeric:true}));
 return `<div class="head"><div><div class="crumb">HR</div><h1>Leave Balance — ${esc(y)}</h1></div></div>
 <div class="pane"><button class="btn" data-act="lb-xlsx">Export Excel</button><label class="muted" for="yf" style="margin-left:auto">Year</label><input type="number" id="yf" class="search" style="flex:0 0 110px" value="${esc(y)}">
 <select class="search" id="dfilt" style="flex-basis:200px" aria-label="Department"><option value="">All departments</option>${list('departments').map(d=>`<option value="${esc(d.code)}" ${st.dfilt===d.code?'selected':''}>${esc(d.name)}</option>`).join('')}</select><input class="search" id="rq2" placeholder="Search employee…" value="${esc(st.q||'')}"></div>
 <div class="tablewrap"><table><thead><tr><th>Employee</th><th>Department</th>${types.map(t=>`<th class="num">${esc(t.code)}<br><small class="muted">${esc(t.name)}</small></th>`).join('')}</tr></thead>
 <tbody>${emps.map(e=>`<tr><td><b>${esc(empFull(e))}</b> <span class="muted code">${esc(e.code)}</span></td><td>${esc(get('departments',e.dept)?.name||'')}</td>${types.map(t=>{const b=leaveBal(e.code,t.code,y);return `<td class="num">${b.limited?`<b>${dq(b.balance)}</b>`:'—'}<br><small class="muted">taken ${dq(b.taken)}${b.pending?`, pending ${dq(b.pending)}`:''}${b.limited?` of ${dq(b.entitled)}${b.pro?' (pro-rata)':''}`:''}${b.open?`<br>carried ${dq(b.open)}`:''}${b.earned?`<br>earned ${dq(b.earned.q)} · ${dq(b.earned.days)} days`:''}</small></td>`}).join('')}</tr>`).join('')||`<tr><td colspan="${types.length+2}" class="empty">No employees.</td></tr>`}</tbody></table></div>
 <p class="hint">Leave year is January–December. EL is earned at 1 day for every 20 days attended (present, weekly off, holiday, approved leave and comp-off) and is added after each month’s salary is processed. Balance = carried forward from last year (up to the limit in Leave Types) + days per year (pro-rata in the joining year) + approved comp-offs − approved − pending leave. Days above the carry-forward limit are paid in the December salary. Add standard leave types from Leave Types if the table is empty.</p>`}
const HR_SEED={shifts:[{code:'G',name:'General',start:'09:00',end:'17:30',grace:10,fullHrs:8,halfHrs:4,night:false},{code:'A',name:'Shift A (Morning)',start:'06:00',end:'14:00',grace:10,fullHrs:7.5,halfHrs:4,night:false},
 {code:'B',name:'Shift B (Evening)',start:'14:00',end:'22:00',grace:10,fullHrs:7.5,halfHrs:4,night:false},{code:'C',name:'Shift C (Night)',start:'22:00',end:'06:00',grace:10,fullHrs:7.5,halfHrs:4,night:true}],
 leavetypes:[{code:'CL',name:'Casual Leave',quota:8,paid:true,halfDay:true,prorata:true},{code:'SL',name:'Sick Leave',quota:7,paid:true,halfDay:true,prorata:true},{code:'EL',name:'Earned / Privilege Leave',accrual:'Earned on days attended',perDays:20,quota:0,paid:true,halfDay:false,carry:true,carryMax:40,encash:true,encBase:'Basic + DA ÷ 26',prorata:false},
 {code:'CO',name:'Comp-Off',quota:0,paid:true,fromCredit:true,halfDay:true,carry:true,carryMax:20,encash:true,encBase:'Gross ÷ 30',prorata:false},{code:'LWP',name:'Leave Without Pay',quota:0,paid:false,halfDay:true,prorata:false}],
 meals:[{code:'BF',name:'Breakfast',rate:10,subsidy:15},{code:'LUN',name:'Lunch',rate:25,subsidy:35},{code:'DIN',name:'Dinner',rate:25,subsidy:35},{code:'TEA',name:'Tea / Snacks',rate:5,subsidy:5}]};

