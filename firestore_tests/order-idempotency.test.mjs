// اختبار SEC-009 على محاكي Firestore: خادم الطلبات نفسه، ومفتاح منع تكرار الطلب.
// كل الكتابة على المحاكي المحلي فقط. يعمل داخل: firebase emulators:exec --only firestore
import { test, before } from "node:test";
import assert from "node:assert/strict";
import worker from "../cloudflare/lean-payments/worker.js";

const PROJECT = "demo-melz";
const DOCS = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`;
const OWNER = { Authorization: "Bearer owner", "Content-Type": "application/json" };
const env = { FIREBASE_PROJECT_ID: PROJECT, FIRESTORE_EMULATOR_ORIGIN: "http://127.0.0.1:8080" };

function toFs(value) {
  if (value === null) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toFs) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toFs(v)])) } };
}

async function put(path, data) {
  const res = await fetch(`${DOCS}/${path}`, {
    method: "PATCH",
    headers: OWNER,
    body: JSON.stringify({ fields: toFs(data).mapValue.fields }),
  });
  if (!res.ok) throw new Error(`put ${path}: ${res.status} ${await res.text()}`);
}

async function ordersOf(uid) {
  const res = await fetch(`${DOCS}:runQuery`, {
    method: "POST",
    headers: OWNER,
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "orders" }],
        where: { fieldFilter: { field: { fieldPath: "customerId" }, op: "EQUAL", value: { stringValue: uid } } },
      },
    }),
  });
  return (await res.json()).filter((r) => r.document).map((r) => r.document.name.split("/").pop());
}

// توكن غير موقّع يقبله المحاكي وحده
function tokenFor(uid) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: "none", typ: "JWT" })}.${b64({
    iss: `https://securetoken.google.com/${PROJECT}`,
    aud: PROJECT,
    sub: uid,
    user_id: uid,
    iat: now,
    exp: now + 3600,
    firebase: { sign_in_provider: "custom", identities: {} },
  })}.`;
}

const order = (uid, extra = {}) =>
  worker.fetch(
    new Request("https://worker.test/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenFor(uid)}` },
      body: JSON.stringify({
        items: [{ itemId: "plain", quantity: 1, options: [] }],
        combos: [],
        orderType: "pickup",
        paymentMethod: "cash",
        expectedTotal: 8,
        ...extra,
      }),
    }),
    env
  );

const KEY = "0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0";

before(async () => {
  await put("settings/restaurant", {
    isOpen: true, allowOrders: true, openTime: "", closeTime: "", minOrderAmount: 1,
    deliveryFee: 10, deliveryEnabled: false, useDeliveryZones: false, cashPaymentPolicy: "both",
    bankTransferEnabled: false,
  });
  await put("menu_items/plain", {
    name: "صنف", categoryId: "c1", categoryName: "الأصناف", price: 8, isAvailable: true, optionGroups: [],
  });
  for (const uid of ["c_a", "c_b", "c_c", "c_d", "c_e"]) {
    await put(`users/${uid}`, { role: "customer", name: uid, phone: "0500000000", createdAt: new Date() });
  }
});

test("SEC-009: إعادة إرسال الطلب نفسه بالمفتاح نفسه تُرجع الطلب الأول ولا تنشئ ثانياً", async () => {
  const first = await order("c_a", { idempotencyKey: KEY });
  assert.equal(first.status, 200);
  const a = await first.json();
  const second = await order("c_a", { idempotencyKey: KEY });
  assert.equal(second.status, 200);
  const b = await second.json();
  assert.equal(b.orderId, a.orderId);
  assert.equal(b.orderNumber, a.orderNumber);
  assert.equal(b.total, 8);
  assert.deepEqual(await ordersOf("c_a"), [a.orderId]);
});

test("SEC-009: إرسالان متزامنان بالمفتاح نفسه ينتجان طلباً واحداً", async () => {
  const results = await Promise.all([1, 2, 3].map(() => order("c_b", { idempotencyKey: KEY })));
  const bodies = await Promise.all(results.map((r) => r.json()));
  assert.deepEqual(results.map((r) => r.status), [200, 200, 200], JSON.stringify(bodies));
  assert.equal(new Set(bodies.map((x) => x.orderId)).size, 1);
  assert.equal((await ordersOf("c_b")).length, 1);
});

test("SEC-009: تغيّر السعر بعد حفظ الطلب لا يرفض إعادة المحاولة", async () => {
  const first = await (await order("c_c", { idempotencyKey: KEY })).json();
  await put("menu_items/plain", {
    name: "صنف", categoryId: "c1", categoryName: "الأصناف", price: 9, isAvailable: true, optionGroups: [],
  });
  try {
    const retry = await order("c_c", { idempotencyKey: KEY });
    assert.equal(retry.status, 200);
    assert.equal((await retry.json()).orderId, first.orderId);
  } finally {
    await put("menu_items/plain", {
      name: "صنف", categoryId: "c1", categoryName: "الأصناف", price: 8, isAvailable: true, optionGroups: [],
    });
  }
});

test("SEC-009: مفتاح جديد طلب جديد، ومفتاح عميل آخر لا يمس طلباته", async () => {
  const a = await (await order("c_d", { idempotencyKey: KEY })).json();
  const b = await (await order("c_d", { idempotencyKey: `${KEY}-2` })).json();
  assert.notEqual(a.orderId, b.orderId);
  const other = await (await order("c_e", { idempotencyKey: KEY })).json();
  assert.ok(![a.orderId, b.orderId].includes(other.orderId));
  assert.equal((await ordersOf("c_d")).length, 2);
});

test("SEC-009: مفتاح بصيغة غير صحيحة يُرفض، والطلب بلا مفتاح يعمل كالسابق", async () => {
  assert.equal((await order("c_e", { idempotencyKey: "short" })).status, 400);
  assert.equal((await order("c_e", { idempotencyKey: 123 })).status, 400);
  const plain = await order("c_e");
  assert.equal(plain.status, 200);
});
