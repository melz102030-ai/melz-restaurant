// الدفع الإلكتروني عبر ميسر (المرحلة 2، بيئة الاختبار فقط). التصميم: docs/payments/PHASE2_DESIGN.md
//
// لا يُنشأ طلب قبل الدفع: السلة المسعّرة تُحفظ "جلسة دفع" (checkouts)، والطلب يُنشأ مدفوعاً
// حين يثبت الدفع، بثلاث طبقات (D-023): سؤال ميسر بالمفتاح السري لحظة عودة العميل، وإشعار
// ميسر الموثَّق (D-012)، وفحص دوري للطلبات المعلّقة مع تنبيه للإدارة. وإن لم يثبت عند العودة
// يُنشأ "بانتظار تأكيد الدفع". المطابقة بالمبلغ والعملة والشبكة والجلسة في كل الطبقات.
//
// الدوال هنا لا تعرف Firestore: تعمل عبر "مخزن" يُمرَّر لها (worker.js يربطه بـ Firestore،
// والاختبارات بذاكرة)، فيُختبر كل مسار رفض آلياً.

import { hasAdminPermission, staffName } from "./staff.js";
import { isRestaurantOpen } from "./pricing.js";

// طرق الدفع الإلكتروني المعتمدة (D-016) ونوع مصدرها في ميسر. الشبكة مدى فقط.
export const ONLINE_METHODS = Object.freeze({ mada: "creditcard", applePay: "applepay" });
export const isOnlineMethod = (method) => Object.hasOwn(ONLINE_METHODS, method);

// يعمل فقط في وضع الاختبار وعلى مشروع ينتهي بـ -staging. الإنتاج (المرحلة 4) يحتاج تغييراً
// صريحاً هنا، فلا يمكن تفعيله بمتغير وحده. محاكي Firestore المحلي (firestore_tests/) مستثنى:
// المتغير FIRESTORE_EMULATOR_ORIGIN لا يوجد في أي نشر، ويوجّه كل الكتابة للمحاكي.
//
// الحقيقي ("live"): لمشروع مسمّى هنا وحده، فلا يعمل على التجريبي ولا على مطعم لم يُفعَّل بعد.
// تفعيله بمتغير ONLINE_PAYMENTS في wrangler.toml، ولا يوضع قبل المرحلة 4
const LIVE_PROJECTS = ["melz-restaurant"];

export const onlinePaymentsMode = (env) => {
  const project = env.FIREBASE_PROJECT_ID || "";
  const emulator = Boolean(env.FIRESTORE_EMULATOR_ORIGIN);
  if (env.ONLINE_PAYMENTS === "test") return /-staging$/.test(project) || emulator ? "test" : null;
  if (env.ONLINE_PAYMENTS === "live") return LIVE_PROJECTS.includes(project) && !emulator ? "live" : null;
  return null;
};

// رسالة التحقق من الإشعار تصل بلا حقل live (ثبت 2026-12-08)، والتوثيق لا يحسم وجوده في إشعارات
// الدفع. خادم الاختبار يرفض الصريح live: true فقط. والحقيقي يشترط live === true صراحةً، فلا
// تُقبل دفعة تجريبية على طلب حقيقي. وإن غاب الحقل أكّد الدفعةَ سؤالُ ميسر بالمفتاح الحقيقي.
export const modeMatches = (event, env) => {
  const mode = onlinePaymentsMode(env);
  return mode === "live" ? event.live === true : mode === "test" && event.live !== true;
};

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

// ─── الدفع مرتين (PAY-008) ───────────────────────────────────────────────────

// كل دفعة زائدة أو مخالفة للجلسة، في قائمة. الحقل المفرد من الجلسات الأقدم
export const paymentList = (list, single) =>
  [...new Set([...(Array.isArray(list) ? list : []), ...(typeof single === "string" && single ? [single] : [])])];

