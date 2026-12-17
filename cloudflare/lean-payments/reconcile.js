// المطابقة اليومية بين طلباتنا ودفعات ميسر (بطلب المالك 2026-12-12).
// تكشف الفرق فقط: لا تغيّر طلباً، ولا تحرّك مبلغاً، ولا تستدعي من ميسر إلا القراءة.
import { isOnlineMethod, onlinePaymentsMode, secretKeyOk, toHalalas } from "./payments.js";
import { hasAdminPermission } from "./staff.js";

const reply = (status, body) => ({ status, body });
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const RIYADH_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// ميسر ترسل 40 دفعة في الصفحة من الأحدث. حدود تمنع تجاوز عدد الاتصالات المسموح للطلب الواحد.
// بلوغ أي حد يجعل النتيجة "ناقصة" صراحة، ولا تُعرض "مطابق" على ما لم يُفحص
export const MAX_PAGES = 25;
export const MAX_LOOKUPS = 15;
const MAX_SAVED_DIFFS = 100;
const RERUN_AFTER_MS = 15 * 1000;

// اليوم بتوقيت الرياض، كما في لوحة ميسر
export const riyadhDay = (date) => new Date(date.getTime() + RIYADH_MS).toISOString().slice(0, 10);

export function dayRange(day) {
  if (typeof day !== "string" || !DAY_RE.test(day)) return null;
  const utc = Date.parse(`${day}T00:00:00Z`);
  // 2026-02-30 تُقبل صيغةً لا تاريخاً
  if (!Number.isFinite(utc) || new Date(utc).toISOString().slice(0, 10) !== day) return null;
  return { start: new Date(utc - RIYADH_MS), end: new Date(utc - RIYADH_MS + DAY_MS) };
}

// دفعات وصل مبلغها، ولو رجع بعدها. الفاشلة وغير المكتملة ليست مالاً
const TAKEN = new Set(["paid", "captured", "refunded", "voided"]);
const taken = (p) => TAKEN.has(p?.status) && Number.isInteger(p?.amount);
const returned = (p) => (p.status === "voided" ? p.amount : Number.isInteger(p.refunded) ? p.refunded : 0);
const orderPaid = (o) => toHalalas(o.paidAmount ?? o.total);
const orderReturned = (o) => toHalalas(o.refundedAmount ?? 0);
const orderTaken = (o) => ["paid", "refunded"].includes(o.paymentStatus);

// مقارنة دفعات اليوم بطلباتها. orders: كل طلب معروف برقمه. strays: طلبات اليوم المدفوعة
// عندنا التي لا دفعة لها في ميسر بعد البحث عنها برقمها
export function compare({ payments, orders, strays }) {
  const diffs = [];
  const add = (type, o, p, ours, theirs) => diffs.push({
    type,
    orderId: o?.id ?? null,
    orderNumber: o?.orderNumber ?? null,
    paymentId: p?.id ?? o?.paymentId ?? null,
    ours: ours === null ? null : ours / 100,
    moyasar: theirs === null ? null : theirs / 100,
  });

  for (const p of payments) {
    const back = returned(p);
    const o = orders.get(p.metadata.checkout_id);
    if (!o) {
      // رجع المبلغ كله: لا أثر باقٍ على العميل
      if (back < p.amount) add("payment-without-order", null, p, null, p.amount - back);
      continue;
    }
    if (o.paymentId && o.paymentId !== p.id) {
      if (back < p.amount) add("duplicate-payment", o, p, null, p.amount - back);
      continue;
    }
    if (!orderTaken(o)) {
      if (back < p.amount) add("paid-not-confirmed", o, p, 0, p.amount - back);
      continue;
    }
    if (p.amount !== orderPaid(o)) add("amount", o, p, orderPaid(o), p.amount);
    if (back !== orderReturned(o)) add("refund", o, p, orderReturned(o), back);
  }
  for (const o of strays) add("order-without-payment", o, null, orderPaid(o), null);

  const linked = payments.map((p) => ({ p, o: orders.get(p.metadata.checkout_id) }))
    .filter(({ p, o }) => o && orderTaken(o) && o.paymentId === p.id).map(({ o }) => o);
  const ours = [...linked, ...strays];
  const sum = (list, f) => list.reduce((s, x) => s + f(x), 0) / 100;
  return {
    diffs,
    ordersCount: ours.length,
    ordersPaid: sum(ours, orderPaid),
    ordersReturned: sum(ours, orderReturned),
    paymentsCount: payments.length,
    paymentsPaid: sum(payments, (p) => p.amount),
    paymentsReturned: sum(payments, returned),
  };
}

// دفعات مطعمنا في اليوم. الحساب واحد للمطعمين (D-017)، فيُستبعد المشروع الآخر
async function loadPayments(moyasar, project, { start, end }) {
  const byId = new Map();
  let page = 1;
  for (let i = 0; i < MAX_PAGES; i++) {
    const res = await moyasar.listPayments(page);
    if (!res.ok || !Array.isArray(res.body?.payments)) return { ok: false };
    let reachedOlder = false;
    for (const p of res.body.payments) {
      const at = Date.parse(p?.created_at);
      if (!Number.isFinite(at) || typeof p.id !== "string") return { ok: false };
      if (at < start.getTime()) reachedOlder = true;
      else if (at < end.getTime() && taken(p) && p.metadata?.project === project && p.metadata?.checkout_id) byId.set(p.id, p);
    }
    const next = res.body.meta?.next_page;
    if (reachedOlder || !next || res.body.payments.length === 0) return { ok: true, complete: true, payments: [...byId.values()] };
    page = next;
  }
  return { ok: true, complete: false, payments: [...byId.values()] };
}

