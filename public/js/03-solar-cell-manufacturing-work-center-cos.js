/* ---------- solar cell manufacturing: work center costing, routing cost sheet ---------- */
const CELL_TECH=['Mono PERC','Bifacial PERC','TOPCon (n-type)','HJT','IBC','Other'];
const WAFER_AREA={'M10 (182 mm)':0.03307,'G12R (182 × 210 mm)':0.03822,'G12 (210 mm)':0.04410,'M6 (166 mm)':0.02743,'Other':0};
const WC_TYPES=['Wet Chemistry','Diffusion Furnace','LPCVD','PECVD','ALD','PVD / Sputtering','Laser','Screen Printing','Firing Furnace','Regeneration / Light Soaking','Cell Tester & Sorter','EL / AOI Inspection','Wafer Inspection','Automation & Handling','Packing','Utility','Machine','Assembly Line','Quality Check','Manual'];
// Process = what kind of step a work center can do. A routing operation names its process; "Load operations" picks the work center that does it.
const SOLAR_PROC=['Incoming wafer inspection','Texturing','Phosphorus diffusion (POCl3)','Boron diffusion','Laser selective emitter / doping','Wet etch / edge isolation / PSG-BSG removal',
 'Tunnel oxide + poly-Si (LPCVD)','Poly-Si doping & anneal','Wrap-around removal & clean','ALD passivation (Al2O3)','PECVD (SiNx / ARC)','Laser contact opening',
 'Screen printing (metallization)','Co-firing','Regeneration / LECO','IV test & sorting','EL / AOI inspection','Packing','Other'];
const PROC_OF_WC={'WC-IQC':['Incoming wafer inspection'],'WC-TEX':['Texturing'],'WC-DIF':['Phosphorus diffusion (POCl3)','Poly-Si doping & anneal'],'WC-BDIF':['Boron diffusion'],
 'WC-LSE':['Laser selective emitter / doping'],'WC-ETCH':['Wet etch / edge isolation / PSG-BSG removal','Wrap-around removal & clean'],'WC-LPCVD':['Tunnel oxide + poly-Si (LPCVD)'],
 'WC-ALD':['ALD passivation (Al2O3)'],'WC-PECVD':['PECVD (SiNx / ARC)'],'WC-LCO':['Laser contact opening'],'WC-SP':['Screen printing (metallization)'],'WC-FIR':['Co-firing'],
 'WC-REG':['Regeneration / LECO'],'WC-IV':['IV test & sorting'],'WC-EL':['EL / AOI inspection'],'WC-PACK':['Packing']};
const wcsFor=proc=>list('workcenters').filter(w=>w.active!==false&&(w.processes||[]).includes(proc));
let LINE_CTX=null;   // the routing line being drawn (for its work center list)
const WC_AREAS=['Front-end (Wet & Thermal)','Deposition','Metallization','Back-end (Test & Sort)','Packing','Utilities','Other'];
// machine-hour rate: (depreciation + maintenance + power + utilities) per machine × machines + labour, plus overhead
function wcCalc(d){d=d||{};const m=n(d.machines)||1,hDay=(n(d.shifts)&&n(d.hoursShift))?n(d.shifts)*n(d.hoursShift):(n(d.hoursDay)||24),dm=n(d.daysMonth)||30,yrH=hDay*dm*12,oee=(n(d.oee)||100)/100;
 const dep=yrH?n(d.assetValue)/(n(d.lifeYears)||7)/yrH:0,mnt=yrH?n(d.assetValue)*n(d.maintPct)/100/yrH:0,pow=n(d.kw)*n(d.kwhRate),utl=n(d.utilHr),lab=n(d.operators)*n(d.labourHr);
 const has=!!(n(d.assetValue)||n(d.kw)||n(d.utilHr)||n(d.operators)),base=m*(dep+mnt+pow+utl)+lab,oh=base*n(d.ohPct)/100;
 const costHr=has?base+oh:n(d.costHr),capHr=n(d.uph)?m*n(d.uph)*oee:n(d.capHr),conv=capHr?costHr/capHr:0;
 return {m,hDay,dm,yrH,dep:m*dep,mnt:m*mnt,pow:m*pow,utl:m*utl,lab,oh,has,costHr,capHr,conv,cons:n(d.consWafer),costWafer:conv+n(d.consWafer),monthCap:capHr*hDay*dm}}
