// اختبارات الدفع الإلكتروني (المرحلة 2، المعيار 2.2): الإشعار المزوّر أو غير المطابق والعودة
// المزوّرة لا تجعل الطلب مدفوعاً أبداً. المخزن هنا بذاكرة، ولا اتصال بأي خدمة خارجية.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ATTEMPT_WINDOW_MS,
  cartKey,
  checkOpenAttempts,
  CHECKOUT_TTL_MS,
  findRepeatOrder,
  replaceAttempts,
  processCheckoutState,
  REPEAT_WINDOW_MS,
  onlinePaymentsMode,
  paymentMismatch,
  MAX_ORDERS_PER_SWEEP,
  onlinePaymentFields,
  processManualRefund,
  processPendingPayments,
  processRefund,
  processReturn,
  processWebhook,
  refundKeyOk,
  REFUND_LOCK_MS,
  safeEqual,
  toHalalas,
  RETURN_WINDOW_MS,
} from "./payments.js";
import worker from "./worker.js";

const SECRET = "test-webhook-secret-0123456789";
const env = { ONLINE_PAYMENTS: "test", FIREBASE_PROJECT_ID: "melz-staging", MOYASAR_WEBHOOK_SECRET: SECRET };
const NOW = new Date("2026-12-08T12:00:00Z");
// مفاتيح وهمية تُبنى وقت التشغيل، فلا يشبه نص في المستودع مفتاحاً
const LIVE = {
  ONLINE_PAYMENTS: "live", FIREBASE_PROJECT_ID: "melz-restaurant", MOYASAR_WEBHOOK_SECRET: SECRET,
  MOYASAR_SECRET_KEY: ["sk", "live", "x".repeat(20)].join("_"),
};

function memoryStore({ checkouts = [], orders = [] } = {}) {
  const s = {
    events: new Map(),
    checkouts: new Map(checkouts.map((c) => [c.id, { ...c }])),
    orders: new Map(orders.map((o) => [o.id, { ...o }])),
    created: 0,
  };
  return {
    s,
    getEvent: async (id) => s.events.get(id) ?? null,
    saveEvent: async (id, f) => (s.events.has(id) ? false : (s.events.set(id, { ...f }), true)),
    markEventProcessed: async (id, f) => s.events.set(id, { ...s.events.get(id), ...f, processed: true }),
    getCheckout: async (id) => s.checkouts.get(id) ?? null,
    updateCheckout: async (id, f) => s.checkouts.set(id, { ...s.checkouts.get(id), ...f }),
    getOrder: async (id) => s.orders.get(id) ?? null,
    patchOrder: async (id, f) => {
      assert.ok(s.orders.has(id), "تعديل طلب غير موجود");
      s.orders.set(id, { ...s.orders.get(id), ...f });
    },
    // كما يستعلم الخادم: بالعلامة وحدها، وبسقف 300
    listPendingOrders: async () => [...s.orders.values()].filter((o) => o.paymentOpen === true).slice(0, 300),
    listOpenCheckouts: async () => [...s.checkouts.values()].filter((c) => c.open === true).slice(0, 300),
    listOpenCheckoutsOf: async (uid) => [...s.checkouts.values()].filter((c) => c.customerId === uid && c.open === true),
    listRecentCheckouts: async (since) => [...s.checkouts.values()].filter((c) => new Date(c.createdAt) >= since).slice(0, 300),
    createOrder: async (checkout, pay) => {
      if (s.orders.has(checkout.id)) return false;
      s.created++;
      s.orders.set(checkout.id, { id: checkout.id, ...checkout.order, ...onlinePaymentFields(checkout, pay) });
      return true;
    },
  };
}

const checkout = (over = {}) => ({
  id: "chk_0123456789abcdef",
  customerId: "uid-1",
  method: "mada",
  amountHalalas: 5750,
  total: 57.5,
  order: { paymentMethod: "mada", total: 57.5, customerId: "uid-1" },
  state: "initiated",
  open: true,
  createdAt: new Date(NOW.getTime() - 60_000).toISOString(),
  ...over,
});

const payment = (over = {}) => ({
  id: "pay_111",
  status: "paid",
  amount: 5750,
  currency: "SAR",
  source: { type: "creditcard", company: "mada" },
  metadata: { checkout_id: "chk_0123456789abcdef", project: "melz-staging" },
  ...over,
});

const event = (over = {}) => ({
  id: "evt_1",
  type: "payment_paid",
  live: false,
  secret_token: SECRET,
  data: payment(),
  ...over,
});

const run = (ev, store, e = env) => processWebhook(ev, { env: e, store, now: NOW });

test("إشعار دفع بلا حقل live على خادم الاختبار: يُطبَّق (رسالة التحقق الحقيقية جاءت بلا live)", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  const { live: _drop, ...noLive } = event();
  assert.equal((await run(noLive, store)).body.result, "paid");
  const verification = await run({ id: "evt_v", type: "webhook_verification", secret_token: SECRET, data: {} }, store);
  assert.equal(verification.body.result, "verification");
  assert.equal(store.s.events.get("evt_v").live, null);
});

test("live بصيغة غير منطقية لا تُعامل كحية: النص \"true\" ليس true", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  assert.equal((await run(event({ live: "true" }), store)).body.result, "paid");
});

test("الوضع الحقيقي: إشعار تجريبي أو بلا live لا يُنشئ طلباً، والحقيقي يُنشئه", async () => {
  const data = payment({ metadata: { checkout_id: "chk_0123456789abcdef", project: "melz-restaurant" } });
  for (const live of [false, undefined, "true", 1, null]) {
    const store = memoryStore({ checkouts: [checkout()] });
    assert.equal((await run(event({ live, data }), store, LIVE)).body.result, "mode-mismatch", String(live));
    assert.equal(store.s.orders.size, 0);
  }
  const store = memoryStore({ checkouts: [checkout()] });
  assert.equal((await run(event({ live: true, data }), store, LIVE)).body.result, "paid");
  // وإشعار التجريبي لا يصل للحقيقي ولو قال live
  assert.equal((await run(event({ id: "evt_s", live: true }), memoryStore({ checkouts: [checkout()] }), LIVE)).body.result, "other-project");
});

test("الوضع الحقيقي: مفتاح من الوضع الآخر يُرفض قبل أي اتصال بميسر", async () => {
  const testKey = ["sk", "test", "x".repeat(20)].join("_");
  assert.equal(refundKeyOk(LIVE), true);
  assert.equal(refundKeyOk({ ...LIVE, MOYASAR_SECRET_KEY: testKey }), false);
  assert.equal(refundKeyOk({ ...env, MOYASAR_SECRET_KEY: LIVE.MOYASAR_SECRET_KEY }), false);
  assert.equal(refundKeyOk({ ...env, MOYASAR_SECRET_KEY: testKey }), true);
  assert.equal(refundKeyOk({ ...LIVE, ONLINE_PAYMENTS: undefined }), false, "قبل التفعيل لا يُستخدم المفتاح ولو وُضع");
  const calls = [];
  const moyasar = new Proxy({}, { get: (_, name) => async () => { calls.push(name); return { ok: false }; } });
  for (const e of [{ ...LIVE, MOYASAR_SECRET_KEY: testKey }, { ...LIVE, ONLINE_PAYMENTS: undefined }]) {
    const store = memoryStore({ checkouts: [checkout()] });
    await processReturn({ uid: "uid-1", checkoutId: "chk_0123456789abcdef", status: "failed", paymentId: "pay_1111111111" }, { env: e, store, moyasar, now: NOW });
    await processPendingPayments({ env: e, store, moyasar, now: NOW });
  }
  assert.deepEqual(calls, []);
});

test("الدفع الحقيقي مفعّل لميلز وحده: كبابجي بلا دفع، والتجريبي بمفاتيح الاختبار", async () => {
  const { readFileSync } = await import("node:fs");
  const toml = readFileSync(new URL("./wrangler.toml", import.meta.url), "utf8").replace(/\r/g, "");
  const block = (name) => (toml.split(/^\[/m).find((b) => b.startsWith(name + "]")) ?? "");
  assert.match(block("vars"), /^ONLINE_PAYMENTS = "live"$/m);
  assert.match(block("vars"), /^FIREBASE_PROJECT_ID = "melz-restaurant"$/m);
  assert.doesNotMatch(block("env.kababjik.vars"), /ONLINE_PAYMENTS/);
  assert.match(block("env.staging.vars"), /^ONLINE_PAYMENTS = "test"$/m);
  assert.equal(toml.match(/ONLINE_PAYMENTS = "live"/g).length, 1);
});

test("مبلغ الهللة دقيق", () => {
  assert.equal(toHalalas(57.5), 5750);
  assert.equal(toHalalas(0.1 + 0.2), 30);
  assert.equal(toHalalas(19.99), 1999);
});

test("مقارنة السر", async () => {
  assert.equal(await safeEqual("abc", "abc"), true);
  assert.equal(await safeEqual("abc", "abd"), false);
  assert.equal(await safeEqual("abc", "abcd"), false);
});

test("الدفع الإلكتروني يعمل في الاختبار وعلى مشروع -staging فقط", () => {
  assert.equal(onlinePaymentsMode(env), "test");
  assert.equal(onlinePaymentsMode({ ...env, FIREBASE_PROJECT_ID: "melz-restaurant" }), null);
  assert.equal(onlinePaymentsMode({ ...env, ONLINE_PAYMENTS: "live" }), null);
  assert.equal(onlinePaymentsMode(LIVE), "live");
  for (const over of [{ FIREBASE_PROJECT_ID: "kababjik" }, { FIREBASE_PROJECT_ID: "melz-restaurant-staging" }, { ONLINE_PAYMENTS: "LIVE" },
    { ONLINE_PAYMENTS: undefined }, { FIRESTORE_EMULATOR_ORIGIN: "http://127.0.0.1:8080" }]) {
    assert.equal(onlinePaymentsMode({ ...LIVE, ...over }), null, JSON.stringify(over));
  }
  assert.equal(onlinePaymentsMode({ FIREBASE_PROJECT_ID: "melz-staging" }), null);
});

test("إشعار صحيح مطابق: يُنشأ الطلب مدفوعاً", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  const res = await run(event(), store);
  assert.equal(res.status, 200);
  assert.equal(res.body.result, "paid");
  const order = store.s.orders.get("chk_0123456789abcdef");
  assert.equal(order.paymentStatus, "paid");
  assert.equal(order.paymentId, "pay_111");
  assert.equal(order.paymentConfirmedBy, "webhook");
  assert.equal(order.paidAmount, 57.5);
  assert.equal(store.s.checkouts.get("chk_0123456789abcdef").state, "ordered");
  const saved = store.s.events.get("evt_1");
  assert.equal(saved.processed, true);
  assert.ok(!saved.raw.includes(SECRET), "السر لا يُحفظ");
});