export async function reconcileDay(day, { env, store, moyasar, now = new Date(), by = "auto" }) {
  const range = dayRange(day);
  const base = { day, by, ranAt: now };
  const save = async (fields) => {
    const prior = await store.getReconciliation(day);
    // المراجعة تبقى ما بقيت الفروقات نفسها، وتسقط إن ظهر فرق جديد
    const key = (fields.diffs ?? []).map((d) => `${d.type}:${d.orderId ?? ""}:${d.paymentId ?? ""}:${d.ours}:${d.moyasar}`).sort().join("|");
    const keep = fields.status !== "failed" && prior?.reviewedAt && prior.diffKey === key;
    const doc = {
      ...base,
      ...fields,
      diffKey: key,
      reviewedAt: keep ? new Date(prior.reviewedAt) : null,
      reviewedBy: keep ? prior.reviewedBy ?? null : null,
    };
    await store.saveReconciliation(day, doc);
    return doc;
  };

  const list = await loadPayments(moyasar, env.FIREBASE_PROJECT_ID, range);
  if (!list.ok) return save({ status: "failed", diffs: [], diffsCount: 0 });

  let complete = list.complete;
  const dayOrders = (await store.listOrdersCreated(range.start, range.end)).filter((o) => isOnlineMethod(o.paymentMethod));
  const orders = new Map(dayOrders.map((o) => [o.id, o]));

  // طلب دفعته في آخر دقيقة من اليوم قد يُنشأ بعد منتصف الليل
  const missing = list.payments.map((p) => p.metadata.checkout_id).filter((id) => !orders.has(id));
  for (const o of await store.getOrders([...new Set(missing)])) orders.set(o.id, o);

  // والعكس: طلب اليوم الذي لا تظهر دفعته في قائمة اليوم يُسأل عنها برقمها
  const seen = new Set(list.payments.map((p) => p.id));
  const strays = [];
  let lookups = 0;
  for (const o of dayOrders.filter((x) => orderTaken(x) && !seen.has(x.paymentId))) {
    if (!o.paymentId) { strays.push(o); continue; }
    if (++lookups > MAX_LOOKUPS) { complete = false; break; }
    const res = await moyasar.getPayment(o.paymentId);
    if (res.ok && res.body?.id === o.paymentId) {
      const at = Date.parse(res.body.created_at);
      // دفعة يوم آخر تُحسب في يومها
      if (taken(res.body) && !(at >= range.start.getTime() && at < range.end.getTime())) continue;
      if (taken(res.body) && res.body.metadata?.checkout_id === o.id) { list.payments.push(res.body); continue; }
      strays.push(o);
    } else if (!res.ok && res.definitive) strays.push(o);
    else return save({ status: "failed", diffs: [], diffsCount: 0 });
  }

  const { diffs, ...totals } = compare({ payments: list.payments, orders, strays });
  return save({
    status: diffs.length ? "diff" : complete ? "ok" : "partial",
    complete,
    ...totals,
    diffs: diffs.slice(0, MAX_SAVED_DIFFS),
    diffsCount: diffs.length,
  });
}

// من زر الإدارة: run يطابق اليوم المطلوب الآن، وreview يسجّل أن الإدارة راجعت فروقاته
export async function processReconciliation({ uid, profile, action, day }, ctx) {
  const { env, store, now = new Date() } = ctx;
  if (!secretKeyOk(env)) return reply(503, { error: "not-configured", message: "المطابقة غير مفعّلة بعد" });
  if (!hasAdminPermission(profile, "orders")) {
    return reply(403, { error: "forbidden", message: "المطابقة للمدير بصلاحية الطلبات" });
  }
  if (!dayRange(day) || day > riyadhDay(now)) return reply(400, { error: "invalid-day", message: "اليوم غير صالح" });

  if (action === "run") {
    const prior = await store.getReconciliation(day);
    if (prior && now.getTime() - new Date(prior.ranAt).getTime() < RERUN_AFTER_MS) return reply(200, { status: prior.status });
    const doc = await reconcileDay(day, { ...ctx, now, by: uid });
    if (doc.status === "failed") {
      return reply(502, { error: "moyasar-unavailable", message: "تعذّر الوصول لميسر، حاول بعد قليل" });
    }
    return reply(200, { status: doc.status });
  }
  if (action === "review") {
    const doc = await store.getReconciliation(day);
    if (!doc || doc.status !== "diff") return reply(409, { error: "nothing-to-review", message: "لا فروقات في هذا اليوم" });
    await store.reviewReconciliation(day, { reviewedAt: now, reviewedBy: uid });
    return reply(200, { status: doc.status });
  }
  return reply(400, { error: "invalid-action" });
}

// الجدولة تعمل كل دقيقة. بين 4:00 و4:20 فجراً بتوقيت الرياض يُطابَق اليوم السابق مرة
// واحدة، وإن لم ترد ميسر تُعاد المحاولة كل دقيقة حتى تنتهي المهلة
export async function nightlyReconciliation({ env, store, moyasar, now = new Date() }) {
  if (!onlinePaymentsMode(env) || !secretKeyOk(env)) return null;
  if (now.getUTCHours() !== 1 || now.getUTCMinutes() >= 20) return null;
  const day = riyadhDay(new Date(now.getTime() - DAY_MS));
  const prior = await store.getReconciliation(day);
  // مطابقة يدوية قبل نهاية اليوم لا تغني عن مطابقة الليل
  if (prior && prior.status !== "failed" && new Date(prior.ranAt) >= dayRange(day).end) return null;
  return reconcileDay(day, { env, store, moyasar, now });
}
