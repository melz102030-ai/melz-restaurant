// الدفع الإلكتروني عبر ميسر (المرحلة 2، بيئة الاختبار فقط). التصميم: docs/payments/PHASE2_DESIGN.md
//
// لا يُنشأ طلب قبل الدفع: السلة المسعّرة تُحفظ "جلسة دفع" (checkouts)، والطلب يُنشأ من
// إشعار ميسر الموثَّق (D-012)، أو عند عودة العميل بعلامة "بانتظار تأكيد الدفع".
// لا مفتاح سري لميسر في أي مكان: الإشعار وحده يثبت الدفع، ويُطابق بالمبلغ والعملة والشبكة.
//
// الدوال هنا لا تعرف Firestore: تعمل عبر "مخزن" يُمرَّر لها (worker.js يربطه بـ Firestore،
// والاختبارات بذاكرة)، فيُختبر كل مسار رفض آلياً.

// طرق الدفع الإلكتروني المعتمدة (D-016) ونوع مصدرها في ميسر. الشبكة مدى فقط.
export const ONLINE_METHODS = Object.freeze({ mada: "creditcard", applePay: "applepay" });
export const isOnlineMethod = (method) => Object.hasOwn(ONLINE_METHODS, method);

// يعمل فقط في وضع الاختبار وعلى مشروع ينتهي بـ -staging. الإنتاج (المرحلة 4) يحتاج تغييراً
// صريحاً هنا، فلا يمكن تفعيله بمتغير وحده. محاكي Firestore المحلي (firestore_tests/) مستثنى:
// المتغير FIRESTORE_EMULATOR_ORIGIN لا يوجد في أي نشر، ويوجّه كل الكتابة للمحاكي.
export const onlinePaymentsMode = (env) =>
  env.ONLINE_PAYMENTS === "test" &&
  (/-staging$/.test(env.FIREBASE_PROJECT_ID || "") || Boolean(env.FIRESTORE_EMULATOR_ORIGIN))
    ? "test"
    : null;

const EXPECTED_LIVE = false;

// رسالة التحقق من الإشعار تصل بلا حقل live (ثبت 2026-12-08)، والتوثيق لا يحسم وجوده في إشعارات
// الدفع. خادم الاختبار يرفض الصريح live: true فقط. خادم الإنتاج (المرحلة 4) يجب أن يشترط
// live === true صراحةً، فلا تُقبل دفعة تجريبية على طلب حقيقي إن غاب الحقل.
export const modeMatches = (event) => (EXPECTED_LIVE ? event.live === true : event.live !== true);

// الجلسة صالحة لإنشاء طلب "بانتظار التأكيد" عند العودة خلال هذه المدة فقط.
// الإشعار الموثَّق ينشئ الطلب في أي وقت، فالعميل دفع فعلاً.
export const RETURN_WINDOW_MS = 2 * 60 * 60 * 1000;

const ID_RE = /^[\w-]{10,64}$/;

export const toHalalas = (sar) => Math.round(Number(sar) * 100);

// مقارنة بزمن ثابت: بصمتا SHA-256 بطول واحد دائماً، فلا يتسرب طول السر ولا موضع الاختلاف
export async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(String(a))),
    crypto.subtle.digest("SHA-256", enc.encode(String(b))),
  ]);
  const u = new Uint8Array(x);
  const v = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}

// يعيد سبب عدم المطابقة، أو null إن كانت الدفعة مطابقة للجلسة تماماً
export function paymentMismatch(payment, checkout) {
  if (!payment || typeof payment !== "object") return "invalid-payment";
  if (payment.status !== "paid") return "status";
  if (payment.currency !== "SAR") return "currency";
  if (!Number.isInteger(payment.amount) || payment.amount !== checkout.amountHalalas) return "amount";
  const source = payment.source ?? {};
  if (source.company !== "mada") return "network";
  if (source.type !== ONLINE_METHODS[checkout.method]) return "method";
  if (payment.metadata?.checkout_id !== checkout.id) return "checkout";
  return null;
}

const reply = (status, body) => ({ status, body });

