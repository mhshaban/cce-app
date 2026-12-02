# CCE StableOS

Enterprise Stable Management Platform for Country Club Equestrian.

الإصدار الحالي: **4.57.2**

## وثائق المشروع

- [رؤية المشروع](docs/PROJECT_VISION.md)
- [خارطة الطريق](docs/ROADMAP.md)
- [المعمارية](docs/ARCHITECTURE.md)
- [قاعدة البيانات](docs/DATABASE.md)
- [إرشادات الواجهة](docs/UI_GUIDELINES.md)
- [الأمان والصلاحيات](docs/SECURITY.md)
- [سجل التغييرات](docs/CHANGELOG.md)
- [أدلة النشر القديمة (أرشيف)](docs/archive/)
- [سجل التغييرات](docs/CHANGELOG.md)

## الفحص المحلي

يتطلب Node.js، ثم:

```bash
npm ci
npm run check
```

## قاعدة البيانات

لقطة إعادة البناء الأولية موجودة في `supabase/baseline/`، والتغييرات المرتبة في `supabase/migrations/`. يجب أخذ نسخة احتياطية وتشغيل ملف Preflight وتطبيق الترحيلات على بيئة اختبار قبل الإنتاج. رفع ملفات الواجهة إلى GitHub لا يطبق SQL تلقائيًا على Supabase.

لا ترفع مفاتيح Supabase السرية أو كلمات المرور إلى المستودع.
