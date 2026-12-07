/* ---------- state & routing ---------- */
const st={view:'dash',draft:null,isNew:false,q:'',pop:false,filt:'',skip:false};
let coDirty=false;
function route(){scBar();const h=(location.hash||'').slice(1);if(h!=='menuorder')st.mo=null;if(st.skip&&h===st.view){st.skip--;render();return}st.skip=0;ssClose();if(!$('#modal').hidden)mclose();coDirty=false;serDirty=false;pdDirty=false;rcDirty=false;afDirty=false;
 st.view=(ENT[h]||PAGES.includes(h))?h:'dash';st.draft=null;st.mEdit=false;st.q='';st.pop=false;st.filt=[];st.msOpen=null;$('#nav').classList.remove('open');st.menu=null;render();scrollTo(0,0)}
window.addEventListener('hashchange',route);
let raf=0;function schedule(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;computeRole();renderChrome();if(!st.draft&&!(st.view==='company'&&coDirty)&&!(st.view==='series'&&serDirty)&&!(st.view==='printdesign'&&pdDirty)&&!(st.view==='roles'&&rcDirty)&&!(st.view==='apprflow'&&afDirty)&&!(st.view==='users'&&document.activeElement?.closest?.('#uform')))render()})}