test("Apple Pay عبر مدى: مطابق", async () => {
  const store = memoryStore({ checkouts: [checkout({ method: "applePay" })] });
  const ev = event({ data: payment({ source: { type: "applepay", company: "mada" } }) });
  assert.equal((await run(ev, store)).body.result, "paid");
});

test("سر خاطئ أو مفقود: 401 ولا شيء يُكتب", async () => {
  for (const token of ["wrong-secret-0123456789", "", undefined, 123]) {
    const store = memoryStore({ checkouts: [checkout()] });
    const res = await run(event({ secret_token: token }), store);
    assert.equal(res.status, 401);
    assert.equal(store.s.events.size, 0);
    assert.equal(store.s.orders.size, 0);
  }
});

test("بلا سر مضبوط أو خارج النسخة التجريبية: 503 ولا شيء يُكتب", async () => {
  for (const e of [
    { ...env, MOYASAR_WEBHOOK_SECRET: undefined },
    { ...env, MOYASAR_WEBHOOK_SECRET: "short" },
    { ...env, FIREBASE_PROJECT_ID: "melz-restaurant" },
    { ...env, ONLINE_PAYMENTS: undefined },
  ]) {
    const store = memoryStore({ checkouts: [checkout()] });
    const res = await run(event(), store, e);
    assert.equal(res.status, 503);
    assert.equal(store.s.orders.size, 0);
  }
});

test("إشعار حي على خادم الاختبار: يُسجَّل ولا يُطبَّق", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  const res = await run(event({ live: true }), store);
  assert.equal(res.body.result, "mode-mismatch");
  assert.equal(store.s.orders.size, 0);
});

for (const [name, data, reason] of [
  ["مبلغ أقل", payment({ amount: 5749 }), "amount"],
  ["مبلغ أكبر", payment({ amount: 5751 }), "amount"],
  ["مبلغ كسري", payment({ amount: 5750.5 }), "amount"],
  ["مبلغ نصي", payment({ amount: "5750" }), "amount"],
  ["عملة أخرى", payment({ currency: "USD" }), "currency"],
  ["شبكة فيزا", payment({ source: { type: "creditcard", company: "visa" } }), "network"],
  ["شبكة ماستركارد", payment({ source: { type: "creditcard", company: "master" } }), "network"],
  ["بلا مصدر", payment({ source: undefined }), "network"],
  ["طريقة غير المختارة", payment({ source: { type: "applepay", company: "mada" } }), "method"],
  ["حالة غير مدفوعة", payment({ status: "initiated" }), "status"],
  ["حالة مصرّح بها فقط", payment({ status: "authorized" }), "status"],
]) {
  test(`لا مطابقة (${name}): الطلب لا يُنشأ ولا يصبح مدفوعاً`, async () => {
    const store = memoryStore({ checkouts: [checkout()] });
    const res = await run(event({ data }), store);
    assert.equal(res.status, 200);
    assert.equal(res.body.result, "mismatch");
    assert.equal(store.s.orders.size, 0);
    const c = store.s.checkouts.get("chk_0123456789abcdef");
    assert.equal(c.state, "mismatch");
    assert.equal(c.mismatch, reason);
  });
}

test("عدم مطابقة بعد عودة العميل: الطلب يبقى بانتظار التأكيد مع سبب المشكلة", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await processReturn({ uid: "uid-1", checkoutId: "chk_0123456789abcdef", status: "paid" }, { store, now: NOW });
  const res = await run(event({ data: payment({ amount: 1 }) }), store);
  assert.equal(res.body.result, "mismatch");
  const order = store.s.orders.get("chk_0123456789abcdef");
  assert.equal(order.paymentStatus, "pending");
  assert.equal(order.paymentIssue, "amount");
});

test("مشروع آخر (المطعم الثاني على حساب ميسر نفسه): يُتجاهل", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  const data = payment({ metadata: { checkout_id: "chk_0123456789abcdef", project: "kababjik" } });
  assert.equal((await run(event({ data }), store)).body.result, "other-project");
  assert.equal(store.s.orders.size, 0);
});

test("جلسة غير موجودة أو معرّف غير صالح: يُتجاهل", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  const unknown = payment({ metadata: { checkout_id: "chk_doesnotexist00", project: "melz-staging" } });
  assert.equal((await run(event({ data: unknown }), store)).body.result, "unknown-checkout");
  const bad = payment({ metadata: { checkout_id: "../orders/x", project: "melz-staging" } });
  assert.equal((await run(event({ id: "evt_2", data: bad }), store)).body.result, "no-checkout");
  assert.equal(store.s.orders.size, 0);
});

test("دفعة لجلسة أخرى بمعرّف metadata مختلف عن الجلسة: لا مطابقة", () => {
  assert.equal(paymentMismatch(payment({ metadata: { checkout_id: "other" } }), checkout()), "checkout");
});

test("تكرار الإشعار نفسه: يُعالج مرة واحدة", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await run(event(), store);
  const again = await run(event(), store);
  assert.equal(again.body.duplicate, true);
  assert.equal(store.s.created, 1);
});

test("إشعار حُفظ ولم تكتمل معالجته (خطأ سابق): يُعاد معالجته عند إعادة الإرسال", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  store.s.events.set("evt_1", { processed: false });
  const res = await run(event(), store);
  assert.equal(res.body.result, "paid");
  assert.equal(store.s.orders.get("chk_0123456789abcdef").paymentStatus, "paid");
});

test("دفعة ثانية مختلفة لجلسة مدفوعة: لا تُحتسب وتُسجَّل للاسترداد", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await run(event(), store);
  const res = await run(event({ id: "evt_2", data: payment({ id: "pay_222" }) }), store);
  assert.equal(res.body.result, "duplicate-payment");
  assert.equal(store.s.orders.get("chk_0123456789abcdef").paymentId, "pay_111");
  assert.deepEqual(store.s.checkouts.get("chk_0123456789abcdef").duplicatePaymentIds, ["pay_222"]);
});

// ─── الدفع مرتين (PAY-008) ───────────────────────────────────────────────────

test("PAY-008: دفعة أخرى لطلب أُلغي واسترجع مبلغه تُعامل مكررة وتنبه، ولا تغيّر الطلب", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await run(event(), store);
  store.s.orders.get("chk_0123456789abcdef").paymentStatus = "refunded";
  store.s.orders.get("chk_0123456789abcdef").status = "cancelled";
  const res = await run(event({ id: "evt_2", data: payment({ id: "pay_222" }) }), store);
  assert.equal(res.body.result, "duplicate-payment");
  const order = store.s.orders.get("chk_0123456789abcdef");
  assert.equal(order.paymentStatus, "refunded");
  assert.equal(order.paymentId, "pay_111");
  const c = store.s.checkouts.get("chk_0123456789abcdef");
  assert.deepEqual(c.duplicatePaymentIds, ["pay_222"]);
  assert.equal(c.needsAlert, true);
});

test("PAY-008: كل دفعة زائدة أو مخالفة تُحفظ في قائمة، والمكررة نفسها لا تنبه ثانية", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await run(event(), store);
  await run(event({ id: "evt_2", data: payment({ id: "pay_222" }) }), store);
  await run(event({ id: "evt_3", data: payment({ id: "pay_333" }) }), store);
  const c = store.s.checkouts.get("chk_0123456789abcdef");
  assert.deepEqual(c.duplicatePaymentIds, ["pay_222", "pay_333"]);
  c.needsAlert = false;
  await run(event({ id: "evt_4", data: payment({ id: "pay_222" }) }), store);
  assert.equal(store.s.checkouts.get("chk_0123456789abcdef").needsAlert, false);

  const bad = memoryStore({ checkouts: [checkout()] });
  await run(event({ data: payment({ id: "pay_a", amount: 100 }) }), bad);
  await run(event({ id: "evt_2", data: payment({ id: "pay_b", currency: "USD" }) }), bad);
  assert.deepEqual(bad.s.checkouts.get("chk_0123456789abcdef").mismatchPaymentIds, ["pay_a", "pay_b"]);
  assert.equal(bad.s.orders.size, 0);
});

test("PAY-008: صفحة الدفع تسأل قبل عرض النموذج: الجلسة التي لها طلب لا تُدفع ثانية", async () => {
  const state = (store, id = "chk_0123456789abcdef", e = env) => processCheckoutState({ checkoutId: id }, { env: e, store, now: NOW });
  const fresh = memoryStore({ checkouts: [checkout()] });
  assert.deepEqual((await state(fresh)).body, { orderId: null, stop: null });
  await run(event(), fresh);
  assert.deepEqual((await state(fresh)).body, { orderId: "chk_0123456789abcdef" });
  // طلب بانتظار التأكيد له طلب أيضاً، فلا يُدفع ثانية
  const pending = memoryStore({ checkouts: [checkout()], orders: [{ id: "chk_0123456789abcdef", paymentStatus: "pending" }] });
  assert.equal((await state(pending)).body.orderId, "chk_0123456789abcdef");
  // جلسة صار لها طلب ثم حُذف: لا تُدفع ثانية
  const gone = memoryStore({ checkouts: [checkout({ state: "ordered" })] });
  assert.equal((await state(gone)).body.orderId, "chk_0123456789abcdef");
  assert.equal((await state(fresh, "../x")).status, 400);
  assert.equal((await state(fresh, "chk_missing_0000000")).status, 404);
  assert.equal((await state(fresh, "chk_0123456789abcdef", { ...env, ONLINE_PAYMENTS: undefined })).status, 403);
});

