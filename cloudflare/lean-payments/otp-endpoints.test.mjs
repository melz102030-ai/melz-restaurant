// اختبار تكامل لـ SEC-001 على الخادم نفسه: محاولات تخمين الرمز على مسارات التحقق.
// Authentica وFirestore محاكاة بالكامل، فلا اتصال بأي خدمة حقيقية.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";
import { OTP_MAX_FAILURES, OTP_IP_VERIFY_FAILS_PER_HOUR } from "./otp-guard.js";
import { fakeFirestore } from "./fake-firestore.mjs";

const GOOD = "4321";
let authenticaCalls = 0;
let authenticaStatus = 200;
let authenticaPhones = [];
let fs;

globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  const fake = await fs.handle(u, init);
  if (fake) return fake;
  if (u.includes("authentica.sa") && u.includes("verify-otp")) {
    authenticaCalls++;
    const { phone, otp } = JSON.parse(init.body);
    authenticaPhones.push(phone);
    // تأخير بسيط كالشبكة، فتتداخل الطلبات المتزامنة
    await new Promise((r) => setTimeout(r, 2));
    return new Response(JSON.stringify({ status: otp === GOOD }), { status: authenticaStatus });
  }
  throw new Error(`اتصال غير متوقع في الاختبار: ${u}`);
};

let env;
beforeEach(() => {
  authenticaCalls = 0;
  authenticaStatus = 200;
  authenticaPhones = [];
  fs = fakeFirestore();
  env = { AUTHENTICA_KEY: "test-key", FIREBASE_PROJECT_ID: "test", FIRESTORE_EMULATOR_ORIGIN: "http://fs.test" };
});

const call = (path, body, ip = "203.0.113.5") =>
  worker.fetch(
    new Request(`https://worker.test${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip },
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

  test(`${path}: طلبات متزامنة كثيرة لا يصل منها Authentica أكثر من الحد`, async () => {
    const results = await Promise.all(
      Array.from({ length: 25 }, (_, i) => call(path, body("0500000000", String(3000 + i)), `198.51.100.${i}`)),
    );
    assert.ok(authenticaCalls <= OTP_MAX_FAILURES, `وصل Authentica ${authenticaCalls} مرة`);
    assert.ok(authenticaCalls >= 1);
    for (const r of results) assert.notEqual(r.status, 500);
    const after = await call(path, body("0500000000", GOOD));
    assert.equal(after.status, 429, "الرقم مقفول بعدها حتى للرمز الصحيح");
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

test("/otp/verify: الرقم يُتحقق منه كالإرسال، ويصل Authentica بصيغته الموحدة", async () => {
  for (const phone of ["abcdefgh", "+12025550123", "0400000000"]) {
    assert.equal((await call("/otp/verify", { phone, otp: "1234" })).status, 400, phone);
  }
  assert.equal(authenticaCalls, 0);
  await call("/otp/verify", { phone: "05 0000 0000", otp: "1234" });
  assert.deepEqual(authenticaPhones, ["+966500000000"]);
});

test("الرمز الصحيح يمسح عدّاد الرقم ويعيد محاولة العنوان", async () => {
  await call("/otp/verify", { phone: "0500000000", otp: "1111" });
  const ok = await call("/otp/verify", { phone: "0500000000", otp: GOOD });
  assert.deepEqual(await ok.json(), { verified: true });
  assert.equal(fs.ids().includes("vp_966500000000"), false);
  assert.equal(fs.number("vi_203.0.113.5", "count"), 1, "المحاولة الصحيحة لا تُحسب على العنوان");
});

test("تعذّر قراءة العدّاد أو حجزه يرفض التحقق بلا سؤال Authentica", async () => {
  fs.failReads = true;
  for (const [path, body] of Object.entries(ROUTES)) {
    const res = await call(path, body("0500000000", GOOD));
    assert.equal(res.status, 503, path);
  }
  fs.failReads = false;
  fs.failCommits = true;
  assert.equal((await call("/otp/verify", { phone: "0500000000", otp: GOOD })).status, 503);
  assert.equal(authenticaCalls, 0);
});

test(`العنوان الواحد لا يتجاوز ${OTP_IP_VERIFY_FAILS_PER_HOUR} محاولة خاطئة في الساعة على أرقام مختلفة`, async () => {
  const ip = "192.0.2.77";
  for (let i = 0; i < OTP_IP_VERIFY_FAILS_PER_HOUR; i++) {
    await call("/otp/verify", { phone: `05${String(10000000 + i)}`, otp: "1111" }, ip);
  }
  const blocked = await call("/otp/verify", { phone: "0599999999", otp: "1111" }, ip);
  assert.equal(blocked.status, 429);
  assert.equal(authenticaCalls, OTP_IP_VERIFY_FAILS_PER_HOUR);
  assert.equal((await call("/otp/verify", { phone: "0599999999", otp: "1111" }, "192.0.2.78")).status, 200);
});

test("IPv6: العناوين في شبكة /64 واحدة تُعدّ عنواناً واحداً", async () => {
  for (let i = 0; i < OTP_IP_VERIFY_FAILS_PER_HOUR; i++) {
    await call("/otp/verify", { phone: `05${String(20000000 + i)}`, otp: "1111" }, `2001:db8:1:2::${(i + 1).toString(16)}`);
  }
  const blocked = await call("/otp/verify", { phone: "0599999998", otp: "1111" }, "2001:db8:1:2:ffff::9");
  assert.equal(blocked.status, 429);
});

test("رفض Authentica لمفتاحنا لا يُعدّ خطأً على المستخدم", async () => {
  await call("/otp/verify", { phone: "0500000000", otp: "1111" });
  authenticaStatus = 401;
  const res = await call("/otp/verify", { phone: "0500000000", otp: "1234" });
  assert.equal(res.status, 503);
  assert.equal(fs.number("vp_966500000000", "fails"), 1, "المحاولة الأولى وحدها محسوبة");
  assert.equal(fs.number("vi_203.0.113.5", "count"), 1);
});
