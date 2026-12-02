/* ---------- company logo → app icons ---------- */
function loadImg(src){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})}
// draw the logo centred on a white square; `fill` = share of the square the logo may use
function iconPng(img,size,fill){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');x.fillStyle='#ffffff';x.fillRect(0,0,size,size);
 const r=Math.min(size*fill/img.width,size*fill/img.height),w=img.width*r,h=img.height*r;x.imageSmoothingQuality='high';x.drawImage(img,(size-w)/2,(size-h)/2,w,h);return c.toDataURL('image/png')}
async function makeIcons(logo){if(!logo)return null;const img=await loadImg(logo);
 return {i192:iconPng(img,192,.84),i512:iconPng(img,512,.84),m512:iconPng(img,512,.62),a180:iconPng(img,180,.84),f64:iconPng(img,64,.92),v:Date.now().toString(36),src:logo.length+':'+logo.slice(-40)}}
const iconsStale=c=>!!c.logo&&(!c.icons||c.icons.src!==c.logo.length+':'+c.logo.slice(-40));
// browser tab + iPhone icons follow the logo
function applyIcons(){const v=company.icons?.v,set=(sel,href)=>{let l=document.querySelector(sel);if(!l){l=document.createElement('link');l.rel=sel.match(/rel="([^"]+)"/)[1];document.head.appendChild(l)}l.href=href};
 if(v){set('link[rel="icon"]','/icons/favicon.png?v='+v);document.querySelector('link[rel="icon"]').type='image/png';set('link[rel="apple-touch-icon"]','/icons/apple-touch-icon.png?v='+v)}}
async function ensureIcons(){if(!isAdmin()||!iconsStale(company))return;try{const ic=await makeIcons(company.logo);if(!ic)return;company={...company,icons:ic};await API.j('PUT','/api/docs/settings/company',company);applyIcons()}catch(e){console.warn('icons',e)}}
const busyMsgFor=a=>({dotxnreset:'Clearing transactions…',save:'Saving…',wf:'Processing…',dodelete:'Deleting…',doimport:'Importing…',rcsave:'Saving…',cosave:'Saving…'}[a]||(/^(do|save|add|create|upd)/.test(a)?'Saving…':'Please wait…'));
async function withBusy(fn,msg){if(BUSY.n)return;BUSY.n++;const el=$('#busy');const sp=el.querySelector('.spin');if(sp&&!sp.dataset.l){sp.outerHTML=`<div class="spin lspin sm" data-l="1" aria-hidden="true"><span class="lring"></span><span class="llogo">${loaderLogo()}</span></div>`}else if(sp)sp.querySelector('.llogo').innerHTML=loaderLogo();$('#busyMsg').textContent=msg||'Please wait…';const tm=setTimeout(()=>{el.hidden=false},150);
 try{return await fn()}catch(e){console.error(e);toast(e?.message||'Something went wrong. Try again.',1)}finally{clearTimeout(tm);BUSY.n--;if(!BUSY.n)el.hidden=true}}
document.addEventListener('keydown',e=>{if(BUSY.n&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation()}},true);

