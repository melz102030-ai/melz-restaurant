// ربط التوصيل مع شركة المناديب (الشروق إكسبرس، D-050). طلب التوصيل يُرسل لهم تلقائياً عند
// قبوله، وحالاتهم تصل إلى رابطنا فتتقدم حالة الطلب عندنا. العميل لا يرى شيئاً من هذا.
// المال: رسومهم من محفظة المطعم، والعميل يدفع فاتورتنا فقط. فالكاش يُرسل بإجمالي الفاتورة،
// والمدفوع مسبقاً بصفر. ولا يمس أي حقل مالي في الطلب.
// المخزن والاتصال بهم يُمرَّران، فتُختبر بلا Firestore ولا شبكة.
import { hasAdminPermission } from "./staff.js";
import { outsideServiceArea } from "./pricing.js";

const reply = (status, body) => ({ status, body });
const ID_RE = /^[\w-]{1,128}$/;

// حالاتهم الموثقة. الرتبة تمنع رجوع الحالة إن وصل إشعار قديم بعد أحدث منه
export const STATUS = {
  1: { rank: 1, label: "أُرسل للمندوب" },
  23: { rank: 1, label: "أُرسل للمندوب" },
  2: { rank: 1, label: "بانتظار قبول مندوب" },
  17: { rank: 2, label: "المندوب قبل" },
  16: { rank: 3, label: "المندوب في المطعم" },
  6: { rank: 4, label: "استلم الطلب" },
  8: { rank: 5, label: "المندوب عند العميل" },
  9: { rank: 6, label: "تم التوصيل" },
  10: { rank: 9, label: "ألغته شركة التوصيل", cancelled: true },
  21: { rank: 0, label: "إلغاء قيد المعالجة" },
  22: { rank: 0, label: "إلغاء قيد المعالجة" },
};
const PICKED_UP = 4;
const AT_CUSTOMER = 5;
const DELIVERED = 6;
const ACCEPTED = 2;

// أول وقت لكل مرحلة (delivery.times)، يكتبه الخادم وحده ولا يُستبدل. «ready» من المطبخ
const TIME_KEY = { 17: "accepted", 16: "atRestaurant", 6: "pickedUp", 8: "atCustomer", 9: "delivered", 10: "cancelled" };
export function stampTime(times, key, now) {
  const t = times && typeof times === "object" ? { ...times } : {};
  if (key && !t[key]) t[key] = now.toISOString();
  return t;
}
// بعد 5 دقائق من الإرسال بلا قبول: تنبيه واحد، والمطبخ يحسبها بنفسه من sentAt
export const NO_DRIVER_MS = 5 * 60_000;
const notAccepted = (d) => d.active === true && !!d.ref && rankOf(d) < ACCEPTED;

const OUR_RANK = { pending: 0, confirmed: 1, preparing: 2, ready: 3, outForDelivery: 4, delivered: 5, cancelled: 9 };
const DISPATCH_STATUSES = new Set(["preparing", "ready"]);
export const MAX_ATTEMPTS = 5;
const BACKOFF_MIN = [1, 2, 5, 10, 15];
const STALE_MS = 3 * 60_000;
const LOCK_MS = 60_000;
const PER_TICK = 5;

