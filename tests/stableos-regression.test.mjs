import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
// v4.56.0: reports/receipts/backup/tools moved out of app-core.js into a module.
const reportsTools=()=>read('src/modules/finance/reports-tools.js');
const functionBlock=(source,name,nextName)=>{
  const start=source.indexOf(`function ${name}`);
  const end=source.indexOf(`function ${nextName}`,start+1);
  assert.ok(start>=0,`missing function ${name}`);
  assert.ok(end>start,`missing function boundary ${nextName}`);
  return source.slice(start,end);
};

function healthService(){
  const context={Intl,Date,console};
  context.window=context;
  vm.runInNewContext(read('src/modules/health/health-service.js'),context,{filename:'health-service.js'});
  return context.window.CCE.health;
}

function showOfficeCompetitionService(overrides={}){
  const context={Intl,Date,Object,String,Error,...overrides};
  context.window=context;
  vm.runInNewContext(read('src/modules/show-office/competition-service.js'),context,{filename:'competition-service.js'});
  return context.window.CCE.showOffice.competitionService;
}

function showOfficeClassService(overrides={}){
  const context={Intl,Date,Object,String,Number,Error,...overrides};
  context.window=context;
  vm.runInNewContext(read('src/modules/show-office/class-service.js'),context,{filename:'class-service.js'});
  return context.window.CCE.showOffice.classService;
}

function showOfficeEntryService(overrides={}){
  const context={Intl,Date,Object,Array,String,Number,Error,Map,Set,...overrides};
  context.window=context;
  vm.runInNewContext(read('src/modules/show-office/entry-service.js'),context,{filename:'entry-service.js'});
  return context.window.CCE.showOffice.entryService;
}

function showOfficeJudgingService(overrides={}){
  const context={Intl,Date,Object,Array,String,Number,Error,Map,Set,...overrides};
  context.window=context;
  vm.runInNewContext(read('src/modules/show-office/judging-service.js'),context,{filename:'judging-service.js'});
  return context.window.CCE.showOffice.judgingService;
}

function backupRuntimeContext({providers={},jsonProviders={},post=async()=>[],existing={},getAll}={}){
  const context={Object,Array,String,Number,Math,Set,Error,console:{warn(){}},sbPost:post,
    sbGetAll:getAll||(async table=>(existing[table]||[]).map(id=>({id}))),
    CCE:{restoreProviders:providers,jsonBackupProviders:jsonProviders}};
  context.window=context;
  vm.runInNewContext(read('src/services/backup-runtime.js'),context,{filename:'backup-runtime.js'});
  return context.window.CCE;
}

function backupRestoreRuntime(options={}){
  return backupRuntimeContext(options).backupRestore;
}

test('mobile headers share the home-page safe-area gap',()=>{
  const css=read('src/components/header/header-system.css');
  assert.match(css,/--cce-header-safe-gap:8px/);
  assert.match(css,/\.cce-public-responsive-header,[\s\S]*\.cce-service-responsive-header,[\s\S]*\.cce-legacy-header/);
  assert.doesNotMatch(css,/safe-area-inset-top[^;}]*\+\s*(?:6[0-9]|7[0-9])px/);
});

test('completed Farrier care updates the client horse summary using Bahrain date',()=>{
  const {mergeCompletedSummaries}=healthService();
  const horses=[{id:7,horse_name:'Najd',farrier_date:'2026-06-01'}];
  const events=[{
    id:9,horse_id:7,event_scope:'care',event_type:'Farrier',event_date:'2026-07-12',
    status:'Completed',completed_at:'2026-07-12T22:30:00.000Z',assigned_to:'Ahmed'
  }];
  const [horse]=mergeCompletedSummaries(horses,events);
  assert.equal(horse.farrier_date,'2026-07-13');
  assert.equal(horse.farrier_name,'Ahmed');
});

test('pending events do not change summaries and newer manual dates are preserved',()=>{
  const {mergeCompletedSummaries}=healthService();
  const horses=[{id:1,farrier_date:'2026-08-01'},{id:2,farrier_date:null}];
  const events=[
    {id:1,horse_id:1,event_scope:'medical',event_type:'Farrier',event_date:'2026-07-01',status:'Completed'},
    {id:2,horse_id:2,event_scope:'care',event_type:'Farrier',event_date:'2026-07-01',status:'Pending'}
  ];
  const merged=mergeCompletedSummaries(horses,events);
  assert.equal(merged[0].farrier_date,'2026-08-01');
  assert.equal(merged[1].farrier_date,null);
});

test('open treatments and medical records with a medication update the client medicant summary',()=>{
  const {mergeCompletedSummaries}=healthService();
  const horses=[{id:7,medicant:'Imazol',med_date:'2026-01-07'},{id:8,medicant:null,med_date:null}];
  const events=[
    {id:59,horse_id:7,event_scope:'medical',event_type:'Medication',event_date:'2026-01-07',status:'Completed',title:'Imazol'},
    {id:109,horse_id:7,event_scope:'medical',event_type:'Treatment',event_date:'2026-10-25',status:'Open',title:'Blood results',medication:'Imazol, Hemo15'},
    {id:110,horse_id:8,event_scope:'medical',event_type:'Treatment',event_date:'2026-10-26',status:'Cancelled',title:'Void',medication:'Bute'},
    {id:111,horse_id:8,event_scope:'care',event_type:'Medication',event_date:'2026-10-27',status:'Pending',title:'Planned dose'}
  ];
  const [nile,other]=mergeCompletedSummaries(horses,events);
  assert.deepEqual([nile.medicant,nile.med_date],['Imazol, Hemo15','2026-10-25']);
  assert.deepEqual([other.medicant,other.med_date],[null,null]);
});

test('client livery safety net bills AC horses by season like the database',()=>{
  const core=read('app-core.js');
  const src=core.match(/function liveryMonthlyAmount\(h,month\)\{[\s\S]*?\n\}/)[0];
  const liveryMonthlyAmount=new Function(src+';return liveryMonthlyAmount;')();
  const ac={livery_bd:'65',ac_livery_bd:'100'};
  assert.deepEqual([1,4,5,9,10,11].map(m=>liveryMonthlyAmount(ac,m)),[65,65,100,100,65,65]);
  assert.equal(liveryMonthlyAmount({livery_bd:'0',ac_livery_bd:'150'},11),150);
  assert.equal(liveryMonthlyAmount({livery_bd:'80',ac_livery_bd:'0'},7),80);
  assert.match(core,/const liveryAmount=liveryMonthlyAmount\(horse,m\);/);
});

test('Mark Paid on income moves the income date to today (Bahrain), expenses keep their date',()=>{
  const core=read('app-core.js');
  const mark=functionBlock(core,'markPaid','sendWhatsAppThanks');
  assert.match(mark,/if\(t==='income'\)payload\.date=bahrainDateISO\(\);/);
  const training=functionBlock(core,'confirmTrainingPayment','markPaid');
  assert.match(training,/status:'Paid',date:bahrainDateISO\(\)/);
});

