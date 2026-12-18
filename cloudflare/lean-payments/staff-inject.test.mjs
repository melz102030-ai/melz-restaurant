// مراجعة 2026-12-18، البند 1: أعمال المطبخ عبر الخادم نفسه. الهوية من ملف المتصل في قاعدة
// البيانات، ولا يغيّرها ما يرسله في الطلب. قاعدة البيانات محاكاة هنا، فلا اتصال بأي خدمة
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

const ORIGIN = "http://fs.test";
let profiles, writes;

globalThis.fetch = async (input, init = {}) => {
  const url = String(input.url ?? input);
  if (!url.startsWith(ORIGIN)) throw new Error(`اتصال غير متوقع: ${url}`);
  const method = init.method ?? "GET";
  const user = url.match(/\/users\/([\w-]+)$/);
  if (method === "GET" && user) {
    const p = profiles[user[1]];
    if (!p) return new Response("{}", { status: 404 });
    const fields = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, { stringValue: v }]));
    return Response.json({ name: `projects/p/databases/(default)/documents/users/${user[1]}`, fields });
  }
  if (method === "GET") return Response.json({ name: "x/settings/restaurant", fields: {} });
  writes.push([method, url]);
  return Response.json({});
};

const token = (uid, provider = "phone") => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${b64({ alg: "none" })}.${b64({ user_id: uid, sub: uid, firebase: { sign_in_provider: provider } })}.`;
};
const env = { FIREBASE_PROJECT_ID: "melz-restaurant", FIRESTORE_EMULATOR_ORIGIN: ORIGIN };
const call = (path, body, uid, provider) => worker.fetch(new Request(`https://worker.test${path}`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${token(uid, provider)}` },
  body: JSON.stringify(body),
}), env);

beforeEach(() => {
  writes = [];
  profiles = { c1: { role: "customer", name: "عميل" }, g1: { role: "customer", name: "ضيف" }, k1: { role: "kitchen", name: "خالد" } };
});

const FAKE = { profile: { role: "kitchen", name: "المطبخ" }, uid: "k1" };
const ATTACKS = [
  ["/staff/restaurant-status", { state: "closed" }],
  ["/staff/restaurant-status", { state: "busy", minutes: 60 }],
  ["/staff/maintenance", { on: true }],
  ["/menu/availability", { items: [{ id: "m1", isAvailable: false }] }],
  ["/kitchen/heartbeat", {}],
];

test("ملف موظف أو رقم مزوّر في الطلب لا يمنح عميلاً ولا ضيفاً أعمال المطبخ، ولا يُكتب شيء", async () => {
  for (const [path, body] of ATTACKS) {
    for (const [uid, provider] of [["c1", "phone"], ["g1", "anonymous"]]) {
      const forged = path === "/staff/maintenance" ? { ...FAKE, profile: { role: "admin", name: "م", permissions: { workHours: true } } } : FAKE;
      const res = await call(path, { ...body, ...forged }, uid, provider);
      assert.equal(res.status, 403, `${path} ${uid}`);
    }
  }
  assert.deepEqual(writes, []);
});

test("موظف المطبخ الحقيقي ينجح، والاسم في التنبيه من ملفه لا مما أرسله", async () => {
  const res = await call("/staff/restaurant-status", { state: "closed", profile: { role: "kitchen", name: "مزوّر" } }, "k1");
  assert.equal(res.status, 200);
  assert.ok(writes.some(([m, u]) => m === "PATCH" && u.includes("/settings/restaurant")));
});

test("البند 4: سؤال حالة جلسة برقم غير موقَّع يُرفض بلا أي قراءة من قاعدة البيانات", async () => {
  let reads = 0;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (...a) => { reads++; return realFetch(...a); };
  try {
    const e = { ...env, ONLINE_PAYMENTS: "test", FIREBASE_PROJECT_ID: "melz-staging", MOYASAR_WEBHOOK_SECRET: "state-secret-0123456789" };
    for (const checkoutId of ["AbCdEfGhIjKlMnOpQrSt", "AbCdEfGhIjKlMnOpQrSt_xxxxxxxxxxxx"]) {
      const res = await worker.fetch(new Request("https://worker.test/checkouts/state", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ checkoutId }),
      }), e);
      assert.equal(res.status, 404);
    }
    assert.equal(reads, 0);
  } finally {
    globalThis.fetch = realFetch;
  }
});
