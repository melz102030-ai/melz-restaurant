// الدفع الإلكتروني (المرحلة 2) على محاكي Firestore: خادم الطلبات نفسه بقاعدة بيانات حقيقية
// محلية. يتحقق من ربط payments.js بـ Firestore (الإنشاء بشرط، والتعديل الجزئي، والطلب بمعرّف
// الجلسة). يعمل داخل: firebase emulators:exec --only firestore. لا اتصال بميسر إطلاقاً.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import worker from "../cloudflare/lean-payments/worker.js";
import { DOCS, PROJECT, ordersOf, put, seedMenu, tokenFor } from "./order-helpers.mjs";

const SECRET = "emulator-webhook-secret-0123";
const env = {
  FIREBASE_PROJECT_ID: PROJECT,
  FIRESTORE_EMULATOR_ORIGIN: "http://127.0.0.1:8080",
  ONLINE_PAYMENTS: "test",
  MOYASAR_WEBHOOK_SECRET: SECRET,
};
const OWNER = { Authorization: "Bearer owner" };

const call = (path, body, uid) =>
  worker.fetch(
    new Request(`https://worker.test${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(uid ? { Authorization: `Bearer ${tokenFor(uid)}` } : {}) },
      body: JSON.stringify(body),
    }),
    env,
  );

const checkoutFor = (uid, method = "mada") =>
  call("/checkouts", {
    items: [{ itemId: "plain", quantity: 1, options: [] }],
    combos: [],
    orderType: "pickup",
    paymentMethod: method,
    expectedTotal: 8,
  }, uid);

const webhook = (checkoutId, over = {}, data = {}) =>
  call("/payments/moyasar/webhook", {
    id: `evt_${checkoutId}_${over.type ?? "paid"}_${data.amount ?? 800}`,
    type: "payment_paid",
    live: false,
    secret_token: SECRET,
    data: {
      id: `pay_${checkoutId}`,
      status: "paid",
      amount: 800,
      currency: "SAR",
      source: { type: "creditcard", company: "mada" },
      metadata: { checkout_id: checkoutId, project: PROJECT },
      ...data,
    },
    ...over,
  });

async function getDoc(path) {
  const res = await fetch(`${DOCS}/${path}`, { headers: OWNER });
  if (res.status === 404) return null;
  return res.json();
}
const field = (doc, name) => {
  const v = doc?.fields?.[name];
  return v ? Object.values(v)[0] : undefined;
};

before(async () => {
  await seedMenu(["c_966500000101", "c_966500000102", "c_966500000103", "c_966500000104", "c_966500000105"]);
  await put("settings/restaurant", {
    isOpen: true, allowOrders: true, openTime: "", closeTime: "", minOrderAmount: 1,
    deliveryFee: 10, deliveryEnabled: false, useDeliveryZones: false, cashPaymentPolicy: "both",
    bankTransferEnabled: false, onlinePaymentEnabled: true,
  });
});

test("جلسة الدفع لا تنشئ طلباً، والإشعار المطابق ينشئه مدفوعاً برقم تسلسلي", async () => {
  const res = await checkoutFor("c_966500000101");
  assert.equal(res.status, 200);
  const { checkoutId, amountHalalas } = await res.json();
  assert.equal(amountHalalas, 800);
  assert.deepEqual(await ordersOf("c_966500000101"), []);

  const hook = await webhook(checkoutId);
  assert.equal(hook.status, 200);
  assert.equal((await hook.json()).result, "paid");
  assert.deepEqual(await ordersOf("c_966500000101"), [checkoutId]);
  const order = await getDoc(`orders/${checkoutId}`);
  assert.equal(field(order, "paymentStatus"), "paid");
  assert.equal(field(order, "paymentMethod"), "mada");
  assert.equal(field(order, "status"), "pending");
  assert.ok(Number(field(order, "orderNumber")) >= 1448);
  assert.equal(field(await getDoc(`checkouts/${checkoutId}`), "state"), "ordered");

  // تكرار الإشعار لا ينشئ طلباً ثانياً
  assert.equal((await (await webhook(checkoutId)).json()).duplicate, true);
  assert.deepEqual(await ordersOf("c_966500000101"), [checkoutId]);
});

test("مبلغ غير مطابق: لا طلب", async () => {
  const { checkoutId } = await (await checkoutFor("c_966500000102")).json();
  const hook = await webhook(checkoutId, {}, { amount: 100 });
  assert.equal((await hook.json()).result, "mismatch");
  assert.deepEqual(await ordersOf("c_966500000102"), []);
  assert.equal(field(await getDoc(`checkouts/${checkoutId}`), "state"), "mismatch");
});

test("العودة قبل الإشعار: طلب بانتظار التأكيد، ثم يصبح مدفوعاً بالإشعار", async () => {
  const { checkoutId } = await (await checkoutFor("c_966500000103", "applePay")).json();
  const back = await call("/checkouts/return", { checkoutId, status: "paid" }, "c_966500000103");
  assert.equal(back.status, 200);
  assert.equal((await back.json()).paymentStatus, "pending");
  assert.equal(field(await getDoc(`orders/${checkoutId}`), "paymentStatus"), "pending");

  const hook = await webhook(checkoutId, {}, { source: { type: "applepay", company: "mada" } });
  assert.equal((await hook.json()).result, "paid");
  assert.equal(field(await getDoc(`orders/${checkoutId}`), "paymentStatus"), "paid");
  assert.deepEqual(await ordersOf("c_966500000103"), [checkoutId]);
});

test("عميل آخر لا يستطيع العودة بجلسة غيره", async () => {
  const { checkoutId } = await (await checkoutFor("c_966500000104")).json();
  const back = await call("/checkouts/return", { checkoutId, status: "paid" }, "c_966500000105");
  assert.equal(back.status, 404);
  assert.deepEqual(await ordersOf("c_966500000104"), []);
});

test("مفتاح الإيقاف مطفأ: لا جلسة دفع، والطلب النقدي يعمل", async () => {
  await put("settings/restaurant", {
    isOpen: true, allowOrders: true, openTime: "", closeTime: "", minOrderAmount: 1,
    deliveryFee: 10, deliveryEnabled: false, useDeliveryZones: false, cashPaymentPolicy: "both",
    bankTransferEnabled: false, onlinePaymentEnabled: false,
  });
  const res = await checkoutFor("c_966500000105");
  assert.equal(res.status, 403);
  assert.equal((await res.json()).error, "online-payment-disabled");
  const cash = await call("/orders", {
    items: [{ itemId: "plain", quantity: 1, options: [] }], combos: [], orderType: "pickup",
    paymentMethod: "cash", expectedTotal: 8,
  }, "c_966500000105");
  assert.equal(cash.status, 200);
});

test("مسار الطلبات العادي لا يقبل مدى ولا Apple Pay أبداً", async () => {
  for (const paymentMethod of ["mada", "applePay"]) {
    const res = await call("/orders", {
      items: [{ itemId: "plain", quantity: 1, options: [] }], combos: [], orderType: "pickup",
      paymentMethod, expectedTotal: 8,
    }, "c_966500000105");
    assert.equal(res.status, 400);
  }
});