test("PAY-008: بصمة السلة تتغير بأي اختلاف في الأصناف أو الخيارات أو نوع الطلب فقط", async () => {
  const base = {
    orderType: "pickup",
    total: 35,
    items: [
      { menuItemId: "b", quantity: 2, price: 15, selectedOptions: [{ groupName: "الحجم", selectedNames: ["كبير"] }] },
      { menuItemId: "f", quantity: 1, price: 5, selectedOptions: [], note: "بدون ملح" },
    ],
  };
  const key = await cartKey(base);
  assert.equal(key, await cartKey(structuredClone(base)));
  assert.notEqual(key, await cartKey({ ...base, orderType: "delivery" }));
  assert.notEqual(key, await cartKey({ ...base, items: [{ ...base.items[0], quantity: 3 }, base.items[1]] }));
  assert.notEqual(key, await cartKey({ ...base, items: [{ ...base.items[0], selectedOptions: [] }, base.items[1]] }));
  assert.notEqual(key, await cartKey({ ...base, items: [base.items[0], { ...base.items[1], note: "" }] }));
});

test("PAY-014: السلة نفسها بترتيب إضافة مختلف لها البصمة نفسها", async () => {
  const items = [{ menuItemId: "b", quantity: 2, selectedOptions: [] }, { menuItemId: "f", quantity: 1, selectedOptions: [], note: "x" }];
  assert.equal(await cartKey({ orderType: "pickup", items }), await cartKey({ orderType: "pickup", items: [...items].reverse() }));
});

test("PAY-014: دفعة سابقة للسلة نفسها تُسأل عنها ميسر قبل فتح صفحة دفع جديدة", async () => {
  const keyed = (over = {}) => checkout({ order: { paymentMethod: "mada", total: 57.5, customerId: "uid-1", cartKey: "k" }, ...over });
  const payEnv = { ...env, MOYASAR_SECRET_KEY: ["sk", "test", "x".repeat(20)].join("_") };
  const ask = async (store, payments, over = {}) => {
    const asked = [];
    const moyasar = { findPayments: async (id) => { asked.push(id); return payments === null ? { ok: false } : { ok: true, body: { payments } }; } };
    const res = await checkOpenAttempts({ uid: "uid-1", key: "k", ...over }, { env: payEnv, store, moyasar, now: NOW });
    return { ...res, asked };
  };

  // خُصمت ولم يصل خبرها: يُنشأ طلبها الآن ويُعرض عليه
  const paid = memoryStore({ checkouts: [keyed()] });
  const hit = await ask(paid, [payment()]);
  assert.equal(hit.orderId, "chk_0123456789abcdef");
  assert.equal(paid.s.orders.get("chk_0123456789abcdef").paymentStatus, "paid");

  // بدأت ولم تنتهِ: لا تُفتح صفحة ثانية قبل سؤاله
  const busy = await ask(memoryStore({ checkouts: [keyed()] }), [payment({ status: "initiated" })]);
  assert.equal(busy.waiting, true);
  assert.equal(busy.orderId, null);

  // فشلت، أو لم يدفع أصلاً، أو تعذّر السؤال: يكمل
  for (const list of [[payment({ status: "failed" })], [], null]) {
    const free = await ask(memoryStore({ checkouts: [keyed()] }), list);
    assert.deepEqual([free.orderId, free.waiting, free.attempts.length], [null, false, 1], JSON.stringify(list));
  }

  // سلة أخرى، أو عميل آخر، أو محاولة قديمة: لا تُسأل
  const old = new Date(NOW.getTime() - ATTEMPT_WINDOW_MS - 1000).toISOString();
  for (const c of [keyed({ createdAt: old }), checkout(), keyed({ customerId: "uid-2" }), keyed({ state: "mismatch" })]) {
    assert.equal((await ask(memoryStore({ checkouts: [c] }), [payment()])).asked.length, 0);
  }
});

test("PAY-014: صفحة الدفع الأحدث وحدها تدفع، والأقدم للسلة نفسها تتوقف", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await replaceAttempts([checkout()], "chk_newer_000000000", { store, now: NOW });
  const ask = () => processCheckoutState({ checkoutId: "chk_0123456789abcdef" }, { env, store, now: NOW });
  assert.deepEqual((await ask()).body, { orderId: null, stop: "replaced" });
  // ومن دفعها رغم ذلك لا يضيع طلبه
  assert.equal((await run(event(), store)).body.result, "paid");
  assert.deepEqual((await ask()).body, { orderId: "chk_0123456789abcdef" });
});

test("PAY-015: صفحة الدفع تنتهي بعد 15 دقيقة، ودفعة تمت فعلاً يُنشأ طلبها ولو بعدها", async () => {
  const at = (ms) => new Date(NOW.getTime() - ms).toISOString();
  const ask = (store) => processCheckoutState({ checkoutId: "chk_0123456789abcdef" }, { env, store, now: NOW });
  assert.equal((await ask(memoryStore({ checkouts: [checkout({ createdAt: at(CHECKOUT_TTL_MS - 1000) })] }))).body.stop, null);
  const late = memoryStore({ checkouts: [checkout({ createdAt: at(CHECKOUT_TTL_MS + 1000) })] });
  assert.equal((await ask(late)).body.stop, "expired");
  assert.equal((await run(event(), late)).body.result, "paid");
});

test("البند 3: إشعار الاسترداد يُسجَّل في جلسة الدفع ولو حُذف الطلب", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await run(event(), store);
  store.s.orders.delete("chk_0123456789abcdef");
  await run(event({ id: "evt_r", type: "payment_refunded", data: payment({ refunded: 1250 }) }), store);
  const c = store.s.checkouts.get("chk_0123456789abcdef");
  assert.equal(c.providerRefundedHalalas, 1250);
  assert.ok(c.providerRefundedAt);
});

test("البند 4: رقم الجلسة يحمل توقيعه، والمزوّر أو المعدّل يُرفض", async () => {
  const { signedCheckoutId, checkoutIdSigned } = await import("./payments.js");
  const id = await signedCheckoutId("AbCdEfGhIjKlMnOpQrSt", SECRET);
  assert.match(id, /^[\w-]{10,64}$/);
  assert.equal(await checkoutIdSigned(id, SECRET), true);
  for (const bad of ["AbCdEfGhIjKlMnOpQrSt", id.slice(0, -1) + (id.endsWith("A") ? "B" : "A"), "x" + id, "_abc", "", null, undefined]) {
    assert.equal(await checkoutIdSigned(bad, SECRET), false, String(bad));
  }
  assert.equal(await checkoutIdSigned(id, "another-secret-0123456789"), false);
  assert.equal(await checkoutIdSigned("anything", undefined), true, "بلا سر لا تحقق");
});

test("البند السابق 10: دفعة تصل والمطعم لا يستقبل: الطلب يُنشأ وتُنبَّه الإدارة", async () => {
  for (const [settings, warned] of [[{ isOpen: false }, true], [{ isOpen: true, openTime: "", closeTime: "" }, false]]) {
    const events = [];
    const store = Object.assign(memoryStore({ checkouts: [checkout()] }), {
      getSettings: async () => settings, addStaffEvent: async (e) => events.push(e),
    });
    assert.equal((await run(event(), store)).body.result, "paid");
    assert.equal(store.s.orders.size, 1);
    assert.equal(events.length, warned ? 1 : 0, JSON.stringify(settings));
    if (warned) assert.match(events[0].text, /والمطعم لا يستقبل الطلبات[^]*57\.50 ر\.س/);
  }
});

test("PAY-017: مبلغ مسترجع في الإشعار أكبر من الدفعة لا يُسجَّل أكثر منها", async () => {
  for (const [type, over] of [["payment_refunded", { refunded: 999900 }], ["payment_voided", { amount: 999900 }]]) {
    const store = memoryStore({ checkouts: [checkout()] });
    await run(event(), store);
    await run(event({ id: "evt_2", type, data: payment(over) }), store);
    const o = store.s.orders.get("chk_0123456789abcdef");
    assert.equal(o.refundedAmount, 57.5, type);
    assert.equal(o.paymentStatus, "refunded", type);
  }
});

test("PAY-008: طلب مدفوع بنفس السلة قبل قليل يُسأل عنه، وغيره لا", () => {
  const at = (min) => new Date(NOW.getTime() - min * 60_000).toISOString();
  const o = (over) => ({ id: "o1", cartKey: "k", paymentMethod: "mada", paymentStatus: "paid", status: "pending", createdAt: at(10), ...over });
  assert.equal(findRepeatOrder([o()], "k", NOW), "o1");
  assert.equal(findRepeatOrder([o({ paymentStatus: "pending" })], "k", NOW), "o1");
  assert.equal(findRepeatOrder([o({ status: "delivered" })], "k", NOW), "o1");
  for (const over of [{ cartKey: "other" }, { status: "cancelled" }, { paymentStatus: "refunded" }, { paymentStatus: "failed" },
    { paymentMethod: "cash" }, { createdAt: at(REPEAT_WINDOW_MS / 60_000 + 1) }, { cartKey: undefined }]) {
    assert.equal(findRepeatOrder([o(over)], "k", NOW), null, JSON.stringify(over));
  }
  assert.equal(findRepeatOrder([], "k", NOW), null);
});

test("فشل الدفع: تُسجَّل الجلسة فاشلة ولا طلب", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  const data = payment({ status: "failed", source: { type: "creditcard", company: "mada", message: "INSUFFICIENT_FUNDS" } });
  const res = await run(event({ type: "payment_failed", data }), store);
  assert.equal(res.body.result, "failed");
  assert.equal(store.s.orders.size, 0);
  assert.equal(store.s.checkouts.get("chk_0123456789abcdef").state, "failed");
});

