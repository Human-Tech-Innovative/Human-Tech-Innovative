/* ---------- reference data ---------- */
const STATES=[['01','Jammu and Kashmir'],['02','Himachal Pradesh'],['03','Punjab'],['04','Chandigarh'],['05','Uttarakhand'],['06','Haryana'],['07','Delhi'],['08','Rajasthan'],['09','Uttar Pradesh'],['10','Bihar'],['11','Sikkim'],['12','Arunachal Pradesh'],['13','Nagaland'],['14','Manipur'],['15','Mizoram'],['16','Tripura'],['17','Meghalaya'],['18','Assam'],['19','West Bengal'],['20','Jharkhand'],['21','Odisha'],['22','Chhattisgarh'],['23','Madhya Pradesh'],['24','Gujarat'],['26','Dadra and Nagar Haveli and Daman and Diu'],['27','Maharashtra'],['29','Karnataka'],['30','Goa'],['31','Lakshadweep'],['32','Kerala'],['33','Tamil Nadu'],['34','Puducherry'],['35','Andaman and Nicobar Islands'],['36','Telangana'],['37','Andhra Pradesh'],['38','Ladakh'],['97','Other Territory'],['96','Outside India (Export)']];
// Parties outside India: imports (suppliers) and exports (customers). GST state code 96 = other country.
const GRN_AGAINST=['Purchase Order','Direct'];
const BOE_FR=['Actual (enter amount)','Not known — 20% of FOB'],BOE_INS=['Actual (enter ₹ amount)','Not known — 1.125% of FOB'];
const boeHasFr=d=>['CIF','CFR / C&F','DAP','DDP'].includes(d.incoterm),boeHasIns=d=>['CIF','DAP','DDP'].includes(d.incoterm);   // already inside the invoice price

const WEEKDAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const EMP_CATS=['On-roll','Off-roll','Contract','Trainee','Apprentice'],EMP_STATUS=['Active','Probation','Notice Period','Left'];
const EXIT_AREAS=['Reporting Manager / Department','Stores','IT','Admin','Accounts','HR'];
const NOTICE_TYPES=['News','Circular','Offer','Policy'];
const PMS_RATINGS=['Outstanding','Exceeds Expectations','Meets Expectations','Needs Improvement','Unsatisfactory'];
const CAND_STAGES=['Applied','Screening','Interview','Selected','Offered','Joined','Rejected','Withdrawn'];
const LETTER_TYPES=['Offer Letter','Appointment Letter','Confirmation Letter','Increment Letter','Relieving Letter','Experience Letter'];
const INS_TYPES=['Mediclaim (GMC)','Personal Accident (GPA)','Term Life (GTL)','ESIC','Workmen Compensation'];
const INDUCT_TOPICS=[['HR policies, attendance & leave rules','HR'],['Safety, PPE & emergency drill (EHS)','EHS'],['Quality system & cleanroom discipline','Quality'],['Plant tour & solar cell process overview','Production'],['IT, e-mail & ERP login','IT'],['Department introduction & job briefing','Reporting Manager']];
const payMonths=()=>{const o=[],t=new Date();for(let i=-1;i<24;i++)o.push(new Date(Date.UTC(t.getFullYear(),t.getMonth()-i,1)).toISOString().slice(0,7));return o};
const fyNow=()=>{const t=new Date(),y=t.getMonth()>=3?t.getFullYear():t.getFullYear()-1;return `FY ${y}-${String(y+1).slice(2)}`};
const EXIT_CHECK={'Reporting Manager / Department':'Work handover & documents','Stores':'Tools, PPE, materials returned','IT':'Laptop, e-mail, ERP login closed','Admin':'ID card, keys, uniform, accommodation','Accounts':'Advances, loans, imprest settled','HR':'Exit interview, F&F, relieving letter'};