function wcBeforeSave(d){const w=wcCalc(d);if(n(d.shifts)&&n(d.hoursShift))d.hoursDay=w.hDay;if(w.has)d.costHr=+w.costHr.toFixed(2);if(n(d.uph))d.capHr=+w.capHr.toFixed(1);d.costWafer=+w.costWafer.toFixed(4);d.monthCap=Math.round(w.monthCap)}
const rs4=v=>'₹'+n(v).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:4});
function wcSummaryHTML(d){const w=wcCalc(d),r=(l,v,h)=>`<tr><td>${l}</td><td class="num">${v}</td><td class="muted">${h||''}</td></tr>`;
 return `<div class="tablewrap"><table class="cs"><tbody>
 ${r('Working hours / year',q3(w.yrH),`${q3(w.hDay)} h/day × ${w.dm} days × 12`)}
 ${r('Depreciation / hr',fmt(w.dep),`${w.m} machine(s), straight line over ${n(d.lifeYears)||7} yrs`)}${r('Maintenance & spares / hr',fmt(w.mnt))}
 ${r('Power / hr',fmt(w.pow),`${n(d.kw)} kW × ₹${n(d.kwhRate)} × ${w.m}`)}${r('Utilities / hr',fmt(w.utl))}${r('Labour / hr',fmt(w.lab),`${n(d.operators)} operator(s) × ₹${n(d.labourHr)}`)}
 ${r('Overhead / hr',fmt(w.oh),`${n(d.ohPct)}%`)}<tr class="tot">${`<td>Machine-hour rate (₹ / hr)</td><td class="num">${fmt(w.costHr)}</td><td class="muted">${w.has?'calculated':'entered manually'}</td>`}</tr>
 ${r('Effective capacity (wafers / hr)',q3(w.capHr),n(d.uph)?`${w.m} × ${n(d.uph)} UPH × ${n(d.oee)||100}% OEE`:'entered manually')}${r('Capacity (wafers / month)',Math.round(w.monthCap).toLocaleString('en-IN'))}
 ${r('Conversion cost / wafer',rs4(w.conv))}${r('Consumables / wafer',rs4(w.cons))}<tr class="tot"><td>Cost / wafer at this work center</td><td class="num">${rs4(w.costWafer)}</td><td></td></tr>
 </tbody></table></div>`}
// one routing operation: conversion (machine-hour rate ÷ effective UPH) + consumables, per wafer
function opCost(l){const wc=get('workcenters',l.wc);if(!wc)return null;const w=wcCalc(wc),cons=l.cons!==''&&l.cons!=null?n(l.cons):w.cons;return {wc,w,conv:w.conv,cons,total:w.conv+cons,yield:(l.yield===''||l.yield==null?100:n(l.yield))/100}}
function rtgCalc(d){const cpw=n(d.cellsPerWafer)||1,ops=[];let cum=1,conv=0,cons=0,bott=null;
 for(const l of [...(d.lines||[])].sort((a,b)=>n(a.seq)-n(b.seq))){const c=opCost(l);if(!c){ops.push({l,c:null,cum});continue}cum*=c.yield;conv+=c.conv;cons+=c.cons;ops.push({l,c,cum});
  if(c.w.capHr&&(!bott||c.w.monthCap<bott.c.w.monthCap))bott={l,c}}
 const b=bomOf(d.item),mat=b?(b.lines||[]).reduce((t,x)=>t+n(x.qty)*(avgCost(x.item)||n(get('items',x.item)?.stdCost)),0)/(n(b.outQty)||1):0;
 const area=WAFER_AREA[d.waferSize]||0,wp=n(d.wp)||(area&&n(d.effTarget)?area*n(d.effTarget)/100*1000/cpw:0);
 const cell=cum>0?(mat+(conv+cons)/cpw)/cum:0,wafersMo=bott?bott.c.w.monthCap:0,cellsMo=wafersMo*cpw*cum;
 return {cpw,ops,cum,conv,cons,bom:b,mat,wp,cell,perWp:wp?cell/wp:0,bott,wafersMo,cellsMo,mw:cellsMo*wp/1e6}}
