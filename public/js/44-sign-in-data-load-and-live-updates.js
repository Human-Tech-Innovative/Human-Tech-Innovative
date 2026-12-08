/* ---------- sign-in, data load and live updates ---------- */
let ws=null,wsTry=0,wsTimer=0;
function showLogin(msg){if(ws){ws.onclose=null;try{ws.close()}catch(e){}ws=null}clearTimeout(wsTimer);
 for(const c of COLS)S[c]={};company={};SERIES={};PRINT={};COLW={};CUSTOM_ROLES={};APPROVALS={};applyRoles();USERS={};me.id=null;scBar();mode='connecting';ready=false;st.draft=null;mclose();
 $('#lerr').textContent=msg||'';pwFormReset();$('#login').hidden=false;$('#view').innerHTML='';setTimeout(()=>$('#lemail').focus(),50)}
function setMe(u){me.id=u.id;me.name=u.name;me.email=u.email;me.empCode=u.empCode||'';me.designation=u.designation||'';me.roles=rolesOf(u.role);me.role=me.roles.join(', ')||'No role';me.owner=me.roles.includes('Admin');me.mustChange=!!u.mustChange;$('#login').hidden=true}
async function loadAll(){const r=await API.j('GET','/api/all');for(const c of COLS)S[c]={};
 SERIES={};PRINT={};COLW={};for(const x of r.docs){if(x.collection==='settings'&&x.id==='print')PRINT=x.data||{};if(x.collection==='settings'){if(x.id==='colwidths')COLW=x.data||{};if(x.id==='company')company=x.data;if(x.id==='series')SERIES=x.data||{};if(x.id==='roles')CUSTOM_ROLES=x.data||{};if(x.id==='approvals')APPROVALS=x.data||{}}else if(S[x.collection])S[x.collection][x.id]=x.data}
 applyRoles();USERS={};for(const u of r.users)USERS[u.id]=u;scBar();mode='live';ready=true;stale=false;computeRole();applyLook();try{localStorage.setItem('erp_logo',company.logo&&company.logo.length<400000?company.logo:'')}catch(e){}if(!st.draft)render();else renderChrome();applyIcons();ensureIcons()}
async function refreshUsers(){try{const r=await API.j('GET','/api/users');USERS={};for(const u of r.users)USERS[u.id]=u;computeRole();schedule()}catch(e){}}
function connectWS(){clearTimeout(wsTimer);const p=location.protocol==='https:'?'wss':'ws';const sock=new WebSocket(`${p}://${location.host}/ws`);ws=sock;
 sock.onopen=()=>{if(wsTry>0)loadAll().catch(()=>{});wsTry=0;stale=false;renderChrome()};
 sock.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}
  if(m.t==='doc'){if(m.c==='settings'){if(m.id==='company'){company=m.d||{};applyIcons()}if(m.id==='series')SERIES=m.d||{};if(m.id==='print')PRINT=m.d||{};if(m.id==='colwidths')COLW=m.d||{};if(m.id==='roles'){CUSTOM_ROLES=m.d||{};applyRoles();computeRole()}if(m.id==='approvals')APPROVALS=m.d||{}}else if(S[m.c]){if(m.d==null)delete S[m.c][m.id];else S[m.c][m.id]=m.d}schedule()}
  if(m.t==='users')refreshUsers();
  if(m.t==='reset'){toast(`All transactions were reset by ${m.by||'the Master user'}. Reloading…`);setTimeout(()=>location.reload(),1500)}};
 sock.onclose=e=>{if(ws!==sock)return;ws=null;if(e.code===4001){API.j('GET','/api/me').catch(()=>{});return}
  stale=true;renderChrome();wsTimer=setTimeout(connectWS,e.code===4002?200:Math.min(30000,1000*2**(wsTry++)))}}
$('#loginForm').addEventListener('submit',async e=>{e.preventDefault();const btn=$('#lbtn');btn.disabled=true;$('#lerr').textContent='';
 try{const r=await API.j('POST','/api/login',{email:$('#lemail').value.trim(),password:$('#lpass').value});$('#lpass').value='';setMe(r.user);if(me.mustChange){pwForce();return}await loadAll();wsTry=0;connectWS();route()}
 catch(x){$('#lerr').textContent=x.message||'Sign-in failed.'}finally{btn.disabled=false}});
// First sign-in with the default / temporary password: a new password is mandatory before anything else opens.
function pwForce(){$('#login').hidden=false;$('#loginForm').hidden=true;$('#lhint').hidden=true;$('#pwForm').hidden=false;$('#fperr').textContent='';$('#fpw1').value=$('#fpw2').value='';setTimeout(()=>$('#fpw1').focus(),50)}
function pwFormReset(){$('#loginForm').hidden=false;$('#lhint').hidden=false;$('#pwForm').hidden=true}
$('#pwForm').addEventListener('submit',async e=>{e.preventDefault();const p=$('#fpw1').value,p2=$('#fpw2').value,b=$('#fpbtn');$('#fperr').textContent='';
 if(p.length<8){$('#fperr').textContent='Use at least 8 characters.';return}if(p!==p2){$('#fperr').textContent='The two passwords don’t match.';return}
 b.disabled=true;try{await API.j('POST','/api/me/password',{password:p});me.mustChange=false;pwFormReset();$('#login').hidden=true;toast('Password saved');await loadAll();wsTry=0;connectWS();route()}
 catch(x){$('#fperr').textContent=x.message||'Could not save the password.'}finally{b.disabled=false}});
$('#fpout').addEventListener('click',async()=>{try{await API.j('POST','/api/logout',{})}catch(x){}pwFormReset();showLogin('')});
// Logo / company name always lead to the home screen, even when already on it.
document.addEventListener('click',e=>{const a=e.target.closest('a[href="#dash"]');if(a&&location.hash==='#dash'){e.preventDefault();route()}});

