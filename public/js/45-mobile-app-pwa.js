/* ---------- mobile app (PWA) ---------- */
let installEvt=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;renderWho()});
window.addEventListener('appinstalled',()=>{installEvt=null;renderWho();toast('App installed')});
// Install app lives in the account menu (under Change password), shown only when this device can install it.
function canInstall(){return !standalone()&&(!!installEvt||isIOS)}
async function installApp(){
 if(installEvt){installEvt.prompt();await installEvt.userChoice.catch(()=>{});installEvt=null;renderWho();return}
 modal(`<h2>Install on iPhone / iPad</h2><ol style="padding-left:18px;line-height:1.9;margin:0"><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (square with an arrow).</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol><div class="acts"><button class="btn pri" data-act="mclose">OK</button></div>`)}
// Phones pause the connection in the background; catch up as soon as the app is opened again.
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&me.id&&(!ws||ws.readyState>1)){wsTry=0;loadAll().catch(()=>{});connectWS()}});

fetch('/api/brand').then(r=>r.json()).then(b=>{if(!b)return;setTitle(b.name);const el=$('#lbrand');if(el)el.innerHTML=(b.logo?`<img class="logo" src="${esc(b.logo)}" alt="" style="height:40px;width:auto;max-width:140px;object-fit:contain">`:`<div class="mark">${esc(initials(b.name||'GS'))}</div>`)+`<div><b>${esc(b.name||'Human Tech Innovative Technology')}</b><small>Manufacturing ERP · sign in</small></div>`}).catch(()=>{});
try{applyLook(JSON.parse(localStorage.getItem('erp_look')||'{}'))}catch(e){}
route();
if(!me.id)V.innerHTML=`<div class="pload">${loaderHTML('Loading…')}</div>`;
(async()=>{try{const r=await API.j('GET','/api/me');setMe(r.user);if(me.mustChange){pwForce();return}await loadAll();connectWS()}catch(e){if(e.code!=='unauth'){$('#login').hidden=false;$('#lerr').textContent=e.message}}})();

