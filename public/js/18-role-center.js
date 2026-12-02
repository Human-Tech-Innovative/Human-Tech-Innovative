/* ---- Role Center ---- */
let rcSel=null,rcDraft=null,rcDirty=false,rcNew=false;
const roleUsers=r=>Object.values(USERS).filter(u=>u.active!==false&&rolesOf(u.role).includes(r));
const normPerm=s=>R.ACTIONS.filter(a=>a!=='d'&&String(s||'').includes(a)).join('');
function rolesHTML(){const names=Object.keys(ROLEDEFS).filter(k=>!ROLEDEFS[k].fixed);if(!rcDirty){if(!rcSel||!ROLEDEFS[rcSel])rcSel=names[0]||null;rcDraft=rcSel?clone(ROLEDEFS[rcSel]):null;rcNew=false}
 const groups=[...new Set(R.PAGES.map(p=>p.group))];
 const grid=rcDraft?`<div class="tablewrap"><table class="rc"><thead><tr><th>Work page</th>${R.ACTIONS.map(a=>`<th class="c">${a==='d'?`<span title="Only the Master role can delete">${R.ACTION_LABELS[a]} 🔒</span>`:`<button class="btn sm" data-act="rccol" data-ra="${a}" title="Tick or untick the whole column">${R.ACTION_LABELS[a]}</button>`}</th>`).join('')}<th class="c">All</th></tr></thead><tbody>
  ${groups.map(g=>`<tr class="rg" style="--gc:var(--g-${g.toLowerCase()})"><td colspan="${R.ACTIONS.length+2}">${esc(g)}</td></tr>`+R.PAGES.filter(p=>p.group===g).map(p=>{const cur=String(rcDraft.perms[p.key]||'');
   return `<tr><td>${esc(p.title)}</td>${R.ACTIONS.map(a=>`<td class="c">${p.acts.includes(a)?`<input type="checkbox" data-rp="${p.key}" data-ra="${a}" ${cur.includes(a)?'checked':''} ${a==='d'?'disabled title="Only the Master role can delete"':''} aria-label="${esc(p.title)}: ${R.ACTION_LABELS[a]}">`:'<span class="muted">·</span>'}</td>`).join('')}<td class="c"><input type="checkbox" data-rall="${p.key}" ${p.acts.filter(a=>a!=='d').every(a=>cur.includes(a))?'checked':''} aria-label="Everything on ${esc(p.title)}"></td></tr>`}).join('')).join('')}
 </tbody></table></div>`:'';
 return `<div class="head"><div><div class="crumb">Setup</div><h1>Role Center</h1></div></div>
 <div class="rcwrap"><aside class="tab"><h2>Roles<span class="sp"></span><button class="btn sm" data-act="rcnew">+ New role</button></h2><div style="padding:6px">
  <div class="rci dis"><b>Admin</b><span class="muted">Everything except delete · ${roleUsers('Admin').length} users</span></div>
  <div class="rci dis"><b>${R.MASTER}</b><span class="muted">Everything + the only role that can delete · ${roleUsers(R.MASTER).length} users</span></div>
  ${names.map(nm=>`<button class="rci ${nm===rcSel?'on':''}" data-act="rcsel" data-role="${esc(nm)}"><b>${esc(nm)}</b><span class="muted">${ROLEDEFS[nm].builtIn?'Built-in':'Custom'} · ${roleUsers(nm).length} users</span></button>`).join('')}
  ${rcNew&&rcSel&&!ROLEDEFS[rcSel]?`<div class="rci on"><b>${esc(rcSel)}</b><span class="muted">New · not saved yet</span></div>`:''}</div></aside>
 <section class="tab">${rcDraft?`<h2>${esc(rcSel)}<span class="sp"></span><button class="btn pri sm" data-act="rcsave">Save role</button><button class="btn sm" data-act="rccopy">Copy as new role</button>${ROLEDEFS[rcSel]?.builtIn?'<button class="btn sm" data-act="rcreset">Reset to default</button>':''}${ROLEDEFS[rcSel]?'<button class="btn sm danger" data-act="rcdel">Delete role</button>':''}</h2>
  <div class="body"><div class="fld" style="max-width:640px"><label for="rcdesc">Description</label><input id="rcdesc" value="${esc(rcDraft.desc||'')}"></div>
  <p class="hint">Tick what this role may do on each work page. <b>Approve</b> covers approve, reject, release, confirm and the final posting of invoices and journals. <b>Post / Process</b> covers GRN posting, material issue, dispatch, gate in/out and production steps. A user with several roles gets everything their roles allow. Pages a role can’t view are hidden from its menu. <b>Delete 🔒</b> belongs only to the <b>Master</b> role: give Master to a user in User Master to let them delete records.</p></div>${grid}`
  :'<div class="body muted">No roles yet. Click “+ New role”.</div>'}</section></div>`}
async function saveRoles(next,msg){try{await API.j('PUT','/api/docs/settings/roles',next);CUSTOM_ROLES=next;applyRoles();computeRole();rcDirty=false;rcNew=false;toast(msg);render()}catch(x){wErr(x)}}
function roleNameOk(nm){if(!nm)return 'Enter a role name.';if(/[,]/.test(nm))return 'A role name can’t contain a comma.';if(nm==='Admin'||nm===R.MASTER||ROLEDEFS[nm])return 'A role with this name already exists.';return ''}

