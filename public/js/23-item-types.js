/* ---------- item types ---------- */
// Copy GST slab, HSN and QC rule from the matching group / sub-group row of the item type.
function applyGroup(d){const rows=typeRows(d.type);const r=rows.find(x=>x.group===d.group&&(x.subgroup||'')===(d.subgroup||''))||rows.find(x=>x.group===d.group&&!x.subgroup)||(d.subgroup?null:rows.find(x=>x.group===d.group));
 if(!r)return;if(r.gst!==''&&r.gst!=null)d.gst=n(r.gst);if(r.hsn)d.hsn=r.hsn;d.qc=r.qc==='Yes'}

