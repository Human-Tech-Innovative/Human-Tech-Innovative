/* ---------- events ---------- */
$('#menuBtn').onclick=()=>openLauncher();
document.addEventListener('click',e=>{if(st.menu&&e.target.isConnected&&!e.target.closest('.mg')){st.menu=null;renderChrome()}});
// multi-select report filters: clear button, and close the list on outside click
document.addEventListener('click',e=>{const c=e.target.closest?.('[data-msclr]');if(c){e.preventDefault();e.stopPropagation();st.filt=[];st.msOpen=c.dataset.msclr;render();return}
 document.querySelectorAll('details.msel[open]').forEach(d=>{if(!d.contains(e.target))d.open=false})});
document.addEventListener('toggle',e=>{const d=e.target;if(d.classList?.contains('msel')){if(d.open)st.msOpen=d.dataset.msid;else if(st.msOpen===d.dataset.msid)st.msOpen=null}},true);
$('#fileIn').addEventListener('change',e=>{const f=e.target.files[0];if(f)withBusy(()=>importFile(f),'Reading file…')});
$('#modal').addEventListener('click',e=>{if(BUSY.n){e.preventDefault();e.stopPropagation();return}const a=e.target.closest('[data-act]')?.dataset.act;if(a)withBusy(()=>modalClick(e),busyMsgFor(a));else modalClick(e)});
async function modalClick(e){const a=e.target.closest('[data-act]')?.dataset.act;if(e.target.id==='modal'||a==='mclose')mclose();
 if(a==='pregsave'){await punchRegulSave();return}
 if(a==='doleave'){const go=OV.go;OV.go=null;$('#modal').hidden=true;go&&go();ovSync();return}
 if(a==='dodelete'){const v=st.view,c=ENT[v],k=st.draft[c.key];mclose();try{if(c.txn&&R.canDelete(me.roles)){for(const [id,e] of Object.entries(S.ledger||{}))if(e&&e.ref===k)await del('ledger',id)}await del(v,sid(k));toast(`${k} deleted`);st.draft=null;render()}catch(e){}}
 if(a==='doreset'){const id=e.target.closest('[data-uid]').dataset.uid,pw=$('#rpw').value;if(pw.length<8){toast('Password must be at least 8 characters.',1);return}
  try{await API.j('PATCH','/api/users/'+enc(id),{password:pw});mclose();toast('Password reset. Share it with the user.')}catch(x){toast(x.message,1)}}
 if(a==='dosaveroles'){const id=e.target.closest('[data-uid]').dataset.uid,rs=[...$('#modal').querySelectorAll('input[name=mrole]:checked')].map(x=>x.value);
  try{await API.j('PATCH','/api/users/'+enc(id),{role:rs.join(',')||R.BASE});mclose();toast('Roles updated')}catch(x){toast(x.message,1)}}
 if(a==='dofreject'){st.rejNote=$('#apprNote').value.trim();if(!st.rejNote){toast('Write a reason for rejecting.',1);return}mclose();await runWF('freject')}
 if(a==='dorosave'){const emp=e.target.closest('[data-emp]').dataset.emp,m=st.month||curMonth(),dd={};$('#modal').querySelectorAll('[data-rd]').forEach(x=>{if(x.value)dd[x.dataset.rd]=x.value});
  const id=sid(emp+'@'+m);try{await put('rosters',id,{id,emp,month:m,days:dd},!S.rosters?.[id]);mclose();toast('Schedule saved');render()}catch(x){}}
 if(a==='doudel'){const id=e.target.closest('[data-uid]').dataset.uid;try{await API.j('DELETE','/api/users/'+enc(id));mclose();toast('User removed');await refreshUsers();render()}catch(x){toast(x.message,1)}}
 if(a==='doupurge'){if($('#upw').value.trim()!=='REMOVE'){toast('Type REMOVE to confirm.',1);return}try{const r=await API.j('POST','/api/users/purge',{confirm:'REMOVE'});mclose();toast(`${r.removed} user${r.removed===1?'':'s'} removed, ${r.kept} kept`);await refreshUsers();render()}catch(x){toast(x.message,1)}}
 if(a==='dosaveuser'){const id=e.target.closest('[data-uid]').dataset.uid,b=readUserForm('eu',$('#modal'));if(!b.name){toast('Name is required.',1);return}
  try{await API.j('PATCH','/api/users/'+enc(id),{name:b.name,role:b.role,profile:b.profile});mclose();toast('User saved');await refreshUsers();render()}catch(x){toast(x.message,1)}}
 if(a==='dorcnew'||a==='dorccopy'){const nm=$('#rcname').value.trim(),err=roleNameOk(nm);if(err){toast(err,1);return}
  rcDraft=a==='dorccopy'?{desc:rcDraft.desc||'',perms:clone(rcDraft.perms)}:{desc:'',perms:{}};rcSel=nm;rcNew=true;rcDirty=true;mclose();render()}
 if(a==='dorcdel'){mclose();const next=clone(CUSTOM_ROLES);if(R.BUILT_IN[rcSel])next[rcSel]={deleted:true};else delete next[rcSel];const nm=rcSel;rcSel=null;await saveRoles(next,`Role “${nm}” deleted`)}
 if(a==='dotxnreset'){if($('#rsTxt').value.trim()!=='RESET'){toast('Type RESET (capital letters) to confirm.',1);return}
  try{const r=await API.j('POST','/api/reset-transactions',{confirm:'RESET'});mclose();toast(`${r.total} transaction records cleared. Reloading…`);setTimeout(()=>location.reload(),1200)}catch(x){toast(x.message,1)}return}
 if(a==='rtgtpl'){mclose();loadOps(e.target.closest('[data-tpl]').dataset.tpl);return}
 if(a==='dochbatch'){const x=clone(st.draft);if(!R.canDelete(me.roles)){toast('Only the Master role can change batches.',1);return}
  const errs=[],ch=[];document.querySelectorAll('[data-cbl]').forEach(el=>{const nb=el.value;if(!nb)return;const i=+el.dataset.cbl,l=x.lines[i],all=Object.entries(S.ledger||{}).filter(([,e])=>e.ref===x.no&&e.item===l.item&&(e.type==='Transfer Out'||e.type==='Transfer In'));
   const outs=all.filter(([,e])=>e.type==='Transfer Out'),ins=all.filter(([,e])=>e.type==='Transfer In');if(!outs.length)return;
   const ob=outs[0][1].batch||'';if(outs.some(([,e])=>(e.batch||'')!==ob)){errs.push(`${l.item}: this line has several batches`);return}
   if(nb===ob)return;const q=outs.reduce((t,[,e])=>t-n(e.qty),0),have=batchQty(l.item,l.wh,nb),left=batchQty(l.item,x.toWh,ob);
   if(have<q-1e-6)errs.push(`${l.item}: batch ${nb} has only ${q3(have)} in ${l.wh||'this line'}`);
   if(left<q-1e-6)errs.push(`${l.item}: batch ${ob||'(none)'} has only ${q3(left)} left in ${x.toWh} (already used or moved)`);
   const src=batchChoices(l.item,l.wh).find(b=>b.batch===nb)||{};l.batch=nb;ch.push({item:l.item,ob,nb,outs,ins,sup:src.sup||'',exp:src.exp||''})});
  if(errs.length){toast(errs.join(' · '),1);return}
  if(!ch.length){mclose();return}
  for(const c of ch)for(const [id,e] of [...c.outs,...c.ins])await put('ledger',id,{...e,batch:c.nb,sup:c.sup,exp:c.exp});
  logAct(x,`Batch changed: ${ch.map(c=>`${c.item} ${c.ob||'—'} → ${c.nb}`).join('; ')}`);x.updatedAt=Date.now();await put('mtns',sid(x.no),x);st.draft=x;st.snap=JSON.stringify(x);mclose();toast(`${x.no} batch updated`);render();return}
 if(a==='dochrate'){const x=clone(st.draft);if(!R.canDelete(me.roles)){toast('Only the Master role can change rates.',1);return}
  const changed=[];document.querySelectorAll('[data-crl]').forEach(el=>{const i=+el.dataset.crl,nv=n(el.value),l=x.lines[i];if(n(l.rate)!==nv){changed.push(`${l.item}: ${n(l.rate)} → ${nv}`);l.rate=nv}});
  if(!changed.length){mclose();return}
  let k=0;for(const l of x.lines){const q=n(l.qty);if(!q)continue;if(q>0){const id=sid('SJ-'+x.no+'-'+k),e=S.ledger?.[id];if(e&&e.ref===x.no)await put('ledger',id,{...e,rate:n(l.rate),value:+(n(e.qty)*n(l.rate)).toFixed(2)});k++}}
  logAct(x,`Rates changed: ${changed.join('; ')}`);x.updatedAt=Date.now();await put('journals',sid(x.no),x);st.draft=x;st.snap=JSON.stringify(x);mclose();toast(`${x.no} rates updated`);render();return}
 if(a==='dochdate'){const v=st.view,c=ENT[v],d=st.draft;if(!R.canDelete(me.roles)){toast('Only the Master role can change dates.',1);return}
  const nd=$('#cdDate').value,np=$('#cdPost')?$('#cdPost').value:null;if(!nd){toast('Enter the document date.',1);return}if(np===''){toast('Enter the posting date.',1);return}
  const x=clone(d),old=[x.date,x.postDate];x.date=nd;if(np!=null)x.postDate=np;
  const pd=np!=null?np:nd;for(const [id,l] of Object.entries(S.ledger||{}))if(l.ref===d.no&&l.date!==pd)await put('ledger',id,{...l,date:pd});
  logAct(x,`Dates changed: document ${old[0]||'—'} → ${nd}${np!=null?`, posting ${old[1]||'—'} → ${np}`:''}`);x.updatedAt=Date.now();await put(v,sid(x[c.key]),x);
  st.draft=x;st.snap=JSON.stringify(x);mclose();toast(`${x[c.key]} dates updated`);render();return}
 if(a==='dochpw'){const c=$('#cpw0').value,p=$('#cpw1').value,p2=$('#cpw2').value;if(p.length<8){toast('New password must be at least 8 characters.',1);return}if(p!==p2){toast('New passwords don’t match.',1);return}
  try{await API.j('POST','/api/me/password',{current:c,password:p});mclose();toast('Password changed')}catch(x){toast(x.message,1)}}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#modal').hidden)mclose();else if(st.pop){st.pop=false;render()}}
 if(e.key==='Enter'&&e.target.dataset?.open){openRec(st.view,e.target.dataset.open)}});