function moCostHTML(d){const rt=get('routings',d.routing),rc=rt?rtgCalc(rt):null,k=(l,v,h)=>`<div class="kpi"><span>${l}</span><b>${v}</b>${h?`<small>${h}</small>`:''}</div>`;
 if(d.status==='Finished'&&d.unitCost!=null)return `<div class="kpis">${k('Material consumed',inr(d.matCost??d.issuedValue))}${k('Conversion (routing)',inr(d.convCost||0),rc?`${q3((n(d.goodQty)+n(d.scrapQty))/rc.cpw)} wafers × ${rs4(rc.conv+rc.cons)}`:'No routing')}
  ${k('Total cost',inr(n(d.matCost??d.issuedValue)+n(d.convCost)))}${k('Unit cost (per good cell)',rs4(d.unitCost),`${q3(d.goodQty)} good, ${q3(d.scrapQty||0)} scrap`)}${k('Cost per Wp',d.costWp?rs4(d.costWp):'—')}</div>`;
 if(!rc)return '<p class="muted">Select a routing to see the estimated cost. Actual cost is shown after “Report as finished”.</p>';
 const q=n(d.qty);return `<div class="kpis">${k('Estimated cost per good cell',rs4(rc.cell),`routing ${esc(rt.code)}, line yield ${(rc.cum*100).toFixed(2)}%`)}${k('Estimated cost for this order',inr(rc.cell*q),`${q3(q)} cells`)}
  ${k('Wafers to start',q3(rc.cum?q/rc.cpw/rc.cum:0),'for the planned good qty')}${k('Cost per Wp',rc.perWp?rs4(rc.perWp):'—')}</div><p class="hint">Estimate from routing + BOM. Actual unit cost = materials consumed + routing conversion for all wafers processed (good + scrap), divided by good qty.</p>`}
function rtgBeforeSave(d){const cpw=n(d.cellsPerWafer)||1;for(const l of d.lines||[])if((l.run===''||l.run==null)&&l.wc){const w=wcCalc(get('workcenters',l.wc));if(w.capHr)l.run=+(60/(w.capHr*cpw)).toFixed(5)}}
function rtgSummaryHTML(d){const r=rtgCalc(d),pc=x=>(x*100).toFixed(2)+'%';
 const rows=r.ops.map(o=>o.c?`<tr><td class="code">${esc(o.l.seq)}</td><td>${esc(o.l.op||'')}${o.l.process?`<div class="muted" style="font-size:11.5px">${esc(o.l.process)}</div>`:''}</td><td class="code">${esc(o.l.wc)}</td><td class="num">${q3(o.c.w.capHr)}</td><td class="num">${rs4(o.c.conv)}</td><td class="num">${rs4(o.c.cons)}</td><td class="num">${rs4(o.c.total)}</td><td class="num">${pc(o.c.yield)}</td><td class="num">${pc(o.cum)}</td></tr>`
  :`<tr><td class="code">${esc(o.l.seq??'')}</td><td>${esc(o.l.op||'')}</td><td colspan="7" class="muted">Pick a work center</td></tr>`).join('');
 const k=(l,v,h)=>`<div class="kpi"><span>${l}</span><b>${v}</b>${h?`<small>${h}</small>`:''}</div>`;
 return `<div class="tablewrap"><table class="cs"><thead><tr><th>Op</th><th>Operation</th><th>Work Center</th><th class="num">Eff. wafers / hr</th><th class="num">Conversion ₹/wafer</th><th class="num">Consumables ₹/wafer</th><th class="num">Total ₹/wafer</th><th class="num">Step yield</th><th class="num">Cum. yield</th></tr></thead>
 <tbody>${rows||'<tr><td colspan="9" class="empty">Add operations, or load the PERC / TOPCon template.</td></tr>'}</tbody>
 <tfoot><tr class="tot"><td colspan="4">Per wafer started</td><td class="num">${rs4(r.conv)}</td><td class="num">${rs4(r.cons)}</td><td class="num">${rs4(r.conv+r.cons)}</td><td></td><td class="num">${pc(r.cum)}</td></tr></tfoot></table></div>
 <div class="kpis">${k('Material / cell (BOM)',rs4(r.mat),r.bom?`BOM ${esc(r.bom.code)} at average / standard cost`:'No active BOM for this item')}${k('Conversion + consumables / cell',rs4((r.conv+r.cons)/r.cpw),`${r.cpw} cell(s) per wafer`)}
 ${k('Cost per good cell',rs4(r.cell),`after ${pc(r.cum)} line yield`)}${k('Power per cell',r.wp?q3(r.wp)+' Wp':'—',n(d.wp)?'entered':(r.wp?`${n(d.effTarget)}% × ${WAFER_AREA[d.waferSize]} m²`:'enter efficiency & wafer size'))}
 ${k('Cost per Wp',r.perWp?rs4(r.perWp):'—')}${k('Bottleneck',r.bott?esc(r.bott.l.op):'—',r.bott?`${esc(r.bott.l.wc)}: ${Math.round(r.wafersMo).toLocaleString('en-IN')} wafers / month`:'')}
 ${k('Line output / month',r.cellsMo?Math.round(r.cellsMo).toLocaleString('en-IN')+' cells':'—',r.mw?q3(r.mw)+' MW':'')}</div>
 <p class="hint">Conversion ₹/wafer = work center machine-hour rate ÷ effective wafers per hour. Cost per good cell = (BOM material + conversion and consumables per cell) ÷ cumulative yield. Keep pastes and chemicals either in the BOM or as routing consumables, not both.</p>`}