// بصمة السلة: الأصناف وكمياتها وخياراتها وملاحظاتها ونوع الطلب. تُحفظ مع الطلب، فيُعرف من
// يدفع السلة نفسها مرة ثانية (دفع ثم أغلق الصفحة فبقيت سلته ممتلئة)
export async function cartKey(priced) {
  const shape = JSON.stringify([
    priced.orderType ?? "",
    // مرتبة: السلة نفسها بترتيب إضافة مختلف هي نفسها (PAY-014)
    (priced.items ?? []).map((i) => JSON.stringify([
      i.menuItemId, i.quantity, i.note ?? "",
      (i.selectedOptions ?? []).map((o) => [o.groupName ?? o.name ?? "", o.selectedNames ?? []]),
    ])).sort(),
  ]);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(shape));
  return [...new Uint8Array(digest).slice(0, 12)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const REPEAT_WINDOW_MS = 3 * 60 * 60 * 1000;

// طلب إلكتروني مدفوع (أو بانتظار التأكيد) بالسلة نفسها في آخر 3 ساعات ولم يُلغَ
export function findRepeatOrder(orders, key, now) {
  const hit = orders.find((o) =>
    key && o.cartKey === key && isOnlineMethod(o.paymentMethod) &&
    ["paid", "pending"].includes(o.paymentStatus) && o.status !== "cancelled" &&
    now.getTime() - new Date(o.createdAt).getTime() <= REPEAT_WINDOW_MS);
  return hit ? hit.id : null;
}

// محاولات الدفع السابقة للسلة نفسها، قبل فتح جلسة جديدة (PAY-014): دفعة وافق عليها البنك ولم
// يصل إشعارها ولم يعد عميلها لا يظهر لها طلب بعد، فيُسأل عنها ميسر. المدفوعة تُنشئ طلبها الآن.
// { orderId } لها طلب، أو { waiting: true } دفعة بدأت ولم تنتهِ. attempts: الجلسات غير المحسومة
export const ATTEMPT_WINDOW_MS = 30 * 60 * 1000;
const MAX_ATTEMPTS_ASKED = 3;

export async function checkOpenAttempts({ uid, key }, { env, store, moyasar, now = new Date() }) {
  const attempts = (await store.listOpenCheckoutsOf(uid))
    .filter((c) => key && c.order?.cartKey === key && ["initiated", "failed"].includes(c.state) && ageOf(c, now) <= ATTEMPT_WINDOW_MS)
    .sort((a, b) => ageOf(a, now) - ageOf(b, now));
  const checks = await Promise.all(attempts.slice(0, MAX_ATTEMPTS_ASKED).map(async (checkout) => ({
    checkout, check: await findPaidByCheckout(checkout, { env, store, moyasar, now, by: "recheck" }),
  })));
  const paid = checks.find(({ check }) => check.result === "paid" || check.result === "duplicate-payment");
  return {
    orderId: paid ? paid.checkout.id : null,
    waiting: checks.some(({ check }) => check.reason === "not-paid-yet"),
    attempts,
  };
}

// آخر صفحة دفع للسلة نفسها هي الصالحة وحدها، فلا تُدفع من تبويبين
export async function replaceAttempts(attempts, checkoutId, { store, now = new Date() }) {
  for (const c of attempts) await store.updateCheckout(c.id, { replacedBy: checkoutId, updatedAt: now });
}

// ─── رقم جلسة موقَّع (مراجعة 2026-12-18، البند 4) ─────────────────────────────
// سؤال حالة الجلسة بلا دخول: الرقم يحمل توقيعه، فيُرفض المزوّر قبل أي قراءة من قاعدة البيانات
const enc = new TextEncoder();
async function idMac(base, secret) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode("checkout:" + base)));
  return btoa(String.fromCharCode(...sig.slice(0, 9))).replace(/\+/g, "A").replace(/\//g, "B").replace(/=+$/, "");
}
export async function signedCheckoutId(base, secret) {
  return secret ? `${base}_${await idMac(base, secret)}` : base;
}
// بلا سر لا تحقق (نسخ الاختبار). والجلسات القديمة بلا توقيع تُرفض في السؤال وحده، فتعرض الصفحة النموذج
export async function checkoutIdSigned(id, secret) {
  if (!secret) return true;
  const i = String(id ?? "").lastIndexOf("_");
  if (i < 1) return false;
  return safeEqual(id.slice(i + 1), await idMac(id.slice(0, i), secret));
}

// صفحة دفع تُركت مفتوحة لا تُدفع بعد هذه المدة: قد يكون المطعم أغلق أو تغيّر السعر (PAY-015).
// المنع في الصفحة قبل الدفع. ومن دُفع فعلاً يُنشأ طلبه في أي وقت
export const CHECKOUT_TTL_MS = 15 * 60 * 1000;

// صفحة الدفع تسأل قبل عرض النموذج، ومرة أخيرة لحظة الضغط على الدفع: جلسة صار لها طلب لا تُدفع
// مرة ثانية (زر الرجوع مثلاً)، فتعيد العميل لتتبع طلبه. stop: سبب منع الدفع من هذه الصفحة.
// لا يُرجَع إلا رقم الجلسة نفسها
export async function processCheckoutState({ checkoutId }, { env, store, now = new Date() }) {
  if (!onlinePaymentsMode(env)) return reply(403, { error: "online-payment-disabled" });
  if (typeof checkoutId !== "string" || !ID_RE.test(checkoutId)) return reply(400, { error: "invalid-checkout" });
  if (await store.getOrder(checkoutId)) return reply(200, { orderId: checkoutId });
  const checkout = await store.getCheckout(checkoutId);
  if (!checkout) return reply(404, { error: "checkout-not-found" });
  if (checkout.state === "ordered") return reply(200, { orderId: checkoutId });
  const stop = checkout.replacedBy ? "replaced" : ageOf(checkout, now) > CHECKOUT_TTL_MS ? "expired" : null;
  return reply(200, { orderId: null, stop });
}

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

  const outcome = modeMatches(event, env) ? await applyEvent(event, { env, store, now }) : "mode-mismatch";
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
    // في جلسة الدفع أولاً: تبقى ولو حُذف الطلب، فيصل تنبيه الاسترداد من اللوحة (البند 3)
    await store.updateCheckout(checkout.id, {
      providerRefundedHalalas: Number.isInteger(payment.refunded) && payment.refunded > 0
        ? Math.min(payment.refunded, checkout.amountHalalas) : checkout.amountHalalas,
      providerRefundedAt: now,
    });
    const order = await store.getOrder(checkout.id);
    if (!order || !paymentId || order.paymentId !== paymentId) return "refund-unmatched";
    // ميسر ترسل المبلغ المسترجع حتى الآن (بالهللة) في refunded. الاسترجاع الجزئي (ثمن
    // أصناف ناقصة) يبقي الطلب "مدفوعاً" فيُسلَّم، ويُسجَّل مبلغه فقط. بلا الحقل: كامل
    // ولا يُسجَّل أكثر من مبلغ الدفعة مهما حمل الإشعار
    const refunded = Number.isInteger(payment.refunded) && payment.refunded > 0
      ? Math.min(payment.refunded, checkout.amountHalalas) : null;
    const partial = refunded !== null && refunded < checkout.amountHalalas;
    const refundedAmount = (refunded ?? checkout.amountHalalas) / 100;
    await store.patchOrder(checkout.id, partial
      ? { refundedAmount, refundedAt: now, updatedAt: now }
      : { paymentStatus: "refunded", refundedAmount, refundedAt: now, updatedAt: now });
    return partial ? "partially-refunded" : "refunded";
  }

  // عكس الدفعة قبل التسوية (D-022): رجعت كلها
  if (type === "payment_voided") {
    await store.updateCheckout(checkout.id, { providerRefundedHalalas: checkout.amountHalalas, providerRefundedAt: now });
    const order = await store.getOrder(checkout.id);
    if (!order || !paymentId || order.paymentId !== paymentId || !Number.isInteger(payment.amount)) return "void-unmatched";
    await store.patchOrder(checkout.id, { paymentStatus: "refunded", refundedAmount: Math.min(payment.amount, checkout.amountHalalas) / 100, refundedAt: now, updatedAt: now });
    return "voided";
  }

  return "ignored-type";
}

