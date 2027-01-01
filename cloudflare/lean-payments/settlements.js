// تحويلات ميسر (بطلب المالك 2027-01-01): من أين جاء مبلغ كل تحويل وصل البنك. قراءة فقط:
// لا تغيّر شيئاً ولا تستدعي من ميسر إلا القراءة. الخادم يحسب التفصيل، والصفحة تعرضه فقط.
//
// افتراضات عن بيانات ميسر لم تُرَ على حساب حقيقي بعد (تُراجع مع أول تحويل):
// - كل المبالغ بالهللة، كما في الدفعات.
// - صافي السطر قد يكون سالباً (استرجاع، أو مبيعة صغيرة رسومها أكبر منها)، ورسومه شاملة الضريبة.
//   مجموع صافي الأسطر يساوي مبلغ التحويل (كما في لوحة ميسر لتحويل 2026-12-28).
// - مبلغ التحويل (amount) قبل رسوم التحويل البنكي، فالواصل للبنك = amount - fee (ليس حقلاً في ميسر).
import { secretKeyOk } from "./payments.js";
import { MAX_LOOKUPS, MAX_PAGES } from "./reconcile.js";
import { hasAdminPermission } from "./staff.js";

const reply = (status, body) => ({ status, body });
const ID_RE = /^[\w-]{1,64}$/;
// سقف الطلبات في قراءة واحدة من Firestore
const ORDERS_CHUNK = 300;

// هللات صحيحة فقط. غيرها غير معروف، ولا يُبنى عليه "مطابق"
const halalas = (v) => {
  if (Number.isInteger(v)) return v;
  if (typeof v === "string" && /^-?\d+$/.test(v.trim())) return Number(v.trim());
  return null;
};
const riyal = (h) => h / 100;
const time = (v) => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null);
const text = (v) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 80) : null);
// وقت الطلب عندنا (نص ISO من Firestore، أو تاريخ في الاختبار)
const orderTime = (o) => (o?.createdAt instanceof Date ? o.createdAt.toISOString() : time(o?.createdAt));

// توقيت الرياض ثابت (+03:00 بلا توقيت صيفي)، فلا يتأثر العرض بتوقيت جهاز المستخدم
const RIYADH_MS = 3 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

