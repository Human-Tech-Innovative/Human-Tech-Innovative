/* ---- Approval Flow ---- */
let afDraft=null,afDirty=false;
function apprHTML(){if(!afDirty)afDraft=Object.fromEntries(Object.keys(APPR_DOCS).map(v=>[v,clone(apprCfg(v)||{on:false,levels:[]})]));const ro=!isAdmin();
 const us=Object.values(USERS).filter(u=>u.active!==false).sort((a,b)=>a.name.localeCompare(b.name));
 const card=v=>{const f=afDraft[v],val=HAS_VALUE.includes(v),dis=ro?'disabled':'';
  return `<section class="tab"><h2>${esc(ENT[v].title)}<span class="sp"></span><label class="tg"><input type="checkbox" data-afon="${v}" ${f.on?'checked':''} ${dis}> Use approval flow</label></h2>
  ${f.on?`<div class="tablewrap"><table class="lines"><thead><tr><th>Level</th><th>Name</th><th>Approver</th><th>Who</th>${val?'<th>Only if value above (₹)</th>':''}<th></th></tr></thead><tbody>
  ${(f.levels||[]).map((l,i)=>`<tr><td class="muted">${i+1}</td><td><input data-af="${v}" data-al="${i}" data-ak="name" value="${esc(l.name||'')}" placeholder="e.g. HOD" ${dis} aria-label="Level name"></td>
   <td><select data-af="${v}" data-al="${i}" data-ak="type" ${dis} aria-label="Approver type">${[['manager','Reporting manager of requester'],['user','Specific user'],['role','Any user with role']].map(([k,t])=>`<option value="${k}" ${(l.type||'manager')===k?'selected':''}>${t}</option>`).join('')}</select></td>
   <td>${l.type==='user'?`<select data-af="${v}" data-al="${i}" data-ak="user" ${dis} aria-label="User"><option value="">— Select user —</option>${us.map(u=>`<option value="${esc(u.id)}" ${l.user===u.id?'selected':''}>${esc(u.name)}${u.designation?' · '+esc(u.designation):''}</option>`).join('')}</select>`
    :l.type==='role'?`<select data-af="${v}" data-al="${i}" data-ak="role" ${dis} aria-label="Role"><option value="">— Select role —</option>${Object.keys(ROLES).map(r=>`<option ${l.role===r?'selected':''}>${esc(r)}</option>`).join('')}</select>`
    :'<span class="muted">From User Master → Reports to</span>'}</td>
   ${val?`<td class="n"><input type="number" min="0" data-af="${v}" data-al="${i}" data-ak="min" value="${esc(l.min||'')}" placeholder="any value" ${dis} aria-label="Minimum value"></td>`:''}
   <td class="x">${ro?'':`<button class="xbtn" data-act="afdel" data-af="${v}" data-al="${i}" aria-label="Remove level">✕</button>`}</td></tr>`).join('')||`<tr><td colspan="6" class="empty">No levels yet.</td></tr>`}
  </tbody></table></div><div class="body" style="padding-top:8px">${ro?'':`<button class="btn sm" data-act="afadd" data-af="${v}">+ Add level</button>`}</div>`
  :`<div class="body muted" style="font-size:13px">Off. Anyone whose role has Approve on ${esc(ENT[v].title)} approves it in one step.</div>`}</section>`};
 return `<div class="head"><div><div class="crumb">Setup</div><h1>Approval Flow</h1></div></div>
 ${ro?'':'<div class="pane"><button class="btn pri" data-act="afsave">Save approval flow</button></div>'}
 <div class="note">With a flow on, the person who creates a document clicks <b>Submit for approval</b>, and it goes through the levels in order. Each approver also needs <b>Approve</b> on that page in Role Center. Nobody approves their own document (except Admin). A level with a value limit is skipped for smaller documents; if every level is skipped, the document is approved straight away.</div>
 <div class="cols2">${Object.keys(APPR_DOCS).map(card).join('')}</div>`}