// دفعة وصلت والمطعم لا يستقبل (صفحة دفع قديمة دُفعت بعد الإغلاق، مراجعة 2026-12-18، البند
// السابق 10): الطلب يُنشأ لأن المال وصل، وتُنبَّه الإدارة لتحضيره أو إرجاعه
async function warnIfClosed(checkout, { store, now }) {
  if (!store.getSettings || !store.addStaffEvent) return;
  try {
    const settings = await store.getSettings();
    if (isRestaurantOpen(settings, now.getTime())) return;
    const order = await store.getOrder(checkout.id);
    await store.addStaffEvent({
      type: "system", at: now, announced: false,
      text: `دفعة وصلت والمطعم لا يستقبل الطلبات\nالطلب #${order?.orderNumber ?? checkout.id.slice(-6)} · ${(checkout.amountHalalas / 100).toFixed(2)} ر.س\nجهّزوه أو أرجعوا المبلغ`,
    });
  } catch (e) {
    console.error("closed-payment-warning-failed", String(e).slice(0, 200));
  }
}

async function applyPaid(payment, paymentId, checkout, { store, now, by = "webhook" }) {
  const mismatch = paymentMismatch(payment, checkout) ?? (paymentId ? null : "invalid-payment");
  if (mismatch) {
    // القائمة من آخر نسخة للجلسة، فلا تمحو دفعة وصلت في اللحظة نفسها
    const fresh = (await store.getCheckout(checkout.id)) ?? checkout;
    const known = paymentList(fresh.mismatchPaymentIds, fresh.mismatchPaymentId);
    const id = paymentId ?? "unknown";
    await store.updateCheckout(checkout.id, {
      state: fresh.state === "ordered" ? "ordered" : "mismatch",
      open: false,
      mismatch,
      mismatchPaymentId: paymentId,
      // تنبيه تيليجرام مرة واحدة لكل دفعة، ولو وصلت من الإشعار والعودة معاً
      ...(!known.includes(id) && { mismatchPaymentIds: [...known, id], needsAlert: true }),
      updatedAt: now,
    });
    const order = await store.getOrder(checkout.id);
    if (order && order.paymentStatus !== "paid") {
      await store.patchOrder(checkout.id, { paymentIssue: mismatch, updatedAt: now });
    }
    return "mismatch";
  }

  // المبلغ المدفوع فعلاً: إن نقص الطلب لاحقاً (أصناف غير متوفرة) يظهر فرق الاسترداد للإدارة
  const paid = { paymentStatus: "paid", paymentId, paidAt: now, paymentConfirmedBy: by, paidAmount: payment.amount / 100 };
  let order = await store.getOrder(checkout.id);
  if (!order) {
    const created = await store.createOrder(checkout, paid, now);
    if (created) await warnIfClosed(checkout, { store, now });
    // سبقته العودة في اللحظة نفسها: الطلب موجود بانتظار التأكيد فيُحدَّث أدناه
    order = created ? null : await store.getOrder(checkout.id);
  }
  if (order) {
    if (order.paymentId && order.paymentId !== paymentId) {
      // دفعة أخرى لجلسة لها دفعة، أياً كانت حالة الطلب (مدفوع أو مسترجع): لا تُحتسب، وتنبه
      // الإدارة لتستردها من لوحة ميسر
      const fresh = (await store.getCheckout(checkout.id)) ?? checkout;
      const known = paymentList(fresh.duplicatePaymentIds, fresh.duplicatePaymentId);
      if (!known.includes(paymentId)) {
        await store.updateCheckout(checkout.id, {
          duplicatePaymentId: paymentId,
          duplicatePaymentIds: [...known, paymentId],
          needsAlert: true,
          updatedAt: now,
        });
      }
      return "duplicate-payment";
    }
    if (order.paymentStatus === "pending") {
      await store.patchOrder(checkout.id, { ...paid, paymentOpen: false, paymentIssue: null, paymentCheck: null, updatedAt: now });
    }
  }
  await store.updateCheckout(checkout.id, { state: "ordered", open: false, paymentId, updatedAt: now });
  return "paid";
}