// ---- indicative starting values for a solar cell line (edit to your actual machines and tariffs)
const SOLAR_WC=[
 ['WC-IQC','Incoming Wafer Inspection','Wafer Inspection','Front-end (Wet & Thermal)',1,7200,100,15,50,1,0.02,'Thickness, TTV, resistivity, micro-crack, lifetime'],
 ['WC-TEX','Alkaline Texturing Wet Bench','Wet Chemistry','Front-end (Wet & Thermal)',1,8000,450,150,1200,2,1.20,'KOH 1.5–2 % + additive, 80–85 °C, 6–8 min'],
 ['WC-DIF','POCl3 Diffusion Furnace','Diffusion Furnace','Front-end (Wet & Thermal)',2,4000,500,300,600,2,0.25,'5 tubes; 800–850 °C; Rsh 140–170 Ω/□'],
 ['WC-BDIF','Boron Diffusion Furnace (TOPCon)','Diffusion Furnace','Front-end (Wet & Thermal)',2,3500,550,320,650,2,0.35,'BCl3 / BBr3, 1000–1050 °C'],
 ['WC-LSE','Laser Selective Emitter','Laser','Front-end (Wet & Thermal)',1,7000,150,40,100,1,0.02,'Green ns laser on PSG'],
 ['WC-ETCH','Chain Etch / PSG Removal','Wet Chemistry','Front-end (Wet & Thermal)',1,7000,300,120,900,2,0.80,'HF / HNO3 single-side etch, HF dip'],
 ['WC-LPCVD','LPCVD Tunnel Oxide + Poly-Si (TOPCon)','LPCVD','Deposition',2,3000,900,400,800,2,0.90,'SiOx 1.2–1.5 nm + poly-Si 100–150 nm, 580–620 °C'],
 ['WC-ALD','Al2O3 ALD','ALD','Deposition',1,7000,400,150,400,1,0.15,'TMA + H2O, 4–8 nm'],
 ['WC-PECVD','SiNx PECVD','PECVD','Deposition',2,4500,600,250,700,2,0.35,'SiH4 / NH3, 75–80 nm, n ≈ 2.05'],
 ['WC-LCO','Laser Contact Opening','Laser','Metallization',1,7500,150,40,100,1,0.02,'Rear line opening'],
 ['WC-SP','Screen Printing Line','Screen Printing','Metallization',1,7200,600,120,200,3,8.50,'Rear Ag, Al, front Ag fingers; paste laydown checked per shift'],
 ['WC-FIR','Co-firing Furnace','Firing Furnace','Metallization',1,7200,250,250,150,1,0.05,'Peak 760–800 °C'],
 ['WC-REG','LeTID Regeneration / LECO','Regeneration / Light Soaking','Back-end (Test & Sort)',1,7000,120,80,50,1,0.00,'150–200 °C + light / current injection'],
 ['WC-IV','IV Tester & Sorter','Cell Tester & Sorter','Back-end (Test & Sort)',1,7200,200,30,50,2,0.05,'STC 1000 W/m², 25 °C; bin by efficiency / Pmax / Irev'],
 ['WC-EL','EL Inspection','EL / AOI Inspection','Back-end (Test & Sort)',1,7200,60,10,20,1,0.00,'Cracks, finger breaks, dark spots'],
 ['WC-PACK','Cell Packing','Packing','Packing',1,7200,30,10,20,4,0.00,'Pack by bin; label with efficiency class']];
