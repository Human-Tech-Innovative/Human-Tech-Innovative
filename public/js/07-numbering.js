/* ---------- numbering ---------- */
function fyCode(ds){const d=new Date((ds||today())+'T00:00'),y=d.getFullYear(),m=d.getMonth()+1;if(company.fy==='January')return String(y);const s=m>=4?y:y-1;return String(s).slice(2)+String(s+1).slice(2)}
function docNo(c,v,d){return genNo(v,d)}