// ─── عودة العميل من صفحة الدفع ──────────────────────────────────────────────
// حالة العودة من المتصفح لا يوثق بها: لا تجعل الطلب مدفوعاً أبداً. أقصى أثرها إنشاء الطلب
// "بانتظار تأكيد الدفع" (D-012) إن لم يسبقها الإشعار، ولا يُسلَّم قبل التأكيد (firestore.rules).

// رقم دفعة ميسر كما يصل في رابط العودة (UUID)
const PAYMENT_ID_RE = /^[\w-]{10,64}$/;

// سؤال ميسر مباشرة بالمفتاح السري عن الدفعة (D-023). جوابها موثوق كالإشعار: الخادم سأل
// بنفسه، والمطابقة كاملة في applyPaid. "unknown" يعني لا قرار، فيبقى المسار السابق
async function verifyWithMoyasar(paymentId, checkout, { env, store, moyasar, now, by }) {
  if (!moyasar || !secretKeyOk(env) || typeof paymentId !== "string" || !PAYMENT_ID_RE.test(paymentId)) {
    return { result: "unknown", reason: "no-check" };
  }
  const fetched = await moyasar.getPayment(paymentId);
  if (!fetched.ok) return { result: "unknown", reason: "moyasar-unavailable" };
  const payment = fetched.body;
  // دفعة جلسة أخرى أو رقم غير صحيح: لا قرار منها
  if (payment?.id !== paymentId || payment?.metadata?.checkout_id !== checkout.id) {
    return { result: "unknown", reason: "foreign-payment" };
  }
  if (payment.status === "failed") return { result: "failed" };
  if (payment.status !== "paid") return { result: "unknown", reason: `status-${String(payment.status).slice(0, 20)}` };
  return { result: await applyPaid(payment, paymentId, checkout, { store, now, by }) };
}

// بلا رقم دفعة: البحث في دفعات ميسر برقم الجلسة المرفق بها (البيانات المرفقة قابلة للبحث)
async function findPaidByCheckout(checkout, { env, store, moyasar, now, by }) {
  if (!moyasar || !secretKeyOk(env)) return { result: "unknown", reason: "no-check" };
  const found = await moyasar.findPayments(checkout.id);
  if (!found.ok || !Array.isArray(found.body?.payments)) return { result: "unknown", reason: "moyasar-unavailable" };
  const mine = found.body.payments.filter((p) => p?.metadata?.checkout_id === checkout.id && typeof p?.id === "string");
  const paid = mine.find((p) => p.status === "paid");
  if (paid) return { result: await applyPaid(paid, paid.id, checkout, { store, now, by }) };
  if (mine.length > 0 && mine.every((p) => p.status === "failed")) return { result: "failed" };
  return { result: "unknown", reason: mine.length ? "not-paid-yet" : "no-payment" };
}

// برقم الدفعة إن وُجد (من العودة أو المحفوظ في الجلسة)، وإلا بالبحث برقم الجلسة
async function confirmFromMoyasar(paymentId, checkout, ctx) {
  const id = typeof paymentId === "string" && PAYMENT_ID_RE.test(paymentId) ? paymentId : checkout.returnPaymentId;
  if (typeof id === "string" && PAYMENT_ID_RE.test(id)) return verifyWithMoyasar(id, checkout, ctx);
  return findPaidByCheckout(checkout, ctx);
}

const checkReason = (check) =>
  check.result === "failed" ? "not-paid" : check.result === "mismatch" ? "mismatch" : check.reason;