const OPS_PERC=[[10,'Incoming wafer inspection','Incoming wafer inspection',99.9,'Thickness / TTV / resistivity / lifetime','Sampling as per AQL'],[20,'Saw damage removal & texturing','Texturing',99.9,'KOH + additive, 80–85 °C','Weight loss, reflectance 9–11 %'],
 [30,'Phosphorus diffusion (POCl3)','Phosphorus diffusion (POCl3)',99.9,'800–850 °C, Rsh 140–170 Ω/□','4-point sheet resistance'],[40,'Laser selective emitter','Laser selective emitter / doping',99.95,'Local Rsh 60–90 Ω/□','Alignment, Rsh'],
 [50,'Rear etch, edge isolation & PSG removal','Wet etch / edge isolation / PSG-BSG removal',99.9,'HF / HNO3 + HF dip','Edge isolation, reflectivity'],[60,'Rear Al2O3 passivation (ALD)','ALD passivation (Al2O3)',99.9,'4–8 nm Al2O3','Thickness (ellipsometer)'],
 [70,'Front & rear SiNx ARC (PECVD)','PECVD (SiNx / ARC)',99.9,'Front 75–80 nm, n ≈ 2.05; rear 100–130 nm','Thickness, refractive index, colour'],[80,'Laser contact opening','Laser contact opening',99.95,'Line pitch as per design','Opening width (microscope)'],
 [90,'Screen printing (rear Ag, Al, front Ag)','Screen printing (metallization)',99.7,'Paste laydown mg / wafer','Print weight, finger width (AOI)'],[100,'Co-firing','Co-firing',99.9,'Peak 760–800 °C','Contact resistance'],
 [110,'LeTID regeneration','Regeneration / LECO',99.95,'150–200 °C + injection','Regeneration log'],[120,'IV test & sorting','IV test & sorting',99.5,'STC 1000 W/m², 25 °C','Eff, Pmax, FF, Voc, Isc, Irev'],
 [130,'EL inspection','EL / AOI inspection',99.8,'EL grading','EL image grade'],[140,'Packing','Packing',99.95,'Pack by bin','Label check']];
const OPS_TOPCON=[[10,'Incoming wafer inspection (n-type)','Incoming wafer inspection',99.9,'Thickness / TTV / resistivity / lifetime','Sampling as per AQL'],[20,'Texturing','Texturing',99.9,'KOH + additive, 80–85 °C','Weight loss, reflectance'],
 [30,'Boron diffusion (front emitter)','Boron diffusion',99.85,'BCl3 / BBr3, 1000–1050 °C, Rsh 100–150 Ω/□','Sheet resistance'],[40,'Rear BSG removal & polishing','Wet etch / edge isolation / PSG-BSG removal',99.9,'Single-side etch','Rear reflectance'],
 [50,'Tunnel oxide + poly-Si deposition (LPCVD)','Tunnel oxide + poly-Si (LPCVD)',99.85,'SiOx 1.2–1.5 nm, poly-Si 100–150 nm','Thickness'],[60,'Phosphorus doping of poly-Si & anneal','Poly-Si doping & anneal',99.9,'POCl3, 850–900 °C','Rsh on poly'],
 [70,'Wrap-around removal & RCA clean','Wrap-around removal & clean',99.9,'Alkaline etch + clean','Front inspection'],[80,'Front Al2O3 passivation (ALD)','ALD passivation (Al2O3)',99.9,'4–6 nm Al2O3','Thickness'],
 [90,'Double-side SiNx (PECVD)','PECVD (SiNx / ARC)',99.9,'Front / rear SiNx','Thickness, refractive index'],[100,'Screen printing (front Ag-Al, rear Ag)','Screen printing (metallization)',99.7,'Paste laydown mg / wafer','Print weight, AOI'],
 [110,'Co-firing','Co-firing',99.9,'Peak 740–780 °C','Contact resistance'],[120,'Laser enhanced contact optimisation (LECO)','Regeneration / LECO',99.95,'Laser + reverse bias','FF gain'],
 [130,'IV test & sorting','IV test & sorting',99.5,'STC 1000 W/m², 25 °C','Eff, Pmax, FF, bifaciality'],[140,'EL inspection','EL / AOI inspection',99.8,'EL grading','EL image grade'],[150,'Packing','Packing',99.95,'Pack by bin','Label check']];
