/* ---------- phone Back button & leaving a page ----------
   While a dropdown, popup, menu or form is open, one extra history entry is kept, so the phone's
   Back button closes that screen instead of leaving the page / app. */
const OV={ign:0};
const keyJSON=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).filter(x=>!x.startsWith('_')).sort().map(x=>[x,v[x]])):v);
// Changed = differs from how the form was opened (or last saved) AND from what is stored now.
function draftDirty(){const d=st.draft;if(!d||!ENT[st.view]||st.snap==null||JSON.stringify(d)===st.snap)return false;
 const r=S[st.view]?.[d[ENT[st.view].key]];return !(r&&keyJSON(r)===keyJSON(d))}
function ovOpen(){return !!(($('#launcher')&&!$('#launcher').hidden)||ssOpen||!$('#modal').hidden||st.menu||$('#nav').classList.contains('open')||(st.draft&&me.id))}
function ovSync(){if(!me.id)return;if(ovOpen()){if(!history.state?.gsov){history.pushState({gsov:1},'');OV.url=location.href}}
 else if(history.state?.gsov&&!OV.pend&&!OV.ign){OV.pend=1;setTimeout(()=>{OV.pend=0;if(!OV.ign&&!ovOpen()&&history.state?.gsov){OV.ign++;history.back()}},0)}}
function askLeave(go){const L0=$("#launcher");if(L0&&!L0.hidden){L0.hidden=true;document.body.classList.remove("lnch-open")}modal(`<h2>Discard unsaved changes?</h2><p class="muted">You changed this form but haven’t saved it. If you leave now, those changes are lost.</p><div class="acts"><button class="btn" data-act="mclose" data-def="1">Keep editing</button><button class="btn pri" style="background:var(--bad)" data-act="doleave">Discard</button></div>`);OV.go=go}
function leaveForm(){st.draft=null;st.snap=null;render();scrollTo(0,0)}
function closeTop(){
 if($('#launcher')&&!$('#launcher').hidden){closeLauncher();return}
 if(ssOpen){ssClose();return}
 if(!$('#modal').hidden){mclose();return}
 if(st.menu||$('#nav').classList.contains('open')){st.menu=null;$('#nav').classList.remove('open');$('#menuBtn').setAttribute('aria-expanded',false);renderChrome();ovSync();return}
 if(st.draft){if(draftDirty())askLeave(leaveForm);else leaveForm()}}
window.addEventListener('popstate',()=>{if(OV.ign){OV.ign--;return}
 if(history.state?.gsov){if(!ovOpen()&&!OV.ign){OV.ign++;history.back()}return}   // stale entry from a page already left
 if(location.href!==OV.url)return;   // moving to another page also fires popstate; route() handles that
 if(ovOpen())closeTop()});
// Tapping a menu link while a form has unsaved changes asks first.
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||!draftDirty()||e.target.closest('#modal'))return;
 const to=a.getAttribute('href');e.preventDefault();e.stopPropagation();st.menu=null;$('#nav').classList.remove('open');renderChrome();askLeave(()=>{st.draft=null;st.snap=null;if(location.hash===to)leaveForm();else location.hash=to})},true);
window.addEventListener('beforeunload',e=>{if(draftDirty()){e.preventDefault();e.returnValue=''}});

