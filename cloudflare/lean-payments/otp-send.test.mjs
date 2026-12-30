// اختبار SEC-007 وSEC-008 على الخادم نفسه: حدود إرسال الرمز، وعدم كشف أرقام الموظفين.
// Authentica وFirebase وتيليجرام محاكاة بالكامل، فلا اتصال بأي خدمة حقيقية ولا رسالة لأي جوال.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";
import { OTP_IP_SENDS_PER_HOUR } from "./otp-guard.js";
import { fakeFirestore } from "./fake-firestore.mjs";

const STAFF = "+966511111111";
const CUSTOMER = "+966522222222";

let sent = [];
let sendOk = true;
let fs;
let telegramMessages = [];
let claimedAlerts = new Set();

globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  const fake = await fs.handle(u, init);
  if (fake) return fake;
  if (u.includes("authentica.sa") && u.includes("send-otp")) {
    sent.push(JSON.parse(init.body).phone);
    return sendOk
      ? new Response(JSON.stringify({ success: true }), { status: 200 })
      : new Response(JSON.stringify({ success: false, message: "provider detail", balance: 3 }), { status: 422 });
  }
  if (u.includes("accounts:lookup")) {
    const emails = JSON.parse(init.body).email;
    const uid = emails.includes(`${STAFF}@meals.local`) ? "staff1"
      : emails.includes(`${CUSTOMER}@meals.local`) ? "cust1" : null;
    return new Response(JSON.stringify(uid ? { users: [{ localId: uid }] } : {}), { status: 200 });
  }
  if (u.includes("api.telegram.org")) {
    telegramMessages.push(JSON.parse(init.body).text);
    return Response.json({ ok: true, result: { message_id: 1 } });
  }
  if (u.startsWith("http://fs.test")) {
    if (u.endsWith("/telegram/config")) {
      return Response.json({ name: "x/telegram/config", fields: { chatId: { stringValue: "-100" } } });
    }
    if (u.endsWith(":commit")) {
      const name = JSON.parse(init.body).writes[0].update.name;
      if (claimedAlerts.has(name)) return new Response("ALREADY_EXISTS", { status: 409 });
      claimedAlerts.add(name);
      return Response.json({});
    }
    const role = u.endsWith("/users/staff1") ? "driver" : u.endsWith("/users/cust1") ? "customer" : null;
    if (!role) return new Response("{}", { status: 404 });
    return new Response(JSON.stringify({ fields: { role: { stringValue: role } } }), { status: 200 });
  }
  throw new Error(`اتصال غير متوقع في الاختبار: ${u}`);
};

let env;
beforeEach(() => {
  sent = [];
  sendOk = true;
  telegramMessages = [];
  claimedAlerts = new Set();
  fs = fakeFirestore();
  env = {
    AUTHENTICA_KEY: "test-key",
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
  for (let i = 0; i < OTP_IP_SENDS_PER_HOUR; i++) {
    const res = await send(`05${String(10000000 + i)}`, "198.51.100.7");
    assert.equal(res.status, 200, `الإرسال ${i + 1}`);
  }
  const blocked = await send("0599999999", "198.51.100.7");
  assert.equal(blocked.status, 429);
  const { retryAfter } = await blocked.json();
  assert.ok(retryAfter > 0 && retryAfter <= 3600);
  assert.equal(sent.length, OTP_IP_SENDS_PER_HOUR, "لا رسالة بعد بلوغ الحد");
  assert.equal((await send("0599999999", "198.51.100.8")).status, 200);
});

test("SEC-007: عناوين IPv6 في شبكة /64 واحدة تتشارك الحد", async () => {
  for (let i = 0; i < OTP_IP_SENDS_PER_HOUR; i++) {
    await send(`05${String(30000000 + i)}`, `2001:db8:aa:bb::${(i + 1).toString(16)}`);
  }
  assert.equal((await send("0599999997", "2001:db8:aa:bb:1234::1")).status, 429);
  assert.equal((await send("0599999997", "2001:db8:aa:cc::1")).status, 200);
});

test("SEC-007: الجوال السعودي وحده، وغيره يُرفض بلا إرسال", async () => {
  for (const phone of ["abcdefgh", "+12025550123", "+447700900123", "0400000000", "+96650000000"]) {
    assert.equal((await send(phone)).status, 400, phone);
  }
  assert.equal(sent.length, 0);
});

test("حد يومي لكل رقم فوق الانتظار التصاعدي", async () => {
  const realNow = Date.now;
  let t = realNow();
  Date.now = () => t;
  try {
    for (let i = 0; i < 8; i++) {
      const res = await send("0512345678", `192.0.2.${i}`);
      assert.equal(res.status, 200, `الإرسال ${i + 1}`);
      t += (await res.json()).retryAfter * 1000;
    }
    assert.equal((await send("0512345678", "192.0.2.99")).status, 429);
    assert.equal(sent.length, 8);
  } finally {
    Date.now = realNow;
  }
});

test("السقف العام: يرفض للجميع برسالة، وينبّه تيليجرام مرة واحدة في الساعة", async () => {
  env.OTP_GLOBAL_PER_HOUR = "3";
  env.TELEGRAM_BOT_TOKEN = "bot-token";
  for (let i = 0; i < 3; i++) assert.equal((await send(`05${String(40000000 + i)}`, `192.0.2.${i}`)).status, 200);
  const blocked = await send("0540000009", "192.0.2.50");
  assert.equal(blocked.status, 429);
  const body = await blocked.json();
  assert.equal(body.error, "rate-limited");
  assert.match(body.message, /مزدحمة/);
  await send("0540000010", "192.0.2.51");
  assert.equal(sent.length, 3);
  assert.equal(telegramMessages.length, 1, "تنبيه واحد فقط");
  assert.match(telegramMessages[0], /السقف العام/);
});

test("تعذّر العدّاد يرفض الإرسال (الأمان أولاً)", async () => {
  fs.failReads = true;
  assert.equal((await send("0512345678")).status, 503);
  assert.equal((await call("/staff/otp/send", { phone: "0511111111" })).status, 503);
  assert.equal(sent.length, 0);
});

test("تفاصيل رد المزود لا تصل المتصفح", async () => {
  sendOk = false;
  const res = await send("0512345678");
  assert.equal(res.status, 502);
  const body = await res.json();
  assert.equal(body.error, "send-failed");
  assert.equal(body.detail, undefined);
  assert.doesNotMatch(JSON.stringify(body), /provider detail|balance/);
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

test("SEC-008: تعذّر الإرسال لرقم الموظف لا يغيّر الرد", async () => {
  sendOk = false;
  const staff = await call("/staff/otp/send", { phone: "0511111111" });
  const other = await call("/staff/otp/send", { phone: "0533333333" });
  assert.deepEqual([staff.status, await staff.text()], [other.status, await other.text()]);
  assert.deepEqual(sent, [STAFF]);
});

test("SEC-008: مع waitUntil يرد الخادم قبل البحث عن الموظف والإرسال", async () => {
  const pending = [];
  const ctx = { waitUntil: (p) => pending.push(p) };
  const res = await worker.fetch(new Request("https://worker.test/staff/otp/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.9" },
    body: JSON.stringify({ phone: "0511111111" }),
  }), env, ctx);
  assert.equal(res.status, 200);
  assert.equal(pending.length, 1);
  await Promise.all(pending);
  assert.deepEqual(sent, [STAFF]);
});