test("فشل ثم نجاح بإعادة المحاولة: يُنشأ الطلب مدفوعاً", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await run(event({ type: "payment_failed", data: payment({ id: "pay_000", status: "failed" }) }), store);
  const res = await run(event({ id: "evt_2" }), store);
  assert.equal(res.body.result, "paid");
});

test("الاسترداد: يحدّث الطلب المطابق فقط", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await run(event(), store);
  const other = await run(event({ id: "evt_2", type: "payment_refunded", data: payment({ id: "pay_999", status: "refunded" }) }), store);
  assert.equal(other.body.result, "refund-unmatched");
  assert.equal(store.s.orders.get("chk_0123456789abcdef").paymentStatus, "paid");
  await run(event({ id: "evt_3", type: "payment_refunded", data: payment({ status: "refunded" }) }), store);
  assert.equal(store.s.orders.get("chk_0123456789abcdef").paymentStatus, "refunded");
  assert.equal(store.s.orders.get("chk_0123456789abcdef").refundedAmount, 57.5);
});

test("الاسترداد الجزئي (أصناف ناقصة): الطلب يبقى مدفوعاً فيُسلَّم، ويُسجَّل المبلغ، ثم الكامل", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await run(event(), store);
  const part = await run(event({ id: "evt_2", type: "payment_refunded", data: payment({ status: "refunded", refunded: 1250 }) }), store);
  assert.equal(part.body.result, "partially-refunded");
  let order = store.s.orders.get("chk_0123456789abcdef");
  assert.equal(order.paymentStatus, "paid");
  assert.equal(order.refundedAmount, 12.5);
  // استرجاع الباقي لاحقاً: كامل
  const full = await run(event({ id: "evt_3", type: "payment_refunded", data: payment({ status: "refunded", refunded: 5750 }) }), store);
  assert.equal(full.body.result, "refunded");
  order = store.s.orders.get("chk_0123456789abcdef");
  assert.equal(order.paymentStatus, "refunded");
  assert.equal(order.refundedAmount, 57.5);
});

test("العكس (D-022): الطلب المطابق يصير مسترجعاً بكامل المبلغ، وغيره يُتجاهل", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await run(event(), store);
  const other = await run(event({ id: "evt_2", type: "payment_voided", data: payment({ id: "pay_999", status: "voided" }) }), store);
  assert.equal(other.body.result, "void-unmatched");
  assert.equal(store.s.orders.get("chk_0123456789abcdef").paymentStatus, "paid");
  const res = await run(event({ id: "evt_3", type: "payment_voided", data: payment({ status: "voided" }) }), store);
  assert.equal(res.body.result, "voided");
  assert.equal(store.s.orders.get("chk_0123456789abcdef").paymentStatus, "refunded");
  assert.equal(store.s.orders.get("chk_0123456789abcdef").refundedAmount, 57.5);
});

test("حدث التحقق من الإشعار: يُحفظ بلا أثر (رمزه يظهر للمالك في السجل)", async () => {
  const store = memoryStore();
  const res = await run(event({ type: "webhook_verification", data: { verification_code: "123456" } }), store);
  assert.equal(res.body.result, "verification");
  assert.ok(store.s.events.get("evt_1").raw.includes("123456"));
});

// ─── العودة ──────────────────────────────────────────────────────────────────

const ret = (store, over = {}) =>
  processReturn({ uid: "uid-1", checkoutId: "chk_0123456789abcdef", status: "paid", ...over }, { store, now: NOW });

test("العودة قبل الإشعار: الطلب يُنشأ بانتظار التأكيد، لا مدفوعاً", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  const res = await ret(store);
  assert.equal(res.status, 200);
  assert.equal(res.body.paymentStatus, "pending");
  assert.equal(store.s.orders.get("chk_0123456789abcdef").paymentStatus, "pending");
});

test("العودة ثم الإشعار: الطلب نفسه يصبح مدفوعاً، بلا طلب ثانٍ", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await ret(store);
  await run(event(), store);
  assert.equal(store.s.created, 1);
  assert.equal(store.s.orders.get("chk_0123456789abcdef").paymentStatus, "paid");
});

test("الإشعار ثم العودة: تُرجع الطلب المدفوع ولا تغيّره", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await run(event(), store);
  const res = await ret(store);
  assert.equal(res.body.paymentStatus, "paid");
  assert.equal(store.s.created, 1);
});

test("العودة بحالة غير paid: لا طلب", async () => {
  for (const status of ["failed", "initiated", undefined, "PAID"]) {
    const store = memoryStore({ checkouts: [checkout()] });
    const res = await ret(store, { status });
    assert.equal(res.body.orderId, null);
    assert.equal(store.s.orders.size, 0);
  }
});

test("العودة من عميل آخر: 404 ولا طلب", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  const res = await ret(store, { uid: "uid-2" });
  assert.equal(res.status, 404);
  assert.equal(store.s.orders.size, 0);
});

test("العودة لجلسة غير مطابقة أو قديمة: لا طلب", async () => {
  const mismatch = memoryStore({ checkouts: [checkout({ state: "mismatch" })] });
  assert.equal((await ret(mismatch)).body.orderId, null);
  const old = memoryStore({
    checkouts: [checkout({ createdAt: new Date(NOW.getTime() - RETURN_WINDOW_MS - 1000).toISOString() })],
  });
  assert.equal((await ret(old)).body.orderId, null);
  assert.equal(old.s.orders.size, 0);
});

test("العودة بمعرّف غير صالح: 400", async () => {
  const store = memoryStore();
  assert.equal((await ret(store, { checkoutId: "../x" })).status, 400);
});

// ─── على مستوى الخادم: الإنتاج لا يقبل شيئاً من هذا ─────────────────────────

