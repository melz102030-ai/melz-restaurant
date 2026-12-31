// استعادة كلمة مرور الموظف على خطوتين: تحقق الرمز أولاً، ثم التغيير بتصريح لمرة واحدة.
// Authentica وFirebase محاكاة بالكامل، فلا اتصال بأي خدمة حقيقية.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";
import { OTP_MAX_FAILURES } from "./otp-guard.js";
import { fakeFirestore } from "./fake-firestore.mjs";

const STAFF = "+966511111111";
const GOOD = "4321";
let updates = [];
let fs;

globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  const fake = await fs.handle(u, init);
  if (fake) return fake;
  if (u.includes("authentica.sa") && u.includes("verify-otp")) {
    const { otp } = JSON.parse(init.body);
    return new Response(JSON.stringify({ status: otp === GOOD }), { status: 200 });
  }
  if (u.includes("accounts:lookup")) {
    const emails = JSON.parse(init.body).email;
    const uid = emails.includes(`${STAFF}@meals.local`) ? "staff1" : null;
    return new Response(JSON.stringify(uid ? { users: [{ localId: uid }] } : {}), { status: 200 });
  }
  if (u.includes("accounts:update")) {
    updates.push(JSON.parse(init.body));
    return new Response("{}", { status: 200 });
  }
  if (u.startsWith("http://fs.test")) {
    if (!u.endsWith("/users/staff1")) return new Response("{}", { status: 404 });
    return new Response(JSON.stringify({ fields: { role: { stringValue: "driver" } } }), { status: 200 });
  }
  throw new Error(`اتصال غير متوقع في الاختبار: ${u}`);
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
  updates = [];
  fs = fakeFirestore();
  env = {
    AUTHENTICA_KEY: "test-key",
    OTP_RATE: fakeKv(),
    FIREBASE_PROJECT_ID: "test",
    FIRESTORE_EMULATOR_ORIGIN: "http://fs.test",
  };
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

const verify = (otp, phone = "0511111111") => call("/staff/verify-reset-otp", { phone, otp });
const reset = (resetToken, phone = "0511111111") =>
  call("/staff/reset-password-otp", { phone, resetToken, newPassword: "new-pass-123" });

test("رمز خاطئ يُرفض فوراً بلا تصريح", async () => {
  const res = await verify("9999");
  assert.equal(res.status, 401);
  assert.equal((await res.json()).resetToken, undefined);
});

test("رمز صحيح يعطي تصريحاً، والتصريح يغيّر كلمة المرور مرة واحدة فقط", async () => {
  const res = await verify(GOOD);
  assert.equal(res.status, 200);
  const { resetToken } = await res.json();
  assert.match(resetToken, /^[0-9a-f]{64}$/);

  assert.equal((await reset(resetToken)).status, 200);
  assert.equal(updates.length, 1);
  assert.equal(updates[0].localId, "staff1");

  assert.equal((await reset(resetToken)).status, 401, "التصريح لا يُستخدم مرتين");
  assert.equal(updates.length, 1);
});

test("تصريح مزيف أو لرقم آخر يُرفض بلا تغيير", async () => {
  assert.equal((await reset("a".repeat(64))).status, 401);
  const { resetToken } = await (await verify(GOOD)).json();
  assert.equal((await reset(resetToken, "0522222222")).status, 401);
  assert.equal(updates.length, 0);
});

test("القفل بعد الأخطاء يشمل خطوة التحقق الجديدة", async () => {
  for (let i = 0; i < OTP_MAX_FAILURES; i++) await verify(String(1000 + i));
  const res = await verify(GOOD);
  assert.equal(res.status, 429);
  assert.equal((await res.json()).error, "otp-locked");
});
