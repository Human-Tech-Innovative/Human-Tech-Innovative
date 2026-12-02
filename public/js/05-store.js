/* ---------- store ---------- */
const COLS=[...Object.keys(ENT),'ledger','appusers','rosters'];
const S={};COLS.forEach(c=>S[c]={});
let company={},mode='connecting',stale=false,ready=false,readOnly=false;
let USERS={};
const me={id:null,role:R.BASE,roles:[R.BASE],owner:false,name:'',email:''};
const get=(c,v)=>v==null||v===''?null:S[c][sid(v)]||null;
const list=c=>Object.values(S[c]);
const enc=encodeURIComponent;
const API={async j(m,u,b){let r;
  try{r=await fetch(u,{method:m,credentials:'same-origin',headers:m==='GET'?{}:{'Content-Type':'application/json','X-ERP':'1'},body:b!==undefined?JSON.stringify(b):undefined})}
  catch(e){throw {code:'unavailable',message:'Server not reachable. Check your internet connection.'}}
  let t={};try{t=await r.json()}catch(e){}
  if(r.status===401&&!u.endsWith('/login')){showLogin('Your session ended. Please sign in again.');throw {code:'unauth',message:t.error||'Please sign in.'}}
  if(!r.ok)throw {code:r.status===403?'forbidden':r.status===409?'exists':'error',message:t.error||('Server error '+r.status)};
  return t}};
async function put(c,id,data,create){const old=S[c][id];S[c][id]=data;try{const r=await API.j('PUT',`/api/docs/${enc(c)}/${enc(id)}`+(create?'?create=1':''),data);
  if(r?.made)setTimeout(()=>toast(`Login created for ${data.name||'the employee'} — signs in with ${r.made}, password 12345 (must be changed at first sign-in). HR self-service only.`),900);
  if(r?.login)setTimeout(()=>toast({updated:`Login e-mail also changed — ${data.name||'the employee'} now signs in with ${data.email}.`,taken:'E-mail saved, but another login already uses it — the sign-in e-mail was not changed.','admin-only':'This employee’s login is an Admin / Master — only an Admin can change its sign-in e-mail.'}[r.login]||'',r.login!=='updated'),400)}catch(e){if(old)S[c][id]=old;else delete S[c][id];if(e?.code!=='exists')wErr(e);reloadCol(c);throw e}}
async function del(c,id){const old=S[c][id];delete S[c][id];try{await API.j('DELETE',`/api/docs/${enc(c)}/${enc(id)}`)}catch(e){if(old)S[c][id]=old;wErr(e);throw e}}
async function reloadCol(c){try{const r=await API.j('GET','/api/docs/'+enc(c));const o={};for(const x of r.docs)o[x.id]=x.data;S[c]=o;schedule()}catch(e){}}
function wErr(e){if(e?.code==='unauth')return;toast(e?.code==='forbidden'?(e.message||'Your role can’t make this change.'):'Could not save: '+(e?.message||e),1)}