const post = (path, body, e) =>
  worker.fetch(
    new Request(`https://worker.test${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
    e,
  );

test("خادم الإنتاج: جلسة الدفع والعودة مرفوضتان، والإشعار 503", async () => {
  const prod = { FIREBASE_PROJECT_ID: "melz-restaurant", MOYASAR_WEBHOOK_SECRET: SECRET, ONLINE_PAYMENTS: "test" };
  globalThis.fetch = async (u) => {
    throw new Error(`اتصال غير متوقع: ${u}`);
  };
  assert.equal((await post("/checkouts", { paymentMethod: "mada" }, prod)).status, 403);
  assert.equal((await post("/checkouts/return", { checkoutId: "chk_0123456789abcdef" }, prod)).status, 403);
  assert.equal((await post("/payments/moyasar/webhook", event(), prod)).status, 503);
});

test("الإشعار بسر خاطئ عبر الخادم: 401 بلا أي اتصال بقاعدة البيانات", async () => {
  globalThis.fetch = async (u) => {
    throw new Error(`اتصال غير متوقع: ${u}`);
  };
  const res = await post("/payments/moyasar/webhook", event({ secret_token: "nope-nope-nope-nope" }), env);
  assert.equal(res.status, 401);
});

// ─── الاسترجاع من نظامنا (D-018) ────────────────────────────────────────────
// مفاتيح وهمية تُركَّب هنا حتى لا تشبه سراً حقيقياً في الملف
const fakeKey = (kind) => ["sk", kind, "0123456789abcdef"].join("_");
const refundEnv = { ...env, MOYASAR_SECRET_KEY: fakeKey("test") };
const ADMIN = { role: "admin", name: "خالد", permissions: { orders: true } };

function refundStore(order) {
  const s = { orders: new Map([[order.id, { ...order }]]), locks: new Map(), log: [], checkouts: new Map(), writes: [] };
  return {
    s,
    updateCheckout: async (id, f) => { s.writes.push("checkout"); s.checkouts.set(id, { ...s.checkouts.get(id), ...f }); },
    getOrder: async (id) => s.orders.get(id) ?? null,
    patchOrder: async (id, f) => { s.writes.push("order"); s.orders.set(id, { ...s.orders.get(id), ...f }); },
    createRefundLock: async (id, f) => (s.locks.has(id) ? false : (s.locks.set(id, { ...f }), true)),
    getRefundLock: async (id) => s.locks.get(id) ?? null,
    replaceRefundLock: async (id, f) => s.locks.set(id, { ...f }),
    deleteRefundLock: async (id) => s.locks.delete(id),
    logRefund: async (f) => s.log.push(f),
  };
}

// ميسر وهمية: تحفظ المسترجع وترفض ما يتجاوز المدفوع. العكس مرفوض افتراضياً (دفعة سُوّيت)،
// فتختبر الحالات القديمة الاسترداد نفسه
const REJECT = { ok: false, definitive: true, error: "already settled" };
function fakeMoyasar({ amount = 5750, refunded = 0, refundFails = null, voidResult = REJECT } = {}) {
  const m = { amount, refunded, status: "paid", calls: [], voidCalls: 0 };
  m.getPayment = async (id) => ({ ok: true, body: { id, amount: m.amount, refunded: m.refunded, status: m.status } });
  m.voidPayment = async (id) => {
    m.voidCalls += 1;
    if (voidResult !== "ok") return voidResult;
    m.status = "voided";
    return { ok: true, body: { id, amount: m.amount, refunded: 0, status: "voided" } };
  };
  m.refund = async (id, value) => {
    m.calls.push(value);
    if (refundFails) return refundFails;
    // كتوثيق ميسر وكما ظهر في التجريبي (T2-40): الاسترداد من دفعة مدفوعة فقط، وبعده تصير
    // "مستردة" ولو كان جزئياً، فلا يُقبل استرداد ثانٍ
    if (m.status !== "paid" || m.refunded > 0) return { ok: false, definitive: true, error: "already refunded" };
    if (m.refunded + value > m.amount) return { ok: false, definitive: true, error: "exceeds" };
    m.refunded += value;
    m.status = "refunded";
    return { ok: true, body: { id, amount: m.amount, refunded: m.refunded, status: "refunded" } };
  };
  return m;
}

const paidOrder = (over = {}) => ({
  id: "chk_0123456789abcdef", paymentMethod: "mada", paymentStatus: "paid", paymentId: "pay_123",
  paidAmount: 57.5, total: 57.5, status: "preparing", ...over,
});

const refund = (store, moyasar, over = {}, e = refundEnv) =>
  processRefund({ uid: "admin-1", profile: ADMIN, orderId: "chk_0123456789abcdef", ...over }, { env: e, store, moyasar, now: NOW });

test("D-032: لا استرجاع ولا تأكيد إرجاع ممن لا اسم له، والاسم يُسجَّل مع المبلغ", async () => {
  for (const name of [undefined, "", " ", "0551234567", "+966 55 123", "٠٥٥١٢٣", "خ"]) {
    const store = refundStore(paidOrder({ status: "cancelled" }));
    const moyasar = fakeMoyasar();
    const res = await refund(store, moyasar, { profile: { ...ADMIN, name } });
    assert.equal(res.body.error, "name-required", String(name));
    assert.deepEqual(moyasar.calls, []);
    assert.equal(moyasar.voidCalls, 0);
  }
  const store = refundStore(paidOrder({ status: "cancelled" }));
  assert.equal((await refund(store, fakeMoyasar(), { profile: { ...ADMIN, name: "  خالد   العتيبي " } })).status, 200);
  assert.equal(store.s.checkouts.get("chk_0123456789abcdef").adminRefundedByName, "خالد العتيبي");
  assert.equal(store.s.log.at(-1).byName, "خالد العتيبي");
});

test("D-031: زر الاسترجاع يسجّل ما استرده في جلسة الدفع قبل الطلب، بالعكس وبالاسترداد", async () => {
  for (const voidResult of ["ok", REJECT]) {
    const store = refundStore(paidOrder({ status: "cancelled" }));
    assert.equal((await refund(store, fakeMoyasar({ voidResult }))).status, 200);
    assert.equal(store.s.checkouts.get("chk_0123456789abcdef").adminRefundedHalalas, 5750);
    assert.deepEqual(store.s.writes, ["checkout", "order"]);
  }
  // تعذّر التسجيل لا يوقف استرداداً نُفّذ
  const store = refundStore(paidOrder({ status: "cancelled" }));
  store.updateCheckout = async () => { throw new Error("missing"); };
  assert.equal((await refund(store, fakeMoyasar())).status, 200);
  assert.equal(store.s.orders.get("chk_0123456789abcdef").paymentStatus, "refunded");
});

test("الاسترجاع: الطلب الملغى يُسترجع كاملاً، والمبلغ من الخادم لا من الموظف", async () => {
  const store = refundStore(paidOrder({ status: "cancelled" }));
  const moyasar = fakeMoyasar();
  const res = await refund(store, moyasar);
  assert.equal(res.status, 200);
  assert.deepEqual(moyasar.calls, [5750]);
  const order = store.s.orders.get("chk_0123456789abcdef");
  assert.equal(order.paymentStatus, "refunded");
  assert.equal(order.refundedAmount, 57.5);
  assert.equal(store.s.locks.size, 0);
  assert.equal(store.s.log.at(-1).result, "done");
  assert.equal(store.s.log.at(-1).by, "admin-1");
  // لا شيء مستحق بعدها، فلا استرجاع ثانٍ
  const again = await refund(store, moyasar);
  assert.equal(again.status, 409);
  assert.equal(again.body.error, "nothing-due");
  assert.deepEqual(moyasar.calls, [5750]);
});

const confirmManual = (store, moyasar, over = {}) =>
  processManualRefund({ uid: "admin-1", profile: ADMIN, orderId: "chk_0123456789abcdef", amount: 45, ...over }, { env: refundEnv, store, moyasar, now: NOW });

test("رد ميسر الناجح بلا تفاصيل الدفعة: لا يُسجَّل الاسترجاع، ويبقى غير مؤكد ومقفلاً", async () => {
  for (const voidResult of [{ ok: true, body: null }, { ok: true, body: {} }, { ok: true, body: { id: "pay_other", status: "voided", amount: 5750 } },
    { ok: true, body: { id: "pay_123", status: "paid", amount: 5750 } }]) {
    const store = refundStore(paidOrder({ status: "cancelled" }));
    const res = await refund(store, fakeMoyasar({ voidResult }));
    assert.equal(res.body.error, "refund-unknown", JSON.stringify(voidResult));
    assert.equal(store.s.orders.get("chk_0123456789abcdef").refundedAmount, undefined);
    assert.equal(store.s.orders.get("chk_0123456789abcdef").paymentStatus, "paid");
    assert.equal(store.s.locks.size, 1, "يبقى مقفلاً حتى تظهر النتيجة في ميسر");
    assert.equal(store.s.log.at(-1).result, "unknown");
  }
  for (const refundFails of [{ ok: true, body: null }, { ok: true, body: { id: "pay_123" } }, { ok: true, body: { id: "pay_123", refunded: 0, status: "paid" } },
    { ok: true, body: { id: "pay_x", refunded: 1250, status: "refunded" } }]) {
    const store = refundStore(paidOrder({ total: 45 }));
    const res = await refund(store, fakeMoyasar({ refundFails }));
    assert.equal(res.body.error, "refund-unknown", JSON.stringify(refundFails));
    assert.equal(store.s.orders.get("chk_0123456789abcdef").refundedAmount, undefined);
    assert.equal(store.s.locks.size, 1);
  }
});

test("تأكيد الإرجاع اليدوي من جهازين معاً: يُسجَّل مرة واحدة", async () => {
  const store = refundStore(paidOrder({ status: "cancelled", total: 45, refundedAmount: 12.5 }));
  const moyasar = fakeMoyasar({ refunded: 1250 });
  // الجهاز الثاني قرأ الطلب قبل أن يحفظ الأول
  const stale = { ...store.s.orders.get("chk_0123456789abcdef") };
  let reads = 0;
  const late = { ...store, getOrder: async (id) => (reads++ === 0 ? { ...stale } : store.getOrder(id)) };
  assert.equal((await confirmManual(store, moyasar, { amount: 45 })).status, 200);
  const second = await processManualRefund(
    { uid: "admin-2", profile: { ...ADMIN, name: "سعد" }, orderId: "chk_0123456789abcdef", amount: 45 },
    { env: refundEnv, store: late, moyasar, now: NOW });
  assert.equal(second.status, 409);
  assert.equal(store.s.log.filter((l) => l.kind === "manual").length, 1);
  assert.equal(store.s.orders.get("chk_0123456789abcdef").manualRefundedAmount, 45);
  assert.equal(store.s.locks.size, 0);
});

test("حساب ضيف ملفه «مدير» لا يسترجع ولا يطابق ولا يغيّر التنبيهات", async () => {
  const token = (provider) => ["h", btoa(JSON.stringify({ user_id: "u1", firebase: { sign_in_provider: provider } })), "s"].join(".");
  const calls = [];
  globalThis.fetch = async (u) => {
    calls.push(String(u));
    if (String(u).includes("/users/u1")) {
      return new Response(JSON.stringify({ fields: { role: { stringValue: "admin" } } }), { status: 200 });
    }
    throw new Error(`اتصال غير متوقع: ${u}`);
  };
  for (const path of ["/orders/refund", "/orders/refund/manual", "/payments/reconciliation", "/payments/settlements", "/telegram/settings"]) {
    calls.length = 0;
    const res = await worker.fetch(new Request(`https://worker.test${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token("anonymous")}` },
      body: JSON.stringify({ orderId: "chk_0123456789abcdef", action: "run", day: "2026-12-07" }),
    }), refundEnv);
    assert.equal(res.status, 403, path);
    assert.ok(calls.every((u) => u.includes("/users/u1")), `${path}: ${calls}`);
  }
});

test("PAY-006: الباقي بعد استرجاع جزئي لا يُطلب من ميسر، ويؤكده المدير بعد إرجاعه بنفسه", async () => {
  const store = refundStore(paidOrder({ total: 45 }));
  const moyasar = fakeMoyasar();
  assert.equal((await refund(store, moyasar)).status, 200);
  store.s.orders.get("chk_0123456789abcdef").status = "cancelled";

  const again = await refund(store, moyasar);
  assert.equal(again.status, 409);
  assert.equal(again.body.error, "manual-refund-needed");
  assert.deepEqual(moyasar.calls, [1250]);

  // مبلغ غير المستحق، أو بلا مبلغ: لا يُسجَّل
  for (const amount of [44, 57.5, undefined, "45"]) {
    assert.equal((await confirmManual(store, moyasar, { amount })).body.error, "amount-changed");
  }
  assert.equal((await confirmManual(store, moyasar, { profile: { role: "kitchen" } })).status, 403);

  assert.equal((await confirmManual(store, moyasar)).status, 200);
  const order = store.s.orders.get("chk_0123456789abcdef");
  assert.equal(order.paymentStatus, "refunded");
  // المطابقة تقارن refundedAmount بميسر، فيبقى ما استردته ميسر فعلاً
  assert.equal(order.refundedAmount, 12.5);
  assert.equal(order.manualRefundedAmount, 45);
  assert.equal(order.manualRefundedBy, "admin-1");
  assert.equal(store.s.log.at(-1).kind, "manual");
  assert.equal(store.s.locks.size, 0);
  assert.equal((await confirmManual(store, moyasar)).body.error, "nothing-due");
  assert.deepEqual(moyasar.calls, [1250]);
});

