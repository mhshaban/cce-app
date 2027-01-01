// Regression tests for stored XSS in the Edit Session modal and for jsStr()
// inside double-quoted onclick attributes. Local only: no network, fake data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const core=fs.readFileSync(path.join(root,'app-core.js'),'utf8');
const slice=(startMarker,endMarker)=>{
  const start=core.indexOf(startMarker);
  const end=core.indexOf(endMarker,start+1);
  assert.ok(start>=0,`missing ${startMarker}`);
  assert.ok(end>start,`missing boundary ${endMarker}`);
  return core.slice(start,end);
};
const helpers=slice('function decodeLegacyEntities','function userSafeError');
const editSchedule=slice('async function openEditSchedule','async function updateSchedule');

// Minimal HTML attribute decoder (what the browser does to an attribute value).
const decodeAttr=s=>s.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');

function renderEditSchedule(row){
  let html='';
  const context={String,Number,Object,JSON,Math,
    openModal:(title,body)=>{html=body;},
    horses:[{horse_name:'Fake Horse'}],instructors_data:[],schedule_data:[row],
    normText:v=>String(v||'').trim().toLowerCase(),
    normalizeActivityCategory:v=>String(v||''),
    activeInstructorOptions:()=>'<option value="">—</option>',
    syncScheduleInstructorField:()=>{},
    alert:()=>{throw new Error('row not found');}};
  vm.runInNewContext(`${helpers}\n${editSchedule}\nopenEditSchedule(${JSON.stringify(row.id)});`,context);
  return html;
}
const attrValue=(html,id)=>{
  const m=html.match(new RegExp(`id="${id}" value="([^"]*)"`));
  assert.ok(m,`value attribute for #${id} is not a single well-formed double-quoted attribute`);
  return decodeAttr(m[1]);
};
const fakeRow=over=>({id:101,date:'2027-01-05',start_time:'09:00',end_time:'09:45',activity:'Lesson',
  horse_name:'Fake Horse',customer_name:'Fake Rider',notes:'',status:'Scheduled',instructor:'',...over});

test('Edit Session escapes customer_name and notes (public booking names reach this modal)',()=>{
  const payload='"><img src=x onerror="alert(1)">';
  const html=renderEditSchedule(fakeRow({customer_name:payload,notes:`</div><script>alert(2)</script>'"`}));
  assert.doesNotMatch(html,/<img/i);
  assert.doesNotMatch(html,/<script/i);
  assert.equal(attrValue(html,'sc-customer'),payload);
  assert.equal(attrValue(html,'sc-notes'),`</div><script>alert(2)</script>'"`);
});

test('Edit Session keeps ordinary and legacy-entity values displayed as before',()=>{
  const html=renderEditSchedule(fakeRow({customer_name:'Rider & Son — A',notes:'&#8212; legacy &amp; note'}));
  assert.equal(attrValue(html,'sc-customer'),'Rider & Son — A');
  assert.equal(attrValue(html,'sc-notes'),'— legacy & note');
  const empty=renderEditSchedule(fakeRow({customer_name:null,notes:undefined}));
  assert.equal(attrValue(empty,'sc-customer'),'');
  assert.equal(attrValue(empty,'sc-notes'),'');
  assert.match(html,/onclick="updateSchedule\('101'\)"/);
});

test('Edit Session template never interpolates customer_name or notes raw',()=>{
  assert.doesNotMatch(editSchedule,/value="\$\{r\.(customer_name|notes)/);
  assert.match(editSchedule,/value="\$\{esc\(r\.customer_name\|\|''\)\}"/);
  assert.match(editSchedule,/value="\$\{esc\(r\.notes\|\|''\)\}"/);
});

test('jsStr output is safe inside onclick="..." and decodes to the exact JS string',()=>{
  const context={String,Number,Object,JSON};
  vm.runInNewContext(helpers,context);
  for(const value of ['','Active','Coach "A"',`Say "hi" & it's <b>`,'</button><img src=x onerror=alert(1)>',null]){
    const out=context.jsStr(value);
    assert.doesNotMatch(out,/["<>]/,'raw quote or angle bracket would break the attribute');
    assert.equal(JSON.parse(decodeAttr(out)),String(value??''));
  }
  // Every jsStr() call site sits inside a double-quoted onclick attribute.
  const sites=[...core.matchAll(/onclick="[^"]*\$\{jsStr\(/g)].length;
  const all=[...core.matchAll(/\$\{jsStr\(/g)].length;
  assert.ok(all>0);
  assert.equal(sites,all,'jsStr used outside a double-quoted onclick attribute: review its escaping');
});