// «26 ديسمبر 7:51 م» بتوقيت الرياض
export function riyadhLabel(iso) {
  const ms = Date.parse(iso ?? "");
  if (!Number.isFinite(ms)) return null;
  const d = new Date(ms + RIYADH_MS);
  const h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, "0");
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${h % 12 || 12}:${m} ${h < 12 ? "ص" : "م"}`;
}

const lineTime = (l) => time(l.transacted_at) ?? time(l.transaction_date);

// الفترة التي يشملها التحويل: من أقدم سطر إلى أحدثه
function rangeView(from, to) {
  if (!from || !to) return null;
  return { from, to, text: `يشمل الطلبات من ${riyadhLabel(from)} إلى ${riyadhLabel(to)}` };
}

// خلاصة أسطر تحويل: فترته، ودفعات المبيعات فيه، ومبلغ الاسترجاعات لكل دفعة (بالهللة).
// التحويل بعد إرساله لا يتغير، فتُحفظ خلاصته في ذاكرة النسخة (memo) ما دامت أسطره كاملة
function summarize(lines) {
  let from = null;
  let to = null;
  const sales = new Set();
  const refunds = new Map();
  for (const l of lines) {
    const at = lineTime(l);
    if (at && (!from || Date.parse(at) < Date.parse(from))) from = at;
    if (at && (!to || Date.parse(at) > Date.parse(to))) to = at;
    const id = typeof l.payment_id === "string" ? l.payment_id : null;
    if (!id) continue;
    const { type, gross } = readLine(l);
    if (type === "payment") sales.add(id);
    if (type === "refund" && gross !== null) refunds.set(id, (refunds.get(id) ?? 0) + Math.abs(gross));
  }
  return { from, to, sales, refunds };
}

const MEMO = new Map();
const MEMO_MAX = 200;
// حدود اتصالات ميسر للطلب الواحد (حد Cloudflare 50): صفحات أسطر كل تحويل، وصفحات أسطر
// قائمة التحويلات كلها، وعدد التحويلات التي تُحسب فترتها في القائمة
const SUMMARY_PAGES = 8;
const LIST_LINE_PAGES = 24;
const LIST_RANGES = 6;

async function summaryOf(moyasar, memo, id, budget) {
  if (memo.has(id)) return memo.get(id);
  if (budget.left <= 0) return null;
  const res = await loadLines(moyasar, id, Math.min(SUMMARY_PAGES, budget.left));
  budget.left -= res.pages ?? 0;
  if (!res.ok || !res.complete) return null;
  const s = summarize(res.lines);
  remember(memo, id, s);
  return s;
}

function remember(memo, id, s) {
  memo.set(id, s);
  if (memo.size > MEMO_MAX) memo.delete(memo.keys().next().value);
}

// بنود التفصيل بترتيب عرضها. counted: يظهر عدد عملياته بجانب اسمه
const ROWS = [
  { key: "sales", label: "مبيعات ناجحة", unit: "طلب" },
  { key: "refunds", label: "استرجاعات", unit: "طلب" },
  { key: "salesFees", label: "رسوم ميسر على المبيعات" },
  { key: "refundFees", label: "رسوم ميسر على الاسترجاعات" },
  { key: "failedFees", label: "رسوم على عمليات لم تكتمل", counted: true },
  { key: "voids", label: "عمليات ملغاة", counted: true },
  { key: "chargebacks", label: "اعتراضات العملاء", counted: true },
  { key: "otherProject", label: "عمليات المطعم الآخر", counted: true },
  { key: "vat", label: "تصحيح الضريبة", counted: true },
  { key: "installments", label: "عمليات التقسيط", counted: true },
  { key: "internal", label: "تسويات من ميسر", counted: true },
  { key: "otherFees", label: "رسوم أخرى", counted: true },
  { key: "other", label: "عمليات أخرى", counted: true },
];

// نوع السطر كما يقرؤه المحاسب في الملف
const TYPE_LABELS = {
  payment: "مبيعات",
  refund: "استرجاع",
  void: "إلغاء",
  fee: "رسوم",
  chargeback: "اعتراض عميل",
  chargeback_penalty: "غرامة اعتراض",
  platform_duties: "رسوم المنصة",
  other_duties: "رسوم أخرى",
  installment: "تقسيط",
  internal_transaction: "تسوية من ميسر",
  vat_correction: "تصحيح الضريبة",
};

// بند كل نوع لا يُقسم إلى مبلغ ورسوم: السطر كله في بند واحد
const WHOLE_ROW = {
  chargeback: "chargebacks",
  chargeback_penalty: "chargebacks",
  platform_duties: "otherFees",
  other_duties: "otherFees",
  installment: "installments",
  internal_transaction: "internal",
  vat_correction: "vat",
};

function guard(env, profile) {
  if (!secretKeyOk(env)) return reply(503, { error: "not-configured", message: "الدفع الإلكتروني غير مفعّل" });
  if (!hasAdminPermission(profile, "orders")) {
    return reply(403, { error: "forbidden", message: "التحويلات للمدير بصلاحية الطلبات" });
  }
  return null;
}

const unavailable = () => reply(502, { error: "moyasar-unavailable", message: "تعذّر الوصول لميسر، حاول بعد قليل" });

// التحويل كما تعرضه الصفحة، بالريال
function settlementView(s) {
  const amount = halalas(s?.amount);
  const fee = halalas(s?.fee) ?? 0;
  return {
    id: s.id,
    createdAt: time(s.created_at),
    // رقم التحويل المرجعي الذي يطابق به المحاسب كشف البنك، وعدد عملياته، إن وُجدا
    reference: text(typeof s.reference === "number" ? String(s.reference) : s.reference),
    count: Number.isInteger(s.settlement_count) && s.settlement_count >= 0 ? s.settlement_count : null,
    currency: text(s.currency),
    amount: amount === null ? null : riyal(amount),
    bankFee: riyal(fee),
    transferred: amount === null ? null : riyal(amount - fee),
  };
}

// أحدث التحويلات أولاً
async function loadSettlements(moyasar, page) {
  const res = await moyasar.listSettlements(page);
  if (!res.ok || !Array.isArray(res.body?.settlements)) return null;
  const list = res.body.settlements
    .filter((s) => typeof s?.id === "string" && ID_RE.test(s.id))
    .sort((a, b) => Date.parse(time(b.created_at) ?? 0) - Date.parse(time(a.created_at) ?? 0));
  return { list, next: res.body.meta?.next_page };
}

export async function listSettlements({ profile, page }, { env, moyasar, memo = MEMO }) {
  const denied = guard(env, profile);
  if (denied) return denied;
  const p = Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1;
  const res = await loadSettlements(moyasar, p);
  if (!res) return unavailable();
  // فترة كل تحويل من أسطره، لأحدث التحويلات فقط وبحد للاتصالات. ما لم يُحسب يظهر عند فتحه
  const budget = { left: LIST_LINE_PAGES };
  const settlements = [];
  for (const [i, s] of res.list.entries()) {
    const sum = i < LIST_RANGES ? await summaryOf(moyasar, memo, s.id, budget) : memo.get(s.id) ?? null;
    settlements.push({ ...settlementView(s), range: sum ? rangeView(sum.from, sum.to) : null });
  }
  const next = res.next;
  return reply(200, { settlements, nextPage: Number.isInteger(next) && next > p ? next : null });
}

// كل أسطر التحويل. ميسر تقسمها صفحات، وبلوغ الحد يجعل النتيجة "ناقصة" صراحة
async function loadLines(moyasar, id, maxPages = MAX_PAGES) {
  const lines = [];
  let page = 1;
  for (let i = 0; i < maxPages; i++) {
    const res = await moyasar.listSettlementLines(id, page);
    const list = res.body?.lines ?? res.body?.settlement_lines;
    if (!res.ok || !Array.isArray(list)) return { ok: false, pages: i + 1 };
    lines.push(...list.filter((l) => l && typeof l === "object"));
    const next = res.body.meta?.next_page;
    if (!next || list.length === 0) return { ok: true, complete: true, lines, pages: i + 1 };
    page = next;
  }
  return { ok: true, complete: false, lines, pages: maxPages };
}

// بيانات الدفعة المرفقة (رقم الجلسة والمطعم): من السطر إن وُجدت، وإلا من الدفعة نفسها بحد أقصى
async function loadMetadata(moyasar, lines) {
  const meta = new Map();
  const missing = [];
  for (const l of lines) {
    const id = typeof l.payment_id === "string" ? l.payment_id : null;
    if (!id || meta.has(id)) continue;
    const own = lineMeta(l);
    if (own.checkout_id) {
      meta.set(id, own);
    } else if (!missing.includes(id)) missing.push(id);
  }
  for (const id of missing.slice(0, MAX_LOOKUPS)) {
    if (meta.has(id)) continue;
    const res = await moyasar.getPayment(id);
    if (res.ok && res.body?.id === id && res.body.metadata && typeof res.body.metadata === "object") {
      meta.set(id, res.body.metadata);
    }
  }
  return meta;
}

async function loadOrders(store, ids) {
  const orders = new Map();
  for (let i = 0; i < ids.length; i += ORDERS_CHUNK) {
    for (const o of await store.getOrders(ids.slice(i, i + ORDERS_CHUNK))) orders.set(o.id, o);
  }
  return orders;
}

// السطر مرتبط بطلب مدفوع عندنا: الطلب نفسه ودفعته هذه، لا دفعة مكررة ولا طلباً لم يكتمل
const paidOrder = (o, paymentId) =>
  Boolean(o) && o.paymentId === paymentId && ["paid", "refunded"].includes(o.paymentStatus);

// ملف التصدير من لوحة ميسر يسمي المبيعة "pay"، والواجهة "payment"
const TYPE_ALIASES = { pay: "payment" };

// السطر بصيغتيه:
// - وثائق الواجهة: amount صافٍ (قد يكون سالباً)، payment_amount إجمالي العملية، fee شامل الضريبة.
// - ملف التصدير من اللوحة: amount إجمالي، net_amount صافٍ، fee بلا ضريبة، total_fee شامل لها.
// الرسوم المعروضة شاملة الضريبة دائماً، ولا تُضاف إليها tax مرة أخرى (لوحة ميسر تعرض 1.16 لمبيعة
// 1.00 والضريبة 0.15 للعلم فقط). الإجمالي يُقرأ من حقله حين يوجد، لا يُشتق من الصافي، فإن خالفت
// الرسوم افتراضنا ظهر ذلك فرقاً في المطابقة لا خطأً صامتاً
function readLine(l) {
  const type = TYPE_ALIASES[l.type] ?? (typeof l.type === "string" ? l.type : "");
  const exported = l.net_amount !== undefined && l.net_amount !== null;
  const net = halalas(exported ? l.net_amount : l.amount);
  const fee = Math.abs(halalas(l.total_fee) ?? halalas(l.fee) ?? 0);
  let gross = null;
  if (type === "payment" || type === "refund") {
    gross = halalas(exported ? l.amount : l.payment_amount);
    // في سطر الاسترجاع قد يكون payment_amount مبلغ الدفعة الأصلية لا المسترجع منها
    if (type === "refund" && gross !== null && gross > 0) gross = null;
  }
  return { type, net, fee, gross: gross ?? (net === null ? null : net + fee) };
}

const lineMeta = (l) => {
  const m = l.metadata && typeof l.metadata === "object" ? l.metadata : {};
  return {
    checkout_id: typeof m.checkout_id === "string" ? m.checkout_id : typeof l.checkout_id === "string" ? l.checkout_id : undefined,
    project: typeof m.project === "string" ? m.project : typeof l.project === "string" ? l.project : undefined,
  };
};

// تفصيل التحويل من أسطره. لا يسقط شيء: المبيعات والاسترجاعات والإلغاء تُقسم إلى المبلغ ورسومه،
// وغيرها بصافيه في بند واحد. المرجع مجموع صافي الأسطر مقابل مبلغ التحويل
export function breakdown({ settlement, lines, complete, meta, orders, project }) {
  const rows = new Map(ROWS.map((r) => [r.key, { ...r, total: 0, items: [] }]));
  const records = [];
  let valid = complete;
  let linesNet = 0;
  let rowsSum = 0;

  for (const l of lines) {
    const { type, net, fee, gross } = readLine(l);
    if (net === null) {
      valid = false;
      continue;
    }
    const paymentId = typeof l.payment_id === "string" ? l.payment_id : null;
    const own = lineMeta(l);
    const m = (paymentId && meta.get(paymentId)) || own;
    const order = typeof m.checkout_id === "string" ? orders.get(m.checkout_id) : null;
    const ours = paidOrder(order, paymentId);
    const foreign = typeof m.project === "string" && m.project !== project;
    // وقت العملية في ميسر، وإلا وقت طلبنا
    const at = lineTime(l) ?? (foreign ? null : orderTime(order));
    const item = {
      orderId: order?.id ?? null,
      orderNumber: order?.orderNumber ?? null,
      paymentId,
      at,
      atText: riyadhLabel(at),
      amount: riyal(gross),
      fee: riyal(fee),
      net: riyal(net),
      // لا طلب مدفوع عندنا يقابله
      flagged: !foreign && !ours,
    };
    const put = (key, value) => {
      if (value === 0) return;
      const row = rows.get(key);
      row.total += value;
      rowsSum += value;
      row.items.push({ ...item, value: riyal(value) });
    };

    if (foreign) put("otherProject", net);
    else if (type === "payment") {
      put("sales", gross);
      put("salesFees", -fee);
    } else if (type === "refund") {
      put("refunds", gross);
      put("refundFees", -fee);
    } else if (type === "void") {
      put("voids", gross);
      put("failedFees", -fee);
    } else if (type === "fee") put(ours ? "salesFees" : "failedFees", net);
    else put(WHOLE_ROW[type] ?? "other", net);

    linesNet += net;
    records.push({ type, item });
  }

  const sum = summarize(lines);
  const s = { ...settlementView(settlement), range: complete ? rangeView(sum.from, sum.to) : null };
  const amount = halalas(settlement.amount);
  const bankFee = halalas(settlement.fee) ?? 0;
  const out = [];
  for (const r of rows.values()) {
    if (r.total === 0) continue;
    const count = new Set(r.items.map((i) => i.paymentId ?? i.at)).size;
    const label = r.unit ? `${r.label} (${count} ${r.unit})` : r.counted ? `${r.label} (${count})` : r.label;
    r.items.sort((a, b) => Date.parse(a.at ?? 0) - Date.parse(b.at ?? 0));
    out.push({ key: r.key, label, total: riyal(r.total), items: r.items });
  }
  if (bankFee !== 0) out.push({ key: "bankFee", label: "رسوم التحويل البنكي", total: riyal(-bankFee), items: [] });

  const net = rowsSum - bankFee;
  const transferred = amount === null ? null : amount - bankFee;
  // "يطابق" فقط إن قُرئت كل الأسطر بأرقام صحيحة، وساوى صافيها مبلغ التحويل، وساوت البنود المعروضة
  // الواصل للبنك تماماً. الفرق المعروض فرق البنود، وإلا فرق صافي الأسطر
  let difference = transferred === null ? null : net - transferred;
  if (difference === 0 && linesNet !== amount) difference = linesNet - amount;
  const matches = valid && difference === 0;
  return {
    settlement: s,
    rows: out,
    net: riyal(net),
    matches,
    complete: valid,
    difference: difference === null ? null : riyal(difference),
    csv: toCsv(records, bankFee, s),
  };
}

// تاريخ ووقت بتوقيت الرياض، كما في لوحة ميسر
const riyadhTime = (iso) => (iso ? new Date(Date.parse(iso) + 3 * 3600 * 1000).toISOString().slice(0, 16).replace("T", " ") : "");

// خانة نصية آمنة في Excel: لا تُقرأ معادلة، وتُحاط بعلامتي تنصيص عند الحاجة
const cell = (v) => {
  if (typeof v === "number") return v.toFixed(2);
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// سطر لكل عملية في التحويل، ثم رسوم التحويل، فمجموع عمود الصافي يساوي الواصل للبنك.
// يبدأ بعلامة الترميز ليقرأ Excel العربية
function toCsv(records, bankFee, s) {
  const header = ["البند", "رقم الطلب", "رقم عملية ميسر", "التاريخ والوقت", "مبلغ العملية", "رسوم ميسر", "الصافي"];
  const rows = records
    .sort((a, b) => Date.parse(a.item.at ?? 0) - Date.parse(b.item.at ?? 0))
    .map(({ type, item }) => [
      TYPE_LABELS[type] ?? (type || "غير معروف"),
      item.orderNumber === null ? "" : String(item.orderNumber),
      item.paymentId ?? "",
      riyadhTime(item.at),
      item.amount,
      item.fee,
      item.net,
    ]);
  if (bankFee !== 0) rows.push(["رسوم التحويل البنكي", "", "", riyadhTime(s.createdAt), "", riyal(bankFee), riyal(-bankFee)]);
  return "\uFEFF" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

export async function showSettlement({ profile, id }, { env, store, moyasar, memo = MEMO }) {
  const denied = guard(env, profile);
  if (denied) return denied;
  if (typeof id !== "string" || !ID_RE.test(id)) return reply(400, { error: "invalid-id", message: "التحويل غير صالح" });

  const got = await moyasar.getSettlement(id);
  const settlement = got.body?.settlement ?? got.body;
  if (!got.ok) return got.definitive ? reply(404, { error: "not-found", message: "التحويل غير موجود" }) : unavailable();
  if (settlement?.id !== id) return unavailable();

  const res = await loadLines(moyasar, id);
  if (!res.ok) return unavailable();
  if (res.complete) remember(memo, id, summarize(res.lines));
  const meta = await loadMetadata(moyasar, res.lines);
  const ids = [...new Set([...meta.values()].map((m) => m.checkout_id).filter((c) => typeof c === "string" && ID_RE.test(c)))];
  const orders = ids.length ? await loadOrders(store, ids) : new Map();
  return reply(200, breakdown({
    settlement,
    lines: res.lines,
    complete: res.complete,
    meta,
    orders,
    project: env.FIREBASE_PROJECT_ID,
  }));
}

// ===== لم يُحوَّل بعد: المال الموجود في ميسر خارج أي تحويل =====
//
// افتراضات (ردود ميسر الحقيقية للرصيد والدفعات لم تُرَ بعد):
// - الرصيد (GET /balance) للحساب كله، بالهللة وبعد الرسوم. total = قيد المعالجة + بانتظار التحويل،
//   وما قيد التحويل لا يظهر في قائمة التحويلات إلا بعد إرساله، فكل تحويل في القائمة خرج من الرصيد.
// - الحد الفاصل: أحدث وقت عملية في أسطر أحدث تحويل. تُقرأ الدفعات التي تغيّرت منذ يومين قبله،
//   ويُستبعد منها ما ظهر في أسطر آخر 3 تحويلات (المبيعة برقم دفعتها، والاسترجاع بمبلغه المحوَّل).
// - المبيعة لم تُحوَّل إن لم تظهر في تلك الأسطر وأُنشئت بعد بداية الهامش. والاسترجاع لم يُحوَّل إن
//   زاد المسترجع في الدفعة على ما حُوِّل منه ووقع بعد بداية الهامش، ولو كانت مبيعته حُوِّلت سابقاً.
// - المطعم: metadata.project في الدفعة (رقم مشروع Firebase الذي يرفقه خادمنا عند إنشائها)، كما في
//   المطابقة وصفحة الدفعات وأسطر التحويل. مشروع آخر = المطعم الآخر (الحساب واحد، D-017)، ودفعة
//   بلا مشروع تُحسب لنا وتُعلَّم.
// - الرسوم تقديرية: حقل fee في الدفعة (تقدير ميسر شاملاً الضريبة). رسوم الاسترجاع ورسوم العمليات
//   الفاشلة لا تُقدَّر، فتظهر ضمن الفرق التقديري عن الرصيد.
// - الفاشلة وغير المكتملة والمنتهية والمعلقة ليست مبيعات، والملغاة لا تُحسب أصلاً.
const PENDING_SETTLEMENTS = 3;
const PENDING_PAGES = 10;
const MARGIN_MS = 2 * DAY_MS;
const SALE = new Set(["paid", "captured", "refunded"]);
const PENDING_ROWS = [
  { key: "sales", label: "مبيعات لم تُحوَّل", counted: true },
  { key: "refunds", label: "استرجاعات لم تُحوَّل", counted: true },
  { key: "fees", label: "رسوم تقديرية" },
  { key: "otherProject", label: "عمليات المطعم الآخر", counted: true },
];

// أجزاء الرصيد غير الصفرية. balances[] في الوضع الحي فقط، وبدونها يُشتق قيد المعالجة من الإجمالي
function balanceParts(b) {
  const total = halalas(b?.total);
  const available = halalas(b?.available);
  const list = Array.isArray(b?.balances) ? b.balances.filter((x) => x && typeof x === "object") : [];
  const main = list.find((x) => x.currency === b.currency) ?? list[0];
  const parts = main
    ? [
      ["processing", "قيد المعالجة", halalas(main.pending)],
      ["available", "بانتظار التحويل القادم", halalas(main.available)],
      ["inSettlement", "قيد التحويل", halalas(main.in_settlement)],
    ]
    : [
      ["processing", "قيد المعالجة", total !== null && available !== null ? total - available : null],
      ["available", "بانتظار التحويل القادم", available],
    ];
  return parts.filter(([, , v]) => v !== null && v !== 0).map(([key, label, v]) => ({ key, label, amount: riyal(v) }));
}

// تفصيل ما لم يُحوَّل من الدفعات، ومقارنته برصيد ميسر
export function pendingBreakdown({ balance, payments, complete, cutoff, settled, orders, project }) {
  const since = cutoff ? Date.parse(cutoff) - MARGIN_MS : null;
  const after = (iso) => since === null || (iso !== null && Date.parse(iso) >= since);
  const rows = new Map(PENDING_ROWS.map((r) => [r.key, { ...r, total: 0, items: [], ids: new Set() }]));
  const seen = new Set();
  let valid = complete;

  for (const p of payments) {
    if (!p || typeof p.id !== "string" || seen.has(p.id)) continue;
    seen.add(p.id);
    if (!SALE.has(p.status) || p.voided_at) continue;
    const amount = halalas(p.amount);
    if (amount === null) {
      valid = false;
      continue;
    }
    const m = p.metadata && typeof p.metadata === "object" ? p.metadata : {};
    const foreign = typeof m.project === "string" && m.project !== project;
    const order = !foreign && typeof m.checkout_id === "string" ? orders.get(m.checkout_id) : null;
    const base = {
      orderId: order?.id ?? null,
      orderNumber: order?.orderNumber ?? null,
      paymentId: p.id,
      flagged: !foreign && !paidOrder(order, p.id),
    };
    const item = (at, amt, fee) => ({ ...base, at, atText: riyadhLabel(at), amount: riyal(amt), fee: riyal(fee), net: riyal(amt - fee) });
    const put = (key, value, it) => {
      if (value === 0) return;
      const row = rows.get(key);
      row.total += value;
      row.ids.add(p.id);
      row.items.push({ ...it, value: riyal(value) });
    };

    const createdAt = time(p.created_at);
    const sold = !settled.sales.has(p.id) && after(createdAt);
    const fee = sold ? Math.abs(halalas(p.fee) ?? 0) : 0;
    const refundAt = time(p.refunded_at) ?? time(p.updated_at);
    const owed = Math.max(0, (halalas(p.refunded) ?? 0) - (settled.refunds.get(p.id) ?? 0));
    const back = owed > 0 && after(refundAt) ? owed : 0;

    if (foreign) {
      put("otherProject", (sold ? amount - fee : 0) - back, item(sold ? createdAt : refundAt, (sold ? amount : 0) - back, fee));
      continue;
    }
    if (sold) {
      put("sales", amount, item(createdAt, amount, fee));
      put("fees", -fee, item(createdAt, amount, fee));
    }
    if (back) put("refunds", -back, item(refundAt, -back, 0));
  }

  let net = 0;
  const out = [];
  for (const r of rows.values()) {
    if (r.total === 0) continue;
    net += r.total;
    r.items.sort((a, b) => Date.parse(a.at ?? 0) - Date.parse(b.at ?? 0));
    out.push({ key: r.key, label: r.counted ? `${r.label} (${r.ids.size})` : r.label, total: riyal(r.total), items: r.items });
  }
  const total = halalas(balance?.total);
  const difference = total === null ? null : net - total;
  return {
    currency: text(balance?.currency),
    total: total === null ? null : riyal(total),
    parts: balanceParts(balance),
    cutoff,
    rows: out,
    net: riyal(net),
    // الرسوم تقديرية حتى التحويل، فالفرق تقديري لا خطأ
    matches: valid && difference === 0,
    complete: valid,
    difference: difference === null ? null : riyal(difference),
  };
}

// الدفعات التي تغيّرت منذ وقت (بلا وقت: الأحدث)، بحد للصفحات
async function loadChanged(moyasar, since) {
  const list = [];
  let page = 1;
  for (let i = 0; i < PENDING_PAGES; i++) {
    const res = await moyasar.listPaymentsUpdatedSince(since, page);
    if (!res.ok || !Array.isArray(res.body?.payments)) return { ok: false };
    list.push(...res.body.payments.filter((p) => p && typeof p === "object"));
    const next = res.body.meta?.next_page;
    if (!next || res.body.payments.length === 0) return { ok: true, complete: true, list };
    page = next;
  }
  return { ok: true, complete: false, list };
}

// اتصالات ميسر في فتح واحد: الرصيد، وصفحة التحويلات، وأسطر آخر 3 تحويلات (24 صفحة كحد، وتُحفظ
// في ذاكرة النسخة)، وصفحات الدفعات (10 كحد)، ثم قراءة واحدة للطلبات من Firestore
export async function showPending({ profile }, { env, store, moyasar, memo = MEMO }) {
  const denied = guard(env, profile);
  if (denied) return denied;
  const bal = await moyasar.getBalance();
  const balance = bal.body?.balance ?? bal.body;
  if (!bal.ok || !balance || typeof balance !== "object") return unavailable();
  const recent = await loadSettlements(moyasar, 1);
  if (!recent) return unavailable();

  const budget = { left: PENDING_SETTLEMENTS * SUMMARY_PAGES };
  const settled = { sales: new Set(), refunds: new Map() };
  let complete = true;
  let cutoff = null;
  for (const [i, s] of recent.list.slice(0, PENDING_SETTLEMENTS).entries()) {
    const sum = await summaryOf(moyasar, memo, s.id, budget);
    if (i === 0) {
      // أسطر أحدث تحويل لم تكتمل: وقت إنشائه حداً فاصلاً، والنتيجة ناقصة
      cutoff = sum?.to ?? time(s.created_at);
      if (!cutoff) return unavailable();
    }
    if (!sum) {
      complete = false;
      continue;
    }
    for (const id of sum.sales) settled.sales.add(id);
    for (const [id, v] of sum.refunds) settled.refunds.set(id, (settled.refunds.get(id) ?? 0) + v);
  }

  const since = cutoff ? new Date(Date.parse(cutoff) - MARGIN_MS).toISOString() : null;
  const got = await loadChanged(moyasar, since);
  if (!got.ok) return unavailable();
  const ids = [...new Set(got.list
    .filter((p) => p.metadata?.project === env.FIREBASE_PROJECT_ID || typeof p.metadata?.project !== "string")
    .map((p) => p.metadata?.checkout_id)
    .filter((c) => typeof c === "string" && ID_RE.test(c)))];
  const orders = ids.length ? await loadOrders(store, ids) : new Map();
  return reply(200, pendingBreakdown({
    balance,
    payments: got.list,
    complete: complete && got.complete,
    cutoff,
    settled,
    orders,
    project: env.FIREBASE_PROJECT_ID,
  }));
}

export async function processSettlements({ profile, action, id, page }, ctx) {
  if (action === "list") return listSettlements({ profile, page }, ctx);
  if (action === "show") return showSettlement({ profile, id }, ctx);
  if (action === "pending") return showPending({ profile }, ctx);
  const denied = guard(ctx.env, profile);
  return denied ?? reply(400, { error: "invalid-action" });
}