test("PAY-006: لا تأكيد يدوي قبل استرداد ميسر، ونقص ثانٍ بعده يبقي الطلب مدفوعاً", async () => {
  const unused = refundStore(paidOrder({ status: "cancelled" }));
  assert.equal((await confirmManual(unused, fakeMoyasar(), { amount: 57.5 })).body.error, "use-refund");
  assert.equal(unused.s.orders.get("chk_0123456789abcdef").manualRefundedAmount, undefined);

  const store = refundStore(paidOrder({ total: 40, refundedAmount: 12.5 }));
  assert.equal((await confirmManual(store, fakeMoyasar({ refunded: 1250 }), { amount: 5 })).status, 200);
  const order = store.s.orders.get("chk_0123456789abcdef");
  assert.equal(order.paymentStatus, "paid");
  assert.equal(order.manualRefundedAmount, 5);
  // ثم أُلغي: الباقي 40 فقط
  order.status = "cancelled";
  assert.equal((await confirmManual(store, fakeMoyasar({ refunded: 1250 }), { amount: 40 })).status, 200);
  assert.equal(store.s.orders.get("chk_0123456789abcdef").manualRefundedAmount, 45);
  assert.equal(store.s.orders.get("chk_0123456789abcdef").paymentStatus, "refunded");
});

test("الاسترجاع الجزئي: الفرق فقط، والطلب يبقى مدفوعاً", async () => {
  // نقص صنف: الإجمالي صار 45 بعد أن دُفع 57.50
  const store = refundStore(paidOrder({ total: 45 }));
  const moyasar = fakeMoyasar();
  const res = await refund(store, moyasar);
  assert.equal(res.status, 200);
  assert.deepEqual(moyasar.calls, [1250]);
  const order = store.s.orders.get("chk_0123456789abcdef");
  assert.equal(order.paymentStatus, "paid");
  assert.equal(order.refundedAmount, 12.5);
});

test("الاسترجاع: لا مستحق لطلب كامل غير ملغى، ولا لطلب نقدي، وللمدير بصلاحية الطلبات وحده", async () => {
  assert.equal((await refund(refundStore(paidOrder()), fakeMoyasar())).body.error, "nothing-due");
  assert.equal((await refund(refundStore(paidOrder({ paymentMethod: "cash" })), fakeMoyasar())).body.error, "not-refundable");
  assert.equal((await refund(refundStore(paidOrder({ paymentStatus: "pending" })), fakeMoyasar())).body.error, "not-refundable");
  const denied = [
    { role: "kitchen" }, { role: "customer" }, { role: "driver" }, undefined,
    { role: "admin", permissions: { menu: true } },
    { role: "kitchen", permissions: { orders: true } },
  ];
  for (const profile of denied) {
    const moyasar = fakeMoyasar();
    const res = await refund(refundStore(paidOrder({ status: "cancelled" })), moyasar, { profile });
    assert.equal(res.status, 403);
    assert.equal(moyasar.calls.length, 0);
  }
  for (const profile of [{ role: "admin" }, { role: "admin", permissions: {} }, { role: "admin", systemRole: "assistantAdmin", permissions: { menu: true } }]) {
    const res = await refund(refundStore(paidOrder({ status: "cancelled" })), fakeMoyasar(), { profile: { ...profile, name: "خالد" } });
    assert.equal(res.status, 200);
  }
  assert.equal((await refund(refundStore(paidOrder()), fakeMoyasar(), { orderId: "../x" })).status, 400);
});

test("الاسترجاع: مفتاح غير تجريبي أو غائب، أو مشروع الإنتاج، يرفض قبل أي اتصال", async () => {
  for (const key of [undefined, fakeKey("live"), ["pk", "test", "x"].join("_")]) {
    const moyasar = fakeMoyasar();
    const res = await refund(refundStore(paidOrder({ status: "cancelled" })), moyasar, {}, { ...refundEnv, MOYASAR_SECRET_KEY: key });
    assert.equal(res.status, 503);
    assert.equal(moyasar.calls.length, 0);
  }
  assert.equal(refundKeyOk({ ...refundEnv, FIREBASE_PROJECT_ID: "melz-restaurant" }), false);
});

test("الاسترجاع: دفعة ميسر لا تطابق الطلب ترفض", async () => {
  const moyasar = fakeMoyasar({ amount: 9999 });
  const res = await refund(refundStore(paidOrder({ status: "cancelled" })), moyasar);
  assert.equal(res.body.error, "payment-mismatch");
  assert.equal(moyasar.calls.length, 0);
});

test("الاسترجاع: ضغطتان متتاليتان لا تسترجعان مرتين، والقفل القديم يُتجاوز", async () => {
  const store = refundStore(paidOrder({ status: "cancelled" }));
  store.s.locks.set("chk_0123456789abcdef", { createdAt: new Date(NOW.getTime() - 30_000) });
  const moyasar = fakeMoyasar();
  const busy = await refund(store, moyasar);
  assert.equal(busy.body.error, "refund-in-progress");
  assert.equal(moyasar.calls.length, 0);
  store.s.locks.set("chk_0123456789abcdef", { createdAt: new Date(NOW.getTime() - REFUND_LOCK_MS - 1) });
  assert.equal((await refund(store, moyasar)).status, 200);
});

test("الاسترجاع: رفض ميسر يفك القفل، والنتيجة غير المؤكدة تبقيه حتى تتضح", async () => {
  const rejected = refundStore(paidOrder({ status: "cancelled" }));
  const r1 = await refund(rejected, fakeMoyasar({ refundFails: { ok: false, definitive: true, error: "x" } }));
  assert.equal(r1.body.error, "refund-rejected");
  assert.equal(rejected.s.locks.size, 0);
  assert.equal(rejected.s.log[0].result, "rejected");

  const unknown = refundStore(paidOrder({ status: "cancelled" }));
  const r2 = await refund(unknown, fakeMoyasar({ refundFails: { ok: false, definitive: false, error: "timeout" } }));
  assert.equal(r2.body.error, "refund-unknown");
  assert.equal(unknown.s.locks.size, 1);
  assert.equal(unknown.s.orders.get("chk_0123456789abcdef").paymentStatus, "paid");
});

test("العكس (D-022): المبلغ كاملاً قبل التسوية يُعكس بلا استرداد، ولا شيء مستحق بعده", async () => {
  const store = refundStore(paidOrder({ status: "cancelled" }));
  const moyasar = fakeMoyasar({ voidResult: "ok" });
  const res = await refund(store, moyasar);
  assert.equal(res.status, 200);
  assert.equal(res.body.voided, true);
  assert.equal(res.body.refundedAmount, 57.5);
  assert.equal(moyasar.voidCalls, 1);
  assert.deepEqual(moyasar.calls, []);
  const order = store.s.orders.get("chk_0123456789abcdef");
  assert.equal(order.paymentStatus, "refunded");
  assert.equal(order.refundedAmount, 57.5);
  assert.equal(store.s.locks.size, 0);
  assert.deepEqual(store.s.log.map((l) => [l.kind, l.result]), [["void", "done"]]);
  // ميسر تعرض الدفعة معكوسة وحقل refunded صفر: لا عكس ولا استرداد ثانٍ
  const again = await refund(store, moyasar);
  assert.equal(again.body.error, "nothing-due");
  assert.equal(moyasar.voidCalls, 1);
  assert.deepEqual(moyasar.calls, []);
});

test("العكس (D-022): رفض ميسر الصريح يتحول لاسترداد، وغير المؤكد يتوقف بلا استرداد", async () => {
  const settled = refundStore(paidOrder({ status: "cancelled" }));
  const m1 = fakeMoyasar();
  const r1 = await refund(settled, m1);
  assert.equal(r1.status, 200);
  assert.equal(r1.body.voided, undefined);
  assert.equal(m1.voidCalls, 1);
  assert.deepEqual(m1.calls, [5750]);
  assert.deepEqual(settled.s.log.map((l) => [l.kind, l.result]), [["void", "rejected"], ["refund", "done"]]);

  const unsure = refundStore(paidOrder({ status: "cancelled" }));
  const m2 = fakeMoyasar({ voidResult: { ok: false, definitive: false, error: "timeout" } });
  const r2 = await refund(unsure, m2);
  assert.equal(r2.body.error, "refund-unknown");
  assert.deepEqual(m2.calls, []);
  assert.equal(unsure.s.locks.size, 1);
  assert.equal(unsure.s.orders.get("chk_0123456789abcdef").paymentStatus, "paid");
});

test("العكس (D-022): لا يُجرَّب في الجزئي، ولا بعد استرداد سابق", async () => {
  const part = fakeMoyasar({ voidResult: "ok" });
  assert.equal((await refund(refundStore(paidOrder({ total: 45 })), part)).status, 200);
  assert.equal(part.voidCalls, 0);
  assert.deepEqual(part.calls, [1250]);

  // بعد استرداد سابق لا يُرسل لميسر شيء: لا عكس ولا استرداد (PAY-006)
  const rest = fakeMoyasar({ voidResult: "ok", refunded: 1250 });
  const res = await refund(refundStore(paidOrder({ status: "cancelled" })), rest);
  assert.equal(res.body.error, "manual-refund-needed");
  assert.equal(rest.voidCalls, 0);
  assert.deepEqual(rest.calls, []);
});

// ─── التحقق من ميسر مباشرة (D-023) ───────────────────────────────────────────

// ميسر وهمية للقراءة فقط: ترد بالدفعة كما تُعطى، وتعدّ الطلبات
function readMoyasar(resp, list = { ok: true, body: { payments: [] } }) {
  const m = { calls: 0, searches: 0, lists: 0 };
  m.listPayments = async (page) => {
    m.lists += 1;
    return typeof list === "function" ? list(page) : list;
  };
  m.findPayments = async () => {
    m.searches += 1;
    return list;
  };
  m.getPayment = async (id) => {
    m.calls += 1;
    return typeof resp === "function" ? resp(id) : resp;
  };
  return m;
}
const found = (over = {}) => ({ ok: true, body: payment(over) });
const CHK = "chk_0123456789abcdef";
const PAY = "pay_1111111111";

const verifiedReturn = (store, moyasar, over = {}, e = refundEnv) =>
  processReturn({ uid: "uid-1", checkoutId: CHK, status: "paid", paymentId: PAY, ...over }, { env: e, store, moyasar, now: NOW });