export async function processReturn({ uid, checkoutId, status, paymentId }, { env = {}, store, moyasar = null, now = new Date() }) {
  if (typeof checkoutId !== "string" || !ID_RE.test(checkoutId)) return reply(400, { error: "invalid-checkout" });
  const checkout = await store.getCheckout(checkoutId);
  if (!checkout || checkout.customerId !== uid) return reply(404, { error: "checkout-not-found" });

  let existing = await store.getOrder(checkoutId);
  if (existing && existing.paymentStatus !== "pending") {
    return reply(200, { orderId: checkoutId, paymentStatus: existing.paymentStatus });
  }

  // الطبقة الأولى: التأكيد لحظة العودة من ميسر نفسها. وشاشة "نتحقق من دفعتك" تستدعي هذا
  // كل 10 ثوانٍ للطلب المعلّق، فيُعاد السؤال برقم الدفعة المحفوظ أو برقم الجلسة
  const check = await confirmFromMoyasar(paymentId, checkout, { env, store, moyasar, now, by: "return" });
  if (check.result === "paid" || check.result === "duplicate-payment") {
    const order = await store.getOrder(checkoutId);
    if (order) return reply(200, { orderId: checkoutId, paymentStatus: order.paymentStatus });
  }
  if (check.result === "failed" || check.result === "mismatch") {
    if (existing) {
      const reason = checkReason(check);
      if (existing.paymentCheck !== reason) await store.patchOrder(checkoutId, { paymentCheck: reason, paymentCheckedAt: now });
      return reply(200, { orderId: checkoutId, paymentStatus: existing.paymentStatus });
    }
    return reply(200, { orderId: null, state: check.result === "failed" ? "failed" : "mismatch" });
  }
  // لا قرار من ميسر: يُحفظ رقم الدفعة ليعيد الفحص الدوري السؤال (الطبقة الثالثة)
  if (typeof paymentId === "string" && PAYMENT_ID_RE.test(paymentId) && checkout.returnPaymentId !== paymentId) {
    await store.updateCheckout(checkoutId, { returnPaymentId: paymentId, updatedAt: now });
  }

  existing = existing ?? (await store.getOrder(checkoutId));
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

// ─── الفحص الدوري (D-023، الطبقة الثالثة) ───────────────────────────────────
// كل دقيقة: الطلبات "بانتظار تأكيد الدفع" بعد دقيقة من إنشائها يُسأل عنها ميسر برقم الدفعة
// المحفوظ عند العودة. المدفوعة تُؤكَّد وحدها، وغيرها يُسجَّل سببه في paymentCheck، والإدارة
// ترى تنبيهاً بعد 5 دقائق (PAYMENT_ALERT_MS) بهذا السبب. بعد 30 دقيقة الفحص كل 10 دقائق
export const RECHECK_AFTER_MS = 60 * 1000;
export const PAYMENT_ALERT_MS = 5 * 60 * 1000;
const SLOW_RECHECK_AFTER_MS = 30 * 60 * 1000;
const STOP_RECHECK_AFTER_MS = 24 * 60 * 60 * 1000;
// حدود للدورة الواحدة (PAY-005): اتصالات الخادم محدودة العدد. ما زاد ينتظر الدورة التالية
export const MAX_ORDERS_PER_SWEEP = 6;
const MAX_FOUND_PER_SWEEP = 2;
const RECENT_PAGES = 2;
const DAY_PAGES = 8;

const ageOf = (doc, now) => now.getTime() - new Date(doc.createdAt).getTime();

export async function processPendingPayments({ env, store, moyasar, now = new Date() }) {
  if (!onlinePaymentsMode(env)) return [];
  const results = [];
  const slowTick = now.getUTCMinutes() % 10 === 0;
  const ctx = { env, store, moyasar, now, by: "recheck" };

  // paymentOpen على الطلبات الإلكترونية المعلّقة وحدها، فلا يُقرأ نقد ولا طلب انتهى أمره
  const pending = (await store.listPendingOrders())
    .filter((o) => o.paymentStatus === "pending" && isOnlineMethod(o.paymentMethod))
    .map((order) => ({ order, age: ageOf(order, now) }));
  // ملغى لم يُدفع ومضى يومه: لا يُقرأ بعد الآن. غير الملغى يبقى ظاهراً للإدارة حتى تتصرف
  for (const { order } of pending.filter(({ order, age }) => order.status === "cancelled" && age > STOP_RECHECK_AFTER_MS).slice(0, MAX_FOUND_PER_SWEEP)) {
    await store.patchOrder(order.id, { paymentOpen: false, updatedAt: now });
  }
  const due = pending
    .filter(({ age }) => age >= RECHECK_AFTER_MS && age <= STOP_RECHECK_AFTER_MS && (age <= SLOW_RECHECK_AFTER_MS || slowTick))
    .sort((x, y) => x.age - y.age);
  // الأحدث أولاً لأن عميله ينتظر. ولو زاد العدد يدور الدور على الباقي فلا يُنسى طلب
  const fresh = due.slice(0, MAX_ORDERS_PER_SWEEP / 2);
  const rest = due.slice(fresh.length);
  const turn = rest.length ? (Math.floor(now.getTime() / 60_000) * (MAX_ORDERS_PER_SWEEP - fresh.length)) % rest.length : 0;
  const others = [...rest.slice(turn), ...rest.slice(0, turn)].slice(0, MAX_ORDERS_PER_SWEEP - fresh.length);
  for (const { order } of [...fresh, ...others]) {
    const checkout = await store.getCheckout(order.checkoutId ?? order.id);
    const check = checkout ? await confirmFromMoyasar(null, checkout, ctx) : { result: "unknown", reason: "no-checkout" };
    if (check.result === "paid" || check.result === "duplicate-payment") {
      results.push([order.id, check.result]);
      continue;
    }
    const reason = checkReason(check);
    if (order.paymentCheck !== reason) await store.patchOrder(order.id, { paymentCheck: reason, paymentCheckedAt: now });
    results.push([order.id, reason]);
  }

  if (moyasar && secretKeyOk(env)) results.push(...(await findLostPayments(ctx, slowTick)));
  return results;
}

// دفع ثم أغلق المتصفح قبل العودة، ولم يصل إشعاره: لا طلب ولا رقم دفعة. تُقرأ قائمة دفعات
// ميسر (الأحدث أولاً) مرة واحدة لكل الجلسات المفتوحة معاً، والمدفوعة المطابقة تُنشئ الطلب
// مدفوعاً كما يفعل الإشعار. كل دقيقة لجلسات آخر نصف ساعة، وكل 10 دقائق لآخر 24 ساعة
async function findLostPayments(ctx, slowTick) {
  const { store, moyasar, now } = ctx;
  const listed = slowTick
    ? await store.listOpenCheckouts()
    : await store.listRecentCheckouts(new Date(now.getTime() - SLOW_RECHECK_AFTER_MS));
  const open = new Map();
  let oldest = Infinity;
  let closed = 0;
  for (const checkout of listed) {
    if (!["initiated", "failed"].includes(checkout.state)) continue;
    const age = ageOf(checkout, now);
    if (age > STOP_RECHECK_AFTER_MS) {
      // جلسة متروكة انتهى وقتها: لا تُقرأ بعد اليوم. إشعار ميسر المتأخر يبقى مقبولاً لها
      if (checkout.open !== false && closed < MAX_FOUND_PER_SWEEP) {
        closed++;
        await store.updateCheckout(checkout.id, { open: false, updatedAt: now });
      }
    } else if (age >= RECHECK_AFTER_MS) {
      open.set(checkout.id, checkout);
      oldest = Math.min(oldest, new Date(checkout.createdAt).getTime());
    }
  }

  const results = [];
  let page = 1;
  for (let i = 0; open.size > 0 && i < (slowTick ? DAY_PAGES : RECENT_PAGES); i++) {
    const res = await moyasar.listPayments(page);
    const payments = res.ok && Array.isArray(res.body?.payments) ? res.body.payments : null;
    if (!payments) break;
    for (const p of payments) {
      const checkout = open.get(p?.metadata?.checkout_id);
      if (!checkout || p.status !== "paid" || typeof p.id !== "string") continue;
      open.delete(checkout.id);
      // طلبه موجود ومعلّق: يتابعه الفحص أعلاه
      if (await store.getOrder(checkout.id)) continue;
      const result = await applyPaid(p, p.id, checkout, ctx);
      results.push([checkout.id, `found-${result}`]);
      if (results.length >= MAX_FOUND_PER_SWEEP) return results;
    }
    const last = Date.parse(payments.at(-1)?.created_at);
    page = res.body.meta?.next_page;
    // لا دفعة لجلسة قبل إنشائها
    if (!page || last < oldest) break;
  }
  return results;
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
    // ما دام الدفع معلّقاً يتابعه الفحص الدوري وتنبيه الإدارة بهذا الحقل (PAY-005)
    paymentOpen: pay.paymentStatus === "pending",
    checkoutId: checkout.id,
  };
}

