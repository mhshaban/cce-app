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
    // v4.75.1: users and notifications pages
    'Create accounts, link an owner or trainer, and manage roles and permissions.': 'إنشاء الحسابات، ربط المالك أو المدرب، وإدارة الأدوار والصلاحيات.',
    'How it works': 'كيف تعمل',
    'Press Enable and allow notifications in the browser. Reminders are sent while the app is open.': 'اضغط تفعيل واسمح للمتصفح بالإشعارات. تُرسل التذكيرات والتطبيق مفتوح.',
    'Notifications while the app is closed need a separate push service.': 'الإشعارات والتطبيق مغلق تحتاج خدمة منفصلة.',
    'Send daily when the app is opened after': 'إرسال يومي عند فتح التطبيق بعد الساعة',
    'New booking alert': 'إشعار الحجوزات الجديدة',
    'Right away': 'فوري عند الحجز',
    'Manual only': 'يدوي فقط',
    'Alert types': 'أنواع التنبيهات',
    'This browser does not support notifications': 'المتصفح لا يدعم الإشعارات',
    'Notifications are on': 'الإشعارات مفعّلة',
    'Blocked. Allow notifications in the browser settings': 'محظورة. اسمح بالإشعارات من إعدادات المتصفح',
    'Waiting for permission': 'في انتظار الإذن',
    // v4.75.0: member portals, booking pages and the last English labels
    'Username: 3–32 lowercase letters, numbers, dot, dash, or underscore. Email is optional; when omitted, the system creates a private internal login email. For owner accounts, enter the owner name exactly as stored in the Horses table. For trainers, select the matching instructor record.': 'اسم المستخدم من 3 إلى 32: حروف إنجليزية صغيرة وأرقام ونقطة وشرطة. البريد اختياري، وإذا تركته ينشئ النظام بريد داخلي للدخول. لحساب المالك اكتب الاسم مثل ما هو في سجل الخيل، وللمدرب اختر سجله.',
    'This creates or links one Schedule row per slot. It does not change Amount BD, Paid BD, or the remaining balance.': 'يضيف أو يربط حصة في الجدول لكل موعد. ما يغيّر المبلغ ولا المدفوع ولا المتبقي.',
    'Assign & Schedule Sessions': 'تعيين المدرب وجدولة الحصص',
    'Veterinary': 'بيطري',
    'Leave "Next dose after" empty if no follow-up is needed. The next dose is counted from the administered date (or the due date) and shows as upcoming, then overdue, in alerts.': 'اترك «الجرعة التالية بعد» فارغة إذا ما في متابعة. الجرعة التالية تنحسب من تاريخ الإعطاء (أو الاستحقاق) وتظهر في التنبيهات كقادمة ثم متأخرة.',
    'Farrier (30+ days)': 'البيطار (أكثر من 30 يوم)', 'Deworm (90+ days)': 'الديدان (أكثر من 90 يوم)', 'Vaccine (150+ days)': 'التطعيم (أكثر من 150 يوم)',
    'Teeth (180+ days)': 'الأسنان (أكثر من 180 يوم)', 'New bookings': 'حجوزات جديدة', 'Lesson Booking — حجز الحصص': 'حجز الحصص',
    'The instructor logs in with name + password. The password will be stored as a SHA-256 hash, not displayed later.': 'المدرب يدخل بالاسم وكلمة المرور. كلمة المرور تنحفظ مشفّرة وما تنعرض بعدين.',
    'Selecting a suggestion reuses the existing record. Plain text creates a permanent Show Office record; no Guest Rider is created.': 'اختيار اقتراح يستخدم السجل الموجود. كتابة اسم جديد تضيف سجل دائم في مكتب البطولات.',
    'Print ranking': 'طباعة الترتيب', 'Edit Class': 'تعديل الفئة', 'Update class details': 'تحديث بيانات الفئة', 'Save & Next →': 'حفظ والتالي ←', 
    'Provisional order uses the official faults entered by the judge, then time. Refusals and allowed time are displayed but do not automatically add penalties.': 'الترتيب المبدئي حسب الأخطاء اللي سجلها الحكم ثم الوقت. الرفض والوقت المسموح للعرض فقط وما يضيفون أخطاء تلقائياً.',
    'Delete this record?': 'حذف هذا السجل؟', '— Select —': '— اختر —', '— None —': '— بدون —', 'Defaults to the last fence': 'تلقائياً آخر حاجز',
    'Enter your password': 'اكتب كلمة المرور', 'Enter your username': 'اكتب اسم المستخدم', 'Example: 12': 'مثال: 12', 'Example: 1A': 'مثال: 1A',
    'Example: CCE Summer Cup 2026': 'مثال: بطولة الصيف 2026',
    'Example: Electrical tools - switches, timer, lamp': 'مثال: أدوات كهرباء، مفاتيح، مؤقت، لمبة',
    'Example: Open Jumping 100 cm': 'مثال: قفز مفتوح 100 سم', 'Example: Table A': 'مثال: الجدول A',
    'Example: reimbursement deduction, supplier payment, etc.': 'مثال: خصم تعويض، دفعة مورد...', 'Invoice item / description': 'بند الفاتورة / الوصف',
    'Leave empty for manual entry': 'اتركه فارغ للإدخال اليدوي', 'Leave empty if not Two Phase': 'اتركه فارغ إذا الفئة مو مرحلتين',
    'Paste agreement, reimbursement mechanism, or any long expense details here...': 'اكتب الاتفاق أو طريقة السداد أو أي تفاصيل طويلة هنا...',
    'Payment note': 'ملاحظة الدفع', 'Same vaccine — dose 2': 'نفس اللقاح، الجرعة الثانية', 'e.g. 21': 'مثال: 21',
    'e.g. Full amount or 50%': 'مثال: المبلغ كامل أو 50%', 'e.g. mohamed': 'مثال: mohamed', '← Back to guest services': '← الرجوع لخدمات الزوار',
    'Welcome,': 'أهلاً', 'Manage your horse(s) information': 'بيانات خيولك وتحديثها', 'Daily horse care checklist': 'قائمة العناية اليومية بالخيل',
    'Farrier overdue': 'خيول تحتاج تحذية', 'Schedule': 'الجدول', 'This Month': 'هذا الشهر', 'All Trainers': 'كل المدربين', 'My Sessions': 'حصصي',
    'No upcoming sessions.': 'ما في حصص قادمة.', 'No sessions': 'ما في حصص', 'No scheduled sessions': 'ما في حصص مجدولة',
    'No done sessions': 'ما في حصص منتهية', 'No cancelled sessions': 'ما في حصص ملغية', 'No all sessions': 'ما في حصص',
    'Loading stats...': 'جارٍ التحميل...', 'Mark done': 'تسجيل كمنتهية', 'Add note': 'إضافة ملاحظة',
    'No horses linked to this account.': 'ما في خيول مرتبطة بهذا الحساب.',
    'Please ask the administrator to link the owner account to the correct horse record.': 'اطلب من الإدارة ربط حسابك بسجل الخيل الصحيح.',
    'Home': 'الرئيسية', 'Member Login': 'دخول الأعضاء', 'Login': 'دخول', 'Enter password': 'اكتب كلمة المرور', 'Administrator': 'مدير النظام',
    'Super Admin': 'مدير عام', 'Manager': 'مدير', 'Horse Owner': 'مالك خيل', 'Trainer': 'مدرب', 'Staff': 'موظف', 'Trainer linked': 'مرتبط بمدرب',
    'From role': 'من الدور', 'Custom': 'مخصص', 'None provided': 'لا يوجد', 'Total Competitions': 'إجمالي البطولات', 'Total Classes': 'إجمالي الفئات',
    'Total Entries': 'إجمالي المشاركات', 'Timing': 'الوقت', 'Start List': 'قائمة الانطلاق', 'Not scored': 'بدون نتيجة', 'Save & Next': 'حفظ والتالي',
    'Reset': 'تصفير', 'Provisional Ranking': 'الترتيب المبدئي', 'First Round / Jump-Off': 'الجولة الأولى / الجولة الفاصلة',
    'Show Jumping': 'قفز الحواجز', 'Judge': 'الحكم', 'Designer': 'مصمم المسار', 'press Refresh for the latest': 'اضغط تحديث لآخر النتائج',
    'Edit Competition': 'تعديل البطولة', 'Update competition details': 'تحديث بيانات البطولة',
    'Classes are managed inside each competition.': 'الفئات تُدار من داخل كل بطولة.', 'Add a competition class': 'إضافة فئة للبطولة',
    'Create Class': 'إنشاء الفئة', 'Phase 1 Fences (Two Phase only)': 'حواجز المرحلة الأولى (لفئة المرحلتين فقط)',
    'Register rider and horse': 'تسجيل الفارس والخيل', 'Create Entry': 'إضافة المشاركة', 'Print All Show Forms': 'طباعة كل نماذج البطولة',
    'Course plans': 'مخططات المسار', 'Start list': 'قائمة الانطلاق', 'Booking': 'الحجز', 'Rider Level': 'مستوى الراكب', 'Beginner': 'مبتدئ',
    'Number of Sessions': 'عدد الحصص', 'Booking Amount': 'مبلغ الحجز', 'Booking Status': 'حالة الحجز', 'Booked On': 'تاريخ الحجز',
    'Not scheduled': 'غير مجدول', 'Expense Details': 'تفاصيل المصروف', 'Invoice Total': 'إجمالي الفاتورة',
    'Agreement / Details': 'الاتفاق / التفاصيل', 'No agreement/details text saved for this expense.': 'ما في تفاصيل محفوظة لهذا المصروف.',
    'No attachment': 'بدون مرفق', 'No invoice lines saved.': 'ما في بنود فاتورة محفوظة.', 'Edit Details': 'تعديل التفاصيل',
    'Expense Installments': 'أقساط المصروف', 'Expense Remaining': 'المتبقي من المصروف', 'Plan Remaining': 'المتبقي من الخطة',
    'Installments Paid': 'الأقساط المدفوعة', 'No installments yet. Add variable installments below.': 'ما في أقساط للحين. أضف الأقساط من تحت.',
    'Add Variable Installment': 'إضافة قسط', 'Installment Amount BD': 'مبلغ القسط د.ب', 'Add Installment': 'إضافة القسط',
    'Wash (daily)': 'غسيل (يومي)', 'Feed (2 meals/day)': 'علف (وجبتين باليوم)', 'Shower (3 BD)': 'استحمام (3 د.ب)',
    'VIP Shower (10 BD)': 'استحمام VIP (10 د.ب)', 'Cleaning (3 BD)': 'تنظيف (3 د.ب)', 'Outdoor Leading (3 BD/day)': 'تمشية خارجية (3 د.ب باليوم)',
    'Training (60 BD)': 'تدريب (60 د.ب)', 'Teben (3 BD/bundle)': 'تبن (3 د.ب للربطة)', 'Hay (6–8 BD/bundle)': 'هيي (6–8 د.ب للربطة)',
    'Wood Shavings (10 BD/16 bags)': 'نشارة (10 د.ب لكل 16 كيس)', 'Sand (1.2 BD/load)': 'رمل (1.2 د.ب للحمولة)', 'Horse Ride Booking': 'حجز جولة', 'Book a Horse Ride': 'احجز جولة',
    'Your Information': 'بياناتك', 'Select Ride Type': 'اختر نوع الجولة',
    'Please select a service before submitting your booking.': 'اختر الخدمة قبل إرسال الحجز.', 'Available horses': 'الخيول المتاحة',
    'Your Riding Level Assessment': 'مستواك في الركوب', 'Horse Renting Agreement': 'اتفاقية تأجير ركوب الخيل', 'Choose Your Package': 'اختر باقتك',
    'Single Session': 'حصة واحدة', '1 session': 'لمرة واحدة', 'Starter Pack': 'باقة البداية', 'Advanced Pack': 'الباقة المتقدمة',
    'Pro Pack': 'باقة المحترفين', 'Popular': 'الأكثر طلباً', 'Selected Package': 'الباقة المختارة', 'Terms & Conditions': 'الشروط والأحكام',
    'Livery Booking': 'حجز إيواء', 'Book Livery': 'احجز إيواء', 'Horse Information': 'بيانات الخيل', 'Owner Information': 'بيانات المالك',
    'Full Livery': 'إيواء كامل', 'AC Livery': 'إيواء مكيف', 'Horse Lease': 'إيجار خيل', 'Book a Lease': 'اطلب إيجار',
    'Personal ID / CPR': 'الرقم الشخصي', 'Preferred Horse': 'الخيل المفضل', 'Horse Lease Agreement': 'اتفاقية إيجار الخيل',
    'Send Lease Request': 'إرسال طلب الإيجار', 'Extra Care - Shower': 'استحمام', 'VIP Shower': 'استحمام VIP', 'Extra Care - Cleaning': 'تنظيف',
    'Outdoor Leading': 'تمشية خارجية', 'Extra Care - Training': 'تدريب', 'Teben': 'تبن',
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
    'Wood Shavings': 'نشارة', 'Hay': 'هيي', 'Sand': 'رمل', 'Maintenance': 'صيانة', 'Farrier': 'بيطار', 'Medicant': 'أدوية',
    'Trash Container': 'حاوية نفايات', 'Leading': 'قيادة', 'Rent': 'إيجار', 'Others': 'أخرى', 'Feed': 'علف', 'Training': 'تدريب',
    // Shared labels used inside "Label: value"
    'Gross': 'الإجمالي', 'Stable': 'الإسطبل', 'Next': 'التالي', 'Unplanned': 'غير مخطط', 'Over planned': 'أكثر من المخطط',
    // Horses
    'Add New Horse': 'إضافة خيل جديد', 'Stable No': 'رقم الإسطبل', 'Owner': 'المالك', 'Contact': 'التواصل', 'Sex': 'الجنس',
    'Stallion': 'فحل', 'Mare': 'فرس', 'Gelding': 'مخصي', 'Color': 'اللون', 'Breed': 'السلالة', 'Livery BD/month': 'الإيواء د.ب/شهر',
    'Available': 'متاح', 'Out': 'خارج', 'Sold': 'مباع', 'Dead': 'نافق', 'Start Date': 'تاريخ البداية', 'End Date': 'تاريخ النهاية',
    'Microchip': 'الشريحة', '15 digits': '15 رقم', 'All microchips': 'كل الشرائح', 'Missing microchip': 'بدون شريحة',
    'No microchip': 'بدون شريحة', 'Check microchip': 'راجع الشريحة', 'No microchip number on file': 'ما في رقم شريحة مسجل',
    'Operational status — click to change': 'الحالة التشغيلية، اضغط للتغيير', 'Operational status': 'الحالة التشغيلية',
    'Health Profile': 'الملف الصحي', 'Print Livery Contract': 'طباعة عقد الإيواء', 'Delete': 'حذف', 'End': 'انتهى',
    'Healthy': 'سليم', 'Injured': 'مصاب', 'Under Treatment': 'تحت العلاج', 'Under treatment': 'تحت العلاج', 'Pregnant': 'حامل',
    'Resting': 'راحة', 'Critical': 'حرج', 'Observation': 'مراقبة', 'Vaccination': 'تطعيم', 'Isolation': 'عزل',
    'Horse Profile': 'ملف الخيل', 'Edit Horse': 'تعديل الخيل', 'Owner Email': 'بريد المالك', 'Owner ID / Passport': 'هوية / جواز المالك',
    'Birth Date': 'تاريخ الميلاد', 'Birth date': 'تاريخ الميلاد', 'Date of Birth': 'تاريخ الميلاد', 'Passport': 'الجواز',
    'Farrier Date': 'تاريخ البيطار', 'Deworm Date': 'تاريخ الديدان', 'Vaccine Date': 'تاريخ التطعيم', 'Teeth Date': 'تاريخ الأسنان',
    'Med Date': 'تاريخ الدواء', 'Vaccine Dr': 'طبيب التطعيم', 'Farrier Name': 'اسم البيطار', 'Farrier Frequency (weeks)': 'دورة البيطار (أسابيع)',
    'Farrier Share': 'حصة البيطار', 'Livery Type': 'نوع الإيواء', 'Livery Notes': 'ملاحظات الإيواء', 'AC Livery BD': 'إيواء مكيف د.ب',
    'Monthly Stabling Price (BD)': 'سعر الإيواء الشهري (د.ب)', 'Boarding Plan': 'خطة الإيواء', 'Boarding Days': 'أيام الإيواء',
    'Feed Selection': 'العلف والفرشة', 'Feed & Bedding': 'العلف والفرشة', 'Extra Care Add-ons': 'خدمات رعاية إضافية', 'Long-Term Lease Active': 'إيجار طويل فعّال',
    'Lease Start Date': 'بداية الإيجار', 'Lessee Name': 'اسم المستأجر', 'Lessee Mobile': 'جوال المستأجر', 'Lessee CPR': 'الرقم الشخصي للمستأجر',
    'Lessee Address': 'عنوان المستأجر', 'Agreement Date': 'تاريخ الاتفاقية', 'Save Changes': 'حفظ التغييرات',
    // Health
    'Stable Management Pro': 'إدارة الإسطبل', 'Horse Health & Care': 'صحة الخيل والعناية',
    'Health status, medical history, vaccinations, treatments and upcoming care in one place.': 'الحالة الصحية والتاريخ الطبي والتطعيمات والعلاجات والرعاية القادمة في مكان واحد.',
    'Refresh Health': 'تحديث الصحة', 'Active horses': 'الخيل النشطة', 'Injured / Critical': 'مصاب / حرج', 'Pregnant mares': 'أفراس حوامل',
    'Attention required': 'يحتاج انتباه', 'Horse profiles': 'ملفات الخيل', 'Open a horse to manage its health file': 'افتح الخيل لإدارة ملفه الصحي',
    'All health statuses': 'كل الحالات الصحية', 'No active diagnosis': 'لا يوجد تشخيص حالي', 'No upcoming care': 'لا توجد رعاية قادمة',
    'No urgent health alerts.': 'لا توجد تنبيهات صحية عاجلة.', 'Medical records': 'السجلات الطبية', 'Vaccinations': 'التطعيمات',
    'Care tasks & alerts': 'مهام الرعاية والتنبيهات', 'Health status': 'الحالة الصحية', 'Health score': 'مؤشر الصحة', 'Allergies': 'الحساسية',
    'Current medication': 'الأدوية الحالية', 'Diagnosis': 'التشخيص', 'Diagnosis / current condition': 'التشخيص / الحالة الحالية',
    'Last dental': 'آخر أسنان', 'Last farrier': 'آخر بيطار', 'Last vaccine': 'آخر تطعيم', 'Next review': 'المراجعة القادمة',
    'Pregnant since': 'حامل منذ', 'Expected foaling': 'الولادة المتوقعة', 'Medical notes': 'ملاحظات طبية', 'Veterinarian': 'الطبيب البيطري',
    'Treatment': 'العلاج', 'Medication': 'الدواء', 'Severity': 'الشدة', 'Priority': 'الأولوية', 'Assigned to': 'مسند إلى', 'Due date': 'تاريخ الاستحقاق',
    'Title': 'العنوان', 'Vaccine name': 'اسم التطعيم', 'Administered date': 'تاريخ الإعطاء', 'Batch number': 'رقم التشغيلة',
    'Next dose after (days)': 'الجرعة التالية بعد (أيام)', 'Next dose name': 'اسم الجرعة التالية', 'After dose': 'بعد الجرعة',
    'Schedule dose': 'جدولة الجرعة', 'Next dose': 'الجرعة التالية', 'Add record': 'إضافة سجل', 'Add task': 'إضافة مهمة',
    'Add vaccination': 'إضافة تطعيم', 'Add medical record': 'إضافة سجل طبي', 'Add care task': 'إضافة مهمة رعاية',
    'Save health profile': 'حفظ الملف الصحي', 'Save record': 'حفظ السجل', 'Save task': 'حفظ المهمة', 'Save vaccination': 'حفظ التطعيم',
    'No care tasks yet.': 'لا توجد مهام رعاية بعد.', 'No medical records yet.': 'لا توجد سجلات طبية بعد.', 'No vaccination records yet.': 'لا توجد تطعيمات بعد.',
    'Injuries, treatments, veterinary visits and procedures.': 'الإصابات والعلاجات وزيارات البيطري والإجراءات.',
    'Completed, upcoming and overdue vaccine doses.': 'جرعات التطعيم المنتهية والقادمة والمتأخرة.',
    'Veterinary reviews, medications, farrier, dental and observations.': 'مراجعات البيطري والأدوية والبيطار والأسنان والملاحظات.',
    'The timeline will appear as records are added.': 'يظهر الخط الزمني مع إضافة السجلات.', 'Complete': 'إنهاء', 'Close': 'إغلاق',
    'Overview': 'نظرة عامة', 'Medical': 'طبي', 'Care & Alerts': 'الرعاية والتنبيهات', 'Movement': 'الحركة', 'Timeline': 'الخط الزمني',
    'Low': 'منخفض', 'Moderate': 'متوسط', 'High': 'مرتفع', 'Farrier visit': 'زيارة بيطار', 'Deworming': 'ديدان', 'Dental': 'أسنان',
    'Treatment course': 'كورس علاج', 'Imported from horse record': 'منقول من سجل الخيل', 'Legacy deworming': 'ديدان (سجل قديم)',
    'Legacy deworming summary': 'ملخص الديدان (سجل قديم)', 'Breed not recorded': 'السلالة غير مسجلة', 'Sex not recorded': 'الجنس غير مسجل',
    'Optional notes...': 'ملاحظات اختيارية...',
    // Breeding
    'Add Breeding Record': 'إضافة سجل تلقيح', 'Edit Breeding': 'تعديل التلقيح', 'Mare Name': 'اسم الفرس', 'Mare Breed': 'سلالة الفرس',
    'Stallion Name': 'اسم الفحل', 'Stallion Breed': 'سلالة الفحل', 'Mobile': 'الجوال', 'Phone': 'الهاتف',
    // Operations
    'Search name or horse...': 'ابحث بالاسم أو الخيل...', 'All Types': 'كل الأنواع', 'Hack Rides': 'جولات', 'Hack Ride': 'جولة',
    'Training Packages': 'باقات التدريب', 'Lease': 'إيجار', 'Requested': 'مطلوب', 'Confirmed': 'مؤكد', 'Scheduled': 'مجدول',
    'Completed': 'مكتمل', 'Cancelled': 'ملغي', 'Rejected': 'مرفوض', 'Legacy': 'قديم', 'Payment': 'الدفع', 'Package / Notes': 'الباقة / ملاحظات',
    'Booking, Training & Livery Requests': 'طلبات الحجز والتدريب والإيواء', 'All Dates': 'كل التواريخ', 'Day': 'يوم', 'Week': 'أسبوع',
    'All': 'الكل', 'Done': 'منتهية', 'Today': 'اليوم', 'Add Session': 'إضافة حصة', 'Edit Session': 'تعديل حصة', 'Save Session': 'حفظ الحصة',
    'Mark Done': 'تسجيل كمنتهية', 'From Income': 'من الدخل', 'Activity': 'النشاط', 'Package': 'الباقة', 'Sessions': 'الحصص',
    'Package (cycles)': 'الباقة (دورات)', 'Package Price (BD)': 'سعر الباقة (د.ب)', 'Standard Package': 'الباقة العادية',
    'Selected session slots': 'مواعيد الحصص المختارة', 'Assign Instructor & Schedule Package': 'تعيين مدرب وجدولة الباقة',
    'Training Payment — 50/50 Split': 'دفعة تدريب، تقسيم 50/50', 'Confirm Payment & Split': 'تأكيد الدفع والتقسيم',
    'Gross payment': 'إجمالي الدفعة', 'Instructor receiving the 50% share': 'المدرب المستلم لحصة 50%',
    'Optional for non-training sessions.': 'اختياري للحصص غير التدريبية.', 'Add Note': 'إضافة ملاحظة', 'Save Note': 'حفظ الملاحظة',
    'Protected Rider Safety Details': 'بيانات سلامة الفارس المحمية', 'Health / Safety Notes': 'ملاحظات الصحة / السلامة',
    'Emergency Contact': 'جهة اتصال للطوارئ', 'Personal ID': 'الرقم الشخصي', 'CPR': 'الرقم الشخصي', 'Address': 'العنوان', 'Full Name': 'الاسم الكامل',
    'Restricted information — access is recorded in the audit log.': 'معلومات محمية، والاطلاع عليها يُسجَّل في سجل التدقيق.',
    'Lunging / Free': 'لنج / حر', 'Session': 'حصة', 'CCE Session': 'حصة النادي', 'Trainer Name': 'اسم المدرب',
    'Manage Instructors': 'إدارة المدربين', 'Add Instructor': 'إضافة مدرب', 'Edit Instructor': 'تعديل مدرب', 'Active': 'نشط', 'Inactive': 'غير نشط',
    'Instructor share': 'حصة المدرب', 'Password protected': 'محمي بكلمة مرور', 'Reset Password': 'تغيير كلمة المرور', 'Deactivate': 'إيقاف', 'Activate': 'تفعيل',
    'Password': 'كلمة المرور', 'New Password': 'كلمة المرور الجديدة', 'Confirm Password': 'تأكيد كلمة المرور', 'Save Password': 'حفظ كلمة المرور',
    'Instructor name...': 'اسم المدرب...', 'Enter password...': 'اكتب كلمة المرور...', 'New password': 'كلمة المرور الجديدة', 'Repeat password': 'أعد كلمة المرور',
    'No instructors added yet': 'لا يوجد مدربين بعد', 'Customer:': 'العميل:',
    // Management
    'Users & Permissions': 'المستخدمين والصلاحيات', 'Add User': 'إضافة مستخدم', 'Add Role': 'إضافة دور', 'Refresh': 'تحديث', 'Users': 'المستخدمين',
    'Roles & Permissions': 'الأدوار والصلاحيات', 'No users found.': 'لا يوجد مستخدمين.', 'Add Member': 'إضافة عضو', 'Edit Member': 'تعديل عضو',
    'Edit Role': 'تعديل دور', 'Edit permissions': 'تعديل الصلاحيات', 'Permissions': 'الصلاحيات', 'Role': 'الدور', 'Code': 'الرمز',
    'Username': 'اسم المستخدم', 'Email': 'البريد', 'Email (optional)': 'البريد (اختياري)', 'Full name': 'الاسم الكامل', 'Arabic name': 'الاسم العربي',
    'English name': 'الاسم الإنجليزي', 'Description': 'الوصف', 'Temporary password': 'كلمة مرور مؤقتة', 'New password': 'كلمة المرور الجديدة',
    'Confirm password': 'تأكيد كلمة المرور', 'Create account': 'إنشاء حساب', 'Create role': 'إنشاء دور', 'Save role': 'حفظ الدور',
    'Save changes': 'حفظ التغييرات', 'Save password': 'حفظ كلمة المرور', 'View only': 'عرض فقط', 'Owner mapping': 'ربط المالك',
    'Instructor mapping': 'ربط المدرب', 'Not linked': 'غير مربوط', 'Loading users…': 'جارٍ تحميل المستخدمين…', 'Loading roles…': 'جارٍ تحميل الأدوار…',
    'Leave blank for an internal account': 'اتركه فارغ لحساب داخلي', 'Exact owner name in Horses': 'اسم المالك كما في الخيل',
    'Select the permissions inherited by every member assigned to this role.': 'اختر الصلاحيات اللي يرثها كل عضو بهذا الدور.',
    'Unchecked permissions are denied. Changes that match the selected role are saved as inherited.': 'الصلاحيات غير المحددة ممنوعة، والتغييرات المطابقة للدور تنحفظ كموروثة.',
    'Browser Notifications': 'إشعارات المتصفح', 'Enable Notifications': 'تفعيل الإشعارات', 'Test Notification': 'إشعار تجريبي',
    'Daily Notification Schedule': 'جدول الإشعارات اليومي', 'Save Settings': 'حفظ الإعدادات', 'Send Now': 'إرسال الآن',
    'Audit Log': 'سجل التدقيق', 'Latest': 'الأحدث', 'Search action, table, actor...': 'ابحث بالإجراء أو الجدول أو المستخدم...', 'All Actions': 'كل الإجراءات',
    'create': 'إضافة', 'update': 'تعديل', 'delete': 'حذف', 'Clear Local Log': 'مسح السجل المحلي', 'Actor': 'المستخدم', 'Table': 'الجدول', 'Record': 'السجل',
    'Tracks add, edit, delete, mark-paid, password reset, schedule and instructor changes, saved in Supabase table': 'يسجل الإضافة والتعديل والحذف والدفع وتغيير كلمات المرور والجدول والمدربين، محفوظ في جدول Supabase',
    'Backup / Restore / Security Tools': 'أدوات النسخ الاحتياطي والاستعادة والأمان', 'Security Mode': 'وضع الأمان',
    'Supabase Auth session active': 'جلسة الدخول فعّالة', 'Data access is controlled by Supabase row-level security': 'الوصول للبيانات محكوم بصلاحيات القاعدة',
    'Loaded Rows': 'السجلات المحمّلة', 'Local Daily Snapshot': 'نسخة يومية محلية', 'Not created yet': 'لم تُنشأ بعد',
    'created when dashboard opens': 'تُنشأ عند فتح اللوحة', 'Backup / Export': 'نسخ احتياطي / تصدير', 'Download JSON Backup': 'تنزيل نسخة JSON',
    'Download Excel Backup': 'تنزيل نسخة Excel', 'Export CSV': 'تصدير CSV', 'Download Daily Snapshot': 'تنزيل النسخة اليومية', 'Restore': 'استعادة',
    'Show Office restore is atomic. Legacy tables are best-effort and may be partially restored. Existing rows are not deleted.': 'استعادة البطولات تتم كاملة أو لا شي. الجداول القديمة تُستعاد قدر الإمكان، والسجلات الموجودة ما تنحذف.',
    'Download RLS SQL': 'تنزيل SQL الصلاحيات',
    // Show office
    'Show Office': 'البطولات', 'SHOW OFFICE': 'البطولات', 'Competition management from registration to final results.': 'إدارة البطولات من التسجيل إلى النتائج النهائية.',
    'New Competition': 'بطولة جديدة', 'Competitions': 'البطولات', 'Create and manage events': 'إنشاء وإدارة الفعاليات', 'Classes': 'الفئات',
    'Build the competition programme': 'بناء برنامج البطولة', 'Entries': 'المشاركات', 'Register riders and horses by class': 'تسجيل الفرسان والخيل حسب الفئة',
    'Judge Panel': 'لوحة التحكيم', 'Record scores and provisional rankings': 'تسجيل النتائج والترتيب المبدئي', 'Live Results': 'النتائج المباشرة',
    'Auto-updating results board for judging': 'لوحة نتائج تتحدث تلقائياً', "Today's Competitions": 'بطولات اليوم', 'Try again': 'حاول مرة ثانية',
    'Create, update and archive show-jumping competitions.': 'إنشاء وتعديل وأرشفة بطولات قفز الحواجز.',
    'Search competition, venue or organizer...': 'ابحث بالبطولة أو المكان أو المنظم...', 'All statuses': 'كل الحالات', 'Draft': 'مسودة',
    'Open': 'مفتوحة', 'Running': 'جارية', 'Finished': 'منتهية', 'Competition List': 'قائمة البطولات', 'Class List': 'قائمة الفئات', 'Entry List': 'قائمة المشاركات',
    'Build and order the classes inside each competition.': 'بناء وترتيب الفئات داخل كل بطولة.', 'New Class': 'فئة جديدة', 'Competition': 'البطولة',
    'No competitions available': 'لا توجد بطولات', 'Search class number, name, height or type...': 'ابحث برقم الفئة أو اسمها أو الارتفاع أو النوع...',
    'All types': 'كل الأنواع', 'All jump-off options': 'كل خيارات الجولة الفاصلة', 'Jump-Off': 'جولة فاصلة', 'No Jump-Off': 'بدون جولة فاصلة',
    'Register permanent riders and horses into competition classes.': 'تسجيل الفرسان والخيل في فئات البطولة.', 'New Entry': 'مشاركة جديدة',
    'No competitions with classes': 'لا توجد بطولات فيها فئات', 'Class': 'الفئة', 'No classes available': 'لا توجد فئات',
    'Search start number, rider, horse or stable...': 'ابحث برقم البداية أو الفارس أو الخيل أو الإسطبل...', 'Create a class first': 'أنشئ فئة أولاً',
    'Every entry belongs to one competition class.': 'كل مشاركة تتبع فئة واحدة في البطولة.', 'Every class belongs to one competition.': 'كل فئة تتبع بطولة واحدة.',
    'Touch-friendly scoring, class control and provisional faults-then-time ranking.': 'تسجيل نتائج سهل باللمس وتحكم بالفئة وترتيب مبدئي بالأخطاء ثم الوقت.',
    'Refresh Panel': 'تحديث اللوحة', 'No classes in this competition': 'لا توجد فئات في هذه البطولة',
    'Create a class and entries before opening the Judge Panel.': 'أنشئ فئة ومشاركات قبل فتح لوحة التحكيم.',
    'Automatically updating standings board for spectators, officials and big screens.': 'لوحة ترتيب تتحدث تلقائياً للجمهور والحكام والشاشات الكبيرة.',
    'Big Screen': 'شاشة كبيرة', 'No competitions yet': 'لا توجد بطولات بعد', 'Create a class and entries to see live results here.': 'أنشئ فئة ومشاركات عشان تطلع النتائج هنا.',
    'Competition Name': 'اسم البطولة', 'Competition Type': 'نوع البطولة', 'Venue': 'المكان', 'Organizer': 'المنظم', 'Chief Judge': 'رئيس الحكام',
    'Course Designer': 'مصمم الكورس', 'Officials': 'الحكام', 'Entry Fee': 'رسوم المشاركة', 'Entry Fee (BD)': 'رسوم المشاركة (د.ب)', 'Fee': 'الرسوم',
    'Class Name': 'اسم الفئة', 'Class Number': 'رقم الفئة', 'Display Order': 'ترتيب العرض', 'Height': 'الارتفاع', 'Height (cm)': 'الارتفاع (سم)',
    'Scoring Format': 'طريقة التحكيم', 'Format': 'الطريقة', 'Allowed Time': 'الوقت المسموح', 'Allowed Time (seconds)': 'الوقت المسموح (ثانية)',
    'Allowed time': 'الوقت المسموح', 'Time Limit': 'الحد الزمني', 'Time Limit (seconds)': 'الحد الزمني (ثانية)', 'Time limit': 'الحد الزمني',
    'Number of Fences': 'عدد الحواجز', 'Fences': 'الحواجز', 'Knockdown Fault Value': 'قيمة خطأ الإسقاط', 'Refusal Fault Value': 'قيمة خطأ الرفض',
    'Refusals Before Elimination': 'عدد الرفض قبل الإقصاء', 'Joker Fence Number (Accumulator only)': 'رقم حاجز الجوكر (للتراكمي فقط)',
    'Table A (faults then time)': 'جدول A (الأخطاء ثم الوقت)', 'Accumulator with Joker (points then time)': 'تراكمي مع جوكر (النقاط ثم الوقت)',
    'First Round': 'الجولة الأولى', 'Rider': 'الفارس', 'Start No.': 'رقم البداية', 'Start Number': 'رقم البداية', 'Stable / Club': 'الإسطبل / النادي',
    'Competition Class': 'فئة البطولة', 'Faults': 'الأخطاء', 'Refusals': 'الرفض', 'Points': 'النقاط', 'Time (seconds)': 'الوقت (ثانية)', 'Ranking': 'الترتيب',
    'Result status': 'حالة النتيجة', 'Eliminated': 'مقصى', 'Retired': 'منسحب', 'DNS': 'لم يبدأ', 'Reset Score': 'تصفير النتيجة', 'Start': 'ابدأ', 'Stop': 'إيقاف',
    'Finalize & Lock': 'اعتماد وقفل', 'Reopen Class': 'إعادة فتح الفئة', 'Print': 'طباعة', 'Previous': 'السابق', 'Order': 'الترتيب',
    'Manage Classes': 'إدارة الفئات', 'Manage Entries': 'إدارة المشاركات', 'Move up': 'تحريك لأعلى', 'Move down': 'تحريك لأسفل',
    'Print scoring forms': 'طباعة أوراق التحكيم', 'Fence-by-Fence Scoring (optional)': 'التحكيم حاجز بحاجز (اختياري)', 'Mark each fence:': 'حدد كل حاجز:',
    'Timing is entered in seconds and height in centimetres.': 'الوقت بالثواني والارتفاع بالسنتيمتر.', 'No matching classes': 'لا توجد فئات مطابقة',
    'No matching competitions': 'لا توجد بطولات مطابقة', 'No matching entries': 'لا توجد مشاركات مطابقة', 'No competitions today': 'لا توجد بطولات اليوم',
    'Create a competition first': 'أنشئ بطولة أولاً', 'Create a class or change the filters.': 'أنشئ فئة أو غيّر الفلاتر.',
    'Create a competition or change the filters.': 'أنشئ بطولة أو غيّر الفلاتر.', 'Add an entry or change the search.': 'أضف مشاركة أو غيّر البحث.',
    'Upcoming competitions remain available from the Competitions page.': 'البطولات القادمة موجودة في صفحة البطولات.',
    'Competition venue': 'مكان البطولة', 'Search or type a new permanent rider': 'ابحث أو اكتب اسم فارس جديد',
    'Search stable horses or type a new competition horse': 'ابحث في خيل الإسطبل أو اكتب خيل جديد', 'Optional — search or create': 'اختياري، ابحث أو أنشئ',
    'With entries': 'مع المشاركات', 'Blank': 'فارغة', 'Preparing scoring forms…': 'جارٍ تجهيز أوراق التحكيم…', 'Preparing forms…': 'جارٍ تجهيز الأوراق…',
    'Refresh failed': 'فشل التحديث', 'Judge signature': 'توقيع الحكم', 'Time of signing': 'وقت التوقيع',
    'Loading data...': 'جارٍ تحميل البيانات...', 'Done!': 'تم!', 'Loading the server log…': 'جارٍ تحميل السجل…', 'No audit entries yet': 'لا توجد سجلات تدقيق بعد', 'mark_paid': 'تسجيل دفع',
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
  const CELL_WORDS = new Set(['No installments yet. Add variable installments below.', 'No invoice lines saved.', 'Paid', 'Pending', 'Partial', 'Unpaid', 'Income', 'Expense', 'Hack', 'Lesson', 'Livery', 'Breeding', 'Bran', 'Salary',
    'Wood Shavings', 'Hay', 'Sand', 'Maintenance', 'Farrier', 'Medicant', 'Trash Container', 'Leading', 'Rent', 'Others', 'Feed', 'Training', 'Draft', 'Open', 'Running', 'Finished', 'Eliminated', 'Retired', 'create', 'update', 'delete', 'Requested', 'Confirmed', 'Scheduled', 'Completed', 'Cancelled', 'Rejected', 'Done', 'Active', 'Inactive',
    'Available', 'Out', 'Sold', 'Dead', 'Healthy', 'Injured', 'Under Treatment', 'Pregnant', 'Resting', 'Critical', 'Stallion', 'Mare', 'Gelding']);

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
    [/^Payment amount BD$/, () => 'مبلغ الدفعة د.ب'],
    [/^Payment date$/, () => 'تاريخ الدفع'],
    [/^Due date$/, () => 'تاريخ الاستحقاق'],
    [/^Installment amount BD$/, () => 'مبلغ القسط د.ب'],
    [/^Note$/, () => 'ملاحظة'],
    [/^Customer name contains:$/, () => 'اسم العميل يحتوي على:'],
    [/^Enter WhatsApp number \(e\.g\. (\d+)\):$/, (m) => `اكتب رقم الواتساب (مثلاً ${m[1]}):`],
    [/^Enter WhatsApp number for (.+) \(e\.g\. (\d+)\):$/s, (m) => `اكتب رقم الواتساب لـ ${m[1]} (مثلاً ${m[2]}):`],
    [/^No phone found for "(.*)"\.\nEnter WhatsApp number \(e\.g\. (\d+)\):$/s, (m) => `ما في رقم مسجل لـ "${m[1]}".\nاكتب رقم الواتساب (مثلاً ${m[2]}):`],
    [/^Clear local audit log in this browser\?$/, () => 'مسح سجل التدقيق المحلي في هذا المتصفح؟'],
    [/^Error: (.+)$/s, (m) => 'خطأ: ' + m[1]]
  ];

  const DAYS = { Sun: 'الأحد', Mon: 'الاثنين', Tue: 'الثلاثاء', Wed: 'الأربعاء', Thu: 'الخميس', Fri: 'الجمعة', Sat: 'السبت' };

  const ar = () => (typeof currentLang !== 'undefined' ? currentLang : document.documentElement.lang) === 'ar';
  const LEAD = /^[\s+\uFF0B\u2000-\u2BFF\u2190-\u21FF\uFE0F\u200D\u{1F000}-\u{1FAFF}&#;✓✕▼▲]*/u;

  // Translate one phrase: keep leading emoji/space, trailing " *" or ":".
  function phrase(text) {
    if (DICT[text.trim()]) return text.replace(text.trim(), () => DICT[text.trim()]);
    // "— Select —"
    const dashed = text.match(/^(\s*— )(.+)( —\s*)$/);
    if (dashed && DICT[dashed[2]]) return dashed[1] + DICT[dashed[2]] + dashed[3];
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
    // Counts, schedule lines and dates
    const SPECIAL = [
      [/^(\d+) alerts?$/, m => m[1] + ' تنبيه'],
      [/^Welcome, (.+?)!(.*)$/s, m => 'أهلاً ' + m[1] + '!' + m[2]],
      [/^Stable #(\S+) ·$/, m => 'إسطبل #' + m[1] + ' ·'],
      [/^([A-Z][a-z]+ \d{4}) — (\d+) (?:of your sessions|حصص)$/, m => m[1].replace(/^[A-Za-z]+/, w => DICT[w] || w) + ' — ' + m[2] + ' من حصصك'],
      [/^(\d+) sessions?(?: \/ month)?$/, m => m[1] + (/month/.test(m[0]) ? ' حصص شهرياً' : ' حصص')],
      [/^(\d+) permissions?$/, m => m[1] + ' صلاحية'],
      [/^(\d+) \/ (\d+) selected$/, m => m[1] + ' من ' + m[2] + ' محددة'],
      [/^(\d+(?:\.\d+)?) faults?$/, m => m[1] + ' خطأ'],
      [/^(\d+(?:\.\d+)?) s$/, m => m[1] + ' ث'],
      [/^(\d+(?:\.\d+)?) s allowed$/, m => 'المسموح ' + m[1] + ' ث'],
      [/^(\d+(?:\.\d+)?) s limit$/, m => 'الحد ' + m[1] + ' ث'],
      [/^(\d+) cm$/, m => m[1] + ' سم'],
      [/^([A-Z][a-z]+) (\d{4})$/, m => DICT[m[1]] ? DICT[m[1]] + ' ' + m[2] : null],
      [/^The customer receipt remains (.+?) and the remaining balance becomes (.+?)\.$/, m => 'إيصال العميل يبقى ' + m[1] + ' والمتبقي يصير ' + m[2] + '.'],
      [/^(\d+) requested · (\d+) already scheduled$/, m => m[1] + ' مطلوبة · ' + m[2] + ' مجدولة'],
      [/^Assign & Schedule (\d+) Sessions$/, m => 'جدولة الحصص (' + m[1] + ')'],
      [/^Every class in one print job, .*?(\d+) riders per sheet, A4 landscape\.$/s, m => 'كل الفئات في طباعة واحدة بالترتيب: ورقة التحكيم، والجولة الفاصلة إذا موجودة، وورقة النتائج. ' + m[1] + ' فارس في الورقة، A4 بالعرض.'],
      [/^START (\d+)$/, m => 'رقم ' + m[1]],
      [/^Class (\S+)$/, m => 'فئة ' + m[1]],
      [/^Updated ([^·]+?)$/, m => 'آخر تحديث ' + m[1]],
      [/^Tap a fence to cycle Clear → Knockdown → Refusal\. (\d+) refusals in this round eliminate the entry automatically; correct it below if needed\.$/, m => 'اضغط على الحاجز للتبديل: نظيف ← إسقاط ← رفض. ' + m[1] + ' رفضات في الجولة تقصي المشارك تلقائياً، وتقدر تعدلها من تحت.'],
      [/^(\d+) visits?$/, m => m[1] + ' زيارة'],
      [/^(\d+) sessions? this month$/, m => m[1] + ' حصة هذا الشهر'],
      [/^(\d+) done$/, m => m[1] + ' منتهية'],
      [/^Stable (\S+)$/, m => 'إسطبل ' + m[1]],
      [/^Microchip not (\d+) digits(?: \((\d+)\))?$/, m => 'الشريحة ليست ' + m[1] + ' رقم' + (m[2] ? ' (' + m[2] + ')' : '')],
      [/^Microchip (\S+) is not (\d+) digits$/, m => 'الشريحة ' + m[1] + ' ليست ' + m[2] + ' رقم'],
      [/^Training booking #(\d+)$/, m => 'حجز تدريب #' + m[1]],
      [/^(\d+) Sessions Package$/, m => 'باقة ' + m[1] + ' حصص'],
      [/^Session (\d+) of (\d+)$/, m => 'الحصة ' + m[1] + ' من ' + m[2]],
      [/^moved to end \(missed (\S+), not counted\)$/, m => 'نُقلت للنهاية (فاتت ' + m[1] + '، ما تنحسب)'],
      [/^Latest (\d+) changes from the server, from all devices and users\.$/, m => 'آخر ' + m[1] + ' تعديل من القاعدة، من كل الأجهزة والمستخدمين.'],
      [/^Show more \((\d+)\)$/, m => 'عرض المزيد (' + m[1] + ')'],
      [/^(\d+) income, (\d+) expense records$/, m => m[1] + ' سجل دخل، ' + m[2] + ' سجل مصروفات'],
      [/^Showing all-time data$/, () => 'كل البيانات'],
      [/^Day (\d+)$/, m => 'اليوم ' + m[1]],
      [/^All Dates — (.+)$/, m => 'كل التواريخ — ' + m[1].split(' — ').map(p => DICT[p] || p).join(' — ')],
      [/^(\d+) ([A-Z][a-z]+)( \d{4})?$/, m => DICT[m[2]] ? m[1] + ' ' + DICT[m[2]] + (m[3] || '') : null],
      [/^(Lesson|Hack|Livery|Breeding|Training) (\d\d?:\d\d)$/, m => (DICT[m[1]] || m[1]) + ' ' + m[2]],
      [/^(\d\d?:\d\d) (.+)$/, m => DICT[m[2]] ? m[1] + ' ' + DICT[m[2]] : null],
      [/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) (\d+) ([A-Za-z]+) (\d{4})$/, m => DAYS[m[1]] + ' ' + m[2] + ' ' + (DICT[m[3]] || m[3]) + ' ' + m[4]]
    ];
    for (const [re, fn] of SPECIAL) { const m = core.match(re); if (m) { const r = fn(m); if (r) return lead + r + tail; } }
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
  // "Full Name — الاسم الكامل" and "Beginner / مبتدئ": forms that carry both
  // languages show only the Arabic half while the app is in Arabic.
  const BILINGUAL = '#page-booking,#page-training,#page-livery,#page-lease,#page-admin,label,button,legend,.member-permission-toolbar,.member-form-section>h4';
  function arabicHalf(text) {
    const m = text.match(/^(\s*)([\s\S]*?)(\s*\*?\s*)$/);
    for (const sep of [' — ', ' | ', ' / ']) {
      const at = m[2].lastIndexOf(sep);
      if (at < 0) continue;
      const halves = [m[2].slice(0, at), m[2].slice(at + sep.length)];
      const arabic = halves.filter(h => /[\u0600-\u06FF]/.test(h) && !/[A-Za-z]/.test(h));
      const latin = halves.filter(h => /[A-Za-z]/.test(h) && !/[\u0600-\u06FF]/.test(h));
      if (arabic.length !== 1 || latin.length !== 1) continue;
      const lead = arabic[0] === halves[1] ? (halves[0].match(LEAD) || [''])[0] : '';
      return m[1] + lead + arabic[0].trim() + m[3];
    }
    return null;
  }

  function doText(node) {
    if (!allowedText(node)) return;
    const prev = done.get(node);
    const value = node.nodeValue;
    if (prev && value === prev.ar) return;           // our own write
    const en = value;
    const el = node.parentElement;
    let out = el.tagName === 'TH' && TH_DICT[en.trim()] ? en.replace(en.trim(), TH_DICT[en.trim()]) : ((el.closest(BILINGUAL) && arabicHalf(en)) || translate(en));
    // "Horse Owner — مالك خيل" would read twice once translated
    if (out) out = out.replace(/^(\s*)(.+) — \2(\s*)$/, '$1$2$3');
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

  const ROOTS = ['page-dashboard', 'page-owner', 'page-staff', 'page-instructor', 'page-booking', 'page-training', 'page-livery', 'page-lease', 'page-admin',
    'modalOverlay', 'alertsPanel', 'globalHeader'];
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
