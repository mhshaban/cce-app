/* CCE StableOS: advanced reports, receipts and customer statements,
   backup / export / restore, and the Tools page.
   Moved out of app-core.js in v4.56.0 without changes to behaviour. This is a
   classic script sharing the page's global scope: it uses app-core's data
   (income, expenses, horses...) and helpers (BD, esc, fmt, t...) at call time,
   so it loads right after app-core.js. */
// ══════════════════════════════════════════════════════════
// ADVANCED REPORTS / RECEIPTS / BACKUP / HEALTH / TOOLS
// ══════════════════════════════════════════════════════════
function monthKeyFromDate(d){return String(d||'').slice(0,7);}
function currentMonthKey(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');}
function previousMonthKey(k=currentMonthKey()){
  const [y,m]=k.split('-').map(Number); const d=new Date(y,m-2,1);
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
}
function periodStatsForMonth(k,maxDay=null){
  const inPeriod=r=>monthKeyFromDate(r.date)===k&&(!maxDay||parseInt(String(r.date).slice(8,10),10)<=maxDay);
  const inc=income.filter(inPeriod);
  const exp=expenses.filter(inPeriod);
  const grossCollected=calcGrossIncomeReceived(inc);
  const cashRevenue=calcIncomeReceived(inc);
  const instructorShares=calcInstructorShares(inc);
  const paidExp=calcPaidExpenses(exp);
  const pendingIncome=calcIncomePending(inc);
  const unpaidExp=calcPendingAmount(exp);
  const netCash=cashRevenue-paidExp;
  const expected=(inc.reduce((s,r)=>s+incomeStableExpected(r),0))-exp.reduce((s,r)=>s+moneyNum(r.amount_bd),0);
  const collectionBase=inc.reduce((s,r)=>s+moneyNum(r.amount_bd),0);
  return {inc,exp,grossCollected,cashRevenue,instructorShares,paidExp,pendingIncome,unpaidExp,netCash,expected,collectionBase,collectionRate:collectionBase?grossCollected/collectionBase*100:0,expenseRatio:cashRevenue?paidExp/cashRevenue*100:0};
}
function pctDelta(cur,prev){ if(!prev) return cur?'+100%':'0%'; const v=((cur-prev)/Math.abs(prev))*100; return (v>=0?'+':'')+v.toFixed(1)+'%';}
function topBy(rows,keyFn,valFn,n=8){const m={};rows.forEach(r=>{const k=normalizeActivityCategory(keyFn(r));m[k]=(m[k]||0)+(valFn(r)||0);});return Object.entries(m).sort(([,a],[,b])=>b-a).slice(0,n);}
function renderMiniTable(rows,title,color='var(--ink,#1E2B4A)'){
  const content=rows.length?rows.map(([k,v],i)=>`<div class="report-rank-row"><span class="report-rank">${i+1}</span><span class="report-rank-name">${esc(k)}</span><strong class="report-rank-value">${BD(v)}</strong></div>`).join(''):'<p class="report-no-data">No data</p>';
  return `<div class="report-list-card"><div class="report-list-title" style="--report-accent:${color}">${title}</div><div class="report-rank-list">${content}</div></div>`;
}
function renderAdvancedReports(){
  const el=document.getElementById('advancedReports'); if(!el)return;
  const curK=currentMonthKey(), prevK=previousMonthKey(curK);
  // Fair comparison: the running month against the same days of last month.
  const today=new Date().getDate();
  const cur=periodStatsForMonth(curK), prev=periodStatsForMonth(prevK,today);
  const prevLabel=`1–${today} ${MN[parseInt(prevK.slice(5,7),10)]}`;
  const topCustomers=topBy(income,r=>(r.customer_name||'').split('|')[0].trim(),r=>moneyNum(r.paid_bd),10);
  const topServices=topBy(income,r=>r.activity,r=>incomeStableShare(r),10);
  const topExpenses=topBy(expenses,r=>r.category,r=>calcPaidExpenseAmount(r),10);
  const svcProfit=Object.entries(income.reduce((m,r)=>{const k=normalizeActivityCategory(r.activity);m[k]=(m[k]||0)+incomeStableShare(r);return m;},{})).map(([k,v])=>[k, v-(expenses.filter(x=>normalizeActivityCategory(x.category)===k).reduce((s,x)=>s+calcPaidExpenseAmount(x),0))]).sort((a,b)=>b[1]-a[1]).slice(0,10);
  const metric=(tone,label,value,sub,icon)=>`<article class="report-metric ${tone}"><div class="report-metric-icon">${icon}</div><div class="report-metric-copy"><span>${label}</span><strong dir="ltr">${value}</strong><small>${sub}</small></div></article>`;
  el.innerHTML=`
    <div class="report-metrics">
      ${metric('positive','Stable cash profit',BD(cur.netCash),`vs ${prevLabel}: ${pctDelta(cur.netCash,prev.netCash)}`,cceIcon('trend'))}
      ${metric('navy','Gross collected',BD(cur.grossCollected),'Full customer payments before training split',cceIcon('banknote'))}
      ${metric('gold','Instructor shares',BD(cur.instructorShares),'Immediate 50% of paid training cash',cceIcon('users'))}
      ${metric('navy','Expected profit',BD(cur.expected),'Includes pending and unpaid totals',cceIcon('target'))}
      ${metric('gold','Collection rate',cur.collectionRate.toFixed(1)+'%','Cash received from invoiced value',cceIcon('check'))}
      ${metric('danger','Expense ratio',cur.expenseRatio.toFixed(1)+'%','Paid expenses against cash revenue',cceIcon('chart'))}
      ${metric('soft','Pending income',BD(cur.pendingIncome),'Remaining to collect',cceIcon('clock'))}
      ${metric('soft','Unpaid expenses',BD(cur.unpaidExp),'Remaining to pay',cceIcon('alert'))}
    </div>
    <div class="report-insight-strip">
      <div><span>Current month</span><strong>${curK}</strong></div>
      <p>Prioritize collections when pending income rises, and review service profitability before expanding costs.</p>
    </div>
    <div class="report-grid">
      <section class="report-panel">${renderMiniTable(topCustomers,'Top Customers — Paid','var(--green)')}</section>
      <section class="report-panel">${renderMiniTable(topServices,'Top Services — Stable Revenue','var(--amber)')}</section>
      <section class="report-panel">${renderMiniTable(topExpenses,'Top Expense Categories','var(--red)')}</section>
      <section class="report-panel">${renderMiniTable(svcProfit,'Estimated Service Profit','var(--ink,#1E2B4A)')}</section>
    </div>`;
}
function receiptNo(r){return 'CCE-'+String(r.date||'0000-00-00').replace(/-/g,'')+'-'+String(r.id||'').padStart(5,'0');}
function receiptHtml(r,mode='receipt'){
  const total=moneyNum(r.amount_bd), paid=moneyNum(r.paid_bd), remaining=Math.max(0,total-paid);
  const qr=encodeURIComponent(receiptNo(r));
  return `<div style="font-family:Arial,sans-serif;color:var(--ink,#1E2B4A);max-width:760px;margin:auto;padding:24px;border:1px solid color-mix(in srgb,#DDDDDD var(--tint,100%),var(--line,#E3D9C6));border-radius:14px">
    <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;border-bottom:2px solid var(--gold,#C9A24C);padding-bottom:12px;margin-bottom:16px">
      <div><h2 style="margin:0">Country Club Equestrian</h2><div style="color:var(--muted,#7A8399)">Receipt / إيصال</div></div>
      <div style="text-align:right"><strong>${receiptNo(r)}</strong><br><span style="color:var(--muted,#7A8399)">${fmt(r.date)}</span></div>
    </div>
    <table style="width:100%;border-collapse:collapse;margin-bottom:16px"><tbody>
      <tr><td style="padding:8px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6))">Customer</td><td style="padding:8px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6));font-weight:bold">${esc(r.customer_name||'—')}</td></tr>
      <tr><td style="padding:8px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6))">Horse</td><td style="padding:8px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6))">${esc(r.horse_name||'—')}</td></tr>
      <tr><td style="padding:8px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6))">Service</td><td style="padding:8px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6))">${esc(r.activity||'—')}</td></tr>
      <tr><td style="padding:8px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6))">Due Date</td><td style="padding:8px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6))">${fmt(r.due_date)}</td></tr>
    </tbody></table>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:18px">
      <div style="background:color-mix(in srgb,#F6F2E8 var(--tint,100%),var(--surface,#fff));padding:12px;border-radius:10px"><div style="font-size:12px;color:var(--muted,#7A8399)">Total</div><strong>${BD(total)}</strong></div>
      <div style="background:color-mix(in srgb,#E8F5EE var(--tint,100%),var(--surface,#fff));padding:12px;border-radius:10px"><div style="font-size:12px;color:var(--muted,#7A8399)">Paid</div><strong>${BD(paid)}</strong></div>
      <div style="background:color-mix(in srgb,#FDECEA var(--tint,100%),var(--surface,#fff));padding:12px;border-radius:10px"><div style="font-size:12px;color:var(--muted,#7A8399)">Remaining</div><strong>${BD(remaining)}</strong></div>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:16px">
      <div style="font-size:12px;color:var(--muted,#7A8399);line-height:1.7">Thank you for choosing Country Club Equestrian.<br>شكراً لاختياركم نادي الريف للفروسية.</div>
      <img alt="QR" style="width:96px;height:96px;border:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6))" src="https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${qr}">
    </div>
  </div>`;
}
function printReceipt(id){const r=income.find(x=>String(x.id)===String(id));if(!r)return;const w=window.open('','_blank');w.document.write('<html><head><title>'+receiptNo(r)+'</title></head><body>'+receiptHtml(r)+'<script>window.onload=function(){window.print()}<\/script></body></html>');w.document.close();window.ccePrintBar?.attach(w);}
async function whatsappReceipt(id){const r=income.find(x=>String(x.id)===String(id));if(!r)return;let phone=findContactForIncome(r);if(!phone){const entered=await ccePrompt('Enter WhatsApp number (e.g. 39001234):');if(!entered)return;phone=waPhone(entered);}if(!phone){alert('Invalid phone number');return;}const total=moneyNum(r.amount_bd),paid=moneyNum(r.paid_bd),rem=Math.max(0,total-paid);const msg='🐴 *Country Club Equestrian*\nReceipt: '+receiptNo(r)+'\nCustomer: '+(r.customer_name||'—')+'\nService: '+(r.activity||'—')+(r.horse_name?' — '+r.horse_name:'')+'\nTotal: '+BD(total)+'\nPaid: '+BD(paid)+'\nRemaining: '+BD(rem)+'\nThank you 🙏';window.open('https://wa.me/'+phone+'?text='+encodeURIComponent(msg),'_blank');}
function renderReceipts(){
  const el=document.getElementById('receiptsTable'); if(!el)return;
  const q=(document.getElementById('receiptSearch')?.value||'').toLowerCase(); const st=document.getElementById('receiptStatusFilter')?.value||'';
  const all=[...income].sort((a,b)=>String(b.date).localeCompare(String(a.date))||Number(b.id||0)-Number(a.id||0)).filter(r=>(!st||r.status===st)&&(!q||[r.customer_name,r.horse_name,r.activity,r.notes,receiptNo(r)].join(' ').toLowerCase().includes(q)));
  // Newest 50 first; "Show more" adds 50 at a time (v4.56.0).
  const key=q+'|'+st;
  if(window.cceReceiptsKey!==key){window.cceReceiptsKey=key;window.cceReceiptsLimit=50;}
  const rows=all.slice(0,window.cceReceiptsLimit||50);
  if(!rows.length){el.innerHTML='<p style="color:var(--muted);padding:12px">No receipts found</p>';return;}
  el.innerHTML='<table><thead><tr><th>Receipt</th><th>Date</th><th>Customer</th><th>Horse</th><th>Service</th><th>Total</th><th>Paid</th><th>Remaining</th><th>Actions</th></tr></thead><tbody>'+rows.map(r=>`<tr><td><strong>${receiptNo(r)}</strong></td><td>${fmt(r.date)}</td><td>${esc(r.customer_name||'—')}</td><td>${esc(r.horse_name||'—')}</td><td>${esc(r.activity||'—')}</td><td>${BD(r.amount_bd)}</td><td>${BD(r.paid_bd)}</td><td>${BD(calcRemaining(r))}</td><td style="white-space:nowrap"><button class="action-btn" style="background:color-mix(in srgb,#E8F5EE var(--tint,100%),var(--surface,#fff));color:var(--green)" onclick="printReceipt(${r.id})">Print/PDF</button> <button class="action-btn" style="background:#0F7B48;color:#fff" onclick="whatsappReceipt(${r.id})">WhatsApp</button></td></tr>`).join('')+'</tbody></table>';
  if(all.length>rows.length)el.insertAdjacentHTML('beforeend','<div style="text-align:center;padding:12px"><button class="action-btn" style="padding:9px 18px" onclick="window.cceReceiptsLimit=(window.cceReceiptsLimit||50)+50;renderReceipts()">Show more ('+(all.length-rows.length)+')</button></div>');
}
async function openCustomerStatement(){
  const name=await ccePrompt('Customer name contains:'); if(!name)return;
  const rows=income.filter(r=>(r.customer_name||'').toLowerCase().includes(name.toLowerCase())).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  if(!rows.length){alert('No records found');return;}
  const total=rows.reduce((s,r)=>s+moneyNum(r.amount_bd),0), paid=rows.reduce((s,r)=>s+moneyNum(r.paid_bd),0), rem=Math.max(0,total-paid);
  const html=`<div style="font-family:Arial,sans-serif;padding:24px"><h2>Country Club Equestrian — Customer Statement</h2><p><strong>Customer:</strong> ${esc(name)}</p><table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;border-bottom:1px solid color-mix(in srgb,#DDDDDD var(--tint,100%),var(--line,#E3D9C6));padding:7px">Date</th><th style="text-align:left;border-bottom:1px solid color-mix(in srgb,#DDDDDD var(--tint,100%),var(--line,#E3D9C6));padding:7px">Service</th><th style="text-align:left;border-bottom:1px solid color-mix(in srgb,#DDDDDD var(--tint,100%),var(--line,#E3D9C6));padding:7px">Horse</th><th style="text-align:right;border-bottom:1px solid color-mix(in srgb,#DDDDDD var(--tint,100%),var(--line,#E3D9C6));padding:7px">Total</th><th style="text-align:right;border-bottom:1px solid color-mix(in srgb,#DDDDDD var(--tint,100%),var(--line,#E3D9C6));padding:7px">Paid</th><th style="text-align:right;border-bottom:1px solid color-mix(in srgb,#DDDDDD var(--tint,100%),var(--line,#E3D9C6));padding:7px">Remaining</th></tr></thead><tbody>${rows.map(r=>`<tr><td style="padding:7px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6))">${fmt(r.date)}</td><td style="padding:7px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6))">${esc(r.activity||'')}</td><td style="padding:7px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6))">${esc(r.horse_name||'')}</td><td style="padding:7px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6));text-align:right">${BD(r.amount_bd)}</td><td style="padding:7px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6));text-align:right">${BD(r.paid_bd)}</td><td style="padding:7px;border-bottom:1px solid color-mix(in srgb,#EEEEEE var(--tint,100%),var(--line,#E3D9C6));text-align:right">${BD(calcRemaining(r))}</td></tr>`).join('')}</tbody></table><h3>Total: ${BD(total)} &nbsp; Paid: ${BD(paid)} &nbsp; Remaining: ${BD(rem)}</h3></div>`;
  const w=window.open('','_blank');w.document.write('<html><head><title>Customer Statement</title></head><body>'+html+'<script>window.onload=function(){window.print()}<\/script></body></html>');w.document.close();window.ccePrintBar?.attach(w);
}
function asCsv(rows){
  if(!rows.length)return '';
  const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];
  const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  return keys.map(cell).join(',')+'\n'+rows.map(r=>keys.map(k=>cell(r[k])).join(',')).join('\n');
}
function downloadTextFile(name,text,type='application/json'){
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);
}
async function backupObject(){
  if(!window.CCE?.backupRuntime)throw new Error('Backup runtime is unavailable.');
  return window.CCE.backupRuntime.createJsonBackup({app:'Country Club Equestrian',version:'4.78.0',created_at:new Date().toISOString(),income,expenses,horses,breeding,schedule:schedule_data,instructors:instructors_data,booking_requests,audit_logs:readAuditLog()});
}
async function downloadJsonBackup(){
  try{
    const data=await backupObject();
    downloadTextFile('CCE_Backup_'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(data,null,2),'application/json');
    queueAudit('export','backup','json',null,{rows:income.length+expenses.length+horses.length,modules:Object.keys(data.modules||{})});
  }catch(error){alert('Backup failed: '+userSafeError(error));}
}
function exportCsvBundle(){
  downloadTextFile('CCE_income.csv',asCsv(income),'text/csv');
  downloadTextFile('CCE_expenses.csv',asCsv(expenses),'text/csv');
  downloadTextFile('CCE_horses.csv',asCsv(horses),'text/csv');
  downloadTextFile('CCE_schedule.csv',asCsv(schedule_data),'text/csv');
  queueAudit('export','backup','csv',null,{tables:4});
}
// The full daily copy kept in browser storage was removed in v4.56.0: it put
// customer data on the device and filled the 5MB limit. Backups come from
// Supabase or the download buttons; the old copy is deleted once.
try{localStorage.removeItem('cce_daily_snapshot');localStorage.removeItem('cce_daily_snapshot_date');}catch(e){}
let restoreInProgress=false;
async function restoreBackupFile(input){
  // Two overlapping restores each append a full copy of the backup.
  if(restoreInProgress){alert('A restore is already running. Please wait for it to finish.');if(input)input.value='';return;}
  restoreInProgress=true;
  if(input)input.disabled=true;
  try{await runRestoreBackupFile(input);}
  finally{restoreInProgress=false;if(input){input.disabled=false;input.value='';}}
}
async function runRestoreBackupFile(input){
  const file=input.files&&input.files[0]; if(!file)return;
  const text=await file.text(); let data;
  try{data=JSON.parse(text);}catch(e){alert('Invalid JSON backup');return;}
  let restorePlan;
  try{restorePlan=window.CCE?.backupRestore?.plan(data);}catch(error){alert('Invalid backup: '+userSafeError(error));return;}
  if(!restorePlan){alert('Backup restore service is unavailable.');return;}
  const scope=[
    restorePlan.tables.length?restorePlan.tables.length+' legacy table(s)':'',
    restorePlan.modules.length?restorePlan.modules.length+' module(s)':''
  ].filter(Boolean).join(' and ');
  if(!await cceConfirm('Restore will add missing records from '+scope+' to Supabase. Records that already exist (same ID) are skipped, so nothing is duplicated and existing data is not deleted or changed. Legacy tables are best-effort and may partially complete. Continue?'))return;
  let result;
  try{result=await window.CCE.backupRestore.execute(restorePlan);}catch(error){alert('Restore failed: '+userSafeError(error));return;}
  const moduleImported=result.modules.reduce((sum,item)=>sum+Number(item.imported||0),0);
  const moduleDuplicates=result.modules.reduce((sum,item)=>sum+Number(item.duplicates||0),0);
  const imported=result.legacy.imported+moduleImported;
  queueAudit('restore','backup','json',null,{legacy:result.legacy,modules:result.modules,ignored_modules:result.ignoredModules,count:imported,module_duplicates:moduleDuplicates});
  const moduleDetail=result.modules.map(item=>{
    const label=item.module==='showOffice'?'Show Office':String(item.module||'Module');
    const entities=item.entities&&typeof item.entities==='object'
      ? Object.entries(item.entities).map(([name,summary])=>`${name}: ${summary.imported} imported, ${summary.duplicates} duplicates`).join('; ')
      : '';
    return `${label}: ${item.imported} imported, ${item.duplicates} duplicate${item.duplicates===1?'':'s'} skipped.${entities?' '+entities+'.':''}`;
  }).join('\n');
  const legacyDetail=(result.legacy.duplicates?`\nAlready existed (skipped): ${result.legacy.duplicates}.`:'')
    +(result.legacy.failed?`\nLegacy rows failed: ${result.legacy.failed}. Legacy table restore is best-effort; review the console for row errors.`:'');
  alert('Restore completed. Imported '+imported+' rows.'+legacyDetail+(moduleDetail?'\n'+moduleDetail:''));
  await loadAll();
}
function renderToolsPanel(){
  const el=document.getElementById('toolsPanel'); if(!el)return;
  const authStatus=hasSupabaseSession()?'Supabase Auth session active':'Emergency static login / anon API mode';
  el.innerHTML=`
    <div class="stats-grid" style="margin-bottom:14px">
      <div class="stat-card navy"><div class="stat-label">Security Mode</div><div class="stat-value" style="font-size:18px">${esc(authStatus)}</div><div class="stat-sub">Data access is controlled by Supabase row-level security</div></div>
      <div class="stat-card green"><div class="stat-label">Loaded Rows</div><div class="stat-value">${income.length+expenses.length+horses.length+schedule_data.length}</div><div class="stat-sub">income / expenses / horses / schedule</div></div>
    </div>
    <div class="two-col">
      <div class="card" style="box-shadow:none;border:1px solid var(--line,#E3D9C6)">
        <div class="card-title">Backup / Export</div>
        <div class="btn-row"><button class="btn btn-green" onclick="downloadJsonBackup()">Download JSON Backup</button><button class="btn btn-amber" onclick="downloadBackup()">Download Excel Backup</button><button class="btn btn-navy" onclick="exportCsvBundle()">Export CSV</button></div>
      </div>
      <div class="card" style="box-shadow:none;border:1px solid var(--line,#E3D9C6)">
        <div class="card-title">Restore</div>
        <p style="font-size:12px;color:var(--muted);line-height:1.6">Show Office restore is atomic. Legacy tables are best-effort and may be partially restored. Existing rows are not deleted.</p>
        <input type="file" accept="application/json,.json" onchange="restoreBackupFile(this)">
      </div>
    </div>`;
}