// ─── الإعداد ────────────────────────────────────────────────────────────────
// الرابط ورقم الفرع متغيرات في wrangler.toml، والمفتاح سر يضعه المالك (ALSHROUQ_TOKEN).
// بدون أحدها لا يُرسل شيء
export function deliveryConfig(env) {
  const baseUrl = String(env.ALSHROUQ_BASE_URL ?? "").trim();
  const branchId = String(env.ALSHROUQ_BRANCH_ID ?? "").trim();
  const token = String(env.ALSHROUQ_TOKEN ?? "").trim();
  if (!/^https:\/\//.test(baseUrl) || !/^\d{1,20}$/.test(branchId) || !/^[\w.~-]{8,512}$/.test(token)) return null;
  return { baseUrl: baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`, branchId: Number(branchId), token };
}

export const isStagingProvider = (env) => /staging/.test(String(env.ALSHROUQ_BASE_URL ?? ""));

// ─── بناء الطلب ─────────────────────────────────────────────────────────────

// صيغة الجوال عندهم غير موثقة بدقة (مثال 501234567). كل التحويل هنا، فتغييرها سطر واحد
export function formatPhone(raw) {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.startsWith("00966")) d = d.slice(5);
  else if (d.startsWith("966")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return /^5\d{8}$/.test(d) ? d : null;
}

const isOnline = (o) => o.paymentMethod === "mada" || o.paymentMethod === "applePay";

// ما يحصّله المندوب من العميل: فاتورتنا كاملة في الكاش، ولا شيء في المدفوع مسبقاً.
// المدفوع الذي لم يتأكد دفعه بعد ينتظر، فلا يخرج طلب بلا تحصيل ولا دفع
export function collection(order) {
  if (order.paymentMethod === "cash") {
    const total = Math.round(Number(order.total ?? 0) * 100) / 100;
    return total > 0 ? { paymentType: 1, value: total } : { wait: "invalid-total" };
  }
  if (isOnline(order) || order.paymentMethod === "manualBankTransfer") {
    return order.paymentStatus === "paid" ? { paymentType: 3, value: 0 } : { wait: "awaiting-payment" };
  }
  return { fail: "unsupported-payment" };
}

const clip = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

// خانة الملاحظات تظهر للمندوب (أكدوها): رقم طلبنا ووقت الجاهزية، وملاحظة العميل إن قصرت
export function driverDetails(order) {
  const parts = [`طلب #${order.orderNumber ?? ""}`];
  const mins = Number(order.estimatedMinutes);
  if (Number.isFinite(mins) && mins > 0) parts.push(`جاهز خلال ${mins} دقيقة`);
  const note = clip(order.notes, 120);
  return note ? `${parts.join(" - ")}\n${note}` : parts.join(" - ");
}

export function createPayload(order, cfg, clientId = order.id) {
  const pay = collection(order);
  if (!pay.paymentType) return pay;
  const phone = formatPhone(order.customerPhone);
  if (!phone) return { fail: "invalid-phone" };
  const lat = order.deliveryLat;
  const lng = order.deliveryLng;
  const coord = (v, max) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= max;
  if (!coord(lat, 90) || !coord(lng, 180) || (lat === 0 && lng === 0)) return { fail: "no-location" };
  return {
    body: {
      branch_id: cfg.branchId,
      client_order_id: clientId,
      payment_type: pay.paymentType,
      value: pay.value,
      customer_name: clip(order.customerName, 80) || "عميل",
      customer_phone: phone,
      customer_lat: lat,
      customer_lng: lng,
      customer_address: clip(order.deliveryAddress, 250),
      details: driverDetails(order),
    },
    value: pay.value,
    paymentType: pay.paymentType,
  };
}

// ─── الاتصال بهم ────────────────────────────────────────────────────────────
// المفتاح جزء من الرابط، فلا يُكتب الرابط ولا نص الرد الخام في السجل
// timeoutMs: مهلة للاتصال كله (الرد وقراءته). بعدها يُقطع ويرجع كانقطاع الشبكة (message "timeout")
export function alshrouqClient(cfg, fetchImpl = fetch) {
  const send = async (path, body, signal) => {
    let res;
    try {
      res = await fetchImpl(`${cfg.baseUrl}${cfg.token}/${path}`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(body),
        ...(signal ? { signal } : {}),
      });
    } catch {
      return { ok: false, status: 0, data: {}, message: "network" };
    }
    let data = {};
    try {
      data = await res.json();
    } catch {
      data = {};
    }
    const message = clip(data?.message ?? data?.error ?? (typeof data?.errors === "string" ? data.errors : ""), 160);
    return { ok: res.ok, status: res.status, data: data ?? {}, message };
  };
  const call = async (path, body, timeoutMs = 0) => {
    if (!(timeoutMs > 0)) return send(path, body);
    const ctrl = new AbortController();
    let timer;
    const late = new Promise((resolve) => {
      timer = setTimeout(() => {
        ctrl.abort();
        resolve({ ok: false, status: 0, data: {}, message: "timeout" });
      }, timeoutMs);
    });
    try {
      return await Promise.race([send(path, body, ctrl.signal), late]);
    } finally {
      clearTimeout(timer);
    }
  };
  return {
    create: (body) => call("orders/create", body),
    cancel: (orderId, reason) => call("orders/cancel", { order_id: String(orderId), cancellation_reason: reason }),
    get: (orderId) => call("orders/get", { order_id: Number(orderId) }),
    track: (orderId) => call("orders/track-order", { order_id: Number(orderId) }),
    // المسافة الفعلية بالطريق من الفرع إلى العميل ورسومهم، بلا إنشاء طلب
    rate: (lat, lng, timeoutMs = RATE_TIMEOUT_MS) =>
      call("orders/get-rate", { pickup_id: cfg.branchId, delivery_lat: lat, delivery_lng: lng }, timeoutMs),
  };
}

// ─── تطبيق حالة منهم على طلبنا ──────────────────────────────────────────────

const driverInfo = (d) => (d && typeof d === "object"
  ? { driverName: clip(d.name, 60) || null, driverPhone: clip(d.full_phone_number ?? d.phone, 20) || null }
  : {});

const alert = (store, now, text) => store.addStaffEvent({ type: "system", text, at: now, announced: false });

// يحدّث حقول التوصيل، ويقدّم حالة طلبنا عند الاستلام والتسليم فقط. لا يرجع ولا يمس المال.
// الطلب المدفوع إلكترونياً لا يخرج ولا يُسلَّم قبل تأكيد الدفع، كما في القواعد
export async function applyStatus(order, event, { store, now }) {
  const statusId = Number(event.status_id);
  const known = STATUS[statusId];
  const d = order.delivery ?? {};
  const label = known?.label ?? (clip(event.status_label, 60) || `حالة ${statusId}`);
  if (!Number.isInteger(statusId)) return { changed: false };
  // إشعار مكرر، أو أقدم مما وصل، أو بعد إلغائهم: لا كتابة. الرتبة أعلى ما وصل، فلا تنزل
  // بحالة «إلغاء قيد المعالجة» ولا بحالة غير معروفة
  const prevRank = rankOf(d);
  if (d.statusId === statusId || d.state === "cancelled") return { changed: false };
  if (known && known.rank > 0 && !known.cancelled && known.rank < prevRank) return { changed: false };

  const next = {
    ...d,
    statusId,
    statusLabel: label,
    rank: Math.max(prevRank, known && !known.cancelled ? known.rank : 0),
    lastUpdateAt: now,
    ...driverInfo(event.driver),
    times: stampTime(d.times, TIME_KEY[statusId], now),
  };
  const fields = {};
  const our = order.status;
  const paidOk = !isOnline(order) || order.paymentStatus === "paid";
  const notes = [];

  if (known?.cancelled) {
    next.state = "cancelled";
    next.active = false;
    if (our !== "cancelled" && d.cancelRequested !== true) {
      notes.push(`طلب ${num(order)}: ألغته شركة التوصيل، أعد إرساله أو ألغه من المطبخ`);
    }
  } else if (known && known.rank >= DELIVERED) {
    next.state = "delivered";
    next.active = false;
    if (our !== "cancelled" && our !== "delivered") {
      if (paidOk) Object.assign(fields, { status: "delivered", updatedAt: now });
      else notes.push(`طلب ${num(order)}: سلّمه المندوب، والدفع الإلكتروني لم يتأكد بعد`);
    }
  } else if (known && known.rank >= PICKED_UP) {
    next.state = "pickedUp";
    if (our === "cancelled") {
      if (!d.pickupAlerted) notes.push(`طلب ${num(order)}: ملغى عندنا والمندوب استلمه، تواصل مع شركة التوصيل`);
      next.pickupAlerted = true;
    } else if (OUR_RANK[our] < OUR_RANK.outForDelivery) {
      if (paidOk) Object.assign(fields, { status: "outForDelivery", updatedAt: now });
      else notes.push(`طلب ${num(order)}: استلمه المندوب، والدفع الإلكتروني لم يتأكد بعد`);
    }
  } else if (!known || known.rank === 0) {
    next.state = d.state ?? "sent";
    if (!known) notes.push(`طلب ${num(order)}: حالة جديدة من شركة التوصيل: ${label}`);
  } else {
    next.state = next.rank >= 2 ? "accepted" : "sent";
  }
  await store.patchOrder(order.id, { ...fields, delivery: next });
  for (const text of notes) await alert(store, now, text);
  return { changed: true, status: fields.status ?? null };
}

const num = (o) => `#${o.orderNumber ?? o.id}`;
const rankOf = (d) => Number(d.rank ?? STATUS[Number(d.statusId)]?.rank ?? 0);

// ─── إرسال الطلب ────────────────────────────────────────────────────────────

const eligible = (order) =>
  order.orderType === "delivery" &&
  DISPATCH_STATUSES.has(order.status) &&
  !(Array.isArray(order.unavailableItemIds) && order.unavailableItemIds.length > 0);

// بعد تشغيل الشركة يُرسل لها ما قُبل بعد تشغيلها فقط. الأقدم، وما معه مندوب من مناديبنا،
// يبقى مع النظام السابق. بلا وقت تشغيل محفوظ (تشغيل قديم) لا تصفية، كما كان
const acceptedAt = (o) => new Date(o.estimatedSetAt ?? o.createdAt ?? 0).getTime();
export function companyOwns(order, settings) {
  if (order.driverId) return false;
  const since = settings?.companySince ? new Date(settings.companySince).getTime() : NaN;
  return !Number.isFinite(since) || acceptedAt(order) >= since;
}

// إعادة الإرسال بعد إلغاء الشركة: يرفضون رقم طلب مكرراً، فيُرسل برقم جديد (<id>-r<n>)،
// ويُحفظ رقمهم القديم للمراجعة. إشعاراتهم تعود لطلبنا بحذف اللاحقة
const MAX_PREV_REFS = 5;
const canResend = (d) =>
  !!d.ref && d.active !== true && d.cancelRequested !== true && (d.state === "cancelled" || d.state === "failed");
const clientIdOf = (orderId, d) => (typeof d.clientId === "string" && d.clientId ? d.clientId : orderId);
export const orderIdFromClient = (id) => String(id ?? "").replace(/-r\d{1,3}$/, "");
function resendBase(orderId, d) {
  const n = Number(d.resends ?? 0) + 1;
  return {
    ...d,
    ref: null,
    active: false,
    statusId: null,
    statusLabel: null,
    rank: 0,
    driverName: null,
    driverPhone: null,
    noDriverAlerted: false,
    pickupAlerted: false,
    attempts: 0,
    prevRefs: [...(Array.isArray(d.prevRefs) ? d.prevRefs : []), d.ref].slice(-MAX_PREV_REFS),
    resends: n,
    clientId: `${orderId}-r${n}`,
    times: d.times?.ready ? { ready: d.times.ready } : {},
  };
}
const carry = (d) =>
  Object.fromEntries(Object.entries({ prevRefs: d.prevRefs, resends: d.resends, clientId: d.clientId }).filter(([, v]) => v != null));

const paymentWaitText = (o) => (o.paymentMethod === "manualBankTransfer" ? "بانتظار تأكيد التحويل" : "بانتظار تأكيد الدفع");

// إرسال واحد للطلب. القفل (delivery_dispatch/{id}) يمنع أن يرسله المطبخ والفحص الدوري
// في اللحظة نفسها، ورقم طلبنا عندهم (client_order_id) يمنع التكرار من جهتهم
export async function dispatchOrder(orderId, { store, client, cfg, now, manual = false }) {
  const settings = await store.getDeliverySettings();
  if (settings?.enabled !== true) return { skipped: "disabled" };
  if (!companyMode(await store.getSettings())) return { skipped: "own-drivers" };
  if (!cfg) return { skipped: "not-configured" };
  const order = await store.getOrder(orderId);
  if (!order) return { skipped: "not-found" };
  const d = order.delivery ?? {};
  const resend = manual && canResend(d);
  if (d.ref && !resend) return { skipped: "already-sent" };
  if (d.state === "unknown") return { skipped: "needs-review" };
  if (!eligible(order)) return { skipped: "not-eligible" };
  if (!d.ref && !d.state && !companyOwns(order, settings)) return { skipped: "before-company" };
  if (!manual && d.nextAttemptAt && new Date(d.nextAttemptAt) > now) return { skipped: "backoff" };
  if (!manual && Number(d.attempts ?? 0) >= MAX_ATTEMPTS) return { skipped: "gave-up" };

  const payload = createPayload(order, cfg);
  if (payload.wait === "awaiting-payment") {
    // يُسجَّل مرة واحدة، ويُرسل في الفحص الدوري التالي لتأكيد الدفع
    if (d.state !== "waiting-payment" && !d.ref) {
      await store.patchOrder(order.id, { delivery: { ...d, state: "waiting-payment", active: false, lastUpdateAt: now } });
      await alert(store, now, `طلب ${num(order)}: ${paymentWaitText(order)}، يُرسل للمندوب بعد تأكيده`);
    }
    return { skipped: payload.wait };
  }
  if (payload.wait) return { skipped: payload.wait };
  if (payload.fail) {
    if (d.error !== payload.fail) {
      await store.patchOrder(order.id, { delivery: { ...d, state: "failed", error: payload.fail, active: false, lastUpdateAt: now } });
      await alert(store, now, `طلب ${num(order)}: لم يُرسل لشركة التوصيل (${FAIL_TEXT[payload.fail] ?? payload.fail})، ألغه من المطبخ أو أرسله من لوحتهم`);
    }
    return { failed: payload.fail };
  }

  if (!(await store.claimDispatch(order.id, now, LOCK_MS))) return { skipped: "in-flight" };
  try {
    // من أخذ القفل قبلنا ربما أرسله للتو: نقرأ الطلب من جديد قبل الإرسال
    const fresh = await store.getOrder(order.id);
    const fd0 = fresh?.delivery ?? {};
    const again = resend && fd0.ref === d.ref && canResend(fd0);
    if (!fresh || (fd0.ref && !again) || !eligible(fresh)) return { skipped: "already-sent" };
    const fd = again ? resendBase(fresh.id, fd0) : fd0;
    const sending = createPayload(fresh, cfg, clientIdOf(fresh.id, fd));
    if (!sending.body) return { skipped: sending.wait ?? sending.fail };
    const attempts = Number(fd.attempts ?? 0) + 1;
    const res = await client.create(sending.body);
    const ref = res.data?.order_id ?? res.data?.data?.order_id;
    if (res.ok && ref != null) {
      await store.patchOrder(order.id, {
        delivery: {
          ...carry(fd),
          ref: String(ref),
          state: "sent",
          statusId: Number(res.data.status_id ?? res.data.data?.status_id ?? 1),
          statusLabel: STATUS[Number(res.data.status_id)]?.label ?? STATUS[1].label,
          rank: 1,
          sentAt: now,
          lastUpdateAt: now,
          value: sending.value,
          paymentType: sending.paymentType,
          fees: Number(res.data.fees ?? res.data.data?.fees) || null,
          attempts,
          error: null,
          active: true,
          times: stampTime(fd.times, "sent", now),
        },
      });
      return { sent: String(ref) };
    }
    if (res.status === 404 && /already exists/i.test(res.message)) {
      // أُرسل من قبل ولم يُحفظ رقمه عندنا: لا نعيد الإرسال، والموظف يراجع لوحتهم
      await store.patchOrder(order.id, { delivery: { ...fd, state: "unknown", error: "duplicate", attempts, active: false, lastUpdateAt: now } });
      await alert(store, now, `طلب ${num(order)}: موجود عند شركة التوصيل مسبقاً، راجعه في لوحتهم أو ألغه من المطبخ`);
      return { failed: "duplicate" };
    }
    const error = res.status === 0 ? "network" : `http-${res.status}`;
    const waitMin = BACKOFF_MIN[Math.min(attempts - 1, BACKOFF_MIN.length - 1)];
    await store.patchOrder(order.id, {
      delivery: {
        ...fd,
        state: "failed",
        error,
        errorMessage: res.message || null,
        attempts,
        nextAttemptAt: new Date(now.getTime() + waitMin * 60_000),
        active: false,
        lastUpdateAt: now,
      },
    });
    if (attempts === 1 || attempts === MAX_ATTEMPTS) {
      await alert(store, now, `طلب ${num(order)}: تعذّر إرساله لشركة التوصيل${attempts === MAX_ATTEMPTS ? " بعد عدة محاولات" : ""}، أعد إرساله أو ألغه من المطبخ`);
    }
    return { failed: error };
  } finally {
    await store.releaseDispatch(order.id);
  }
}

const FAIL_TEXT = {
  "invalid-phone": "رقم جوال العميل غير صحيح",
  "no-location": "لا يوجد موقع على الخريطة",
  "unsupported-payment": "طريقة الدفع غير مدعومة",
  "invalid-total": "مبلغ الطلب غير صحيح",
};

// سبب عدم الإرسال بكلام الموظف، لرسالة زر «إعادة الإرسال»
const SYNC_TEXT = {
  ...FAIL_TEXT,
  "awaiting-payment": "بانتظار تأكيد الدفع",
  "needs-review": "موجود عند شركة التوصيل، راجع لوحتهم",
  duplicate: "موجود عند شركة التوصيل، راجع لوحتهم",
  "in-flight": "جارٍ الإرسال، انتظر قليلاً",
  "not-eligible": "الطلب ليس في مرحلة الإرسال",
  "before-company": "الطلب مع نظام المناديب السابق",
  "own-drivers": "نظام المناديب الحالي ليس شركة التوصيل",
  disabled: "ربط شركة التوصيل متوقف",
  "not-configured": "ربط شركة التوصيل غير مضبوط",
  "already-sent": "أُرسل من قبل",
};
function withMessage(out) {
  if (out.sent) return out;
  const code = out.failed ?? out.skipped;
  const message = SYNC_TEXT[code] ?? (out.failed ? "تعذّر الاتصال بشركة التوصيل، حاول بعد قليل" : null);
  return message ? { ...out, message } : out;
}

// ما يستحق المحاولة في الفحص الدوري، بلا اتصال: لا تُشغل الخانات الخمس طلبات لن تُرسل
// (مهلة، أو محاولات منتهية، أو بيانات ناقصة، أو دفع لم يتأكد، أو مع النظام السابق)
function due(o, settings, now) {
  const d = o.delivery ?? {};
  if (!eligible(o) || d.ref || d.state === "unknown") return false;
  if (!d.state && !companyOwns(o, settings)) return false;
  if (d.nextAttemptAt && new Date(d.nextAttemptAt) > now) return false;
  if (Number(d.attempts ?? 0) >= MAX_ATTEMPTS) return false;
  if (d.state === "failed" && FAIL_TEXT[d.error]) return false;
  if (d.state === "waiting-payment" && collection(o).wait) return false;
  return true;
}

// ─── إلغاء طلب ألغيناه ──────────────────────────────────────────────────────
// قبل الاستلام يُلغى عندهم، وبعده يُنبَّه الموظف فقط
export async function cancelDelivery(order, { store, client, now }) {
  const d = order.delivery ?? {};
  // «موجود عندهم مسبقاً» بلا رقم عندنا: لا نستطيع إلغاءه عندهم، فيُنبَّه الموظف مرة
  if (!d.ref && d.state === "unknown" && order.status === "cancelled" && !d.cancelAlerted) {
    await store.patchOrder(order.id, { delivery: { ...d, cancelAlerted: true, lastUpdateAt: now } });
    await alert(store, now, `طلب ${num(order)}: ملغى عندنا، ألغه من لوحة شركة التوصيل إن كان عندهم`);
    return { alerted: true };
  }
  if (!d.ref || d.active !== true || order.status !== "cancelled" || d.cancelRequested === true) return { skipped: true };
  const picked = rankOf(d) >= PICKED_UP;
  if (picked) {
    if (!d.pickupAlerted) {
      await store.patchOrder(order.id, { delivery: { ...d, pickupAlerted: true, lastUpdateAt: now } });
      await alert(store, now, `طلب ${num(order)}: ملغى عندنا والمندوب استلمه، تواصل مع شركة التوصيل`);
    }
    return { alerted: true };
  }
  const res = await client.cancel(d.ref, "Branch cancel orders");
  if (res.ok) {
    await store.patchOrder(order.id, {
      delivery: {
        ...d, cancelRequested: true, state: "cancelled", active: false, statusLabel: "أُلغي عند شركة التوصيل", lastUpdateAt: now,
        times: stampTime(d.times, "cancelled", now),
      },
    });
    return { cancelled: true };
  }
  await store.patchOrder(order.id, { delivery: { ...d, cancelRequested: true, lastUpdateAt: now } });
  await alert(store, now, `طلب ${num(order)}: ملغى عندنا وتعذّر إلغاؤه عند شركة التوصيل، ألغه من لوحتهم`);
  return { failed: res.status };
}

// ─── الفحص الدوري (كل دقيقة، فقط إن كان الربط مفعلاً) ─────────────────────
// يرسل ما لم يُرسل (قبول من الإدارة مثلاً)، ويلغي ما أُلغي عندنا، ويسأل عن الطلب الذي
// لم يصل إشعاره منذ دقائق، فلا يعلق طلب إن ضاع إشعار
// poll: false (ALSHROUQ_POLL = "off" في بيئة التجربة) يوقف سؤالهم عن الحالة فقط، فتأتي كل
// حالة من إشعاراتهم. الإرسال وإعادة المحاولة والإلغاء وتنبيه «لم يقبله مندوب» تبقى
export async function runDeliveryCheck({ store, client, cfg, now, poll = true }) {
  const settings = await store.getDeliverySettings();
  if (settings?.enabled !== true || !cfg) return [];
  const results = [];
  const candidates = (await store.listDispatchCandidates())
    .filter((o) => due(o, settings, now))
    .slice(0, PER_TICK);
  for (const o of candidates) {
    results.push({ id: o.id, ...(await dispatchOrder(o.id, { store, client, cfg, now })) });
  }
  let polls = 0;
  for (const o of await store.listActiveDeliveries()) {
    if (o.status === "cancelled") {
      results.push({ id: o.id, ...(await cancelDelivery(o, { store, client, now })) });
      continue;
    }
    if (noDriverDue(o, now)) {
      o.delivery = await alertNoDriver(o, { store, now }, false);
      results.push({ id: o.id, noDriver: true });
    }
    if (poll === false) continue;
    const last = new Date(o.delivery?.lastUpdateAt ?? 0).getTime();
    if (polls >= PER_TICK || now.getTime() - last < STALE_MS) continue;
    polls++;
    const res = await client.get(o.delivery.ref);
    const data = res.data?.data ?? res.data;
    if (res.ok && data?.status_id != null) {
      const out = await applyStatus(o, data, { store, now });
      if (!out.changed) await store.patchOrder(o.id, { delivery: { ...o.delivery, lastUpdateAt: now } });
      results.push({ id: o.id, polled: true });
    } else {
      await store.patchOrder(o.id, { delivery: { ...o.delivery, lastUpdateAt: now } });
    }
  }
  return results;
}

// لم يقبله مندوب بعد 5 دقائق من الإرسال: تنبيه واحد
function noDriverDue(o, now) {
  const d = o.delivery ?? {};
  if (!notAccepted(d) || d.noDriverAlerted === true || o.status === "delivered" || o.status === "cancelled") return false;
  const sent = new Date(d.sentAt ?? NaN).getTime();
  return Number.isFinite(sent) && now.getTime() - sent >= NO_DRIVER_MS;
}
async function alertNoDriver(order, { store, now }, ready) {
  const next = { ...order.delivery, noDriverAlerted: true };
  await store.patchOrder(order.id, { delivery: next });
  await alert(store, now, `طلب ${num(order)}: ${ready ? "جاهز ولم يقبله مندوب بعد" : "لم يقبله مندوب بعد"}`);
  return next;
}

// ─── إشعاراتهم (Webhook) ────────────────────────────────────────────────────

const enc = new TextEncoder();
// مقارنة ثابتة الزمن، فلا يُستنتج المفتاح من سرعة الرد
export async function sameSecret(a, b) {
  const [x, y] = await Promise.all([a, b].map((v) => crypto.subtle.digest("SHA-256", enc.encode(String(v)))));
  const u = new Uint8Array(x);
  const w = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ w[i];
  return diff === 0;
}

export async function processDeliveryWebhook({ authorization, event }, { env, store, now }) {
  const secret = String(env.ALSHROUQ_WEBHOOK_TOKEN ?? "");
  const given = String(authorization ?? "").replace(/^Bearer\s+/i, "").trim();
  if (secret.length < 24 || !given || !(await sameSecret(given, secret))) return reply(401, { error: "unauthorized" });
  if (!event || typeof event !== "object") return reply(400, { error: "invalid-body" });
  const raw = String(event.client_order_id ?? "");
  if (!ID_RE.test(raw) || event.order_id == null) return reply(200, { ok: true, ignored: "unknown-order" });
  // بعد إعادة الإرسال رقمنا عندهم <id>-r<n>: يعود لطلبنا بحذف اللاحقة
  const id = orderIdFromClient(raw);
  let order = await store.getOrder(id);
  if (!order && id !== raw) order = await store.getOrder(raw);
  // يجب أن يطابق رقم طلبهم ما حفظناه عند الإرسال
  if (!order || order.delivery?.ref !== String(event.order_id)) return reply(200, { ok: true, ignored: "unknown-order" });
  const out = await applyStatus(order, event, { store, now });
  return reply(200, { ok: true, changed: out.changed });
}

// ─── من الموظفين ────────────────────────────────────────────────────────────

const runsOrders = (p) => p?.role === "kitchen" || hasAdminPermission(p, "orders") || hasAdminPermission(p, "kitchen");

// المطبخ بعد القبول أو الإلغاء، وزر «إعادة الإرسال»: الخادم يقرر ماذا يفعل بالطلب
export async function processDeliverySync({ profile, orderId, manual, body }, ctx) {
  if (!runsOrders(profile)) return reply(403, { error: "forbidden", message: "ليست لديك صلاحية لهذا" });
  if (typeof orderId !== "string" || !ID_RE.test(orderId)) return reply(400, { error: "invalid-body" });
  const order = await ctx.store.getOrder(orderId);
  if (!order) return reply(404, { error: "order-not-found" });
  if (order.status === "cancelled") {
    if ((await ctx.store.getDeliverySettings())?.enabled !== true || !ctx.cfg) return reply(200, { ok: true, skipped: "disabled" });
    return reply(200, { ok: true, ...(await cancelDelivery(order, ctx)) });
  }
  if (body?.event === "ready") return reply(200, { ok: true, ...withMessage(await markReady(order, ctx)) });
  return reply(200, { ok: true, ...withMessage(await dispatchOrder(orderId, { ...ctx, manual: manual === true })) });
}

// المطبخ جهّز الطلب: يُسجَّل وقت الجاهزية، وإن لم يقبله مندوب بعد يُنبَّه الموظف فوراً.
// وما لم يُرسل بعد يُحاول إرساله كالمعتاد
async function markReady(order, ctx) {
  const { store, now } = ctx;
  if (order.orderType !== "delivery" || order.status !== "ready") return { skipped: "not-eligible" };
  const settings = await store.getDeliverySettings();
  if (settings?.enabled !== true) return { skipped: "disabled" };
  if (!companyMode(await store.getSettings())) return { skipped: "own-drivers" };
  const d = order.delivery ?? {};
  if (!d.state && !companyOwns(order, settings)) return { skipped: "before-company" };
  const next = { ...d, times: stampTime(d.times, "ready", now) };
  const noDriver = notAccepted(d) && d.noDriverAlerted !== true;
  if (noDriver) next.noDriverAlerted = true;
  if (noDriver || !d.times?.ready) await store.patchOrder(order.id, { delivery: next });
  if (noDriver) await alert(store, now, `طلب ${num(order)}: جاهز ولم يقبله مندوب بعد`);
  if (d.ref) return { ready: true, noDriver };
  return { ready: true, ...(await dispatchOrder(order.id, { ...ctx, manual: false })) };
}

// نظام المناديب واحد فقط في كل وقت (قرار المالك): مناديبنا (full أو whatsapp) أو الشركة
// (company). الخادم وحده يكتب company مع المفتاح، والإرسال يشترط الاثنين معاً، فلا يعمل
// النظامان في آن واحد ولو غيّر أحد الوضع من نسخة قديمة للإدارة
export const OWN_DRIVER_MODES = ["full", "whatsapp"];
export const companyMode = (settings) => settings?.driverSystemMode === "company";

// مفتاح الربط في الإدارة (صلاحية الإعدادات). يُحفظ في مستند للخادم وحده
export async function processDeliverySettings({ profile, body }, { env, store, now }) {
  if (!hasAdminPermission(profile, "settings")) return reply(403, { error: "forbidden", message: "للمدير بصلاحية الإعدادات" });
  const view = (s) => ({
    enabled: s?.enabled === true,
    configured: deliveryConfig(env) !== null,
    webhookReady: String(env.ALSHROUQ_WEBHOOK_TOKEN ?? "").length >= 24,
    staging: isStagingProvider(env),
  });
  const current = await store.getDeliverySettings();
  if (body?.action === "status") return reply(200, view(current));
  if (body?.action === "set" && typeof body.enabled === "boolean") {
    if (body.enabled && deliveryConfig(env) === null) {
      return reply(409, { error: "not-configured", message: "مفتاح شركة التوصيل غير مضاف في الخادم" });
    }
    const mode = body.enabled ? "company" : OWN_DRIVER_MODES.includes(body.mode) ? body.mode : "full";
    const next = { ...(current ?? {}), enabled: body.enabled, changedAt: now };
    // وقت التشغيل: ما قُبل قبله يبقى مع النظام السابق. يُحفظ أيضاً في إعداد المطعم ليراه المطبخ
    const starting = body.enabled && current?.enabled !== true;
    if (starting) next.companySince = now;
    const modeFields = starting ? { driverSystemMode: mode, companySince: now } : { driverSystemMode: mode };
    // الإرسال يشترط المفتاح والوضع معاً. الترتيب يجعل فشل الكتابة الثانية يترك مناديبنا
    // شغالين والإرسال متوقفاً، لا طلباً بلا مندوب
    if (body.enabled) {
      await store.saveDeliverySettings(next);
      await store.patchSettings(modeFields);
    } else {
      await store.patchSettings(modeFields);
      await store.saveDeliverySettings(next);
    }
    return reply(200, { ...view(next), mode });
  }
  return reply(400, { error: "invalid-body" });
}

// ─── تتبع المندوب للعميل ────────────────────────────────────────────────────
// صفحة العميل تسأل خادمنا، وخادمنا يسألهم (مع ذاكرة ثوانٍ قليلة)، فلا يتصل جوال العميل بهم
// ولا يرى اسمهم ولا رابطهم. الموقع بعد الاستلام فقط، والوقت المتوقع لا يُعرض إلا بوحدة
// مؤكدة (ALSHROUQ_ETA_UNIT) وفي حدود منطقية
const MAX_ETA_MIN = 180;

export function etaMinutes(value, unit) {
  const n = Number(value);
  if (value === null || value === undefined || value === "" || !Number.isFinite(n) || n < 0) return null;
  const minutes = unit === "seconds" ? n / 60 : unit === "minutes" ? n : null;
  if (minutes === null || minutes > MAX_ETA_MIN) return null;
  return Math.max(1, Math.round(minutes));
}

const coordPair = (lat, lng) => {
  const a = Number(lat);
  const b = Number(lng);
  if (lat === null || lng === null || lat === undefined || lng === undefined) return null;
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a) > 90 || Math.abs(b) > 180 || (a === 0 && b === 0)) return null;
  return { lat: a, lng: b };
};

