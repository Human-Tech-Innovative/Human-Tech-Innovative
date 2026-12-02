/* ---------- reset all transactions (Master only) ---------- */
const txnCounts=()=>R.TXN_COLLECTIONS.map(c=>[c,Object.keys(S[c]||{}).length]).filter(([,k])=>k);
function resetSectionHTML(){if(!R.canDelete(me.roles))return '';const t=txnCounts(),tot=t.reduce((a,[,k])=>a+k,0);
 return `<section class="tab danger"><h2>Reset all transactions <span class="pill p-bad">Master only</span></h2><div class="body">
 <p>Starts the ERP fresh for live entry. <b>Cleared:</b> every document and all stock — purchase requisitions, orders, GRNs, invoices, material requests / issues / returns / transfers, gate passes, QC, production orders, sales orders, dispatches, stock journals, the stock ledger, and HR punch data, leave, comp-off, gate pass, resignation, payroll, PMS, canteen, claims, recruitment, induction and letter records (${tot.toLocaleString('en-IN')} records now).</p>
 <p><b>Kept:</b> company profile, all masters (items, item types, BOMs, routings, work centers, suppliers, customers, supplier item codes, employees, departments, warehouses, units), users, roles, approval flows and number series. Document numbers start again from 1.</p>
 <button class="btn" data-act="backup">Download full backup first (JSON)</button> <button class="btn danger-btn" data-act="resetask" ${tot?'':'disabled'}>Reset all transactions…</button></div></section>`}
