/* CCE StableOS: Arabic for the screens that are still written in English (v4.53.0).
   Most member pages build their HTML in English inside the render functions.
   Rather than rewrite every renderer, this module watches the member
   workspace and, when the app is in Arabic, swaps known English labels for
   Arabic: card titles, buttons, table headers, form labels, statuses,
   categories and messages. Names, numbers, dates and notes are left as typed.

   - Exact phrases come from DICT (leading emoji and a trailing " *" are kept).
   - "Label: value" text is translated when the label is known
     ("Stable: BHD 5.000" becomes "الإسطبل: BHD 5.000").
   - Text split by " • " or " · " is translated piece by piece.
   - Plain table cells (customer, horse, notes) are left alone, except a cell
     that holds only a category or status word.
   - <option> keeps its English value, so filters and saving are unchanged.
   - Switching back to English restores every original string. */
(function () {
  'use strict';

  const DICT = {
    // Finance pages: titles and cards
    'Dashboard Period': 'فترة اللوحة', 'All Years': 'كل السنوات', 'All Months': 'كل الأشهر',
    'Overdue Payments': 'المدفوعات المتأخرة', 'Overdue': 'متأخرات', 'Overdue Income': 'دخل متأخر', 'Overdue Expenses': 'مصاريف متأخرة',
    'Monthly Stable Revenue vs Expenses': 'إيراد الإسطبل مقابل المصاريف شهرياً', 'Stable Revenue': 'إيراد الإسطبل',
    'Stable Revenue by Activity': 'إيراد الإسطبل حسب النشاط', 'Expenses by Category': 'المصاريف حسب الفئة',
    'Recent Financial Activity (Last 10)': 'آخر الحركات المالية (آخر 10)',
    'Gross Collected': 'إجمالي المحصّل', 'Instructor Shares': 'حصص المدربين', 'Horses (Active)': 'الخيل (النشطة)',
    'Total Lessons': 'إجمالي الدروس', 'Total Hack': 'إجمالي الجولات',
    'Add New Session': 'إضافة حصة جديدة', 'Add New Expense': 'إضافة مصروف جديد', 'expand': 'توسيع',
    'Income': 'الدخل', 'Expenses': 'المصاريف', 'Expense': 'مصروف', 'records': 'سجل',
    'Save to Database': 'حفظ', 'Saving...': 'جارٍ الحفظ...', 'Save': 'حفظ', 'Cancel': 'إلغاء', 'Remove': 'إزالة', 'Edit': 'تعديل',
    'Edit Income': 'تعديل دخل', 'Edit Expense': 'تعديل مصروف',
    'Attach Invoice': 'إرفاق فاتورة', 'No invoice attached': 'لا توجد فاتورة مرفقة', 'Add Invoice Line': 'إضافة بند للفاتورة',
    'Invoice': 'الفاتورة', 'Invoice Item / Description': 'بند الفاتورة / الوصف',
    'Receipts & Customer Statements': 'الإيصالات وكشوف حساب العملاء', 'Customer Statement': 'كشف حساب عميل',
    'Finance intelligence': 'تحليل مالي', 'Advanced Financial Reports': 'التقارير المالية المتقدمة',
    'Cash performance, collection, expenses, customers and services in one clear view.': 'الأداء النقدي والتحصيل والمصاريف والعملاء والخدمات في عرض واحد واضح.',
    'Current month': 'الشهر الحالي',
    'Stable cash profit': 'ربح الإسطبل النقدي', 'Gross collected': 'إجمالي المحصّل', 'Instructor shares': 'حصص المدربين',
    'Expected profit': 'الربح المتوقع', 'Collection rate': 'نسبة التحصيل', 'Expense ratio': 'نسبة المصاريف',
    'Pending income': 'دخل معلّق', 'Unpaid expenses': 'مصاريف غير مدفوعة',
    'Full customer payments before training split': 'مدفوعات العملاء كاملة قبل تقسيم التدريب',
    'Immediate 50% of paid training cash': '50% من نقد التدريب المدفوع فوراً',
    'Includes pending and unpaid totals': 'يشمل المعلّق وغير المدفوع',
    'Cash received from invoiced value': 'النقد المستلم من قيمة الفواتير',
    'Paid expenses against cash revenue': 'المصاريف المدفوعة مقابل الإيراد النقدي',
    'Remaining to collect': 'المتبقي للتحصيل', 'Remaining to pay': 'المتبقي للدفع',
    'Prioritize collections when pending income rises, and review service profitability before expanding costs.': 'ركّز على التحصيل لما يرتفع الدخل المعلّق، وراجع ربحية الخدمات قبل زيادة التكاليف.',
    'Top Customers — Paid': 'أعلى العملاء دفعاً', 'Top Services — Stable Revenue': 'أعلى الخدمات إيراداً',
    'Top Expense Categories': 'أعلى فئات المصاريف', 'Estimated Service Profit': 'الربح التقديري للخدمات', 'No data': 'لا توجد بيانات',
    'No overdue payments!': 'لا توجد مدفوعات متأخرة!', 'Send to All': 'إرسال للجميع', 'Remind': 'تذكير', 'Mark Paid': 'تسجيل كمدفوع',
    'No records': 'لا توجد سجلات', 'No receipts found': 'لا توجد إيصالات', 'Print/PDF': 'طباعة/PDF', 'WhatsApp': 'واتساب',
    'Awaiting payment': 'بانتظار الدفع', 'Legacy — preserved': 'سجل قديم كما هو', 'No retroactive split': 'بدون تقسيم بأثر رجعي',
    'Unassigned instructor': 'مدرب غير محدد', 'No plan needed': 'لا حاجة لخطة', 'Add Plan': 'إضافة خطة', 'Details': 'التفاصيل',
    'Training revenue policy': 'سياسة إيراد التدريب', 'Apply the new 50/50 stable/instructor split': 'طبّق تقسيم 50/50 بين الإسطبل والمدرب',
    'The 50/50 split is created immediately when Paid BD is recorded.': 'يُنشأ تقسيم 50/50 فور تسجيل المبلغ المدفوع.',
    'Edit payments from Installments, not here.': 'عدّل الدفعات من الأقساط وليس من هنا.',
    // Form labels and table headers
    'Date': 'التاريخ', 'Due': 'الاستحقاق', 'Due Date': 'تاريخ الاستحقاق', 'Due Date (if pending)': 'تاريخ الاستحقاق (إذا معلّق)',
    'Customer': 'العميل', 'Customer Name': 'اسم العميل', 'Supplier': 'المورد', 'Customer / Supplier': 'العميل / المورد',
    'Horse': 'الخيل', 'Horse Name': 'اسم الخيل', 'Horse (optional)': 'الخيل (اختياري)', 'Category': 'الفئة', 'Qty': 'الكمية',
    'Amount': 'المبلغ', 'Amount BD': 'المبلغ د.ب', 'Amount BD (per unit)': 'المبلغ د.ب (للوحدة)', 'Total BD (auto)': 'الإجمالي د.ب (تلقائي)',
    'Total BD': 'الإجمالي د.ب', 'Paid BD': 'المدفوع د.ب', 'Paid BD (auto from installments)': 'المدفوع د.ب (تلقائي من الأقساط)',
    'Paid': 'مدفوع', 'Pending': 'معلّق', 'Partial': 'جزئي', 'Unpaid': 'غير مدفوع', 'Remaining': 'المتبقي', 'Due Now': 'المستحق الآن',
    'Training Split': 'تقسيم التدريب', 'Status': 'الحالة', 'Actions': 'إجراءات', 'Action': 'إجراء', 'Installments': 'الأقساط',
    'Receipt': 'الإيصال', 'Service': 'الخدمة', 'Total': 'الإجمالي', 'Type': 'النوع', 'Time': 'الوقت', 'Note': 'ملاحظة', 'Notes': 'ملاحظات',
    'Instructor': 'المدرب', 'Start Time': 'وقت البداية', 'End Time': 'وقت النهاية', 'Summary': 'الملخص', 'Duration': 'المدة',
    'Payment History': 'سجل الدفعات', 'Payment Date': 'تاريخ الدفع', 'Installment Amount': 'مبلغ القسط',
    'Agreement / Expense Details (text)': 'الاتفاقية / تفاصيل المصروف (نص)',
    'All Categories': 'كل الفئات', 'All Status': 'كل الحالات', 'Select': 'اختر', 'Select instructor': 'اختر المدرب', 'None': 'بدون',
    // Categories
    'Hack': 'جولة', 'Lesson': 'درس', 'Livery': 'إيواء', 'Breeding': 'تلقيح', 'Bran': 'نخالة', 'Salary': 'راتب',
    'Wood Shavings': 'نشارة', 'Hay': 'برسيم', 'Sand': 'رمل', 'Maintenance': 'صيانة', 'Farrier': 'بيطار', 'Medicant': 'أدوية',
    'Trash Container': 'حاوية نفايات', 'Leading': 'قيادة', 'Rent': 'إيجار', 'Others': 'أخرى', 'Feed': 'علف', 'Training': 'تدريب',
    // Shared labels used inside "Label: value"
    'Gross': 'الإجمالي', 'Stable': 'الإسطبل', 'Next': 'التالي', 'Unplanned': 'غير مخطط', 'Over planned': 'أكثر من المخطط',
    'Search...': 'بحث...', 'Search customer, horse, service...': 'ابحث بالعميل أو الخيل أو الخدمة...', 'Name...': 'الاسم...',
    // Months (period picker, chart, comparisons)
    'Jan': 'يناير', 'Feb': 'فبراير', 'Mar': 'مارس', 'Apr': 'أبريل', 'May': 'مايو', 'Jun': 'يونيو', 'Jul': 'يوليو', 'Aug': 'أغسطس',
    'Sep': 'سبتمبر', 'Oct': 'أكتوبر', 'Nov': 'نوفمبر', 'Dec': 'ديسمبر', 'January': 'يناير', 'February': 'فبراير', 'March': 'مارس',
    'April': 'أبريل', 'June': 'يونيو', 'July': 'يوليو', 'August': 'أغسطس', 'September': 'سبتمبر', 'October': 'أكتوبر',
    'November': 'نوفمبر', 'December': 'ديسمبر',
    'either Amount or Invoice lines': 'المبلغ أو بنود الفاتورة',
    'Remaining Total': 'إجمالي المتبقي', 'Due Now Total': 'إجمالي المستحق الآن', 'Plan': 'خطة', 'vs': 'مقارنة بـ'
  };

  // Column headers that read differently from the status word.
  const TH_DICT = { 'Paid': 'المدفوع', 'Pending': 'المعلّق', 'Type': 'النوع' };

  // Cells that are otherwise left alone may hold one of these words only.
  const CELL_WORDS = new Set(['Paid', 'Pending', 'Partial', 'Unpaid', 'Income', 'Expense', 'Hack', 'Lesson', 'Livery', 'Breeding', 'Bran', 'Salary',
    'Wood Shavings', 'Hay', 'Sand', 'Maintenance', 'Farrier', 'Medicant', 'Trash Container', 'Leading', 'Rent', 'Others', 'Feed', 'Training']);

  // Messages shown in toasts and confirm dialogs.
  const MESSAGES = [
    [/^Delete this record\? Cannot be undone\.$/, () => 'حذف هذا السجل؟ لا يمكن التراجع.'],
    [/^Mark as Paid \((.+)\)\?$/, (m) => `تسجيل كمدفوع (${m[1]})؟`],
    [/^Delete this installment\?$/, () => 'حذف هذا القسط؟'],
    [/^Delete this session\?$/, () => 'حذف هذه الحصة؟'],
    [/^Mark this session as Done\?$/, () => 'تسجيل الحصة كمنتهية؟'],
    [/^Fill: (.+)$/, (m) => 'يرجى تعبئة: ' + m[1].split(/, and | and |, /).map(w => DICT[w.trim()] || w.trim()).join('، ')],
    [/^Fill installment due date and amount$/, () => 'يرجى تعبئة تاريخ القسط ومبلغه'],
    [/^Select an active instructor before recording a training payment\.$/, () => 'اختر مدرباً نشطاً قبل تسجيل دفعة تدريب.'],
    [/^Select an active instructor\.$/, () => 'اختر مدرباً نشطاً.'],
    [/^Invalid phone number$/, () => 'رقم الهاتف غير صحيح'],
    [/^No records found$/, () => 'لا توجد سجلات'],
    [/^Record not found$/, () => 'السجل غير موجود'],
    [/^✅ No pending overdue payments!$/, () => '✅ لا توجد مدفوعات متأخرة!'],
    [/^Payment amount must be greater than zero\.$/, () => 'مبلغ الدفعة لازم يكون أكبر من صفر.'],
    [/^Installment amount must be greater than zero\.$/, () => 'مبلغ القسط لازم يكون أكبر من صفر.'],
    [/^Payment cannot be greater than (installment|expense) remaining\.$/, (m) => m[1] === 'installment' ? 'الدفعة أكبر من المتبقي في القسط.' : 'الدفعة أكبر من المتبقي في المصروف.'],
    [/^This installment is already paid\.$/, () => 'هذا القسط مدفوع.'],
    [/^This expense is fully paid\. No installment plan is needed\.$/, () => 'هذا المصروف مدفوع بالكامل، لا يحتاج خطة أقساط.'],
    [/^Invoice attachment is too large\. Maximum size is 2 MB\.$/, () => 'ملف الفاتورة كبير، الحد الأقصى 2 ميجابايت.'],
    [/^✅ Marked as Paid!\n\nSend a thank-you WhatsApp message to (.+)\?$/s, (m) => `✅ تم التسجيل كمدفوع!\n\nإرسال رسالة شكر واتساب إلى ${m[1]}؟`],
    [/^Error: (.+)$/s, (m) => 'خطأ: ' + m[1]]
  ];

  const ar = () => (typeof currentLang !== 'undefined' ? currentLang : document.documentElement.lang) === 'ar';
  const LEAD = /^[\s -⯿←-⇿️‍\u{1F000}-\u{1FAFF}&#;✓✕▼▲]*/u;

  // Translate one phrase: keep leading emoji/space, trailing " *" or ":".
  function phrase(text) {
    const lead = (text.match(LEAD) || [''])[0];
    let core = text.slice(lead.length);
    const tail = (core.match(/(\s*[*:]\s*|\s+)$/) || [''])[0];
    core = core.slice(0, core.length - tail.length);
    if (!core) return null;
    if (DICT[core]) return lead + DICT[core] + tail;
    // "Label: value"
    const lv = core.match(/^([A-Za-z][A-Za-z /()&-]*?): (.+)$/s);
    if (lv && DICT[lv[1]]) return lead + DICT[lv[1]] + ': ' + (piece(lv[2]) ?? lv[2]) + tail;
    // "Plan (3)"
    const pc = core.match(/^([A-Za-z][A-Za-z ]*?) \((\d+)\)$/);
    if (pc && DICT[pc[1]]) return lead + DICT[pc[1]] + ' (' + pc[2] + ')' + tail;
    // "vs 1–2 Nov: +5%" (numbers kept left-to-right inside the Arabic line)
    const vs = core.match(/^vs (.+?)(?:: (.+))?$/s);
    if (vs) {
      const span = vs[1].replace(/[A-Za-z]+/g, w => DICT[w] || w);
      return lead + 'مقارنة بـ ' + span + (vs[2] ? ': \u2066' + vs[2] + '\u2069' : '') + tail;
    }
    return null;
  }
  function piece(text) {
    const whole = phrase(text);
    if (whole != null) return whole;
    for (const sep of [' • ', ' · ', ' — ']) {
      if (text.includes(sep)) {
        const parts = text.split(sep);
        const out = parts.map(p => phrase(p) ?? p);
        return out.some((p, i) => p !== parts[i]) ? out.join(sep) : null;
      }
    }
    return null;
  }
  function translate(text) {
    if (!text || !/[A-Za-z]/.test(text)) return null;
    return piece(text);
  }
  function trMessage(text) {
    if (!ar()) return text;
    for (const [re, fn] of MESSAGES) { const m = text.match(re); if (m) return fn(m); }
    return translate(text) ?? text;
  }

  // ---- DOM walking ----
  const done = new Map();   // text node -> {en, ar}
  const attrDone = new Map(); // element -> {attr: {en, ar}}
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SVG', 'CODE', 'PRE']);
  let writing = false;

  function allowedText(node) {
    const el = node.parentElement;
    if (!el || SKIP.has(el.tagName) || el.closest('[data-no-i18n],[contenteditable="true"]')) return false;
    return true;
  }
  function doText(node) {
    if (!allowedText(node)) return;
    const prev = done.get(node);
    const value = node.nodeValue;
    if (prev && value === prev.ar) return;           // our own write
    const en = value;
    const el = node.parentElement;
    let out = el.tagName === 'TH' && TH_DICT[en.trim()] ? en.replace(en.trim(), TH_DICT[en.trim()]) : translate(en);
    // Plain table cells hold names and notes: only single category/status words.
    if (out && el.tagName === 'TD' && !CELL_WORDS.has(en.trim())) out = null;
    if (el.tagName === 'OPTION' && !el.hasAttribute('value')) el.setAttribute('value', el.textContent);
    if (out == null || out === en) { done.delete(node); return; }
    done.set(node, { en, ar: out });
    if (el.tagName === 'TH' && !el.dataset.i18nEn) el.dataset.i18nEn = en.trim();
    node.nodeValue = out;
  }
  function doAttrs(el) {
    for (const attr of ['placeholder', 'title', 'aria-label']) {
      if (!el.hasAttribute(attr)) continue;
      const value = el.getAttribute(attr);
      const rec = attrDone.get(el) || {};
      if (rec[attr] && rec[attr].ar === value) continue;
      const out = translate(value);
      if (out == null || out === value) continue;
      rec[attr] = { en: value, ar: out };
      attrDone.set(el, rec);
      el.setAttribute(attr, out);
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || SKIP.has(root.tagName)) return;
    doAttrs(root);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n;
    while ((n = tw.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }

  const ROOTS = ['page-dashboard', 'modalOverlay', 'alertsPanel'];
  let observer = null;
  function roots() { return ROOTS.map(id => document.getElementById(id)).filter(Boolean); }
  function apply() {
    writing = true;
    try { roots().forEach(walk); } finally { writing = false; }
    relabelCards();
  }
  function revert() {
    writing = true;
    try {
      done.forEach((rec, node) => { if (node.isConnected && node.nodeValue === rec.ar) node.nodeValue = rec.en; });
      attrDone.forEach((rec, el) => Object.entries(rec).forEach(([a, r]) => { if (el.getAttribute(a) === r.ar) el.setAttribute(a, r.en); }));
    } finally { writing = false; }
    done.clear(); attrDone.clear();
    relabelCards();
  }
  // Phone cards show each cell's column name: keep it in the current language.
  function relabelCards() {
    document.querySelectorAll('table.tc-table').forEach(table => {
      const heads = Array.from(table.querySelectorAll(':scope > thead > tr > th')).map(th => th.textContent.replace(/\s+/g, ' ').trim());
      table.querySelectorAll(':scope > tbody > tr').forEach(tr => Array.from(tr.children).forEach((td, i) => {
        if (td.tagName === 'TD' && heads[i] != null && td.getAttribute('data-label') !== heads[i]) td.setAttribute('data-label', heads[i]);
      }));
    });
  }
  function onMutations(list) {
    if (writing || !ar()) return;
    if (done.size > 4000) done.forEach((_, node) => { if (!node.isConnected) done.delete(node); });
    writing = true;
    try {
      for (const m of list) {
        if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
        else m.addedNodes.forEach(walk);
      }
    } finally { writing = false; }
    relabelCards();
  }
  function start() {
    if (observer) return;
    observer = new MutationObserver(onMutations);
    roots().forEach(r => observer.observe(r, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title'] }));
  }
  function refresh() { start(); if (ar()) apply(); else revert(); }

  window.CCE = window.CCE || {};
  window.CCE.i18nDom = { translate, trMessage, refresh, DICT, CELL_WORDS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh);
  else refresh();
})();
