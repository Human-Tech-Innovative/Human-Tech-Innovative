/* ---------- roles ---------- */
const rolesOf=s=>R.parseRoles(s,ROLEDEFS);
function computeRole(){const u=USERS[me.id];if(u){me.roles=u.active===false?[]:rolesOf(u.role);me.name=u.name}me.role=me.roles.join(', ')||'No role';me.owner=me.roles.includes('Admin')}
function isAdmin(){return me.roles.includes('Admin')}
// can(page, action): v view · c create · e edit · d delete · a approve · p post/process
const can=(v,a)=>!readOnly&&R.can(me.roles,ROLEDEFS,v,a);
const canEnt=v=>can(v,'c')||can(v,'e');
const canAppr=v=>can(v,'a');
const viewerOnly=()=>!isAdmin()&&!R.PAGES.some(p=>['c','e','d','a','p'].some(a=>R.can(me.roles,ROLEDEFS,p.key,a)));
const SETUP_PAGES=['company','users','series','roles','apprflow','menuorder','auditlog','printdesign','colsetup'];
// main menu (All menus tiles) in the order the company chose in Setup → Menu Order
function navOrdered(ord){ord=ord||company.menuOrder||[];const pos=g=>{const i=ord.indexOf(g);return i<0?999+NAV.findIndex(x=>x[0]===g):i};return [...NAV].sort((a,b)=>pos(a[0])-pos(b[0]))}
function canSee(v){if(v==='dash'||isAdmin())return true;if(v==='plantdash'&&['prs','pos','grns','stock','prods','sos','qcs','gatepasses','mrs','journals'].some(k=>canSee(k)))return true;if((v==='company'||v==='auditlog')&&R.canDelete(me.roles))return true;if(SETUP_PAGES.includes(v))return false;return R.can(me.roles,ROLEDEFS,v,'v')}
const initials=s=>String(s||'?').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?';
function noAccessHTML(){return `<div class="head"><div><h1>No access</h1></div></div><div class="note">Your role doesn’t include this page. Ask the ERP admin to add the role you need in Users &amp; Roles.</div><p><a class="btn pri" href="#dash">Go to home</a></p>`}
function nameOf(id){if(!id)return '—';const u=USERS[id];if(!u)return 'Former user';const e=empOfUser(u);return e?empFull(e):u.name}
const myName=()=>nameOf(me.id);
const byName=x=>x?.nm||nameOf(x?.by);
const uname=id=>`<span>${esc(nameOf(id))}</span>`;

