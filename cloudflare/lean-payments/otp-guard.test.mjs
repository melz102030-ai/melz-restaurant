import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkOtpLock,
  recordOtpResult,
  OTP_MAX_FAILURES,
  OTP_DAILY_MAX_FAILURES,
  OTP_LOCK_SECONDS,
  otpLockedMessage,
} from "./otp-guard.js";

// تخزين وهمي بنفس واجهة Cloudflare KV المستخدمة
function fakeKv() {
  const store = new Map();
  return {
    store,
    async get(key) {
      return store.has(key) ? JSON.parse(store.get(key)) : null;
    },
    async put(key, value) {
      store.set(key, value);
    },
    async delete(key) {
      store.delete(key);
    },
  };
}

const PHONE = "+966500000000";
const MIN = 60 * 1000;

// محاولة كاملة كما يفعلها الخادم: فحص القفل ثم التحقق ثم التسجيل
async function attempt(kv, ok, now) {
  const lock = await checkOtpLock(kv, PHONE, now);
  if (lock.locked) return "locked";
  await recordOtpResult(kv, PHONE, ok, lock.record, now);
  return ok ? "ok" : "wrong";
}

test("القفل بعد الحد من المحاولات الخاطئة، فلا يُسأل مزود الرمز بعدها", async () => {
  const kv = fakeKv();
  const t = 1_000_000;
  for (let i = 0; i < OTP_MAX_FAILURES; i++) {
    assert.equal(await attempt(kv, false, t + i), "wrong");
  }
  assert.equal(await attempt(kv, true, t + 10), "locked");
  const lock = await checkOtpLock(kv, PHONE, t + 10);
  assert.ok(lock.retryAfter > OTP_LOCK_SECONDS - 5 && lock.retryAfter <= OTP_LOCK_SECONDS);
});

test("القفل ينتهي بعد مدته، والرمز الصحيح يمسح العدّاد", async () => {
  const kv = fakeKv();
  const t = 1_000_000;
  for (let i = 0; i < OTP_MAX_FAILURES; i++) await attempt(kv, false, t);
  assert.equal(await attempt(kv, true, t + 16 * MIN), "ok");
  assert.equal(kv.store.size, 0);
});

test("محاولات خاطئة أقل من الحد ثم الصحيح: لا قفل", async () => {
  const kv = fakeKv();
  for (let i = 0; i < OTP_MAX_FAILURES - 1; i++) await attempt(kv, false, 1);
  assert.equal(await attempt(kv, true, 2), "ok");
});

test("الحد اليومي: بعد انتهاء الأقفال القصيرة يُقفل الرقم لبقية اليوم", async () => {
  const kv = fakeKv();
  let t = 1_000_000;
  let wrong = 0;
  while (wrong < OTP_DAILY_MAX_FAILURES) {
    const r = await attempt(kv, false, t);
    if (r === "wrong") wrong++;
    t += 16 * MIN; // ينتظر انتهاء كل قفل قصير
  }
  const lock = await checkOtpLock(kv, PHONE, t);
  assert.equal(lock.locked, true);
  assert.ok(lock.retryAfter > OTP_LOCK_SECONDS, "القفل اليومي أطول من القصير");
  // بعد يوم كامل من أول خطأ يعود الرقم متاحاً
  assert.equal(await attempt(kv, true, 1_000_000 + 24 * 60 * MIN + 1), "ok");
});

test("تعذّر التخزين يُعامَل كقفل، لا كسماح", async () => {
  assert.equal((await checkOtpLock(undefined, PHONE)).locked, true);
  const broken = { get: async () => { throw new Error("kv down"); } };
  assert.equal((await checkOtpLock(broken, PHONE)).locked, true);
});

test("رسالة القفل بالدقائق، ولليوم الكامل رسالة الغد", () => {
  assert.equal(otpLockedMessage(15 * 60), "محاولات خاطئة كثيرة، حاول مجدداً بعد 15 دقيقة");
  assert.equal(otpLockedMessage(5 * 60 * 60), "محاولات خاطئة كثيرة لهذا الرقم، حاول مجدداً غداً");
});
