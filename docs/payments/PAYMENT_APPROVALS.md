# سجل الاعتمادات — مشروع المدفوعات

> **هذا الملف يكتبه المالك وحده.** الخطّاف يمنع الوكيل البرمجي من تعديله، وفحص CI يتحقق من صيغته.
> هو مصدر الحقيقة الوحيد لحالة المراحل: المرحلة المفتوحة هي أول مرحلة بلا سطر اعتماد بعد سلسلة متصلة من 0.

## كيف تعتمد مرحلة

1. **راجع:** تقرير المرحلة، وقسمها في [ملف التقدم](PAYMENT_PROGRESS.md)، والأدلة في [سجل الاختبارات](PAYMENT_TEST_REGISTER.md).
2. **احصل على بصمة الخطة الحالية:**
   ```
   node tool/governance/gate-status.mjs
   ```
   انسخ القيمة `plan-sha256=...`.
3. **أضف سطراً في قسم "السجل" أدناه، يبدأ من أول السطر بلا علامات تنسيق:**
   ```
   APPROVED: PHASE-0 | 2026-12-07 | اسمك | plan-sha256=<البصمة>
   ```
4. **التزم بهذا الملف وحده، دون أي ملف آخر في نفس الالتزام:**
   ```
   git add docs/payments/PAYMENT_APPROVALS.md
   git commit -m "approve: phase 0"
   ```
   فحص CI يرفض التزام اعتماد يحوي ملفات أخرى.

## الصيغ المعتمدة

| الصيغة | الاستخدام |
|---|---|
| `APPROVED: PHASE-<n> \| YYYY-MM-DD \| الاسم \| plan-sha256=<64 خانة>` | اعتماد مرحلة. البصمة اختيارية تقنياً لكنها مطلوبة إجرائياً |
| `REVOKED: PHASE-<n> \| YYYY-MM-DD \| الاسم \| السبب` | سحب اعتماد مرحلة وما بعدها، مثلاً عند اكتشاف خلل في المرحلة 3 يعيد العمل للمرحلة 2 |
| `EXCEPTION: <مسار أو نمط> \| until YYYY-MM-DD \| السبب` | السماح بتعديل مسار حرج أو مقفل حتى تاريخ محدد. يُقيَّد معه قرار في سجل القرارات |
| `PLAN-AMENDED: YYYY-MM-DD \| الاسم \| plan-sha256=<64 خانة>` | اعتماد تعديل الخطة الرئيسية ببصمتها الجديدة |

**أمثلة استثناء:**
- `firestore.rules` يسمح بملف واحد.
- `cloudflare/lean-payments/**` يسمح بمجلد كامل.
- `sunmi_print_bridge/**` لتطبيق الطباعة، ويحتاج تأكيدك الشخصي دائماً.

**الاستثناء لا يفتح:**
- ملفات الإنفاذ.
- هذا الملف.
- الأسرار.
- النشر.

## السجل

<!-- أضف الأسطر تحت هذا التعليق. لا اعتمادات حتى الآن: المرحلة المفتوحة هي 0. -->
APPROVED: PHASE-0 | 2026-12-08 | المالك
APPROVED: PHASE-1 | 2026-12-08 | المالك
APPROVED: PHASE-2 | 2026-12-18 | المالك
EXCEPTION: cloudflare/lean-payments/** | until 2027-01-03 | نسخة الدفع الحقيقي
EXCEPTION: lib/core/services/online_payment.dart | until 2027-01-03 | نسخة الدفع الحقيقي
EXCEPTION: .github/workflows/build-web.yml | until 2027-01-03 | نسخة الدفع الحقيقي
APPROVED: PHASE-3 | 2026-12-18 | المالك
EXCEPTION: tenants/melz/tenant.json | until 2027-01-03 | عناوين مستقلة للإدارة والمطبخ
EXCEPTION: firestore.rules | until 2027-01-03 | إصلاحات المراجعة الأمنية 2 و3 و5 و6
EXCEPTION: lib/core/services/auth_service.dart | until 2027-01-03 | أول دخول للموظف برمز تحقق وكلمة مرور يختارها
EXCEPTION: vercel.json | until 2026-12-21 | إيقاف معاينات الفروع لتوفير حد النشر
EXCEPTION: .github/workflows/tests.yml | until 2027-01-03 | المراجعة المستقلة 2026-12-19: تشغيل كل اختبارات الخادم في GitHub
EXCEPTION: lib/core/services/order_service.dart | until 2027-01-03 | المراجعة المستقلة 2026-12-19: تسجيل من ألغى الطلب
EXCEPTION: lib/core/models/order_model.dart | until 2027-01-03 | المراجعة المستقلة 2026-12-19: تسجيل من ألغى الطلب
EXCEPTION: lib/features/customer/screens/cart_screen.dart | until 2027-01-03 | الحد الأدنى للدفع الإلكتروني وحده
EXCEPTION: lib/core/constants/system_admins.dart | until 2027-01-03 | تصحيح رقم المدير العام إلى 0561131125
EXCEPTION: cloudflare/receipts.js | until 2027-01-03 | تصحيح رقم المدير العام إلى 0561131125
EXCEPTION: .github/scripts/bootstrap-tenant.mjs | until 2027-01-03 | تصحيح رقم المدير العام إلى 0561131125
EXCEPTION: cloudflare/lean-payments/** | until 2027-01-31 | ربط التوصيل مع الشروق على بيئة التجربة أولاً
EXCEPTION: .github/workflows/deploy-staging.yml | until 2027-01-31 | زر نشر يدوي لبيئة التجربة لتجربة ربط الشروق
EXCEPTION: cloudflare/lean-payments/** | until 2027-01-31 | إصلاحات فحوصات 2026-12-30 الأمنية
EXCEPTION: firestore.rules | until 2027-01-31 | إصلاحات فحوصات 2026-12-30 الأمنية