// copy operations into the open routing: from a template routing ("rtg:CODE") or the built-in PERC / TOPCon list
function loadOps(tpl){const d=st.draft;if(!d)return;let lines,spec={};
 if(tpl.startsWith('rtg:')){const r=get('routings',tpl.slice(4));if(!r)return toast('Template not found.',1);lines=clone(r.lines||[]);spec={cellType:r.cellType,waferSize:r.waferSize,cellFormat:r.cellFormat,cellsPerWafer:r.cellsPerWafer,effTarget:r.effTarget,busbars:r.busbars}}
 else{const ops=tpl==='TOPCon'?OPS_TOPCON:OPS_PERC;lines=ops.map(([seq,op,process,y,params,qc])=>{const w=wcsFor(process);return {seq,op,process,wc:w.length?(w.find(x=>(PROC_OF_WC[x.code]||[]).includes(process))||w[0]).code:'',setup:'',run:'',yield:y,cons:'',params,qc}});
  spec={cellType:tpl==='TOPCon'?'TOPCon (n-type)':'Mono PERC',waferSize:'M10 (182 mm)',effTarget:tpl==='TOPCon'?25.0:23.3,cellsPerWafer:1}}
 const miss=[...new Set(lines.map(l=>l.wc))].filter(c=>c&&!get('workcenters',c)),noWc=[...new Set(lines.filter(l=>!l.wc).map(l=>l.process||l.op))];
 if(miss.length)return toast(`Create these work centers first (Work Centers → “Add standard solar cell line”, or your own): ${miss.join(', ')}`,1);
 d.lines=lines.map(l=>({...l,run:tpl.startsWith('rtg:')?l.run:''}));for(const [k,v] of Object.entries(spec))if(v!=null&&v!==''&&(d[k]==null||d[k]===''))d[k]=v;
 const y=scrollY;render();scrollTo(0,y);toast(noWc.length?`${lines.length} operations loaded. No work center does: ${noWc.join(', ')} — tick it under Work Centers → Processes, or pick one on the line.`:`${lines.length} operations loaded — each step matched to its work center by process. Edit, add or remove lines, then Save`,noWc.length?1:0)}
async function addSolarWCs(){let k=0;for(const [code,name,type,area,m,uph,costL,kw,util,ops,cons,rem] of SOLAR_WC){const ex=get('workcenters',code);if(ex){if(!(ex.processes||[]).length){await put('workcenters',code,{...ex,processes:PROC_OF_WC[code]||[]});k++}continue}
  const d={code,name,type,area,machines:m,uph,oee:85,shifts:3,hoursShift:8,daysMonth:30,cleanroom:'ISO 8',assetValue:costL*1e5,lifeYears:7,maintPct:3,kw,kwhRate:8,utilHr:util,operators:ops,labourHr:180,ohPct:10,consWafer:cons,processes:PROC_OF_WC[code]||[],remarks:rem+' — indicative values, edit to your actual',active:true};
  wcBeforeSave(d);await put('workcenters',code,d);k++}return k}