// ─── الاسترجاع من نظامنا (قرار المالك 2026-12-10، D-018) ─────────────────────
// المطعم يضغط "استرجاع المستحق" ولا يرى لوحة ميسر. الخادم وحده يحدد المبلغ:
// الطلب الملغى كل ما دُفع، وغيره ما زاد عن إجماليه (أصناف ناقصة)، ناقصاً ما
// استرجعته ميسر فعلاً (تُقرأ الدفعة منها قبل كل استرجاع، فلا يُسترجع مرتين).
export const REFUND_LOCK_MS = 2 * 60 * 1000;

// المفتاح السري: للاسترجاع (D-021)، ولسؤال ميسر عن الدفعة (D-023). مفتاح من الوضع الآخر يُرفض
// قبل أي اتصال بميسر
const SECRET_PREFIX = { test: "sk_test_", live: "sk_live_" };
export const secretKeyOk = (env) => {
  const prefix = SECRET_PREFIX[onlinePaymentsMode(env)];
  return Boolean(prefix) && typeof env.MOYASAR_SECRET_KEY === "string" && env.MOYASAR_SECRET_KEY.startsWith(prefix);
};
export const refundKeyOk = secretKeyOk;

// ما يبقى للمطعم من الدفعة بالهللة: لا شيء إن أُلغي الطلب، وإلا إجماليه الحالي
const keptHalalas = (order) => (order.status === "cancelled" ? 0 : toHalalas(order.total));

// ما أرجعه المطعم خارج ميسر وأكده المدير (PAY-006). حقل مستقل عن refundedAmount، فتبقى
// المطابقة مع ميسر صحيحة
const manualHalalas = (order) => toHalalas(order.manualRefundedAmount ?? 0);

export function refundDueHalalas(order, paymentAmount, alreadyRefunded) {
  return Math.max(0, paymentAmount - keptHalalas(order) - alreadyRefunded - manualHalalas(order));
}

// طلب الاسترجاع بعد فحص المتصل والطلب، ومعه دفعته من ميسر. error: رد جاهز بالرفض
async function loadRefund({ profile, orderId }, { env, store, moyasar }) {
  if (!refundKeyOk(env)) return { error: reply(503, { error: "not-configured", message: "الاسترجاع غير مفعّل بعد" }) };
  if (!hasAdminPermission(profile, "orders")) {
    return { error: reply(403, { error: "forbidden", message: "الاسترجاع للمدير بصلاحية الطلبات" }) };
  }
  // كل استرجاع يُسجَّل باسم من نفّذه، ويظهر في تنبيه البوت (D-032)
  const name = staffName(profile);
  if (!name) {
    return { error: reply(409, { error: "name-required", message: "أضف اسمك في حسابك أولاً، فكل استرجاع يُسجَّل باسم من نفّذه" }) };
  }
  if (typeof orderId !== "string" || !ID_RE.test(orderId)) return { error: reply(400, { error: "invalid-order" }) };

  const order = await store.getOrder(orderId);
  if (!order) return { error: reply(404, { error: "order-not-found", message: "الطلب غير موجود" }) };
  if (!isOnlineMethod(order.paymentMethod) || !order.paymentId || !["paid", "refunded"].includes(order.paymentStatus)) {
    return { error: reply(409, { error: "not-refundable", message: "هذا الطلب لم يُدفع إلكترونياً" }) };
  }

  // الحقيقة من ميسر: المبلغ المدفوع وما استُرجع منه حتى الآن
  const fetched = await moyasar.getPayment(order.paymentId);
  if (!fetched.ok) return { error: reply(502, { error: "moyasar-unavailable", message: "تعذّر الوصول لميسر، حاول بعد قليل" }) };
  const payment = fetched.body;
  if (payment?.id !== order.paymentId || !Number.isInteger(payment.amount) ||
      payment.amount !== toHalalas(order.paidAmount ?? order.total)) {
    return { error: reply(409, { error: "payment-mismatch", message: "بيانات الدفعة لا تطابق الطلب، راجع المدير" }) };
  }
  // الدفعة المعكوسة رجعت كلها، وحقل refunded فيها صفر
  const refundedBefore = payment.status === "voided"
    ? payment.amount
    : Number.isInteger(payment.refunded) ? payment.refunded : 0;
  return { order, payment, refundedBefore, name, due: refundDueHalalas(order, payment.amount, refundedBefore) };
}

