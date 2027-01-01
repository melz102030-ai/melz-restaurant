// نطاق التوصيل بالطريق على مستوى الخادم: نقطة العميل بلا رسوم، والطلب النقدي وجلسة الدفع
// يُرفضان خارج المسافة قبل الحفظ وقبل أي دفع، والمغطى تُحفظ مسافته. قاعدة البيانات وشركة
// التوصيل محاكاة هنا، فلا اتصال بأي خدمة حقيقية
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

const FS = "http://fs.test";
const RATE = "https://staging.example/api/integration/tok_abcdefgh/orders/get-rate";
const env = {
  FIREBASE_PROJECT_ID: "melz-staging",
  ONLINE_PAYMENTS: "test",
  FIRESTORE_EMULATOR_ORIGIN: FS,
  ALSHROUQ_BASE_URL: "https://staging.example/api/integration/",
  ALSHROUQ_BRANCH_ID: "9999927653021",
  ALSHROUQ_TOKEN: "tok_abcdefgh",
  ALSHROUQ_MAX_KM: "15",
};

let state;
beforeEach(() => {
  state = {
    mode: "company",
    enabled: true,
    distance: 13,
    rateStatus: 200,
    rateCalls: [],
    commits: [],
    unexpected: [],
    profileStatus: 200,
  };
});

const str = (v) => ({ stringValue: v });
const doc = (name, fields) => Response.json({ name: `projects/p/databases/(default)/documents/${name}`, fields });

globalThis.fetch = async (input, init = {}) => {
  const url = String(input.url ?? input);
  const method = init.method ?? "GET";
  if (url === RATE) {
    state.rateCalls.push(JSON.parse(init.body));
    if (state.rateStatus !== 200) return Response.json({ status: false, message: "Invalid token" }, { status: state.rateStatus });
    return Response.json({ status: true, message: "ok", data: { distance: state.distance, fees: 18.11, extra_fees: 0, total_fees: 18.11 } });
  }
  if (!url.startsWith(FS)) {
    state.unexpected.push(url);
    throw new Error(`اتصال غير متوقع: ${url}`);
  }
  const path = url.replace(/^.*\/documents/, "");
  if (method === "GET" && /^\/users\/c_966500000000$/.test(path)) {
    if (state.profileStatus !== 200) return new Response("{}", { status: state.profileStatus });
    return doc("users/c_966500000000", { role: str("customer"), name: str("سارة") });
  }
  if (method === "GET" && path === "/settings/restaurant") {
    return doc("settings/restaurant", {
      openTime: str(""), closeTime: str(""), driverSystemMode: str(state.mode),
      onlinePaymentEnabled: { booleanValue: true }, minOrderAmount: { doubleValue: 5 }, deliveryFee: { doubleValue: 10 },
    });
  }
  if (method === "GET" && path === "/integrations/delivery") {
    return doc("integrations/delivery", { enabled: { booleanValue: state.enabled } });
  }
  if (method === "GET" && path.startsWith("/deliveryZones")) return Response.json({ documents: [] });
  if (method === "POST" && path === ":runQuery") return Response.json([]);
  if (method === "POST" && path === ":batchGet") {
    const body = JSON.parse(init.body);
    return Response.json(body.documents.map((name) => (name.endsWith("/menu_items/burger")
      ? { found: { name, fields: { name: str("برجر"), price: { doubleValue: 25 } } } }
      : { missing: name })));
  }
  if (method === "POST" && path === ":beginTransaction") return Response.json({ transaction: "tx1" });
  if (method === "POST" && path === ":commit") {
    const body = JSON.parse(init.body);
    state.commits.push(body.writes);
    return Response.json({ writeResults: body.writes.map(() => ({})) });
  }
  state.unexpected.push(`${method} ${path}`);
  return new Response("not-mocked", { status: 500 });
};

const token = () => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${b64({ alg: "none" })}.${b64({ user_id: "c_966500000000", sub: "c_966500000000", firebase: { sign_in_provider: "custom" } })}.`;
};
const post = (path, body, auth = true) => worker.fetch(new Request(`https://worker.test${path}`, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...(auth ? { Authorization: `Bearer ${token()}` } : {}) },
  body: JSON.stringify(body),
}), env);

// كل اختبار بموقع مختلف، فذاكرة العامل (10 دقائق) لا تخلط بينها
const cart = (lat, paymentMethod = "cash") => ({
  orderType: "delivery", paymentMethod, deliveryLat: lat, deliveryLng: 46.6753, deliveryAddress: "حي النرجس",
  items: [{ itemId: "burger", quantity: 1 }],
});
const orderWrite = () => state.commits.flat().find((w) => w.update?.name.includes("/orders/"));
const checkoutWrite = () => state.commits.flat().find((w) => w.update?.name.includes("/checkouts/"));