test("الطبقة الأولى: الدفعة المؤكدة من ميسر تجعل الطلب مدفوعاً لحظة العودة، والإشعار بعدها لا يكرره", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  const moyasar = readMoyasar(found({ id: PAY }));
  const res = await verifiedReturn(store, moyasar);
  assert.equal(res.body.paymentStatus, "paid");
  const order = store.s.orders.get(CHK);
  assert.equal(order.paymentStatus, "paid");
  assert.equal(order.paymentConfirmedBy, "return");
  assert.equal(order.paymentId, PAY);
  await run(event({ data: payment({ id: PAY }) }), store);
  assert.equal(store.s.created, 1);
  assert.equal(store.s.orders.get(CHK).paymentStatus, "paid");
});

test("الطبقة الأولى: طلب سبق إنشاؤه بانتظار التأكيد يصير مدفوعاً بالعودة المؤكدة", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await ret(store);
  assert.equal(store.s.orders.get(CHK).paymentStatus, "pending");
  const res = await verifiedReturn(store, readMoyasar(found({ id: PAY })));
  assert.equal(res.body.paymentStatus, "paid");
  assert.equal(store.s.created, 1);
});

test("الطبقة الأولى: دفعة فاشلة أو غير مطابقة في ميسر لا تُنشئ طلباً، ولو قال المتصفح paid", async () => {
  const failed = memoryStore({ checkouts: [checkout()] });
  const r1 = await verifiedReturn(failed, readMoyasar(found({ id: PAY, status: "failed" })));
  assert.equal(r1.body.orderId, null);
  assert.equal(failed.s.orders.size, 0);

  for (const over of [{ amount: 100 }, { currency: "USD" }, { source: { type: "creditcard", company: "visa" } }]) {
    const store = memoryStore({ checkouts: [checkout()] });
    const res = await verifiedReturn(store, readMoyasar(found({ id: PAY, ...over })));
    assert.equal(res.body.orderId, null);
    assert.equal(store.s.orders.size, 0);
    assert.equal(store.s.checkouts.get(CHK).state, "mismatch");
  }
});

test("الطبقة الأولى: رقم دفعة جلسة أخرى، أو ميسر لا ترد، أو بلا مفتاح: المسار السابق بانتظار التأكيد", async () => {
  const foreign = memoryStore({ checkouts: [checkout()] });
  const r1 = await verifiedReturn(foreign, readMoyasar(found({ id: PAY, metadata: { checkout_id: "chk_other_0123456789" } })));
  assert.equal(r1.body.paymentStatus, "pending");

  const down = memoryStore({ checkouts: [checkout()] });
  const r2 = await verifiedReturn(down, readMoyasar({ ok: false, definitive: false, error: "timeout" }));
  assert.equal(r2.body.paymentStatus, "pending");
  assert.equal(down.s.checkouts.get(CHK).returnPaymentId, PAY);

  const noKey = memoryStore({ checkouts: [checkout()] });
  const m = readMoyasar(found({ id: PAY }));
  const r3 = await verifiedReturn(noKey, m, {}, env);
  assert.equal(r3.body.paymentStatus, "pending");
  assert.equal(m.calls, 0);

  const badId = memoryStore({ checkouts: [checkout()] });
  const m2 = readMoyasar(found({ id: PAY }));
  await verifiedReturn(badId, m2, { paymentId: "../x" });
  assert.equal(m2.calls, 0);
});

// ─── الفحص الدوري (D-023، الطبقة الثالثة) ───────────────────────────────────

const pendingOrder = (over = {}) => ({
  id: CHK, checkoutId: CHK, paymentMethod: "mada", paymentStatus: "pending", paymentOpen: true, total: 57.5,
  createdAt: new Date(NOW.getTime() - 2 * 60_000), ...over,
});
const sweep = (store, moyasar, e = refundEnv, now = NOW) => processPendingPayments({ env: e, store, moyasar, now });

test("الفحص الدوري: الطلب المعلّق المدفوع في ميسر يُؤكَّد وحده", async () => {
  const store = memoryStore({ checkouts: [checkout({ returnPaymentId: PAY })], orders: [pendingOrder()] });
  const res = await sweep(store, readMoyasar(found({ id: PAY })));
  assert.deepEqual(res, [[CHK, "paid"]]);
  const order = store.s.orders.get(CHK);
  assert.equal(order.paymentStatus, "paid");
  assert.equal(order.paymentConfirmedBy, "recheck");
  assert.equal(order.paymentCheck, null);
});

test("الفحص الدوري: غير المدفوع يُسجَّل سببه مرة واحدة، والطلب يبقى معلّقاً", async () => {
  const store = memoryStore({ checkouts: [checkout({ returnPaymentId: PAY })], orders: [pendingOrder()] });
  let patches = 0;
  const patch = store.patchOrder;
  store.patchOrder = async (id, f) => { patches += 1; return patch(id, f); };
  const moyasar = readMoyasar(found({ id: PAY, status: "failed" }));
  await sweep(store, moyasar);
  await sweep(store, moyasar);
  const order = store.s.orders.get(CHK);
  assert.equal(order.paymentStatus, "pending");
  assert.equal(order.paymentCheck, "not-paid");
  assert.equal(patches, 1);

  // بلا رقم دفعة محفوظ: يُبحث برقم الجلسة. لا دفعة لها في ميسر، فالسبب "no-payment"
  const noId = memoryStore({ checkouts: [checkout()], orders: [pendingOrder()] });
  const m = readMoyasar(found({ id: PAY }));
  await sweep(noId, m);
  assert.equal(noId.s.orders.get(CHK).paymentCheck, "no-payment");
  assert.equal(m.calls, 0);
  assert.ok(m.searches >= 1);

  // وبالبحث يُعثر على المدفوعة فيُؤكَّد الطلب
  const byCheckout = memoryStore({ checkouts: [checkout()], orders: [pendingOrder()] });
  await sweep(byCheckout, readMoyasar(found(), { ok: true, body: { payments: [payment({ id: PAY })] } }));
  assert.equal(byCheckout.s.orders.get(CHK).paymentStatus, "paid");
});

test("شاشة نتحقق من دفعتك: إعادة السؤال كل 10 ثوانٍ تؤكد الطلب المعلّق برقم الدفعة المحفوظ، والفاشل يُسجَّل للعميل", async () => {
  const store = memoryStore({ checkouts: [checkout({ returnPaymentId: PAY })], orders: [pendingOrder()] });
  const poll = (moyasar) =>
    processReturn({ uid: "uid-1", checkoutId: CHK, status: null }, { env: refundEnv, store, moyasar, now: NOW });
  const down = await poll(readMoyasar({ ok: false, definitive: false, error: "timeout" }));
  assert.equal(down.body.paymentStatus, "pending");
  const ok = await poll(readMoyasar(found({ id: PAY })));
  assert.equal(ok.body.paymentStatus, "paid");
  assert.equal(store.s.orders.get(CHK).paymentConfirmedBy, "return");

  const failedStore = memoryStore({ checkouts: [checkout({ returnPaymentId: PAY })], orders: [pendingOrder()] });
  const res = await processReturn({ uid: "uid-1", checkoutId: CHK, status: null },
    { env: refundEnv, store: failedStore, moyasar: readMoyasar(found({ id: PAY, status: "failed" })), now: NOW });
  assert.equal(res.body.paymentStatus, "pending");
  assert.equal(failedStore.s.orders.get(CHK).paymentCheck, "not-paid");
});

test("الفحص الدوري: لا يمس الطلب قبل دقيقة، ولا النقد والتحويل، ولا يعمل في الإنتاج", async () => {
  const fresh = memoryStore({ checkouts: [checkout({ returnPaymentId: PAY })], orders: [pendingOrder({ createdAt: new Date(NOW.getTime() - 20_000) })] });
  const m1 = readMoyasar(found({ id: PAY }));
  assert.deepEqual(await sweep(fresh, m1), []);
  assert.equal(m1.calls, 0);

  const bank = memoryStore({ orders: [pendingOrder({ paymentMethod: "manualBankTransfer" })] });
  const m2 = readMoyasar(found({ id: PAY }));
  assert.deepEqual(await sweep(bank, m2), []);
  assert.equal(m2.calls, 0);

  const prod = memoryStore({ checkouts: [checkout({ returnPaymentId: PAY })], orders: [pendingOrder()] });
  const m3 = readMoyasar(found({ id: PAY }));
  assert.deepEqual(await sweep(prod, m3, { ...refundEnv, FIREBASE_PROJECT_ID: "melz-restaurant" }), []);
  assert.equal(m3.calls, 0);
  assert.equal(prod.s.orders.get(CHK).paymentStatus, "pending");
});

test("الفحص الدوري: دفع وأغلق المتصفح ولم يصل الإشعار، فيُعثر على دفعته برقم الجلسة ويُنشأ الطلب مدفوعاً", async () => {
  const old = new Date(NOW.getTime() - 3 * 60_000).toISOString();
  const store = memoryStore({ checkouts: [checkout({ createdAt: old })] });
  const moyasar = readMoyasar(found({ id: PAY }), { ok: true, body: { payments: [payment({ id: "pay_failed_000", status: "failed" }), payment({ id: PAY })] } });
  const res = await sweep(store, moyasar);
  assert.deepEqual(res, [[CHK, "found-paid"]]);
  const order = store.s.orders.get(CHK);
  assert.equal(order.paymentStatus, "paid");
  assert.equal(order.paymentId, PAY);
  assert.equal(order.paymentConfirmedBy, "recheck");
  // الجلسة صارت ordered فلا يُبحث عنها ثانية
  await sweep(store, moyasar);
  assert.equal(moyasar.lists, 1);
  assert.equal(store.s.checkouts.get(CHK).open, false);
  assert.equal(order.paymentOpen, false);
  assert.equal(store.s.created, 1);
});

