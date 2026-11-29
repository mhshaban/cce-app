// Show Office printable scoring forms.
// Builds A4-landscape paper forms (judge scoring sheet, jump-off sheet and
// class results sheet) that mirror the app's scoring rules, so judges can
// score by hand in parallel with the Judge Panel and cross-check the totals.
// Pure HTML builder plus a small print-window helper; no data is written.
(function () {
  'use strict';

  window.CCE = window.CCE || {};
  const showOffice = window.CCE.showOffice = window.CCE.showOffice || {};
  const ROWS_PER_SHEET = 20;
  const BLANK_FENCE_COLUMNS = 14;
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو',
    'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  const text = value => String(value == null ? '' : value).trim();
  const esc = value => text(value).replace(/[&<>'"]/g, character => (
    {'&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'}[character]));
  const num = (value, fallback) => {
    const number = Number(value);
    return value == null || value === '' || !Number.isFinite(number) ? fallback : number;
  };
  const trimNumber = value => String(Number(Number(value).toFixed(2)));

  function dateLabels(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text(value));
    if (!match) return {en: text(value), ar: ''};
    const day = Number(match[3]);
    const month = Number(match[2]) - 1;
    return {en: `${day} ${MONTHS[month]} ${match[1]}`, ar: `${day} ${MONTHS_AR[month]} ${match[1]}`};
  }

  function classRules(row) {
    const source = row && typeof row === 'object' ? row : {};
    const fences = num(source.fence_count, null);
    const accumulator = text(source.scoring_format) === 'accumulator_joker';
    return Object.freeze({
      number: text(source.class_number),
      name: text(source.class_name),
      height: num(source.height_cm, null),
      allowed: num(source.allowed_time_seconds, null),
      limit: num(source.time_limit_seconds, null),
      jumpOff: source.jump_off === true || source.jump_off === 'true',
      fences: fences && fences > 0 ? Math.min(fences, 50) : null,
      accumulator,
      joker: accumulator ? num(source.joker_fence_number, fences) : null,
      knockdown: num(source.knockdown_fault_value, 4),
      refusal: num(source.refusal_fault_value, 4),
      eliminateAfter: num(source.refusals_before_elimination, 3)
    });
  }

  function sortEntries(entries) {
    return (Array.isArray(entries) ? entries : []).slice().sort((a, b) =>
      num(a?.start_number, 1e9) - num(b?.start_number, 1e9)
      || text(a?.rider_name).localeCompare(text(b?.rider_name)));
  }

  function chunks(entries) {
    if (!entries.length) return [[]];
    const result = [];
    for (let index = 0; index < entries.length; index += ROWS_PER_SHEET) {
      result.push(entries.slice(index, index + ROWS_PER_SHEET));
    }
    return result;
  }

  const CSS = `
@page{size:297mm 210mm;margin:0}
:root{--navy:#1E2B4A;--gold:#C9A24C;--gold-dark:#A8842F;--cream:#FCFAF4;--line:#8a93a8}
*{margin:0;padding:0;box-sizing:border-box}
html,body{font-family:'Cairo',sans-serif;color:var(--navy);background:#e9ecf2;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.toolbar{position:sticky;top:0;z-index:2;display:flex;gap:10px;align-items:center;justify-content:center;padding:10px;background:var(--navy);color:#fff;font-size:14px}
.toolbar button{font:inherit;font-weight:700;border:0;border-radius:8px;padding:8px 18px;background:var(--gold);color:var(--navy);cursor:pointer}
.page{width:297mm;height:210mm;padding:7mm 9mm;margin:8mm auto;position:relative;overflow:hidden;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.15)}
@media print{html,body{background:#fff}.toolbar{display:none}.page{margin:0;box-shadow:none;break-after:page}.page:last-child{break-after:auto}}
.hd{display:flex;align-items:stretch;height:25mm;border:.5mm solid var(--navy);border-radius:2mm;overflow:hidden}
.logo{width:30mm;background:var(--navy);display:flex;align-items:center;justify-content:center}
.logo img{max-height:21mm;max-width:26mm}
.ttl{flex:1;min-width:0;padding:1.2mm 4mm;border-left:1.2mm solid var(--gold);display:flex;flex-direction:column;justify-content:center}
.t1{display:flex;justify-content:space-between;align-items:baseline;gap:4mm}
.t1 h1{font-size:6mm;font-weight:900;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.t1 .ar{color:var(--gold-dark);font-size:6mm;font-weight:900;white-space:nowrap}
.comp{font-size:3.2mm;line-height:1.4;font-weight:700;color:#4a5570;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.meta{display:flex;gap:1.6mm;margin-top:1mm;flex-wrap:nowrap}
.chip{font-size:2.8mm;line-height:1.45;font-weight:700;background:var(--cream);border:.3mm solid var(--gold);border-radius:1.2mm;padding:.2mm 1.8mm;white-space:nowrap}
.chip b{color:var(--gold-dark);font-weight:800}
.side{width:46mm;border-left:.4mm solid var(--navy);padding:1.5mm 3mm;font-size:2.9mm;font-weight:700;display:flex;flex-direction:column;justify-content:space-around}
.side div{display:flex;justify-content:space-between;align-items:flex-end;gap:2mm;white-space:nowrap}
.side .fill{flex:1;border-bottom:.3mm solid var(--line);height:4mm}
table{width:100%;border-collapse:collapse;margin-top:2.5mm;table-layout:fixed}
th{background:var(--navy);color:#fff;font-size:2.7mm;font-weight:700;line-height:1.05;height:10mm;border:.3mm solid var(--navy);padding:0 .5mm}
th small{display:block;color:var(--gold);font-weight:700;font-size:2.5mm}
th.f{background:#2c3b60;font-size:3.6mm;font-weight:900}
th.f small{font-size:2.2mm}
th.f.blank{background:#fff}
th.j{background:var(--gold);color:var(--navy)}
th.j small{color:var(--navy)}
td{border:.3mm solid var(--line);height:6.95mm;font-size:3mm;padding:0 1mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
td.n{text-align:center;font-weight:800;background:var(--cream)}
td.jk{background:#fbf3df}
tr:nth-child(5n+1) td{border-bottom:.55mm solid var(--navy)}
td.sum{background:#f6f1e3}
.ft{display:flex;justify-content:space-between;align-items:flex-end;margin-top:2mm;gap:5mm}
.lg{font-size:2.65mm;font-weight:600;line-height:1.35;color:#3b4766;flex:1}
.lg b{color:var(--navy);font-weight:800}
.lg .rtl{direction:rtl;text-align:right}
.sig{display:flex;gap:5mm;font-size:2.8mm;font-weight:700}
.sig div{width:46mm;border-top:.3mm solid var(--navy);padding-top:.5mm;text-align:center}
.cp{display:flex;gap:4mm;margin-top:2.5mm;height:153mm}
.arena{flex:1;display:flex;flex-direction:column;min-width:0}
.arena-meta{display:flex;gap:4mm;font-size:2.8mm;font-weight:700;margin-bottom:1.2mm;white-space:nowrap}
.arena-meta span{display:flex;gap:1mm;align-items:flex-end}
.arena-meta i{display:inline-block;width:13mm;border-bottom:.3mm solid var(--line);height:3.6mm}
.grid{flex:1;position:relative;border:.6mm solid var(--navy);border-radius:1.5mm;background-color:#fff;
background-image:linear-gradient(rgba(30,43,74,.22) .25mm,transparent .25mm),linear-gradient(90deg,rgba(30,43,74,.22) .25mm,transparent .25mm),linear-gradient(rgba(30,43,74,.08) .2mm,transparent .2mm),linear-gradient(90deg,rgba(30,43,74,.08) .2mm,transparent .2mm);
background-size:25mm 25mm,25mm 25mm,5mm 5mm,5mm 5mm;background-position:-.25mm -.25mm}
.gate{position:absolute;bottom:-.6mm;left:12mm;width:22mm;height:2.4mm;background:var(--gold);border-radius:.6mm}
.gate-l{position:absolute;bottom:3mm;left:12mm;font-size:2.4mm;font-weight:800;color:var(--gold-dark);background:#fff;padding:0 1mm}
.cside{width:84mm;display:flex;flex-direction:column;gap:2.2mm}
.cside table{margin-top:0}
.cside th{height:7.5mm;font-size:2.5mm}
.cside th small{font-size:2.2mm}
.cside td{height:5.3mm;font-size:2.8mm}
.box{border:.4mm solid var(--navy);border-radius:1.5mm;padding:1.4mm 2.5mm;font-size:2.75mm;font-weight:700;line-height:1.5}
.box h3{font-size:3mm;font-weight:900;color:var(--gold-dark);margin-bottom:.4mm}
.box .ln{display:flex;justify-content:space-between;gap:2mm;align-items:flex-end;white-space:nowrap}
.box .ln i{flex:1;border-bottom:.3mm solid var(--line);height:3.4mm;font-style:normal;text-align:center;font-weight:800}
.box small{display:block;font-size:2.35mm;color:#5a6680;font-weight:600;line-height:1.3}
.sym{display:grid;grid-template-columns:1fr 1fr;gap:.6mm 2mm}
.sym div{display:flex;align-items:center;gap:1.5mm;font-size:2.45mm;font-weight:700;white-space:nowrap}
.sym svg{width:9mm;height:4.6mm;flex:none}
`;

  function header(context, title, titleAr, sheetLabel) {
    const {rules, competition} = context;
    const date = dateLabels(competition.competition_date);
    const format = rules.accumulator
      ? 'Accumulator with Joker | تجميعي مع الجوكر'
      : 'Faults then Time | أخطاء ثم وقت';
    const chips = [
      `<b>Height</b> ${rules.height ? `${esc(rules.height)} cm` : '____'}`,
      `<b>Allowed time</b> ${rules.allowed ? `${esc(rules.allowed)} s` : '____'}`,
      `<b>Time limit</b> ${rules.limit ? `${esc(rules.limit)} s` : '____'}`,
      `<b>Fences</b> ${rules.fences || '____'}`,
      `<b>Format</b> ${format}`
    ];
    if (rules.accumulator) chips.push(`<b>Joker at fence</b> ${rules.joker || '____'}`);
    const officials = [
      competition.chief_judge ? `Chief Judge: ${esc(competition.chief_judge)}` : '',
      competition.course_designer ? `Course Designer: ${esc(competition.course_designer)}` : ''
    ].filter(Boolean);
    const comp = [esc(competition.competition_name), esc(date.en),
      date.ar ? `<bdi dir="rtl">${esc(date.ar)}</bdi>` : '', ...officials].filter(Boolean).join(' · ');
    return `<div class="hd"><div class="logo"><img src="${esc(context.logoUrl)}" alt=""></div>
<div class="ttl"><div class="t1"><h1>${title} · Class ${esc(rules.number)}: ${esc(rules.name)}</h1><span class="ar">${titleAr}</span></div>
<div class="comp">${comp}</div>
<div class="meta">${chips.map(chip => `<span class="chip">${chip}</span>`).join('')}</div></div>
<div class="side"><div>Sheet / ورقة <span class="fill">${sheetLabel ? `&nbsp;${esc(sheetLabel)}` : ''}</span></div><div>Start / البداية <span class="fill"></span></div><div>Judge / الحكم <span class="fill"></span></div></div></div>`;
  }

  function scoreSheet(context, entries, phase, sheetLabel) {
    const {rules} = context;
    const jumpOff = phase === 'jump_off';
    const fenceCount = rules.fences || BLANK_FENCE_COLUMNS;
    const fenceWidth = rules.accumulator ? 10 : (fenceCount <= 12 ? 8.2 : 7.4);
    const tail = rules.accumulator
      ? [['Joker', 'جوكر ✓', 12, 'jk'], ['Ref.', 'رفض', 10, ''], ['Points', 'النقاط', 17, 'sum']]
      : [['Ref.', 'رفض', 10, ''], ['Faults', 'الأخطاء', 16, 'sum']];
    tail.push(['Time (s)', 'الوقت ث', 22, 'sum'], ['E / RT / DNS', 'إقصاء/انسحاب', 18, '']);
    let head = `<th style="width:10mm">No.<small>رقم</small></th><th style="width:38mm">Rider<small>الفارس</small></th><th style="width:32mm">Horse<small>الحصان</small></th>`;
    for (let fence = 1; fence <= fenceCount; fence += 1) {
      const label = rules.fences ? fence : '&nbsp;';
      const points = rules.accumulator ? `<small>${fence} pt</small>` : '';
      head += `<th class="f${rules.fences ? '' : ' blank'}" style="width:${fenceWidth}mm">${label}${points}</th>`;
    }
    tail.forEach(([en, ar, width, kind]) => {
      head += `<th${kind === 'jk' ? ' class="j"' : ''} style="width:${width}mm">${en}<small>${ar}</small></th>`;
    });
    head += '<th>Notes<small>ملاحظات</small></th>';
    let body = '';
    for (let index = 0; index < ROWS_PER_SHEET; index += 1) {
      const entry = entries[index];
      body += `<tr><td class="n">${entry ? esc(entry.start_number) : ''}</td><td>${entry ? esc(entry.rider_name) : ''}</td><td>${entry ? esc(entry.horse_name) : ''}</td>`
        + '<td></td>'.repeat(fenceCount)
        + tail.map(([, , , kind]) => `<td class="${kind}"></td>`).join('')
        + '<td></td></tr>';
    }
    const k = trimNumber(rules.knockdown);
    const r = trimNumber(rules.refusal);
    const elim = trimNumber(rules.eliminateAfter);
    let legend;
    if (rules.accumulator) {
      legend = `<b>Mark each fence:</b> ✓ clear · X knockdown · R refusal. <b>Points</b> = sum of the numbers of clear fences (fence 1 = 1 pt, fence 2 = 2 pt …); a knockdown or refusal scores 0 for that fence only. If the rider jumps the <b>Joker</b> instead of the normal fence at its position, tick Joker: clear Joker = double that fence's number, knocked Joker = 0. Eliminated after <b>${elim} refusals</b>. Ranking: most points, then fastest time.`
        + `<div class="rtl">✓ سليم · X إسقاط · R رفض. النقاط = مجموع أرقام الحواجز السليمة، والإسقاط أو الرفض = صفر لذلك الحاجز فقط. إذا قفز الجوكر بدل الحاجز العادي: سليم = ضعف رقم الحاجز. الإقصاء بعد ${elim} رفض. الترتيب: الأكثر نقاطاً ثم الأسرع.</div>`;
    } else {
      const blankNote = rules.fences ? '' : ' Write the fence numbers in the header and cross out unused columns.';
      legend = `<b>Mark each fence:</b> ✓ clear · X knockdown (${k} faults) · R refusal (${r} faults). <b>Faults</b> = knockdowns × ${k} + refusals × ${r}. Eliminated after <b>${elim} refusals</b>. Time to 2 decimals. Allowed time is for reference only: the app does not add time faults. Ranking: fewest faults, then fastest time.${blankNote}`
        + `<div class="rtl">✓ سليم · X إسقاط (${k}) · R رفض (${r}). الأخطاء = الإسقاطات × ${k} + الرفض × ${r}. الإقصاء بعد ${elim} رفض. الترتيب: الأقل أخطاءً ثم الأسرع.</div>`;
    }
    const title = jumpOff ? 'Jump-Off Scoring Sheet' : (rules.jumpOff ? 'Round 1 Scoring Sheet' : 'Judge Scoring Sheet');
    const titleAr = jumpOff ? 'ورقة الجولة الفاصلة' : (rules.jumpOff ? 'ورقة الجولة الأولى' : 'ورقة تحكيم');
    return `<section class="page">${header(context, title, titleAr, sheetLabel)}
<table><tr>${head}</tr>${body}</table>
<div class="ft"><div class="lg">${legend}</div><div class="sig"><div>Judge signature<br>توقيع الحكم</div><div>Time of signing<br>وقت التوقيع</div></div></div></section>`;
  }

  function resultsSheet(context, sheetLabel) {
    const {rules} = context;
    const metric = rules.accumulator ? 'Points<small>النقاط</small>' : 'Faults<small>الأخطاء</small>';
    const columns = [['Place<small>المركز</small>', 14], ['No.<small>رقم</small>', 12], ['Rider<small>الفارس</small>', 52],
      ['Horse<small>الحصان</small>', 44], [`R1 ${metric}`, 20], ['R1 Time<small>وقت ج1</small>', 24]];
    if (rules.jumpOff) columns.push([`JO ${metric}`, 20], ['JO Time<small>وقت الفاصل</small>', 24]);
    columns.push(['Status<small>الحالة</small>', 20], ['App ✓<small>مطابق للتطبيق</small>', 20], ['Prize / Notes<small>جائزة / ملاحظات</small>', 0]);
    const head = columns.map(([label, width]) => `<th${width ? ` style="width:${width}mm"` : ''}>${label}</th>`).join('');
    const row = `<tr><td class="n"></td>${'<td></td>'.repeat(columns.length - 1)}</tr>`;
    let rule = rules.jumpOff ? 'Jump-off riders rank first (by jump-off score, then jump-off time), then the rest by first-round score, then time. ' : '';
    rule += rules.accumulator ? 'Most points, then fastest time.' : 'Fewest faults, then fastest time.';
    rule += ' Equal score and time = equal place. E / RT / DNS are not placed. Tick "App ✓" when the paper result matches the app.';
    let ruleAr = rules.jumpOff ? 'المشاركون في الفاصل أولاً ثم البقية. ' : '';
    ruleAr += rules.accumulator ? 'الأكثر نقاطاً ثم الأسرع.' : 'الأقل أخطاءً ثم الأسرع.';
    ruleAr += ' المقصى والمنسحب وغير المشارك بدون ترتيب. ضع علامة عند مطابقة النتيجة مع التطبيق.';
    return `<section class="page">${header(context, 'Class Results', 'النتائج النهائية', sheetLabel)}
<table><tr>${head}</tr>${row.repeat(ROWS_PER_SHEET)}</table>
<div class="ft"><div class="lg"><b>Ranking:</b> ${rule}<div class="rtl">${ruleAr}</div></div>
<div class="sig"><div>Chief Judge<br>رئيس الحكام</div><div>Show Office<br>مكتب المسابقة</div></div></div></section>`;
  }


  const SYMBOLS = [
    ['Vertical · عمودي', '<line x1="6" y1="12" x2="34" y2="12" stroke="#1E2B4A" stroke-width="3"/>'],
    ['Oxer · أوكسر', '<line x1="6" y1="7" x2="34" y2="7" stroke="#1E2B4A" stroke-width="3"/><line x1="6" y1="17" x2="34" y2="17" stroke="#1E2B4A" stroke-width="3"/>'],
    ['Triple bar · ثلاثي', '<line x1="6" y1="4" x2="34" y2="4" stroke="#1E2B4A" stroke-width="2.5"/><line x1="6" y1="12" x2="34" y2="12" stroke="#1E2B4A" stroke-width="2.5"/><line x1="6" y1="20" x2="34" y2="20" stroke="#1E2B4A" stroke-width="2.5"/>'],
    ['Water · ماء', '<path d="M4 12 q4 -6 8 0 t8 0 t8 0 t8 0" fill="none" stroke="#2F7FC1" stroke-width="2.5"/>'],
    ['Combination · مركب', '<line x1="4" y1="12" x2="12" y2="12" stroke="#1E2B4A" stroke-width="3"/><line x1="17" y1="12" x2="25" y2="12" stroke="#1E2B4A" stroke-width="3"/><line x1="30" y1="12" x2="38" y2="12" stroke="#1E2B4A" stroke-width="3"/><text x="8" y="23" font-size="7" text-anchor="middle" fill="#A8842F" font-weight="700">A</text><text x="21" y="23" font-size="7" text-anchor="middle" fill="#A8842F" font-weight="700">B</text><text x="34" y="23" font-size="7" text-anchor="middle" fill="#A8842F" font-weight="700">C</text>'],
    ['Direction · الاتجاه', '<line x1="5" y1="12" x2="31" y2="12" stroke="#1E2B4A" stroke-width="2"/><path d="M29 6 L37 12 L29 18 Z" fill="#1E2B4A"/>'],
    ['Start · البداية', '<line x1="20" y1="2" x2="20" y2="22" stroke="#1E2B4A" stroke-width="1.5" stroke-dasharray="2 2"/><text x="20" y="19" font-size="20" text-anchor="middle" fill="#1E7A46" font-weight="900" stroke="#fff" stroke-width="4" paint-order="stroke">S</text>'],
    ['Finish · النهاية', '<line x1="20" y1="2" x2="20" y2="22" stroke="#1E2B4A" stroke-width="1.5" stroke-dasharray="2 2"/><text x="20" y="19" font-size="20" text-anchor="middle" fill="#B3202A" font-weight="900" stroke="#fff" stroke-width="4" paint-order="stroke">F</text>'],
    ['Red flag right · الأحمر يمين', '<line x1="14" y1="3" x2="14" y2="22" stroke="#1E2B4A" stroke-width="1.5"/><path d="M14 3 L28 7 L14 11 Z" fill="#B3202A"/>'],
    ['White flag left · الأبيض يسار', '<line x1="14" y1="3" x2="14" y2="22" stroke="#1E2B4A" stroke-width="1.5"/><path d="M14 3 L28 7 L14 11 Z" fill="#fff" stroke="#1E2B4A" stroke-width="1"/>']
  ];

  function coursePlanSheet(context) {
    const {rules} = context;
    const count = rules.fences || BLANK_FENCE_COLUMNS;
    let rows = '';
    for (let fence = 1; fence <= count; fence += 1) {
      rows += `<tr><td class="n">${rules.fences ? fence : ''}</td><td></td><td></td><td></td><td></td></tr>`;
    }
    if (rules.accumulator) rows += '<tr><td class="n jk">J</td><td class="jk"></td><td class="jk"></td><td class="jk"></td><td class="jk"></td></tr>';
    const allowed = rules.allowed ? `${esc(rules.allowed)} s` : '';
    const limit = rules.limit ? `${esc(rules.limit)} s` : '';
    const jumpOff = rules.jumpOff ? `<div class="box"><h3>Jump-Off · الجولة الفاصلة</h3>
<div class="ln">Fences · الحواجز <i></i></div>
<div class="ln">Length · الطول (m) <i></i> Allowed · المسموح (s) <i></i></div></div>` : '';
    const symbols = SYMBOLS.map(([label, svg]) => `<div><svg viewBox="0 0 40 24">${svg}</svg>${label}</div>`).join('');
    return `<section class="page">${header(context, 'Course Plan', 'مخطط الكورس', '')}
<div class="cp"><div class="arena">
<div class="arena-meta"><span>Arena · الساحة <i></i> × <i></i> m</span><span>1 square · المربع = <i></i> m</span><span>Speed · السرعة <i></i> m/min</span></div>
<div class="grid"><span class="gate-l">Entry · المدخل</span><span class="gate"></span></div></div>
<div class="cside">
<table><tr><th style="width:9mm">No.<small>رقم</small></th><th>Type<small>النوع</small></th><th style="width:13mm">Height<small>الارتفاع</small></th><th style="width:13mm">Spread<small>العرض</small></th><th style="width:15mm">Distance<small>المسافة</small></th></tr>${rows}</table>
<div class="box"><h3>Course · الكورس</h3>
<div class="ln">Length · الطول (m) <i></i></div>
<div class="ln">Speed · السرعة (m/min) <i></i></div>
<div class="ln">Allowed time · الوقت المسموح <i>${allowed}</i> Limit · الحد <i>${limit}</i></div>
<small>Allowed time = length ÷ speed × 60</small><small dir="rtl" style="text-align:right">الوقت المسموح = الطول ÷ السرعة × 60</small></div>
${jumpOff}
<div class="box"><div class="sym">${symbols}</div></div>
<div class="sig" style="margin-top:auto"><div>Course Designer<br>مصمم الكورس</div></div>
</div></div></section>`;
  }

  // Returns the full printable HTML document for one class.
  // options: {competition, classRow, entries, withEntries, logoUrl, kind}
  // kind 'course' prints only the course plan; otherwise the scoring forms.
  function buildDocument(options = {}) {
    const rules = classRules(options.classRow);
    const competition = options.competition && typeof options.competition === 'object' ? options.competition : {};
    const context = {rules, competition, logoUrl: text(options.logoUrl) || 'icons/logo-gold.png'};
    const entries = options.withEntries ? sortEntries(options.entries) : [];
    const groups = chunks(entries);
    const label = index => (groups.length > 1 ? `${index + 1} / ${groups.length}` : '');
    const pages = [];
    const course = options.kind === 'course';
    if (course) pages.push(coursePlanSheet(context));
    else groups.forEach((group, index) => pages.push(scoreSheet(context, group, 'first_round', label(index))));
    if (!course && rules.jumpOff) groups.forEach((group, index) => pages.push(scoreSheet(context, [], 'jump_off', label(index))));
    if (!course) groups.forEach((group, index) => pages.push(resultsSheet(context, label(index))));
    const kind = options.withEntries ? 'with entries' : 'blank';
    const title = course
      ? `Class ${rules.number} ${rules.name} — course plan`
      : `Class ${rules.number} ${rules.name} — scoring forms (${kind})`;
    return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=block" rel="stylesheet">
<style>${CSS}</style></head><body>
<div class="toolbar"><span>${esc(title)} · ${pages.length} page${pages.length === 1 ? '' : 's'} · A4 landscape</span><button type="button" onclick="window.print()">🖨️ Print</button></div>
${pages.join('\n')}
<script>(document.fonts ? document.fonts.ready : Promise.resolve()).then(function(){document.body.setAttribute('data-ready','1');setTimeout(function(){window.print()},300)});<\/script>
</body></html>`;
  }

  function openPrintWindow(documentHtml) {
    const printWindow = window.open('', '_blank');
    if (!printWindow) throw new Error('The browser blocked the print window. Allow pop-ups for this site and try again.');
    printWindow.document.open();
    printWindow.document.write(documentHtml);
    printWindow.document.close();
    return printWindow;
  }

  showOffice.scoringForms = Object.freeze({
    ROWS_PER_SHEET,
    classRules,
    buildDocument,
    openPrintWindow
  });
})();