// ردّهم من track-order أو orders/get بأشكاله الموثقة، إلى { driver, eta } أو null
export function liveFromResponse(res) {
  if (!res?.ok) return null;
  const data = res.data?.data ?? res.data ?? {};
  const drv = data.driver && typeof data.driver === "object" ? data.driver : {};
  return {
    driver: coordPair(drv.lat ?? drv.latitude, drv.lng ?? drv.longitude),
    eta: data.eta && typeof data.eta === "object" ? { pickup: data.eta.pickup ?? null, delivery: data.eta.delivery ?? null } : null,
  };
}

const firstName = (name) => clip(name, 60).split(" ")[0] || null;

// ما يُرسل لصفحة العميل. قبل الاستلام: الوقت المتوقع وحده (باقي التحضير أو وصول المندوب
// للمطعم، أيهما أطول، ثم التوصيل). بعده: موقع المندوب ووقت وصوله. وعند وصوله للعميل
// (حالتهم 8): المرحلة atCustomer بلا وقت متوقع
export function trackingView(order, live, { etaUnit, now }) {
  const d = order.delivery ?? {};
  if (!d.ref || d.active !== true || order.status === "cancelled" || order.status === "delivered") return { active: false };
  const rank = rankOf(d);
  const picked = rank >= PICKED_UP;
  const stage = rank >= AT_CUSTOMER ? "atCustomer" : picked ? "onTheWay" : "toRestaurant";
  const view = { active: true, stage, driverName: firstName(d.driverName) };
  const dest = coordPair(order.deliveryLat, order.deliveryLng);
  if (dest) view.destination = dest;
  if (picked && live?.driver) view.driver = live.driver;
  const delivery = stage === "atCustomer" ? null : etaMinutes(live?.eta?.delivery, etaUnit);
  if (delivery !== null) {
    if (picked) {
      view.etaMinutes = delivery;
    } else {
      const pickup = etaMinutes(live?.eta?.pickup, etaUnit) ?? 0;
      const setAt = order.estimatedSetAt ? new Date(order.estimatedSetAt).getTime() : NaN;
      const prepLeft = Number.isFinite(setAt) && Number(order.estimatedMinutes) > 0
        ? Math.max(0, Math.ceil((setAt + Number(order.estimatedMinutes) * 60_000 - now.getTime()) / 60_000))
        : 0;
      view.etaMinutes = Math.max(prepLeft, pickup) + delivery;
    }
  }
  return view;
}

