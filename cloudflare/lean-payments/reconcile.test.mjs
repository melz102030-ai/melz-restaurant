// المطابقة اليومية: تكشف كل فرق في المبالغ، ولا تقول "مطابق" على ما لم تفحصه، ولا تغيّر طلباً.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dayRange, MAX_PAGES, nightlyReconciliation, processReconciliation, reconcileDay, riyadhDay } from "./reconcile.js";

const env = { ONLINE_PAYMENTS: "test", FIREBASE_PROJECT_ID: "melz-staging", MOYASAR_SECRET_KEY: "sk_test_" + "x".repeat(8) };
const DAY = "2026-12-12";
const NOON = "2026-12-12T09:00:00.000Z";
const NOW = new Date("2026-12-12T18:00:00Z");

const pay = (n, over = {}) => ({
  id: `pay-${n}`, status: "paid", amount: 3500, refunded: 0, created_at: NOON,
  metadata: { project: "melz-staging", checkout_id: `chk-${n}` }, ...over,
});
const order = (n, over = {}) => ({
  id: `chk-${n}`, orderNumber: 1000 + n, paymentMethod: "mada", paymentStatus: "paid",
  paymentId: `pay-${n}`, total: 35, paidAmount: 35, createdAt: NOON, ...over,
});

// pages: صفحات قائمة ميسر كما ترد، الأحدث أولاً
function setup({ pages = [[]], orders = [], byId = {}, saved = {} } = {}) {
  const docs = new Map(Object.entries(saved));
  const m = { lists: 0, gets: 0 };
  m.listPayments = async (page) => {
    m.lists++;
    const list = pages[page - 1];
    if (!list) return { ok: false, definitive: false };
    return { ok: true, body: { payments: list, meta: { next_page: page < pages.length ? page + 1 : null } } };
  };
  m.getPayment = async (id) => { m.gets++; return byId[id] ?? { ok: false, definitive: true }; };
  const inDay = (o, a, b) => new Date(o.createdAt) >= a && new Date(o.createdAt) < b;
  // لا دوال كتابة للطلبات هنا أصلاً: أي محاولة لتعديل طلب تُفشل الاختبار
  const store = {
    listOrdersCreated: async (a, b) => orders.filter((o) => inDay(o, a, b)),
    getOrders: async (ids) => orders.filter((o) => ids.includes(o.id)),
    getReconciliation: async (d) => docs.get(d) ?? null,
    saveReconciliation: async (d, f) => docs.set(d, f),
    reviewReconciliation: async (d, f) => docs.set(d, { ...docs.get(d), ...f }),
  };
  return { ctx: { env, store, moyasar: m, now: NOW }, docs, m };
}
const types = (doc) => doc.diffs.map((d) => d.type);
const run = (s, day = DAY) => reconcileDay(day, s.ctx);

test("اليوم بتوقيت الرياض، والتاريخ غير الصحيح يُرفض", () => {
  assert.equal(riyadhDay(new Date("2026-12-12T21:30:00Z")), "2026-12-13");
  assert.equal(dayRange(DAY).start.toISOString(), "2026-12-11T21:00:00.000Z");
  for (const bad of ["2026-02-30", "12-12-2026", "", null, "2026-12-12x"]) assert.equal(dayRange(bad), null);
});

test("كل شيء متطابق: مدفوع، ومسترجع جزئياً، ومعكوس", async () => {
  const doc = await run(setup({
    pages: [[pay(1), pay(2, { status: "refunded", refunded: 500 }), pay(3, { status: "voided" }), pay(9, { status: "failed" })]],
    orders: [order(1), order(2, { total: 30, refundedAmount: 5 }), order(3, { paymentStatus: "refunded", refundedAmount: 35, status: "cancelled" }),
      order(4, { paymentMethod: "cash", paymentStatus: "pending", paymentId: null })],
  }));
  assert.equal(doc.status, "ok");
  assert.deepEqual([doc.ordersCount, doc.paymentsCount], [3, 3]);
  assert.deepEqual([doc.ordersPaid, doc.paymentsPaid, doc.ordersReturned, doc.paymentsReturned], [105, 105, 40, 40]);
});

test("يكشف كل نوع من الفروقات بمبلغه", async () => {
  const doc = await run(setup({
    pages: [[pay(1), pay(2, { amount: 3000 }), pay(3, { status: "refunded", refunded: 3500 }), pay(4), pay("5b", { metadata: pay(5).metadata }), pay(5)]],
    orders: [order(2), order(3), order(4, { paymentStatus: "pending", paymentId: null }), order(5), order(6)],
  }));
  assert.equal(doc.status, "diff");
  assert.deepEqual(types(doc).sort(), ["amount", "duplicate-payment", "order-without-payment", "paid-not-confirmed", "payment-without-order", "refund"]);
  const amount = doc.diffs.find((d) => d.type === "amount");
  assert.deepEqual([amount.orderNumber, amount.ours, amount.moyasar], [1002, 35, 30]);
  const refund = doc.diffs.find((d) => d.type === "refund");
  assert.deepEqual([refund.ours, refund.moyasar], [0, 35]);
});

test("دفعة بلا طلب رجع مبلغها كاملاً ليست فرقاً، والباقي منها فرق", async () => {
  assert.equal((await run(setup({ pages: [[pay(1, { status: "voided" }), pay(2, { status: "refunded", refunded: 3500 })]] }))).status, "ok");
  const partial = await run(setup({ pages: [[pay(1, { status: "refunded", refunded: 1000 })]] }));
  assert.equal(partial.diffs[0].moyasar, 25);
});