// the employee record of the person logged in (same Employee Code as in User Master, or same e-mail)
// Employee Gate Pass: Personal = max 2 a month; Official, Early Going and Late Coming have no limit.
const EGP_TYPES=['Personal','Official','Early Going','Late Coming'],EGP_PERSONAL_MAX=2;
const egpUsed=d=>list('eops').filter(x=>x.no!==d.no&&x.emp===d.emp&&x.type==='Personal'&&String(x.date||'').slice(0,7)===String(d.date||'').slice(0,7)&&!['Draft','Rejected','Cancelled'].includes(x.status||'Draft')).length;
const myEmp=()=>{const e=list('employees').sort((x,y)=>(x.active===false)-(y.active===false));return (me.empCode&&e.find(x=>String(x.code).toLowerCase()===String(me.empCode).toLowerCase())||e.find(x=>x.email&&me.email&&String(x.email).trim().toLowerCase()===String(me.email).trim().toLowerCase()))?.code||''};
// Title before the name (Mr. / Mrs. / Miss / Ms. / Dr.) — picked in Employee Master, suggested from gender and marital status
const TITLES=['Mr.','Mrs.','Miss','Ms.','Dr.'];
const empFull=e=>e?((e.title?e.title+' ':'')+(e.name||'')).trim():'';
const empName=c=>{if(!c)return '';const e=get('employees',c);return e?empFull(e):c};
const titleFor=e=>e.gender==='Male'?'Mr.':e.gender==='Female'?(e.marital==='Married'?'Mrs.':e.marital==='Single'?'Miss':'Ms.'):'';
// a name typed as “Mr. Ravi Shah” is split into title + name; changing gender / marital status re-suggests the title (Dr. is kept)
function empTitle(d,changed){const m=String(d.name||'').match(/^\s*(mr|mrs|miss|ms|dr|shri|smt|kum)\.?\s+(.+)$/i);
 if(m){const t={mr:'Mr.',shri:'Mr.',mrs:'Mrs.',smt:'Mrs.',miss:'Miss',kum:'Miss',ms:'Ms.',dr:'Dr.'}[m[1].toLowerCase()];d.name=m[2].trim();if(!d.title)d.title=t}
 if(d.title==='Dr.')return d;if(!d.title||changed){const t=titleFor(d),sure=d.gender==='Male'||(d.gender==='Female'&&['Married','Single'].includes(d.marital));if(t&&(!d.title||sure))d.title=t}return d}
const MTR_AGAINST=['Production','Trial','Sample Testing','Process Testing'];
// item group must belong to its item type, sub-group to its group (Item Type master)
function groupErr(d){if(d.group&&!groupsOf(d.type).includes(d.group))return `Item Group “${d.group}” is not set up under item type “${d.type}” in Item Type master.`;
 if(d.subgroup&&!d.group)return 'Select the Item Group before the Sub-group.';
 if(d.subgroup&&!subsOf(d.type,d.group).includes(d.subgroup))return `Sub-group “${d.subgroup}” is not set up under “${d.type} / ${d.group}” in Item Type master.`;return ''}
// ---- stock check for requests
const reqWh=d=>d.fromWh||d.wh||'';
// stock of an item in a warehouse, per supplier (with the supplier's item code)
function stockBySup(item,wh){const m={};if(!item||!wh)return [];for(const b of batchBal(item,wh))if(b.qty>1e-9)m[b.sup]=(m[b.sup]||0)+b.qty;return Object.entries(m).map(([sup,qty])=>({sup,qty}))}
function stockText(item,wh){if(!item)return '';if(!isStocked(item))return 'Not a stock item';if(!wh)return 'Pick the store first';const r=stockBySup(item,wh);if(!r.length)return 'No stock in '+wh;
 const u=get('items',item)?.uom||'';return r.map(x=>{const c=x.sup?scodeFor(item,x.sup):'';return `${x.sup?(get('suppliers',x.sup)?.name||x.sup):'No supplier'}${c?` (${c})`:''}: ${q3(x.qty)} ${u}`.trim()}).join('; ')+(r.length>1?`; Total: ${q3(r.reduce((t,x)=>t+x.qty,0))} ${u}`:'')}
// a request can only be raised for stock that is in the store
function reqStockErr(v,d){return ''} // requests carry no store; stock is checked per line when issued or transferred
const whOfType=t=>list('warehouses').find(w=>w.type===t&&w.active!==false)?.code||'';
const wipWh=()=>whOfType('Work in Progress')||(get('warehouses','WIP')?'WIP':'');
const storeWh=()=>whOfType('Raw Material')||(get('warehouses','RM')?'RM':'');
const isWipWh=w=>w.type==='Work in Progress';
// stock of an item in every store except WIP, for the request screens: 'RM: 7 · FG: 3 — total 10 Nos'
function stockAllText(item){if(!item)return '';if(!isStocked(item))return 'Not a stock item';
 const rows=list('warehouses').filter(w=>!isWipWh(w)&&w.active!==false).map(w=>[w.code,onHand(item,w.code)]).filter(([,q])=>q>1e-9);
 if(!rows.length)return 'No stock in any store';const tot=rows.reduce((t,[,q])=>t+q,0),u=get('items',item)?.uom||'';
 return rows.map(([c,q])=>c+': '+q3(q)).join(' · ')+' — total '+q3(tot)+(u?' '+u:'')}