test('paddock board is wired into the dashboard and the owner portal, and owners never see other horses',async()=>{
  const html=read('index.html'), core=read('app-core.js'), portal=read('member-portal.js');
  assert.match(html,/id="nav-paddocks" onclick="showDashPage\('paddocks',this\)"/);
  assert.match(html,/id="page-paddocks"[\s\S]*?id="paddockBoard"/);
  assert.match(html,/id="ownerPaddockBoard"/);
  assert.match(html,/src\/modules\/paddocks\/paddock-board\.js\?v=/);
  assert.match(html,/src\/modules\/paddocks\/paddock-board\.css\?v=/);
  assert.match(core,/operations:\['schedule','bookings','instructors','paddocks'\]/);
  assert.match(core,/if\(id==='paddocks'&&window\.CCE&&CCE\.paddocks\) CCE\.paddocks\.open/);
  assert.match(functionBlock(core,'applyLanguage','updateHeaderLanguage'),/CCE\.paddocks\.render\(\)/,'switching language re-renders the board');
  assert.match(portal,/paddocks: \['paddocks\.view', 'paddocks\.manage'\]/);
  assert.match(portal,/CCE\.paddocks\.open\(paddockEl, \{ownerView: true\}\)/);

  const el={innerHTML:''};
  const context={window:{},console,Intl,currentLang:'ar',canUser:()=>false,openModal(){},
    sbRpc:async()=>({date:'2026-11-05',slots:[
      {id:1,period:'morning',paddock:'inner',start_time:'09:00',end_time:'09:20',slot_type:'lunge',booked:true,mine:true,horse_id:1,horse_name:'Bentli',owner:'Hashem',stable_no:'B2'},
      {id:2,period:'morning',paddock:'inner',start_time:'09:20',end_time:'09:40',booked:true,mine:false},
      {id:3,period:'morning',paddock:'outer',start_time:'09:00',end_time:'09:20',booked:false,mine:false},
      {id:4,period:'evening',paddock:'big',start_time:'17:00',end_time:'17:45',slot_type:'session',booked:true,mine:true,bumped:true,horse_id:2,horse_name:'Shumokh',owner:'Hashem',stable_no:'B3'},
      {id:5,period:'evening',paddock:'big',start_time:'17:45',end_time:'18:30',booked:true,mine:false,bumped:true}
    ],lessons:[{id:9,paddock:'big',period:'evening',start_time:'17:30',end_time:'18:15',mine:false}]})};
  context.window=context;context.window.canUser=context.canUser;
  vm.runInNewContext(read('src/modules/paddocks/paddock-board.js'),context,{filename:'paddock-board.js'});
  await context.CCE.paddocks.open(el,{ownerView:true});
  assert.match(el.innerHTML,/Bentli/);
  assert.equal((el.innerHTML.match(/محجوز/g)||[]).length>=1,true);
  assert.match(el.innerHTML,/pd-slot pd-booked"><span class="pd-tm">9:20 – 9:40<\/span><span class="pd-nm">محجوز/);
  assert.match(el.innerHTML,/pd-slot pd-open"><span class="pd-tm">9:00 – 9:20<\/span><span class="pd-nm"><\/span>/,'empty slots stay blank for owners');
  assert.doesNotMatch(el.innerHTML,/متاح/);
  assert.doesNotMatch(el.innerHTML,/role="button"/,'owners cannot open the edit dialog');
  assert.match(el.innerHTML,/Shumokh[\s\S]*?الأولوية لحصة تدريبية/,'the owner is told a lesson takes their slot that day');
  assert.match(el.innerHTML,/pd-slot pd-booked"><span class="pd-tm">5:30 – 6:15<\/span><span class="pd-nm">محجوز/,'another rider\'s lesson is just booked');
  assert.doesNotMatch(el.innerHTML,/6:30<\/span>/,'a bumped slot of someone else is covered by the lesson');
  assert.match(el.innerHTML,/الخميس،? 5 نوفمبر 2026/);
  assert.match(el.innerHTML,/<div class="pd-board" dir="rtl" lang="ar">/);
  // The board follows the app language: English is LTR with English labels.
  context.currentLang='en';
  context.CCE.paddocks.render();
  assert.match(el.innerHTML,/<div class="pd-board" dir="ltr" lang="en">/);
  assert.match(el.innerHTML,/Paddock Schedule · Your Horses/);
  assert.match(el.innerHTML,/Inner Paddock/);
  assert.match(el.innerHTML,/<span class="pd-nm">Booked<\/span>/);
  assert.match(el.innerHTML,/Thursday,? 5 November 2026/);
  assert.doesNotMatch(el.innerHTML,/محجوز|البادوك/);
  assert.equal(context.CCE.paddocks._clock('17:45'),'5:45');
});

test('Bran stock is wired into the dashboard and the owner portal and renders the account in both languages',async()=>{
  const html=read('index.html'), core=read('app-core.js'), portal=read('member-portal.js');
  assert.match(html,/id="nav-bran" onclick="showDashPage\('bran',this\)"/);
  assert.match(html,/id="page-bran"[\s\S]*?id="branBoard"/);
  assert.match(html,/id="ownerBranBoard"/);
  assert.match(html,/src\/modules\/feed\/bran-stock\.js\?v=/);
  assert.match(core,/horses:\['horses','health','movement','farrier','breeding','bran'\]/);
  assert.match(core,/if\(id==='bran'&&window\.CCE&&CCE\.bran\) CCE\.bran\.open/);
  assert.match(functionBlock(core,'applyLanguage','updateHeaderLanguage'),/CCE\.bran\.render\(\)/);
  assert.match(portal,/bran: \['feed\.view', 'feed\.manage'\]/);
  assert.match(portal,/CCE\.bran\.open\(branEl, \{ownerView: true\}\)/);

  const el={innerHTML:'',style:{}};
  const context={window:{},console,Intl,currentLang:'en',canUser:()=>false,
    sbRpc:async()=>({month:'2026-10',stable_monthly_bags:100,accounts:[{id:1,name:'Abdulla & Hashem',horse_count:5,
      horses:[{horse_name:'Warda'},{horse_name:'Bentli'}],month:'2026-10',allocation:21,allocation_fixed:true,issued:26,allocation_left:0,from_own:5,
      purchased:15,opening_balance:15,closing_balance:25,entries:[{id:9,date:'2026-10-01',kind:'purchase',qty:15,note:null}],
      history:[{month:'2026-09',opening:0,purchased:15,adjusted:0,allocation:21,total:36,issued:21,closing:15},
        {month:'2026-10',opening:15,purchased:15,adjusted:0,allocation:21,total:51,issued:26,closing:25}]}]})};
  context.window=context;
  vm.runInNewContext(read('src/modules/feed/bran-stock.js'),context,{filename:'bran-stock.js'});
  await context.CCE.bran.open(el,{ownerView:true});
  assert.match(el.innerHTML,/dir="ltr" lang="en"/);
  assert.match(el.innerHTML,/Left now<\/span><b>25<\/b>/);
  assert.match(el.innerHTML,/<th>Month<\/th><th>Carried over<\/th><th>Bought<\/th><th>Share<\/th><th>Total<\/th><th>Issued<\/th><th>Left<\/th>/);
  assert.doesNotMatch(el.innerHTML,/September 2026/,'only the selected month by default');
  assert.match(el.innerHTML,/Show previous months \(1\)/);
  context.CCE.bran.togglePast();
  assert.match(el.innerHTML,/<td>September 2026<\/td><td>0<\/td><td>15<\/td><td>21<\/td><td>36<\/td><td>21<\/td><td class="bs-left ">15<\/td>/);
  assert.match(el.innerHTML,/Hide previous months/);
  assert.match(el.innerHTML,/<tr class="bs-cur"><td>October 2026<\/td><td>15<\/td><td>15<\/td><td>21<\/td><td>51<\/td><td>26<\/td><td class="bs-left ">25<\/td>/);
  assert.match(el.innerHTML,/October 2026/);
  assert.doesNotMatch(el.innerHTML,/CCE\.bran\.record|CCE\.bran\.remove/,'owners cannot record or delete');
  context.currentLang='ar';
  context.CCE.bran.render();
  assert.match(el.innerHTML,/dir="rtl" lang="ar"/);
  assert.match(el.innerHTML,/الباقي الحين<\/span><b>25<\/b>/);
  assert.match(el.innerHTML,/<th>الشهر<\/th><th>المرحّل<\/th><th>شراء<\/th><th>الحصة<\/th><th>المجموع<\/th><th>المصروف<\/th><th>الباقي<\/th>/);
  assert.match(el.innerHTML,/أكتوبر 2026/);
});

test('notification loading, permissions and session field names stay wired',()=>{
  const portal=read('member-portal.js');
  const core=read('app-core.js');
  assert.match(portal,/notifications:\s*\['notifications\.view',\s*'settings\.manage'\]/);
  for(const call of ["safeInvoke('buildAlerts')","safeInvoke('initNotifications')","safeInvoke('checkScheduledNotifications')"]){
    assert.ok(portal.includes(call),`missing ${call}`);
  }
  assert.match(core,/select=id,date,start_time,activity,horse_name,customer_name,instructor,status/);
  assert.doesNotMatch(core,/select=id,date,start_time,activity,horse,customer,instructor,status/);
});

test('only the active portal exposes its logout action',()=>{
  const portal=read('member-portal.js');
  const sync=functionBlock(portal,'syncMemberLogoutButtons','updateMemberChrome');
  for(const mapping of [
    /logoutAdminBtn:\s*\{pages:\['dashboard','instructor','staff'\]/,
    /logoutOwnerBtn:\s*\{page:'owner'/,
    /instrLogoutBtn:\s*\{page:'instructor'/
  ]) assert.match(sync,mapping);
  assert.match(sync,/const pages = route\.pages \|\| \[route\.page\]/);
  assert.match(sync,/!pages\.includes\(activePage\)/);
  const owner=functionBlock(portal,'openOwnerMemberPortal','secureMemberOwnerUpdate');
  assert.match(owner,/classList\.contains\('page-owner'\)/);
  assert.doesNotMatch(owner,/logoutOwnerBtn[\s\S]*classList\.remove\('hidden'\)/);
  assert.match(read('src/components/header/header-system.css'),/\.cce-header-action\.hidden\s*\{display:none!important\}/);
});

test('database migration owns completion-to-summary synchronization',()=>{
  const sql=read('supabase/migrations/20260713_health_event_summary_sync_v464.sql');
  assert.match(sql,/create trigger cce_health_event_sync_horse_summary/i);
  assert.match(sql,/when 'Farrier'/);
  assert.match(sql,/farrier_date=/);
  assert.match(sql,/timezone\('Asia\/Bahrain',new\.completed_at\)/);
});

test('public booking data is escaped before admin or success-page rendering',()=>{
  const core=read('app-core.js');
  const bookings=functionBlock(core,'renderBookings','openModal');
  for(const pattern of [/esc\(customer/,/esc\(phone/,/esc\(horse/,/esc\(String\(start\)/,/esc\(pkg\|\|notes/,/esc\(r\.status/]){
    assert.match(bookings,pattern);
  }
  assert.match(bookings,/bookings\.sensitive\.view/);
  assert.match(bookings,/cce_booking_private_details/);
  const editIncome=functionBlock(core,'editIncome','saveIncome');
  assert.match(editIncome,/escAttr\(custValue\)/);
  assert.match(editIncome,/custValue=linkedRequest\?\.customer_name\|\|r\.customer_name/);
  assert.match(editIncome,/escAttr\(r\.notes/);
  assert.match(core,/\$\{esc\(g\.name\)\}/);
  assert.match(core,/'🐴 Horse: <strong>'\+esc\(horse\)/);
});

test('orphaned booking requests (no linked income row) stay visible and deletable in the Bookings dashboard',()=>{
  const core=read('app-core.js');
  const bookings=functionBlock(core,'renderBookings','openModal');
  assert.match(bookings,/const linkedIds=new Set\(matched\.map\(m=>m\.request\?\.id\)\.filter\(Boolean\)\)/);
  assert.match(bookings,/booking_requests\|\|\[\]\)\.filter\(br=>!linkedIds\.has\(br\.id\)\)/);
  assert.match(bookings,/const data=\[\.\.\.matched,\.\.\.orphans\]/);
  // Buttons that assume an income row must be guarded for orphans (r is null).
  assert.match(bookings,/\(r\?'<button class="action-btn" style="background:color-mix\(in srgb,#E8EAF0 var\(--tint,100%\),var\(--surface,#fff\)\);color:var\(--ink,#1E2B4A\)" onclick="editIncome/);
  assert.match(bookings,/\(r\?'<button class="action-btn" style="background:color-mix\(in srgb,#E8F5EE var\(--tint,100%\),var\(--surface,#fff\)\);color:var\(--green\)" onclick="printReceipt/);
  // The delete button still works from booking_requests alone, no income needed.
  assert.match(bookings,/canDeleteBooking\?'<button class="action-btn" style="background:color-mix\(in srgb,#FDECEA var\(--tint,100%\),var\(--surface,#fff\)\);color:var\(--red\)" title="Delete booking request" onclick="deleteBookingRequest/);
});

test('public booking submission is a server-owned atomic transaction',()=>{
  const core=read('app-core.js');
  const runtime=read('src/services/supabase-runtime.js');
  const sql=read('supabase/migrations/20260719_security_database_foundation_v470.sql');
  assert.doesNotMatch(runtime,/publicPostIncome/);
  for(const name of ['submitBooking','submitTraining','submitLivery']){
    assert.match(core.slice(core.indexOf(`function ${name}`)),/publicSubmitBooking\(/,`${name} must use the validated RPC`);
  }
  assert.match(sql,/create or replace function public\.cce_public_submit_booking/i);
  assert.match(sql,/from public\.public_booking_services[\s\S]*active is true/i);
  assert.match(sql,/pg_advisory_xact_lock\(hashtextextended\('cce-public-capacity:/i);
  assert.match(sql,/insert into public\.booking_requests[\s\S]*insert into public\.income/i);
  assert.match(sql,/revoke insert on public\.income from anon/i);
  assert.match(sql,/Unsupported terms version/);
  assert.doesNotMatch(sql,/v_notes[^;]*(personal_id|emergency_contact|health_notes)/i);
});

test('booking lifecycle and sensitive data cannot be patched directly by browsers',()=>{
  const core=read('app-core.js');
  const sql=read('supabase/migrations/20260719_security_database_foundation_v470.sql');
  const status=functionBlock(core,'updateBookingStatus','viewBookingSafety');
  assert.match(status,/cce_update_booking_status/);
  assert.doesNotMatch(status,/sbPatch\('booking_requests'/);
  assert.match(sql,/grant select on public\.booking_requests to authenticated/i);
  assert.doesNotMatch(sql,/grant select,insert,update,delete on public\.booking_requests/i);
  assert.doesNotMatch(sql,/grant select[^;]*booking_private_details to authenticated/i);
  assert.match(sql,/Invalid booking status transition/);
  assert.match(sql,/read_sensitive[\s\S]*booking_private_details/);
});

test('new Auth users are inactive and role-less until admin provisioning',()=>{
  const sql=read('supabase/migrations/20260719_security_database_foundation_v470.sql');
  const handler=sql.slice(sql.indexOf('create or replace function public.cce_handle_new_auth_user'),sql.indexOf('-- ---------------------------------------------------------------------------\n-- 3)'));
  assert.match(sql,/alter table public\.profiles alter column is_active set default false/i);
  assert.match(handler,/null,\s*false/);
  assert.doesNotMatch(handler,/cce_default_role_id/);
});

test('horse health security is scope-aware and summaries are rebuildable',()=>{
  const sql=read('supabase/migrations/20260719_security_database_foundation_v470.sql');
  assert.match(sql,/event_scope='medical' and public\.cce_has_permission\('horse_medical\.view'\)/);
  assert.match(sql,/event_scope='vaccination' and public\.cce_has_permission\('horse_vaccinations\.manage'\)/);
  assert.match(sql,/event_scope='care' and public\.cce_has_permission\('horse_care\.manage'\)/);
  assert.match(sql,/after insert or update or delete on public\.horse_health_events/i);
  assert.match(sql,/if tg_op='DELETE'/i);
  assert.match(sql,/horses_legacy_farrier/);
  assert.match(sql,/perform public\.cce_recompute_horse_health_summary\(old\.horse_id,old\.event_type\)/);
});

test('Supabase reads preserve explicit ordering and add one safe default',async()=>{
  const runtime=read('src/services/supabase-runtime.js');
  const urls=[];
  const context={
    SB_URL:'https://example.supabase.co',HDR:{},
    fetch:async url=>{urls.push(url);return {ok:true,json:async()=>[]};},
    Error,String
  };
  vm.runInNewContext('async '+functionBlock(runtime,'sbGet','tableRowsForAudit'),context);
  await context.sbGet('schedule','select=*&order=date.asc,start_time.asc&limit=10');
  await context.sbGet('horses','select=*&limit=10');
  assert.equal((urls[0].match(/order=/g)||[]).length,1);
  assert.match(urls[0],/order=date\.asc,start_time\.asc/);
  assert.match(urls[1],/order=id\.asc/);
});

test('sbGetAll() pages past the server max-rows cap so no rows are silently dropped',async()=>{
  const runtime=read('src/services/supabase-runtime.js');
  const table=Array.from({length:2345},(_,i)=>({id:i+1,paid_bd:1}));
  const urls=[];
  const context={
    SB_URL:'https://example.supabase.co',HDR:{},
    fetch:async url=>{
      urls.push(url);
      const params=new URL(url).searchParams;
      const offset=Number(params.get('offset')||0);
      const limit=Math.min(Number(params.get('limit')||Infinity),1000);
      return {ok:true,json:async()=>table.slice(offset,offset+limit)};
    },
    Error,String,Array,Number
  };
  vm.runInNewContext('async '+functionBlock(runtime,'sbGet','tableRowsForAudit'),context);
  const rows=await context.sbGetAll('expenses','select=*&limit=50');
  assert.equal(rows.length,2345);
  assert.equal(rows[2344].id,2345);
  assert.ok(urls.every(u=>(u.match(/limit=/g)||[]).length===1),'caller limit must be replaced, not duplicated');
  assert.ok(urls.every(u=>/order=id\.asc/.test(u)));
  urls.length=0;
  await context.sbGetAll('schedule','select=*&order=date.asc,start_time.asc');
  assert.match(urls[0],/order=date\.asc,start_time\.asc,id\.asc/);
});

test('dashboard load and backup fetch every income/expense/horse/breeding/schedule row instead of a fixed limit',()=>{
  const core=read('app-core.js');
  const load=functionBlock(core,'loadAll','showPage');
  for(const t of ['income','expenses','horses','breeding','schedule']){
    assert.match(load,new RegExp(`sbGetAll\\('${t}'`),`loadAll should page ${t}`);
  }
  assert.doesNotMatch(load,/sbGet\('(income|expenses|horses|breeding|schedule)'[^)]*limit=/);
  const backup=functionBlock(core,'downloadBackup','logout');
  for(const t of ['income','expenses','horses','breeding']){
    assert.match(backup,new RegExp(`sbGetAll\\('${t}'`),`backup should page ${t}`);
  }
});

test('the member-session loader (which replaces loadAll for every logged-in member) pages every table too',()=>{
  const portal=read('member-portal.js');
  const safeGet=functionBlock(portal,'safeGet','safeRpcRows');
  assert.match(safeGet,/return await sbGetAll\(table, query\)/);
  const load=portal.slice(portal.indexOf('window.loadAll = async function permissionAwareLoadAll'),portal.indexOf("if (hasPermission('dashboard.view')) safeInvoke('buildDash')"));
  assert.match(load,/safeGet\('expenses','select=\*',needExpenses\)/);
  assert.doesNotMatch(load,/limit=/);
});

test('Supabase exact counts use a HEAD request and reject malformed totals',async()=>{
  const runtime=read('src/services/supabase-runtime.js');
  const calls=[];
  const context={
    SB_URL:'https://example.supabase.co',SB_KEY:'key',SB_ACCESS_TOKEN:'token',HDR:{},
    buildHeaders:()=>({Prefer:'count=exact'}),
    fetch:async(url,options)=>{
      calls.push({url,options});
      return {ok:true,headers:{get:name=>name==='content-range'?'0-0/2145':''},text:async()=>''};
    },
    Error,String,Number
  };
  vm.runInNewContext('async '+functionBlock(runtime,'sbCount','tableRowsForAudit'),context);
  assert.equal(await context.sbCount('show_office_classes','competition_id=eq.9'),2145);
  assert.equal(calls[0].options.method,'HEAD');
  assert.equal(calls[0].options.headers.Range,'0-0');
  assert.match(calls[0].url,/show_office_classes\?select=id&competition_id=eq\.9/);
  context.fetch=async()=>({ok:true,headers:{get:()=>''},text:async()=>''});
  await assert.rejects(context.sbCount('show_office_classes'),/invalid count response/i);
});

test('the repository contains a reconstructable Supabase baseline and ordered chain',()=>{
  assert.match(read('supabase/baseline/legacy_core_schema.sql'),/create table public\.income/i);
  assert.match(read('supabase/baseline/legacy_core_schema.sql'),/create table public\.horses/i);
  for(const file of [
    'supabase/migrations/20260710_unified_member_portal.sql',
    'supabase/migrations/20260711_horse_health_phase1.sql',
    'supabase/migrations/20260712_database_consolidation_v310.sql',
    'supabase/migrations/20260719_security_database_foundation_v470.sql',
    'supabase/migrations/20260719_training_revenue_instructor_v480.sql',
    'supabase/migrations/20260719_training_split_cutover_v481.sql',
    'supabase/migrations/20260719_training_booking_schedule_v482.sql',
    'supabase/migrations/20260721_show_office_sprint1_v490.sql',
    'supabase/migrations/20260721_show_office_sprint1_v491_backup_restore.sql',
    'supabase/migrations/20260722_show_office_sprint2_classes_v4100.sql',
    'supabase/migrations/20260723_show_office_sprint3_entries_v4110.sql',
    'supabase/migrations/20260724_show_office_sprint4_judging_v4120.sql',
    'supabase/migrations/20260725_show_office_sprint5_live_results_v4130.sql',
    'supabase/migrations/20260726_show_office_fence_scoring_v4140.sql',
    'supabase/migrations/20260728_show_office_accumulator_joker_v4150.sql',
    'supabase/migrations/20260729_show_office_accumulator_joker_fix_v4151.sql',
    'supabase/migrations/20260730_show_office_joker_alternate_fence_v4160.sql',
    'supabase/migrations/20260731_booking_payment_deadline_v4170.sql',
    'supabase/migrations/20260801_booking_delete_request_v4180.sql',
    'supabase/migrations/20260802_livery_income_cron_v4190.sql',
    'supabase/migrations/20260803_booking_customer_sync_v4210.sql',
    'supabase/migrations/20260804_staff_care_board_v4220.sql',
    'supabase/migrations/20260805_dashboard_financial_summary_permission_v4230.sql',
    'supabase/migrations/20260806_staff_portal_field_fix_v4233.sql',
    'supabase/migrations/20260807_staff_care_board_remove_feeding_v4234.sql',
    'supabase/migrations/20260813_horse_livery_addons_v4250.sql',
    'supabase/migrations/20260817_livery_full_price_correction_v4261.sql',
    'supabase/migrations/20260818_lease_booking_type_v4270.sql',
    'supabase/migrations/20260819_breeding_agreement_v4280.sql',
    'supabase/migrations/20260821_breeding_boarding_total_v4290.sql',
    'supabase/migrations/20261012_rename_shuwar_to_bran_v4300.sql',
    'supabase/migrations/20261026_linked_horse_health_v4320.sql',
    'supabase/migrations/20261101_seasonal_livery_income_v4330.sql',
    'supabase/migrations/20261104_paddock_schedule_v4340.sql',
    'supabase/migrations/20261109_bran_stock_v4350.sql',
    'supabase/migrations/20261116_movement_log_v4380.sql',
    'supabase/migrations/20261117_bran_carryover_v4390.sql',
    'supabase/migrations/20261118_bran_share_21_v4391.sql',
    'supabase/migrations/20261118_bran_history_v4392.sql',
    'supabase/verification/preflight_v470.sql',
    'supabase/verification/verify_v470.sql',
    'supabase/verification/preflight_v480.sql',
    'supabase/verification/verify_v480.sql',
    'supabase/verification/preflight_v481.sql',
    'supabase/verification/verify_v481.sql',
    'supabase/verification/preflight_v482.sql',
    'supabase/verification/verify_v482.sql',
    'supabase/verification/preflight_v490.sql',
    'supabase/verification/verify_v490.sql',
    'supabase/verification/preflight_v491.sql',
    'supabase/verification/verify_v491.sql',
    'supabase/verification/preflight_v4100.sql',
    'supabase/verification/verify_v4100.sql',
    'supabase/verification/preflight_v4110.sql',
    'supabase/verification/verify_v4110.sql',
    'supabase/verification/preflight_v4120.sql',
    'supabase/verification/verify_v4120.sql',
    'supabase/verification/preflight_v4130.sql',
    'supabase/verification/verify_v4130.sql',
    'supabase/verification/preflight_v4140.sql',
    'supabase/verification/verify_v4140.sql',
    'supabase/verification/preflight_v4150.sql',
    'supabase/verification/verify_v4150.sql',
    'supabase/verification/preflight_v4151.sql',
    'supabase/verification/verify_v4151.sql',
    'supabase/verification/preflight_v4160.sql',
    'supabase/verification/verify_v4160.sql',
    'supabase/verification/preflight_v4170.sql',
    'supabase/verification/verify_v4170.sql',
    'supabase/verification/preflight_v4180.sql',
    'supabase/verification/verify_v4180.sql',
    'supabase/verification/preflight_v4190.sql',
    'supabase/verification/verify_v4190.sql',
    'supabase/verification/preflight_v4210.sql',
    'supabase/verification/verify_v4210.sql',
    'supabase/verification/preflight_v4220.sql',
    'supabase/verification/verify_v4220.sql',
    'supabase/verification/preflight_v4230.sql',
    'supabase/verification/verify_v4230.sql',
    'supabase/verification/preflight_v4233.sql',
    'supabase/verification/verify_v4233.sql',
    'supabase/verification/preflight_v4234.sql',
    'supabase/verification/verify_v4234.sql',
    'supabase/verification/preflight_v4250.sql',
    'supabase/verification/verify_v4250.sql',
    'supabase/verification/preflight_v4261.sql',
    'supabase/verification/verify_v4261.sql',
    'supabase/verification/preflight_v4270.sql',
    'supabase/verification/verify_v4270.sql',
    'supabase/verification/preflight_v4280.sql',
    'supabase/verification/verify_v4280.sql',
    'supabase/verification/preflight_v4290.sql',
    'supabase/verification/verify_v4290.sql',
    'supabase/verification/preflight_v4320.sql',
    'supabase/verification/verify_v4320.sql',
    'supabase/verification/preflight_v4330.sql',
    'supabase/verification/verify_v4330.sql',
    'supabase/verification/preflight_v4340.sql',
    'supabase/verification/verify_v4340.sql',
    'supabase/verification/preflight_v4350.sql',
    'supabase/verification/verify_v4350.sql',
    'supabase/verification/preflight_v4380.sql',
    'supabase/verification/verify_v4380.sql',
    'supabase/maintenance/20260719_finance_pre_v470_repair.sql',
    'supabase/maintenance/20260719_training_legacy_gross_normalization.sql',
    'supabase/rollback/rollback_20260719_finance_pre_v470_repair.sql',
    'supabase/rollback/rollback_20260719_training_legacy_gross_normalization.sql',
    'supabase/verification/preflight_legacy_training_gross_normalization.sql',
    'supabase/verification/verify_legacy_training_gross_normalization.sql',
    'supabase/rollback/rollback_v470_compatibility.sql',
    'supabase/rollback/rollback_v480_compatibility.sql',
    'supabase/rollback/rollback_v481_compatibility.sql',
    'supabase/rollback/rollback_v482_compatibility.sql',
    'supabase/rollback/rollback_v490_compatibility.sql',
    'supabase/rollback/rollback_v491_compatibility.sql',
    'supabase/rollback/rollback_v4100_compatibility.sql',
    'supabase/rollback/rollback_v4110_compatibility.sql',
    'supabase/rollback/rollback_v4120_compatibility.sql',
    'supabase/rollback/rollback_v4130_compatibility.sql',
    'supabase/rollback/rollback_v4140_compatibility.sql',
    'supabase/rollback/rollback_v4150_compatibility.sql',
    'supabase/rollback/rollback_v4151_compatibility.sql',
    'supabase/rollback/rollback_v4160_compatibility.sql',
    'supabase/rollback/rollback_v4170_compatibility.sql',
    'supabase/rollback/rollback_v4180_compatibility.sql',
    'supabase/rollback/rollback_v4190_compatibility.sql',
    'supabase/rollback/rollback_v4210_compatibility.sql',
    'supabase/rollback/rollback_v4220_compatibility.sql',
    'supabase/rollback/rollback_v4230_compatibility.sql',
    'supabase/rollback/rollback_v4233_compatibility.sql',
    'supabase/rollback/rollback_v4234_compatibility.sql',
    'supabase/rollback/rollback_v4250_compatibility.sql',
    'supabase/rollback/rollback_v4261_compatibility.sql',
    'supabase/rollback/rollback_v4270_compatibility.sql',
    'supabase/rollback/rollback_v4280_compatibility.sql',
    'supabase/rollback/rollback_v4290_compatibility.sql',
    'supabase/rollback/rollback_v4320_compatibility.sql',
    'supabase/rollback/rollback_v4330_compatibility.sql',
    'supabase/rollback/rollback_v4340_compatibility.sql',
    'supabase/rollback/rollback_v4350_compatibility.sql',
    'supabase/rollback/rollback_v4380_compatibility.sql'
  ]) assert.ok(fs.existsSync(path.join(root,file)),`missing ${file}`);
});

test('a staff-only permission set (farrier care) routes to its own portal instead of the full dashboard',()=>{
  const portal=read('member-portal.js');
  const route=functionBlock(portal,'routeForMember','routeMemberHome');
  assert.match(route,/staffCodes = new Set\(\[/);
  assert.match(route,/'horse_care\.view','horse_care\.manage'/);
  assert.match(route,/'schedule\.view','schedule\.view_own'/);
  assert.match(route,/staffOnly = permissions\.length > 0 && permissions\.every\(code => staffCodes\.has\(code\)\)/);
  assert.match(route,/portal === 'staff' && staffOnly && !hasPermission\('dashboard\.view'\)\) return 'staff'/);
  const home=functionBlock(portal,'routeMemberHome','unifiedNavigate');
  assert.match(home,/route === 'staff'/);
  assert.match(home,/openStaffMemberPortal\(\)/);
  assert.match(portal,/protectedPages = new Set\(\['owner', 'instructor', 'staff', 'dashboard'\]\)/);
  const html=read('index.html');
  assert.match(html,/id="page-staff"/);
  assert.doesNotMatch(html,/id="staffFeedingList"/);
  assert.match(html,/id="staffFarrierList"/);
  assert.match(html,/id="staffScheduleSection" style="display:none"/);
  assert.match(html,/id="staffScheduleList"/);
  const open=functionBlock(portal,'openStaffMemberPortal','renderStaffSchedule');
  assert.match(open,/hasPermission\('schedule\.view'\) \|\| hasPermission\('schedule\.view_own'\)/);
  assert.match(open,/hasPermission\('schedule\.view'\)\s*\n\s*\? await sbGet\('schedule',/);
  assert.match(open,/cce_member_instructor_schedule/);
  // "تحذية" was misread as feeding/nutrition when this page was first built;
  // it actually means farrier work (shoeing), the same thing the Farrier
  // overdue list already covers — the feeding concept was removed entirely.
  assert.doesNotMatch(portal,/staffMarkFed\b/);
  assert.doesNotMatch(portal,/cce_mark_horse_fed/);
});

test('an accountant (read-only finance viewer) cannot open the Finance pages and gets a limited dashboard with an inline Overdue summary',()=>{
  const portal=read('member-portal.js');
  assert.match(portal,/financeOnlyPages = new Set\(\['income','expenses','overdue','receipts','reports'\]\)/);
  const canOpen=functionBlock(portal,'canOpenDashPage','prefersSchedule');
  assert.match(canOpen,/financeOnlyPages\.has\(id\) && String\(memberAccess\?\.role\?\.code \|\| ''\)\.toLowerCase\(\) === 'accountant'\) return false/);
  const core=read('app-core.js');
  const dash=functionBlock(core,'buildDash','renderDashboardOverdueSummary');
  assert.match(dash,/canSeeFinancialSummary=typeof window\.canUser==='function'&&window\.canUser\('dashboard\.financial_summary\.view'\)/);
  for(const hiddenLabel of ["l:'Gross Collected'","l:'Instructor Shares'","l:'Total Lessons'","l:'Total Hack'"]){
    assert.match(dash,new RegExp(`canSeeFinancialSummary\\?\\[[\\s\\S]*?\\{${hiddenLabel.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}`));
  }
  assert.match(dash,/renderDashboardOverdueSummary\(canSeeFinancialSummary\)/);
  const summary=functionBlock(core,'renderDashboardOverdueSummary','recentFinancialActivityRows');
  assert.match(summary,/if\(canSeeFinancialSummary\)\{el\.classList\.add\('hidden'\);el\.innerHTML='';return;\}/);
  assert.match(summary,/income\.filter\(isOverdueRow\)/);
  assert.match(summary,/expenses\.filter\(isOverdueRow\)/);
  assert.match(summary,/<th>Category<\/th><th>Details<\/th>/);
  assert.doesNotMatch(summary,/markPaid|editIncome|editExpense|delRec|viewExpenseDetails/);
  const html=read('index.html');
  assert.match(html,/id="dashOverdueSummary" class="hidden"/);
  // The Overdue summary sits after the last dashboard card (Recent Financial
  // Activity), not up near the stats grid.
  const dashboardSection=html.slice(html.indexOf('id="page-main-dashboard"'),html.indexOf('id="page-show-office"'));
  assert.ok(dashboardSection.indexOf('Recent Financial Activity')<dashboardSection.indexOf('id="dashOverdueSummary"'));
});

test('Income, Expenses and Overdue tables sort by date (not due_date), newest first',()=>{
  const core=read('app-core.js');
  const sortExpr=/data=\[\.\.\.data\]\.sort\(\(a,b\)=>String\(b\.date\)\.localeCompare\(String\(a\.date\)\)\|\|Number\(b\.id\|\|0\)-Number\(a\.id\|\|0\)\)/;
  assert.match(functionBlock(core,'renderIncome','addIncome'),sortExpr);
  assert.match(functionBlock(core,'renderExpenses','addExpense'),sortExpr);
  const overdue=functionBlock(core,'renderOverdue','renderHorses');
  assert.match(overdue,/const byDateDesc=\(a,b\)=>String\(b\.date\)\.localeCompare\(String\(a\.date\)\)\|\|Number\(b\.id\|\|0\)-Number\(a\.id\|\|0\)/);
  assert.match(overdue,/expenses\.filter\(isOverdueRow\)\.sort\(byDateDesc\)/);
  assert.match(overdue,/income\.filter\(isOverdueRow\)\.sort\(byDateDesc\)/);
});

test('an account without Dashboard access lands on Operations (Bookings) instead of Show Office when both are reachable',()=>{
  const portal=read('member-portal.js');
  const fn=functionBlock(portal,'firstAllowedDashboardPage','guardedDashPage');
  assert.match(fn,/role === 'judge' && canOpenDashPage\('show-office-judge'\)\) return 'show-office-judge'/);
  const fallbackOrder=fn.match(/:\s*(\[[^\]]*\]);\s*\n\s*return order\.find/)[1];
  assert.ok(fallbackOrder.indexOf("'dashboard'")<fallbackOrder.indexOf("'bookings'"),'dashboard should still be tried first');
  assert.ok(fallbackOrder.indexOf("'bookings'")<fallbackOrder.indexOf("'show-office'"),'bookings should be tried before show-office');
  assert.ok(fallbackOrder.indexOf("'schedule'")<fallbackOrder.indexOf("'show-office'"),'schedule should be tried before show-office');
});

test('Show Office preserves the current main UI while using one permission-aware Supabase implementation',()=>{
  const html=read('index.html');
  const core=read('app-core.js');
  const portal=read('member-portal.js');
  const module=read('show-office.js');
  const css=read('show-office.css');
  const sprintOne=read('supabase/migrations/20260721_show_office_sprint1_v490.sql');
  const sprintTwo=read('supabase/migrations/20260722_show_office_sprint2_classes_v4100.sql');
  const sprintThree=read('supabase/migrations/20260723_show_office_sprint3_entries_v4110.sql');
  const sprintFour=read('supabase/migrations/20260724_show_office_sprint4_judging_v4120.sql');
  const sprintFive=read('supabase/migrations/20260725_show_office_sprint5_live_results_v4130.sql');
  const liveResults=read('live-results.js');
  for(const marker of [
    'dash-group-showoffice','nav-show-office','nav-competitions','nav-show-office-classes','nav-show-office-entries','nav-show-office-judge','nav-show-office-results',
    'page-show-office','page-competitions','page-show-office-classes','page-show-office-entries','page-show-office-judge','page-show-office-results','showOfficeStats',
    'competitionSearch','competitionStatusFilter','competitionTable','showOfficeClassCompetition',
    'showOfficeClassSearch','showOfficeClassTypeFilter','showOfficeClassJumpOffFilter','showOfficeClassTable',
    'showOfficeEntryCompetition','showOfficeEntryClass','showOfficeEntrySearch','showOfficeEntryTable',
    'showOfficeJudgeCompetition','showOfficeJudgeClass','showOfficeJudgePanel',
    'showOfficeResultsCompetition','showOfficeResultsClass','showOfficeResultsBoard','showOfficeResultsTvToggle'
  ]) assert.ok(html.includes(marker),`missing Show Office UI marker ${marker}`);
  assert.match(core,/showoffice:\['show-office','competitions','show-office-classes','show-office-entries','show-office-judge','show-office-results'\]/);
  assert.match(portal,/'show-office': \[[\s\S]*?'show_office\.judging\.view'/);
  assert.match(portal,/'show-office': \[[\s\S]*?'show_office\.results\.view'/);
  assert.match(portal,/'show-office-classes': \['show_office\.view', 'show_office\.classes\.view'\]/);
  assert.match(portal,/'show-office-entries': \['show_office\.view', 'show_office\.entries\.view'\]/);
  assert.match(portal,/'show-office-results': \[[\s\S]*?'show_office\.results\.view'/);
  assert.match(html,/live-results\.js/);
  assert.match(module,/canViewResults\s*=\s*\(\)\s*=>\s*can\('show_office\.view'\)\s*\|\|\s*can\('show_office\.results\.view'\)/);
  assert.match(module,/showOffice\.liveResults\?\.open\?\.\(\)/);
  assert.match(liveResults,/showOffice\.judgingService/);
  assert.doesNotMatch(liveResults,/setInterval/);
  assert.match(liveResults,/no background polling/i);
  assert.match(sprintFive,/show_office\.results\.view/);
  assert.match(sprintFive,/where r\.code in \('super_admin','manager','judge','reception','staff'\)/);
  assert.match(sprintFive,/cce_show_office_judging_context/);
  assert.match(sprintFive,/cce_show_office_judge_panel/);
  assert.match(module,/show_office\.competitions\.create/);
  assert.match(module,/show_office\.competitions\.update/);
  assert.match(module,/show_office\.competitions\.delete/);
  assert.match(module,/show_office\.classes\.create/);
  assert.match(module,/show_office\.classes\.update/);
  assert.match(module,/show_office\.classes\.delete/);
  assert.match(module,/show_office\.entries\.create/);
  assert.match(module,/show_office\.entries\.update/);
  assert.match(module,/show_office\.entries\.delete/);
  assert.doesNotMatch(module,/localStorage\.(?:getItem|setItem)/);
  assert.doesNotMatch(core,/show_office_competitions/);
  assert.match(html,/src\/modules\/show-office\/competition-service\.js/);
  assert.match(html,/src\/modules\/show-office\/class-service\.js/);
  assert.match(html,/src\/modules\/show-office\/entry-service\.js/);
  assert.match(html,/src\/modules\/show-office\/judging-service\.js/);
  assert.match(html,/src\/modules\/show-office\/show-office-module-service\.js/);
  assert.match(html,/judge-panel\.js/);
  assert.match(sprintOne,/create table if not exists public\.show_office_competitions/i);
  assert.match(sprintOne,/status in \('Draft','Open','Running','Finished'\)/);
  assert.match(sprintTwo,/create table if not exists public\.show_office_classes/i);
  assert.match(sprintTwo,/references public\.show_office_competitions\(id\) on delete restrict/i);
  assert.match(sprintTwo,/cce_show_office_classes_(select|insert|update|delete)/);
  assert.match(sprintTwo,/cce_show_office_class_competitions/);
  const competitionPolicy=sprintTwo.match(/create policy cce_show_office_competitions_select[\s\S]*?;\n/)?.[0]||'';
  assert.doesNotMatch(competitionPolicy,/show_office\.classes\.view/);
  assert.match(sprintTwo,/returns table\(id bigint,competition_name text,competition_date date\)/);
  assert.match(sprintTwo,/cce_restore_show_office_module/);
  assert.match(sprintThree,/create table if not exists public\.show_office_entries/i);
  assert.match(sprintThree,/create table if not exists public\.show_office_riders/i);
  assert.match(sprintThree,/create table if not exists public\.show_office_horses/i);
  assert.match(sprintThree,/create table if not exists public\.show_office_stables/i);
  assert.match(sprintThree,/cce_save_show_office_entry/);
  assert.match(sprintThree,/cce_show_office_entries_(select|insert|update|delete)/);
  assert.match(sprintFour,/create table if not exists public\.show_office_entry_rounds/i);
  assert.match(sprintFour,/create table if not exists public\.show_office_score_revisions/i);
  assert.match(sprintFour,/cce_save_show_office_score/);
  assert.match(sprintFour,/cce_finalize_show_office_class/);
  assert.match(sprintFour,/row_version/);
  assert.match(css,/body\.member-authenticated \.so-actions \.action-btn\{min-width:44px;min-height:44px\}/);
  assert.match(css,/\.show-office-page-head>\.btn\{width:auto;flex:0 0 auto\}/);
  assert.match(css,/\.show-office-filters select\{width:auto;flex:0 1 220px\}/);
  assert.match(css,/html\[dir="ltr"\] :is\(#page-show-office,#page-competitions,#page-show-office-classes,#page-show-office-entries\)/);
  assert.match(module,/if \(loadError && !loaded\)[\s\S]*refreshShowOffice\(\)/);
  assert.match(module,/classesError \? loadWarningHtml\(classesError, 'refreshShowOfficeClasses\(\)'\)/);
  assert.match(css,/@media\(max-width:850px\)/);
  assert.match(css,/@media\(max-width:560px\)/);
});

test('Show Office competition service validates fields and Sprint 1 dashboard totals',()=>{
  const service=showOfficeCompetitionService();
  assert.deepEqual([...service.STATUSES],['Draft','Open','Running','Finished']);
  const valid=service.validate({
    competition_name:'  Summer Cup  ',competition_date:'2026-07-21',venue:' CCE ',status:'Open'
  });
  assert.equal(valid.competition_name,'Summer Cup');
  assert.equal(valid.venue,'CCE');
  assert.equal(valid.organizer,null);
  assert.throws(()=>service.validate({competition_name:'',competition_date:'2026-07-21'}),/name is required/i);
  assert.throws(()=>service.validate({competition_name:'Cup',competition_date:'21-07-2026'}),/valid competition date/i);
  assert.throws(()=>service.validate({competition_name:'Cup',competition_date:'2026-07-21',status:'Archived'}),/valid competition status/i);
  const stats=service.dashboardStats([
    {competition_date:'2026-07-21'},{competition_date:'2026-07-22'}
  ],'2026-07-21');
  assert.deepEqual({...stats},{competitions:2,classes:0,entries:0,today:1});
});

test('Show Office class operators receive only the narrow competition directory',async()=>{
  let rpcCall=null;
  const service=showOfficeCompetitionService({
    sbRpc:async(fn,payload)=>{
      rpcCall={fn,payload};
      return [{
        id:9,competition_name:' Directory Cup ',competition_date:'2026-08-09',
        venue:'must not cross the boundary',notes:'must not cross the boundary'
      }];
    }
  });
  const rows=await service.listClassDirectory();
  assert.equal(rpcCall.fn,'cce_show_office_class_competitions');
  assert.deepEqual(JSON.parse(JSON.stringify(rows)),[{
    id:9,competition_name:'Directory Cup',competition_date:'2026-08-09'
  }]);
  assert.ok(!Object.hasOwn(rows[0],'venue'));
  assert.ok(!Object.hasOwn(rows[0],'notes'));
});

test('Show Office class service validates operational fields and portable parent references',()=>{
  const service=showOfficeClassService();
  const valid=service.validate({
    competition_id:8,class_number:' 1A ',sort_order:'2',class_name:' Open 100 cm ',height_cm:'100',
    competition_type:' Table A ',allowed_time_seconds:'72',time_limit_seconds:'144',jump_off:true,
    entry_fee_bd:'12.500',notes:' First class '
  });
  assert.deepEqual(JSON.parse(JSON.stringify(valid)),{
    competition_id:8,class_number:'1A',sort_order:2,class_name:'Open 100 cm',height_cm:100,
    competition_type:'Table A',allowed_time_seconds:72,time_limit_seconds:144,jump_off:true,
    entry_fee_bd:12.5,notes:'First class',
    fence_count:null,knockdown_fault_value:4,refusal_fault_value:4,refusals_before_elimination:3,
    scoring_format:'table_a',joker_fence_number:null
  });
  assert.throws(()=>service.validate({...valid,class_number:''}),/class number is required/i);
  assert.throws(()=>service.validate({...valid,sort_order:0}),/class order must be a positive/i);
  assert.throws(()=>service.validate({...valid,time_limit_seconds:60}),/time limit cannot be less/i);
  assert.throws(()=>service.validate({...valid,entry_fee_bd:'1.0009'}),/up to 3 decimal/i);
  const portable=service.validateBackupPayload([{
    competition_name:' Autumn Cup ',competition_date:'2026-10-02',...valid,
    competition_id:999,created_by:'untrusted',updated_by:'untrusted'
  }]);
  assert.equal(portable[0].competition_name,'Autumn Cup');
  assert.equal(portable[0].competition_date,'2026-10-02');
  assert.ok(!Object.hasOwn(portable[0],'competition_id'));
  assert.ok(!Object.hasOwn(portable[0],'created_by'));
});

test('Show Office class service validates optional fence-by-fence scoring rules',()=>{
  const service=showOfficeClassService();
  const base={
    competition_id:8,class_number:'1A',sort_order:1,class_name:'Fence Class',
    competition_type:'Table A'
  };
  const withoutFences=service.validate(base);
  assert.equal(withoutFences.fence_count,null);
  assert.equal(withoutFences.knockdown_fault_value,4);
  assert.equal(withoutFences.refusal_fault_value,4);
  assert.equal(withoutFences.refusals_before_elimination,3);
  const withFences=service.validate({
    ...base,fence_count:'12',knockdown_fault_value:'4.00',refusal_fault_value:'6.5',refusals_before_elimination:'2'
  });
  assert.equal(withFences.fence_count,12);
  assert.equal(withFences.refusal_fault_value,6.5);
  assert.equal(withFences.refusals_before_elimination,2);
  assert.throws(()=>service.validate({...base,fence_count:0}),/positive whole number/i);
  assert.throws(()=>service.validate({...base,fence_count:51}),/no greater than 50/i);
  assert.throws(()=>service.validate({...base,knockdown_fault_value:'1000'}),/between 0 and 999\.99/i);
  assert.throws(()=>service.validate({...base,refusals_before_elimination:10}),/no greater than 9/i);
});

test('Show Office class service validates Accumulator with Joker scoring format',()=>{
  const service=showOfficeClassService();
  const base={
    competition_id:8,class_number:'1A',sort_order:1,class_name:'Accumulator Class',
    competition_type:'Accumulator'
  };
  const defaultFormat=service.validate(base);
  assert.equal(defaultFormat.scoring_format,'table_a');
  assert.equal(defaultFormat.joker_fence_number,null);
  const accumulator=service.validate({
    ...base,fence_count:'8',scoring_format:'accumulator_joker',joker_fence_number:'8'
  });
  assert.equal(accumulator.scoring_format,'accumulator_joker');
  assert.equal(accumulator.joker_fence_number,8);
  assert.throws(
    ()=>service.validate({...base,scoring_format:'accumulator_joker'}),
    /requires a fence count/i
  );
  assert.throws(
    ()=>service.validate({...base,fence_count:'5',scoring_format:'accumulator_joker',joker_fence_number:'6'}),
    /cannot exceed the fence count/i
  );
  assert.throws(
    ()=>service.validate({...base,scoring_format:'bogus'}),
    /table_a or accumulator_joker/i
  );
});

test('Show Office entry service validates permanent registries and writes through one atomic RPC',async()=>{
  let rpcCall=null;
  const service=showOfficeEntryService({
    sbRpc:async(fn,payload)=>{
      rpcCall={fn,payload};
      return {id:44,class_id:8,start_number:12,rider_id:3,rider_name:'Sara',horse_id:5,horse_name:'Nabd',stable_id:null,stable_name:null};
    }
  });
  const valid=service.validate({
    class_id:'8',start_number:'12',rider_name:' Sara ',horse_name:' Nabd ',stable_name:' CCE '
  });
  assert.deepEqual(JSON.parse(JSON.stringify(valid)),{
    class_id:8,start_number:12,rider_id:null,rider_name:'Sara',horse_id:null,
    core_horse_id:null,horse_name:'Nabd',stable_id:null,stable_name:'CCE'
  });
  await service.save('',valid);
  assert.equal(rpcCall.fn,'cce_save_show_office_entry');
  assert.equal(rpcCall.payload.p_entry_id,null);
  assert.equal(rpcCall.payload.p_start_number,12);
  assert.throws(()=>service.validate({...valid,start_number:0}),/positive whole number/i);
  assert.throws(()=>service.validate({...valid,rider_name:'x'.repeat(181)}),/180 characters/i);
  assert.throws(()=>service.validate({...valid,horse_name:''}),/horse name is required/i);
});

test('Show Office JSON backup reads every competition through keyset pagination',async()=>{
  const competitions=Array.from({length:1005},(_,index)=>({
    id:index+1,competition_name:`Cup ${index+1}`,competition_date:'2026-07-21',status:'Draft'
  }));
  const queries=[];
  const service=showOfficeCompetitionService({
    sbGet:async(_table,query)=>{
      queries.push(query);
      const cursor=Number(query.match(/id=gt\.([^&]+)/)?.[1]||0);
      return competitions.filter(row=>row.id>cursor).slice(0,400);
    }
  });
  const payload=await service.jsonBackup();
  assert.equal(payload.competitions.length,1005);
  assert.equal(payload.competitions[0].id,1);
  assert.equal(payload.competitions.at(-1).id,1005);
  assert.equal(queries.length,4);
  assert.ok(queries.every(query=>query.includes('order=id.asc')));
});

test('Show Office Sprint 2 JSON backup reads every class and uses portable competition keys',async()=>{
  const classes=Array.from({length:1005},(_,index)=>({
    id:index+1,competition_id:77,class_number:String(index+1),sort_order:index+1,
    class_name:`Class ${index+1}`,competition_type:'Table A',entry_fee_bd:5,jump_off:false
  }));
  const queries=[];
  const service=showOfficeClassService({
    sbGet:async(_table,query)=>{
      queries.push(query);
      const cursor=Number(query.match(/id=gt\.([^&]+)/)?.[1]||0);
      return classes.filter(row=>row.id>cursor).slice(0,400);
    }
  });
  const rows=await service.listAll();
  const payload=service.backupRows(rows,new Map([['77',{
    id:77,competition_name:'Sprint 2 Cup',competition_date:'2026-12-01'
  }]]));
  assert.equal(payload.length,1005);
  assert.equal(payload[0].competition_name,'Sprint 2 Cup');
  assert.equal(payload.at(-1).class_number,'1005');
  assert.ok(payload.every(row=>!Object.hasOwn(row,'competition_id')&&!Object.hasOwn(row,'id')));
  assert.equal(queries.length,4);
  assert.ok(queries.every(query=>query.includes('order=id.asc')));
});

test('Show Office Sprint 3 backup paginates every registry and exports portable entry references',async()=>{
  const riderRef='00000000-0000-4000-8000-000000000101';
  const horseRef='00000000-0000-4000-8000-000000000102';
  const entryRef='00000000-0000-4000-8000-000000000103';
  const riders=Array.from({length:1005},(_,index)=>({id:index+1,rider_ref:index?`00000000-0000-4000-8000-${String(index+200).padStart(12,'0')}`:riderRef,rider_name:`Rider ${index+1}`}));
  const tables={
    show_office_riders:riders,
    show_office_horses:[{id:1,horse_ref:horseRef,horse_name:'Nabd'}],
    show_office_stables:[],
    show_office_entries:[{id:1,entry_ref:entryRef,class_id:20,start_number:7,rider_id:1,horse_id:1,stable_id:null}]
  };
  const queries=[];
  const service=showOfficeEntryService({
    sbGet:async(table,query)=>{
      queries.push({table,query});
      const cursor=Number(query.match(/id=gt\.([^&]+)/)?.[1]||0);
      return tables[table].filter(row=>row.id>cursor).slice(0,400);
    }
  });
  const data=await service.listAll();
  assert.equal(data.riders.length,1005);
  const payload=service.backupPayload(
    data,
    new Map([['10',{id:10,competition_name:'Portable Cup',competition_date:'2027-01-02'}]]),
    new Map([['20',{id:20,competition_id:10,class_number:'1A'}]])
  );
  assert.deepEqual(JSON.parse(JSON.stringify(payload.entries)),[{
    entry_ref:entryRef,competition_name:'Portable Cup',competition_date:'2027-01-02',
    class_number:'1A',start_number:7,rider_ref:riderRef,horse_ref:horseRef,stable_ref:null
  }]);
  assert.ok(!Object.hasOwn(payload.entries[0],'class_id'));
  assert.ok(queries.filter(call=>call.table==='show_office_riders').length>=4);
  assert.ok(queries.every(call=>call.query.includes('order=id.asc')));
});

test('Show Office Sprint 4 judging service validates scores and paginates every result',async()=>{
  const scoreRef=index=>`00000000-0000-4000-8001-${String(index).padStart(12,'0')}`;
  const scores=Array.from({length:1005},(_,index)=>({
    id:index+1,result_ref:scoreRef(index+1),entry_id:index+1,phase:'first_round',
    time_ms:70000+index,faults:index%5,refusals:0,
    eliminated:false,retired:false,did_not_start:false,row_version:1
  }));
  const queries=[];
  let rpcCall=null;
  const service=showOfficeJudgingService({
    sbGet:async(table,query)=>{
      queries.push({table,query});
      if(table==='show_office_class_judging'){
        const cursor=Number(query.match(/class_id=gt\.([^&]+)/)?.[1]||0);
        return cursor ? [] : [{class_id:20,status:'Running',scoring_profile:'faults_then_time',ruleset_version:'CCE 2026'}];
      }
      const cursor=Number(query.match(/(?:^|&)id=gt\.([^&]+)/)?.[1]||0);
      return scores.filter(row=>row.id>cursor).slice(0,400);
    },
    sbRpc:async(fn,payload)=>{
      rpcCall={fn,payload};
      return {
        id:1,result_ref:scoreRef(1),entry_id:1,phase:'first_round',
        time_ms:72450,faults:4,refusals:1,eliminated:false,retired:false,
        did_not_start:false,row_version:1
      };
    }
  });
  const scoreInput={
    entry_id:1,phase:'first_round',time_seconds:'72.450',faults:'4.00',
    refusals:'1',expected_version:0
  };
  const valid=service.validateScore(scoreInput);
  assert.equal(valid.time_ms,72450);
  assert.equal(valid.faults,4);
  await service.saveScore(scoreInput);
  assert.equal(rpcCall.fn,'cce_save_show_office_score');
  assert.equal(rpcCall.payload.p_time_ms,72450);
  assert.throws(()=>service.validateScore({...valid,time_seconds:'72.4501'}),/3 decimal/i);
  assert.throws(()=>service.validateScore({...valid,eliminated:true,retired:true}),/mutually exclusive/i);

  const data=await service.listAll();
  assert.equal(data.judging.length,1);
  assert.equal(data.scores.length,1005);
  assert.ok(queries.filter(call=>call.table==='show_office_entry_rounds').length>=4);
  const payload=service.backupPayload(
    data,
    new Map([['10',{id:10,competition_name:'Judging Cup',competition_date:'2027-03-01'}]]),
    new Map([['20',{id:20,competition_id:10,class_number:'1'}]]),
    new Map(scores.map(row=>[String(row.entry_id),{
      id:row.entry_id,entry_ref:scoreRef(row.entry_id)
    }]))
  );
  assert.equal(payload.scores.length,1005);
  assert.equal(payload.scores.at(-1).result_ref,scoreRef(1005));
  assert.equal(payload.judging[0].competition_name,'Judging Cup');
});

test('Fence-by-fence scoring toggles one fence and confirms a round from computed totals',async()=>{
  let rpcCall=null;
  const service=showOfficeJudgingService({
    sbRpc:async(fn,payload)=>{
      rpcCall={fn,payload};
      if(fn==='cce_show_office_toggle_fence'){
        return {fence_number:payload.p_fence_number,incident:payload.p_incident,joker_chosen:false,row_version:1,totals:{faults:4,refusals:0}};
      }
      if(fn==='cce_show_office_choose_joker_fence'){
        return {fence_number:payload.p_fence_number,incident:'clear',joker_chosen:payload.p_joker_chosen,row_version:2,totals:{faults:0,refusals:0}};
      }
      return {
        id:5,result_ref:'00000000-0000-4000-8002-000000000005',entry_id:1,phase:'first_round',
        time_ms:70000,faults:8,refusals:1,eliminated:false,retired:false,did_not_start:false,row_version:1
      };
    }
  });
  const toggled=await service.toggleFence(1,'first_round',2,'knockdown',0);
  assert.equal(rpcCall.fn,'cce_show_office_toggle_fence');
  assert.equal(rpcCall.payload.p_fence_number,2);
  assert.equal(rpcCall.payload.p_incident,'knockdown');
  assert.ok(!Object.hasOwn(rpcCall.payload,'p_joker_chosen'));
  assert.equal(toggled.incident,'knockdown');
  assert.equal(toggled.joker_chosen,false);
  assert.equal(toggled.totals.faults,4);
  await assert.rejects(service.toggleFence(1,'first_round',0,'knockdown',0),/positive whole number/i);
  await assert.rejects(service.toggleFence(1,'first_round',2,'bogus',0),/clear, knockdown or refusal/i);

  const jokerChosen=await service.chooseJokerFence(1,'first_round',8,true,1);
  assert.equal(rpcCall.fn,'cce_show_office_choose_joker_fence');
  assert.equal(rpcCall.payload.p_fence_number,8);
  assert.equal(rpcCall.payload.p_joker_chosen,true);
  assert.equal(rpcCall.payload.p_expected_version,1);
  assert.equal(jokerChosen.joker_chosen,true);
  assert.equal(jokerChosen.incident,'clear');
  await assert.rejects(service.chooseJokerFence(1,'first_round',0,true,0),/positive whole number/i);

  const confirmed=await service.saveFenceScore({
    entry_id:1,phase:'first_round',time_seconds:'70.000',expected_version:0
  });
  assert.equal(rpcCall.fn,'cce_save_show_office_fence_score');
  assert.equal(rpcCall.payload.p_time_ms,70000);
  assert.ok(!Object.hasOwn(rpcCall.payload,'p_faults'));
  assert.equal(confirmed.faults,8);
  assert.throws(
    ()=>service.validateFenceScore({entry_id:1,phase:'first_round',eliminated:true,retired:true}),
    /mutually exclusive/i
  );
  const special=await service.saveFenceScore({entry_id:1,phase:'first_round',did_not_start:true,expected_version:1});
  assert.equal(rpcCall.payload.p_time_ms,null);
  assert.equal(rpcCall.payload.p_did_not_start,true);

  const fences=service.normalizeFences([{fence_number:'1',incident:'refusal',row_version:'2',joker_chosen:true},{fence_number:2}]);
  assert.deepEqual(JSON.parse(JSON.stringify(fences)),[
    {fence_number:1,incident:'refusal',joker_chosen:true,row_version:2},
    {fence_number:2,incident:'clear',joker_chosen:false,row_version:0}
  ]);
});

test('a failed JSON module provider aborts backup creation and prevents download',async()=>{
  const CCE=backupRuntimeContext({jsonProviders:{
    showOffice:async()=>{throw new Error('Supabase unavailable');}
  }});
  await assert.rejects(
    CCE.backupRuntime.createJsonBackup({app:'CCE'}),
    /module “showOffice”: Supabase unavailable/
  );

  const core=reportsTools();
  const start=core.indexOf('async function backupObject');
  const end=core.indexOf('function exportCsvBundle',start);
  let downloads=0;
  const alerts=[];
  const context={
    window:null,CCE,Date,JSON,
    income:[],expenses:[],horses:[],breeding:[],schedule_data:[],instructors_data:[],booking_requests:[],
    readAuditLog:()=>[],downloadTextFile:()=>{downloads+=1;},queueAudit:()=>{},
    alert:message=>alerts.push(message),userSafeError:error=>error.message
  };
  context.window=context;
  vm.runInNewContext(core.slice(start,end),context,{filename:'app-core-backup.js'});
  await context.downloadJsonBackup();
  assert.equal(downloads,0);
  assert.match(alerts[0],/showOffice.*Supabase unavailable/);
  assert.match(read('app-core.js'),/Object\.entries\(window\.CCE\?\.backupProviders\|\|\{\}\)/);
  assert.match(read('app-core.js'),/Backup failed for module “\$\{name\}”/);
});

test('Show Office aggregate provider exports all Sprint 4 entities as one portable snapshot',async()=>{
  const competitions=[{id:10,competition_name:'Aggregate Cup',competition_date:'2026-12-20',status:'Open'}];
  const classes=[{
    id:20,competition_id:10,class_number:'1A',sort_order:1,class_name:'Aggregate Class',
    height_cm:110,competition_type:'Table A',allowed_time_seconds:70,time_limit_seconds:140,
    jump_off:true,entry_fee_bd:15,notes:'Portable'
  }];
  const riders=[{id:30,rider_ref:'00000000-0000-4000-8000-000000000130',rider_name:'Sara Rider'}];
  const horses=[{id:40,horse_ref:'00000000-0000-4000-8000-000000000140',horse_name:'Nabd'}];
  const stables=[{id:50,stable_ref:'00000000-0000-4000-8000-000000000150',stable_name:'CCE'}];
  const entries=[{id:60,entry_ref:'00000000-0000-4000-8000-000000000160',class_id:20,start_number:9,rider_id:30,horse_id:40,stable_id:50}];
  const judging=[{class_id:20,status:'Running',scoring_profile:'faults_then_time',ruleset_version:'CCE 2026'}];
  const scores=[{
    id:70,result_ref:'00000000-0000-4000-8000-000000000170',entry_id:60,
    phase:'first_round',time_ms:72450,faults:4,refusals:0,
    eliminated:false,retired:false,did_not_start:false
  }];
  const tables={
    show_office_competitions:competitions,show_office_classes:classes,
    show_office_riders:riders,show_office_horses:horses,
    show_office_stables:stables,show_office_entries:entries,
    show_office_class_judging:judging,show_office_entry_rounds:scores
  };
  const context={
    Intl,Date,Object,Array,String,Number,Error,
    sbGet:async(table,query)=>{
      if(query.includes('id=gt.'))return [];
      return tables[table]||[];
    },
    sbRpc:async()=>{throw new Error('not used');}
  };
  context.window=context;
  context.CCE={};
  vm.runInNewContext(read('src/modules/show-office/competition-service.js'),context,{filename:'competition-service.js'});
  vm.runInNewContext(read('src/modules/show-office/class-service.js'),context,{filename:'class-service.js'});
  vm.runInNewContext(read('src/modules/show-office/entry-service.js'),context,{filename:'entry-service.js'});
  vm.runInNewContext(read('src/modules/show-office/judging-service.js'),context,{filename:'judging-service.js'});
  vm.runInNewContext(read('src/modules/show-office/show-office-module-service.js'),context,{filename:'show-office-module-service.js'});
  const payload=await context.CCE.jsonBackupProviders.showOffice();
  assert.equal(payload.competitions.length,1);
  assert.deepEqual(JSON.parse(JSON.stringify(payload.classes)),[{
    competition_name:'Aggregate Cup',competition_date:'2026-12-20',class_number:'1A',sort_order:1,
    class_name:'Aggregate Class',height_cm:110,competition_type:'Table A',allowed_time_seconds:70,
    time_limit_seconds:140,jump_off:true,entry_fee_bd:15,notes:'Portable',
    fence_count:null,knockdown_fault_value:4,refusal_fault_value:4,refusals_before_elimination:3,
    scoring_format:'table_a',joker_fence_number:null
  }]);
  assert.equal(payload.riders[0].rider_ref,riders[0].rider_ref);
  assert.equal(payload.horses[0].horse_ref,horses[0].horse_ref);
  assert.equal(payload.stables[0].stable_ref,stables[0].stable_ref);
  assert.deepEqual(JSON.parse(JSON.stringify(payload.entries)),[{
    entry_ref:entries[0].entry_ref,competition_name:'Aggregate Cup',competition_date:'2026-12-20',
    class_number:'1A',start_number:9,rider_ref:riders[0].rider_ref,
    horse_ref:horses[0].horse_ref,stable_ref:stables[0].stable_ref
  }]);
  assert.deepEqual(JSON.parse(JSON.stringify(payload.judging)),[{
    competition_name:'Aggregate Cup',competition_date:'2026-12-20',class_number:'1A',
    status:'Running',scoring_profile:'faults_then_time',ruleset_version:'CCE 2026'
  }]);
  assert.deepEqual(JSON.parse(JSON.stringify(payload.scores)),[{
    result_ref:scores[0].result_ref,entry_ref:entries[0].entry_ref,phase:'first_round',
    time_ms:72450,faults:4,points:null,refusals:0,eliminated:false,retired:false,did_not_start:false
  }]);
  const sheets=await context.CCE.backupProviders.showOffice();
  assert.deepEqual([...sheets.map(sheet=>sheet.sheet)],[
    'Competitions','Competition Classes','Competition Riders','Competition Horses',
    'Stables and Clubs','Competition Entries','Class Judging','Judge Scores'
  ]);
});

test('Show Office aggregate restore validates all entity summaries and strips imported identities',async()=>{
  let rpcCall=null;
  const context={
    Intl,Date,Object,Array,String,Number,Error,
    sbRpc:async(fn,payload)=>{
      rpcCall={fn,payload};
      return {module:'showOffice',total:2,imported:2,duplicates:0,invalid:0,entities:{
        competitions:{total:1,imported:1,duplicates:0,invalid:0},
        classes:{total:1,imported:1,duplicates:0,invalid:0},
        riders:{total:0,imported:0,duplicates:0,invalid:0},
        horses:{total:0,imported:0,duplicates:0,invalid:0},
        stables:{total:0,imported:0,duplicates:0,invalid:0},
        entries:{total:0,imported:0,duplicates:0,invalid:0},
        judging:{total:0,imported:0,duplicates:0,invalid:0},
        scores:{total:0,imported:0,duplicates:0,invalid:0}
      }};
    }
  };
  context.window=context;
  context.CCE={};
  vm.runInNewContext(read('src/modules/show-office/competition-service.js'),context,{filename:'competition-service.js'});
  vm.runInNewContext(read('src/modules/show-office/class-service.js'),context,{filename:'class-service.js'});
  vm.runInNewContext(read('src/modules/show-office/entry-service.js'),context,{filename:'entry-service.js'});
  vm.runInNewContext(read('src/modules/show-office/judging-service.js'),context,{filename:'judging-service.js'});
  vm.runInNewContext(read('src/modules/show-office/show-office-module-service.js'),context,{filename:'show-office-module-service.js'});
  const prepared=context.CCE.showOffice.moduleService.validateBackupPayload({
    competitions:[{competition_name:'Restore Aggregate Cup',competition_date:'2026-12-21',status:'Draft',created_by:'ignored'}],
    classes:[{
      competition_name:'Restore Aggregate Cup',competition_date:'2026-12-21',competition_id:999,
      class_number:'1',sort_order:1,class_name:'Restore Class',competition_type:'Table A',
      created_by:'ignored',updated_by:'ignored'
    }]
  });
  const result=await context.CCE.showOffice.moduleService.restorePrepared(prepared);
  assert.equal(result.entities.classes.imported,1);
  assert.equal(rpcCall.fn,'cce_restore_show_office_module');
  const sent=JSON.parse(JSON.stringify(rpcCall.payload.p_payload));
  assert.ok(!Object.hasOwn(sent.competitions[0],'created_by'));
  assert.ok(!Object.hasOwn(sent.classes[0],'competition_id'));
  assert.ok(!Object.hasOwn(sent.classes[0],'created_by'));
  assert.throws(()=>context.CCE.showOffice.moduleService.restoreSummary({
    module:'showOffice',total:2,imported:2,duplicates:0,invalid:0,
    entities:{
      competitions:{total:1,imported:1,duplicates:0,invalid:0},classes:{total:1,imported:0,duplicates:0,invalid:0},
      riders:{total:0,imported:0,duplicates:0,invalid:0},horses:{total:0,imported:0,duplicates:0,invalid:0},
      stables:{total:0,imported:0,duplicates:0,invalid:0},entries:{total:0,imported:0,duplicates:0,invalid:0},
      judging:{total:0,imported:0,duplicates:0,invalid:0},scores:{total:0,imported:0,duplicates:0,invalid:0}
    }
  },prepared),/inconsistent/i);
});

test('Show Office backup payloads are validated, sanitized and restored through one RPC',async()=>{
  let rpcCall=null;
  const service=showOfficeCompetitionService({
    sbRpc:async(fn,payload)=>{
      rpcCall={fn,payload};
      return {module:'showOffice',total:1,imported:1,duplicates:0,invalid:0};
    }
  });
  const source={
    id:88,competition_name:'  Restore Cup  ',competition_date:'2026-10-01',status:'Open',
    created_by:'00000000-0000-4000-8000-000000000099',updated_by:'00000000-0000-4000-8000-000000000098',
    created_at:'2020-01-01T00:00:00Z',updated_at:'2020-01-02T00:00:00Z'
  };
  const prepared=service.validateBackupPayload({competitions:[source]});
  assert.deepEqual(JSON.parse(JSON.stringify(prepared)),[{
    competition_name:'Restore Cup',competition_date:'2026-10-01',venue:null,organizer:null,
    chief_judge:null,course_designer:null,status:'Open',notes:null
  }]);
  const summary=await service.restoreBackup({competitions:[source]});
  assert.deepEqual({...summary},{module:'showOffice',total:1,imported:1,duplicates:0,invalid:0});
  assert.equal(rpcCall.fn,'cce_restore_show_office_competitions');
  assert.deepEqual(JSON.parse(JSON.stringify(rpcCall.payload.p_competitions)),JSON.parse(JSON.stringify(prepared)));
  assert.throws(()=>service.validateBackupPayload({competitions:[{competition_name:'Bad',competition_date:'2026-10-01',status:'Archived'}]}),/Competition 1:.*status/i);
  assert.throws(()=>service.validateBackupPayload({competitions:[{competition_name:7,competition_date:'2026-10-01'}]}),/competition_name must be text/i);
  assert.throws(()=>service.validateBackupPayload({}),/competitions array/i);
});

test('backup restore planning supports legacy backups and optional module payloads',async()=>{
  const posts=[];
  let restored=null;
  const runtime=backupRestoreRuntime({
    providers:{showOffice:{
      validate:payload=>{
        if(!Array.isArray(payload?.competitions))throw new Error('invalid Show Office payload');
        return payload.competitions.map(row=>({competition_name:String(row.competition_name)}));
      },
      restore:async prepared=>{
        restored=prepared;
        return {module:'showOffice',total:prepared.length,imported:prepared.length,duplicates:0,invalid:0};
      }
    }},
    post:async(table,row,options)=>{posts.push({table,row,options});return [{id:1,...row}];}
  });

  const legacyPlan=runtime.plan({version:'4.8.4',income:[{id:44,customer_name:'Legacy rider'}],horses:[]});
  assert.deepEqual([...legacyPlan.tables],['income','horses']);
  assert.equal(legacyPlan.modules.length,0);
  const legacyResult=await runtime.execute(legacyPlan);
  assert.equal(legacyResult.legacy.imported,1);
  assert.equal(legacyResult.legacy.failed,0);
  assert.deepEqual(JSON.parse(JSON.stringify(posts)),[
    {table:'income',row:{customer_name:'Legacy rider'},options:{skipAudit:true,keepId:false}}
  ]);

  const missingModulePlan=runtime.plan({version:'4.9.0',income:[],modules:{}});
  assert.equal(missingModulePlan.modules.length,0);
  await runtime.execute(missingModulePlan);

  const currentPlan=runtime.plan({version:'4.9.0',modules:{showOffice:{competitions:[{competition_name:'Current Cup'}]}}});
  assert.equal(currentPlan.tables.length,0);
  assert.equal(currentPlan.modules.length,1);
  const currentResult=await runtime.execute(currentPlan);
  assert.deepEqual(restored,[{competition_name:'Current Cup'}]);
  assert.equal(currentResult.modules[0].imported,1);
  assert.throws(()=>runtime.plan({income:[],modules:{showOffice:{competitions:'invalid'}}}),/invalid Show Office payload/);

  const failingLegacyRuntime=backupRestoreRuntime({post:async()=>{throw new Error('legacy row rejected');}});
  const failingLegacyResult=await failingLegacyRuntime.execute(
    failingLegacyRuntime.plan({income:[{id:9,customer_name:'Rejected legacy row'}]})
  );
  assert.equal(failingLegacyResult.legacy.failed,1);
  assert.equal(failingLegacyResult.legacy.imported,0);
  assert.equal(failingLegacyResult.modules.length,0);
});

test('legacy restore skips rows whose id already exists, so running it twice (or on a live database) never duplicates',async()=>{
  const db={expenses:[1,2,3]};
  const posts=[];
  const runtime=backupRestoreRuntime({
    getAll:async table=>(db[table]||[]).map(id=>({id})),
    post:async(table,row,options)=>{
      posts.push({table,row,options});
      const id=options.keepId?row.id:100+posts.length;
      db[table].push(id);
      return [{...row,id}];
    }
  });
  const backup={expenses:[{id:1,paid_bd:5},{id:2,paid_bd:6},{id:3,paid_bd:7}]};
  const first=await runtime.execute(runtime.plan(backup));
  assert.equal(first.legacy.imported,0);
  assert.equal(first.legacy.duplicates,3);
  assert.equal(posts.length,0);

  // A record deleted after the backup is restored with its original id, so a
  // second restore of the same file recognizes and skips it.
  db.expenses=[1,3];
  const second=await runtime.execute(runtime.plan(backup));
  assert.equal(second.legacy.imported,1);
  assert.equal(second.legacy.duplicates,2);
  assert.equal(posts[0].row.id,2);
  assert.equal(posts[0].options.keepId,true);
  const third=await runtime.execute(runtime.plan(backup));
  assert.equal(third.legacy.imported,0);
  assert.equal(third.legacy.duplicates,3);

  // An id above the table's current max is dropped so it can't collide with
  // ids the sequence hands out later; duplicate ids inside one file are skipped.
  const high=await runtime.execute(runtime.plan({expenses:[{id:999,paid_bd:1},{id:999,paid_bd:1}]}));
  assert.equal(high.legacy.imported,1);
  assert.equal(high.legacy.duplicates,1);
  assert.equal(posts.at(-1).row.id,undefined);
  assert.equal(posts.at(-1).options.keepId,false);

  const unreadable=backupRestoreRuntime({getAll:async()=>{throw new Error('permission denied');},post:async()=>{throw new Error('must not post');}});
  const blocked=await unreadable.execute(unreadable.plan({expenses:[{id:1},{id:2}]}));
  assert.equal(blocked.legacy.failed,2);
  assert.equal(blocked.legacy.imported,0);
});

test('a second restore cannot start while one is running',()=>{
  const core=reportsTools();
  const guard=functionBlock(core,'restoreBackupFile','runRestoreBackupFile');
  assert.match(guard,/if\(restoreInProgress\)\{alert\('A restore is already running/);
  assert.match(guard,/restoreInProgress=true;/);
  assert.match(guard,/input\.disabled=true/);
  assert.match(guard,/finally\{restoreInProgress=false;/);
  assert.match(core,/let restoreInProgress=false;/);
});

test('the current JSON backup format restores Show Office through the registered provider',async()=>{
  let rpcCall=null;
  const context={
    Intl,Date,Object,Array,String,Number,Error,
    console:{warn(){}},
    sbPost:async()=>[],
    sbGetAll:async()=>[],
    sbRpc:async(fn,payload)=>{
      rpcCall={fn,payload};
      return {module:'showOffice',total:1,imported:1,duplicates:0,invalid:0,entities:{
        competitions:{total:1,imported:1,duplicates:0,invalid:0},
        classes:{total:0,imported:0,duplicates:0,invalid:0},
        riders:{total:0,imported:0,duplicates:0,invalid:0},
        horses:{total:0,imported:0,duplicates:0,invalid:0},
        stables:{total:0,imported:0,duplicates:0,invalid:0},
        entries:{total:0,imported:0,duplicates:0,invalid:0},
        judging:{total:0,imported:0,duplicates:0,invalid:0},
        scores:{total:0,imported:0,duplicates:0,invalid:0}
      }};
    }
  };
  context.window=context;
  context.CCE={};
  vm.runInNewContext(read('src/services/backup-runtime.js'),context,{filename:'backup-runtime.js'});
  vm.runInNewContext(read('src/modules/show-office/competition-service.js'),context,{filename:'competition-service.js'});
  vm.runInNewContext(read('src/modules/show-office/class-service.js'),context,{filename:'class-service.js'});
  vm.runInNewContext(read('src/modules/show-office/entry-service.js'),context,{filename:'entry-service.js'});
  vm.runInNewContext(read('src/modules/show-office/judging-service.js'),context,{filename:'judging-service.js'});
  vm.runInNewContext(read('src/modules/show-office/show-office-module-service.js'),context,{filename:'show-office-module-service.js'});
  const restorePlan=context.CCE.backupRestore.plan({
    app:'Country Club Equestrian',version:'4.9.1',income:[],
    modules:{showOffice:{competitions:[{
      id:71,competition_name:' Backup Format Cup ',competition_date:'2026-11-01',status:'Draft',
      created_by:'00000000-0000-4000-8000-000000000071',updated_by:'00000000-0000-4000-8000-000000000072'
    }]}}
  });
  const result=await context.CCE.backupRestore.execute(restorePlan);
  assert.equal(result.modules[0].imported,1);
  assert.equal(result.modules[0].entities.classes.total,0);
  assert.equal(rpcCall.fn,'cce_restore_show_office_module');
  assert.deepEqual(JSON.parse(JSON.stringify(rpcCall.payload)),{
    p_payload:{
      competitions:[{
        competition_name:'Backup Format Cup',competition_date:'2026-11-01',venue:null,organizer:null,
        chief_judge:null,course_designer:null,status:'Draft',notes:null
      }],
      classes:[],riders:[],horses:[],stables:[],entries:[],judging:[],scores:[]
    }
  });
});

test('Supabase audit helpers accept module-owned before snapshots',()=>{
  const runtime=read('src/services/supabase-runtime.js');
  for(const name of ['sbPatch','sbDel']){
    const end=name==='sbPatch'?'sbDel':'// Horse-health domain';
    const start=runtime.indexOf(`async function ${name}`);
    const finish=runtime.indexOf(end,start+1);
    const block=runtime.slice(start,finish);
    assert.match(block,/Object\.prototype\.hasOwnProperty\.call\(opts,'before'\)/);
  }
});

test('all local entry-point assets exist',()=>{
  const html=read('index.html');
  const refs=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(match=>match[1]);
  const local=refs.filter(ref=>!ref.startsWith('http')&&!ref.startsWith('data:')&&!ref.startsWith('#'));
  for(const ref of local){
    const clean=ref.split('?')[0].replace(/^\.\//,'');
    assert.ok(fs.existsSync(path.join(root,clean)),`missing local asset ${clean}`);
  }
  for(const entry of ['book/index.html','stable/index.html','instructor/index.html']){
    assert.ok(fs.existsSync(path.join(root,entry)),`missing entry point ${entry}`);
  }
});

test('paid expenses cannot create a plan and metadata edits preserve Paid BD',()=>{
  const core=read('app-core.js');
  const cell=functionBlock(core,'expenseInstallmentsCell','bahrainDateISO');
  assert.match(cell,/isPaidRow\(r\)/);
  assert.match(cell,/No plan needed/);
  const save=functionBlock(core,'saveExpenseMetaPatch','addExpenseInstallment');
  assert.doesNotMatch(save,/else if\(cleanInstallments\.length\)/);
  const add=functionBlock(core,'addExpenseInstallment','payExpenseInstallment');
  assert.match(add,/isPaidRow\(r\)\|\|!hasRemaining\(r\)/);
  assert.match(add,/openingPaidInstallment\(r,r\.paid_bd\)/);
  assert.match(add,/cannot exceed expense remaining/);
  assert.match(core,/paidValue=hasPlan\?Math\.max\(plan\.paid,moneyNum\(r\.paid_bd\)\)/);
});

test('training cash is split 50/50 without changing gross paid or remaining',()=>{
  const core=read('app-core.js');
  const start=core.indexOf('const isTrainingIncome=');
  const end=core.indexOf('const calcIncomePending=',start);
  assert.ok(start>=0&&end>start,'missing training accounting helpers');
  const context={Math};
  context.moneyNum=value=>Number.parseFloat(value)||0;
  context.normalizeActivityCategory=value=>String(value||'').trim()||'Others';
  vm.runInNewContext(`${core.slice(start,end)};this.accounting={isTrainingIncome,trainingSplitEnabled,incomeStableShare,incomeInstructorShare,calcGrossIncomeReceived,calcIncomeReceived,calcInstructorShares};`,context);
  const paidPackage={activity:'Lesson',amount_bd:70,paid_bd:70};
  assert.equal(context.accounting.calcGrossIncomeReceived([paidPackage]),70);
  assert.equal(context.accounting.incomeStableShare(paidPackage),35);
  assert.equal(context.accounting.incomeInstructorShare(paidPackage),35);
  assert.equal(paidPackage.amount_bd-paidPackage.paid_bd,0);
  const partial={activity:'Lesson',amount_bd:70,paid_bd:20};
  assert.equal(context.accounting.incomeStableShare(partial),10);
  assert.equal(context.accounting.incomeInstructorShare(partial),10);
  assert.equal(partial.amount_bd-partial.paid_bd,50);
  const legacy={activity:'Lesson',amount_bd:5,paid_bd:5,training_split_enabled:false};
  assert.equal(context.accounting.incomeStableShare(legacy),5);
  assert.equal(context.accounting.incomeInstructorShare(legacy),0);
  assert.equal(context.accounting.incomeStableShare({activity:'Hack',paid_bd:70}),70);
});

test('training payment and schedule forms require a linked active instructor',()=>{
  const core=read('app-core.js');
  const payment=functionBlock(core,'openTrainingPaymentModal','confirmTrainingPayment');
  assert.match(payment,/training-payment-instructor/);
  assert.match(payment,/Stable.*splitStableHalf/s);
  assert.match(payment,/Instructor.*splitStableHalf/s);
  const confirm=functionBlock(core,'confirmTrainingPayment','markPaid');
  assert.match(confirm,/instructor_id:trainer\.id/);
  assert.match(confirm,/paid_bd:finalAmount/);
  const add=functionBlock(core,'openAddSchedule','syncScheduleInstructorField');
  assert.match(add,/<select id="sc-instructor-id">/);
  assert.doesNotMatch(add,/id="sc-instructor"/);
  const save=functionBlock(core,'saveSchedule','openEditSchedule');
  assert.match(save,/Select an instructor for this training session/);
  assert.match(save,/instructor_id:trainer\?\.id\|\|null/);
  const update=functionBlock(core,'updateSchedule','markSchedDone');
  assert.match(update,/instructor_id:trainer\?\.id\|\|null/);
  assert.match(read('member-portal.js'),/cce_instructor_directory/);
});

test('training packages materialize into filtered instructor schedules',()=>{
  const core=read('app-core.js');
  const html=read('index.html');
  const sql=read('supabase/migrations/20260719_training_booking_schedule_v482.sql');
  assert.match(core,/cce_schedule_training_booking/);
  assert.match(core,/openScheduleTrainingBooking/);
  assert.match(core,/let schedStatus='scheduled'/);
  assert.match(core,/let instrStatus = 'scheduled'/);
  assert.match(core,/paymentStatus:r\.status\|\|''/);
  assert.match(html,/id="schedStatusScheduled"/);
  assert.match(html,/id="schedStatusDone"/);
  assert.match(html,/id="instrStatusScheduled"/);
  assert.match(html,/id="instrStatusDone"/);
  assert.match(sql,/schedule_booking_slot_uidx/i);
  assert.match(sql,/booking_slot_index/i);
  assert.match(sql,/where s\.booking_request_id is null/i);
  assert.match(sql,/update public\.income\s+set instructor_id=/i);
  assert.doesNotMatch(sql,/set\s+(amount_bd|paid_bd)\s*=/i);
  assert.match(sql,/Finance guard failed: amount_bd or paid_bd changed/);
});

test('v4.8 migration derives shares and protects instructor assignments',()=>{
  const sql=read('supabase/migrations/20260719_training_revenue_instructor_v480.sql');
  assert.match(sql,/generated always as/i);
  assert.match(sql,/round\(coalesce\(paid_bd,0\)::numeric\/2,3\)/i);
  assert.match(sql,/income_training_instructor_required/i);
  assert.match(sql,/schedule_training_instructor_required/i);
  assert.match(sql,/cce_validate_training_income_instructor/i);
  assert.match(sql,/cce_validate_schedule_instructor/i);
  assert.match(sql,/cce_instructor_directory/i);
  assert.match(sql,/cce_v480_finance_guard/i);
  assert.match(sql,/s\.instructor_id=v_instructor_id/i);
});

test('v4.8.1 preserves historical lessons and enables only explicit new splits',()=>{
  const sql=read('supabase/migrations/20260719_training_split_cutover_v481.sql');
  assert.match(sql,/training_split_enabled boolean not null default false/i);
  assert.match(sql,/income_prepare_training_split/i);
  assert.match(sql,/when training_split_enabled/i);
  assert.match(sql,/recorded training split cannot be disabled/i);
  assert.match(sql,/cce_v481_finance_guard/i);
  const core=read('app-core.js');
  assert.match(core,/Legacy — preserved/);
  assert.match(core,/training_split_enabled:splitEnabled/);
});

test('recent dashboard activity combines income and expenses by latest operation',()=>{
  const core=read('app-core.js');
  const context={Date,Math,Number,readAuditLog:()=>[
    {ts:'2026-07-14T08:02:00Z',table_name:'expenses',record_id:'1',action:'create'},
    {ts:'2026-07-14T08:01:00Z',table_name:'income',record_id:'99',action:'create'}
  ]};
  vm.runInNewContext(functionBlock(core,'recentFinancialActivityRows','recentFinancialActivityHTML'),context);
  const rows=context.recentFinancialActivityRows(
    [{id:99,date:'2026-07-14',customer_name:'Income'}],
    [{id:1,date:'2026-07-14',supplier:'Expense'}],
    10
  );
  assert.equal(rows.length,2);
  assert.equal(rows[0].kind,'Expense');
  const crossDevice=context.recentFinancialActivityRows(
    [{id:99,date:'2026-07-14',updated_at:'2026-07-14T09:00:00Z',customer_name:'Income'}],
    [{id:1,date:'2026-07-14',updated_at:'2026-07-14T08:30:00Z',supplier:'Expense'}],
    10
  );
  assert.equal(crossDevice[0].kind,'Income');
  assert.match(read('index.html'),/Recent Financial Activity \(Last 10\)/);
});

test('recent dashboard activity sorts by the record date, newest first, even when an older-dated row was edited more recently',()=>{
  const core=read('app-core.js');
  const context={Date,Math,Number,readAuditLog:()=>[
    {ts:'2026-10-01T18:00:00Z',table_name:'income',record_id:'1',action:'update'}
  ]};
  vm.runInNewContext(functionBlock(core,'recentFinancialActivityRows','recentFinancialActivityHTML'),context);
  const rows=context.recentFinancialActivityRows(
    [
      {id:1,date:'2026-09-19',customer_name:'Older but recently touched'},
      {id:2,date:'2026-10-01',customer_name:'Newer, untouched'}
    ],
    [],
    10
  );
  assert.equal(rows[0].row.id,2);
  assert.equal(rows[1].row.id,1);
});

test('Bahrain date boundaries and reminder windows are deterministic',()=>{
  const core=read('app-core.js');
  const context={Intl,Date};
  vm.runInNewContext(functionBlock(core,'bahrainDateISO','todayISOForInstallment'),context);
  assert.equal(context.bahrainDateISO(new Date('2026-07-13T22:30:00.000Z')),'2026-07-14');
  const reminders=functionBlock(core,'checkSessionReminders','sendBrowserPush');
  assert.match(reminders,/if\(diff<=36e5\)\{[\s\S]*\}\s*else if\(diff<=864e5/);
});

test('vaccinations: a follow-up dose is scheduled N days after a recorded dose and shows as a pending reminder',()=>{
  const health=healthService();
  assert.equal(health.followUpDate('2026-11-09',21),'2026-11-30');
  assert.equal(health.followUpDate('2026-12-20',21),'2027-01-10');
  assert.equal(health.followUpDate('2028-02-08',21),'2028-02-29');
  for(const bad of [0,-3,2.5,NaN,'x'])assert.equal(health.followUpDate('2026-11-09',bad),null);
  assert.equal(health.followUpDate('',21),null);
  const next=health.followUpDose({horse_id:8,title:'Vaccination — dose 1',event_date:'2026-11-09',veterinarian:'Dr A'},21,'Vaccination — dose 2');
  assert.equal(next.horse_id,8);
  assert.equal(next.event_scope,'vaccination');
  assert.equal(next.event_type,'Vaccination');
  assert.equal(next.status,'Pending');
  assert.equal(next.due_date,'2026-11-30');
  assert.equal(next.event_date,'2026-11-30');
  assert.equal(next.title,'Vaccination — dose 2');
  assert.equal(next.veterinarian,'Dr A');
  assert.equal(health.followUpDose({horse_id:8,title:'Flu',event_date:'2026-11-09'},28).title,'Flu — next dose');
  assert.equal(health.followUpDose({horse_id:8,title:'Flu',event_date:'2026-11-09'},0),null);
  const derived=health.vaccines([{id:1,...next}],8);
  assert.equal(derived.length,1);
  assert.equal(derived[0].administered_date,null);
  assert.equal(derived[0].due_date,'2026-11-30');

  const ui=read('horse-health.js');
  assert.match(ui,/id="vx-next-days"/);
  assert.match(functionBlock(ui,'saveVaccine','openNextDose'),/followUpDose\(dose,Number\(nextDays\)[\s\S]*createEvent\(dose\);if\(next\)await CCE\.health\.createEvent\(next\)/);
  assert.match(functionBlock(ui,'saveNextDose','completeVaccine'),/followUpDose\([\s\S]*createEvent\(next\)/);
  assert.match(read('src/modules/horses/profile/vaccinations-panel.js'),/openNextDose\(\$\{v\.id\},\$\{h\.id\}\)/);
  const notif=functionBlock(read('app-core.js'),'buildNotifMessages','sendAllNotifications');
  assert.match(notif,/e\.event_scope==='vaccination'[\s\S]*Overdue dose/);
});

test('movement log: timeline merge, filters, concern detection and vet follow-up tasks',()=>{
  const context={window:{},console,setTimeout,currentLang:'en',bahrainDateISO:()=>'2026-11-16'};
  context.window=context;
  vm.runInNewContext(read('src/modules/health/movement-log.js'),context,{filename:'movement-log.js'});
  const mv=context.CCE.movement._test;
  const plain=v=>JSON.parse(JSON.stringify(v));
  const logs=[
    {id:1,horse_id:4,observed_on:'2026-11-10',severity:'mild',limbs:['LF'],symptoms:['lameness'],created_at:'2026-11-10T08:00:00Z'},
    {id:2,horse_id:5,observed_on:'2026-11-14',severity:'none',limbs:[],symptoms:['stumbling'],created_at:'2026-11-14T08:00:00Z'},
    {id:3,horse_id:4,observed_on:'2026-11-14',severity:'severe',limbs:['RH','LH'],symptoms:['lameness','swelling'],onset:'after_ride',notes:'Hot fetlock',created_at:'2026-11-14T09:00:00Z'}
  ];
  const checks=[
    {id:7,horse_id:4,check_date:'2026-11-15',phase:'pre',items:{movement:'ok',legs:'ok',hooves:'ok',back:'ok',tack:'ok'},cleared:true,created_at:'2026-11-15T07:00:00Z'},
    {id:8,horse_id:5,check_date:'2026-11-12',phase:'post',items:{movement:'ok',legs:'concern',back:'ok',recovery:'ok'},cleared:false,decision:'monitor',created_at:'2026-11-12T10:00:00Z'}
  ];
  const all=mv.mergeTimeline(logs,checks);
  assert.deepEqual(plain(all.map(r=>r.kind+r.id)),['check7','log3','log2','check8','log1']);
  assert.deepEqual(plain(mv.filterTimeline(all,{horseId:4}).map(r=>r.id)),[7,3,1]);
  assert.deepEqual(plain(mv.filterTimeline(all,{from:'2026-11-12',to:'2026-11-14'}).map(r=>r.kind+r.id)),['log3','log2','check8']);
  assert.deepEqual(plain(mv.filterTimeline(all,{type:'checks'}).map(r=>r.id)),[7,8]);
  assert.deepEqual(plain(mv.filterTimeline(all,{type:'concerns'}).map(r=>r.kind+r.id)),['log3','check8','log1']);
  assert.deepEqual(plain(mv.filterTimeline(all,{symptom:'lameness'}).map(r=>r.id)),[3,1]);
  assert.deepEqual(plain(mv.filterTimeline(all,{severity:'severe'}).map(r=>r.id)),[3]);
  assert.equal(mv.checkConcerns(checks[1].items),1);
  const task=mv.careTaskForLog(logs[2],'Blaze');
  assert.equal(task.event_scope,'care');
  assert.equal(task.event_type,'Veterinary Visit');
  assert.equal(task.status,'Pending');
  assert.equal(task.priority,'Urgent');
  assert.equal(task.severity,'High');
  assert.equal(task.due_date,'2026-11-14');
  assert.equal(task.source_table,'horse_movement_logs');
  assert.equal(task.source_id,3);
  assert.match(task.title,/^Vet check — Blaze: RH\/LH · Lameness, Swelling$/);
  assert.match(task.notes,/Onset: After riding[\s\S]*Hot fetlock/);
  assert.equal(mv.careTaskForLog({...logs[0],severity:'moderate'},'Tameem').priority,'High');
  const checkTask=mv.careTaskForCheck({...checks[1],decision:'vet'},'Badal');
  assert.equal(checkTask.source_table,'horse_ride_checks');
  assert.match(checkTask.title,/Post-ride check/);
  assert.match(checkTask.notes,/Legs cool/);
  for(const lang of ['en','ar']){
    const t=mv.STRINGS[lang];
    for(const phase of ['pre','post'])mv.CHECK_ITEMS[phase].forEach(k=>assert.ok(t.items[phase][k],`${lang} ${phase}.${k}`));
  }
});

test('movement log is wired into the dashboard, horse profile, trainer and staff portals',()=>{
  const html=read('index.html');
  const core=read('app-core.js');
  const portal=read('member-portal.js');
  assert.match(html,/id="nav-movement" onclick="showDashPage\('movement',this\)"/);
  assert.match(html,/id="page-movement"[\s\S]*?id="movementBoard"/);
  assert.match(html,/src\/modules\/health\/movement-log\.js\?v=/);
  assert.match(html,/src\/modules\/health\/movement-log\.css\?v=/);
  assert.ok(html.indexOf('profile-shell.js')<html.indexOf('movement-log.js'));
  assert.match(html,/id="instrMovementBoard"/);
  assert.match(html,/id="staffMovementBoard"/);
  assert.match(core,/horses:\['horses','health','movement','farrier','breeding','bran'\]/);
  assert.match(core,/if\(id==='movement'&&window\.CCE&&CCE\.movement\) CCE\.movement\.open/);
  assert.match(core,/CCE\.movement\.sessionButtons\(s\)/);
  assert.match(functionBlock(core,'applyLanguage','updateHeaderLanguage'),/CCE\.movement\.render\(\)/);
  assert.match(portal,/movement: \['horse_movement\.view', 'horse_events\.view'\]/);
  assert.match(portal,/CCE\.movement\.loadSessionChecks/);
  assert.match(portal,/openPortalMovementBoard\('staff'\)/);
  assert.match(portal,/openPortalMovementBoard\('instr'\)/);
  assert.match(read('src/modules/horses/profile/profile-shell.js'),/\['movement','Movement'\]/);
});

test('all app assets use the v4.78.4 cache key',()=>{
  const html=read('index.html');
  assert.ok(!html.includes('20260714-465'));
  assert.ok(!html.includes('20261017-4313'));
  assert.ok(!html.includes('20261109-4350'));
  assert.ok(!html.includes('20261110-4360'));
  assert.ok(!html.includes('20261113-4370'));
  assert.ok(!html.includes('20261116-4380'));
  assert.ok(!html.includes('20261118-4392'));
  assert.ok(!html.includes('20261118-4393'));
  assert.ok(!html.includes('20261119-4400'));
  assert.ok(!html.includes('20261119-4410'));
  assert.ok((html.match(/20270101-4784/g)||[]).length>=20);
  assert.match(read('app-bootstrap.js'),/stableos-20270101-4784/);
  assert.match(read('app-core.js'),/sw\.js\?v=20270101-4784/);
  assert.equal(read('VERSION.txt').trim(),'4.78.4');
});

test('one theme file holds the brand colours and the app is light only',()=>{
  const html=read('index.html');
  const theme=read('src/styles/theme.css');
  // theme.css loads after every other stylesheet (only the phone layout, unify.css, forms.css and the scoped public home, which use its tokens, follow it)
  const links=[...html.matchAll(/<link href="([^"]+\.css)[^"]*"/g)].map(m=>m[1]);
  assert.deepEqual(links.slice(-5),['src/styles/theme.css','src/styles/phone-layout.css','src/styles/unify.css','src/styles/forms.css','src/components/public-home/public-home.css']);
  assert.match(html,/name="color-scheme"/);
  assert.match(theme,/--navy:#1E2B4A/);
  assert.match(theme,/--gold:#C9A24C/);
  // dark mode was removed by request (v4.50.0): no stylesheet follows the device's dark setting
  assert.match(html,/<meta content="light" name="color-scheme"\/>/);
  for(const f of ['src/styles/theme.css','src/styles/phone-layout.css']) assert.ok(!/prefers-color-scheme:dark/.test(read(f)),f+' still has a dark block');
  // the old off-brand navy/gold literals are gone from the stylesheets
  for(const f of ['app-core.css','member-portal.css','src/modules/paddocks/paddock-board.css','src/modules/feed/bran-stock.css','src/modules/health/movement-log.css']){
    const css=read(f);
    assert.ok(!/#1A2744/i.test(css),f+' still has #1A2744');
    assert.ok(!/#C8923A/i.test(css),f+' still has #C8923A');
  }
});

test('phone layout: bottom tab bar, pill sub-tabs, Arabic menu names and finance summary',()=>{
  const html=read('index.html');
  const core=read('app-core.js');
  const css=read('src/styles/phone-layout.css');
  // every section and sub-tab label is translatable
  for(const g of ['finance','operations','horses','showoffice','management']){
    assert.match(html,new RegExp('data-i18n="grp_'+g+'"'));
    assert.match(core,new RegExp('grp_'+g+":'"));
  }
  const subs=[...html.matchAll(/data-i18n="(nav_[a-z_]+)"/g)].map(m=>m[1]);
  assert.equal(subs.length,26);
  for(const k of subs) assert.equal((core.match(new RegExp('\\b'+k+":'",'g'))||[]).length,2,k+' needs en + ar');
  assert.match(core,/grp_finance:'المالية'/);
  // language switch in the workspace header
  assert.match(html,/id="langBtn" onclick="togglePublicLanguage\(\)"/);
  // finance summary card
  assert.match(html,/<div class="dash-hero" id="dashHero"><\/div>/);
  assert.match(core,/function renderDashHero\(d\)/);
  assert.match(core,/renderDashHero\(\{[^}]*full:canSeeFinancialSummary,cmp:dashComparison\(p\)\}\)/);
  // the bottom bar stays under modals (overlay z-index 500)
  assert.match(css,/#dashGroupNav\.nav-groups\{[^}]*position:fixed!important[^}]*z-index:95!important/);
  assert.match(css,/@media \(max-width:700px\)/);
});

test('v4.50.0 finance summary compares like-for-like, "This month" button, and quick phone fixes',()=>{
  const core=read('app-core.js')+reportsTools();
  const html=read('index.html');
  // v4.56.0: the summary opens on All Years / All Months; the button jumps to this month
  const pop=functionBlock(core,'populateDashPeriodFilters','resetDashPeriod');
  assert.doesNotMatch(pop,/cceDashPeriodSet|currentMonthKey/);
  assert.match(functionBlock(core,'resetDashPeriod','dashComparison'),/if\(y\)y\.value=now\.slice\(0,4\); if\(m\)m\.value=now\.slice\(5,7\)/);
  assert.match(html,/onclick="resetDashPeriod\(\)"[^>]*data-i18n="dashThisMonth">This month<\/button>/);
  // a running month is compared with the same days of the previous month
  assert.match(core,/function periodStatsForMonth\(k,maxDay=null\)/);
  assert.match(core,/prev=periodStatsForMonth\(prevK,today\)/);
  assert.match(core,/const prev=periodStatsForMonth\(prevK,day\)/);
  // Net Overdue and the tiles the summary card already shows are gone
  const dash=functionBlock(core,'buildDash','renderDashHero');
  for(const gone of ["l:'Net Overdue'","l:'Net Profit'","l:'Pending Income'","l:'Unpaid Expenses'","l:'Stable Revenue'","l:'Total Expenses'"]) assert.ok(!dash.includes(gone),gone);
  assert.match(dash,/\.slice\(-6\);/);
  // install hint is remembered on the device, Tools no longer asks to enable RLS
  assert.match(core,/localStorage\.setItem\('iosDismissed', '1'\)/);
  assert.ok(!core.includes('Enable RLS using the SQL file'));
  // long health text wraps instead of widening the page; paddock day picker stays on one row
  const mp=read('member-portal.css');
  assert.match(mp,/\.health-layout\{grid-template-columns:minmax\(0,1fr\)\}/);
  assert.match(mp,/\.stable-horse-card\{grid-template-columns:minmax\(0,1fr\)\}/);
  assert.match(read('src/modules/paddocks/paddock-board.css'),/\.app-page \.pd-day>input\[type="date"\]\{display:inline-block!important/);
});

test('v4.51.0 finance tables read as cards on phones without changing the desktop table',()=>{
  const html=read('index.html');
  const js=read('src/components/table-cards/table-cards.js');
  const css=read('src/components/table-cards/table-cards.css');
  assert.match(html,/<script src="src\/components\/table-cards\/table-cards\.js\?v=20270101-4784"><\/script>/);
  assert.match(html,/<link href="src\/components\/table-cards\/table-cards\.css\?v=20270101-4784" rel="stylesheet"\/>/);
  for(const id of ['incTable','expTable','overdueList','receiptsTable','bookTable']) assert.match(js,new RegExp(id+':'));
  // overdue cards lead with what is still owed
  assert.match(js,/overdueList: \['Remaining'/);
  // every cell carries its column name and a role
  assert.match(js,/td\.setAttribute\('data-label', heads\[i\] \|\| ''\)/);
  assert.match(js,/new MutationObserver/);
  // card layout only on phones; the header row is hidden there and labels come from data-label
  assert.match(css,/^@media \(max-width:700px\)\{/m);
  assert.match(css,/table\.tc-table>thead\{display:none!important\}/);
  assert.match(css,/content:attr\(data-label\)/);
});

test('v4.52.0 bell groups reminders by kind, counts only urgent items, and skips reminders already scheduled',()=>{
  const core=read('app-core.js');
  const alerts=functionBlock(core,'buildAlerts','groupAlerts');
  // an open health event of the same type replaces the "last date + interval" reminder
  assert.match(alerts,/FIELD_EVENT=\{farrier_date:'Farrier',deworm_date:'Deworming',vaccine_date:'Vaccination',teeth_date:'Dental'\}/);
  assert.match(alerts,/if\(scheduled\.has\(String\(h\.id\)\+'\|'\+FIELD_EVENT\[field\]\)\)return;/);
  // the number counts red and blue only
  assert.match(alerts,/alerts\.filter\(a=>a\.type==='red'\|\|a\.type==='blue'\)/);
  assert.match(alerts,/groupAlerts\(alerts,summaryLines\)/);
  // grouping: one line per kind with the horse count, most overdue first, red first
  const group=functionBlock(core,'groupAlerts','handleAlertClick');
  const context={};
  vm.runInNewContext(group+';this.groupAlerts=groupAlerts;',context);
  const list=[
    {type:'amber',group:'Deworming overdue',horse:'A',days:100,title:'x'},
    {type:'red',group:'Farrier overdue',horse:'B',days:40,title:'x'},
    {type:'red',group:'Farrier overdue',horse:'C',days:90,title:'x'},
    {type:'red',title:'Critical — D'},
  ];
  context.groupAlerts(list,(rows,fmt)=>rows.map(fmt).join('\n'));
  assert.equal(list.length,3);
  assert.equal(list[0].title,'Farrier overdue — 2 horses');
  assert.equal(list[0].desc,'C · 90 days\nB · 40 days');
  assert.equal(list[0].count,2);
  assert.equal(list[1].title,'Critical — D');
  assert.equal(list[2].group,'Deworming overdue');
});

test('v4.52.0 audit log reads the shared audit_logs table, browser copy is only a fallback',()=>{
  const core=read('app-core.js');
  assert.match(core,/sbGet\('audit_logs','select=id,ts,actor,action,table_name,record_id,before_data,after_data&order=ts\.desc&limit=500'\)/);
  assert.match(core,/if\(id==='audit'\) loadServerAudit\(\);/);
  const rows=functionBlock(core,'auditRows','renderAuditLog');
  assert.match(rows,/if\(!auditServerRows\)return local;/);
  assert.match(read('index.html'),/id="auditSourceNote"/);
});

test('Dashboard lives under Finance as its first sub-tab',()=>{
  const html=read('index.html');
  const core=read('app-core.js');
  assert.ok(!html.includes('dash-group-dashboard'));
  assert.match(html,/class="nav-group-btn active" id="dash-group-finance"/);
  assert.match(html,/data-dash-group="finance" id="nav-dashboard"/);
  assert.match(core,/finance:\['dashboard','income','receipts','expenses','overdue','reports'\]/);
  assert.ok(!/\bdashboard:\['dashboard'\]/.test(core));
});

test('Cairo is requested as a weight range so iOS Safari renders bold from the variable font',()=>{
  // Google now serves Cairo as one variable file. Fixed weights (400;600;700;800)
  // produce @font-face rules with single weights that Safari renders at the
  // default instance, so every weight looked regular on iPhone.
  const html=read('index.html');
  const core=read('app-core.js');
  for(const src of [html,core]){
    assert.match(src,/fonts\.googleapis\.com\/css2\?family=Cairo:wght@200\.\.1000&(amp;)?display=swap/);
    assert.doesNotMatch(src,/family=Cairo:wght@400;600;700;800/);
  }
});

test('in the installed Home Screen app on phones, headers stick to the top with a solid colour so iOS 26 has an opaque bar instead of drawing its edge blur',()=>{
  const css=read('src/components/header/header-system.css');
  const start=css.indexOf('@media (display-mode: standalone) and (max-width:700px){');
  assert.ok(start>css.lastIndexOf('@media (max-width:700px){'),'standalone rules must come after the phone rules they override');
  const block=css.slice(start);
  assert.doesNotMatch(block,/\.cce-top-tint/,'the solid strip stays on in the installed app too: the public home has no sticky header');
  assert.doesNotMatch(read('index.html'),/content="black-translucent"/,'the page must start below the status bar, or iOS 26+ blurs its top');
  assert.match(block,/html,body\{overflow-x:clip!important\}/,'overflow-x:hidden on html/body would stop sticky from sticking');
  for(const sel of ['.public-nav','.service-header','#globalHeader','#globalHeader.cce-workspace-header','body.member-authenticated #globalHeader.cce-workspace-header'])assert.ok(block.includes(sel),`standalone rule should cover ${sel}`);
  for(const decl of ['position:sticky!important','top:0!important','backdrop-filter:none!important'])assert.ok(block.includes(decl),`standalone rule should set ${decl}`);
  assert.match(block,/\.public-nav\{background-color:#13213a!important\}/);
  assert.match(block,/\.service-header\{background-color:var\(--cce-header-navy\)!important\}/);
  assert.match(block,/#globalHeader,body\.member-authenticated #globalHeader\.cce-workspace-header\{background-color:var\(--cce-header-navy\)!important\}/);
});

test('a real fixed navy strip at the top makes iOS 26 Safari tint the status-bar area navy, not the cream body colour',()=>{
  const css=read('src/components/header/header-system.css');
  const html=read('index.html');
  // Safari hit-tests the top-centre and only honours a fixed/sticky element
  // with a solid background-color; pseudo-elements and <html> don't count.
  assert.match(html,/<body class="page-home">\n<div aria-hidden="true" class="cce-top-tint"><\/div>/);
  assert.match(css,/\.cce-top-tint\{display:none\}/);
  const block=css.slice(css.indexOf('@supports (-webkit-touch-callout:none){'),css.indexOf('}\n}',css.indexOf('@supports (-webkit-touch-callout:none){')));
  for(const decl of ['display:block','position:fixed','top:0;left:0;right:0','height:max(11px,env(safe-area-inset-top,0px))','background-color:var(--cce-header-navy)','z-index:2147483000']){
    assert.ok(block.includes(decl),`tint strip should set ${decl}`);
  }
  // The strip lies over the page, so headers must start their content below it (v4.76.2).
  assert.match(block,/:root\{--cce-tint-h:max\(11px,env\(safe-area-inset-top,0px\)\)\}/);
  const forms=read('src/styles/forms.css');
  assert.match(forms,/@supports \(-webkit-touch-callout:none\)\{[^@]*#globalHeader#globalHeader[^@]*padding-top:calc\(var\(--cce-tint-h\) \+ 8px/);
  assert.match(forms,/\.ph \.ph-nav\{[^}]*padding-top:calc\(var\(--cce-tint-h\)/);
  assert.doesNotMatch(block,/pointer-events:none/,'Safari skips elements that cannot be hit-tested');
  assert.doesNotMatch(css,/body::before\{|html\{background-color/);
});

test('the ride booking time is picked from the same fixed slots as training, not typed freely',()=>{
  const html=read('index.html');
  const core=read('app-core.js');
  const select=html.slice(html.indexOf('<select id="b-time">'),html.indexOf('</select>',html.indexOf('<select id="b-time">')));
  assert.ok(select.length>0,'b-time should be a <select>');
  assert.doesNotMatch(html,/<input id="b-time"/);
  assert.match(select,/<option value="">— اختر الوقت —<\/option>/);
  const rideSlots=[...select.matchAll(/<option value="(\d\d:\d\d)">/g)].map(m=>m[1]);
  const trainingBlock=functionBlock(core,'buildSessionSlots','submitTraining');
  const trainingSlots=[...trainingBlock.matchAll(/<option value="(\d\d:\d\d)">/g)].map(m=>m[1]);
  assert.equal(rideSlots.length,12);
  assert.deepEqual(rideSlots,trainingSlots);
  assert.match(functionBlock(core,'submitBooking','resetBooking'),/if\(!time\)missing\.push\('time'\)/);
  // navigate('booking') used to call a loadCCHorses() that never existed.
  assert.doesNotMatch(core+read('member-portal.js'),/loadCCHorses/);
});

test('the Shuwar category is renamed to Bran and Sand is a finance category',()=>{
  const html=read('index.html');
  const core=read('app-core.js');
  assert.ok(!html.includes('Shuwar'));
  assert.equal((core.match(/Shuwar/g)||[]).length,1,'only the legacy-name mapping may mention Shuwar');
  const cats=core.match(/const CCE_CATEGORIES=\[([^\]]+)\]/)[1];
  assert.match(cats,/'Bran'/);
  assert.match(cats,/'Hay','Sand','Maintenance'/);
  for(const id of ['inc-activity','incActFilter','exp-cat','expCatFilter']){
    const select=html.match(new RegExp('<select id="'+id+'"[\\s\\S]*?</select>'))[0];
    assert.match(select,/<option>Bran<\/option>/,id);
    assert.match(select,/<option>Sand<\/option>/,id);
  }
  const context={};
  vm.runInNewContext(core.match(/const normalizeActivityCategory=.*;/)[0]+'this.n=normalizeActivityCategory;',context);
  assert.equal(context.n('Shuwar'),'Bran');
  assert.equal(context.n('Sand'),'Sand');
  assert.equal(context.n(''),'Others');
});

test('Full Livery price is 90 BD/mo everywhere it is advertised, and the electronic Livery booking form carries the stable-damage liability clause in both Arabic and English',()=>{
  const html=read('index.html');
  assert.ok(!html.includes('80 BD'));
  assert.match(html,/Full Livery<\/div>\s*<div style="font-size:18px;font-weight:700;color:var\(--gold-ink,#7A5A17\);margin-top:4px">90 BD\/mo/);
  assert.match(html,/publicFactLivery">الإيواء الشهري/);
  assert.match(html,/publicLiveryPrice1">إيواء كامل · شهريًا<\/span><b>90 <span data-i18n="publicCurrency">/);
  assert.match(html,/في حال تسبب الخيل أو صاحبه بأي تلف أو أضرار في مرافق الإسطبل، يتحمل مالك الخيل كامل تكاليف الإصلاح\./);
  assert.match(html,/If the horse or its owner causes any damage to the stable facilities, the horse owner shall bear the full cost of repairs\./);
  const core=read('app-core.js');
  assert.match(functionBlock(core,'submitLivery','resetLivery'),/Full Livery \(90 BD\/mo\)/);
});

test('Edit Horse modal captures Standard Package, Extra Care Add-ons, Feed Selection and Notes per horse, and saveHorse() persists all of them',()=>{
  const core=read('app-core.js');
  const editFn=functionBlock(core,'editHorse','saveHorse');
  ['eh-std-wash','eh-std-feed','eh-std-cleaning','eh-extra-shower','eh-extra-vip-shower','eh-extra-cleaning','eh-extra-outdoor','eh-extra-training','eh-feed-teben','eh-feed-hay','eh-feed-wood','eh-livery-notes'].forEach(id=>{
    assert.ok(editFn.includes(id),`editHorse should render #${id}`);
  });
  const saveFn=functionBlock(core,'saveHorse','editBreeding');
  ['standard_wash','standard_feed','standard_cleaning','extra_shower','extra_vip_shower','extra_cleaning','extra_outdoor_leading','extra_training','feed_teben','feed_hay','feed_wood_shavings','livery_notes'].forEach(field=>{
    assert.ok(saveFn.includes(field),`saveHorse should persist ${field}`);
  });
});

test('liveryIsAC() classifies AC vs Fan livery from livery_type, falling back to the stable_no letter prefix',()=>{
  const core=read('app-core.js');
  const fn=functionBlock(core,'liveryIsAC','liveryPricingRows');
  assert.match(fn,/\/ac\/i\.test\(type\)/);
  assert.match(fn,/\^\[AB\]\/i\.test\(String\(h\.stable_no\|\|''\)\.trim\(\)\)/);
});

test('liveryFixedAddonsTotal() sums only the flat recurring add-ons (shower, VIP shower, cleaning, training), not per-day/per-bundle items',()=>{
  const core=read('app-core.js');
  const fn=functionBlock(core,'liveryFixedAddonsTotal','liverySelectionSummary');
  assert.match(fn,/h\.extra_shower\?LIVERY_ADDON_PRICES\.extra_shower\.price:0/);
  assert.match(fn,/h\.extra_vip_shower\?LIVERY_ADDON_PRICES\.extra_vip_shower\.price:0/);
  assert.match(fn,/h\.extra_cleaning\?LIVERY_ADDON_PRICES\.extra_cleaning\.price:0/);
  assert.match(fn,/h\.extra_training\?LIVERY_ADDON_PRICES\.extra_training\.price:0/);
  assert.doesNotMatch(fn,/extra_outdoor_leading/);
  assert.doesNotMatch(fn,/feed_/);
});

test('liveryStandardSummary() lists only the standard-package components the customer kept (wash/feed/cleaning), or says none were kept',()=>{
  const core=read('app-core.js');
  const fn=functionBlock(core,'liveryStandardSummary','liveryPricingRows');
  assert.match(fn,/h\.standard_wash!==false/);
  assert.match(fn,/h\.standard_feed!==false/);
  assert.match(fn,/h\.standard_cleaning!==false/);
  assert.match(fn,/None \(customer opted out of the standard package\)/);
});

test('liveryPricingRows() shows a combined seasonal fee row for AC stables (same row-count as Fan, so both fit one A4 page) and one flat fee for Fan stables, folding in selected fixed add-ons',()=>{
  const core=read('app-core.js');
  const fn=functionBlock(core,'liveryPricingRows','liveryContractHtml');
  assert.match(fn,/liveryIsAC\(h\)/);
  assert.match(fn,/Seasonal Fee \(Winter \/ Summer/);
  assert.match(fn,/Fan Livery/);
  assert.doesNotMatch(fn,/moneyNum\(h\.livery_bd\)\+moneyNum\(h\.ac_livery_bd\)/);
  assert.match(fn,/Total Monthly \(Winter \/ Summer\).*BD\(moneyNum\(h\.livery_bd\)\+addonsTotal\)\+' \/ '\+BD\(moneyNum\(h\.ac_livery_bd\)\+addonsTotal\)/);
  assert.match(fn,/Total Monthly.*BD\(moneyNum\(h\.livery_bd\)\+addonsTotal\)/);
  assert.match(fn,/Standard Package Included/);
  assert.match(fn,/liveryStandardSummary\(h,'A\/C in summer'\)/);
  assert.match(fn,/liveryStandardSummary\(h\)\)/);
  assert.match(fn,/Extra Care Add-ons/);
  assert.match(fn,/Feed & Bedding/);
  assert.doesNotMatch(fn,/year-round|طوال العام/);
  ['h.livery_bd','h.ac_livery_bd','h.payment','h.start_date','h.livery_notes'].forEach(field=>{
    assert.ok(fn.includes(field),`liveryPricingRows should reference ${field}`);
  });
  const acBranchRows=fn.slice(fn.indexOf('return [',fn.indexOf('liveryIsAC(h)')),fn.indexOf('].join'));
  const fanBranchRows=fn.slice(fn.lastIndexOf('return ['));
  assert.equal((acBranchRows.match(/liveryContractField\(/g)||[]).length,(fanBranchRows.match(/liveryContractField\(/g)||[]).length);
});

test('contractDocumentHtml() is the shared bilingual contract shell: Cairo font, LTR/RTL terms columns, single A4-friendly width',()=>{
  const core=read('app-core.js');
  const fn=functionBlock(core,'contractDocumentHtml','openContractPrintWindow');
  assert.match(fn,/font-family:'Cairo'/);
  assert.match(fn,/\$\{opts\.logoUrl\}/);
  assert.match(fn,/\$\{opts\.contractNo\}/);
  assert.match(fn,/dir="ltr"[\s\S]*?\$\{opts\.termsEnHtml\}/);
  assert.match(fn,/dir="rtl"[\s\S]*?\$\{opts\.termsArHtml\}/);
  assert.match(fn,/\$\{opts\.sigLeft\}/);
  assert.match(fn,/\$\{opts\.sigRight\}/);
  assert.match(fn,/max-width:190mm/);
});

test('openContractPrintWindow() opens a Cairo-fonted, single-A4-page print window for any contract type',()=>{
  const core=read('app-core.js');
  const fn=functionBlock(core,'openContractPrintWindow','liveryContractHtml');
  assert.match(fn,/fonts\.googleapis\.com\/css2\?family=Cairo/);
  assert.match(fn,/@page\{size:A4;margin:9mm\}/);
  assert.match(fn,/window\.print\(\)/);
});

test('Horses page has a Print Livery Contract button that builds a bilingual boarding contract from existing horse fields',()=>{
  const core=read('app-core.js');
  const cardBlock=functionBlock(core,'renderHorses','addHorse');
  assert.match(cardBlock,/title="Print Livery Contract" onclick="printLiveryContract\(\$\{hid\}\)"/);
  const contractHtml=functionBlock(core,'liveryContractHtml','printLiveryContract');
  ['h.owner','h.cpr','h.address','h.contact','h.horse_name','h.stable_no','h.breed','h.color','h.sex'].forEach(field=>{
    assert.ok(contractHtml.includes(field),`liveryContractHtml should reference ${field}`);
  });
  assert.match(contractHtml,/liveryPricingRows\(h\)/);
  assert.match(contractHtml,/عقد إيواء/);
  assert.match(contractHtml,/termsTitleEn:'Terms &amp; Conditions'/);
  assert.match(contractHtml,/logoUrl,contractNo:liveryContractNo\(h\)/);
  assert.doesNotMatch(contractHtml,/Club Representative/);
  assert.match(contractHtml,/Country Club Equestrian \/ نادي الريف للفروسية/);
  assert.match(contractHtml,/First: Stable Services/);
  assert.match(contractHtml,/أولاً: توفير الإيواء والخدمات/);
  assert.match(contractHtml,/If the horse or its owner causes any damage to the stable facilities, the owner shall bear the full cost of repairs\./);
  assert.match(contractHtml,/في حال تسبب الخيل أو صاحبه بأي تلف أو أضرار في مرافق الإسطبل، يتحمل مالك الخيل كامل تكاليف الإصلاح\./);
  const printFn=functionBlock(core,'printLiveryContract','trainingContractNo');
  assert.match(printFn,/horses\.find\(x=>String\(x\.id\)===String\(id\)\)/);
  assert.match(printFn,/new URL\('icons\/logo-transparent\.png',document\.baseURI\)\.href/);
  assert.match(printFn,/openContractPrintWindow\(liveryContractNo\(h\),liveryContractHtml\(h,logoUrl\)\)/);
});

test('printTrainingContract()/printRideContract() are gated by bookings.sensitive.view, fetch protected details via cce_booking_private_details, and build one-A4-page bilingual contracts',()=>{
  const core=read('app-core.js');
  const trainingHtml=functionBlock(core,'trainingContractHtml','printTrainingContract');
  ['safety?.personal_id','safety?.emergency_contact','safety?.health_notes','request.service_name','request.session_slots','request.amount_bd'].forEach(field=>{
    assert.ok(trainingHtml.includes(field),`trainingContractHtml should reference ${field}`);
  });
  assert.match(trainingHtml,/Training Agreement/);
  assert.match(trainingHtml,/١٢\. يجب إبلاغ المدرب عن أي حالة مرضية للمتدرب قبل الحصة التدريبية/);
  assert.match(trainingHtml,/logoUrl,contractNo:trainingContractNo\(request\)/);
  const printTrainingFn=functionBlock(core,'printTrainingContract','rideContractNo');
  assert.match(printTrainingFn,/canUser\('bookings\.sensitive\.view'\)/);
  assert.match(printTrainingFn,/sbRpc\('cce_booking_private_details',\{p_booking_request_id:bookingRequestId\}\)/);
  assert.match(printTrainingFn,/openContractPrintWindow\(trainingContractNo\(request\),trainingContractHtml\(request,safety,logoUrl\)\)/);

  const rideHtml=functionBlock(core,'rideContractHtml','printRideContract');
  ['safety?.personal_id','request.service_name','request.rider_level','request.amount_bd'].forEach(field=>{
    assert.ok(rideHtml.includes(field),`rideContractHtml should reference ${field}`);
  });
  assert.match(rideHtml,/Horse Renting Agreement/);
  assert.match(rideHtml,/veterinary treatment costs/);
  assert.match(rideHtml,/يتحمل المستأجر المسؤولية الكاملة/);
  const printRideFn=functionBlock(core,'printRideContract','buildAlerts');
  assert.match(printRideFn,/canUser\('bookings\.sensitive\.view'\)/);
  assert.match(printRideFn,/sbRpc\('cce_booking_private_details',\{p_booking_request_id:bookingRequestId\}\)/);
  assert.match(printRideFn,/openContractPrintWindow\(rideContractNo\(request\),rideContractHtml\(request,safety,logoUrl\)\)/);
});

test('renderBookings() sorts the Booking Requests table by date, newest first, instead of reversing insertion order',()=>{
  const core=read('app-core.js');
  const fn=functionBlock(core,'renderBookings','updateBookingStatus');
  assert.ok(!/\[\.\.\.data\]\.reverse\(\)/.test(fn),'renderBookings should no longer rely on array-order reversal for sorting');
  assert.match(fn,/bookingDateMs=\(\{income:r,request\}\)=>/);
  assert.match(fn,/Date\.parse\(String\(request\?\.requested_date\|\|r\?\.date\|\|''\)\+'T00:00:00'\)/);
  assert.match(fn,/\[\.\.\.data\]\.sort\(\(a,b\)=>bookingDateMs\(b\)-bookingDateMs\(a\)\)/);
});

test('renderBookings() shows a Print Contract button for training/ride requests, gated by bookings.sensitive.view',()=>{
  const core=read('app-core.js');
  const fn=functionBlock(core,'renderBookings','updateBookingStatus');
  assert.match(fn,/canViewSensitive&&requestType==='training'/);
  assert.match(fn,/onclick="printTrainingContract\('\+request\.id\+'\)"/);
  assert.match(fn,/canViewSensitive&&requestType==='ride'/);
  assert.match(fn,/onclick="printRideContract\('\+request\.id\+'\)"/);
});

test('the public homepage has a fourth "Horse Lease" card linking to a dedicated page-lease booking form',()=>{
  const html=read('index.html');
  assert.match(html,/id="page-lease"/);
  assert.match(html,/publicLeaseTitle/);
  assert.match(html,/onclick="event\.preventDefault\(\);navigate\('lease'\)"/);
  assert.match(html,/id="le-name"/);
  assert.match(html,/id="le-personal-id"/);
  assert.match(html,/id="le-horse"/);
  assert.match(html,/id="le-terms"/);
  assert.match(html,/onclick="submitLease\(\)"/);
  assert.match(html,/onclick="resetLease\(\)"/);
  assert.match(html,/<div id="leaseTermsPanel"/);
  assert.doesNotMatch(html,/LESSOR'S Remedies on Breach/);
  const core=read('app-core.js');
  assert.match(core,/page_lease:'Horse Lease'/);
  assert.match(core,/page_lease:'إيجار طويل الأمد'/);
});

test('submitLease() sends a request_type=lease booking with no date/price fields required, and resetLease() clears the form',()=>{
  const core=read('app-core.js');
  const submitFn=functionBlock(core,'submitLease','resetLease');
  assert.match(submitFn,/p_request_type:'lease',p_service_code:'lease_request'/);
  assert.match(submitFn,/p_personal_id:personalId/);
  assert.match(submitFn,/p_horse_name:horse\|\|null/);
  const resetStart=core.indexOf('function resetLease');
  const resetFn=core.slice(resetStart,core.indexOf('\n}\n',resetStart)+2);
  assert.match(resetFn,/le-name.*le-phone.*le-personal-id.*le-address.*le-horse.*le-notes/);
});

test('lease terms are one condensed English source (sections A-D) shown on the Book a Lease page and in the printed contract',()=>{
  const core=read('app-core.js');
  const dataLine=core.slice(core.indexOf('const LEASE_TERMS='),core.indexOf('\n',core.indexOf('const LEASE_TERMS=')));
  const terms=JSON.parse(dataLine.replace(/^const LEASE_TERMS=/,'').replace(/;$/,''));
  assert.deepEqual(terms.map(s=>s.title.slice(0,2)),['A.','B.','C.','D.']);
  assert.deepEqual(terms.map(s=>s.clauses.length),[6,8,5,6]);
  terms.forEach(section=>section.clauses.forEach((clause,i)=>{
    assert.equal(clause.title.split(' ')[0],section.title[0]+'.'+(i+1),`${clause.title} is numbered in order`);
    assert.ok(clause.body.length&&clause.body.every(p=>p.length>20),`${clause.title} has text`);
  }));
  const flat=JSON.stringify(terms);
  for(const key of ['B.3 Pre-Existing Conditions','B.5 Emergency Treatment','approved riding helmet','30 days’ written notice','partial-month stabling','laws of the Kingdom of Bahrain'])assert.ok(flat.includes(key),`missing ${key}`);
  assert.doesNotMatch(flat,/[\u0600-\u06FF]/,'lease terms are English only');
  assert.ok(flat.length<7000,'terms stay condensed so the contract fits one A4 page');
  assert.doesNotMatch(core,/Shots and checkups are the exclusive responsibility of LESSOR/);
  assert.doesNotMatch(core,/LESSOR'S Remedies on Breach/);

  const context={LEASE_TERMS:terms,esc:v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;'),document:{getElementById:()=>null}};
  vm.runInNewContext(functionBlock(core,'leaseTermsPanelHtml','leaseContractNo').replace(/^renderLeaseTermsPanel\(\);$/m,''),context);
  const panel=context.leaseTermsPanelHtml();
  assert.match(panel,/^<div dir="ltr" style="direction:ltr;text-align:left">/);
  assert.match(panel,/D\.6 Governing Law/);
  const contractTerms=context.leaseContractTermsHtml();
  assert.match(contractTerms,/^<div style="column-count:2/);
  assert.equal((contractTerms.match(/page-break-inside:avoid/g)||[]).length,4+25,'no section header or clause splits across columns/pages');
});

test('leaseContractHtml() is English-only with the three info cards in one row, and printLeaseContract() is gated on lease_active',()=>{
  const core=read('app-core.js');
  const contractFn=functionBlock(core,'leaseContractHtml','printLeaseContract');
  ['h.lease_customer_name','h.lease_cpr','h.lease_address','h.lease_mobile','h.lease_monthly_price','h.lease_farrier_share','h.lease_farrier_weeks','h.lease_farrier_name','h.lease_trainer_name','h.lease_start_date'].forEach(field=>{
    assert.ok(contractFn.includes(field),`leaseContractHtml should reference ${field}`);
  });
  assert.match(contractFn,/subtitleAr:'',subtitleEn:'Horse Lease Agreement'/);
  assert.match(contractFn,/termsArHtml:''/);
  assert.match(contractFn,/leaseContractTermsHtml\(\)/);
  assert.match(contractFn,/grid-template-columns:1fr 1fr 1fr/);
  assert.doesNotMatch(contractFn,/[\u0600-\u06FF]/);
  const cardBlock=functionBlock(core,'renderHorses','addHorse');
  assert.match(cardBlock,/h\.lease_active\?'<button[^']*title="Print Lease Contract" onclick="printLeaseContract\('\+hid\+'\)"/);
});

test('contractDocumentHtml() renders a single-column English-only terms block when termsArHtml is empty, and omits the "/ Arabic" suffix from field labels and card titles when none is given',()=>{
  const core=read('app-core.js');
  const docFn=functionBlock(core,'contractDocumentHtml','openContractPrintWindow');
  assert.match(docFn,/opts\.termsArHtml\s*\?/);
  assert.match(docFn,/grid-template-columns:1fr 1fr/);
  const fieldFn=functionBlock(core,'liveryContractField','liveryContractCard');
  assert.match(fieldFn,/labelAr\?/);
  const cardFn=functionBlock(core,'liveryContractCard','liveryIsAC');
  assert.match(cardFn,/titleAr\?/);
});

test('Edit Horse modal captures the Long-Term Lease fields and saveHorse() persists them',()=>{
  const core=read('app-core.js');
  const editFn=functionBlock(core,'editHorse','saveHorse');
  ['eh-lease-active','eh-lease-customer','eh-lease-cpr','eh-lease-address','eh-lease-mobile','eh-lease-price','eh-lease-farrier-share','eh-lease-farrier-weeks','eh-lease-farrier-name','eh-lease-trainer','eh-lease-start'].forEach(id=>{
    assert.ok(editFn.includes(id),`editHorse should render #${id}`);
  });
  const saveFn=functionBlock(core,'saveHorse','editBreeding');
  ['lease_active','lease_customer_name','lease_cpr','lease_address','lease_mobile','lease_monthly_price','lease_farrier_share','lease_farrier_weeks','lease_farrier_name','lease_trainer_name','lease_start_date'].forEach(field=>{
    assert.ok(saveFn.includes(field),`saveHorse should persist ${field}`);
  });
});

test('renderBookings() recognizes the lease request type with its own badge and filter option',()=>{
  const html=read('index.html');
  assert.match(html,/<option value="lease">Lease<\/option>/);
  const core=read('app-core.js');
  const fn=functionBlock(core,'renderBookings','updateBookingStatus');
  assert.match(fn,/requestType==='lease'/);
  assert.match(fn,/Lease<\/span>/);
});

test('contractDocumentHtml() supports a full RTL Arabic-only mode: outer dir, right-aligned text, and mirrored card/terms accent bars',()=>{
  const core=read('app-core.js');
  const fn=functionBlock(core,'contractDocumentHtml','openContractPrintWindow');
  assert.match(fn,/const dir=opts\.dir\|\|'ltr'/);
  assert.match(fn,/dir="\$\{dir\}"/);
  assert.match(fn,/text-align:\$\{align\}/);
  assert.match(fn,/border-\$\{accentSide\}:3px solid #C8923A/);
  const cardFn=functionBlock(core,'liveryContractCard','liveryIsAC');
  assert.match(cardFn,/const accentSide=dir==='rtl'\?'right':'left'/);
});

test('Edit Breeding modal captures stallion, owner ID/email, package price/boarding plan and agreement date, and saveBreeding() persists them',()=>{
  const core=read('app-core.js');
  const editFn=functionBlock(core,'editBreeding','saveBreeding');
  ['eb-mare-breed','eb-owner-id','eb-owner-email','eb-stallion','eb-stallion-breed','eb-count','eb-price','eb-boarding','eb-boarding-days','eb-agreement-date'].forEach(id=>{
    assert.ok(editFn.includes(id),`editBreeding should render #${id}`);
  });
  const saveFn=functionBlock(core,'saveBreeding','openTrainingPaymentModal');
  ['mare_breed','owner_id','owner_email','stallion_name','stallion_breed','package_price_bd','boarding_plan','boarding_days','agreement_date'].forEach(field=>{
    assert.ok(saveFn.includes(field),`saveBreeding should persist ${field}`);
  });
});

test('breedingBoardingRate() maps the boarding plan text to its daily rate (3 with feed, 2 without, 0 for none)',()=>{
  const core=read('app-core.js');
  const fn=functionBlock(core,'breedingBoardingRate','breedingContractHtml');
  assert.match(fn,/With Feed/);
  assert.match(fn,/Without Feed/);
  assert.match(fn,/return 3/);
  assert.match(fn,/return 2/);
  assert.match(fn,/return 0/);
});

test('breedingContractHtml() builds an RTL Arabic-only "اتفاقية تنسيل" agreement from the breeding record with a computed boarding cost and grand total, printBreedingContract() is gated on stallion_name being set',()=>{
  const core=read('app-core.js');
  const contractFn=functionBlock(core,'breedingContractHtml','printBreedingContract');
  ['r.owner','r.owner_id','r.mobile','r.owner_email','r.mare_name','r.mare_breed','r.stallion_name','r.stallion_breed','r.package_price_bd','r.boarding_plan','r.boarding_days','r.agreement_date'].forEach(field=>{
    assert.ok(contractFn.includes(field),`breedingContractHtml should reference ${field}`);
  });
  assert.match(contractFn,/dir:'rtl'/);
  assert.match(contractFn,/اتفاقية تنسيل/);
  assert.match(contractFn,/يجب ألا تتجاوز الفترة الفاصلة بين الدورة الواحدة والدورة التي تليها 21 يوماً/);
  assert.match(contractFn,/const boardingCost=boardingRate>0&&boardingDays>0\?boardingRate\*boardingDays:0/);
  assert.match(contractFn,/const total=price\+boardingCost/);
  assert.match(contractFn,/الإجمالي','',BD\(total\),true/);
  assert.match(contractFn,/تكلفة الإيواء/);
  const priceFn=functionBlock(core,'breedingPackagePrice','breedingCycleRows');
  assert.match(priceFn,/count===1\?100:count===2\?150:count===3\?200:0/);
  const breedList=functionBlock(core,'renderBreeding','addBreeding');
  assert.match(breedList,/r\.stallion_name\?'<button[^']*title="Print Breeding Agreement" onclick="printBreedingContract\('\+r\.id\+'\)"/);
});

test('navigate() hides the global header on the lease booking page, same as the other standalone service pages, to avoid a duplicate header',()=>{
  const core=read('app-core.js');
  const fn=functionBlock(core,'navigate','goHome');
  assert.match(fn,/page==='livery'\|\|page==='home'\|\|page==='booking'\|\|page==='training'\|\|page==='lease'/);
});

test('the "Update now" PWA banner sits at the bottom of the screen (above the home indicator) instead of the top, so it is always reachable',()=>{
  const core=read('app-core.js');
  const fn=functionBlock(core,'showUpdateBanner','showInstallBanner');
  assert.match(fn,/position:fixed;bottom:0;left:0;right:0/);
  assert.doesNotMatch(fn,/position:fixed;top:0/);
  assert.match(fn,/env\(safe-area-inset-bottom,0px\)/);
});

function horseServiceSelectors(){
  const context={};
  context.window=context;
  vm.runInNewContext(read('src/modules/horses/horse-service.js'),context,{filename:'horse-service.js'});
  return context.window.CCE.horses;
}

test('microchip numbers are valid only when exactly 15 digits; spaces, dashes and Arabic-Indic digits are normalised and empty means missing',()=>{
  const H=horseServiceSelectors();
  assert.equal(H.MICROCHIP_DIGITS,15);
  for(const v of [null,undefined,'','   ']) assert.equal(H.microchipStatus(v),'missing');
  assert.equal(H.microchipStatus('985141000123456'),'valid');
  assert.equal(H.normalizeMicrochip(' 985 141-000 123 456 '),'985141000123456');
  assert.equal(H.microchipStatus('985 141 000 123 456'),'valid');
  assert.equal(H.normalizeMicrochip('٩٨٥١٤١٠٠٠١٢٣٤٥٦'),'985141000123456');
  assert.equal(H.microchipStatus('٩٨٥١٤١٠٠٠١٢٣٤٥٦'),'valid');
  assert.equal(H.microchipStatus('48098100006304'),'invalid'); // 14 digits
  assert.equal(H.microchipStatus('9851410001234567'),'invalid'); // 16 digits
  assert.equal(H.microchipStatus('98514100012345A'),'invalid');
  const rows=[{id:1,microchip:''},{id:2,microchip:'985141000123456'},{id:3,microchip:null},{id:4,microchip:'123'}];
  assert.deepEqual(Array.from(H.missingMicrochip(rows),h=>h.id),[1,3]);
  assert.deepEqual(Array.from(H.invalidMicrochip(rows),h=>h.id),[4]);
});

test('horse list flags missing or non-15-digit microchips and has a microchip filter with live counts',()=>{
  const html=read('index.html');
  assert.match(html,/<select id="horseChipFilter" onchange="renderHorses\(\)"><option value="">All microchips<\/option><option value="missing">Missing microchip<\/option><option value="invalid">Microchip not 15 digits<\/option><\/select>/);
  const core=read('app-core.js');
  const chipFn=functionBlock(core,'horseMicrochipChipHTML','updateHorseChipFilterCounts');
  assert.match(chipFn,/No microchip/);
  assert.match(chipFn,/Check microchip/);
  const list=functionBlock(core,'renderHorses','addHorse');
  assert.match(list,/horseChipFilter/);
  assert.match(list,/updateHorseChipFilterCounts\(inStatus\)/);
  assert.match(list,/horseMicrochipStatus\(h\)===chipF/);
  assert.match(list,/\$\{horseMicrochipChipHTML\(h\)\}/);
  assert.match(read('app-core.css'),/\.horse-chip-missing\{/);
});

test('add, edit and owner-edit horse forms reject a microchip that is not exactly 15 digits before saving, but keep an unchanged legacy value',()=>{
  const core=read('app-core.js');
  const H=horseServiceSelectors();
  const alerts=[];
  const inputs={m:{value:'',focus(){}}};
  const context={CCE:{horses:H},alert:m=>alerts.push(m),document:{getElementById:id=>inputs[id]}};
  vm.runInNewContext(functionBlock(core,'validatedMicrochipInput','renderHorses'),context);
  inputs.m.value='';assert.equal(context.validatedMicrochipInput('m'),null);
  inputs.m.value='985 141 000 123 456';assert.equal(context.validatedMicrochipInput('m'),'985141000123456');
  inputs.m.value='12345';assert.equal(context.validatedMicrochipInput('m'),false);
  assert.match(alerts.at(-1),/exactly 15 digits \(you entered 5 characters\)/);
  inputs.m.value='48098100006304';assert.equal(context.validatedMicrochipInput('m','48098100006304'),'48098100006304');
  assert.equal(context.validatedMicrochipInput('m','985141000123456'),false);
  const add=functionBlock(core,'addHorse','toggleHorse');
  assert.match(add,/const microchip=validatedMicrochipInput\('h-micro'\);\s*if\(microchip===false\)return;/);
  assert.match(add,/start_date:[^}]*,microchip\}\)/);
  assert.match(read('index.html'),/id="h-micro" inputmode="numeric"/);
  const save=functionBlock(core,'saveHorse','editBreeding');
  assert.match(save,/const microchip=validatedMicrochipInput\('eh-micro',\(CCE\.horses\.find\(horses,id\)\|\|\{\}\)\.microchip\);\s*if\(microchip===false\)return;/);
  assert.doesNotMatch(save,/getElementById\('eh-micro'\)\.value/);
  const owner=functionBlock(core,'saveOwnerHorse','notifGet');
  assert.match(owner,/validatedMicrochipInput\('oe_micro_'\+i,/);
  assert.doesNotMatch(owner,/getElementById\('oe_micro_'\+i\)\.value/);
  assert.match(core,/id="eh-micro" inputmode="numeric"/);
});

test('lesson income can link a booking and shows its details',()=>{
  const core=read('app-core.js');
  const html=read('index.html');
  assert.match(core,/function incomeBookingSectionHtml\(prefix,currentIncomeId,currentRequestId\)/);
  assert.match(core,/\$\{incomeBookingSectionHtml\('ei',r\.id,linkedRequest\?\.id\)\}/);
  assert.match(core,/let bookingId=selectedIncomeBookingId\('inc'\);/);
  assert.match(core,/sbPost\('income',\{booking_request_id:bookingId,/);
  assert.match(core,/bookingChanged\?\{booking_request_id:selectedRequestId\}:\{\}/);
  assert.match(core,/cce_booking_private_details',\{p_booking_request_id:b\.id\}/);
  assert.match(core,/syncIncomeBookingField\(prefix\);/);
  assert.match(html,/id="inc-booking-wrap"/);
});

test('choosing Lesson in income creates the training booking in the same save',()=>{
  const core=read('app-core.js');
  const sql=read('supabase/migrations/20261119_admin_training_booking_v4410.sql');
  assert.match(core,/function lessonBookingNewFormHtml\(prefix\)/);
  assert.match(core,/sbRpc\('cce_admin_create_training_booking'/);
  assert.match(core,/lessonForm=isTrainingIncome\(\{activity\}\)\?readLessonBookingForm\('inc'\):null/);
  assert.match(core,/lessonForm=isTrainingIncome\(\{activity\}\)\?readLessonBookingForm\('ei'\):null/);
  assert.match(core,/cce_delete_booking_request',\{p_booking_request_id:newBookingId\}/);
  assert.match(sql,/cce_has_permission\('bookings\.create'\)/);
  assert.match(sql,/from public,anon;/);
  assert.match(sql,/'Confirmed',v_amount,'staff-entry'/);
});

function showOfficeScoringForms(){
  const context={Intl,Date,Object,Array,String,Number,Math,Error};
  context.window=context;
  vm.runInNewContext(read('src/modules/show-office/scoring-forms.js'),context,{filename:'scoring-forms.js'});
  return context.window.CCE.showOffice.scoringForms;
}

test('Show Office scoring forms print 20 riders per sheet with entries or blank',()=>{
  const forms=showOfficeScoringForms();
  const competition={competition_name:'Test Show',competition_date:'2026-12-11',chief_judge:'Efti',course_designer:'Efti'};
  const classRow={class_number:'2',class_name:'Jump <off>',height_cm:70,allowed_time_seconds:45,time_limit_seconds:45,
    jump_off:true,fence_count:12,scoring_format:'table_a',knockdown_fault_value:4,refusal_fault_value:4,refusals_before_elimination:2};
  const entries=Array.from({length:25},(_,index)=>({start_number:25-index,rider_name:`Rider ${25-index}`,horse_name:`Horse ${25-index}`}));
  const withEntries=forms.buildDocument({competition,classRow,entries,withEntries:true,logoUrl:'https://example.test/logo.png'});
  const pages=withEntries.match(/<section class="page">/g)||[];
  assert.equal(pages.length,6,'2 round-1 sheets, 2 jump-off sheets and 2 results sheets for 25 riders');
  assert.ok(withEntries.indexOf('Rider 1<')<withEntries.indexOf('Rider 2<'),'entries are ordered by start number');
  assert.match(withEntries,/11 December 2026/);
  assert.match(withEntries,/Jump &lt;off&gt;/,'class names are escaped');
  assert.match(withEntries,/Eliminated after <b>2 refusals<\/b>/);
  assert.match(withEntries,/does not add time faults/);
  const firstSheet=withEntries.slice(withEntries.indexOf('<section'),withEntries.indexOf('</section>'));
  assert.equal((firstSheet.match(/<tr><td class="n">/g)||[]).length,20);
  const blank=forms.buildDocument({competition,classRow,entries,withEntries:false});
  assert.equal((blank.match(/<section class="page">/g)||[]).length,3);
  assert.doesNotMatch(blank,/Rider 1</);
  const joker=forms.buildDocument({competition,classRow:{...classRow,jump_off:false,fence_count:8,scoring_format:'accumulator_joker',joker_fence_number:null},withEntries:false});
  assert.match(joker,/Joker at fence<\/b> 8/);
  assert.match(joker,/8 pt/);
  assert.match(joker,/Most points, then fastest time/);
  const manual=forms.buildDocument({competition,classRow:{...classRow,jump_off:false,fence_count:null},withEntries:false});
  assert.equal((manual.match(/class="f blank"/g)||[]).length,14);
});

test('Show Office course plan prints one sheet with the fence list and timing',()=>{
  const forms=showOfficeScoringForms();
  const competition={competition_name:'Test Show',competition_date:'2026-12-11'};
  const classRow={class_number:'2',class_name:'Jump off',allowed_time_seconds:45,time_limit_seconds:90,jump_off:true,fence_count:12,scoring_format:'table_a'};
  const plan=forms.buildDocument({competition,classRow,kind:'course'});
  assert.equal((plan.match(/<section class="page">/g)||[]).length,1);
  assert.match(plan,/Course Plan/);
  assert.equal((plan.match(/<tr><td class="n">\d+<\/td>/g)||[]).length,12);
  assert.match(plan,/<i>45 s<\/i>/);
  assert.match(plan,/<i>90 s<\/i>/);
  assert.match(plan,/Jump-Off · الجولة الفاصلة/);
  const joker=forms.buildDocument({competition,classRow:{...classRow,jump_off:false,fence_count:8,scoring_format:'accumulator_joker'},kind:'course'});
  assert.match(joker,/<td class="n jk">J<\/td>/);
  assert.doesNotMatch(joker,/Jump-Off · الجولة الفاصلة/);
});

test('Show Office course designer plan prints the drawn course and fence details',()=>{
  const forms=showOfficeScoringForms();
  const competition={competition_name:'Test Show',competition_date:'2026-12-11'};
  const classRow={class_number:'2',class_name:'Jump off',allowed_time_seconds:45,time_limit_seconds:90,jump_off:true,fence_count:2,scoring_format:'table_a',
    course_plan:{arena:{width:500,length:40},speed:350,length:280,fences:[
      {no:'1',type:'oxer',height:90,spread:100,distance:21.5,x:999,y:5,angle:-90},
      {no:'2<b>',type:'bogus',x:10,y:10}],jump_off:{fences:'1, 2',length:175}}};
  const plan=forms.normalizeCoursePlan(classRow.course_plan);
  assert.equal(plan.arena.width,200,'arena width is clamped');
  assert.equal(plan.fences[0].x,200,'fences stay inside the arena');
  assert.equal(plan.fences[0].angle,270);
  assert.equal(plan.fences[1].type,'vertical');
  assert.equal(forms.allowedTimeFor(280,350),48);
  assert.equal(forms.normalizeCoursePlan([1]),null);
  const saved=forms.buildDocument({competition,classRow,kind:'course',useSavedCourse:true});
  assert.match(saved,/<div class="grid drawn"><svg/);
  assert.match(saved,/Oxer · أوكسر/);
  assert.match(saved,/90 cm/);
  assert.match(saved,/21.5 m/);
  assert.match(saved,/<i>1, 2<\/i>/);
  assert.match(saved,/= 48 s/);
  assert.doesNotMatch(saved,/2<b>/,'fence numbers are escaped');
  const blank=forms.buildDocument({competition,classRow,kind:'course'});
  assert.doesNotMatch(blank,/<svg xmlns/);
  assert.doesNotMatch(blank,/Entry · المدخل/,'no fixed entry gate on the sheet');
  const fresh=forms.defaultCoursePlan({fence_count:8,scoring_format:'accumulator_joker'});
  assert.equal(fresh.fences.length,9);
  assert.equal(fresh.fences[8].type,'joker');
  assert.ok(forms.measuredLength(fresh)>0);
});

test('Show Office class service saves only the course plan',async()=>{
  // v4.68.0: through cce_save_course_plan, so a Course Designer can save without editing the class.
  const rpcCalls=[];
  const audits=[];
  const service=showOfficeClassService({
    sbRpc:async(fn,payload)=>{rpcCalls.push({fn,payload});return {id:payload.p_class_id,course_plan:payload.p_plan};},
    sbPatch:async()=>{throw new Error('direct update must not run');},
    queueAudit:(...args)=>audits.push(args)
  });
  const saved=await service.saveCoursePlan(7,{arena:{width:60,length:40}});
  assert.equal(rpcCalls[0].fn,'cce_save_course_plan');
  assert.deepEqual(Object.keys(rpcCalls[0].payload),['p_class_id','p_plan']);
  assert.equal(rpcCalls[0].payload.p_class_id,7);
  assert.equal(saved.course_plan.arena.width,60);
  assert.equal(audits[0][1],'show_office_classes');
  await assert.rejects(service.saveCoursePlan(7,[1]),/must be an object/);

  // Before the database update is applied, a class editor falls back to the direct course_plan update.
  const calls=[];
  const fallback=showOfficeClassService({
    sbRpc:async()=>{throw new Error('Could not find the function public.cce_save_course_plan(p_class_id, p_plan) in the schema cache');},
    sbPatch:async(table,id,data)=>{calls.push({table,id,data});return [{id,course_plan:data.course_plan}];},
    canUser:code=>code==='show_office.classes.update'
  });
  const viaPatch=await fallback.saveCoursePlan(7,{arena:{width:50,length:40}});
  assert.deepEqual(Object.keys(calls[0].data),['course_plan']);
  assert.equal(calls[0].table,'show_office_classes');
  assert.equal(viaPatch.course_plan.arena.width,50);
  // A Course Designer without class edit rights never falls back to the table update.
  const designer=showOfficeClassService({
    sbRpc:async()=>{throw new Error('Could not find the function public.cce_save_course_plan');},
    sbPatch:async()=>{throw new Error('direct update must not run');},
    canUser:code=>code==='show_office.course.design'
  });
  await assert.rejects(designer.saveCoursePlan(7,{arena:{width:60,length:40}}),/cce_save_course_plan/);
});

test('v4.68.0 Course Designer role: courses only, and fences turn by dragging the gold handle',()=>{
  const sql=read('supabase/migrations/20261212_course_designer_role_v4680.sql');
  assert.match(sql,/'show_office\.course\.design'/);
  assert.match(sql,/'course_designer','Course Designer','مصمم المسار'/);
  assert.match(sql,/values \('show_office\.classes\.view'\),\('show_office\.course\.design'\)/,'the role gets only class view + course design');
  assert.match(sql,/set course_plan=p_plan/);
  assert.doesNotMatch(sql,/set course_plan=p_plan,/,'the RPC changes nothing but the course plan');
  assert.match(sql,/security definer/);
  assert.match(sql,/grant execute on function public\.cce_save_course_plan\(bigint,jsonb\) to authenticated/);
  assert.match(read('supabase/rollback/rollback_v4680_course_designer.sql'),/drop function if exists public\.cce_save_course_plan/);
  const so=read('show-office.js');
  assert.match(so,/canEdit: can\('show_office\.course\.design'\) \|\| can\('show_office\.classes\.update'\)/);
  const portal=read('member-portal.js');
  assert.match(portal,/role === 'course_designer' && canOpenDashPage\('show-office-classes'\)\) return 'show-office-classes'/);
  assert.match(portal,/id === 'show-office' && String\(memberAccess\?\.role\?\.code \|\| ''\)\.toLowerCase\(\) === 'course_designer'/);
  const designer=read('src/modules/show-office/course-designer.js');
  assert.match(designer,/function rotateHandleSvg\(\)/);
  assert.match(designer,/data-rotate="1"/);
  assert.match(designer,/state\.twist = \{/,'two-finger twist turns the selected fence');
  assert.match(designer,/function snapAngle\(/);
  assert.match(designer,/window\.addEventListener\('pointercancel', onPointerUp\)/);
  assert.doesNotMatch(designer,/courseDesignerRotate\(90\)/);
  const css=read('show-office.css');
  assert.match(css,/\.so-course-left\{position:sticky;top:0\}/,'arena stays in view while the fence list scrolls');
  assert.match(css,/html body \.so-course-shell \.so-course-table\{min-width:0!important;width:100%!important\}/,'fence cards fit the iPhone screen');
  assert.match(css,/\.so-course-angle\{/);
});

test('Classes list offers printable scoring forms for each class',()=>{
  assert.match(read('show-office.js'),/openClassCourseDesigner\('\$\{attr\(row\.id\)\}'\)/);
  assert.match(read('show-office.js'),/'course-saved'/);
  assert.match(read('index.html'),/src\/modules\/show-office\/course-designer\.js\?v=20270101-4784/);
  assert.match(read('show-office.js'),/printClassScoringForms\('\$\{attr\(row\.id\)\}', false, 'course'\)/);
  const module=read('show-office.js');
  assert.match(module,/openClassScoringForms\('\$\{attr\(row\.id\)\}'\)/);
  assert.match(module,/window\.printClassScoringForms = async function/);
  assert.match(read('index.html'),/src\/modules\/show-office\/scoring-forms\.js\?v=20270101-4784/);
});

test('alerts and daily notifications skip horses that left the stable',()=>{
  const core=read('app-core.js');
  const alerts=functionBlock(core,'buildAlerts','handleAlertClick');
  assert.match(alerts,/CCE\.horses\.active\(scopedHorseRows\)/);
  assert.match(alerts,/mergeCompletedSummaries\(activeScopedHorses,/);
  const notif=functionBlock(core,'buildNotifMessages','sendAllNotifications');
  assert.doesNotMatch(notif,/status==='Out'/);
});

test('v4.53.0 confirms and messages use the in-app dialog, never the browser box',()=>{
  const files=['app-core.js','horse-health.js','judge-panel.js','member-portal.js','show-office.js',
    'src/modules/feed/bran-stock.js','src/modules/health/movement-log.js','src/modules/paddocks/paddock-board.js',
    'src/modules/show-office/course-designer.js'];
  for(const f of files){
    const src=read(f);
    assert.doesNotMatch(src.replace(/cceConfirm\(/g,''),/(^|[^\w.])(window\.)?confirm\(/m,f+' still calls confirm()');
    for(const m of src.matchAll(/cceConfirm\(/g)){
      assert.equal(src.slice(Math.max(0,m.index-6),m.index),'await ',f+' must await cceConfirm');
    }
  }
  const html=read('index.html');
  const dlg=html.indexOf('src/components/dialogs/dialogs.js?v=20270101-4784');
  assert.ok(dlg>0&&dlg<html.indexOf('app-core.js?v=20270101-4784'),'dialogs.js loads before app-core.js');
  assert.match(html,/<link href="src\/components\/dialogs\/dialogs\.css\?v=20270101-4784" rel="stylesheet"\/>/);
  const js=read('src/components/dialogs/dialogs.js');
  assert.match(js,/window\.cceConfirm = cceConfirm;/);
  assert.match(js,/window\.alert = message => \{ toast\(message\); \};/);
});

test('v4.53.0 Arabic labels for the finance pages keep data, option values and phone card roles intact',()=>{
  const html=read('index.html');
  const i18n=html.indexOf('src/components/i18n-dom/i18n-dom.js?v=20270101-4784');
  assert.ok(i18n>0&&i18n<html.indexOf('app-core.js?v=20270101-4784'));
  assert.match(read('app-core.js'),/if\(window\.CCE&&CCE\.i18nDom\)CCE\.i18nDom\.refresh\(\);/);
  const context={currentLang:'ar',document:{documentElement:{lang:'ar'},readyState:'complete',getElementById:()=>null,querySelectorAll:()=>[]},MutationObserver:class{observe(){}}};
  context.window=context;
  vm.runInNewContext(read('src/components/i18n-dom/i18n-dom.js'),context);
  const T=context.CCE.i18nDom;
  assert.equal(T.translate('💰 Income — '),'💰 الدخل — ');
  assert.equal(T.translate('Category *'),'الفئة *');
  assert.equal(T.translate('Gross: BD 1 • Stable: BD 2 • Instructor: BD 3'),'الإجمالي: BD 1 • الإسطبل: BD 2 • المدرب: BD 3');
  assert.equal(T.translate('Maya · Livery'),'Maya · إيواء');
  assert.equal(T.translate('Blaze'),null);
  assert.equal(T.trMessage('Delete this record? Cannot be undone.'),'حذف هذا السجل؟ لا يمكن التراجع.');
  assert.equal(T.trMessage('Mark as Paid (BD 5.000)?'),'تسجيل كمدفوع (BD 5.000)؟');
  context.currentLang='en';
  assert.equal(T.trMessage('Mark as Paid (BD 5.000)?'),'Mark as Paid (BD 5.000)?');
  const src=read('src/components/i18n-dom/i18n-dom.js');
  // options keep their English value; plain cells only translate category/status words
  assert.match(src,/el\.tagName === 'OPTION' && !el\.hasAttribute\('value'\)\) el\.setAttribute\('value', el\.textContent\)/);
  assert.match(src,/el\.tagName === 'TD' && !CELL_WORDS\.has\(en\.trim\(\)\)/);
  assert.match(read('src/components/table-cards/table-cards.js'),/th\.dataset\.i18nEn \|\| heads\[i\]/);
});

test('v4.54.0 Arabic labels reach the horses, health and operations pages without touching horse names',()=>{
  const context={currentLang:'ar',document:{documentElement:{lang:'ar'},readyState:'complete',getElementById:()=>null,querySelectorAll:()=>[]},MutationObserver:class{observe(){}}};
  context.window=context;
  vm.runInNewContext(read('src/components/i18n-dom/i18n-dom.js'),context);
  const T=context.CCE.i18nDom;
  assert.equal(T.translate('CC · Stable 2'),'CC · إسطبل 2');
  assert.equal(T.translate('● Under Treatment'),'● تحت العلاج');
  assert.equal(T.translate('🟢 Wed 2 December 2026'),'🟢 الأربعاء 2 ديسمبر 2026');
  assert.equal(T.translate('Training booking #9 · 8 Sessions Package · Session 5 of 8'),'حجز تدريب #9 · باقة 8 حصص · الحصة 5 من 8');
  assert.equal(T.translate('Payment: Paid'),'الدفع: مدفوع');
  assert.equal(T.translate('+ Add record'),'+ إضافة سجل');
  assert.equal(T.translate('＋ Add Session'),'＋ إضافة حصة');
  assert.equal(T.translate('Edit Horse — Blaze'),'تعديل الخيل — Blaze');
  for(const name of ['Blaze','Snow','Honey','Lady','Bay','Grey','Black','Sky','Thunder'])assert.equal(T.translate(name),null,name+' is a horse name');
  // modal titles written with HTML entities show the real character
  assert.match(read('app-core.js'),/function openModal\(t,b\)\{document\.getElementById\('modalTitle'\)\.textContent=String\(t\?\?''\)\.replace\(\/&#\(\\d\+\);\/g/);
});

test('v4.55.0 prompts use the in-app dialog and management/show office labels read in Arabic',()=>{
  for(const f of ['app-core.js','src/modules/feed/bran-stock.js']){
    const src=read(f);
    assert.doesNotMatch(src.replace(/ccePrompt\(|deferredPrompt\.prompt\(/g,''),/(^|[^\w.])(window\.)?prompt\(/m,f+' still calls prompt()');
    for(const m of src.matchAll(/ccePrompt\(/g))assert.equal(src.slice(m.index-6,m.index),'await ',f+' must await ccePrompt');
  }
  const js=read('src/components/dialogs/dialogs.js');
  assert.match(js,/window\.ccePrompt = ccePrompt;/);
  assert.match(js,/const value = withInput \? \(confirmed \? input\.value : null\) : confirmed;/);
  const context={currentLang:'ar',document:{documentElement:{lang:'ar'},readyState:'complete',getElementById:()=>null,querySelectorAll:()=>[]},MutationObserver:class{observe(){}}};
  context.window=context;
  vm.runInNewContext(read('src/components/i18n-dom/i18n-dom.js'),context);
  const T=context.CCE.i18nDom;
  assert.equal(T.translate('➕ Add User'),'➕ إضافة مستخدم');
  assert.equal(T.translate('🏅 Competition List — '),'🏅 قائمة البطولات — ');
  assert.equal(T.translate('Latest 4 changes from the server, from all devices and users.'),'آخر 4 تعديل من القاعدة، من كل الأجهزة والمستخدمين.');
  assert.equal(T.trMessage('Enter WhatsApp number (e.g. 39001234):'),'اكتب رقم الواتساب (مثلاً 39001234):');
  assert.equal(T.trMessage('Payment date'),'تاريخ الدفع');
});

test('v4.56.0 inner tabs, parallel loading, lazy Excel and no local snapshot',()=>{
  const core=read('app-core.js');
  assert.match(core,/const INNER_TABS=/);
  for(const k of ['income','schedule','health','users'])assert.match(core,new RegExp(k+":\\["),k+' has inner tabs');
  assert.match(core,/function renderInnerTabs\(/);
  assert.match(core,/await Promise\.all\(\[/);
  const tools=reportsTools();
  assert.match(tools+core,/function ensureXlsx\(/);
  assert.doesNotMatch(tools+core,/function dailyBackupSnapshot\(/);
  const html=read('index.html');
  assert.match(html,/src\/modules\/finance\/reports-tools\.js/);
  assert.doesNotMatch(html,/<script[^>]+xlsx[^>]*>/);
  assert.match(read('member-portal.js'),/window\.cceCanOpenDashPage = canOpenDashPage/);
});

test('v4.57.0 one look: pill buttons, light public pages, phone header menu',()=>{
  const css=read('src/styles/unify.css');
  const html=read('index.html');
  const core=read('app-core.js');
  const header=read('src/components/header/header-system.js');
  // every button is a pill, card-like buttons excluded
  assert.match(css,/button:where\(:not\(\.nav-group-btn/);
  assert.match(css,/--pill:999px/);
  // segmented controls use .active, not inline colours
  assert.match(core,/function setSegActive\(button,on\)/);
  assert.ok(!/style\.background=v===k\?'var\(--amber\)'/.test(core));
  assert.ok(!/id="schedViewActive"[^>]*style=/.test(html));
  assert.ok(!/id="instrScopeAll"[^>]*style=/.test(html));
  // public pages and login are light
  assert.match(css,/\.public-hero\{[^}]*var\(--page\)/);
  assert.match(css,/#page-admin \.login-wrap\{[^}]*var\(--page\)/);
  assert.match(css,/body\.page-lease #globalHeader\{display:none!important\}/);
  // phone header: bell + more menu, group/page split
  assert.match(header,/id = 'cceMoreBtn'/);
  for(const id of ['langBtn','refreshBtn','backupBtn','logoutAdminBtn']) assert.match(header,new RegExp("id:'"+id+"'"));
  assert.match(core,/class="hs-grp"/);
  assert.ok(!/prefers-color-scheme:dark/.test(css));
});

test('v4.57.1 same header on computer widths and a steady phone screen',()=>{
  const css=read('src/styles/unify.css');
  // the header rules are no longer phone-only
  assert.match(css,/Same header on every width/);
  assert.match(css,/@media \(min-width:701px\)\{[\s\S]*nav-group-btn\.active\{background:var\(--navy\)/);
  // header and tabs stick together; no rubber-band
  assert.match(css,/html,body\{overscroll-behavior:none\}/);
  assert.match(css,/top:var\(--cce-header-h,0px\)/);
  assert.match(read('src/components/header/header-system.js'),/--cce-header-h/);
});

test('v4.57.2 tidy session cards, Show Office shortcut cards and English card direction',()=>{
  const core=read('app-core.js');
  const css=read('src/styles/unify.css');
  assert.match(core,/class="sess-card sess-\$\{tone\}"/);
  assert.match(core,/class="sess-day\$\{isToday/);
  assert.match(css,/\.sess-card\{[^}]*grid-template-columns:64px/);
  assert.match(css,/\.show-office-launch\{[^}]*border-radius:20px/);
  assert.match(css,/html\[dir="ltr"\] body \.card/);
});

test('v4.57.3 pop-ups above the sticky header, page locked behind them, pill status picker',()=>{
  const css=read('src/styles/unify.css');
  // the sticky phone header is z-index 3000, so pop-ups must sit higher
  const z=+css.match(/\.modal-overlay\{z-index:(\d+)!important/)[1];
  assert.ok(z>3000,'modal overlay must be above the header');
  assert.match(css,/html:has\(#modalOverlay:not\(\.hidden\)\)/);
  assert.match(css,/select\.badge-select\{[^}]*border-radius:var\(--pill\)/);
});

test('v4.58.0 a group with one sub-tab hides the sub-nav row',()=>{
  const core=read('app-core.js');
  assert.match(core,/classList\.toggle\('sub-single',visible\.length<2\)/);
  assert.match(core,/inStrip\?'nav nav-subtabs dash-inner-strip':'inner-tabs'/,'Show Office and Management use the strip under the header (v4.76.3)');
  assert.match(read('src/styles/phone-layout.css'),/scroll-snap-type:none!important/,'snapping hid the side margin of the first tab');
  assert.match(read('src/styles/unify.css'),/#dashSubNav\.nav-subtabs\.sub-single\{display:none!important\}/);
});

test('v4.58.0 one form system: fields, checkboxes and booking card pills',()=>{
  assert.match(read('index.html'),/src\/styles\/forms\.css\?v=20270101-4784/);
  const css=read('src/styles/forms.css');
  assert.match(css,/--cce-field-h:46px/);
  assert.match(css,/input\[type=checkbox\]\{/);
  assert.match(css,/label:has\(>input\[type=checkbox\]\)/);
  const cards=read('src/components/table-cards/table-cards.css');
  assert.match(cards,/td\.tc-status\{display:flex!important;flex-direction:column;align-items:flex-end/);
  assert.match(cards,/td\.tc-detail\{max-width:none!important/);
});

test('v4.59.0 page fields share the form height and the Bran form is labelled',()=>{
  const css=read('src/styles/forms.css');
  assert.match(css,/#page-dashboard \.section :is\(input/);
  assert.match(css,/html\[dir="ltr"\] body :is\(input,select,textarea\):not\(\[dir\]\)\{direction:ltr/);
  assert.match(css,/select:not\(\.badge-select\):not\(\[multiple\]\):dir\(rtl\)/);
  const bran=read('src/modules/feed/bran-stock.js');
  assert.match(bran,/class="form-group bs-f/);
  assert.match(read('src/modules/feed/bran-stock.css'),/\.bs-board \.bs-form \.bs-record\{/);
});

test('v4.60.0 pill fields centred by padding (iOS date) and compact table rows',()=>{
  const css=read('src/styles/forms.css');
  assert.match(css,/--cce-field-r:999px/);
  assert.match(css,/padding:12px 18px!important/);
  assert.match(css,/::-webkit-date-and-time-value\{text-align:start;margin:0;min-height:20px;line-height:20px\}/);
  assert.match(css,/table:not\(\.tc-table\) td :is\(button:not\(\.action-btn\),\.btn\)\{min-height:30px!important/);
});

test('v4.61.0 prints every class of a show in one job from the competition row',()=>{
  const forms=showOfficeScoringForms();
  const competition={competition_name:'Friday Show',competition_date:'2026-12-11'};
  const base={height_cm:70,allowed_time_seconds:45,time_limit_seconds:45,fence_count:12,scoring_format:'table_a',knockdown_fault_value:4,refusal_fault_value:4,refusals_before_elimination:2};
  const classes=[
    {classRow:{...base,class_number:'1',class_name:'Green',jump_off:false},entries:[{start_number:1,rider_name:'Alpha',horse_name:'A'}]},
    {classRow:{...base,class_number:'2',class_name:'Jump Off',jump_off:true},entries:Array.from({length:21},(_,i)=>({start_number:i+1,rider_name:`R${i+1}`,horse_name:'H'}))}
  ];
  const doc=forms.buildShowDocument({competition,classes,withEntries:true});
  assert.equal((doc.match(/<section class="page">/g)||[]).length,2+6,'class 1: scoring+results; class 2 (21 riders, jump-off): 2+2+2');
  assert.ok(doc.indexOf('Class 1: Green')<doc.indexOf('Class 2: Jump Off'),'classes print in class order');
  assert.match(doc,/Friday Show — all classes, scoring forms with entries/);
  assert.match(doc,/Alpha/);
  const blank=forms.buildShowDocument({competition,classes,withEntries:false});
  assert.doesNotMatch(blank,/Alpha/);
  const course=forms.buildShowDocument({competition,classes,kind:'course'});
  assert.equal((course.match(/<section class="page/g)||[]).length,2,'one course plan per class');
  assert.throws(()=>forms.buildShowDocument({competition,classes:[]}),/no classes/);
  const so=read('show-office.js');
  assert.match(so,/openShowScoringForms\('\$\{attr\(row\.id\)\}'\)" title="Print all show forms">🖨️/);
  assert.match(so,/window\.printShowScoringForms = async function/);
});

test('v4.61.1 nav hides sections the member cannot open even under the theme !important rules',()=>{
  const portal=read('member-portal.js');
  assert.match(portal,/node\.style\.setProperty\('display', 'none', 'important'\)/);
  assert.match(portal,/setPermissionVisible\(groupButton, pages\.some\(canOpenDashPage\)\)/);
  assert.match(portal,/else if \(!hasMemberSession\(\)\) legacyShowDashGroup\(group\)/);
  assert.match(read('src/styles/unify.css'),/#dashGroupNav \.nav-group-btn[^}]*display:inline-flex!important/,'the theme rule this guards against');
});

test('v4.61.1 farrier page for grooms and a separate Movement permission',()=>{
  const portal=read('member-portal.js'), core=read('app-core.js'), html=read('index.html');
  assert.match(portal,/movement: \['horse_movement\.view', 'horse_events\.view'\]/);
  assert.match(portal,/farrier: \['horse_care\.view'\]/);
  assert.match(portal,/const allowed = \['horse_movement\.view', 'horse_events\.view'\]\.some\(hasPermission\)/);
  assert.match(core,/health:\['health','movement','farrier'\]/);
  assert.match(html,/id="page-farrier"[\s\S]*id="farrierBoard"/);
  assert.match(portal,/if \(id === 'farrier'\) openFarrierDashPage\(\)/);
});

test('v4.62.0 Two Phase classes split the fences into phase 1 and phase 2',()=>{
  const forms=showOfficeScoringForms();
  const competition={competition_name:'Friday Show',competition_date:'2026-12-11'};
  const classRow={class_number:'2',class_name:'Two Phase Adult',height_cm:80,allowed_time_seconds:45,time_limit_seconds:45,jump_off:true,fence_count:12,phase_one_fences:8,scoring_format:'table_a',knockdown_fault_value:4,refusal_fault_value:4,refusals_before_elimination:2};
  const rules=forms.classRules(classRow);
  assert.equal(rules.twoPhase,true);
  assert.equal(rules.phaseOne,8);
  assert.equal(rules.jumpOff,false,'phase 2 is not printed as a jump-off');
  assert.equal(forms.classRules({...classRow,scoring_format:'accumulator_joker'}).twoPhase,false);
  assert.equal(forms.classRules({...classRow,phase_one_fences:12}).twoPhase,false,'phase 1 must leave fences for phase 2');
  const doc=forms.buildDocument({competition,classRow,entries:[{start_number:1,rider_name:'Alpha',horse_name:'A'}],withEntries:true});
  assert.equal((doc.match(/<section class="page">/g)||[]).length,2,'one scoring sheet + results, no jump-off sheet');
  assert.equal((doc.match(/<small>Ph 1<\/small>/g)||[]).length,8);
  assert.equal((doc.match(/<small>Ph 2<\/small>/g)||[]).length,4);
  assert.match(doc,/Two Phase 8 \+ 4/);
  assert.match(doc,/Phase 2 riders rank first/);
  assert.match(forms.buildDocument({competition,classRow,kind:'course'}),/Phase 2 · المرحلة الثانية <i>9–12<\/i>/);
  const service=read('src/modules/show-office/class-service.js');
  assert.match(service,/jump_off: Boolean\(row\.jump_off\) \|\| phaseOneFences != null/);
  assert.match(service,/Phase 1 fences must be fewer than the total number of fences/);
  assert.match(read('show-office.js'),/id="so-class-phase-one"/);
  const judging=read('src/modules/show-office/judging-service.js');
  assert.match(judging,/select=phase_one_fences&id=eq\./);
  const panel=read('judge-panel.js');
  assert.match(panel,/Only riders clear in Phase 1 continue to Phase 2\./);
  assert.match(panel,/const allFences = Array\.isArray\(row\[key\]\) \? row\[key\] : fences;/,'phase filtering must not drop the other phase fences');
  assert.match(read('supabase/manual/20261210_show_office_two_phase.sql'),/add column if not exists phase_one_fences smallint/);
});

test('v4.63.0 portrait start list prints rider, horse and stable per class',()=>{
  const forms=showOfficeScoringForms();
  const competition={competition_name:'Friday Show',competition_date:'2026-12-11'};
  const green={class_number:'1',class_name:'Green Class',height_cm:70,scoring_format:'table_a'};
  const joker={class_number:'5',class_name:'Joker Class',height_cm:110,scoring_format:'accumulator_joker'};
  const doc=forms.buildStartListDocument({competition,classes:[
    {classRow:green,entries:[{start_number:2,rider_name:'Bravo',horse_name:'B',stable_name:''},{start_number:1,rider_name:'Alpha <x>',horse_name:'A',stable_name:'ASF Stable'}]},
    {classRow:joker,entries:[]}
  ]});
  assert.match(doc,/@page\{size:A4 portrait/);
  assert.match(doc,/<h1>Start List<\/h1><span class="ar">كشف المتسابقين<\/span>/);
  assert.equal((doc.match(/<section class="cls/g)||[]).length,2);
  assert.ok(doc.indexOf('Alpha &lt;x&gt;')<doc.indexOf('Bravo'),'sorted by start number and escaped');
  assert.match(doc,/<td class="s">ASF Stable<\/td>/);
  assert.match(doc,/<td class="s">–<\/td>/,'missing stable shows a dash');
  assert.match(doc,/No entries yet/);
  assert.match(doc,/Accumulator with Joker/);
  assert.match(doc,/2 classes · 2 starters/);
  assert.throws(()=>forms.buildStartListDocument({competition,classes:[]}),/no classes to print/);
  const so=read('show-office.js');
  assert.match(so,/window\.printClassStartList = /);
  assert.match(so,/window\.printShowStartList = /);
  assert.match(read('show-office.css'),/\.so-print-choices-show\.has-start-list/);
});

test('v4.64.0 Judge Panel prints the class ranking with placings',()=>{
  const forms=showOfficeScoringForms();
  const competition={competition_name:'Friday Show',competition_date:'2026-12-11'};
  const round=(f,t,extra={})=>({faults:f,points:null,time_ms:t,refusals:0,eliminated:false,retired:false,did_not_start:false,...extra});
  const rows=[
    {start_number:3,rider_name:'Charlie',horse_name:'C',stable_name:'',placing:null,first_round:round(null,null,{eliminated:true}),jump_off:null},
    {start_number:1,rider_name:'Alpha',horse_name:'A',stable_name:'ASF Stable',placing:2,first_round:round(0,62207),jump_off:null},
    {start_number:2,rider_name:'Bravo',horse_name:'B',stable_name:'Alaali Stable',placing:1,first_round:round(0,50862),jump_off:null}
  ];
  const doc=forms.buildRankingDocument({competition,classRow:{class_number:'1',class_name:'Green Class',height_cm:70,scoring_format:'table_a'},rows});
  assert.match(doc,/@page\{size:A4 portrait/);
  assert.match(doc,/Provisional results/);
  assert.ok(doc.indexOf('Bravo')<doc.indexOf('Alpha')&&doc.indexOf('Alpha')<doc.indexOf('Charlie'),'ordered by placing, unplaced last');
  assert.match(doc,/<td class="t">50\.862<\/td>/,'times match the app (up to 3 decimals)');
  assert.match(doc,/<td class="f sp">EL<\/td>/);
  assert.doesNotMatch(doc,/Phase 2/);
  const twoPhase=forms.buildRankingDocument({competition,finalized:true,classRow:{class_number:'2',class_name:'Two Phase Adult',fence_count:12,phase_one_fences:6,jump_off:true,scoring_format:'table_a'},rows});
  assert.match(twoPhase,/Final results/);
  assert.match(twoPhase,/colspan="2">Phase 1<\/th><th class="g" colspan="2">Phase 2/);
  assert.throws(()=>forms.buildRankingDocument({competition,classRow:{class_number:'1'},rows:[]}),/no entries/);
  const panel=read('judge-panel.js');
  assert.match(panel,/onclick="printShowOfficeRanking\(\)"/);
  assert.match(panel,/window\.printShowOfficeRanking = function/);
  assert.match(read('show-office.css'),/\.so-judge-print\{/);
});

test('v4.65.0 Two Phase: Stop on a clear Phase 1 saves it and keeps the Phase 2 clock running',()=>{
  const panel=read('judge-panel.js');
  assert.match(panel,/function continuesIntoPhaseTwo\(\)/);
  assert.match(panel,/if \(continuesIntoPhaseTwo\(\)\) window\.saveShowOfficeJudgeScore\(\{continueClockFrom: stoppedAt\}\);/);
  assert.match(panel,/fenceTotals\(fencesFor\(row, 'first_round'\), panelData\.class\)\.faults === 0/,'only riders clear in Phase 1 continue');
  assert.match(panel,/timerStartedAt = Number\(options\.continueClockFrom\);/,'Phase 2 clock starts from the Phase 1 stop, not after the save');
  assert.match(panel,/selectedPhase === 'jump_off' && selectedEntryId === savedEntryId/);
  assert.match(panel,/Clear in Phase 1: Stop saves Phase 1 and the Phase 2 clock starts at once\./);
  assert.match(read('show-office.css'),/\.so-judge-timer-hint\{/);
});

test('v4.67.0 delete users and coaches safely',()=>{
  const portal=read('member-portal.js');
  assert.match(portal,/window\.deleteMember = async function deleteMember\(userId\)/);
  assert.match(portal,/user\.id !== memberAccess\?\.profile\?\.id \? `<button class="danger member-delete-btn"/,'no delete button on your own account');
  assert.match(portal,/callAdminUsers\('delete_user', \{user_id:userId\}\)/);
  const fn=read('supabase/functions/admin-users/index.ts');
  assert.match(fn,/'set_active','delete_user'\]\.includes\(action\)\) await requirePermission\('users\.manage'\)/);
  assert.match(fn,/if \(userId === caller\.id\) return fail\('You cannot delete your own account', 409\)/);
  assert.match(fn,/You cannot delete the last active super admin/);
  assert.match(fn,/from\('instructors'\)\.update\(\{auth_user_id: null\}\)\.eq\('auth_user_id', userId\)/,'coach row is unlinked, not deleted');
  assert.ok(fn.indexOf("admin.auth.admin.deleteUser(userId)\n      if (deleteError)")<fn.indexOf("await audit('delete_user'"),'audit only after a successful delete');
  const core=read('app-core.js');
  assert.match(core,/async function deleteInstructor\(id\)/);
  assert.match(core,/sbCount\('schedule',`instructor_id=eq\.\$\{id\}`\)/);
  assert.match(core,/sbCount\('income',`instructor_id=eq\.\$\{id\}`\)/);
  assert.match(core,/window\.canUser\('instructors\.delete'\)/);
  assert.match(core,/onclick="deleteInstructor\(\$\{instr\.id\}\)"/);
  assert.match(read('member-portal.css'),/#instructorsGrid \.instr-actions\{flex:1 0 100%!important/);
});

test('v4.69.0 backup keeps Accumulator with Joker scores (points, no faults)',()=>{
  const service=showOfficeJudgingService();
  const ref=n=>`00000000-0000-4000-8003-${String(n).padStart(12,'0')}`;
  const base={entry_ref:ref(100),phase:'first_round',refusals:0,eliminated:false,retired:false,did_not_start:false};
  const payload=service.validateBackupPayload({judging:[],scores:[
    {...base,result_ref:ref(1),time_ms:32130,faults:null,points:27},
    {...base,result_ref:ref(2),time_ms:50023,faults:4,points:null},
    {...base,result_ref:ref(3),time_ms:41000,faults:0}
  ]});
  assert.equal(payload.scores[0].points,27);
  assert.equal(payload.scores[0].faults,null);
  assert.equal(payload.scores[1].faults,4);
  assert.equal(payload.scores[2].points,null);
  assert.throws(()=>service.validateBackupPayload({judging:[],scores:[{...base,result_ref:ref(4),time_ms:30000,faults:null,points:null}]}),/Score 1: faults is invalid/);
  assert.throws(()=>service.validateBackupPayload({judging:[],scores:[{...base,result_ref:ref(5),time_ms:30000,faults:4,points:8}]}),/both/);
  const built=service.backupPayload(
    {judging:[],scores:[{result_ref:ref(6),entry_id:7,phase:'first_round',time_ms:28869,faults:null,points:'42.00',refusals:0}]},
    new Map(),new Map(),new Map([['7',{id:7,entry_ref:ref(7)}]])
  );
  assert.equal(built.scores[0].points,42);
  const sql=read('supabase/migrations/20261221_show_office_backup_points_v4690.sql');
  assert.match(sql,/time_ms,faults,points,refusals/);
  assert.match(sql,/v_has_points=v_has_faults/);
  assert.match(read('supabase/rollback/rollback_v4690_compatibility.sql'),/cce_restore_show_office_judging_data/);
});

test('v4.70.0 horseshoe icon for farrier dates and one SVG icon style on the horse card',()=>{
  const html=read('index.html');
  const icons=read('src/components/icons/icons.js');
  assert.match(icons,/horseshoe:/);
  const ic=html.indexOf('src/components/icons/icons.js?v=20270101-4784');
  assert.ok(ic>0&&ic<html.indexOf('app-core.js?v=20270101-4784'),'icons.js loads before app-core.js');
  const core=read('app-core.js');
  assert.doesNotMatch(core,/'🔧'|🔧 \$\{fmt|&#128295;/,'no wrench left for farrier dates');
  assert.doesNotMatch(html,/🔧 Farrier|<span class="nv-ic" aria-hidden="true">🔧/);
  assert.match(core,/chip\(fOver\?'hchip-over':'hchip-ok','horseshoe'/);
  assert.match(core,/dateAlert\('farrier_date',30,'red','horseshoe'/);
  assert.match(core,/<div class="alert-icon">\$\{cceIcon\(a\.icon\)\|\|esc\(a\.icon\)\}<\/div>/);
  const css=read('src/styles/forms.css');
  assert.match(css,/html body \.hchip,html body \.horse-chip-flag\{[^}]*height:24px[^}]*border-radius:var\(--pill,999px\)/);
  assert.match(css,/\.hcard-actions\{flex:1 0 100%/);
});

test('v4.71.0 line icons replace emoji across the app',()=>{
  const icons=read('src/components/icons/icons.js');
  for(const e of ['💰','🗓','🐴','🏆','⚙','➕','🗑','✏','💾','🖨','📅','✅','⚠','🏇']) assert.ok(icons.includes("'"+e+"':"),'mapped '+e);
  assert.match(icons,/new MutationObserver/);
  assert.match(icons,/SKIP=new Set\(\['SCRIPT','STYLE','TEXTAREA','INPUT','SELECT','OPTION'/);
  global.window={};
  const vm=globalThis.window;
  new Function('window',icons)(vm);
  for(const name of Object.values(vm.CCE.icons.emoji)) assert.ok(vm.cceIcon(name).startsWith('<svg'),'icon '+name);
  assert.match(read('src/modules/finance/reports-tools.js'),/cceIcon\('trend'\)/);
});

test('v4.72.0 horse icon: bold head with separate mane',()=>{
  const js=read('src/components/icons/icons.js');
  assert.match(js,/horse:'<path d="M5\.2 15\.4C3\.4 10\.3 7 4\.9 14\.4 4\.5/);
  assert.doesNotMatch(js,/M20 21c\.4-8-2-14\.3-8-16\.5/);
});

test('v4.73.0 deworming uses the worm line icon',()=>{
  const js=read('src/components/icons/icons.js');
  assert.match(js,/worm:'<path d="M/);
  assert.match(js,/'🐛':'worm'/);
  const core=read('app-core.js');
  assert.match(core,/'hchip-ok','worm',/);
  assert.match(core,/Deworming:'worm'/);
  assert.match(core,/'amber','worm','Deworming overdue'/);
});

test('v4.74.0 public home: navy hero, service tiles, prices and contact',()=>{
  const html=read('index.html');
  const core=read('app-core.js');
  const css=read('src/components/public-home/public-home.css');
  const js=read('src/components/public-home/public-home.js');
  const home=html.slice(html.indexOf('id="page-home"'),html.indexOf('BOOKING PAGE'));
  assert.match(home,/class="public-home ph"/);
  for(const id of ['publicLangBtn','publicMemberButton','guest-services','contact']) assert.match(home,new RegExp('id="'+id+'"'));
  for(const page of ['training','booking','livery','lease']) assert.match(home,new RegExp("navigate\\('"+page+"'\\)"));
  assert.match(home,/https:\/\/wa\.me\/97332266061/);
  assert.ok(!/[\u{1F300}-\u{1FAFF}]/u.test(home),'no emoji on the public home');
  for(const key of ['publicChooseExperience','publicFactTours','publicStep1Title','publicTabContact','publicCurrency','publicLogin','publicBrandAlt']){
    assert.equal((core.match(new RegExp(key+':','g'))||[]).length,2,key+' has EN and AR');
  }
  assert.match(css,/\.ph-tabbar\.show\{/);
  assert.match(css,/@media \(min-width:900px\)\{[\s\S]*\.ph-tabbar\{display:none\}/);
  assert.match(js,/window\.phScrollTo=/);
  const ic=html.indexOf('src/components/public-home/public-home.js?v=20270101-4784');
  assert.ok(ic>html.indexOf('src/components/icons/icons.js?v=20270101-4784'),'public-home.js loads after icons.js');
});

test('v4.75.0 full review: portals and booking pages are translated, phone fields do not zoom, hidden buttons stay hidden',()=>{
  const i18n=read('src/components/i18n-dom/i18n-dom.js');
  for(const id of ['page-owner','page-staff','page-instructor','page-booking','page-training','page-livery','page-lease','page-admin'])
    assert.match(i18n,new RegExp(`ROOTS = \\[[^\\]]*'${id}'`));
  const fn=i18n.match(/function arabicHalf\(text\) \{[\s\S]*?\n  \}/)[0];
  const lead=i18n.match(/const LEAD = .*;/)[0];
  const arabicHalf=new Function(`${lead}\n${fn}\nreturn arabicHalf;`)();
  assert.equal(arabicHalf('Full Name — الاسم الكامل *'),'الاسم الكامل *');
  assert.equal(arabicHalf('Beginner / مبتدئ'),'مبتدئ');
  assert.equal(arabicHalf('Ahmed Ali'),null);
  assert.equal(arabicHalf('Blaze — Flame Spirit'),null);
  const forms=read('src/styles/forms.css');
  assert.match(forms,/html body :is\(button,\.btn\)\[style\*="display: none"\]\{display:none!important\}/);
  assert.match(forms,/@media \(max-width:700px\)\{\s*html body :is\(\.form-group[^{]*\{font-size:16px!important\}/);
  assert.doesNotMatch(read('index.html'),/حجز جديدs/);
  assert.doesNotMatch(read('live-results.js'),/🥇|🥈|🥉/);
});

test('income totals and mark-paid amounts are rounded to 3 decimals (v4.76.1)',()=>{
  const core=read('app-core.js');
  assert.equal((core.match(/const total=money3\(qty\*amt\);/g)||[]).length,2,'add and edit income round qty*amount');
  assert.doesNotMatch(core,/const total=qty\*amt;/);
  assert.match(core,/const finalAmount=money3\(row\?\.amount_bd \?\? amt\);/);
  assert.equal(Math.round(3*2.65*1000)/1000,7.95);
});

test('v4.76.4 public home: the navy hero fills the first screen and ends with a scroll cue',()=>{
  const html=read('index.html');
  const css=read('src/components/public-home/public-home.css');
  const hero=css.match(/\.ph-hero,\.ph-contact\{[^}]*\}/)[0];
  assert.match(hero,/min-height:100vh;min-height:100lvh/);
  assert.match(hero,/100lvh - 100svh/);
  assert.match(html,/aria-labelledby="guest-services-title" class="ph-cue" href="#guest-services"/);
  assert.ok(html.indexOf('class="ph-cue"')<html.indexOf('<main class="ph-main">'),'the cue sits inside the hero');
});

test('v4.78.0 public home: prices sit inside the service cards on one full screen with up and down arrows',()=>{
  const html=read('index.html');
  const css=read('src/components/public-home/public-home.css');
  const services=html.slice(html.indexOf('id="guest-services"'),html.indexOf('id="contact"'));
  const cards=services.split('class="ph-tile ph-card').slice(1);
  assert.equal(cards.length,3);
  assert.deepEqual(cards.map(card=>(card.match(/class="ph-row"/g)||[]).length),[4,4,2],'livery shows only the two monthly prices');
  assert.doesNotMatch(html,/publicLiveryPrice[34]/,'shower prices are not on the home page (v4.78.3)');
  assert.equal((cards[2].match(/class="ph-row ph-row-spacer"/g)||[]).length,2,'two hidden spacer rows keep the livery title on the tours title line');
  assert.match(css,/\.ph-row-spacer\{[^}]*visibility:hidden/);
  for(const key of ['publicTrainingPrice1','publicTourPrice1','publicLiveryPrice1']) assert.equal((html.match(new RegExp('data-i18n="'+key+'"','g'))||[]).length,1,key+' is shown once');
  assert.match(services,/ph-card ph-card-big ph-t-navy/);
  assert.doesNotMatch(html,/ph-price-card/);
  assert.match(services,/class="ph-cue ph-cue-up" href="#phTop"/);
  assert.match(services,/class="ph-cue" href="#contact"/);
  assert.match(css,/\.ph-services\{[^}]*min-height:100svh/);
});

test('v4.78.0 public home: contact closes the page as a full screen with three link cards',()=>{
  const html=read('index.html');
  const css=read('src/components/public-home/public-home.css');
  const contact=html.slice(html.indexOf('id="contact"'),html.indexOf('class="ph-tabbar"'));
  assert.equal((contact.match(/class="ph-link(?: ph-link-gold)?"/g)||[]).length,3);
  for(const href of ['https://wa.me/97332266061','https://www.instagram.com/countryclub__equestrian/','https://maps.google.com/?q=26.230785,50.497482']) assert.ok(contact.includes('href="'+href+'"'),href);
  assert.match(contact,/class="ph-cue ph-cue-up" href="#phTop"/);
  assert.match(css,/\.ph-hero,\.ph-contact\{[^}]*min-height:100lvh/);
});

test('print windows get a Back to app bar (v4.78.0)',()=>{
  const html=read('index.html');
  const bar=read('src/components/print-bar/print-bar.js');
  assert.ok(html.indexOf('src/components/print-bar/print-bar.js?v=20270101-4784')>0,'print-bar.js is loaded');
  assert.match(bar,/window\.ccePrintBar=Object\.freeze\(\{attach\}\)/);
  assert.match(bar,/window\.close\(\)/);
  assert.match(bar,/@media print\{\.cce-printbar,\.cce-pill\{display:none!important\}\}/);
  assert.match(bar,/border-radius:999px/);
  const receipts=read('src/modules/finance/reports-tools.js');
  assert.equal((receipts.match(/ccePrintBar\?\.attach\(w\)/g)||[]).length,2,'receipt and customer statement');
  assert.match(read('app-core.js'),/function openContractPrintWindow[\s\S]*?ccePrintBar\?\.attach\(w\)/);
  assert.match(read('src/modules/show-office/scoring-forms.js'),/function writePrintWindow[\s\S]*?ccePrintBar\?\.attach\(printWindow\)/);
  assert.ok(!/printWindow\.document\.write/.test(read('show-office.js')),'show-office writes through writePrintWindow');
});

test('hay price is 6–8 BD/bundle with the same layout as the Teben row (v4.78.2)',()=>{
  const html=read('index.html');
  assert.ok(html.includes('6.000–8.000</span> BD<span style="font-size:10px;color:var(--muted)"> /bundle</span>'));
  assert.ok(!html.includes('11.000 BD/bundle'));
  const core=read('app-core.js');
  assert.ok(core.includes("feed_hay:{en:'Hay',ar:'هيي',price:'6–8',unit:'/bundle'}"));
  assert.match(read('src/components/i18n-dom/i18n-dom.js'),/'Hay': 'هيي'/);
  assert.ok(!core.includes('Hay (11 BD'));
  assert.ok(html.includes('id="lv-sand"')&&html.includes('1.200 BD<span style="font-size:10px;color:var(--muted)"> /load</span>'));
  assert.ok(html.indexOf('id="lv-sand"')>html.indexOf('id="lv-wooddust"'));
  assert.ok(core.includes("services.push('Feed - Sand (1.2 BD/load)')"));
});