// للقراءة فقط: لا يكتب حالة الطلب ولا التوصيل، فمع إيقاف السؤال الدوري تبقى الإشعارات وحدها مصدر الحالة
export async function processDeliveryTrack(order, { client, cache, etaUnit, now }) {
  const d = order.delivery ?? {};
  if (!client || !d.ref || d.active !== true) return trackingView(order, null, { etaUnit, now });
  let live = await cache.get(d.ref);
  if (live === undefined) {
    live = liveFromResponse(await client.track(d.ref));
    if (!live) live = liveFromResponse(await client.get(d.ref));
    await cache.put(d.ref, live);
  }
  return trackingView(order, live, { etaUnit, now });
}

// ─── نطاق التوصيل بالمسافة الفعلية بالطريق ──────────────────────────────────
// شركة التوصيل تعطي المسافة بالطريق من الفرع ورسومها (get-rate)، ولا تقول «خارج النطاق»:
// فريقها يراجع يدوياً ما فوق 15 كم، فنرفضه نحن. في وضع الشركة وحده. خطؤهم أو بطؤهم لا يوقف
// العميل: النتيجة «غير معروفة» فيكمل الطلب، ونطاقاتنا بالخط المستقيم تبقى سارية كما هي
export const RATE_TIMEOUT_MS = 4_000;
export const COVERAGE_TTL_MS = 10 * 60_000;
export const DEFAULT_MAX_KM = 15;