document.addEventListener('click',e=>{const g=e.target.closest?.('#modal [data-goto]');if(g){e.preventDefault();mclose();openRec(g.dataset.goto,g.dataset.id)}});
const V=$('#view');
V.addEventListener('click',e=>{const o=e.target.closest('[data-oc],[data-ocd],[data-ocm],[data-ocz]');if(!o||st.view!=='orgchart')return;e.preventDefault();const y=scrollY;
 if(o.dataset.oc!=null){st.ocsel=st.ocsel===o.dataset.oc?'':o.dataset.oc;render();scrollTo(0,st.ocsel?0:y);return}
 if(o.dataset.ocd!=null)st.ocd=o.dataset.ocd;if(o.dataset.ocm)st.ocm=o.dataset.ocm;if(o.dataset.ocz){const z=st.ocz||1;st.ocz=o.dataset.ocz==='+'?Math.min(1.4,z+.1):o.dataset.ocz==='-'?Math.max(.5,z-.1):1;st.ocz=Math.round(st.ocz*10)/10}render();scrollTo(0,y)});
V.addEventListener('click',e=>{const t=e.target.closest('[data-act],[data-open],[data-goto]');if(BUSY.n){e.preventDefault();e.stopPropagation();return}if(t?.dataset.act)withBusy(()=>viewClick(e,t),busyMsgFor(t.dataset.act));else viewClick(e,t)});
async function viewClick(e,t){if(!t){if(st.pop){st.pop=false;render()}return}
 if(t.dataset.open){openRec(st.view,t.dataset.open);return}
 if(t.dataset.goto){openRec(t.dataset.goto,t.dataset.id);return}
 const a=t.dataset.act,v=st.view;if(a!=='pop'&&st.pop)st.pop=false;
 switch(a){
  case'new':openNew(v);break;
  case'pop':st.pop=!st.pop;render();break;
  case'pview':st.pview=!st.pview;render();break;
  case'pmproc':await processMissPunches();break;
  case'pregul':punchRegulModal(t.dataset.emp,t.dataset.date,t.dataset.st);break;

  case'pmiss':st.pmiss=!st.pmiss;render();break;
  case'exp-xlsx':render();exportList();break;case'template':render();exportTemplate();break;
  case'import':$('#fileIn').value='';$('#fileIn').click();break;
  case'close':if(draftDirty()){askLeave(leaveForm);break}leaveForm();break;
  case'save':{if(st.mEdit&&!st.isNew){if(await masterEditSave()){st.mEdit=false;toast('Saved '+st.draft[ENT[st.view].key]+' (edit logged)');render()}break}const old=st.isNew?null:clone(S[v]?.[sid(st.draft[ENT[v].key])]||null);if(await saveDraft()){if(v==='grns'&&old&&old.status==='Posted')await grnResync(st.draft,old);st.snap=JSON.stringify(st.draft);toast('Saved '+st.draft[ENT[v].key]);render()}break}
  case'delete':askDelete();break;
  case'medit':st.mEdit=true;render();break;
  case'mcancel':{const v=st.view,k=st.draft?.[ENT[v].key];st.mEdit=false;st.draft=clone(S[v]?.[sid(k)]||st.draft);st.snap=JSON.stringify(st.draft);render();break}
  case'addline':st.draft.lines.push({});render();break;
  case'delline':{const di=+t.dataset.i;st.draft.lines.splice(di,1);if(st.view==='grns'&&st.draft.lpns)st.draft.lpns=st.draft.lpns.filter(x=>x.line!==di).map(x=>x.line>di?{...x,line:x.line-1}:x);render();break}
  case'addlpn':{const i=+t.dataset.i,L=st.draft.lpns||(st.draft.lpns=[]),l=st.draft.lines[i],mine=L.filter(x=>x.line===i);const left=+Math.max(0,n(l.qty)-mine.reduce((s,x)=>s+n(x.qty),0)).toFixed(3);L.push({line:i,lpn:lpnNo(st.draft,i),qty:left,bin:''});render();break}
  case'genlpn':{const i=+t.dataset.i,c=Math.floor(n(document.querySelector(`[data-gcount="${i}"]`)?.value)),q=+n(document.querySelector(`[data-gqty="${i}"]`)?.value).toFixed(3);
   if(!(c>0)||!(q>0)){toast('Enter the number of pallets and the qty per pallet.',1);break}
   const L=st.draft.lpns||(st.draft.lpns=[]);for(let k=0;k<c;k++)L.push({line:i,lpn:lpnNo(st.draft,i),qty:q,bin:''});render();break}
  case'dellpn':{st.draft.lpns.splice(+t.dataset.j,1);render();break}
  case'pkfefo':{pickSuggest(st.draft);render();break}
  case'lpnlabel':{printLabels([t.dataset.lpn]);break}
  case'lpnlabels':{printLabels((st.draft?.lpns||[]).map(x=>x.lpn));break}
  case'splitline':{const i=+t.dataset.i,src=st.draft.lines[i];st.draft.lines.splice(i+1,0,{item:src.item,wh:'',sup:'',batch:'',qty:''});render();break}
  case'resetask':{if(!R.canDelete(me.roles)){toast('Only the Master role can reset transactions.',1);break}const t=txnCounts();
   modal(`<h2>Reset all transactions?</h2><p>This permanently deletes <b>${t.reduce((a,[,k])=>a+k,0).toLocaleString('en-IN')}</b> transaction records for everyone. Masters and setup are kept. This can’t be undone — download a backup first if you may need this data.</p>
   <div class="tablewrap"><table class="cs"><tbody>${t.map(([c,k])=>`<tr><td>${esc(ENT[c]?.title||'Stock ledger entries')}</td><td class="num">${k}</td></tr>`).join('')}</tbody></table></div>
   <div class="fld" style="margin-top:12px"><label for="rsTxt">Type <b>RESET</b> to confirm</label><input id="rsTxt" autocomplete="off"></div>
   <div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn danger-btn" data-act="dotxnreset">Reset now</button></div>`);break}
  case'phdel':{if(st.draft){st.draft[t.dataset.k]='';render()}break}
  case'mo-mv':{const i=+t.dataset.i,j=i+ +t.dataset.d,L=st.mo;if(j<0||j>=L.length)break;[L[i],L[j]]=[L[j],L[i]];render();break}
  case'mo-reset':{st.mo=NAV.map(x=>x[0]);render();toast('Standard order loaded — click Save to apply');break}
  case'mo-save':{const prev=company;company={...company,menuOrder:[...st.mo]};try{await API.j('PUT','/api/docs/settings/company',company);toast('Menu order saved');renderChrome()}catch(e){company=prev;toast(e.message,1)}render();break}
  case'myappr':{const L=myApprovals();modal(`<h2>Waiting for your approval (${L.length})</h2><div class="tablewrap"><table><thead><tr><th>Type</th><th>No.</th><th>Employee / party</th><th>Date</th></tr></thead><tbody>${L.map(x=>`<tr><td>${esc(x.l||x.v)}</td><td><a href="#${x.v}" data-goto="${x.v}" data-id="${esc(sid(x.d.no||x.d.id))}">${esc(x.d.no||x.d.id)}</a></td><td>${esc(x.d.emp?(get('employees',x.d.emp)?.name||x.d.emp):(x.d.supplier||x.d.customer||''))}</td><td>${esc(fmtD(x.d.from||x.d.workDate||x.d.date))}</td></tr>`).join('')}</tbody></table></div><div class="acts"><button class="btn pri" data-act="mclose">Close</button></div>`);break}
  case'ros-tpl':{const m=st.month||curMonth(),days=monthDays(m),E=list('employees').filter(e=>e.active!==false&&(!st.dfilt||e.dept===st.dfilt)).sort((a,b)=>String(a.code).localeCompare(String(b.code),undefined,{numeric:true}));
   exportAoa('shift_schedule_'+m,['Emp Code','Employee Name','Department',...days.map(d=>d.slice(8))],E.map(e=>[e.code,empFull(e),get('departments',e.dept)?.name||'',...days.map(d=>rosterOn(e.code,d)||(isWO(e,d)?'WO':get('shifts',e.shift)?.code||''))]));break}
  case'ros-up':{const f=$('#rosIn');f.value='';f.onchange=()=>{const x=f.files[0];if(x)withBusy(()=>rosterUpload(x),'Reading schedule…')};f.click();break}
  case'ros-edit':{const e=get('employees',t.dataset.emp),m=st.month||curMonth(),days=monthDays(m),o=['','WO',...list('shifts').filter(x=>x.active!==false).map(x=>x.code)];
   modal(`<h2>${esc(empFull(e))} — ${esc(monthName(m))}</h2><p class="muted">Blank = default (${esc(get('shifts',e.shift)?.code||'no shift')}, weekly off ${esc(e.weeklyOff||company.weeklyOff||'Sunday')}).</p><div class="rosgrid">${days.map(d=>`<label><span>${+d.slice(8)} ${esc(dayName(d).slice(0,3))}</span><select data-rd="${d.slice(8)}">${o.map(x=>`<option ${rosterOn(e.code,d)===x?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`).join('')}</div>
   <div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn pri" data-act="dorosave" data-emp="${esc(e.code)}">Save</button></div>`);break}
  case'salapply':{const E=list('employees').filter(e=>n(e.annualCtc)>0);let k=0,miss=0;for(const e of E){const doc=empCtcDoc(e);if(!doc){miss++;continue}const old=S.ctcs?.[doc.id];await put('ctcs',doc.id,{...(old||{}),...doc},!old);k++}
   toast(`${k} salary structure${k===1?'':'s'} recalculated${miss?` — ${miss} without a template`:''}`,miss?1:0);break}
  case'al-go':{AL.f={from:$('#alfrom').value,to:$('#alto').value,col:$('#alcol').value,user:$('#aluser').value,action:$('#alact').value,q:$('#alq').value.trim()};AL.rows=null;render();break}
  case'al-xlsx':{exportAoa('transaction_log_'+today(),['When','User','Module','Collection','Document','Action'],(AL.rows||[]).map(r=>[fmtDT(new Date(r.at).getTime()),r.user_name||'',colTitle(r.collection),r.collection,r.doc_id,actTitle(r)]));break}
  case'al-view':{try{const {row,prev}=await API.j('GET','/api/audit/'+t.dataset.id),c=ENT[row.collection],lab=k=>k==='appr'?'Approval':k==='status'?'Status':c?.fields.find(f=>f.k===k)?.l||k,ch=row.action==='save'?alDiff(prev?.data,row.data):[];
   modal(`<h2>${esc(colTitle(row.collection))} · ${esc(row.doc_id)}</h2><p class="muted">${esc(actTitle({...row,status:row.data?.status}))} by <b>${esc(row.user_name||'—')}</b> on ${esc(fmtDT(new Date(row.at).getTime()))}${prev?` · previous version ${esc(fmtDT(new Date(prev.at).getTime()))}`:' · first version'}</p>
   ${row.action==='save'&&prev?`<div class="tablewrap"><table class="aldiff"><thead><tr><th>Field</th><th>Before</th><th>After</th></tr></thead><tbody>${ch.map(([k,a,b])=>`<tr><td>${esc(lab(k))}</td><td>${esc(alVal(a))}</td><td><b>${esc(alVal(b))}</b></td></tr>`).join('')||'<tr><td colspan="3" class="empty">No field changed (saved again as it was).</td></tr>'}</tbody></table></div>`:''}
   <details ${prev&&row.action==='save'?'':'open'}><summary>Full record</summary><pre class="aljson">${esc(JSON.stringify(row.data,null,1))}</pre></details><div class="acts"><button class="btn pri" data-act="mclose">Close</button></div>`)}catch(x){toast(x.message,1)}break}
  case'hubtab':{st.hub[t.dataset.k]=t.dataset.v;render();break}
  case'ntc':{const x=get('notices',t.dataset.id);if(x)modal(`<h2>${esc(x.title)}</h2><p class="muted">${esc(x.type)} · ${esc(fmtD(x.date))}${x.dept?' · '+esc(get('departments',x.dept)?.name||''):''}</p><div style="white-space:pre-wrap;line-height:1.6;max-height:55vh;overflow:auto">${esc(x.body||'')}</div>${/^https?:\/\//i.test(x.link||'')?`<p><a href="${esc(x.link)}" target="_blank" rel="noopener">Open document ↗</a></p>`:''}<div class="acts"><button class="btn" data-act="mclose">Close</button></div>`);break}
  case'mklogins':{try{const r=await API.j('POST','/api/users/fromemployees',{});await refreshUsers();toast(`${r.made.length} login${r.made.length===1?'':'s'} created — password 12345, to be changed at first sign-in`)}catch(x){toast(x.message,1)}render();break}
  case'selfpunch':{try{const r=await API.j('POST','/api/me/punch',{kind:t.dataset.k});toast(`Punch ${r.kind==='in'?'In':'Out'} marked at ${r.time}`)}catch(x){toast(x.message,1)}render();break}
  case'myprof':{const e=get('employees',myEmp());if(!e)break;const r=(l,v)=>v?`<tr><th>${l}</th><td>${esc(v)}</td></tr>`:'';modal(`<div class="mph">${avHTML(e,e.name,'av xl')}<h2>${esc(empFull(e))} <span class="muted code">${esc(e.code)}</span></h2></div><div class="tablewrap"><table class="kv">${r('Designation',e.designation)}${r('Department',get('departments',e.dept)?.name)}${r('Grade',e.grade?(e.grade+(get('grades',e.grade)?.name?' — '+get('grades',e.grade).name:'')):'')}${r('Category',e.category)}${r('Date of joining',e.doj&&fmtD(e.doj))}${r('Confirmation',e.confirmDate&&fmtD(e.confirmDate))}${r('Reporting manager',get('employees',e.reportsTo)?.name)}${r('Shift',get('shifts',e.shift)?.name)}${r('Weekly off',e.weeklyOff||company.weeklyOff||'Sunday')}${r('Mobile',e.phone)}${r('Current address',e.address)}${r('Permanent address',e.sameAddr?'Same as current':e.permAddress)}${r('E-mail',e.email)}${r('Blood group',e.blood)}${r('Emergency contact',[e.emergName,e.emergPhone].filter(Boolean).join(' · '))}${r('UAN',e.uan)}${r('ESIC',e.esic)}${r('Bank',[e.bankName,e.bankAc].filter(Boolean).join(' · '))}</table></div><p class="hint">To correct any detail, contact HR.</p><div class="acts">${can('employees','v')?`<a class="btn" href="#employees" data-goto="employees" data-id="${esc(sid(e.code))}">Open in Employee Master</a>`:''}<button class="btn pri" data-act="mclose">Close</button></div>`);break}
  case'psprint':{const run=list('payruns').find(r=>r.month===st.pm&&['Processed','Paid'].includes(r.status)),l=run?.lines.find(x=>x.emp===st.pe);if(l&&lyOn('payslip'))printDoc(layoutHTML('payslip',{run,l}),`payslip_${l.emp}_${run.month}.html`,'payslip');else if(l)printDoc(`<!doctype html><html><head><meta charset="utf-8"><title>Salary slip ${esc(l.emp)} ${esc(run.month)}</title><style>body{font:13px/1.45 'Aptos Display','Aptos','Segoe UI Variable Display','Segoe UI',system-ui,-apple-system,sans-serif;color:#111;margin:28px}${PS_CSS}</style></head><body>${payslipBody(run,l)}</body></html>`,`payslip_${l.emp}_${run.month}.html`,'payslip');break}
  case'payfill':{const d=st.draft;if(!d?.month){toast('Pick the pay month first.',1);break}const dup=list('payruns').find(x=>x.no!==d.no&&x.month===d.month&&x.status!=='Cancelled');if(dup){toast(`${dup.no} already exists for ${monthName(d.month)}.`,1);break}
   const days=monthDays(d.month),rows=attRows(d.month,'','',true),old=Object.fromEntries((d.lines||[]).filter(l=>l.emp).map(l=>[l.emp,l])),miss=[];
   d.lines=rows.map(r=>{const e=r.e,c=ctcOf(e.code,d.month);if(!c){miss.push(e.name);return null}const o=old[e.code]||{},cc=ctcCalc({...c});
    return {emp:e.code,days:days.length,paid:Math.min(r.t.paid,days.length),comps:cc.comps||null,pfMax:pfMaxOf(cc),wage50:cc.wage50!==false,basic:n(cc.basic),hra:n(cc.hra),conv:n(cc.conv),special:n(cc.special),other:n(cc.other),gross:n(cc.gross),pfOn:c.pfOn!==false,esicOn:!!cc.esicApp,ptOn:c.ptOn!==false,tds:n(c.tds),
     canteen:canteenAmt(e.code,d.month),...encashFor(e.code,d.month,cc),otHrs:e.otEligible?r.t.ot:0,otRate:otRate(cc),incentive:o.incentive||'',otherEarn:o.otherEarn||'',advance:o.advance||'',hold:o.hold||'',remarks:o.remarks||''}}).filter(Boolean);
   toast(`${d.lines.length} employee(s) loaded for ${monthName(d.month)}`+(miss.length?` — no salary structure: ${miss.slice(0,4).join(', ')}${miss.length>4?'…':''}`:''),miss.length?1:0);render();break}
  case'paybank':{const d=st.draft;exportAoa('salary_bank_'+(d.month||''),['Emp Code','Name','Bank','Account No.','IFSC','Net Pay','Hold'],(d.lines||[]).filter(l=>l.emp).map(l=>{const e=get('employees',l.emp)||{};return [l.emp,empFull(e),e.bankName||'',e.bankAc||'',e.ifsc||'',payCalc(l).net,l.hold||'']}));break}
  case'pmskra':{const d=st.draft;const have=new Set((d.lines||[]).map(l=>l.kra));d.lines=[...(d.lines||[]).filter(l=>l.kra),...STD_KRA.filter(([k])=>!have.has(k)).map(([kra,weight,target])=>({kra,weight,target,self:'',mgr:'',remarks:''}))];render();break}
  case'hrseed':{const w=t.dataset.what;let k=0;for(const x of HR_SEED[w]){if(get(w,x.code))continue;await put(w,sid(x.code),{...x,active:true},1);k++}toast(k?`${k} added — edit them to your rules`:'Already added');render();break}
  case'att-xlsx':{const m=st.month||curMonth(),days=monthDays(m),r=attRows(m,st.dfilt||'','');exportAoa('attendance_'+m,['Emp Code','Name','Department',...days.map(d=>d.slice(8)),'P','Half','A','Leave','WO','H','MP','Late','OT Hours','Paid Days'],r.map(x=>[x.e.code,empFull(x.e),get('departments',x.e.dept)?.name||'',...x.cells.map(c=>c.c),x.t.P,x.t.HD,x.t.A,x.t.L,x.t.WO,x.t.H,x.t.MP,x.t.late,x.t.ot,x.t.paid]));break}
  case'lb-xlsx':{const y=st.year||today().slice(0,4),types=list('leavetypes').filter(t=>t.active!==false);exportAoa('leave_balance_'+y,['Emp Code','Name','Department',...types.flatMap(t=>[t.code+' Carried',t.code+' Entitled',t.code+' Taken',t.code+' Pending',t.code+' Balance'])],
   list('employees').filter(e=>(e.active!==false||String(e.dol||'').slice(0,4)>=y)&&(!st.dfilt||e.dept===st.dfilt)).map(e=>[e.code,empFull(e),get('departments',e.dept)?.name||'',...types.flatMap(t=>{const b=leaveBal(e.code,t.code,y);return [b.open||0,b.entitled,b.taken,b.pending,b.limited?b.balance:'']})]));break}
  case'wcsolar':{const k=await addSolarWCs();toast(k?`${k} solar line work centers added / updated — edit them to your actual values`:'All standard solar work centers already exist');render();break}
  case'rtgload':{const tpl=list('routings').filter(r=>r.isTemplate&&r.active!==false&&r.code!==st.draft.code&&(r.lines||[]).length);
   modal(`<h2>Load operations</h2><p class="muted">Copies the operations into this routing (the current lines are replaced). Mark any routing as “Use as operations template” to add it here.</p>
   <div class="tpls">${tpl.map(r=>`<button class="btn tpl" data-act="rtgtpl" data-tpl="rtg:${esc(r.code)}"><b>${esc(r.tplName||r.code)}</b><span class="muted">${esc([r.cellType,r.waferSize].filter(Boolean).join(' · '))} · ${(r.lines||[]).length} operations · ${esc(r.code)}</span></button>`).join('')}
   <button class="btn tpl" data-act="rtgtpl" data-tpl="PERC"><b>Standard PERC</b><span class="muted">built-in · ${OPS_PERC.length} operations</span></button>
   <button class="btn tpl" data-act="rtgtpl" data-tpl="TOPCon"><b>Standard TOPCon</b><span class="muted">built-in · ${OPS_TOPCON.length} operations</span></button></div>
   <div class="acts"><button class="btn" data-act="mclose">Cancel</button></div>`);break}
  case'wf':if(t.dataset.wf==='chrate'){openRates();break}
  if(t.dataset.wf==='chbatch'){openBatches();break}
  if(t.dataset.wf==='chdate'){const d=st.draft,hasP=ENT[v].fields.some(f=>f.k==='postDate'),led=Object.values(S.ledger||{}).filter(l=>l.ref===d.no).length;
   modal(`<h2>Change dates — ${esc(d[ENT[v].key])}</h2><p class="muted">Master role only. Back-dated dates are allowed.${led?` The ${led} stock ledger entr${led>1?'ies':'y'} of this document move to the new posting date.`:''}</p>
   <div class="fgrid"><div class="fld"><label for="cdDate">Document date</label><input type="date" id="cdDate" value="${esc(d.date||'')}"></div>${hasP?`<div class="fld"><label for="cdPost">Posting date</label><input type="date" id="cdPost" value="${esc(d.postDate||d.date||'')}"></div>`:''}</div>
   <div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn pri" data-act="dochdate">Save dates</button></div>`);break}
   if(t.dataset.wf==='freject')modal(`<h2>Reject ${esc(st.draft[ENT[v].key])}</h2><div class="fld"><label for="apprNote">Reason (the requester will see this)</label><textarea id="apprNote" rows="3"></textarea></div><div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn pri" style="background:var(--bad)" data-act="dofreject">Reject</button></div>`);else await runWF(t.dataset.wf);break;
  case'uedit':{const u=USERS[t.dataset.uid];if(!u)break;modal(`<h2>Edit ${esc(u.name)}</h2><div id="ueform">${userFormHTML(u,'eu')}</div><div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn pri" data-act="dosaveuser" data-uid="${esc(u.id)}">Save</button></div>`);break}
  case'rcsel':rcSel=t.dataset.role;rcDirty=false;render();break;
  case'rcnew':modal(`<h2>New role</h2><div class="fld"><label for="rcname">Role name</label><input id="rcname" placeholder="e.g. Quality Inspector"></div><div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn pri" data-act="dorcnew">Create</button></div>`);break;
  case'rccopy':modal(`<h2>Copy “${esc(rcSel)}” as a new role</h2><div class="fld"><label for="rcname">New role name</label><input id="rcname" value="${esc(rcSel)} (copy)"></div><div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn pri" data-act="dorccopy">Copy</button></div>`);break;
  case'rccol':{const a=t.dataset.ra,ps=R.PAGES.filter(p=>p.acts.includes(a)),all=ps.every(p=>String(rcDraft.perms[p.key]||'').includes(a));
   for(const p of ps){let cur=String(rcDraft.perms[p.key]||'');cur=all?(a==='v'?'':cur.replace(a,'')):cur+a+(a!=='v'?'v':'');rcDraft.perms[p.key]=normPerm(cur)}rcDirty=true;render();break}
  case'rcsave':{const next=clone(CUSTOM_ROLES);next[rcSel]={desc:rcDraft.desc||'',perms:Object.fromEntries(Object.entries(rcDraft.perms).filter(([,x])=>x))};await saveRoles(next,`Role “${rcSel}” saved`);break}
  case'rcreset':{const next=clone(CUSTOM_ROLES);delete next[rcSel];await saveRoles(next,`Role “${rcSel}” reset to default`);break}
  case'rcdel':{const k=roleUsers(rcSel).length;if(k){toast(`${k} user${k>1?'s have':' has'} this role. Remove it from them in User Master first.`,1);break}
   modal(`<h2>Delete role “${esc(rcSel)}”?</h2><p class="muted">It disappears from the role list. You can create it again later.</p><div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn pri" style="background:var(--bad)" data-act="dorcdel">Delete</button></div>`);break}
  case'afadd':{const f=afDraft[t.dataset.af];f.levels=f.levels||[];f.levels.push({name:'',type:'manager'});afDirty=true;render();break}
  case'afdel':{afDraft[t.dataset.af].levels.splice(+t.dataset.al,1);afDirty=true;render();break}
  case'afsave':{for(const [v,f] of Object.entries(afDraft)){if(!f.on)continue;if(!(f.levels||[]).length){toast(`${ENT[v].title}: add at least one level, or turn the flow off.`,1);return}
    for(const [i,l] of f.levels.entries()){if(l.type==='user'&&!l.user){toast(`${ENT[v].title}, level ${i+1}: choose the user.`,1);return}if(l.type==='role'&&!l.role){toast(`${ENT[v].title}, level ${i+1}: choose the role.`,1);return}l.min=l.min===''||l.min==null?'':n(l.min)}}
   try{await API.j('PUT','/api/docs/settings/approvals',afDraft);APPROVALS=clone(afDraft);afDirty=false;toast('Approval flow saved');render()}catch(x){wErr(x)}break}
  case'opdone':{const d=st.draft,o=d.ops[+t.dataset.i];o.status='Done';o.doneAt=Date.now();o.doneBy=me.id||'';logAct(d,`Operation ${o.seq} ${o.op} done`);d.updatedAt=Date.now();
   try{await put('prods',sid(d.no),clone(d));toast(`Op ${o.seq} marked done`)}catch(e){o.status='Pending'}render();break}
  case'rep-xlsx':exportReport();break;
  case'tbl-xlsx':tblXlsx();break;
  case'gpd-xlsx':{const g=gpData(st.gpm);exportAoa('open_rgp_'+g.asOn,['Sr','RGP No.','GP Date','Requested By','Party Name','Item Name','Unit','Qty Sent','Returned','Pending','Status','Expected Return','Days Out','Overdue Days'],
   g.open.map((x,i)=>[i+1,x.no,x.date,x.req,x.party,x.desc,x.uom,x.qty,x.ret,x.pend,x.status,x.exp,x.days,x.od||'']));break}
  case'boe-xlsx':{const r=boeFiltered();exportAoa('import_stock_register',['BOE No.','BOE Date','Entry No.','Supplier Code','Supplier','Item','Item Name','UOM','BOE Qty','Landed Rate (₹/unit)','Landed Value (₹)','Duty paid (₹)','Received (GRN)','GRN No.','Pending Receipt','Rejected','Consumed','Balance Stock','Balance Value (₹)'],
   r.map(x=>[x.boeNo,x.boeDate,x.boe,x.supplier,x.supName,x.item,x.name,x.uom,x.boeQty,+x.rate.toFixed(4),+x.value.toFixed(2),+x.duty.toFixed(2),x.rec,x.grns.join(', '),x.pend,x.rej,x.cons,x.bal,+x.balVal.toFixed(2)]));break}
  case'newprod':openNew('items',{type:'Finished Good'});break;
  case'newbom':openNew('boms',{item:t.dataset.item});break;
  case'mkprplan':{const sh=planRows().filter(x=>x.short>0);openNew('prs',{purpose:'Shortage from material planning',lines:sh.map(x=>({item:x.item,qty:+x.short.toFixed(3),rate:x.rate}))});break}
  case'mkpo':{const sh=planRows().filter(x=>x.short>0);openNew('pos',{remarks:'Raised from material planning',lines:sh.map(x=>({item:x.item,qty:+x.short.toFixed(3),rate:x.rate}))});break}
  case'cosave':{if(!String(coDraft.name||'').trim()){toast('Company Name is required.',1);break}const prev=company;company=clone(coDraft);
   try{if(!company.logo)delete company.icons;else if(iconsStale(company))company.icons=await makeIcons(company.logo);await API.j('PUT','/api/docs/settings/company',company);coDirty=false;applyIcons();applyLook();toast(company.logo?'Company details saved — app icon updated from the logo':'Company details saved');renderChrome()}catch(e){company=prev;wErr(e)}break}
  case'backup':{try{const r=await API.j('GET','/api/backup');saveFile(`human tech-erp-backup_${today()}.json`,JSON.stringify(r,null,1))}catch(x){toast(x.message,1)}break}
  case'uroles':{const u=USERS[t.dataset.uid];if(!u)break;const cur=rolesOf(u.role);
   modal(`<h2>Roles for ${esc(u.name)}</h2><p class="muted">Every user always gets <b>${esc(R.BASE)}</b> — the HR menu for their own leave, attendance, gate pass and salary slip. Tick a role below only if this person needs other ERP pages; menus and permissions combine all ticked roles.</p><div class="rolechk" style="flex-direction:column">${Object.keys(ROLES).filter(r=>r!=='Viewer'&&r!==R.BASE).map(r=>`<label><input type="checkbox" name="mrole" value="${r}" ${cur.includes(r)?'checked':''}> <b>${r}</b> <span class="muted" style="font-size:12px">— ${esc(ROLES[r].d)}</span></label>`).join('')}</div><div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn pri" data-act="dosaveroles" data-uid="${esc(u.id)}">Save roles</button></div>`);break}
  case'seradd':{const v=t.dataset.sv,f=ENT[v].fields.find(f=>f.t==='sel'||(f.t==='dyn'&&!f.needs&&f.k==='type')||(f.t==='ref'&&f.r==='itemtypes'));serDraft[v].rules=serDraft[v].rules||[];serDraft[v].rules.push({f:f.k,val:'',prefix:'',digits:serDraft[v].digits||4,start:1});serDirty=true;render();break}
  case'serdel':{serDraft[t.dataset.sv].rules.splice(+t.dataset.si,1);serDirty=true;render();break}
  case'serreset':{serDraft=Object.fromEntries([...SER_MASTERS(),...SER_TXNS()].map(v=>[v,seriesDefault(v)]));serDirty=true;render();toast('Defaults restored. Click “Save series” to keep them.');break}
  case'sersave':{for(const [v,sr] of Object.entries(serDraft)){const all=[...(sr.rules||[]),sr],seen=new Set();
    for(const r of all){if(!String(r.prefix||'').trim()){toast(`${ENT[v].title}: every series needs a prefix.`,1);return}if(r!==sr&&!r.val){toast(`${ENT[v].title}: choose a value for each extra series.`,1);return}
     const k=String(r.prefix).trim();if(seen.has(k)){toast(`${ENT[v].title}: prefix ${k} is used twice.`,1);return}seen.add(k);r.prefix=k;r.digits=Math.min(10,Math.max(1,parseInt(r.digits,10)||4));r.start=Math.max(1,parseInt(r.start,10)||1)}}
   try{await API.j('PUT','/api/docs/settings/series',serDraft);SERIES=clone(serDraft);serDirty=false;toast('Number series saved');render()}catch(x){wErr(x)}break}
  case'logodel':{coDraft.logo='';coDirty=true;render();break}
  case'udel':{const u=USERS[t.dataset.uid];if(!u)break;modal(`<h2>Remove ${esc(u.name)}?</h2><p>${esc(u.email)} will no longer be able to sign in. Their employee record and the documents they made are kept.</p><div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn danger" data-act="doudel" data-uid="${esc(u.id)}">Remove user</button></div>`);break}
  case'upurgeask':{const n0=Object.values(USERS).filter(u=>u.id!==me.id&&!rolesOf(u.role).includes(R.MASTER)).length;modal(`<h2>Remove ${n0} user${n0===1?'':'s'}?</h2><p>Every login except Master-role users (and you) will be deleted. This can’t be undone — you would have to create the users again.</p><div class="fld"><label for="upw">Type REMOVE to confirm</label><input id="upw" autocomplete="off"></div><div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn danger" data-act="doupurge">Remove users</button></div>`);break}
  case'utoggle':{const u=USERS[t.dataset.uid];if(!u)break;try{await API.j('PATCH','/api/users/'+enc(u.id),{active:u.active===false});toast(u.active===false?'User activated':'User deactivated and signed out')}catch(x){toast(x.message,1)}break}
  case'ureset':{const u=USERS[t.dataset.uid];if(!u)break;modal(`<h2>Reset password for ${esc(u.name)}</h2><p class="muted">They’ll be signed out everywhere and must use the new password.</p><div class="fld"><label for="rpw">New password (8+ characters)</label><input id="rpw" minlength="8" autocomplete="off"></div><div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn pri" data-act="doreset" data-uid="${esc(u.id)}">Reset password</button></div>`);break}
 }}
V.addEventListener('input',async e=>{if(e.target.id==='rq2'){st.q=e.target.value;clearTimeout(window._rq2);window._rq2=setTimeout(()=>{const pos=e.target.selectionStart;render();const i=$('#rq2');if(i){i.focus();i.setSelectionRange(pos,pos)}},250);return}const t=e.target,d=st.draft;
 if(t.id==='rcdesc'){rcDraft.desc=t.value;rcDirty=true;return}
 if(t.dataset.af&&t.tagName==='INPUT'){afDraft[t.dataset.af].levels[+t.dataset.al][t.dataset.ak]=t.value;afDirty=true;return}
 if(t.dataset.sv&&t.tagName==='INPUT'){const v=t.dataset.sv,i=+t.dataset.si,r=i<0?serDraft[v]:serDraft[v].rules[i];r[t.dataset.sk]=t.value;serDirty=true;return}
 if(t.id==='q'){st.q=t.value;fillRows();return}if(t.id==='pq'){st.q=t.value;render();const p=$('#pq');if(p){p.focus();p.setSelectionRange(p.value.length,p.value.length)}return}if(t.id==='rq'){st.q=t.value;fillReport();return}
 if(t.dataset.pl!=null&&t.tagName!=='SELECT'){const x=(d?.lpns||[])[+t.dataset.pl];if(x){x[t.dataset.pk]=t.dataset.pk==='qty'?n(t.value):t.value;lpnRefresh(d)}return}
if(t.dataset.ck){coDraft[t.dataset.ck]=t.value;coDirty=true;return}
 if(!d)return;
 if(t.dataset.k&&t.tagName!=='SELECT'&&t.type!=='checkbox'){d[t.dataset.k]=t.value;sumRefresh();if(st.view==='prods'&&['qty','date'].includes(t.dataset.k)){clearTimeout(st.tm);st.tm=setTimeout(()=>{const y=scrollY,k=t.dataset.k;render();scrollTo(0,y);document.getElementById('f_'+k)?.focus()},700)}return}
 if(t.dataset.li!=null&&t.tagName!=='SELECT'){const l=d.lines[+t.dataset.li];l[t.dataset.lk]=t.value;
  // GRN: received = accepted + rejected, keep the other one in step
  if(st.view==='grns'&&['qty','accepted','rejected'].includes(t.dataset.lk)){const k=t.dataset.lk,q=n(l.qty),set=(f,x)=>{l[f]=+Math.max(0,x).toFixed(3);const el=V.querySelector(`[data-li="${t.dataset.li}"][data-lk="${f}"]`);if(el)el.value=l[f]};
   if(k==='qty')set('accepted',q-n(l.rejected));else if(k==='accepted')set('rejected',q-n(l.accepted));else set('accepted',q-n(l.rejected))}const amt=V.querySelector(`[data-amt="${t.dataset.li}"]`);if(amt)amt.textContent=fmt(n(l.qty)*n(l.rate));
  const tt=$('#totals');if(tt)tt.innerHTML=totalsHTML(ENT[st.view],d);sumRefresh()}});
function sumRefresh(){const c=ENT[st.view],el=$('#csum');if(c?.summary&&el&&st.draft)el.innerHTML=c.summary(st.draft)}
document.addEventListener('keydown',e=>{if(e.key==='Tab'){window._tabAt=Date.now();window._tabBack=e.shiftKey}},true);
document.addEventListener('pointerdown',e=>{const f=e.target.closest?.('input,select,textarea');window._pdId=f?.id||'';window._pdAt=Date.now()},true);
V.addEventListener('change',async e=>{const t=e.target,d=st.draft;
 if(t.dataset.mk&&d){const k=t.dataset.mk,set=new Set(Array.isArray(d[k])?d[k]:[]);t.checked?set.add(t.value):set.delete(t.value);d[k]=f0Order(k,[...set]);t.closest('.chip')?.classList.toggle('on',t.checked);return}
 if(t.dataset.rp){const k=t.dataset.rp,a=t.dataset.ra;let cur=String(rcDraft.perms[k]||'');if(t.checked){cur+=a;if(a!=='v')cur+='v'}else cur=a==='v'?'':cur.replace(a,'');rcDraft.perms[k]=normPerm(cur);rcDirty=true;render();return}
 if(t.dataset.rall){const p=R.PAGE[t.dataset.rall];rcDraft.perms[p.key]=t.checked?normPerm(p.acts.join('')):'';rcDirty=true;render();return}
 if(t.dataset.afon){const f=afDraft[t.dataset.afon];f.on=t.checked;if(f.on&&!(f.levels||[]).length)f.levels=[{name:'Reporting manager',type:'manager'}];afDirty=true;render();return}
 if(t.dataset.af&&t.tagName==='SELECT'){const l=afDraft[t.dataset.af].levels[+t.dataset.al];l[t.dataset.ak]=t.value;if(t.dataset.ak==='type'){l.user='';l.role=''}afDirty=true;render();return}
 if(t.dataset.sv){const v=t.dataset.sv,i=+t.dataset.si,r=i<0?serDraft[v]:serDraft[v].rules[i];r[t.dataset.sk]=t.value;if(t.dataset.sk==='f')r.val='';serDirty=true;render();return}
 if(t.dataset.photo&&d){const f=t.files[0];if(!f)return;try{d[t.dataset.photo]=await shrinkPhoto(f);render();toast('Photo ready. Click Save to keep it.')}catch(x){toast(x.message||'Could not read that image.',1)}return}
 if(t.id==='clogo'){const f=t.files[0];if(!f)return;try{coDraft.logo=await shrinkLogo(f);coDirty=true;render();toast('Logo ready. Click Save to keep it.')}catch(x){toast(x.message||'Could not read that image.',1)}return}
 if(t.id==='gpm'){st.gpm=t.value||'';render();return}
 if(t.dataset.boef){st.boef={...(st.boef||{}),[t.dataset.boef]:t.type==='checkbox'?t.checked:t.value};render();return}
 if(t.dataset.ms){st.filt=[...document.querySelectorAll(`input[data-ms="${t.dataset.ms}"]:checked`)].map(x=>x.value);st.msOpen=t.dataset.ms;render();return}
 if(t.id==='mf'){st.month=t.value||curMonth();render();return}
 if(t.id==='mf2'||t.id==='mf3'){st.month=t.value||curMonth();render();return}
 if(t.id==='psm'){st.pm=t.value;render();return}
 if(t.id==='pse'){st.pe=t.value;render();return}
 if(t.id==='ocd'){st.ocd=t.value;render();return}
 if(t.id==='dfilt'){st.dfilt=t.value;render();return}
 if(t.id==='yf'){st.year=String(t.value||today().slice(0,4));render();return}
  if(t.dataset.urole){const id=t.dataset.urole;try{await API.j('PATCH','/api/users/'+enc(id),{role:t.value});toast('Role updated')}catch(x){toast(x.message,1);render()}return}
 if(t.dataset.ck){coDraft[t.dataset.ck]=t.value;coDirty=true;if(t.dataset.ck==='uiFont'||t.dataset.ck==='uiSize'){applyLook(coDraft);render()}return}if(!d)return;
 if(t.dataset.pl!=null){const x=(d.lpns||[])[+t.dataset.pl];if(x){x[t.dataset.pk]=t.dataset.pk==='qty'?n(t.value):t.value;lpnRefresh(d)}return}
 if(t.dataset.k){d[t.dataset.k]=t.type==='checkbox'?t.checked:t.value;if(t.type==='checkbox')sumRefresh();if((t.tagName==='SELECT'||t.type==='date'||(t.type==='checkbox'&&ENT[st.view]?.fields.some(f=>f.when))||LIVE_K[st.view]?.includes(t.dataset.k))&&(onField(st.view,t.dataset.k,d)|(t.type==='checkbox')|(['supplier','wh','fromWh'].includes(t.dataset.k)&&(ENT[st.view].lines||[]).some(f=>f.calc)))){const y=scrollY,fk=(Date.now()-(window._pdAt||0)<800&&window._pdId!==t.id&&window._pdId)||(document.activeElement!==t&&document.activeElement?.id);render();scrollTo(0,y);if(fk){const el=document.getElementById(fk);if(el&&el!==document.activeElement)el.focus({preventScroll:true})}else if(Date.now()-(window._tabAt||0)<500&&t.id){const all=[...V.querySelectorAll('input:not([readonly]):not([disabled]),select:not([disabled]),textarea')],i=all.findIndex(x=>x.id===t.id),nx=all[i+(window._tabBack?-1:1)];nx?.focus({preventScroll:true})}}return}   // keep the field the user clicked or tabbed into
 if(t.dataset.li!=null&&t.tagName==='SELECT'){const l=d.lines[+t.dataset.li];l[t.dataset.lk]=t.value;onLine(st.view,t.dataset.lk,l);const y=scrollY;render();scrollTo(0,y)}});

V.addEventListener('submit',async e=>{if(e.target.id!=='uform')return;e.preventDefault();if(BUSY.n)return;withBusy(async()=>{
 const b=readUserForm('nu',e.target);
 try{await API.j('POST','/api/users',b);e.target.reset();document.activeElement?.blur();toast(`${b.name} added`);await refreshUsers();render()}catch(x){toast(x.message,1)}},'Saving…')});
$('#nav').addEventListener('click',async e=>{const mb=e.target.closest('[data-menu]');if(mb){st.menu=st.menu===mb.dataset.menu?null:mb.dataset.menu;renderChrome();return}
 if(e.target.closest('.mdd a')){st.menu=null;$('#nav').classList.remove('open');$('#menus').classList.add('picked')}
 const a=e.target.closest('[data-act]')?.dataset.act;if(a){st.menu=null;renderChrome()}
 if(a==='lnch'){openLauncher();return}
 if(a==='installapp'){installApp();return}
 if(a==='logout'){try{await API.j('POST','/api/logout',{})}catch(x){}showLogin('')}
 if(a==='chpw')modal(`<h2>Change your password</h2><div class="fgrid" style="grid-template-columns:1fr"><div class="fld"><label for="cpw0">Current password</label><input id="cpw0" type="password" autocomplete="current-password"></div><div class="fld"><label for="cpw1">New password (8+ characters)</label><input id="cpw1" type="password" autocomplete="new-password"></div><div class="fld"><label for="cpw2">Repeat new password</label><input id="cpw2" type="password" autocomplete="new-password"></div></div><div class="acts"><button class="btn" data-act="mclose">Cancel</button><button class="btn pri" data-act="dochpw">Change password</button></div>`)});

// Employee photo: centre-crop to a square, 192 px JPEG (~10 KB)
function shrinkPhoto(file){return new Promise((ok,no)=>{if(!/^image\//.test(file.type))return no(new Error('Choose an image file (JPG or PNG).'));if(file.size>15e6)return no(new Error('That image is over 15 MB. Choose a smaller file.'));
 const rd=new FileReader();rd.onerror=()=>no(new Error('Could not read that image.'));rd.onload=()=>{const img=new Image();img.onerror=()=>no(new Error('Could not read that image.'));img.onload=()=>{
  const W=img.naturalWidth,H=img.naturalHeight,m=Math.min(W,H),S=192,cv=document.createElement('canvas');cv.width=S;cv.height=S;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,S,S);
  g.drawImage(img,(W-m)/2,Math.max(0,(H-m)/2-(H>W?(H-m)*0.15:0)),m,m,0,0,S,S);ok(cv.toDataURL('image/jpeg',.82))};img.src=rd.result};rd.readAsDataURL(file)})}
// avatar: employee photo, else initials
function avHTML(e,name,cls='av'){return e?.photo?`<span class="${cls} pic"><img src="${esc(e.photo)}" alt=""></span>`:`<span class="${cls}">${esc(initials(name||e?.name||''))}</span>`}
// Shrink an uploaded logo so it stays small (max 400×200, PNG keeps transparency).
function shrinkLogo(file){return new Promise((ok,no)=>{if(!/^image\//.test(file.type))return no(new Error('Choose an image file (PNG or JPG).'));if(file.size>8e6)return no(new Error('That image is over 8 MB. Choose a smaller file.'));
 const rd=new FileReader();rd.onerror=()=>no(new Error('Could not read that image.'));rd.onload=()=>{const img=new Image();img.onerror=()=>no(new Error('Could not read that image.'));img.onload=()=>{
  const k=Math.min(1,400/(img.naturalWidth||400),200/(img.naturalHeight||200)),w=Math.max(1,Math.round((img.naturalWidth||400)*k)),h=Math.max(1,Math.round((img.naturalHeight||200)*k));
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(img,0,0,w,h);let u=cv.toDataURL('image/png');
  if(u.length>350000){const c2=document.createElement('canvas');c2.width=w;c2.height=h;const g=c2.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h);u=c2.toDataURL('image/jpeg',.85)}ok(u)};img.src=rd.result};rd.readAsDataURL(file)})}


/* ---------- keyboard: Enter / Tab move field to field; dialogs work without the mouse ----------
   Enter on a field moves to the next field of the form (or dialog). Tab cycles inside an open dialog.
   Enter on a dialog with no field focused presses its default button (data-def, else the first button).
   Esc still closes dialogs. Search boxes, list buttons and the Save button keep their own Enter. */
function kbVisible(el){return el.offsetParent!==null||getComputedStyle(el).position==='fixed'}
function kbFields(scope){return [...scope.querySelectorAll('input:not([type=hidden]),textarea,select,button.ss')].filter(el=>el.tabIndex>=0&&!el.disabled&&!el.readOnly&&!el.closest('.sspop')&&kbVisible(el)&&!(el.type==='search')&&!/search/i.test(el.placeholder||''))}
function kbMove(from,back){const m=$('#modal'),scope=from.closest('#modal')?m:$('#view');if(!scope)return false;const els=kbFields(scope),i=els.indexOf(from),nx=els[i+(back?-1:1)];if(!nx)return false;nx.focus();if(nx.tagName==='INPUT'&&/^(text|number|date|search|)$/.test(nx.type))try{nx.select()}catch(e){}return true}
function kbDefault(m){const b=m.querySelector('.dlg [data-def]')||m.querySelector('.dlg .pri')||m.querySelector('.dlg button:not([disabled])');if(b){b.click();return true}return false}
document.addEventListener('keydown',e=>{
 const m=$('#modal'),inModal=!!m&&!m.hidden;
 if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing&&!BUSY.n){
  const t=e.target;
  if(inModal&&(!t||t===document.body||(t.closest&&t.closest('.dlg')&&!/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(t.tagName)))){e.preventDefault();kbDefault(m);return}
  if(t&&(t.tagName==='INPUT'||t.tagName==='SELECT')&&!t.closest('.sspop')&&!/^(file|button|submit|reset)$/.test(t.type)&&(inModal?m.contains(t):!!t.closest('#view'))){
   e.preventDefault();if(!kbMove(t,false)&&inModal)kbDefault(m)}
 }
 if(e.key==='Tab'&&inModal&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
  const els=[...m.querySelectorAll('input,select,textarea,button,a[href]')].filter(el=>!el.disabled&&el.tabIndex>=0&&kbVisible(el));
  if(!els.length)return;const i=els.indexOf(document.activeElement),last=els.length-1;
  if(!e.shiftKey&&(i===last||i<0)){e.preventDefault();els[0].focus()}
  else if(e.shiftKey&&(i<=0)){e.preventDefault();els[last].focus()}
 }
});
// Enter on a searchable dropdown's search box picks the item; then go on to the next field
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('ssq')&&!ssOpen&&document.activeElement?.classList.contains('ss'))kbMove(document.activeElement,false)});
// dialog opens with focus on its first field, or on its default button
const _modal0=modal;
modal=function(h){_modal0(h);const m=$('#modal');if(!m)return;const fs=kbFields(m);if(fs.length){fs[0].focus();return}const b=m.querySelector('.dlg [data-def]')||m.querySelector('.dlg .pri')||m.querySelector('.dlg button:not([disabled])');b&&b.focus()};
