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
    'Feed Selection': 'اختيار العلف', 'Extra Care Add-ons': 'خدمات رعاية إضافية', 'Long-Term Lease Active': 'إيجار طويل فعّال',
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
    'Wood Shavings', 'Hay', 'Sand', 'Maintenance', 'Farrier', 'Medicant', 'Trash Container', 'Leading', 'Rent', 'Others', 'Feed', 'Training', 'Requested', 'Confirmed', 'Scheduled', 'Completed', 'Cancelled', 'Rejected', 'Done', 'Active', 'Inactive',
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
    [/^Error: (.+)$/s, (m) => 'خطأ: ' + m[1]]
  ];

  const DAYS = { Sun: 'الأحد', Mon: 'الاثنين', Tue: 'الثلاثاء', Wed: 'الأربعاء', Thu: 'الخميس', Fri: 'الجمعة', Sat: 'السبت' };

  const ar = () => (typeof currentLang !== 'undefined' ? currentLang : document.documentElement.lang) === 'ar';
  const LEAD = /^[\s+\uFF0B\u2000-\u2BFF\u2190-\u21FF\uFE0F\u200D\u{1F000}-\u{1FAFF}&#;✓✕▼▲]*/u;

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
    // Counts, schedule lines and dates
    const SPECIAL = [
      [/^(\d+) alerts?$/, m => m[1] + ' تنبيه'],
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
      [/^Day (\d+)$/, m => 'اليوم ' + m[1]],
      [/^All Dates — (.+)$/, m => 'كل التواريخ — ' + (DICT[m[1]] || m[1])],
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