// الاسترجاع للمدير بصلاحية الطلبات وحده (D-021)، والمطبخ لا يسترجع
export async function processRefund({ uid, profile, orderId }, { env, store, moyasar, now = new Date() }) {
  const loaded = await loadRefund({ profile, orderId }, { env, store, moyasar });
  if (loaded.error) return loaded.error;
  const { order, payment, refundedBefore, due, name } = loaded;
  const role = profile.role;
  if (due < 1) {
    await syncRefunded(store, order, payment, refundedBefore, now);
    return reply(409, { error: "nothing-due", message: "لا مبلغ مستحق للاسترجاع" });
  }
  // ميسر تقبل الاسترداد مرة واحدة للدفعة (PAY-006): الباقي يرجع خارجها ثم يؤكده المدير
  if (refundedBefore > 0) {
    await syncRefunded(store, order, payment, refundedBefore, now);
    return reply(409, { error: "manual-refund-needed", message: "ميسر تسمح باسترداد واحد للدفعة. أرجع الباقي للعميل ثم أكّد الإرجاع" });
  }

  // قفل حتى لا يُسترجع مرتين بضغطتين متتاليتين أو من جهازين
  const lock = { orderId, by: uid, role, amountHalalas: due, createdAt: now };
  if (!(await store.createRefundLock(orderId, lock))) {
    const held = await store.getRefundLock(orderId);
    if (held && now.getTime() - new Date(held.createdAt).getTime() < REFUND_LOCK_MS) {
      return reply(409, { error: "refund-in-progress", message: "الاسترجاع قيد التنفيذ، حدّث الصفحة بعد دقيقة" });
    }
    await store.replaceRefundLock(orderId, lock);
  }

  const log = { orderId, paymentId: order.paymentId, by: uid, byName: name, role, amountHalalas: due, refundedBefore, at: now };

  // المبلغ كاملاً قبل التسوية: عكس الدفعة (D-022)، فيختفي الحجز من حساب العميل أسرع من
  // الاسترداد. رفض ميسر الصريح (سُوّيت الدفعة مثلاً) يعني استرداداً عادياً. وغير المؤكد
  // يتوقف هنا، فلا يُضاف استرداد فوق عكس ربما نُفّذ
  if (due === payment.amount && refundedBefore === 0 && payment.status === "paid") {
    const voided = await moyasar.voidPayment(order.paymentId);
    // النجاح يُقبل فقط إن أعادت ميسر الدفعة نفسها معكوسة. رد ناجح بلا ذلك "غير مؤكد"
    if (voided.ok && !isPayment(voided.body, order.paymentId, "voided", payment.amount)) {
      await store.logRefund({ ...log, kind: "void", result: "unknown", error: "unconfirmed-response" });
      return reply(502, { error: "refund-unknown", message: "لم نتأكد من تنفيذ الاسترجاع، حدّث الصفحة بعد دقيقتين" });
    }
    if (voided.ok) {
      await markAdminRefund(store, order, { adminRefundedHalalas: payment.amount, adminRefundedByName: name }, now);
      await syncRefunded(store, order, payment, payment.amount, now);
      await store.logRefund({ ...log, kind: "void", result: "done", refundedAfter: payment.amount });
      await store.deleteRefundLock(orderId);
      return reply(200, { ok: true, refundedAmount: payment.amount / 100, amount: due / 100, voided: true });
    }
    await store.logRefund({ ...log, kind: "void", result: voided.definitive ? "rejected" : "unknown", error: voided.error ?? null });
    if (!voided.definitive) {
      return reply(502, { error: "refund-unknown", message: "لم نتأكد من تنفيذ الاسترجاع، حدّث الصفحة بعد دقيقتين" });
    }
  }

  const result = await moyasar.refund(order.paymentId, due);
  if (!result.ok) {
    await store.logRefund({ ...log, result: result.definitive ? "rejected" : "unknown", error: result.error ?? null });
    // الرفض الصريح يسمح بإعادة المحاولة فوراً. غير المؤكد يبقى مقفلاً دقيقتين حتى تظهر نتيجته في ميسر
    if (result.definitive) await store.deleteRefundLock(orderId);
    return reply(502, {
      error: result.definitive ? "refund-rejected" : "refund-unknown",
      message: result.definitive ? "رفضت ميسر الاسترجاع، راجع المدير" : "لم نتأكد من تنفيذ الاسترجاع، حدّث الصفحة بعد دقيقتين",
    });
  }

  // النجاح يُقبل فقط إن أعادت ميسر الدفعة نفسها وفيها المبلغ المسترد. غيره "غير مؤكد"، ويبقى
  // القفل حتى تظهر النتيجة في ميسر
  const refundedAfter = result.body?.refunded;
  if (!isPayment(result.body, order.paymentId, "refunded", payment.amount) || !Number.isInteger(refundedAfter) ||
      refundedAfter < refundedBefore + due) {
    await store.logRefund({ ...log, kind: "refund", result: "unknown", error: "unconfirmed-response" });
    return reply(502, { error: "refund-unknown", message: "لم نتأكد من تنفيذ الاسترجاع، حدّث الصفحة بعد دقيقتين" });
  }
  await markAdminRefund(store, order, { adminRefundedHalalas: refundedAfter, adminRefundedByName: name }, now);
  await syncRefunded(store, order, { ...payment, ...result.body }, refundedAfter, now);
  await store.logRefund({ ...log, kind: "refund", result: "done", refundedAfter });
  await store.deleteRefundLock(orderId);
  return reply(200, { ok: true, refundedAmount: refundedAfter / 100, amount: due / 100 });
}