// transfer requests of a production order (not rejected / closed) and what is still to be requested
const mtrFor=mo=>list('mtrs').filter(m=>m.mo===mo&&!['Rejected','Closed'].includes(m.status));
function mtrPending(mo,skipNo){const d=get('prods',mo);if(!d)return [];const asked={};for(const m of mtrFor(mo))if(m.no!==skipNo)for(const l of m.lines||[])asked[l.item]=(asked[l.item]||0)+n(l.qty);
 return bomReq(d).filter(r=>isStocked(r.item)).map(r=>({item:r.item,qty:+Math.max(0,r.qty-(asked[r.item]||0)).toFixed(3)})).filter(r=>r.qty>0)}
// ---- supplier item codes
const scodeMaps=item=>list('supcodes').filter(x=>x.item===item&&x.active!==false);
// supplier known → that supplier's code; otherwise every supplier's code for the item ("Wafer Co: WC-778; Delhi Metals: DM-12")
function scodeFor(item,sup){if(!item)return '';const m=scodeMaps(item);if(sup){return m.find(x=>x.supplier===sup)?.scode||''}
 return m.map(x=>(m.length>1?(get('suppliers',x.supplier)?.name||x.supplier)+': ':'')+x.scode).join('; ')}
// which supplier a line belongs to: the document's supplier, the line's own supplier, or the supplier whose stock was issued
const lineSup=(d,l)=>d.supplier||l.supplier||l.sup||'';
// A posted GRN keeps its reference document and rates open for correction until its purchase invoice is booked.
const grnOpen=d=>d.status==='Posted'&&!d.billed;const IMPORT_ST='Outside India (Import)',EXPORT_ST='Outside India (Export)',isForeign=s=>s===IMPORT_ST||s===EXPORT_ST;
const STATE_N=STATES.map(s=>s[1]);const stCode=s=>isForeign(s)?'96':STATES.find(x=>x[1]===s)?.[0]||'';
const ITEM_TYPES=['Raw Material','Semi-Finished','Finished Good','Consumable','Packing Material','Spare Part'];
const FG=['Finished Good','Semi-Finished'];
const GST_SLABS=['0','0.25','3','5','12','18','28','40'];
// Item Type master decides: produced in-house (has BOM)? inventory kept? and, per group / sub-group, the GST slab, HSN and QC rule.
const isFG=t=>{const x=S.itemtypes?.[sid(t)];return x?!!x.made:FG.includes(t)};
const isStocked=item=>get('items',item)?.stocked!==false;
const isQC=item=>{const it=get('items',item);return !!it?.qc&&it.stocked!==false};
const typeRows=t=>(get('itemtypes',t)?.lines||[]).filter(l=>l.group);
const groupsOf=t=>[...new Set(typeRows(t).map(l=>l.group))];
const subsOf=(t,g)=>[...new Set(typeRows(t).filter(l=>l.group===g&&l.subgroup).map(l=>l.subgroup))];
const GP_TYPES=['Inward','Outward - Returnable (RGP)','Outward - Non-Returnable (NRGP)'];
const GP_PURP_RGP=['Job Work','Repair','Calibration','Testing / Trial','Replacement under Warranty','Loan / Demo','Other'],GP_PURP_NRGP=['Return to Vendor (Rejected)','Scrap Sale','Sample','Sales Dispatch','Free Replacement','Other'];
const gpParty=g=>g.vendor?(get('suppliers',g.vendor)?.name||g.party||g.vendor):(g.party||'');
// Roles come from roles.js (built-in) plus the admin's changes in Role Center (settings/roles).
const R=window.ERP_ROLES;
let CUSTOM_ROLES={},ROLEDEFS=R.effective({}),ROLES={};
function applyRoles(){ROLEDEFS=R.effective(CUSTOM_ROLES);ROLES={Admin:{d:'Full access to everything, including setup — except deleting records'}};for(const [k,v] of Object.entries(ROLEDEFS))ROLES[k]={d:v.desc||''}}
applyRoles();