// ─── الإشعار ────────────────────────────────────────────────────────────────
// الرد 2xx يعني "استُلم، لا تُعد الإرسال". الخطأ الداخلي يُرمى فيرد العامل 500 وتعيد ميسر المحاولة.

export async function processWebhook(event, { env, store, now = new Date() }) {
  const secret = env.MOYASAR_WEBHOOK_SECRET;
  if (!onlinePaymentsMode(env) || typeof secret !== "string" || secret.length < 16) {
    return reply(503, { error: "not-configured" });
  }
  if (!event || typeof event !== "object" || typeof event.secret_token !== "string") {
    return reply(401, { error: "unauthorized" });
  }
  if (!(await safeEqual(event.secret_token, secret))) return reply(401, { error: "unauthorized" });

  const eventId = typeof event.id === "string" && /^[\w-]{1,100}$/.test(event.id) ? event.id : null;
  if (!eventId) return reply(400, { error: "invalid-event" });

  const prior = await store.getEvent(eventId);
  if (prior?.processed) return reply(200, { ok: true, duplicate: true });
  if (!prior) {
    // يُحفظ كما وصل (بلا السر) للمراجعة والمطابقة. رمز تحقق الإشعار يظهر هنا للمالك
    const { secret_token: _omit, ...rest } = event;
    await store.saveEvent(eventId, {
      type: String(event.type ?? ""),
      live: typeof event.live === "boolean" ? event.live : null,
      receivedAt: now,
      raw: JSON.stringify(rest).slice(0, 20000),
      processed: false,
    });
  }

  const outcome = modeMatches(event) ? await applyEvent(event, { env, store, now }) : "mode-mismatch";
  await store.markEventProcessed(eventId, { result: outcome, processedAt: now });
  return reply(200, { ok: true, result: outcome });
}

async function applyEvent(event, { env, store, now }) {
  const type = String(event.type ?? "");
  if (type === "webhook_verification") return "verification";
  if (!type.startsWith("payment_")) return "ignored-type";

  const payment = event.data;
  const meta = payment?.metadata ?? {};
  // حساب ميسر واحد للمطعمين (D-017): إشعار مطعم آخر يُتجاهل بهدوء
  if (meta.project !== env.FIREBASE_PROJECT_ID) return "other-project";
  const checkoutId = meta.checkout_id;
  if (typeof checkoutId !== "string" || !ID_RE.test(checkoutId)) return "no-checkout";
  const checkout = await store.getCheckout(checkoutId);
  if (!checkout) return "unknown-checkout";
  const paymentId = typeof payment.id === "string" ? payment.id : null;

  if (type === "payment_paid") return applyPaid(payment, paymentId, checkout, { store, now });

  if (type === "payment_failed") {
    if (checkout.state !== "initiated" && checkout.state !== "failed") return "failed-ignored";
    await store.updateCheckout(checkout.id, {
      state: "failed",
      lastFailure: String(payment.source?.message ?? payment.status ?? "").slice(0, 200),
      updatedAt: now,
    });
    return "failed";
  }

  if (type === "payment_refunded") {
    const order = await store.getOrder(checkout.id);
    if (!order || !paymentId || order.paymentId !== paymentId) return "refund-unmatched";
    // ميسر ترسل المبلغ المسترجع حتى الآن (بالهللة) في refunded. الاسترجاع الجزئي (ثمن
    // أصناف ناقصة) يبقي الطلب "مدفوعاً" فيُسلَّم، ويُسجَّل مبلغه فقط. بلا الحقل: كامل
    const refunded = Number.isInteger(payment.refunded) && payment.refunded > 0 ? payment.refunded : null;
    const partial = refunded !== null && Number.isInteger(payment.amount) && refunded < payment.amount;
    const refundedAmount = (refunded ?? payment.amount) / 100;
    await store.patchOrder(checkout.id, partial
      ? { refundedAmount, refundedAt: now, updatedAt: now }
      : { paymentStatus: "refunded", refundedAmount, refundedAt: now, updatedAt: now });
    return partial ? "partially-refunded" : "refunded";
  }

  return "ignored-type";
}