export function coverageMaxKm(env) {
  const n = Number(env?.ALSHROUQ_MAX_KM);
  return env?.ALSHROUQ_MAX_KM != null && Number.isFinite(n) && n > 0 ? n : DEFAULT_MAX_KM;
}

export const validLocation = (lat, lng) =>
  typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng) &&
  Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);

// الموقع نفسه تقريباً (4 خانات، نحو 11 متراً) يأخذ جواباً واحداً في مدة الذاكرة
export const coverageKey = (lat, lng) => `${lat.toFixed(4)},${lng.toFixed(4)}`;

// ذاكرة بمدة صلاحية لكل نسخة من العامل (Cache API لا يعمل على workers.dev)
export function memoCache(ttlMs, clock = Date.now, max = 500) {
  const memo = new Map();
  return {
    get: async (key) => {
      const hit = memo.get(key);
      return hit && clock() - hit.at < ttlMs ? hit.value : undefined;
    },
    put: async (key, value) => {
      if (memo.size >= max) memo.clear();
      memo.set(key, { at: clock(), value });
    },
  };
}

const money = (v) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
};

// ردّهم الناجح { status: true, data: { distance, fees, extra_fees, total_fees } }، وإلا null
export function rateFromResponse(res) {
  if (!res?.ok || res.data?.status === false) return null;
  const d = res.data?.data;
  if (!d || typeof d !== "object") return null;
  const distanceKm = money(d.distance);
  if (distanceKm === null) return null;
  return { distanceKm, fees: money(d.fees), extraFees: money(d.extra_fees), totalFees: money(d.total_fees) };
}

