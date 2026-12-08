// اختبار تكامل لـ SEC-001 على الخادم نفسه: محاولات تخمين الرمز على المسارات الثلاثة.
// Authentica محاكاة بالكامل، فلا اتصال بأي خدمة حقيقية.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";
import { OTP_MAX_FAILURES } from "./otp-guard.js";

let authenticaCalls = 0;
let authenticaStatus = 200;

globalThis.fetch = async (url) => {
  if (String(url).includes("authentica.sa") && String(url).includes("verify-otp")) {
    authenticaCalls++;
    return new Response(JSON.stringify({ status: false }), { status: authenticaStatus });
  }
  throw new Error(`اتصال غير متوقع في الاختبار: ${url}`);
};

function fakeKv() {
  const store = new Map();
  return {
    store,
    async get(key) { return store.has(key) ? JSON.parse(store.get(key)) : null; },
    async put(key, value) { store.set(key, value); },
    async delete(key) { store.delete(key); },
  };
}

let env;
beforeEach(() => {
  authenticaCalls = 0;
  authenticaStatus = 200;
  env = { AUTHENTICA_KEY: "test-key", OTP_RATE: fakeKv(), FIREBASE_PROJECT_ID: "test" };
});

const call = (path, body) =>
  worker.fetch(
    new Request(`https://worker.test${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
    env
  );

const ROUTES = {
  "/otp/verify": (phone, otp) => ({ phone, otp }),
  "/staff/reset-password-otp": (phone, otp) => ({ phone, otp, newPassword: "new-pass-123" }),
  "/customer/login-otp": (phone, otp) => ({ phone, otp, idToken: "x" }),
};

for (const [path, body] of Object.entries(ROUTES)) {
  test(`${path}: بعد ${OTP_MAX_FAILURES} محاولات خاطئة يُقفل الرقم ولا يُسأل Authentica`, async () => {
    for (let i = 0; i < OTP_MAX_FAILURES; i++) {
      await call(path, body("0500000000", String(1000 + i)));
    }
    const res = await call(path, body("0500000000", "9999"));
    assert.equal(res.status, 429);
    assert.equal((await res.json()).error, "otp-locked");
    assert.equal(authenticaCalls, OTP_MAX_FAILURES, "لا سؤال لـ Authentica بعد القفل");
  });
}

test("تغيير صيغة الرقم لا يتجاوز العدّاد", async () => {
  const variants = ["0500000000", "+966500000000", "966500000000", "00966500000000", "500000000"];
  for (let i = 0; i < OTP_MAX_FAILURES; i++) {
    await call("/otp/verify", { phone: variants[i % variants.length], otp: String(2000 + i) });
  }
  const res = await call("/otp/verify", { phone: "+966 50 000 0000", otp: "1234" });
  assert.equal(res.status, 429);
});

test("رفض Authentica لمفتاحنا لا يُعدّ خطأً على المستخدم", async () => {
  authenticaStatus = 401;
  const res = await call("/otp/verify", { phone: "0500000000", otp: "1234" });
  assert.equal(res.status, 503);
  assert.equal(env.OTP_RATE.store.size, 0);
});