async function applyPaid(payment, paymentId, checkout, { store, now }) {
  const mismatch = paymentMismatch(payment, checkout) ?? (paymentId ? null : "invalid-payment");
  if (mismatch) {
    await store.updateCheckout(checkout.id, {
      state: checkout.state === "ordered" ? "ordered" : "mismatch",
      mismatch,
      mismatchPaymentId: paymentId,
      updatedAt: now,
    });
    const order = await store.getOrder(checkout.id);
    if (order && order.paymentStatus !== "paid") {
      await store.patchOrder(checkout.id, { paymentIssue: mismatch, updatedAt: now });
    }
    return "mismatch";
  }

  // المبلغ المدفوع فعلاً: إن نقص الطلب لاحقاً (أصناف غير متوفرة) يظهر فرق الاسترداد للإدارة
  const paid = { paymentStatus: "paid", paymentId, paidAt: now, paymentConfirmedBy: "webhook", paidAmount: payment.amount / 100 };
  let order = await store.getOrder(checkout.id);
  if (!order) {
    const created = await store.createOrder(checkout, paid, now);
    // سبقته العودة في اللحظة نفسها: الطلب موجود بانتظار التأكيد فيُحدَّث أدناه
    order = created ? null : await store.getOrder(checkout.id);
  }
  if (order) {
    if (order.paymentStatus === "paid" && order.paymentId !== paymentId) {
      // دفعة ثانية للجلسة نفسها: لا تُحتسب، ويستردها المالك من لوحة ميسر
      await store.updateCheckout(checkout.id, { duplicatePaymentId: paymentId, updatedAt: now });
      return "duplicate-payment";
    }
    if (order.paymentStatus === "pending") {
      await store.patchOrder(checkout.id, { ...paid, paymentIssue: null, updatedAt: now });
    }
  }
  await store.updateCheckout(checkout.id, { state: "ordered", paymentId, updatedAt: now });
  return "paid";
}

// ─── عودة العميل من صفحة الدفع ──────────────────────────────────────────────
// حالة العودة من المتصفح لا يوثق بها: لا تجعل الطلب مدفوعاً أبداً. أقصى أثرها إنشاء الطلب
// "بانتظار تأكيد الدفع" (D-012) إن لم يسبقها الإشعار، ولا يُسلَّم قبل التأكيد (firestore.rules).

export async function processReturn({ uid, checkoutId, status }, { store, now = new Date() }) {
  if (typeof checkoutId !== "string" || !ID_RE.test(checkoutId)) return reply(400, { error: "invalid-checkout" });
  const checkout = await store.getCheckout(checkoutId);
  if (!checkout || checkout.customerId !== uid) return reply(404, { error: "checkout-not-found" });

  const existing = await store.getOrder(checkoutId);
  if (existing) return reply(200, { orderId: checkoutId, paymentStatus: existing.paymentStatus });

  const fresh = now.getTime() - new Date(checkout.createdAt).getTime() <= RETURN_WINDOW_MS;
  // "failed": محاولة سابقة فشلت ثم نجحت إعادة المحاولة من النموذج نفسه
  if (status !== "paid" || !["initiated", "failed"].includes(checkout.state) || !fresh) {
    return reply(200, { orderId: null, state: checkout.state });
  }

  await store.createOrder(checkout, { paymentStatus: "pending", paymentConfirmedBy: null }, now);
  const order = await store.getOrder(checkoutId);
  return reply(200, { orderId: checkoutId, paymentStatus: order?.paymentStatus ?? "pending" });
}

// حقول الدفع الإلكتروني في الطلب عند إنشائه من الجلسة (الباقي من buildNewOrder في worker.js)
export function onlinePaymentFields(checkout, pay) {
  return {
    paymentStatus: pay.paymentStatus,
    paymentId: pay.paymentId ?? null,
    paidAt: pay.paidAt ?? null,
    paidAmount: pay.paidAmount ?? null,
    paymentConfirmedBy: pay.paymentConfirmedBy ?? null,
    paymentIssue: null,
    checkoutId: checkout.id,
  };
}