test("الفحص الدوري للجلسات: لا طلب من دفعة غير مطابقة أو فاشلة، ولا بحث قبل دقيقة أو بلا مفتاح", async () => {
  const old = new Date(NOW.getTime() - 3 * 60_000).toISOString();
  const wrong = memoryStore({ checkouts: [checkout({ createdAt: old })] });
  await sweep(wrong, readMoyasar(found(), { ok: true, body: { payments: [payment({ id: PAY, amount: 100 })] } }));
  assert.equal(wrong.s.orders.size, 0);
  assert.equal(wrong.s.checkouts.get(CHK).state, "mismatch");

  const failed = memoryStore({ checkouts: [checkout({ createdAt: old })] });
  await sweep(failed, readMoyasar(found(), { ok: true, body: { payments: [payment({ id: PAY, status: "failed" })] } }));
  assert.equal(failed.s.orders.size, 0);

  const fresh = memoryStore({ checkouts: [checkout({ createdAt: new Date(NOW.getTime() - 10_000).toISOString() })] });
  const m1 = readMoyasar(found());
  await sweep(fresh, m1);
  assert.equal(m1.lists, 0);

  const noKey = memoryStore({ checkouts: [checkout({ createdAt: old })] });
  const m2 = readMoyasar(found());
  await sweep(noKey, m2, env);
  assert.equal(m2.lists, 0);
});

// ─── PAY-005: الفحص الدوري لا يقرأ إلا ما يتابعه ────────────────────────────

const minutesAgo = (m, from = NOW) => new Date(from.getTime() - m * 60_000);
const PAST_HOUR = new Date("2026-12-08T12:01:00Z"); // دقيقة ليست دورة الـ10 دقائق

test("PAY-005: مئات الطلبات النقدية المعلّقة لا تحجب طلباً إلكترونياً", async () => {
  const cash = Array.from({ length: 400 }, (_, i) =>
    pendingOrder({ id: `cash_${i}`, paymentMethod: "cashOnDelivery", paymentOpen: undefined, createdAt: minutesAgo(5) }));
  const store = memoryStore({ checkouts: [checkout({ returnPaymentId: PAY })], orders: [...cash, pendingOrder()] });
  assert.equal((await store.listPendingOrders()).length, 1);
  assert.deepEqual(await sweep(store, readMoyasar(found({ id: PAY }))), [[CHK, "paid"]]);
});

test("PAY-005: العلامة تُفتح للطلب المعلّق وحده، وتُغلق بالتأكيد", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  await processReturn({ uid: "uid-1", checkoutId: CHK, status: "paid" }, { env, store, now: NOW });
  assert.equal(store.s.orders.get(CHK).paymentStatus, "pending");
  assert.equal(store.s.orders.get(CHK).paymentOpen, true);
  await run(event(), store);
  assert.equal(store.s.orders.get(CHK).paymentStatus, "paid");
  assert.equal(store.s.orders.get(CHK).paymentOpen, false);
  assert.equal(store.s.checkouts.get(CHK).open, false);

  const direct = memoryStore({ checkouts: [checkout()] });
  await run(event(), direct);
  assert.equal(direct.s.orders.get(CHK).paymentOpen, false);
});

test("PAY-005: عدد الاتصالات بميسر محدود في الدورة، والدور يصل لكل الطلبات", async () => {
  const ids = Array.from({ length: 25 }, (_, i) => `chk_many_00000000${String(i).padStart(2, "0")}`);
  const store = memoryStore({
    checkouts: ids.map((id) => checkout({ id, state: "ordered", open: false, returnPaymentId: PAY })),
    orders: ids.map((id, i) => pendingOrder({ id, checkoutId: id, createdAt: minutesAgo(2 + i * 0.5) })),
  });
  const seen = new Set();
  const getCheckout = store.getCheckout;
  store.getCheckout = async (id) => { seen.add(id); return getCheckout(id); };
  for (let t = 0; t < 12; t++) {
    const m = readMoyasar({ ok: false, definitive: false, error: "timeout" });
    await sweep(store, m, refundEnv, new Date(NOW.getTime() + t * 60_000));
    assert.ok(m.calls + m.searches + m.lists <= MAX_ORDERS_PER_SWEEP, "تجاوز سقف الدورة");
  }
  assert.equal(seen.size, ids.length);
});

test("PAY-005: جلسات كثيرة تُفحص بقراءة واحدة لقائمة الدفعات", async () => {
  const many = Array.from({ length: 80 }, (_, i) => checkout({ id: `chk_open_00000000${String(i).padStart(2, "0")}`, createdAt: minutesAgo(5) }));
  const store = memoryStore({ checkouts: [...many, checkout({ createdAt: minutesAgo(5) })] });
  const m = readMoyasar(found(), { ok: true, body: { payments: [payment({ id: PAY, created_at: minutesAgo(4).toISOString() })], meta: { next_page: null } } });
  assert.deepEqual(await sweep(store, m, refundEnv, PAST_HOUR), [[CHK, "found-paid"]]);
  assert.equal(m.lists, 1);
  assert.equal(m.searches, 0);
});

test("PAY-005: الصفحات تُقرأ حتى ما قبل أقدم جلسة ثم يتوقف، وتعذّر القراءة لا يغيّر شيئاً", async () => {
  const pages = {
    1: { payments: [payment({ id: "pay_other_1", metadata: {}, created_at: minutesAgo(2).toISOString() })], meta: { next_page: 2 } },
    2: { payments: [payment({ id: PAY, created_at: minutesAgo(9).toISOString() })], meta: { next_page: 3 } },
  };
  const store = memoryStore({ checkouts: [checkout({ createdAt: minutesAgo(10) })] });
  const m = readMoyasar(found(), (page) => ({ ok: true, body: pages[page] }));
  assert.deepEqual(await sweep(store, m, refundEnv, PAST_HOUR), [[CHK, "found-paid"]]);
  assert.equal(m.lists, 2);

  const old = memoryStore({ checkouts: [checkout({ createdAt: minutesAgo(3) })] });
  const m2 = readMoyasar(found(), () => ({ ok: true, body: { payments: [payment({ metadata: {}, created_at: minutesAgo(60).toISOString() })], meta: { next_page: 2 } } }));
  await sweep(old, m2, refundEnv, PAST_HOUR);
  assert.equal(m2.lists, 1);

  const down = memoryStore({ checkouts: [checkout({ createdAt: minutesAgo(3) })] });
  const m3 = readMoyasar(found(), { ok: false, definitive: false, error: "timeout" });
  assert.deepEqual(await sweep(down, m3, refundEnv, PAST_HOUR), []);
  assert.equal(m3.lists, 1);
  assert.equal(down.s.checkouts.get(CHK).open, true);
});

test("PAY-005: بعد 24 ساعة تُغلق الجلسة المتروكة والطلب الملغى، ويبقى غير الملغى ظاهراً، والإشعار المتأخر مقبول", async () => {
  const day = 25 * 60;
  const store = memoryStore({
    checkouts: [checkout({ createdAt: minutesAgo(day) })],
    orders: [
      pendingOrder({ id: "o_cancelled", status: "cancelled", createdAt: minutesAgo(day) }),
      pendingOrder({ id: "o_waiting", status: "pending", createdAt: minutesAgo(day) }),
    ],
  });
  const m = readMoyasar(found());
  await sweep(store, m);
  assert.equal(m.calls + m.searches + m.lists, 0);
  assert.equal(store.s.checkouts.get(CHK).open, false);
  assert.equal(store.s.checkouts.get(CHK).state, "initiated");
  assert.equal(store.s.orders.get("o_cancelled").paymentOpen, false);
  assert.equal(store.s.orders.get("o_waiting").paymentOpen, true);
  assert.equal((await run(event(), store)).body.result, "paid");
});

// ─── سيناريوهات الأمان الإلزامية (سجل الاختبارات، القسم 3) ─────────────────

test("S-O03: الإشعار والعودة والفحص الدوري معاً بأي ترتيب: طلب واحد مدفوع", async () => {
  for (let seed = 0; seed < 40; seed++) {
    const store = memoryStore({ checkouts: [checkout({ createdAt: minutesAgo(3) })] });
    // كل قراءة وكتابة تتأخر بقدر مختلف، فيتغير ترتيب التداخل في كل جولة
    let n = seed * 7919;
    for (const key of Object.keys(store)) {
      if (typeof store[key] !== "function") continue;
      const original = store[key];
      store[key] = async (...args) => {
        n = (n * 1103515245 + 12345) % 2147483648;
        for (let i = 0; i < n % 7; i++) await null;
        return original(...args);
      };
    }
    const moyasar = readMoyasar(found({ id: PAY }), { ok: true, body: { payments: [payment({ id: PAY })] } });
    await Promise.all([
      processWebhook(event({ data: payment({ id: PAY }) }), { env: refundEnv, store, now: NOW }),
      verifiedReturn(store, moyasar),
      sweep(store, moyasar),
    ]);
    const order = store.s.orders.get(CHK);
    assert.equal(store.s.created, 1);
    assert.equal(order.paymentStatus, "paid");
    assert.equal(order.paymentId, PAY);
    assert.equal(order.paymentOpen, false);
    assert.equal(store.s.checkouts.get(CHK).duplicatePaymentIds, undefined);
  }
});

test("S-F04: من هجر صفحة الدفع لا ينشأ له طلب أبداً", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  for (const m of [2, 10, 31, 60 * 12, 60 * 25]) {
    await sweep(store, readMoyasar(found()), refundEnv, new Date(NOW.getTime() + m * 60_000));
  }
  assert.equal(store.s.orders.size, 0);
  assert.equal(store.s.checkouts.get(CHK).open, false);
});

test("S-S07: ما يُدفع له هو الطلب المحفوظ عند بدء الدفع، وأي مبلغ غيره يُرفض", async () => {
  const store = memoryStore({ checkouts: [checkout()] });
  // غيّر العميل سلته بعد بدء الدفع ودفع مبلغها الجديد بالجلسة القديمة
  const cheaper = await processWebhook(event({ data: payment({ amount: 3000 }) }), { env, store, now: NOW });
  assert.equal(cheaper.body.result, "mismatch");
  assert.equal(store.s.orders.size, 0);

  const same = memoryStore({ checkouts: [checkout()] });
  await run(event(), same);
  assert.equal(same.s.orders.get(CHK).total, 57.5);
  assert.equal(same.s.orders.get(CHK).paidAmount, 57.5);
});
