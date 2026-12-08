// SEC-006: مسارات لين أُزيلت من الخادم. لا مسار يفتح دفعاً عند لين، ولا ويبهوك
// يكتب حالة الدفع، ولا فحص /health العام، وأي مسار غير معروف يُرفض.
// أي اتصال خارجي يُفشل الاختبار، فالمسار المحذوف لا يصل لين ولا Firebase.
import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

let outbound = [];
globalThis.fetch = async (url) => {
  outbound.push(String(url));
  throw new Error(`اتصال غير متوقع في الاختبار: ${url}`);
};

const env = {
  FIREBASE_PROJECT_ID: "test",
  LEAN_APP_TOKEN: "x",
  LEAN_CLIENT_SECRET: "x",
  LEAN_WEBHOOK_SECRET: "x",
};

const call = (path, method = "POST", body = {}) =>
  worker.fetch(
    new Request(`https://worker.test${path}`, {
      method,
      headers: { "Content-Type": "application/json", Authorization: "Bearer a.eyJ1c2VyX2lkIjoidTEifQ.b" },
      body: method === "GET" ? undefined : JSON.stringify(body),
    }),
    env
  );

test("SEC-006: المسار الافتراضي لا يفتح دفعاً عند لين", async () => {
  outbound = [];
  const res = await call("/", "POST", { orderId: "o1" });
  assert.equal(res.status, 404);
  assert.deepEqual(outbound, []);
});

test("SEC-006: مسار ويبهوك لين محذوف ولا يكتب حالة الدفع", async () => {
  outbound = [];
  const res = await call("/webhook", "POST", { payment_intent_id: "pi_1" });
  assert.equal(res.status, 404);
  assert.deepEqual(outbound, []);
});

test("SEC-006: فحص /health العام محذوف", async () => {
  outbound = [];
  const res = await call("/health", "GET");
  assert.equal(res.status, 405);
  const post = await call("/health", "POST");
  assert.equal(post.status, 404);
  assert.deepEqual(outbound, []);
});

test("SEC-006: أي مسار غير معروف يُرفض", async () => {
  outbound = [];
  const res = await call("/anything-else", "POST", { orderId: "o1" });
  assert.equal(res.status, 404);
  assert.deepEqual(outbound, []);
});
