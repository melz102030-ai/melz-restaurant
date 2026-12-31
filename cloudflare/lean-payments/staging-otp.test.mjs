// النسخة التجريبية تقبل رمزاً ثابتاً بلا رسائل حقيقية، ولا يمكن أن يعمل ذلك على الإنتاج.
// كل الخدمات الخارجية محاكاة: أي اتصال بـ Authentica هنا يُعدّ فشلاً.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker, { stagingOtp } from "./worker.js";
import { fakeFirestore } from "./fake-firestore.mjs";

let authenticaCalls = 0;
let fs;

globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  const fake = await fs.handle(u, init);
  if (fake) return fake;
  if (u.includes("authentica")) {
    authenticaCalls++;
    return new Response(JSON.stringify({ success: true, status: true }), { status: 200 });
  }
  throw new Error(`اتصال غير متوقع في الاختبار: ${u}`);
};

function fakeKv() {
  const store = new Map();
  return {
    async get(key) { return store.has(key) ? JSON.parse(store.get(key)) : null; },
    async put(key, value) { store.set(key, value); },
    async delete(key) { store.delete(key); },
  };
}

beforeEach(() => {
  authenticaCalls = 0;
  fs = fakeFirestore();
});

const send = (env, phone) =>
  worker.fetch(
    new Request("https://worker.test/otp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.9" },
      body: JSON.stringify({ phone }),
    }),
    env,
  );

test("يعمل فقط في مشروع ينتهي بـ -staging ومع رمز مضبوط", () => {
  assert.equal(stagingOtp({ STAGING_FIXED_OTP: "123456", FIREBASE_PROJECT_ID: "melz-staging" }), "123456");
  assert.equal(stagingOtp({ STAGING_FIXED_OTP: "123456", FIREBASE_PROJECT_ID: "melz-restaurant" }), null);
  assert.equal(stagingOtp({ STAGING_FIXED_OTP: "123456", FIREBASE_PROJECT_ID: "kababjik" }), null);
  assert.equal(stagingOtp({ STAGING_FIXED_OTP: "123456", FIREBASE_PROJECT_ID: "melz-staging-x" }), null);
  assert.equal(stagingOtp({ FIREBASE_PROJECT_ID: "melz-staging" }), null);
  assert.equal(stagingOtp({ STAGING_FIXED_OTP: "abc", FIREBASE_PROJECT_ID: "melz-staging" }), null);
});

test("في النسخة التجريبية: الإرسال ينجح بلا اتصال بخدمة الرسائل", async () => {
  const env = {
    STAGING_FIXED_OTP: "123456", FIREBASE_PROJECT_ID: "melz-staging", OTP_RATE: fakeKv(), FIRESTORE_EMULATOR_ORIGIN: "http://fs.test",
  };
  const res = await send(env, "0533333333");
  assert.equal(res.status, 200);
  assert.equal(authenticaCalls, 0);
});

test("في الإنتاج بلا مفتاح Authentica: الرمز الثابت لا يفعّل شيئاً", async () => {
  const env = { STAGING_FIXED_OTP: "123456", FIREBASE_PROJECT_ID: "melz-restaurant", OTP_RATE: fakeKv() };
  const res = await send(env, "0533333333");
  assert.equal(res.status, 503);
  assert.equal(authenticaCalls, 0);
});

test("في الإنتاج بمفتاح Authentica: الإرسال يمر عبر الخدمة الحقيقية رغم وجود المتغير", async () => {
  const env = {
    AUTHENTICA_KEY: "k",
    STAGING_FIXED_OTP: "123456",
    FIREBASE_PROJECT_ID: "melz-restaurant",
    OTP_RATE: fakeKv(),
    FIRESTORE_EMULATOR_ORIGIN: "http://fs.test",
  };
  const res = await send(env, "0533333333");
  assert.equal(res.status, 200);
  assert.equal(authenticaCalls, 1);
});
