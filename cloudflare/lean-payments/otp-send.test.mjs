// اختبار SEC-007 وSEC-008 على الخادم نفسه: حدود إرسال الرمز، وعدم كشف أرقام الموظفين.
// Authentica وFirebase محاكاة بالكامل، فلا اتصال بأي خدمة حقيقية ولا رسالة لأي جوال.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

const STAFF = "+966511111111";
const CUSTOMER = "+966522222222";

let sent = [];

globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u.includes("authentica.sa") && u.includes("send-otp")) {
    sent.push(JSON.parse(init.body).phone);
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  }
  if (u.includes("accounts:lookup")) {
    const emails = JSON.parse(init.body).email;
    const uid = emails.includes(`${STAFF}@meals.local`) ? "staff1"
      : emails.includes(`${CUSTOMER}@meals.local`) ? "cust1" : null;
    return new Response(JSON.stringify(uid ? { users: [{ localId: uid }] } : {}), { status: 200 });
  }
  if (u.startsWith("http://fs.test")) {
    const role = u.endsWith("/users/staff1") ? "driver" : u.endsWith("/users/cust1") ? "customer" : null;
    if (!role) return new Response("{}", { status: 404 });
    return new Response(JSON.stringify({ fields: { role: { stringValue: role } } }), { status: 200 });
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
  sent = [];
  env = {
    AUTHENTICA_KEY: "test-key",
    OTP_RATE: fakeKv(),
    FIREBASE_PROJECT_ID: "test",
    FIRESTORE_EMULATOR_ORIGIN: "http://fs.test",
  };
});

const call = (path, body, ip = "203.0.113.1") =>
  worker.fetch(
    new Request(`https://worker.test${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip },
      body: JSON.stringify(body),
    }),
    env
  );

const send = (phone, ip) => call("/otp/send", { phone }, ip);

test("SEC-007: تغيير صيغة الرقم لا يتجاوز حد الإرسال", async () => {
  assert.equal((await send("0512345678")).status, 200);
  for (const variant of ["+966512345678", "966512345678", "00966512345678", "512345678", "+966 51 234 5678"]) {
    assert.equal((await send(variant)).status, 429, variant);
  }
  assert.deepEqual(sent, ["+966512345678"], "رسالة واحدة فقط، بالصيغة الدولية");
});

test("SEC-007: حد لكل عنوان في الساعة، ولا يمس عنواناً آخر", async () => {
  for (let i = 0; i < 30; i++) {
    const res = await send(`05${String(10000000 + i)}`, "198.51.100.7");
    assert.equal(res.status, 200, `الإرسال ${i + 1}`);
  }
  const blocked = await send("0599999999", "198.51.100.7");
  assert.equal(blocked.status, 429);
  const { retryAfter } = await blocked.json();
  assert.ok(retryAfter > 0 && retryAfter <= 3600);
  assert.equal(sent.length, 30, "لا رسالة بعد بلوغ الحد");
  assert.equal((await send("0599999999", "198.51.100.8")).status, 200);
});

test("SEC-007: رقم بصيغة غير صحيحة يُرفض بلا إرسال", async () => {
  const res = await send("abcdefgh");
  assert.equal(res.status, 400);
  assert.equal(sent.length, 0);
});

test("SEC-008: فحص رقم الموظف يجيب الإجابة نفسها لأي رقم", async () => {
  const answers = [];
  for (const phone of [STAFF, CUSTOMER, "+966533333333"]) {
    const res = await call("/staff/check-phone", { phone });
    answers.push([res.status, await res.text()]);
  }
  assert.deepEqual(answers[0], answers[1]);
  assert.deepEqual(answers[0], answers[2]);
});

test("SEC-008: رمز استعادة كلمة المرور يصل للموظف فقط، والإجابة نفسها لأي رقم", async () => {
  const answers = [];
  for (const phone of ["0511111111", "0522222222", "0533333333"]) {
    const res = await call("/staff/otp/send", { phone });
    answers.push([res.status, await res.text()]);
  }
  assert.deepEqual(answers[0], answers[1]);
  assert.deepEqual(answers[0], answers[2]);
  assert.equal(answers[0][0], 200);
  assert.deepEqual(sent, [STAFF], "الرسالة لرقم الموظف وحده");

  // التكرار السريع يُقيَّد بالطريقة نفسها للموظف ولغيره
  const again = [];
  for (const phone of ["0511111111", "0533333333"]) {
    const res = await call("/staff/otp/send", { phone });
    again.push([res.status, (await res.json()).error]);
  }
  assert.equal(again[0][0], 429);
  assert.deepEqual(again[0], again[1]);
});
