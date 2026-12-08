// اختبار SEC-010 على محاكي Firestore: حد 3 طلبات مفتوحة لكل عميل في الوقت نفسه.
// كل الكتابة على المحاكي المحلي فقط. يعمل داخل: firebase emulators:exec --only firestore
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { DOCS, order, ordersOf, seedMenu } from "./order-helpers.mjs";

const OWNER = { Authorization: "Bearer owner", "Content-Type": "application/json" };

async function setStatus(orderId, status) {
  const res = await fetch(`${DOCS}/orders/${orderId}?updateMask.fieldPaths=status`, {
    method: "PATCH",
    headers: OWNER,
    body: JSON.stringify({ fields: { status: { stringValue: status } } }),
  });
  if (!res.ok) throw new Error(`status ${orderId}: ${res.status}`);
}

const key = (n) => `limit-test-key-000000${n}`;

before(() => seedMenu(["c_966500000301", "c_966500000302", "c_966500000303"]));

test("SEC-010: الطلب الرابع المفتوح يُرفض برسالة، ويُقبل بعد تسليم أحدها", async () => {
  const ids = [];
  for (let i = 0; i < 3; i++) {
    const res = await order("c_966500000301", { idempotencyKey: key(i) });
    assert.equal(res.status, 200, `الطلب ${i + 1}`);
    ids.push((await res.json()).orderId);
  }
  const fourth = await order("c_966500000301", { idempotencyKey: key(3) });
  assert.equal(fourth.status, 429);
  const body = await fourth.json();
  assert.equal(body.error, "too-many-open-orders");
  assert.match(body.message, /3 طلبات/);
  assert.equal((await ordersOf("c_966500000301")).length, 3, "لم يُحفظ الطلب المرفوض");

  await setStatus(ids[0], "delivered");
  assert.equal((await order("c_966500000301", { idempotencyKey: key(3) })).status, 200);
});

test("SEC-010: الطلب الملغى لا يُحسب، والطلبات الجارية بكل مراحلها تُحسب", async () => {
  const ids = [];
  for (let i = 0; i < 3; i++) ids.push((await (await order("c_966500000302", { idempotencyKey: key(i) })).json()).orderId);
  await setStatus(ids[0], "preparing");
  await setStatus(ids[1], "ready");
  assert.equal((await order("c_966500000302", { idempotencyKey: key(3) })).status, 429);
  await setStatus(ids[2], "cancelled");
  assert.equal((await order("c_966500000302", { idempotencyKey: key(3) })).status, 200);
});

test("SEC-010: إعادة إرسال طلب محفوظ تُرجعه حتى عند بلوغ الحد", async () => {
  let last;
  for (let i = 0; i < 3; i++) last = await (await order("c_966500000303", { idempotencyKey: key(i) })).json();
  const retry = await order("c_966500000303", { idempotencyKey: key(2) });
  assert.equal(retry.status, 200);
  assert.equal((await retry.json()).orderId, last.orderId);
});
