// اختبار SEC-009 على محاكي Firestore: خادم الطلبات نفسه، ومفتاح منع تكرار الطلب.
// كل الكتابة على المحاكي المحلي فقط. يعمل داخل: firebase emulators:exec --only firestore
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { order, ordersOf, seedMenu, setPrice } from "./order-helpers.mjs";

const KEY = "0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0";

before(() => seedMenu(["c_a", "c_b", "c_c", "c_d", "c_e"]));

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
  await setPrice(9);
  try {
    const retry = await order("c_c", { idempotencyKey: KEY });
    assert.equal(retry.status, 200);
    assert.equal((await retry.json()).orderId, first.orderId);
  } finally {
    await setPrice(8);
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