test("دفعات المطعم الآخر على الحساب نفسه لا تدخل", async () => {
  const doc = await run(setup({ pages: [[pay(1, { metadata: { project: "kababjik", checkout_id: "x" } }), pay(2, { metadata: null })]] }));
  assert.deepEqual([doc.status, doc.paymentsCount], ["ok", 0]);
});

test("حول منتصف الليل: لا فرق كاذب في أي من اليومين", async () => {
  const s = () => setup({
    pages: [[pay(1, { created_at: "2026-12-12T20:59:50.000Z" })]],
    orders: [order(1, { createdAt: "2026-12-12T21:00:05.000Z" })],
    byId: { "pay-1": { ok: true, body: pay(1, { created_at: "2026-12-12T20:59:50.000Z" }) } },
  });
  const first = await run(s());
  assert.deepEqual([first.status, first.paymentsCount, first.ordersCount], ["ok", 1, 1]);
  const next = await run(s(), "2026-12-13");
  assert.deepEqual([next.status, next.paymentsCount, next.ordersCount], ["ok", 0, 0]);
});

test("يقرأ كل الصفحات حتى يتجاوز اليوم، ثم يتوقف", async () => {
  const old = pay(8, { created_at: "2026-12-10T09:00:00.000Z" });
  const s = setup({ pages: [[pay(1)], [pay(2)], [old], [old]], orders: [order(1), order(2)] });
  assert.equal((await run(s)).paymentsCount, 2);
  assert.equal(s.m.lists, 3);
});

test("لا يقول مطابق على فحص ناقص: ميسر لا ترد، أو صفحات أكثر من الحد", async () => {
  const down = setup({ pages: [] });
  assert.equal((await run(down)).status, "failed");
  const midway = setup({ pages: [[pay(1)], null], orders: [order(1)] });
  assert.equal((await run(midway)).status, "failed");
  const endless = setup({ pages: Array.from({ length: MAX_PAGES + 2 }, () => [pay(1)]), orders: [order(1)] });
  assert.equal((await run(endless)).status, "partial");
  const unsure = setup({ orders: [order(1)], byId: { "pay-1": { ok: false, definitive: false } } });
  assert.equal((await run(unsure)).status, "failed");
});

test("الصلاحية والمفتاح: غير المدير بصلاحية الطلبات يُرفض بلا اتصال بميسر", async () => {
  const s = setup();
  const call = (profile, over = {}) => processReconciliation({ uid: "u", profile, action: "run", day: DAY, ...over }, s.ctx);
  for (const profile of [{ role: "customer" }, { role: "kitchen" }, { role: "driver" }, { role: "admin", permissions: { users: true } }, null]) {
    assert.equal((await call(profile)).status, 403);
  }
  const admin = { role: "admin", permissions: { orders: true } };
  assert.equal((await call(admin, { day: "2026-12-13" })).status, 400, "يوم لم يأتِ");
  assert.equal((await call(admin, { action: "delete" })).status, 400);
  assert.equal(s.m.lists, 0);
  for (const bad of [{ MOYASAR_SECRET_KEY: "sk_live_x" }, { FIREBASE_PROJECT_ID: "melz-restaurant" }, { MOYASAR_SECRET_KEY: undefined }]) {
    const res = await processReconciliation({ uid: "u", profile: admin, action: "run", day: DAY }, { ...s.ctx, env: { ...env, ...bad } });
    assert.equal(res.status, 503);
  }
  assert.equal((await call(admin)).status, 200);
  assert.equal((await call(admin)).status, 200);
  assert.equal(s.m.lists, 1, "ضغطتان متتاليتان: اتصال واحد");
});

test("المراجعة تبقى للفروقات نفسها، وتسقط عند ظهور فرق جديد", async () => {
  const admin = { role: "admin", permissions: {} };
  const s = setup({ pages: [[pay(1)]] });
  await run(s);
  const review = () => processReconciliation({ uid: "u", profile: admin, action: "review", day: DAY }, s.ctx);
  assert.equal((await review()).status, 200);
  assert.ok((await run(s)).reviewedAt);
  const more = setup({ pages: [[pay(1), pay(2)]], saved: { [DAY]: s.docs.get(DAY) } });
  assert.equal((await run(more)).reviewedAt, null);
  const clean = setup({ saved: { [DAY]: { status: "ok" } } });
  assert.equal((await processReconciliation({ uid: "u", profile: admin, action: "review", day: DAY }, clean.ctx)).status, 409);
});

test("الليلية: اليوم السابق مرة واحدة بين 4:00 و4:20، وتُعاد إن فشلت، ولا تعمل في الإنتاج", async () => {
  const at = (iso, s, e = env) => nightlyReconciliation({ ...s.ctx, env: e, now: new Date(iso) });
  const s = setup();
  assert.equal(await at("2026-12-13T00:59:00Z", s), null);
  assert.equal(await at("2026-12-13T01:20:00Z", s), null);
  assert.equal(await at("2026-12-13T01:00:00Z", s, { ...env, FIREBASE_PROJECT_ID: "melz-restaurant" }), null);
  assert.equal((await at("2026-12-13T01:00:00Z", s)).day, DAY);
  assert.equal(await at("2026-12-13T01:01:00Z", s), null, "لا تتكرر");
  const down = setup({ pages: [] });
  assert.equal((await at("2026-12-13T01:00:00Z", down)).status, "failed");
  assert.equal((await at("2026-12-13T01:01:00Z", down)).status, "failed", "تُعاد المحاولة");
  const manual = setup({ saved: { [DAY]: { status: "ok", ranAt: "2026-12-12T15:00:00Z" } } });
  assert.ok(await at("2026-12-13T01:00:00Z", manual), "مطابقة منتصف اليوم لا تغني عن الليل");
});
