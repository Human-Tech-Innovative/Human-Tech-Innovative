/* ---------- back-dated entries ----------
   Only the Master role may enter a date before today (or everyone, if Company Profile allows it).
   Posting Date = the date stock / accounts entries get; blank means the day it is posted. */
const backOK=()=>R.canDelete(me.roles)||company.backdate==='Everyone';
const postDt=d=>((st.mEdit&&d.postDate)||(backOK()&&d.postDate))?d.postDate:today();
function backDateErr(v,d,old){if(backOK()||ENT[v]?.mod==='hr')return '';   // HR records (punches, canteen, claims…) are about past days by nature
for(const k of ['date','postDate']){const f=ENT[v]?.fields.find(x=>x.k===k);if(!f||!d[k])continue;
  if(d[k]<today()&&(!old||old[k]!==d[k]))return `${f.l.replace(/ \(.*\)/,'')} can’t be before today. Only the Master role can make back-dated entries.`}return ''}