test("/delivery/coverage: يتطلب دخولاً، ويرد مغطى أو لا مع المسافة فقط بلا رسوم", async () => {
  assert.equal((await post("/delivery/coverage", { lat: 24.6001, lng: 46.6 }, false)).status, 401);
  assert.equal(state.rateCalls.length, 0);

  const inside = await post("/delivery/coverage", { lat: 24.6001, lng: 46.6 });
  assert.equal(inside.status, 200);
  assert.deepEqual(await inside.json(), { covered: true, distanceKm: 13 });
  assert.deepEqual(state.rateCalls[0], { pickup_id: 9999927653021, delivery_lat: 24.6001, delivery_lng: 46.6 });

  state.distance = 15.6;
  const outside = await post("/delivery/coverage", { lat: 24.6002, lng: 46.6 });
  const body = await outside.json();
  assert.deepEqual(body, { covered: false, distanceKm: 15.6 });
  assert.ok(!/fee/i.test(JSON.stringify(body)));

  // الموقع نفسه تقريباً: من الذاكرة بلا سؤال جديد
  const calls = state.rateCalls.length;
  await post("/delivery/coverage", { lat: 24.60021, lng: 46.60001 });
  assert.equal(state.rateCalls.length, calls);

  assert.equal((await post("/delivery/coverage", { lat: "24.6", lng: 46.6 })).status, 400);
  assert.deepEqual(state.unexpected, []);
});

test("/delivery/coverage: توكن مرفوض 401، وتعطلهم أو وضع مناديبنا «مغطى»", async () => {
  state.profileStatus = 401;
  assert.equal((await post("/delivery/coverage", { lat: 24.6101, lng: 46.6 })).status, 401);
  state.profileStatus = 200;

  state.rateStatus = 401;
  assert.deepEqual(await (await post("/delivery/coverage", { lat: 24.6102, lng: 46.6 })).json(), { covered: true, unknown: true });
  state.rateStatus = 200;

  state.mode = "full";
  state.distance = 40;
  const calls = state.rateCalls.length;
  assert.deepEqual(await (await post("/delivery/coverage", { lat: 24.6103, lng: 46.6 })).json(), { covered: true, unknown: true });
  assert.equal(state.rateCalls.length, calls, "لا سؤال خارج وضع الشركة");
});

test("/orders نقداً: خارج المسافة يُرفض برسالة النطاق بلا حفظ، والمغطى تُحفظ مسافته ورسومهم", async () => {
  state.distance = 22;
  const rejected = await post("/orders", cart(24.6201));
  assert.equal(rejected.status, 400);
  assert.deepEqual(await rejected.json(), { error: "outside-service-area", message: "عذراً، موقعك خارج نطاق التوصيل المتاح" });
  assert.equal(state.commits.length, 0);

  state.distance = 15;
  const ok = await post("/orders", cart(24.6202));
  assert.equal(ok.status, 200, JSON.stringify(await ok.clone().json()));
  const route = orderWrite().update.fields.deliveryRoute.mapValue.fields;
  assert.equal(route.distanceKm.doubleValue, 15);
  assert.equal(route.totalFees.doubleValue, 18.11);
  assert.ok(route.checkedAt.stringValue);
  assert.equal(orderWrite().update.fields.total.doubleValue, 35, "الإجمالي كما هو: 25 + توصيل 10");
});

test("/orders نقداً: تعطلهم لا يوقف الطلب، ووضع مناديبنا لا يسألهم", async () => {
  state.rateStatus = 422;
  const res = await post("/orders", cart(24.6301));
  assert.equal(res.status, 200);
  assert.equal(orderWrite().update.fields.deliveryRoute, undefined);

  state.commits = [];
  state.rateStatus = 200;
  state.mode = "full";
  state.distance = 40;
  const calls = state.rateCalls.length;
  assert.equal((await post("/orders", cart(24.6302))).status, 200);
  assert.equal(state.rateCalls.length, calls);
  assert.equal(orderWrite().update.fields.deliveryRoute, undefined);
});

test("/checkouts: خارج المسافة يُرفض قبل إنشاء جلسة الدفع", async () => {
  state.distance = 18;
  const res = await post("/checkouts", cart(24.6401, "mada"));
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, "outside-service-area");
  assert.equal(state.rateCalls.length, 1);
  assert.equal(checkoutWrite(), undefined);
  assert.equal(state.commits.length, 0);
  assert.deepEqual(state.unexpected, [], "لا اتصال بميسر ولا بغيرها");
});