const rateFailure = (res) => {
  if (!res) return "error";
  if (res.message === "timeout") return "timeout";
  if (res.status === 0) return "network";
  if (!res.ok || res.data?.status === false) return `http-${res.status}`;
  return "invalid-response";
};

// settings: إعداد المطعم إن كان مقروءاً (عند الطلب)، وإلا يُقرأ هنا
export async function coverageActive({ store, settings }) {
  if (!companyMode(settings ?? (await store.getSettings()))) return false;
  return (await store.getDeliverySettings())?.enabled === true;
}

// { covered, distanceKm, fees, extraFees, totalFees } أو { unknown, reason } أو { skipped }.
// skipped وunknown يُعاملان كمغطى
export async function checkCoverage({ lat, lng }, { store, settings, client, cache, maxKm = DEFAULT_MAX_KM }) {
  if (!client) return { skipped: true };
  try {
    if (!(await coverageActive({ store, settings }))) return { skipped: true };
  } catch {
    return { unknown: true, reason: "settings" };
  }
  if (!validLocation(lat, lng)) return { unknown: true, reason: "invalid-location" };
  const key = coverageKey(lat, lng);
  let rate = cache ? await cache.get(key) : undefined;
  if (!rate) {
    let res = null;
    try {
      res = await client.rate(lat, lng);
    } catch {
      res = null;
    }
    rate = rateFromResponse(res);
    if (!rate) return { unknown: true, reason: rateFailure(res) };
    if (cache) await cache.put(key, rate);
  }
  return { covered: rate.distanceKm <= maxKm, ...rate };
}

// عند إنشاء الطلب: خارج المسافة يُرفض برسالة نطاقاتنا نفسها، والمغطى تُحفظ مسافته ورسومهم
// للموظفين (deliveryRoute). غير المعروف يكمل بلا حفظ
export function withRoute(priced, result, now) {
  if (result?.covered === false) throw outsideServiceArea();
  if (result?.covered !== true) return priced;
  const { distanceKm, fees, extraFees, totalFees } = result;
  return { ...priced, deliveryRoute: { distanceKm, fees, extraFees, totalFees, checkedAt: now.toISOString() } };
}

// للعميل عند تأكيد موقعه: مغطى أو لا، والمسافة. بلا رسومهم. غير المعروف مغطى
export async function processCoverage(body, ctx) {
  const lat = body?.lat;
  const lng = body?.lng;
  if (!validLocation(lat, lng)) return reply(400, { error: "invalid-location" });
  const out = await checkCoverage({ lat, lng }, ctx);
  if (typeof out.covered === "boolean") return reply(200, { covered: out.covered, distanceKm: out.distanceKm });
  return reply(200, { covered: true, unknown: true });
}