// رد ميسر هو الدفعة نفسها بالحالة والمبلغ المتوقعين
const isPayment = (body, id, status, amount) =>
  body?.id === id && body.status === status && body.amount === amount;

// ما استُرد بزر «استرجاع» في الإدارة، في جلسة الدفع التي لا يكتبها أي متصفح. ما زاد عليه في
// الطلب استُرد من لوحة ميسر مباشرة، فيُنبَّه عنه (D-031). يُكتب قبل الطلب، فلا يُحسب خارجياً
// فشل هذه الكتابة لا يوقف استرداداً نُفّذ في ميسر: أسوأ أثرها تنبيه زائد
// ومن نفّذه، لتنبيه البوت
async function markAdminRefund(store, order, fields, now) {
  try {
    await store.updateCheckout(order.checkoutId ?? order.id, { ...fields, updatedAt: now });
  } catch (e) {
    console.error("admin-refund-mark-failed", String(e).slice(0, 200));
  }
}

async function syncRefunded(store, order, payment, refundedHalalas, now) {
  if (refundedHalalas < 1) return;
  const full = refundedHalalas + manualHalalas(order) >= payment.amount;
  await store.patchOrder(order.id, full
    ? { paymentStatus: "refunded", refundedAmount: refundedHalalas / 100, refundedAt: now, updatedAt: now }
    : { refundedAmount: refundedHalalas / 100, refundedAt: now, updatedAt: now });
}

// المدير أرجع الباقي للعميل خارج ميسر (تحويل بنكي مثلاً) ويؤكد ذلك. يُقبل فقط بعد أن
// استُخدم استرداد ميسر الوحيد، وبالمبلغ المستحق نفسه الذي رآه المدير. لا يحرّك مالاً
export async function processManualRefund({ uid, profile, orderId, amount }, { env, store, moyasar, now = new Date() }) {
  const loaded = await loadRefund({ profile, orderId }, { env, store, moyasar });
  if (loaded.error) return loaded.error;
  const { order, payment, refundedBefore, due, name } = loaded;
  if (due < 1) return reply(409, { error: "nothing-due", message: "لا مبلغ مستحق للعميل" });
  if (refundedBefore < 1) return reply(409, { error: "use-refund", message: "استخدم زر الاسترجاع لهذا الطلب" });
  if (typeof amount !== "number" || toHalalas(amount) !== due) {
    return reply(409, { error: "amount-changed", message: "تغيّر المبلغ المستحق، حدّث الصفحة" });
  }

  const lock = { orderId, by: uid, role: profile.role, amountHalalas: due, createdAt: now };
  if (!(await store.createRefundLock(orderId, lock))) {
    const held = await store.getRefundLock(orderId);
    if (held && now.getTime() - new Date(held.createdAt).getTime() < REFUND_LOCK_MS) {
      return reply(409, { error: "refund-in-progress", message: "العملية قيد التنفيذ، حدّث الصفحة بعد دقيقة" });
    }
    await store.replaceRefundLock(orderId, lock);
  }
  // ضغطة من جهاز آخر سبقت هذه بين القراءة والقفل: لا يُسجَّل الإرجاع مرتين
  const current = await store.getOrder(orderId);
  if (manualHalalas(current ?? {}) !== manualHalalas(order)) {
    await store.deleteRefundLock(orderId);
    return reply(409, { error: "nothing-due", message: "سُجّل هذا الإرجاع من جهاز آخر" });
  }
  // مجموع مطلق لا زيادة، فإعادة الكتابة لا تضاعفه
  const manual = manualHalalas(order) + due;
  await markAdminRefund(store, order, { manualRefundedHalalas: manual, manualRefundedByName: name }, now);
  await store.patchOrder(orderId, {
    ...(refundedBefore + manual >= payment.amount && { paymentStatus: "refunded" }),
    refundedAmount: refundedBefore / 100,
    manualRefundedAmount: manual / 100,
    manualRefundedAt: now,
    manualRefundedBy: uid,
    updatedAt: now,
  });
  await store.logRefund({
    orderId, paymentId: order.paymentId, by: uid, byName: name, role: profile.role, amountHalalas: due, refundedBefore, at: now,
    kind: "manual", result: "done",
  });
  await store.deleteRefundLock(orderId);
  return reply(200, { ok: true, amount: due / 100 });
}


