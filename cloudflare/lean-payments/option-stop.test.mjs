// D-042: إيقاف خيار من المطبخ يصل البوت باسم من أوقفه، مع إيقاف الأصناف. الإعادة لا تُنبّه،
// وتعذّر التسجيل لا يُفشل الإيقاف. قاعدة البيانات محاكاة هنا، فلا اتصال بأي خدمة
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

const ORIGIN = "http://fs.test";
let available, events, failEvents;

const option = (id, name, on) => ({
  mapValue: { fields: { id: { stringValue: id }, name: { stringValue: name }, ...(on === undefined ? {} : { isAvailable: { booleanValue: on } }) } },
});

globalThis.fetch = async (input, init = {}) => {
  const url = String(input.url ?? input);
  if (!url.startsWith(ORIGIN)) throw new Error(`اتصال غير متوقع: ${url}`);
  const method = init.method ?? "GET";
  if (method === "GET" && /\/users\/k1$/.test(url)) {
    return Response.json({ name: "x/users/k1", fields: { role: { stringValue: "kitchen" }, name: { stringValue: "خالد" } } });
  }
  if (method === "GET" && /\/menu_items\/m1$/.test(url)) {
    return Response.json({
      name: "x/menu_items/m1", updateTime: "2026-12-19T10:00:00Z",
      fields: {
        name: { stringValue: "برجر لحم" },
        optionGroups: { arrayValue: { values: [{ mapValue: { fields: {
          id: { stringValue: "g1" }, kitchenControl: { booleanValue: true },
          options: { arrayValue: { values: [option("o1", "صوص حار", available)] } },
        } } }] } },
      },
    });
  }
  if (method === "PATCH" && url.includes("/menu_items/m1")) return Response.json({});
  if (method === "POST" && url.endsWith(":commit")) {
    const write = JSON.parse(init.body).writes[0];
    if (!write.update.name.includes("/staff_events/")) return Response.json({});
    if (failEvents) return new Response("down", { status: 500 });
    events.push(write.update.fields);
    return Response.json({});
  }
  throw new Error(`طلب غير متوقع: ${method} ${url}`);
};

const token = (uid) => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${b64({ alg: "none" })}.${b64({ user_id: uid, sub: uid, firebase: { sign_in_provider: "password" } })}.`;
};
const env = { FIREBASE_PROJECT_ID: "melz-restaurant", FIRESTORE_EMULATOR_ORIGIN: ORIGIN };
const stop = (isAvailable) => worker.fetch(new Request("https://worker.test/menu/option-availability", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${token("k1")}` },
  body: JSON.stringify({ itemId: "m1", groupId: "g1", optionId: "o1", isAvailable }),
}), env);

beforeEach(() => {
  available = undefined;
  events = [];
  failEvents = false;
});

test("إيقاف خيار متوفر: تنبيه واحد باسم الخيار والصنف ومن أوقفه", async () => {
  const res = await stop(false);
  assert.equal(res.status, 200);
  assert.equal(events.length, 1);
  const e = events[0];
  assert.equal(e.type.stringValue, "items");
  assert.deepEqual(e.names.arrayValue.values.map((v) => v.stringValue), ["صوص حار (برجر لحم)"]);
  assert.equal(e.byName.stringValue, "خالد");
  assert.equal(e.announced.booleanValue, false);
});

test("الإعادة، وإيقاف خيار موقوف أصلاً: بلا تنبيه", async () => {
  assert.equal((await stop(true)).status, 200);
  available = false;
  assert.equal((await stop(false)).status, 200);
  assert.deepEqual(events, []);
});

test("تعذّر تسجيل التنبيه لا يُفشل الإيقاف", async () => {
  failEvents = true;
  assert.equal((await stop(false)).status, 200);
});
