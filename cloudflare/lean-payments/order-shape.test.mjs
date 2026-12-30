// الطلب الضخم يُرفض قبل أي قراءة من قاعدة البيانات، في الطلب النقدي وجلسة الدفع.
// كل اتصال هنا يُعدّ قراءة، فلا خدمة حقيقية.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";
import { checkRequestShape, OrderRejected } from "./pricing.js";

let calls = 0;
globalThis.fetch = async () => {
  calls++;
  return new Response("{}", { status: 500 });
};
beforeEach(() => {
  calls = 0;
});

const token = () => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${b64({ alg: "none" })}.${b64({ user_id: "c_966500000000", sub: "c_966500000000", firebase: { sign_in_provider: "custom" } })}.`;
};
const env = { FIREBASE_PROJECT_ID: "melz-staging", ONLINE_PAYMENTS: "test", FIRESTORE_EMULATOR_ORIGIN: "http://fs.test" };
const post = (path, body) => worker.fetch(new Request(`https://worker.test${path}`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
  body: JSON.stringify(body),
}), env);

const line = (i) => ({ itemId: `item${i}`, quantity: 1 });
const BIG = [
  { items: Array.from({ length: 51 }, (_, i) => line(i)) },
  { items: Array.from({ length: 30 }, (_, i) => line(i)), combos: Array.from({ length: 21 }, (_, i) => ({ comboId: `c${i}`, quantity: 1 })) },
  { items: [{ ...line(1), options: Array.from({ length: 21 }, (_, i) => ({ groupId: `g${i}`, selectedIds: ["a"] })) }] },
  { items: [{ ...line(1), options: [{ groupId: "g", selectedIds: Array.from({ length: 51 }, (_, i) => `o${i}`) }] }] },
  { items: [{ itemId: "x".repeat(200), quantity: 1 }] },
];

test("/orders: الطلب الضخم يُرفض بلا أي قراءة", async () => {
  for (const body of BIG) {
    const res = await post("/orders", body);
    assert.equal(res.status, 400, JSON.stringify(body).slice(0, 60));
  }
  assert.equal(calls, 0);
});

test("/checkouts: الطلب الضخم يُرفض بلا أي قراءة", async () => {
  for (const body of BIG) {
    const res = await post("/checkouts", { ...body, paymentMethod: "mada" });
    assert.equal(res.status, 400);
  }
  assert.equal(calls, 0);
});

test("حدود الحجم لا ترفض طلباً عادياً", () => {
  assert.doesNotThrow(() => checkRequestShape({ items: Array.from({ length: 50 }, (_, i) => line(i)) }));
  assert.doesNotThrow(() => checkRequestShape({
    items: [{ ...line(1), comboId: "c1", options: [{ groupId: "g", selectedIds: ["a", "b*3"] }] }],
    combos: [{ comboId: "c2", optionItemId: "m1", quantity: 2 }],
  }));
  assert.doesNotThrow(() => checkRequestShape({}));
  assert.doesNotThrow(() => checkRequestShape(null));
  assert.throws(() => checkRequestShape(BIG[0]), (e) => e instanceof OrderRejected && e.code === "too-many-lines");
});
