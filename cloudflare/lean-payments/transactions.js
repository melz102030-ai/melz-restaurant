// صفحة الدفعات في الإدارة (D-047): دفعات ميسر ليوم واحد بتفاصيلها، للعرض فقط. لا تغيّر
// شيئاً ولا تستدعي من ميسر إلا القراءة. لا يخرج منها رمز البطاقة ولا عنوان العميل ولا
// اسم حامل البطاقة.
import { secretKeyOk } from "./payments.js";
import { dayRange, MAX_PAGES, riyadhDay } from "./reconcile.js";
import { hasAdminPermission } from "./staff.js";

const reply = (status, body) => ({ status, body });
const riyal = (h) => (Number.isInteger(h) ? h / 100 : null);
const text = (v) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 120) : null);
const time = (v) => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null);

// ما تعرضه الصفحة من الدفعة، بالريال
export function viewOf(p, order) {
  const s = p.source && typeof p.source === "object" ? p.source : {};
  return {
    id: p.id,
    status: text(p.status),
    amount: riyal(p.amount),
    fee: riyal(p.fee),
    refunded: riyal(p.refunded),
    createdAt: time(p.created_at),
    updatedAt: time(p.updated_at),
    refundedAt: time(p.refunded_at),
    capturedAt: time(p.captured_at),
    voidedAt: time(p.voided_at),
    description: text(p.description),
    orderId: order?.id ?? null,
    orderNumber: order?.orderNumber ?? null,
    source: {
      type: text(s.type),
      company: text(s.company),
      number: text(s.number),
      gatewayId: text(s.gateway_id),
      referenceNumber: text(s.reference_number),
      authorizationCode: text(s.authorization_code),
      responseCode: text(s.response_code),
      message: text(s.message),
      issuerName: text(s.issuer_name),
      issuerCountry: text(s.issuer_country),
      issuerCardType: text(s.issuer_card_type),
      issuerCardCategory: text(s.issuer_card_category),
    },
  };
}

// كل دفعات مطعمنا في اليوم، ناجحة وفاشلة. الحساب واحد للمطعمين (D-017)
async function loadDay(moyasar, project, { start, end }) {
  const list = [];
  let page = 1;
  for (let i = 0; i < MAX_PAGES; i++) {
    const res = await moyasar.listPayments(page);
    if (!res.ok || !Array.isArray(res.body?.payments)) return { ok: false };
    let reachedOlder = false;
    for (const p of res.body.payments) {
      const at = Date.parse(p?.created_at);
      if (!Number.isFinite(at) || typeof p.id !== "string") continue;
      if (at < start.getTime()) reachedOlder = true;
      else if (at < end.getTime() && p.metadata?.project === project) list.push(p);
    }
    const next = res.body.meta?.next_page;
    if (reachedOlder || !next || res.body.payments.length === 0) return { ok: true, complete: true, list };
    page = next;
  }
  return { ok: true, complete: false, list };
}

export async function processTransactions({ profile, day }, { env, store, moyasar, now = new Date() }) {
  if (!secretKeyOk(env)) return reply(503, { error: "not-configured", message: "الدفع الإلكتروني غير مفعّل" });
  if (!hasAdminPermission(profile, "orders")) {
    return reply(403, { error: "forbidden", message: "الدفعات للمدير بصلاحية الطلبات" });
  }
  const range = dayRange(day);
  if (!range || day > riyadhDay(now)) return reply(400, { error: "invalid-day", message: "اليوم غير صالح" });

  const res = await loadDay(moyasar, env.FIREBASE_PROJECT_ID, range);
  if (!res.ok) return reply(502, { error: "moyasar-unavailable", message: "تعذّر الوصول لميسر، حاول بعد قليل" });

  // رقم الطلب من رقم الجلسة: الطلب يُحفظ برقم جلسته
  const ids = [...new Set(res.list.map((p) => p.metadata?.checkout_id).filter((id) => typeof id === "string"))];
  const orders = new Map((ids.length ? await store.getOrders(ids) : []).map((o) => [o.id, o]));
  const payments = res.list
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .map((p) => viewOf(p, orders.get(p.metadata?.checkout_id)));
  return reply(200, { day, complete: res.complete, payments });
}
