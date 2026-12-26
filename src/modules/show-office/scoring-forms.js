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
    const phaseOneRaw = num(source.phase_one_fences, null);
    const fenceTotal = fences && fences > 0 ? Math.min(fences, 50) : null;
    const phaseOne = !accumulator && fenceTotal && phaseOneRaw > 0 && phaseOneRaw < fenceTotal ? phaseOneRaw : null;
    return Object.freeze({
      number: text(source.class_number),
      name: text(source.class_name),
      height: num(source.height_cm, null),
      allowed: num(source.allowed_time_seconds, null),
      limit: num(source.time_limit_seconds, null),
      // Two Phase classes score phase 2 in the jump-off round, but print as one round in two parts.
      jumpOff: !phaseOne && (source.jump_off === true || source.jump_off === 'true'),
      twoPhase: Boolean(phaseOne),
      phaseOne,
      fences: fenceTotal,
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
th.f.p2{background:var(--gold);color:var(--navy)}
th.f.p2 small{color:var(--navy)}
th.p2s,td.p2s{border-left:.9mm solid var(--gold-dark)}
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
.grid.drawn{background:#fff;display:flex;align-items:center;justify-content:center;padding:1.5mm}
.grid.drawn svg{width:100%;height:100%}
.cside{width:84mm;display:flex;flex-direction:column;gap:2.2mm}
.cside table{margin-top:0}
.cside th{height:7.5mm;font-size:2.5mm}
.cside th small{font-size:2.2mm}
.cside td{height:var(--rh,5.3mm);font-size:2.6mm}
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
      : rules.twoPhase
        ? `Two Phase ${rules.phaseOne} + ${rules.fences - rules.phaseOne} | مرحلتين`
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

  // Two Phase: one sheet, phase 1 fences then phase 2 fences, separate faults/time per phase.
  function twoPhaseSheet(context, entries, sheetLabel) {
    const {rules} = context;
    const total = rules.fences;
    const phaseOne = rules.phaseOne;
    const fenceWidth = 7.4;
    const tail = [['Ref.', 'رفض', 9, ''], ['Ph 1 Faults', 'أخطاء الأولى', 14, 'sum'], ['Ph 1 Time', 'وقت الأولى', 17, 'sum'],
      ['Ph 2 Faults', 'أخطاء الثانية', 14, 'sum'], ['Ph 2 Time', 'وقت الثانية', 17, 'sum'], ['E / RT / DNS', 'إقصاء/انسحاب', 16, '']];
    let head = `<th style="width:9mm">No.<small>رقم</small></th><th style="width:34mm">Rider<small>الفارس</small></th><th style="width:28mm">Horse<small>الحصان</small></th>`;
    for (let fence = 1; fence <= total; fence += 1) {
      const second = fence > phaseOne;
      const cls = `f${second ? ' p2' : ''}${fence === phaseOne + 1 ? ' p2s' : ''}`;
      head += `<th class="${cls}" style="width:${fenceWidth}mm">${fence}<small>${second ? 'Ph 2' : 'Ph 1'}</small></th>`;
    }
    tail.forEach(([en, ar, width, kind]) => {
      head += `<th style="width:${width}mm">${en}<small dir="rtl">${ar}</small></th>`;
    });
    head += '<th>Notes<small>ملاحظات</small></th>';
    let body = '';
    for (let index = 0; index < ROWS_PER_SHEET; index += 1) {
      const entry = entries[index];
      let cells = '';
      for (let fence = 1; fence <= total; fence += 1) cells += fence === phaseOne + 1 ? '<td class="p2s"></td>' : '<td></td>';
      body += `<tr><td class="n">${entry ? esc(entry.start_number) : ''}</td><td>${entry ? esc(entry.rider_name) : ''}</td><td>${entry ? esc(entry.horse_name) : ''}</td>`
        + cells
        + tail.map(([, , , kind]) => `<td class="${kind}"></td>`).join('')
        + '<td></td></tr>';
    }
    const k = trimNumber(rules.knockdown);
    const r = trimNumber(rules.refusal);
    const elim = trimNumber(rules.eliminateAfter);
    const second = `${phaseOne + 1}–${total}`;
    const legend = `<b>Two Phase:</b> fences 1–${phaseOne} are phase 1, fences ${second} are phase 2 (gold). Only riders <b>clear in phase 1</b> continue straight to phase 2; the others stop after fence ${phaseOne}. ✓ clear · X knockdown (${k}) · R refusal (${r}). Eliminated after <b>${elim} refusals</b>. Ranking: phase 2 riders first, by phase 2 faults then phase 2 time; then the rest by phase 1 faults, then phase 1 time.`
      + `<div class="rtl">مرحلتين: الحواجز 1–${phaseOne} المرحلة الأولى، و${second} المرحلة الثانية (ذهبي). اللي ما عنده أخطاء في المرحلة الأولى يكمل مباشرة للمرحلة الثانية، والباقي يوقف بعد الحاجز ${phaseOne}. ✓ سليم · X إسقاط (${k}) · R رفض (${r}). الإقصاء بعد ${elim} رفض. الترتيب: أصحاب المرحلة الثانية أولاً بأخطائها ثم وقتها، ثم البقية بأخطاء ووقت المرحلة الأولى.</div>`;
    return `<section class="page">${header(context, 'Scoring Sheet', 'ورقة تحكيم مرحلتين', sheetLabel)}
<table><tr>${head}</tr>${body}</table>
<div class="ft"><div class="lg">${legend}</div><div class="sig"><div>Judge signature<br>توقيع الحكم</div><div>Time of signing<br>وقت التوقيع</div></div></div></section>`;
  }

  function resultsSheet(context, sheetLabel) {
    const {rules} = context;
    const metric = rules.accumulator ? 'Points<small>النقاط</small>' : 'Faults<small>الأخطاء</small>';
    const columns = [['Place<small>المركز</small>', 14], ['No.<small>رقم</small>', 12], ['Rider<small>الفارس</small>', 52],
      ['Horse<small>الحصان</small>', 44]];
    if (rules.twoPhase) {
      columns.push(['Ph 1 Faults<small dir="rtl">أخطاء الأولى</small>', 20], ['Ph 1 Time<small dir="rtl">وقت الأولى</small>', 22],
        ['Ph 2 Faults<small dir="rtl">أخطاء الثانية</small>', 20], ['Ph 2 Time<small dir="rtl">وقت الثانية</small>', 22]);
    } else columns.push([`R1 ${metric}`, 20], ['R1 Time<small>وقت ج1</small>', 24]);
    if (rules.jumpOff) columns.push([`JO ${metric}`, 20], ['JO Time<small>وقت الفاصل</small>', 24]);
    columns.push(['Status<small>الحالة</small>', 20], ['App ✓<small>مطابق للتطبيق</small>', 20], ['Prize / Notes<small>جائزة / ملاحظات</small>', 0]);
    const head = columns.map(([label, width]) => `<th${width ? ` style="width:${width}mm"` : ''}>${label}</th>`).join('');
    const row = `<tr><td class="n"></td>${'<td></td>'.repeat(columns.length - 1)}</tr>`;
    let rule = rules.jumpOff ? 'Jump-off riders rank first (by jump-off score, then jump-off time), then the rest by first-round score, then time. ' : '';
    if (rules.twoPhase) rule = 'Phase 2 riders rank first (by phase 2 faults, then phase 2 time), then the rest by phase 1 faults, then phase 1 time.';
    else rule += rules.accumulator ? 'Most points, then fastest time.' : 'Fewest faults, then fastest time.';
    rule += ' Equal score and time = equal place. E / RT / DNS are not placed. Tick "App ✓" when the paper result matches the app.';
    let ruleAr = rules.jumpOff ? 'المشاركون في الفاصل أولاً ثم البقية. ' : '';
    if (rules.twoPhase) ruleAr = 'أصحاب المرحلة الثانية أولاً (بأخطائها ثم وقتها)، ثم البقية بأخطاء ووقت المرحلة الأولى.';
    else ruleAr += rules.accumulator ? 'الأكثر نقاطاً ثم الأسرع.' : 'الأقل أخطاءً ثم الأسرع.';
    ruleAr += ' المقصى والمنسحب وغير المشارك بدون ترتيب. ضع علامة عند مطابقة النتيجة مع التطبيق.';
    return `<section class="page">${header(context, 'Class Results', 'النتائج النهائية', sheetLabel)}
<table><tr>${head}</tr>${row.repeat(ROWS_PER_SHEET)}</table>
<div class="ft"><div class="lg"><b>Ranking:</b> ${rule}<div class="rtl">${ruleAr}</div></div>
<div class="sig"><div>Chief Judge<br>رئيس الحكام</div><div>Show Office<br>مكتب المسابقة</div></div></div></section>`;
  }


  // ---------- Course plan (designed in the app) ----------
  const FENCE_TYPES = Object.freeze([
    ['vertical', 'Vertical', 'عمودي'],
    ['oxer', 'Oxer', 'أوكسر'],
    ['triple_bar', 'Triple bar', 'ثلاثي'],
    ['wall', 'Wall', 'جدار'],
    ['water', 'Water', 'ماء'],
    ['liverpool', 'Liverpool', 'ليفربول'],
    ['joker', 'Joker', 'جوكر']
  ]);
  const FENCE_TYPE_IDS = FENCE_TYPES.map(([id]) => id);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const optionalNumber = (value, min, max) => {
    if (value == null || value === '') return null;
    const number = Number(value);
    return Number.isFinite(number) ? clamp(number, min, max) : null;
  };
  const round1 = value => Math.round(value * 10) / 10;

  function fenceTypeLabel(type) {
    const found = FENCE_TYPES.find(([id]) => id === type);
    return found ? `${found[1]} · ${found[2]}` : '';
  }

  function normalizeCoursePlan(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const width = optionalNumber(raw.arena?.width, 10, 200) || 60;
    const length = optionalNumber(raw.arena?.length, 10, 200) || 40;
    const point = (source, fallbackX, fallbackY) => ({
      x: round1(clamp(Number(source?.x ?? fallbackX) || 0, 0, width)),
      y: round1(clamp(Number(source?.y ?? fallbackY) || 0, 0, length)),
      angle: Math.round(((Number(source?.angle) || 0) % 360 + 360) % 360)
    });
    const fences = (Array.isArray(raw.fences) ? raw.fences : []).slice(0, 40).map((fence, index) => ({
      no: text(fence?.no).slice(0, 6) || String(index + 1),
      type: FENCE_TYPE_IDS.includes(fence?.type) ? fence.type : 'vertical',
      height: optionalNumber(fence?.height, 0, 250),
      spread: optionalNumber(fence?.spread, 0, 400),
      distance: optionalNumber(fence?.distance, 0, 500),
      ...point(fence, width / 2, length / 2)
    }));
    return {
      version: 1,
      arena: {width, length},
      speed: optionalNumber(raw.speed, 100, 600),
      length: optionalNumber(raw.length, 0, 5000),
      fences,
      start: point(raw.start, 6, length - 6),
      finish: point(raw.finish, width - 6, length - 6),
      jump_off: {
        fences: text(raw.jump_off?.fences).slice(0, 120),
        length: optionalNumber(raw.jump_off?.length, 0, 5000)
      },
      notes: text(raw.notes).slice(0, 300)
    };
  }

  // A starting layout for a new course: fences spread around the arena.
  function defaultCoursePlan(classRow) {
    const rules = classRules(classRow);
    const count = rules.fences || 8;
    const width = 60;
    const length = 40;
    const fences = [];
    for (let index = 0; index < count; index += 1) {
      const t = (index + 0.5) / count;
      const angle = t * Math.PI * 2;
      fences.push({
        no: String(index + 1), type: index % 3 === 1 ? 'oxer' : 'vertical',
        x: width / 2 + Math.cos(angle) * width * 0.33,
        y: length / 2 + Math.sin(angle) * length * 0.3,
        angle: Math.round((angle * 180 / Math.PI + 90) / 15) * 15
      });
    }
    if (rules.accumulator) fences.push({no: 'J', type: 'joker', x: width / 2, y: length / 2, angle: 0});
    return normalizeCoursePlan({
      arena: {width, length}, speed: 350, fences,
      start: {x: 8, y: length - 5, angle: 90}, finish: {x: width - 8, y: length - 5, angle: 90}
    });
  }

  // Straight-line distance start → fences in order → finish (metres).
  function measuredLength(plan) {
    const course = normalizeCoursePlan(plan);
    if (!course || !course.fences.length) return 0;
    const points = [course.start, ...course.fences.filter(fence => fence.type !== 'joker' || course.fences.length === 1), course.finish];
    let total = 0;
    for (let index = 1; index < points.length; index += 1) {
      total += Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
    }
    return Math.round(total);
  }

  function allowedTimeFor(length, speed) {
    return length > 0 && speed > 0 ? Math.ceil(length / speed * 60) : null;
  }

  function fenceShape(type) {
    const navy = '#1E2B4A';
    const bar = (y, color = navy) => `<line x1="-1.75" y1="${y}" x2="1.75" y2="${y}" stroke="${color}" stroke-width=".32" stroke-linecap="round"/>`;
    const poles = (y1, y2) => `<line x1="-1.9" y1="${y1}" x2="-1.9" y2="${y2}" stroke="${navy}" stroke-width=".22"/><line x1="1.9" y1="${y1}" x2="1.9" y2="${y2}" stroke="${navy}" stroke-width=".22"/>`;
    switch (type) {
      case 'oxer': return poles(-0.7, 0.7) + bar(-0.55) + bar(0.55);
      case 'triple_bar': return poles(-1, 1) + bar(-0.85) + bar(0) + bar(0.85);
      case 'wall': return `<rect x="-1.75" y="-.35" width="3.5" height=".7" fill="#B3202A" stroke="${navy}" stroke-width=".12"/>`;
      case 'water': return `<rect x="-2" y="-1.4" width="4" height="2.8" rx=".3" fill="#cfe5f6" stroke="#2F7FC1" stroke-width=".18"/>`;
      case 'liverpool': return `<rect x="-1.6" y="-.25" width="3.2" height="1.3" rx=".2" fill="#cfe5f6" stroke="#2F7FC1" stroke-width=".14"/>` + poles(-0.3, 0.3) + bar(0);
      case 'joker': return poles(-0.3, 0.3) + bar(0, '#C9A24C') + `<line x1="-1.75" y1="0" x2="1.75" y2="0" stroke="${navy}" stroke-width=".08" stroke-dasharray=".3 .3"/>`;
      default: return poles(-0.3, 0.3) + bar(0);
    }
  }

  // Draws the course as SVG in metres. options: {interactive, selected}
  function courseSvg(plan, options = {}) {
    const course = normalizeCoursePlan(plan);
    if (!course) return '';
    const {width, length} = course.arena;
    const pad = 1.5;
    let grid = '';
    for (let x = 5; x < width; x += 5) grid += `<line x1="${x}" y1="0" x2="${x}" y2="${length}" stroke="#1E2B4A" stroke-opacity="${x % 10 ? .07 : .16}" stroke-width=".08"/>`;
    for (let y = 5; y < length; y += 5) grid += `<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="#1E2B4A" stroke-opacity="${y % 10 ? .07 : .16}" stroke-width=".08"/>`;
    const interactive = options.interactive === true;
    const selected = text(options.selected);
    const marker = (key, point, letter, color) => {
      const active = selected === key;
      return `<g data-drag="${key}" transform="translate(${point.x} ${point.y})" style="${interactive ? 'cursor:move' : ''}">
<g transform="rotate(${point.angle})"><line x1="-2.2" y1="0" x2="2.2" y2="0" stroke="${color}" stroke-width=".22" stroke-dasharray=".5 .35"/></g>
${active ? '<circle r="2.2" fill="none" stroke="#C9A24C" stroke-width=".25" stroke-dasharray=".4 .3"/>' : ''}
<circle r="1.15" fill="#fff" stroke="${color}" stroke-width=".18"/><text y=".48" font-size="1.4" font-weight="900" text-anchor="middle" fill="${color}" font-family="Cairo,sans-serif">${letter}</text>
${interactive ? '<circle r="2.6" fill="transparent"/>' : ''}</g>`;
    };
    const fences = course.fences.map((fence, index) => {
      const key = `f${index}`;
      const active = selected === key;
      const radians = fence.angle * Math.PI / 180;
      // Number badge sits beside the fence, on its right-hand end.
      const lx = Math.cos(radians) * 3.1;
      const ly = Math.sin(radians) * 3.1;
      const badgeColor = fence.type === 'joker' ? '#C9A24C' : '#1E2B4A';
      return `<g data-drag="${key}" transform="translate(${fence.x} ${fence.y})" style="${interactive ? 'cursor:move' : ''}">
<g transform="rotate(${fence.angle})">${fenceShape(fence.type)}
<line x1="0" y1="2.7" x2="0" y2="1.35" stroke="#1E2B4A" stroke-width=".16"/><path d="M-.45 1.75 L0 1.05 L.45 1.75 Z" fill="#1E2B4A"/></g>
${active ? '<circle r="3.3" fill="none" stroke="#C9A24C" stroke-width=".25" stroke-dasharray=".4 .3"/>' : ''}
<circle cx="${round1(lx)}" cy="${round1(ly)}" r="1.05" fill="${badgeColor}"/><text x="${round1(lx)}" y="${round1(ly + 0.42)}" font-size="${fence.no.length > 2 ? 0.85 : 1.15}" font-weight="900" text-anchor="middle" fill="#fff" font-family="Cairo,sans-serif">${esc(fence.no)}</text>
${interactive ? '<circle r="3" fill="transparent"/>' : ''}</g>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${width + pad * 2} ${length + pad * 2}" preserveAspectRatio="xMidYMid meet">
<rect x="0" y="0" width="${width}" height="${length}" fill="#fdfbf5" stroke="#1E2B4A" stroke-width=".3" rx=".4"/>${grid}
${marker('start', course.start, 'S', '#1E7A46')}${marker('finish', course.finish, 'F', '#B3202A')}${fences}</svg>`;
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

  function coursePlanSheet(context, plan) {
    const {rules} = context;
    const course = plan ? normalizeCoursePlan(plan) : null;
    const cell = value => (value == null || value === '' ? '' : esc(value));
    let rows = '';
    let rowCount;
    if (course) {
      rowCount = Math.max(course.fences.length, 1);
      course.fences.forEach(fence => {
        const joker = fence.type === 'joker' ? ' jk' : '';
        rows += `<tr><td class="n${joker}">${esc(fence.no)}</td><td class="${joker.trim()}">${esc(fenceTypeLabel(fence.type))}</td><td class="${joker.trim()}">${fence.height == null ? '' : `${cell(fence.height)} cm`}</td><td class="${joker.trim()}">${fence.spread == null ? '' : `${cell(fence.spread)} cm`}</td><td class="${joker.trim()}">${fence.distance == null ? '' : `${cell(fence.distance)} m`}</td></tr>`;
      });
    } else {
      const count = rules.fences || BLANK_FENCE_COLUMNS;
      rowCount = count + (rules.accumulator ? 1 : 0);
      for (let fence = 1; fence <= count; fence += 1) {
        rows += `<tr><td class="n">${rules.fences ? fence : ''}</td><td></td><td></td><td></td><td></td></tr>`;
      }
      if (rules.accumulator) rows += '<tr><td class="n jk">J</td><td class="jk"></td><td class="jk"></td><td class="jk"></td><td class="jk"></td></tr>';
    }
    const rowHeight = clamp(74 / rowCount, 3.9, 5.3).toFixed(2);
    const allowed = rules.allowed ? `${esc(rules.allowed)} s` : '';
    const limit = rules.limit ? `${esc(rules.limit)} s` : '';
    const courseLength = course?.length ? `${cell(course.length)}` : '';
    const speed = course?.speed ? `${cell(course.speed)}` : '';
    const calculated = course ? allowedTimeFor(course.length, course.speed) : null;
    const jumpOff = rules.jumpOff ? `<div class="box"><h3>Jump-Off · الجولة الفاصلة</h3>
<div class="ln">Fences · الحواجز <i>${course ? esc(course.jump_off.fences) : ''}</i></div>
<div class="ln">Length · الطول (m) <i>${course?.jump_off.length ? cell(course.jump_off.length) : ''}</i> Allowed · المسموح (s) <i>${course && course.jump_off.length && course.speed ? allowedTimeFor(course.jump_off.length, course.speed) : ''}</i></div></div>` : '';
    const phaseBox = rules.twoPhase ? `<div class="box"><h3>Two Phase · مرحلتين</h3>
<div class="ln">Phase 1 · المرحلة الأولى <i>1–${rules.phaseOne}</i></div>
<div class="ln">Phase 2 · المرحلة الثانية <i>${rules.phaseOne + 1}–${rules.fences}</i></div>
<small>Clear in phase 1 → straight on to phase 2. No jump-off.</small></div>` : '';
    const symbols = SYMBOLS.map(([label, svg]) => `<div><svg viewBox="0 0 40 24">${svg}</svg>${label}</div>`).join('');
    const arenaW = course ? cell(course.arena.width) : '';
    const arenaL = course ? cell(course.arena.length) : '';
    const drawing = course
      ? `<div class="grid drawn">${courseSvg(course)}</div>`
      : '<div class="grid"></div>';
    const notes = course?.notes ? `<small>${esc(course.notes)}</small>` : '';
    return `<section class="page">${header(context, 'Course Plan', 'مخطط الكورس', '')}
<div class="cp"><div class="arena">
<div class="arena-meta"><span>Arena · الساحة <i>${arenaW}</i> × <i>${arenaL}</i> m</span><span>1 square · المربع = <i>${course ? '5' : ''}</i> m</span><span>Speed · السرعة <i>${speed}</i> m/min</span></div>
${drawing}</div>
<div class="cside">
<table style="--rh:${rowHeight}mm"><tr><th style="width:9mm">No.<small>رقم</small></th><th>Type<small>النوع</small></th><th style="width:13mm">Height<small>الارتفاع</small></th><th style="width:13mm">Spread<small>العرض</small></th><th style="width:15mm">Distance<small>المسافة</small></th></tr>${rows}</table>
<div class="box"><h3>Course · الكورس</h3>
<div class="ln">Length · الطول (m) <i>${courseLength}</i></div>
<div class="ln">Speed · السرعة (m/min) <i>${speed}</i></div>
<div class="ln">Allowed time · الوقت المسموح <i>${allowed}</i> Limit · الحد <i>${limit}</i></div>
<small>Allowed time = length ÷ speed × 60${calculated ? ` = ${calculated} s` : ''}</small><small dir="rtl" style="text-align:right">الوقت المسموح = الطول ÷ السرعة × 60</small>${notes}</div>
${jumpOff}${phaseBox}
<div class="box"><div class="sym">${symbols}</div></div>
<div class="sig" style="margin-top:auto"><div>Course Designer<br>مصمم الكورس</div></div>
</div></div></section>`;
  }

  // Returns the full printable HTML document for one class.
  // options: {competition, classRow, entries, withEntries, logoUrl, kind, useSavedCourse}
  // kind 'course' prints only the course plan (drawn from classRow.course_plan
  // when useSavedCourse is true, otherwise blank); any other kind prints the
  // scoring forms.
  function classPages(options = {}) {
    const rules = classRules(options.classRow);
    const competition = options.competition && typeof options.competition === 'object' ? options.competition : {};
    const context = {rules, competition, logoUrl: text(options.logoUrl) || 'icons/logo-gold.png'};
    const entries = options.withEntries ? sortEntries(options.entries) : [];
    const groups = chunks(entries);
    const label = index => (groups.length > 1 ? `${index + 1} / ${groups.length}` : '');
    const pages = [];
    const course = options.kind === 'course';
    if (course) pages.push(coursePlanSheet(context, options.useSavedCourse ? options.classRow?.course_plan : null));
    else if (rules.twoPhase) groups.forEach((group, index) => pages.push(twoPhaseSheet(context, group, label(index))));
    else groups.forEach((group, index) => pages.push(scoreSheet(context, group, 'first_round', label(index))));
    if (!course && rules.jumpOff) groups.forEach((group, index) => pages.push(scoreSheet(context, [], 'jump_off', label(index))));
    if (!course) groups.forEach((group, index) => pages.push(resultsSheet(context, label(index))));
    return {rules, pages};
  }

  function documentShell(title, pages) {
    return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=block" rel="stylesheet">
<style>${CSS}</style></head><body>
<div class="toolbar"><span>${esc(title)} · ${pages.length} page${pages.length === 1 ? '' : 's'} · A4 landscape</span><button type="button" onclick="window.print()">🖨️ Print</button></div>
${pages.join('\n')}
<script>(document.fonts ? document.fonts.ready : Promise.resolve()).then(function(){document.body.setAttribute('data-ready','1');setTimeout(function(){window.print()},300)});<\/script>
</body></html>`;
  }

  // options: {competition, classRow, entries, withEntries, logoUrl, kind, useSavedCourse}
  // kind 'course' prints only the course plan (drawn from classRow.course_plan
  // when useSavedCourse is true, otherwise blank); any other kind prints the
  // scoring forms.
  function buildDocument(options = {}) {
    const {rules, pages} = classPages(options);
    const kind = options.withEntries ? 'with entries' : 'blank';
    const title = options.kind === 'course'
      ? `Class ${rules.number} ${rules.name} — course plan`
      : `Class ${rules.number} ${rules.name} — scoring forms (${kind})`;
    return documentShell(title, pages);
  }

  // Every class of one show in a single print job, in class order.
  // options: {competition, classes: [{classRow, entries}], withEntries, logoUrl, kind}
  // kind 'course' prints each class's saved course plan (blank plan when none).
  function buildShowDocument(options = {}) {
    const competition = options.competition && typeof options.competition === 'object' ? options.competition : {};
    const items = (Array.isArray(options.classes) ? options.classes : []).filter(item => item && item.classRow);
    if (!items.length) throw new Error('This show has no classes to print yet.');
    const course = options.kind === 'course';
    const pages = [];
    items.forEach(item => {
      pages.push(...classPages({
        competition,
        classRow: item.classRow,
        entries: item.entries,
        withEntries: Boolean(options.withEntries),
        logoUrl: options.logoUrl,
        kind: course ? 'course' : 'scoring',
        useSavedCourse: course
      }).pages);
    });
    const name = text(competition.competition_name) || 'Show';
    const kind = course ? 'course plans' : options.withEntries ? 'scoring forms with entries' : 'blank scoring forms';
    return documentShell(`${name} — all classes, ${kind}`, pages);
  }


  // ---------- Start list (portrait): rider, horse and stable per class ----------
  const START_LIST_CSS = `
@page{size:A4 portrait;margin:10mm}
:root{--navy:#1E2B4A;--gold:#C9A24C;--gold-dark:#A8842F;--cream:#FCFAF4;--line:#d9d2c3}
*{margin:0;padding:0;box-sizing:border-box}
html,body{font-family:'Cairo',sans-serif;color:var(--navy);background:#e9ecf2;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.toolbar{position:sticky;top:0;z-index:2;display:flex;gap:10px;align-items:center;justify-content:center;padding:10px;background:var(--navy);color:#fff;font-size:14px}
.toolbar button{font:inherit;font-weight:700;border:0;border-radius:8px;padding:8px 18px;background:var(--gold);color:var(--navy);cursor:pointer}
.sheet{width:210mm;min-height:297mm;margin:8mm auto;padding:10mm;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.15)}
@media print{html,body{background:#fff}.toolbar{display:none}.sheet{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}}
.hd{display:flex;align-items:stretch;height:24mm;border:.5mm solid var(--navy);border-radius:2mm;overflow:hidden;margin-bottom:5mm}
.logo{width:28mm;background:var(--navy);display:flex;align-items:center;justify-content:center}
.logo img{max-height:20mm;max-width:24mm}
.ttl{flex:1;min-width:0;padding:1.5mm 4mm;border-left:1.2mm solid var(--gold);display:flex;flex-direction:column;justify-content:center}
.t1{display:flex;justify-content:space-between;align-items:baseline;gap:4mm}
.t1 h1{font-size:6.4mm;font-weight:900;line-height:1.15}
.t1 .ar{color:var(--gold-dark);font-size:6mm;font-weight:900;white-space:nowrap}
.comp{font-size:3.3mm;font-weight:700;color:#4a5570;line-height:1.5}
.cls{break-inside:avoid;margin-bottom:4mm}
.cls.long{break-inside:auto}
.bar{display:flex;align-items:center;gap:3mm;background:var(--navy);color:#fff;border-radius:2mm 2mm 0 0;padding:1.8mm 3mm}
.bar .no{background:var(--gold);color:var(--navy);border-radius:1.4mm;min-width:8mm;height:8mm;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:4.2mm}
.bar h2{flex:1;font-size:4.4mm;font-weight:800;line-height:1.2}
.bar h2 small{display:block;font-size:2.8mm;font-weight:600;color:#d8dcea}
.bar .count{font-size:3mm;font-weight:800;color:var(--gold);white-space:nowrap}
table{width:100%;border-collapse:collapse;table-layout:fixed}
thead{display:table-header-group}
th{background:var(--cream);color:var(--gold-dark);font-size:2.8mm;font-weight:800;text-align:left;padding:1mm 2.5mm;border-bottom:.5mm solid var(--gold)}
th small{font-weight:700;color:#8a7a55;margin-left:1mm}
td{font-size:3.3mm;padding:1mm 2.5mm;border-bottom:.25mm solid var(--line);line-height:1.3;word-wrap:break-word}
tr{break-inside:avoid}
tbody tr:nth-child(even) td{background:#faf8f2}
th.n,td.n{width:13mm;text-align:center}
td.n{font-weight:900;color:var(--gold-dark);font-size:4mm}
td.r{font-weight:800}
td.h{font-style:italic}
td.s{color:#5a6680;font-size:3.1mm}
.empty td{color:#8a93a8;text-align:center;font-style:italic}
.ft{margin-top:3mm;font-size:2.8mm;color:#5a6680;display:flex;justify-content:space-between}
`;

  // options: {competition, classes: [{classRow, entries}], logoUrl}
  function buildStartListDocument(options = {}) {
    const competition = options.competition && typeof options.competition === 'object' ? options.competition : {};
    const items = (Array.isArray(options.classes) ? options.classes : []).filter(item => item && item.classRow);
    if (!items.length) throw new Error('There are no classes to print yet.');
    const date = dateLabels(competition.competition_date);
    const logo = esc(text(options.logoUrl) || 'icons/logo-gold.png');
    let total = 0;
    const sections = items.map(item => {
      const rules = classRules(item.classRow);
      const entries = sortEntries(item.entries);
      total += entries.length;
      const facts = [rules.height ? `${esc(rules.height)} cm` : '', rules.twoPhase ? 'Two Phase' : rules.jumpOff ? 'Jump-Off' : '',
        rules.accumulator ? 'Accumulator with Joker' : ''].filter(Boolean).join(' · ');
      const rows = entries.length
        ? entries.map(entry => `<tr><td class="n">${esc(entry.start_number)}</td><td class="r">${esc(entry.rider_name)}</td><td class="h">${esc(entry.horse_name)}</td><td class="s">${esc(text(entry.stable_name) || '–')}</td></tr>`).join('')
        : '<tr class="empty"><td colspan="4">No entries yet · لا يوجد متسابقين</td></tr>';
      return `<section class="cls${entries.length > 22 ? ' long' : ''}"><div class="bar"><span class="no">${esc(rules.number)}</span><h2>${esc(rules.name)}${facts ? `<small>${facts}</small>` : ''}</h2><span class="count">${entries.length} starter${entries.length === 1 ? '' : 's'}</span></div>
<table><thead><tr><th class="n">No.</th><th style="width:36%">Rider<small>الفارس</small></th><th style="width:30%">Horse<small>الحصان</small></th><th>Stable<small>الاسطبل</small></th></tr></thead><tbody>${rows}</tbody></table></section>`;
    }).join('\n');
    const name = text(competition.competition_name) || 'Show';
    const scope = items.length === 1 ? `Class ${text(items[0].classRow.class_number)} ${text(items[0].classRow.class_name)}` : 'all classes';
    const title = `${name} — start list, ${scope}`;
    const comp = [esc(name), esc(date.en), date.ar ? `<bdi dir="rtl">${esc(date.ar)}</bdi>` : '', competition.venue ? esc(competition.venue) : ''].filter(Boolean).join(' · ');
    return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=block" rel="stylesheet">
<style>${START_LIST_CSS}</style></head><body>
<div class="toolbar"><span>${esc(title)} · A4 portrait</span><button type="button" onclick="window.print()">🖨️ Print</button></div>
<div class="sheet"><div class="hd"><div class="logo"><img src="${logo}" alt=""></div><div class="ttl"><div class="t1"><h1>Start List</h1><span class="ar">كشف المتسابقين</span></div><div class="comp">${comp}</div></div></div>
${sections}
<div class="ft"><span>${items.length} class${items.length === 1 ? '' : 'es'} · ${total} starters</span><span>Country Club Equestrian</span></div></div>
<script>(document.fonts ? document.fonts.ready : Promise.resolve()).then(function(){document.body.setAttribute('data-ready','1');setTimeout(function(){window.print()},300)});<\/script>
</body></html>`;
  }

  // ---------- Results (portrait): placings from the Judge Panel ----------
  function rankingTime(ms) {
    const number = Number(ms);
    if (!Number.isInteger(number) || number <= 0) return '';
    return (number / 1000).toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  }

  function rankingCells(score, accumulator) {
    if (!score) return '<td class="f"></td><td class="t"></td>';
    const special = score.did_not_start ? 'DNS' : score.eliminated ? 'EL' : score.retired ? 'RT' : '';
    if (special) return `<td class="f sp">${special}</td><td class="t"></td>`;
    const value = accumulator ? score.points : score.faults;
    const shown = value == null ? '' : Number(value).toFixed(2).replace(/\.00$/, '');
    return `<td class="f">${esc(shown)}</td><td class="t">${esc(rankingTime(score.time_ms))}</td>`;
  }

  // options: {competition, classRow, rows (Judge Panel rows with placing, first_round, jump_off), logoUrl, finalized}
  function buildRankingDocument(options = {}) {
    const competition = options.competition && typeof options.competition === 'object' ? options.competition : {};
    const classRow = options.classRow && typeof options.classRow === 'object' ? options.classRow : null;
    if (!classRow) throw new Error('Select a class before printing its results.');
    const rows = (Array.isArray(options.rows) ? options.rows : []).slice().sort((left, right) =>
      (left.placing == null ? Number.MAX_SAFE_INTEGER : Number(left.placing))
      - (right.placing == null ? Number.MAX_SAFE_INTEGER : Number(right.placing))
      || Number(left.start_number) - Number(right.start_number));
    if (!rows.length) throw new Error('This class has no entries yet.');
    const rules = classRules(classRow);
    const second = rules.twoPhase || Boolean(classRow.jump_off);
    const firstName = rules.twoPhase ? 'Phase 1' : 'Round 1';
    const secondName = rules.twoPhase ? 'Phase 2' : 'Jump-Off';
    const unit = rules.accumulator ? 'Points' : 'Faults';
    const date = dateLabels(competition.competition_date);
    const logo = esc(text(options.logoUrl) || 'icons/logo-gold.png');
    const body = rows.map(row => {
      const place = row.placing == null ? '–' : String(row.placing);
      const medal = ['1', '2', '3'].includes(place) ? ` class="m${place}"` : '';
      return `<tr${medal}><td class="p">${esc(place)}</td><td class="n">${esc(row.start_number)}</td><td class="r">${esc(row.rider_name)}</td><td class="h">${esc(row.horse_name)}</td><td class="s">${esc(text(row.stable_name) || '–')}</td>${rankingCells(row.first_round, rules.accumulator)}${second ? rankingCells(row.jump_off, rules.accumulator) : ''}</tr>`;
    }).join('');
    const facts = [rules.height ? `${rules.height} cm` : '', rules.twoPhase ? 'Two Phase' : classRow.jump_off ? 'Jump-Off' : '',
      rules.accumulator ? 'Accumulator with Joker · most points, then time' : 'Faults, then time'].filter(Boolean).join(' · ');
    const status = options.finalized ? 'Final results' : 'Provisional results';
    const name = text(competition.competition_name) || 'Show';
    const title = `${name} — results, Class ${text(classRow.class_number)} ${text(classRow.class_name)}`;
    const comp = [esc(name), esc(date.en), date.ar ? `<bdi dir="rtl">${esc(date.ar)}</bdi>` : ''].filter(Boolean).join(' · ');
    const head2 = second ? `<th class="g" colspan="2">${secondName}</th>` : '';
    const sub2 = second ? `<th class="f">${unit}</th><th class="t">Time</th>` : '';
    return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=block" rel="stylesheet">
<style>${START_LIST_CSS}
th.p,td.p{width:11mm;text-align:center}td.p{font-weight:900;font-size:4.4mm}
th.f,td.f{width:15mm;text-align:right}th.t,td.t{width:17mm;text-align:right}td.f,td.t{font-weight:800;font-variant-numeric:tabular-nums}
td.sp{color:#9b2c2c}th.g{text-align:center;border-left:.3mm solid var(--line)}
tr.m1 td{background:#fbf3dc!important}tr.m1 td.p{color:#b8860b}tr.m2 td.p{color:#7d8597}tr.m3 td.p{color:#a0522d}
.sig{margin-top:14mm;display:flex;gap:20mm}.sig div{flex:1;border-top:.3mm solid var(--navy);padding-top:1.5mm;font-size:3.2mm;font-weight:700}
.status{display:inline-block;margin-left:2mm;padding:.3mm 2.5mm;border-radius:10mm;background:var(--gold);color:var(--navy);font-size:2.8mm;font-weight:800;vertical-align:middle}</style></head><body>
<div class="toolbar"><span>${esc(title)} · A4 portrait</span><button type="button" onclick="window.print()">🖨️ Print</button></div>
<div class="sheet"><div class="hd"><div class="logo"><img src="${logo}" alt=""></div><div class="ttl"><div class="t1"><h1>Results<span class="status">${status}</span></h1><span class="ar">النتائج والترتيب</span></div><div class="comp">${comp}</div></div></div>
<section class="cls${rows.length > 22 ? ' long' : ''}"><div class="bar"><span class="no">${esc(rules.number)}</span><h2>${esc(rules.name)}<small>${esc(facts)}</small></h2><span class="count">${rows.length} starter${rows.length === 1 ? '' : 's'}</span></div>
<table><colgroup><col style="width:11mm"><col style="width:12mm"><col style="width:${second ? 24 : 30}%"><col style="width:${second ? 18 : 23}%"><col><col style="width:15mm"><col style="width:17mm">${second ? '<col style="width:15mm"><col style="width:17mm">' : ''}</colgroup><thead>${second ? `<tr><th colspan="5"></th><th class="g" colspan="2">${firstName}</th>${head2}</tr>` : ''}<tr><th class="p">Pl.</th><th class="n">No.</th><th>Rider<small>الفارس</small></th><th>Horse<small>الحصان</small></th><th>Stable<small>الاسطبل</small></th><th class="f">${unit}</th><th class="t">Time</th>${sub2}</tr></thead><tbody>${body}</tbody></table></section>
<div class="ft"><span>EL = eliminated · RT = retired · DNS = did not start</span><span>Country Club Equestrian</span></div>
<div class="sig"><div>Chief Judge${competition.chief_judge ? `: ${esc(competition.chief_judge)}` : ''}</div><div>Signature</div></div></div>
<script>(document.fonts ? document.fonts.ready : Promise.resolve()).then(function(){document.body.setAttribute('data-ready','1');setTimeout(function(){window.print()},300)});<\/script>
</body></html>`;
  }

  function openPrintWindow(documentHtml) {
    const printWindow = window.open('', '_blank');
    if (!printWindow) throw new Error('The browser blocked the print window. Allow pop-ups for this site and try again.');
    writePrintWindow(printWindow, documentHtml);
    return printWindow;
  }

  // Replaces the window's page and adds the "Back to app" bar (v4.78.0).
  function writePrintWindow(printWindow, documentHtml) {
    printWindow.document.open();
    printWindow.document.write(documentHtml);
    printWindow.document.close();
    window.ccePrintBar?.attach(printWindow);
  }

  showOffice.scoringForms = Object.freeze({
    ROWS_PER_SHEET,
    classRules,
    FENCE_TYPES,
    normalizeCoursePlan,
    defaultCoursePlan,
    measuredLength,
    allowedTimeFor,
    courseSvg,
    buildDocument,
    buildShowDocument,
    buildStartListDocument,
    buildRankingDocument,
    openPrintWindow,
    writePrintWindow
  });
})();
