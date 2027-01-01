// ربط التوصيل مع الشروق (D-050): الإرسال والمبلغ والحالات والإلغاء والفحص الدوري، بلا شبكة
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyStatus, cancelDelivery, collection, createPayload, deliveryConfig, dispatchOrder, driverDetails, formatPhone,
  processDeliverySettings, processDeliverySync, processDeliveryWebhook, runDeliveryCheck, MAX_ATTEMPTS,
  alshrouqClient, checkCoverage, coverageMaxKm, COVERAGE_TTL_MS, memoCache, processCoverage, rateFromResponse, RATE_TIMEOUT_MS, withRoute,
} from "./delivery.js";
import { OrderRejected } from "./pricing.js";

const NOW = new Date("2026-12-30T18:00:00Z");
const CFG = { baseUrl: "https://staging.example/api/integration/", branchId: 9999927653021, token: "tok_abcdefgh" };
const SECRET = "w".repeat(32);
const KITCHEN = { role: "kitchen", name: "خالد" };
const ADMIN = { role: "admin", name: "المدير", permissions: { settings: true } };

const order = (over = {}) => ({
  id: "ord1",
  orderNumber: 1520,
  orderType: "delivery",
  status: "preparing",
  paymentMethod: "cash",
  paymentStatus: "pending",
  total: 64.5,
  subtotal: 54.5,
  deliveryFee: 10,
  customerName: "سارة",
  customerPhone: "+966501234567",
  deliveryLat: 24.71,
  deliveryLng: 46.67,
  deliveryAddress: "حي النرجس، شارع 12",
  estimatedMinutes: 15,
  notes: null,
  unavailableItemIds: [],
  ...over,
});

function memory(orders = [order()], { enabled = true, mode = "company" } = {}) {
  const s = { orders: new Map(orders.map((o) => [o.id, structuredClone(o)])), events: [], locks: new Set(), settings: { enabled }, mode, patches: [] };
  return {
    s,
    getSettings: async () => ({ driverSystemMode: s.mode }),
    patchSettings: async (f) => { s.mode = f.driverSystemMode; },
    getDeliverySettings: async () => s.settings,
    saveDeliverySettings: async (f) => { s.settings = { ...f }; },
    getOrder: async (id) => (s.orders.has(id) ? structuredClone(s.orders.get(id)) : null),
    patchOrder: async (id, f) => { s.patches.push({ id, ...f }); Object.assign(s.orders.get(id), structuredClone(f)); },
    addStaffEvent: async (e) => s.events.push(e),
    claimDispatch: async (id) => (s.locks.has(id) ? false : (s.locks.add(id), true)),
    releaseDispatch: async (id) => { s.locks.delete(id); },
    listDispatchCandidates: async () => [...s.orders.values()].filter((o) => ["preparing", "ready"].includes(o.status)).map((o) => structuredClone(o)),
    listActiveDeliveries: async () => [...s.orders.values()].filter((o) => o.delivery?.active === true).map((o) => structuredClone(o)),
  };
}

function fakeClient(replies = {}) {
  const calls = [];
  const answer = (name, body) => {
    calls.push({ name, body });
    const r = replies[name];
    return typeof r === "function" ? r(body) : r ?? { ok: true, status: 200, data: {}, message: "" };
  };
  return {
    calls,
    create: async (body) => answer("create", body),
    cancel: async (id, reason) => answer("cancel", { id, reason }),
    get: async (id) => answer("get", { id }),
  };
}
const created = (id = 5254700) => ({ ok: true, status: 201, data: { order_id: id, status_id: 23, fees: "18", cod: "82.5" }, message: "" });

// ─── المبلغ والبيانات ────────────────────────────────────────────────────────

test("المبلغ: الكاش بإجمالي فاتورتنا، والمدفوع بصفر، وغير المؤكد ينتظر", () => {
  assert.deepEqual(collection(order()), { paymentType: 1, value: 64.5 });
  assert.deepEqual(collection(order({ paymentMethod: "mada", paymentStatus: "paid" })), { paymentType: 3, value: 0 });
  assert.deepEqual(collection(order({ paymentMethod: "applePay", paymentStatus: "paid" })), { paymentType: 3, value: 0 });
  assert.deepEqual(collection(order({ paymentMethod: "applePay", paymentStatus: "pending" })), { wait: "awaiting-payment" });
  assert.deepEqual(collection(order({ paymentMethod: "manualBankTransfer", paymentStatus: "pending" })), { wait: "awaiting-payment" });
  assert.deepEqual(collection(order({ paymentMethod: "manualBankTransfer", paymentStatus: "paid" })), { paymentType: 3, value: 0 });
  assert.deepEqual(collection(order({ paymentMethod: "card" })), { fail: "unsupported-payment" });
});

test("الجوال: صيغة واحدة 5XXXXXXXX من كل الأشكال", () => {
  for (const raw of ["+966501234567", "966501234567", "00966501234567", "0501234567", "501234567", "050 123 4567"]) {
    assert.equal(formatPhone(raw), "501234567", raw);
  }
  for (const raw of ["", null, "0112345678", "12345", "+201208450511"]) assert.equal(formatPhone(raw), null, String(raw));
});

test("بيانات الإرسال: الفرع ورقم طلبنا والموقع، والملاحظة للمندوب", () => {
  const p = createPayload(order({ notes: "  الباب   الخلفي " }), CFG);
  assert.equal(p.body.branch_id, 9999927653021);
  assert.equal(p.body.client_order_id, "ord1");
  assert.equal(p.body.payment_type, 1);
  assert.equal(p.body.value, 64.5);
  assert.equal(p.body.customer_phone, "501234567");
  assert.deepEqual([p.body.customer_lat, p.body.customer_lng], [24.71, 46.67]);
  assert.equal(p.body.details, "طلب #1520 - جاهز خلال 15 دقيقة\nالباب الخلفي");
  assert.ok(!("fees" in p.body) && !("cod" in p.body));
  assert.equal(driverDetails(order({ estimatedMinutes: null })), "طلب #1520");
  assert.deepEqual(createPayload(order({ customerPhone: "123" }), CFG), { fail: "invalid-phone" });
  assert.deepEqual(createPayload(order({ deliveryLat: null }), CFG), { fail: "no-location" });
});

test("الإعداد: بلا رقم فرع أو مفتاح لا يوجد ربط", () => {
  assert.equal(deliveryConfig({ ALSHROUQ_BASE_URL: "https://x/api/integration/" }), null);
  assert.equal(deliveryConfig({ ALSHROUQ_BASE_URL: "https://x/api/integration/", ALSHROUQ_BRANCH_ID: "1", ALSHROUQ_TOKEN: "short" }), null);
  assert.equal(deliveryConfig({ ALSHROUQ_BASE_URL: "http://x/", ALSHROUQ_BRANCH_ID: "1", ALSHROUQ_TOKEN: "tok_abcdefgh" }), null);
  assert.deepEqual(
    deliveryConfig({ ALSHROUQ_BASE_URL: "https://x/api/integration", ALSHROUQ_BRANCH_ID: "9999927653021", ALSHROUQ_TOKEN: "tok_abcdefgh" }),
    { baseUrl: "https://x/api/integration/", branchId: 9999927653021, token: "tok_abcdefgh" });
});

// ─── الإرسال ────────────────────────────────────────────────────────────────

test("الإرسال: يحفظ رقم طلبهم ولا يمس المبلغ، والتكرار لا يرسل مرة ثانية", async () => {
  const store = memory();
  const client = fakeClient({ create: created() });
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW }), { sent: "5254700" });
  const o = store.s.orders.get("ord1");
  assert.equal(o.delivery.ref, "5254700");
  assert.equal(o.delivery.active, true);
  assert.equal(o.delivery.value, 64.5);
  assert.equal(o.delivery.fees, 18);
  assert.deepEqual([o.total, o.subtotal, o.deliveryFee, o.status], [64.5, 54.5, 10, "preparing"]);
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW }), { skipped: "already-sent" });
  assert.equal(client.calls.length, 1);
  assert.equal(store.s.locks.size, 0);
});

test("الإرسال: الربط المطفأ أو الطلب غير المناسب لا يتصل بهم", async () => {
  const client = fakeClient({ create: created() });
  assert.deepEqual(await dispatchOrder("ord1", { store: memory([order()], { enabled: false }), client, cfg: CFG, now: NOW }), { skipped: "disabled" });
  assert.deepEqual(await dispatchOrder("ord1", { store: memory(), client, cfg: null, now: NOW }), { skipped: "not-configured" });
  for (const over of [{ orderType: "pickup" }, { status: "pending" }, { status: "outForDelivery" }, { unavailableItemIds: ["x"] }]) {
    assert.deepEqual(await dispatchOrder("ord1", { store: memory([order(over)]), client, cfg: CFG, now: NOW }), { skipped: "not-eligible" });
  }
  assert.deepEqual(
    await dispatchOrder("ord1", { store: memory([order({ paymentMethod: "mada", paymentStatus: "pending" })]), client, cfg: CFG, now: NOW }),
    { skipped: "awaiting-payment" });
  assert.equal(client.calls.length, 0);
});

test("الإرسال: الفشل يسجل ويعيد المحاولة بعد مهلة، وينبه مرة واحدة", async () => {
  const store = memory();
  const client = fakeClient({ create: { ok: false, status: 503, data: { message: "System closed" }, message: "System closed" } });
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW }), { failed: "http-503" });
  const d = store.s.orders.get("ord1").delivery;
  assert.deepEqual([d.state, d.attempts, d.active], ["failed", 1, false]);
  assert.equal(new Date(d.nextAttemptAt).getTime(), NOW.getTime() + 60_000);
  assert.equal(store.s.events.length, 1);
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW }), { skipped: "backoff" });
  // زر «إعادة الإرسال» يتجاوز المهلة
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW, manual: true }), { failed: "http-503" });
  assert.equal(store.s.orders.get("ord1").delivery.attempts, 2);
  assert.equal(store.s.events.length, 1);
  store.s.orders.get("ord1").delivery.attempts = MAX_ATTEMPTS;
  const later = new Date(NOW.getTime() + 3600_000);
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: later }), { skipped: "gave-up" });
});

test("الإرسال: موجود عندهم مسبقاً يوقف الإرسال وينبه الموظف", async () => {
  const store = memory();
  const client = fakeClient({ create: { ok: false, status: 404, data: { message: "The order already exists" }, message: "The order already exists" } });
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW }), { failed: "duplicate" });
  assert.equal(store.s.orders.get("ord1").delivery.state, "unknown");
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW, manual: true }), { skipped: "needs-review" });
  assert.equal(client.calls.length, 1);
  assert.match(store.s.events[0].text, /موجود عند شركة التوصيل/);
});

test("الإرسال: القفل يمنع إرسالين معاً، والثاني يقرأ الطلب من جديد", async () => {
  const store = memory();
  store.s.locks.add("ord1");
  const client = fakeClient({ create: created() });
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW }), { skipped: "in-flight" });
  store.s.locks.clear();
  // أُرسل من جهاز آخر بين القراءة والقفل
  const racing = { ...store, getOrder: async (id) => {
    const o = structuredClone(store.s.orders.get(id));
    racing.reads = (racing.reads ?? 0) + 1;
    if (racing.reads === 2) o.delivery = { ref: "1", active: true };
    return o;
  } };
  assert.deepEqual(await dispatchOrder("ord1", { store: racing, client, cfg: CFG, now: NOW }), { skipped: "already-sent" });
  assert.equal(client.calls.length, 0);
});

test("الإرسال: بيانات ناقصة تسجل الفشل وتنبه مرة واحدة بلا اتصال", async () => {
  const store = memory([order({ customerPhone: "12" })]);
  const client = fakeClient();
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW }), { failed: "invalid-phone" });
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW }), { failed: "invalid-phone" });
  assert.equal(store.s.events.length, 1);
  assert.equal(client.calls.length, 0);
});

// ─── الحالات ────────────────────────────────────────────────────────────────

const sent = (over = {}, d = {}) => order({ delivery: { ref: "5254700", state: "sent", statusId: 23, rank: 1, active: true, value: 64.5, ...d }, ...over });

test("الحالات: الاستلام يخرج الطلب للتوصيل، والتسليم يغلقه، ولا شيء يرجع", async () => {
  const store = memory([sent()]);
  const step = (status_id, extra = {}) => applyStatus(store.s.orders.get("ord1"), { status_id, ...extra }, { store, now: NOW });
  await step(17, { driver: { name: "أحمد", phone: "0500008644" } });
  let o = store.s.orders.get("ord1");
  assert.deepEqual([o.status, o.delivery.state, o.delivery.driverName], ["preparing", "accepted", "أحمد"]);
  await step(6);
  o = store.s.orders.get("ord1");
  assert.deepEqual([o.status, o.delivery.state], ["outForDelivery", "pickedUp"]);
  // إشعار قديم بعد الأحدث
  assert.deepEqual(await step(17), { changed: false });
  assert.deepEqual(await step(6), { changed: false });
  await step(9);
  o = store.s.orders.get("ord1");
  assert.deepEqual([o.status, o.delivery.active, o.total], ["delivered", false, 64.5]);
  assert.equal(store.s.events.length, 0);
});

test("الحالات: المدفوع إلكترونياً غير المؤكد لا يخرج ولا يُسلَّم، وينبه الموظف", async () => {
  const store = memory([sent({ paymentMethod: "mada", paymentStatus: "pending" })]);
  await applyStatus(store.s.orders.get("ord1"), { status_id: 6 }, { store, now: NOW });
  assert.equal(store.s.orders.get("ord1").status, "preparing");
  assert.match(store.s.events[0].text, /الدفع الإلكتروني لم يتأكد/);
});

test("الحالات: إلغاؤهم لا يلغي طلبنا وينبه، وغير المعروفة تُعرض تنبيهاً", async () => {
  const store = memory([sent()]);
  await applyStatus(store.s.orders.get("ord1"), { status_id: 10 }, { store, now: NOW });
  let o = store.s.orders.get("ord1");
  assert.deepEqual([o.status, o.delivery.state, o.delivery.active], ["preparing", "cancelled", false]);
  assert.match(store.s.events[0].text, /ألغته شركة التوصيل/);
  assert.deepEqual(await applyStatus(o, { status_id: 6 }, { store, now: NOW }), { changed: false });

  const other = memory([sent()]);
  await applyStatus(other.s.orders.get("ord1"), { status_id: 31, status_label: "Return to origin" }, { store: other, now: NOW });
  o = other.s.orders.get("ord1");
  assert.deepEqual([o.status, o.delivery.statusLabel], ["preparing", "Return to origin"]);
  assert.match(other.s.events[0].text, /Return to origin/);
  // «إلغاء قيد المعالجة» لا ينزل بالرتبة
  const third = memory([sent({}, { statusId: 6, rank: 4, state: "pickedUp" })]);
  await applyStatus(third.s.orders.get("ord1"), { status_id: 21 }, { store: third, now: NOW });
  assert.deepEqual(await applyStatus(third.s.orders.get("ord1"), { status_id: 17 }, { store: third, now: NOW }), { changed: false });
  assert.equal(third.s.orders.get("ord1").delivery.state, "pickedUp");
});

// ─── الإشعارات ──────────────────────────────────────────────────────────────

test("الإشعار: المفتاح الخاطئ مرفوض، ورقم طلبهم يجب أن يطابق المحفوظ", async () => {
  const store = memory([sent()]);
  const env = { ALSHROUQ_WEBHOOK_TOKEN: SECRET };
  const hit = (authorization, event) => processDeliveryWebhook({ authorization, event }, { env, store, now: NOW });
  const ev = { order_id: 5254700, client_order_id: "ord1", status_id: 6 };
  assert.equal((await hit(undefined, ev)).status, 401);
  assert.equal((await hit("Bearer wrong", ev)).status, 401);
  assert.equal((await processDeliveryWebhook({ authorization: "", event: ev }, { env: {}, store, now: NOW })).status, 401);
  assert.deepEqual((await hit(`Bearer ${SECRET}`, { ...ev, order_id: 1 })).body, { ok: true, ignored: "unknown-order" });
  assert.deepEqual((await hit(SECRET, { ...ev, client_order_id: "../x" })).body, { ok: true, ignored: "unknown-order" });
  assert.equal(store.s.orders.get("ord1").status, "preparing");
  const ok = await hit(`Bearer ${SECRET}`, ev);
  assert.deepEqual([ok.status, ok.body.changed], [200, true]);
  assert.equal(store.s.orders.get("ord1").status, "outForDelivery");
  assert.deepEqual((await hit(SECRET, ev)).body, { ok: true, changed: false });
});

// ─── الإلغاء ────────────────────────────────────────────────────────────────

test("الإلغاء: قبل الاستلام يُلغى عندهم، وبعده ينبه الموظف فقط", async () => {
  const store = memory([sent({ status: "cancelled" })]);
  const client = fakeClient({ cancel: { ok: true, status: 200, data: { message: "ok , Order Cancelled" }, message: "" } });
  assert.deepEqual(await cancelDelivery(store.s.orders.get("ord1"), { store, client, now: NOW }), { cancelled: true });
  assert.deepEqual(client.calls[0].body.id, "5254700");
  assert.equal(store.s.orders.get("ord1").delivery.active, false);
  assert.deepEqual(await cancelDelivery(store.s.orders.get("ord1"), { store, client, now: NOW }), { skipped: true });

  const picked = memory([sent({ status: "cancelled" }, { statusId: 6, rank: 4 })]);
  const c2 = fakeClient();
  assert.deepEqual(await cancelDelivery(picked.s.orders.get("ord1"), { store: picked, client: c2, now: NOW }), { alerted: true });
  assert.equal(c2.calls.length, 0);
  assert.match(picked.s.events[0].text, /المندوب استلمه/);

  const refused = memory([sent({ status: "cancelled" })]);
  const c3 = fakeClient({ cancel: { ok: false, status: 422, data: {}, message: "cannot be cancelled" } });
  await cancelDelivery(refused.s.orders.get("ord1"), { store: refused, client: c3, now: NOW });
  assert.match(refused.s.events[0].text, /ألغه من لوحتهم/);
  assert.equal(refused.s.orders.get("ord1").delivery.cancelRequested, true);
});

// ─── الفحص الدوري ───────────────────────────────────────────────────────────

test("الفحص الدوري: يرسل ما لم يُرسل، ويلغي الملغى، ويسأل عن المتأخر فقط", async () => {
  const stale = new Date(NOW.getTime() - 4 * 60_000);
  const fresh = new Date(NOW.getTime() - 60_000);
  const store = memory([
    order({ id: "new1" }),
    order({ id: "pick1", orderType: "pickup" }),
    sent({ id: "can1", status: "cancelled" }, { ref: "11" }),
    sent({ id: "old1" }, { ref: "22", lastUpdateAt: stale }),
    sent({ id: "ok1" }, { ref: "33", lastUpdateAt: fresh }),
  ]);
  const client = fakeClient({
    create: created(99),
    get: ({ id }) => ({ ok: true, status: 200, data: { data: { status_id: id === "22" ? 6 : 17 } }, message: "" }),
  });
  const out = await runDeliveryCheck({ store, client, cfg: CFG, now: NOW });
  assert.deepEqual(client.calls.map((c) => c.name).sort(), ["cancel", "create", "get"]);
  assert.equal(store.s.orders.get("new1").delivery.ref, "99");
  assert.equal(store.s.orders.get("pick1").delivery, undefined);
  assert.equal(store.s.orders.get("old1").status, "outForDelivery");
  assert.ok(out.length >= 3);
  // المطفأ لا يقرأ ولا يتصل
  const off = memory([order()], { enabled: false });
  const c2 = fakeClient();
  assert.deepEqual(await runDeliveryCheck({ store: off, client: c2, cfg: CFG, now: NOW }), []);
  assert.equal(c2.calls.length, 0);
});

// ─── من الموظفين ────────────────────────────────────────────────────────────

test("الموظفون: المطبخ يرسل ويلغي، والعميل لا، والإعداد للمدير وحده", async () => {
  const store = memory();
  const client = fakeClient({ create: created() });
  const ctx = { env: {}, store, client, cfg: CFG, now: NOW };
  assert.equal((await processDeliverySync({ profile: { role: "customer" }, orderId: "ord1" }, ctx)).status, 403);
  assert.equal((await processDeliverySync({ profile: KITCHEN, orderId: "../x" }, ctx)).status, 400);
  assert.deepEqual((await processDeliverySync({ profile: KITCHEN, orderId: "ord1" }, ctx)).body, { ok: true, sent: "5254700" });

  const env = { ALSHROUQ_BASE_URL: "https://staging.alshrouqsse.org/api/integration/", ALSHROUQ_BRANCH_ID: "9999927653021", ALSHROUQ_TOKEN: "tok_abcdefgh", ALSHROUQ_WEBHOOK_TOKEN: SECRET };
  const s2 = memory([], { enabled: false });
  const set = (profile, body, e = env) => processDeliverySettings({ profile, body }, { env: e, store: s2, now: NOW });
  assert.equal((await set(KITCHEN, { action: "status" })).status, 403);
  assert.deepEqual((await set(ADMIN, { action: "status" })).body, { enabled: false, configured: true, webhookReady: true, staging: true });
  assert.equal((await set(ADMIN, { action: "set", enabled: true })).body.enabled, true);
  assert.equal(s2.s.settings.enabled, true);
  // نظام واحد للمناديب: التشغيل يجعل الوضع للشركة، والإيقاف يعيده لمناديبنا بالوضع المختار
  assert.equal(s2.s.mode, "company");
  assert.equal((await set(ADMIN, { action: "set", enabled: false, mode: "whatsapp" })).body.mode, "whatsapp");
  assert.deepEqual([s2.s.settings.enabled, s2.s.mode], [false, "whatsapp"]);
  await set(ADMIN, { action: "set", enabled: false, mode: "company" });
  assert.equal(s2.s.mode, "full");
  await set(ADMIN, { action: "set", enabled: true });
  assert.equal((await set(ADMIN, { action: "set", enabled: true }, {})).status, 409);
  assert.equal((await set(ADMIN, { action: "set", enabled: "yes" })).status, 400);
});

test("الاتصال: المفتاح في الرابط، والرد بأي شكل خطأ يُقرأ، وانقطاع الشبكة لا يرمي", async () => {
  const { alshrouqClient } = await import("./delivery.js");
  const seen = [];
  const fetchImpl = async (url, init) => {
    seen.push({ url, init });
    if (url.endsWith("/orders/get")) throw new Error("offline");
    return new Response(JSON.stringify({ status: false, errors: "Branch not found" }), { status: 422 });
  };
  const c = alshrouqClient(CFG, fetchImpl);
  const r = await c.create({ a: 1 });
  assert.equal(seen[0].url, "https://staging.example/api/integration/tok_abcdefgh/orders/create");
  assert.equal(seen[0].init.headers.Accept, "application/json");
  assert.deepEqual([r.ok, r.status, r.message], [false, 422, "Branch not found"]);
  assert.deepEqual(await c.get(5), { ok: false, status: 0, data: {}, message: "network" });
  await c.cancel(5254700, "Branch cancel orders");
  assert.deepEqual(JSON.parse(seen[2].init.body), { order_id: "5254700", cancellation_reason: "Branch cancel orders" });
});

test("نظام واحد للمناديب: وضع مناديبنا يوقف الإرسال للشركة ولو بقي المفتاح شغالاً", async () => {
  const store = memory([order({ status: "preparing" })], { enabled: true, mode: "full" });
  let calls = 0;
  const client = { create: async () => { calls += 1; return { ok: true, data: { order_id: 1 } }; } };
  const r = await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW });
  assert.deepEqual([r, calls], [{ skipped: "own-drivers" }, 0]);
});

test("تتبع العميل: الوقت بوحدة مؤكدة فقط وفي حدود منطقية", async () => {
  const { etaMinutes } = await import("./delivery.js");
  assert.equal(etaMinutes(12, "minutes"), 12);
  assert.equal(etaMinutes(600, "seconds"), 10);
  assert.equal(etaMinutes(12, undefined), null);
  assert.equal(etaMinutes(1020, "minutes"), null);
  assert.equal(etaMinutes(-3, "minutes"), null);
  assert.equal(etaMinutes(null, "minutes"), null);
  assert.equal(etaMinutes(0.2, "minutes"), 1);
});

test("تتبع العميل: الموقع بعد الاستلام فقط، والاسم الأول، وبلا رقم المندوب ولا رابطهم", async () => {
  const { trackingView, liveFromResponse } = await import("./delivery.js");
  const live = liveFromResponse({ ok: true, data: { data: { driver: { lat: 21.5, lng: 39.2 }, eta: { pickup: 5, delivery: 14 }, tracking_url: "https://x" } } });
  const base = order({ deliveryLat: 21.6, deliveryLng: 39.1, delivery: { ref: "77", active: true, rank: 2, driverName: "Ahmed Ali", driverPhone: "0500000000" } });
  const before = trackingView(base, live, { etaUnit: "minutes", now: NOW });
  assert.deepEqual(before, { active: true, stage: "toRestaurant", driverName: "Ahmed", destination: { lat: 21.6, lng: 39.1 }, etaMinutes: 19 });
  const picked = trackingView({ ...base, delivery: { ...base.delivery, rank: 4 } }, live, { etaUnit: "minutes", now: NOW });
  assert.deepEqual(picked.driver, { lat: 21.5, lng: 39.2 });
  assert.equal(picked.etaMinutes, 14);
  assert.equal(JSON.stringify(picked).includes("0500000000") || JSON.stringify(picked).includes("https://x"), false);
  // باقي التحضير أطول من وصول المندوب للمطعم
  const prep = trackingView({ ...base, estimatedMinutes: 20, estimatedSetAt: NOW.toISOString() }, live, { etaUnit: "minutes", now: NOW });
  assert.equal(prep.etaMinutes, 34);
  // بلا وحدة مؤكدة: لا وقت
  assert.equal("etaMinutes" in trackingView(base, live, { etaUnit: undefined, now: NOW }), false);
  // انتهى أو لم يُرسل
  assert.deepEqual(trackingView({ ...base, status: "delivered" }, live, { etaUnit: "minutes", now: NOW }), { active: false });
  assert.deepEqual(trackingView(order(), live, { etaUnit: "minutes", now: NOW }), { active: false });
  // موقع غير صالح لا يُعرض
  assert.equal(liveFromResponse({ ok: true, data: { driver: { latitude: "0", longitude: "0" } } }).driver, null);
  assert.deepEqual(liveFromResponse({ ok: true, data: { driver: { latitude: "21.1", longitude: "39.3" } } }).driver, { lat: 21.1, lng: 39.3 });
});

test("تتبع العميل: سؤال واحد للشركة في مدة الذاكرة، وorders/get احتياط", async () => {
  const { processDeliveryTrack } = await import("./delivery.js");
  const memo = new Map();
  const cache = { get: async (k) => (memo.has(k) ? memo.get(k) : undefined), put: async (k, v) => { memo.set(k, v); } };
  let tracks = 0, gets = 0;
  const client = {
    track: async () => { tracks += 1; return { ok: false, status: 500, data: {} }; },
    get: async () => { gets += 1; return { ok: true, data: { driver: { latitude: 21.5, longitude: 39.2 }, eta: { pickup: 3, delivery: 9 } } }; },
  };
  const o = order({ deliveryLat: 21.6, deliveryLng: 39.1, delivery: { ref: "77", active: true, rank: 4 } });
  const a = await processDeliveryTrack(o, { client, cache, etaUnit: "minutes", now: NOW });
  const b = await processDeliveryTrack(o, { client, cache, etaUnit: "minutes", now: NOW });
  assert.deepEqual([tracks, gets], [1, 1]);
  assert.deepEqual(a, b);
  assert.deepEqual(a.driver, { lat: 21.5, lng: 39.2 });
});

// ─── إعادة الإرسال، ووقت التشغيل، و«لم يقبله مندوب»، والدفع، والأوقات ─────────

const later = (min) => new Date(NOW.getTime() + min * 60_000);

test("إعادة الإرسال بعد إلغاء الشركة: رقم جديد عندهم، والقديم محفوظ، وإشعاراته تعود لطلبنا", async () => {
  const store = memory([sent()]);
  await applyStatus(store.s.orders.get("ord1"), { status_id: 10 }, { store, now: NOW });
  assert.match(store.s.events[0].text, /ألغته شركة التوصيل، أعد إرساله أو ألغه من المطبخ/);
  const client = fakeClient({ create: created(777) });
  // الفحص الدوري لا يعيد الإرسال وحده
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW }), { skipped: "already-sent" });
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW, manual: true }), { sent: "777" });
  assert.equal(client.calls[0].body.client_order_id, "ord1-r1");
  let d = store.s.orders.get("ord1").delivery;
  assert.deepEqual([d.ref, d.state, d.active, d.clientId, d.resends], ["777", "sent", true, "ord1-r1", 1]);
  assert.deepEqual(d.prevRefs, ["5254700"]);
  assert.equal(d.times.cancelled, undefined);
  assert.equal(d.times.sent, NOW.toISOString());

  const env = { ALSHROUQ_WEBHOOK_TOKEN: SECRET };
  const hit = (event) => processDeliveryWebhook({ authorization: SECRET, event }, { env, store, now: later(1) });
  // الرقم القديم لا يغير شيئاً، والجديد باللاحقة يعود لطلبنا
  assert.deepEqual((await hit({ order_id: 5254700, client_order_id: "ord1", status_id: 6 })).body, { ok: true, ignored: "unknown-order" });
  assert.deepEqual((await hit({ order_id: 5254700, client_order_id: "ord1-r1", status_id: 6 })).body, { ok: true, ignored: "unknown-order" });
  assert.deepEqual((await hit({ order_id: 777, client_order_id: "ord1-r1", status_id: 17 })).body, { ok: true, changed: true });
  d = store.s.orders.get("ord1").delivery;
  assert.deepEqual([d.state, d.statusId], ["accepted", 17]);

  // إلغاء ثانٍ ثم إعادة: r2، والرقمان محفوظان
  await applyStatus(store.s.orders.get("ord1"), { status_id: 10 }, { store, now: later(2) });
  const c2 = fakeClient({ create: created(888) });
  assert.deepEqual(await dispatchOrder("ord1", { store, client: c2, cfg: CFG, now: later(3), manual: true }), { sent: "888" });
  assert.equal(c2.calls[0].body.client_order_id, "ord1-r2");
  assert.deepEqual(store.s.orders.get("ord1").delivery.prevRefs, ["5254700", "777"]);
});

test("إعادة الإرسال: فشلها يبقي الرقم الجديد للمحاولة التالية، ولا يعيد الإرسال بعد إلغائنا", async () => {
  const store = memory([sent({}, { state: "cancelled", statusId: 10, active: false })]);
  const fail = fakeClient({ create: { ok: false, status: 503, data: {}, message: "down" } });
  assert.deepEqual(await dispatchOrder("ord1", { store, client: fail, cfg: CFG, now: NOW, manual: true }), { failed: "http-503" });
  let d = store.s.orders.get("ord1").delivery;
  assert.deepEqual([d.ref, d.state, d.clientId, d.prevRefs], [null, "failed", "ord1-r1", ["5254700"]]);
  assert.match(store.s.events.at(-1).text, /أعد إرساله أو ألغه من المطبخ/);
  const ok = fakeClient({ create: created(999) });
  assert.deepEqual(await dispatchOrder("ord1", { store, client: ok, cfg: CFG, now: later(2) }), { sent: "999" });
  assert.equal(ok.calls[0].body.client_order_id, "ord1-r1");
  d = store.s.orders.get("ord1").delivery;
  assert.deepEqual([d.clientId, d.resends, d.prevRefs], ["ord1-r1", 1, ["5254700"]]);
  // ألغيناه نحن عندهم: لا إعادة
  const ours = memory([sent({}, { state: "cancelled", active: false, cancelRequested: true })]);
  assert.deepEqual(await dispatchOrder("ord1", { store: ours, client: ok, cfg: CFG, now: NOW, manual: true }), { skipped: "already-sent" });
});

test("سبب عدم الإرسال يصل للمطبخ بكلام واضح", async () => {
  const store = memory([order({ customerPhone: "12" })]);
  const ctx = { env: {}, store, client: fakeClient(), cfg: CFG, now: NOW };
  const r = await processDeliverySync({ profile: KITCHEN, orderId: "ord1", manual: true }, ctx);
  assert.deepEqual(r.body, { ok: true, failed: "invalid-phone", message: "رقم جوال العميل غير صحيح" });
  assert.match(store.s.events[0].text, /رقم جوال العميل غير صحيح/);
});

test("وقت التشغيل: ما قُبل قبل تشغيل الشركة أو معه مندوبنا لا يُرسل لها", async () => {
  const env = { ALSHROUQ_BASE_URL: "https://staging.alshrouqsse.org/api/integration/", ALSHROUQ_BRANCH_ID: "9999927653021", ALSHROUQ_TOKEN: "tok_abcdefgh", ALSHROUQ_WEBHOOK_TOKEN: SECRET };
  const store = memory([
    order({ id: "old1", estimatedSetAt: new Date(NOW.getTime() - 60_000).toISOString() }),
    order({ id: "drv1", estimatedSetAt: later(1).toISOString(), driverId: "u9" }),
    order({ id: "new1", estimatedSetAt: later(1).toISOString() }),
  ], { enabled: false, mode: "full" });
  let mode = {};
  store.patchSettings = async (f) => { mode = { ...mode, ...f }; store.s.mode = f.driverSystemMode; };
  await processDeliverySettings({ profile: ADMIN, body: { action: "set", enabled: true } }, { env, store, now: NOW });
  assert.equal(new Date(store.s.settings.companySince).getTime(), NOW.getTime());
  assert.equal(mode.companySince.getTime(), NOW.getTime());
  // تشغيل ثانٍ وهو شغال لا يغير الوقت
  await processDeliverySettings({ profile: ADMIN, body: { action: "set", enabled: true } }, { env, store, now: later(5) });
  assert.equal(new Date(store.s.settings.companySince).getTime(), NOW.getTime());

  const client = fakeClient({ create: created(55) });
  const out = await runDeliveryCheck({ store, client, cfg: CFG, now: later(2) });
  assert.deepEqual(out.map((r) => r.id), ["new1"]);
  assert.equal(client.calls.length, 1);
  assert.equal(store.s.orders.get("old1").delivery, undefined);
  assert.equal(store.s.orders.get("drv1").delivery, undefined);
  assert.deepEqual(await dispatchOrder("old1", { store, client, cfg: CFG, now: later(2), manual: true }), { skipped: "before-company" });
});

test("لم يقبله مندوب: تنبيه واحد بعد 5 دقائق من الإرسال، ولو توقف السؤال الدوري", async () => {
  const store = memory([sent({}, { sentAt: NOW.toISOString(), lastUpdateAt: NOW.toISOString() })]);
  const client = fakeClient({ get: { ok: true, status: 200, data: { status_id: 2 }, message: "" } });
  await runDeliveryCheck({ store, client, cfg: CFG, now: later(4), poll: false });
  assert.equal(store.s.events.length, 0);
  await runDeliveryCheck({ store, client, cfg: CFG, now: later(5), poll: false });
  await runDeliveryCheck({ store, client, cfg: CFG, now: later(9), poll: false });
  assert.deepEqual(store.s.events.map((e) => e.text), ["طلب #1520: لم يقبله مندوب بعد"]);
  assert.equal(store.s.orders.get("ord1").delivery.noDriverAlerted, true);
  assert.equal(client.calls.length, 0);
  // المقبول لا ينبه
  const ok = memory([sent({}, { sentAt: NOW.toISOString(), statusId: 17, rank: 2, state: "accepted" })]);
  await runDeliveryCheck({ store: ok, client, cfg: CFG, now: later(10), poll: false });
  assert.equal(ok.s.events.length, 0);
});

test("الجاهزية: المطبخ يسجل وقتها مرة، وغير المقبول ينبه فوراً مرة واحدة", async () => {
  const store = memory([sent({ status: "ready" }, { sentAt: NOW.toISOString() })]);
  const ctx = { env: {}, store, client: fakeClient(), cfg: CFG, now: later(1) };
  const r = await processDeliverySync({ profile: KITCHEN, orderId: "ord1", body: { event: "ready" } }, ctx);
  assert.deepEqual(r.body, { ok: true, ready: true, noDriver: true });
  let d = store.s.orders.get("ord1").delivery;
  assert.equal(d.times.ready, later(1).toISOString());
  assert.deepEqual(store.s.events.map((e) => e.text), ["طلب #1520: جاهز ولم يقبله مندوب بعد"]);
  await processDeliverySync({ profile: KITCHEN, orderId: "ord1", body: { event: "ready" } }, { ...ctx, now: later(3) });
  await runDeliveryCheck({ store, client: fakeClient(), cfg: CFG, now: later(8), poll: false });
  d = store.s.orders.get("ord1").delivery;
  assert.equal(d.times.ready, later(1).toISOString());
  assert.equal(store.s.events.length, 1);
  // مقبول: الوقت فقط بلا تنبيه، وغير الجاهز لا يُسجَّل
  const acc = memory([sent({ status: "ready" }, { statusId: 17, rank: 2, state: "accepted" })]);
  await processDeliverySync({ profile: KITCHEN, orderId: "ord1", body: { event: "ready" } }, { ...ctx, store: acc });
  assert.equal(acc.s.events.length, 0);
  assert.ok(acc.s.orders.get("ord1").delivery.times.ready);
  const prep = memory([sent()]);
  const p = await processDeliverySync({ profile: KITCHEN, orderId: "ord1", body: { event: "ready" } }, { ...ctx, store: prep });
  assert.equal(p.body.skipped, "not-eligible");
  assert.equal(prep.s.orders.get("ord1").delivery.times, undefined);
});

test("الدفع غير المؤكد: حالة «بانتظار تأكيد» وتنبيه مرة، ثم يُرسل بعد التأكيد", async () => {
  const store = memory([order({ paymentMethod: "manualBankTransfer", paymentStatus: "pending" })]);
  const client = fakeClient({ create: created(66) });
  assert.deepEqual(await dispatchOrder("ord1", { store, client, cfg: CFG, now: NOW }), { skipped: "awaiting-payment" });
  assert.equal(store.s.orders.get("ord1").delivery.state, "waiting-payment");
  await runDeliveryCheck({ store, client, cfg: CFG, now: later(1) });
  assert.deepEqual(store.s.events.map((e) => e.text), ["طلب #1520: بانتظار تأكيد التحويل، يُرسل للمندوب بعد تأكيده"]);
  assert.equal(client.calls.length, 0);
  store.s.orders.get("ord1").paymentStatus = "paid";
  await runDeliveryCheck({ store, client, cfg: CFG, now: later(2) });
  const d = store.s.orders.get("ord1").delivery;
  assert.deepEqual([d.ref, d.state, d.active], ["66", "sent", true]);
  const online = memory([order({ paymentMethod: "mada", paymentStatus: "pending" })]);
  await dispatchOrder("ord1", { store: online, client, cfg: CFG, now: NOW });
  assert.match(online.s.events[0].text, /بانتظار تأكيد الدفع/);
});

test("أوقات المراحل: أول وقت فقط، من الإشعار ومن السؤال الدوري", async () => {
  const store = memory([sent({}, { lastUpdateAt: NOW.toISOString() })]);
  const env = { ALSHROUQ_WEBHOOK_TOKEN: SECRET };
  const hook = (status_id, at) => processDeliveryWebhook({ authorization: SECRET, event: { order_id: 5254700, client_order_id: "ord1", status_id } }, { env, store, now: at });
  await hook(17, later(1));
  await hook(16, later(3));
  await hook(17, later(4));
  let t = store.s.orders.get("ord1").delivery.times;
  assert.deepEqual(t, { accepted: later(1).toISOString(), atRestaurant: later(3).toISOString() });
  // السؤال الدوري (الطلب لم يتحدث منذ مدة) يسجل الاستلام
  const client = fakeClient({ get: { ok: true, status: 200, data: { status_id: 6 }, message: "" } });
  await runDeliveryCheck({ store, client, cfg: CFG, now: later(10) });
  t = store.s.orders.get("ord1").delivery.times;
  assert.equal(t.pickedUp, later(10).toISOString());
  assert.equal(t.accepted, later(1).toISOString());
  await hook(8, later(12));
  await hook(9, later(15));
  t = store.s.orders.get("ord1").delivery.times;
  assert.deepEqual([t.atCustomer, t.delivered], [later(12).toISOString(), later(15).toISOString()]);
  // إلغاء منا يسجل وقته
  const can = memory([sent({ status: "cancelled" })]);
  await cancelDelivery(can.s.orders.get("ord1"), { store: can, client: fakeClient(), now: NOW });
  assert.equal(can.s.orders.get("ord1").delivery.times.cancelled, NOW.toISOString());
});

test("إيقاف السؤال الدوري: لا orders/get، والإرسال والإلغاء يعملان", async () => {
  const stale = new Date(NOW.getTime() - 10 * 60_000).toISOString();
  const store = memory([
    order({ id: "new1" }),
    sent({ id: "can1", status: "cancelled" }, { ref: "11" }),
    sent({ id: "old1" }, { ref: "22", lastUpdateAt: stale, statusId: 17, rank: 2, state: "accepted" }),
  ]);
  const client = fakeClient({ create: created(99), get: { ok: true, status: 200, data: { status_id: 6 }, message: "" } });
  await runDeliveryCheck({ store, client, cfg: CFG, now: NOW, poll: false });
  assert.deepEqual(client.calls.map((c) => c.name).sort(), ["cancel", "create"]);
  assert.equal(store.s.orders.get("old1").status, "preparing");
  // تتبع العميل للقراءة فقط: لا يكتب شيئاً
  const { processDeliveryTrack } = await import("./delivery.js");
  const before = store.s.patches.length;
  const cache = { get: async () => undefined, put: async () => {} };
  await processDeliveryTrack(store.s.orders.get("old1"), { client: { track: async () => ({ ok: true, data: { status_id: 9 } }), get: async () => ({ ok: false }) }, cache, etaUnit: "minutes", now: NOW });
  assert.equal(store.s.patches.length, before);
  assert.equal(store.s.orders.get("old1").status, "preparing");
});

test("تتبع العميل: المندوب عند العميل مرحلة خاصة بلا وقت متوقع", async () => {
  const { trackingView } = await import("./delivery.js");
  const base = order({ deliveryLat: 21.6, deliveryLng: 39.1, delivery: { ref: "77", active: true, rank: 5, statusId: 8, driverName: "Ahmed Ali" } });
  const v = trackingView(base, { driver: { lat: 21.5, lng: 39.2 }, eta: { pickup: 0, delivery: 2 } }, { etaUnit: "minutes", now: NOW });
  assert.equal(v.stage, "atCustomer");
  assert.deepEqual(v.driver, { lat: 21.5, lng: 39.2 });
  assert.equal("etaMinutes" in v, false);
});

test("موجود عندهم مسبقاً ثم ألغيناه: تنبيه واحد لإلغائه من لوحتهم", async () => {
  const store = memory([order({ status: "cancelled", delivery: { state: "unknown", error: "duplicate", active: false } })]);
  assert.deepEqual(await cancelDelivery(store.s.orders.get("ord1"), { store, client: fakeClient(), now: NOW }), { alerted: true });
  assert.deepEqual(await cancelDelivery(store.s.orders.get("ord1"), { store, client: fakeClient(), now: NOW }), { skipped: true });
  assert.equal(store.s.events.length, 1);
});

// ─── نطاق التوصيل بالمسافة الفعلية بالطريق (get-rate) ───────────────────────

const rateOk = (distance, fees = "18.11") => ({
  ok: true, status: 200, message: "ok",
  data: { status: true, message: "ok", data: { distance, fees, extra_fees: 0, total_fees: fees } },
});
function rateClient(reply) {
  const calls = [];
  return {
    calls,
    rate: async (lat, lng) => {
      calls.push({ lat, lng });
      return typeof reply === "function" ? reply(lat, lng) : reply;
    },
  };
}
const companyStore = (over) => memory([], over);
const at = (lat = 24.7136, lng = 46.6753) => ({ lat, lng });

test("نطاق الطريق: get-rate برقم الفرع رقماً والموقع، والمهلة تقطع الاتصال", async () => {
  const seen = [];
  const client = alshrouqClient(CFG, async (url, init) => {
    seen.push({ url, body: JSON.parse(init.body), signal: init.signal });
    return new Response(JSON.stringify(rateOk(13.2).data), { status: 200 });
  });
  const res = await client.rate(24.7, 46.6);
  assert.equal(seen[0].url, `${CFG.baseUrl}${CFG.token}/orders/get-rate`);
  assert.deepEqual(seen[0].body, { pickup_id: 9999927653021, delivery_lat: 24.7, delivery_lng: 46.6 });
  assert.ok(seen[0].signal, "الاتصال بمهلة");
  assert.deepEqual(rateFromResponse(res), { distanceKm: 13.2, fees: 18.11, extraFees: 0, totalFees: 18.11 });

  // لا يرد أبداً: بعد المهلة يرجع «timeout» ولا يرمي، ويُقطع الاتصال
  let aborted = false;
  const slow = alshrouqClient(CFG, (url, init) => new Promise((_, reject) => {
    init.signal.addEventListener("abort", () => { aborted = true; reject(new Error("aborted")); });
  }));
  const late = await slow.rate(24.7, 46.6, 20);
  assert.equal(late.ok, false);
  assert.equal(late.message, "timeout");
  assert.ok(aborted);
  assert.equal(RATE_TIMEOUT_MS, 4000);
});

test("نطاق الطريق: أقل من 15 مغطى، و15 تماماً مغطى، وأكثر منها خارج النطاق", async () => {
  for (const [distance, covered] of [[13, true], [15, true], ["15.00", true], [15.01, false], [27.4, false]]) {
    const out = await checkCoverage(at(), { store: companyStore(), client: rateClient(rateOk(distance)), maxKm: 15 });
    assert.equal(out.covered, covered, String(distance));
    assert.equal(out.distanceKm, Number(distance));
  }
  const out = await checkCoverage(at(), { store: companyStore(), client: rateClient(rateOk(13)) });
  assert.deepEqual(out, { covered: true, distanceKm: 13, fees: 18.11, extraFees: 0, totalFees: 18.11 });
  // المتغير ALSHROUQ_MAX_KM، وبدونه أو بقيمة غير صالحة 15
  assert.equal(coverageMaxKm({}), 15);
  assert.equal(coverageMaxKm({ ALSHROUQ_MAX_KM: "12" }), 12);
  assert.equal(coverageMaxKm({ ALSHROUQ_MAX_KM: "abc" }), 15);
  assert.equal(coverageMaxKm({ ALSHROUQ_MAX_KM: "0" }), 15);
  const strict = await checkCoverage(at(), { store: companyStore(), client: rateClient(rateOk(13)), maxKm: 12 });
  assert.equal(strict.covered, false);
});

test("نطاق الطريق: خطؤهم أو بطؤهم أو رد غريب «غير معروف»، ولا يرمي", async () => {
  const cases = [
    [{ ok: false, status: 401, data: { message: "Invalid token" }, message: "Invalid token" }, "http-401"],
    [{ ok: false, status: 422, data: { status: false, message: "Pickup not found" }, message: "Pickup not found" }, "http-422"],
    [{ ok: true, status: 200, data: { status: false, message: "Unactive branch" }, message: "Unactive branch" }, "http-200"],
    [{ ok: false, status: 0, data: {}, message: "timeout" }, "timeout"],
    [{ ok: false, status: 0, data: {}, message: "network" }, "network"],
    [{ ok: true, status: 200, data: {}, message: "" }, "invalid-response"],
    [{ ok: true, status: 200, data: { status: true, data: { distance: "abc" } }, message: "" }, "invalid-response"],
    [{ ok: true, status: 200, data: { status: true, data: { distance: null } }, message: "" }, "invalid-response"],
    [{ ok: true, status: 200, data: { status: true, data: { distance: -3 } }, message: "" }, "invalid-response"],
    [{ ok: true, status: 200, data: "<html>", message: "" }, "invalid-response"],
  ];
  for (const [reply, reason] of cases) {
    const out = await checkCoverage(at(), { store: companyStore(), client: rateClient(reply) });
    assert.deepEqual(out, { unknown: true, reason }, reason);
  }
  const thrower = { rate: async () => { throw new Error("boom"); } };
  assert.deepEqual(await checkCoverage(at(), { store: companyStore(), client: thrower }), { unknown: true, reason: "error" });
  // تعذّر قراءة إعدادنا أيضاً لا يوقف الطلب
  const broken = { ...companyStore(), getDeliverySettings: async () => { throw new Error("firestore down"); } };
  assert.deepEqual(await checkCoverage(at(), { store: broken, client: rateClient(rateOk(40)) }), { unknown: true, reason: "settings" });
});

test("نطاق الطريق: لا سؤال خارج وضع الشركة، أو بربط مطفأ، أو بلا إعداد", async () => {
  const client = rateClient(rateOk(40));
  assert.deepEqual(await checkCoverage(at(), { store: companyStore({ mode: "full" }), client }), { skipped: true });
  assert.deepEqual(await checkCoverage(at(), { store: companyStore({ mode: "whatsapp" }), client }), { skipped: true });
  assert.deepEqual(await checkCoverage(at(), { store: companyStore({ enabled: false }), client }), { skipped: true });
  assert.deepEqual(await checkCoverage(at(), { store: companyStore(), client: null }), { skipped: true });
  // إعداد المطعم المقروء عند الطلب يُستعمل كما هو
  assert.deepEqual(await checkCoverage(at(), { store: companyStore(), settings: { driverSystemMode: "full" }, client }), { skipped: true });
  assert.equal(client.calls.length, 0);
});

test("نطاق الطريق: الموقع نفسه سؤال واحد في 10 دقائق، والفشل لا يُحفظ", async () => {
  let clock = 0;
  const cache = memoCache(COVERAGE_TTL_MS, () => clock);
  const client = rateClient(rateOk(9));
  const ctx = { store: companyStore(), client, cache };
  await checkCoverage(at(24.71361, 46.67531), ctx);
  const again = await checkCoverage(at(24.71364, 46.67529), ctx);
  assert.equal(again.covered, true);
  assert.equal(client.calls.length, 1, "الفرق أقل من الخانة الرابعة");
  await checkCoverage(at(24.7200, 46.6753), ctx);
  assert.equal(client.calls.length, 2, "موقع آخر");
  clock = COVERAGE_TTL_MS + 1;
  await checkCoverage(at(24.71361, 46.67531), ctx);
  assert.equal(client.calls.length, 3, "بعد انتهاء المدة");
  assert.equal(COVERAGE_TTL_MS, 10 * 60_000);

  const failing = rateClient({ ok: false, status: 0, data: {}, message: "timeout" });
  const ctx2 = { store: companyStore(), client: failing, cache: memoCache(COVERAGE_TTL_MS, () => 0) };
  await checkCoverage(at(25, 46), ctx2);
  await checkCoverage(at(25, 46), ctx2);
  assert.equal(failing.calls.length, 2);
});

test("نطاق الطريق عند الطلب: خارج المسافة يُرفض برسالة النطاق، والمغطى تُحفظ مسافته ورسومهم", () => {
  const priced = { orderType: "delivery", total: 50 };
  assert.throws(
    () => withRoute(priced, { covered: false, distanceKm: 22 }, NOW),
    (e) => e instanceof OrderRejected && e.code === "outside-service-area" && e.message === "عذراً، موقعك خارج نطاق التوصيل المتاح",
  );
  const routed = withRoute(priced, { covered: true, distanceKm: 13, fees: 18.11, extraFees: 0, totalFees: 18.11 }, NOW);
  assert.deepEqual(routed.deliveryRoute, { distanceKm: 13, fees: 18.11, extraFees: 0, totalFees: 18.11, checkedAt: NOW.toISOString() });
  assert.equal(routed.total, 50, "لا يمس المال");
  assert.deepEqual(withRoute(priced, { unknown: true, reason: "timeout" }, NOW), priced);
  assert.deepEqual(withRoute(priced, { skipped: true }, NOW), priced);
});

test("نطاق الطريق للعميل: مغطى أو لا مع المسافة، بلا رسوم، وغير المعروف مغطى", async () => {
  const ctx = (reply, over) => ({ store: companyStore(over), client: rateClient(reply) });
  const inside = await processCoverage({ lat: 24.71, lng: 46.67 }, ctx(rateOk(13)));
  assert.deepEqual(inside, { status: 200, body: { covered: true, distanceKm: 13 } });
  const outside = await processCoverage({ lat: 24.71, lng: 46.67 }, ctx(rateOk(16.4)));
  assert.deepEqual(outside, { status: 200, body: { covered: false, distanceKm: 16.4 } });
  const down = await processCoverage({ lat: 24.71, lng: 46.67 }, ctx({ ok: false, status: 401, data: {}, message: "" }));
  assert.deepEqual(down, { status: 200, body: { covered: true, unknown: true } });
  const own = await processCoverage({ lat: 24.71, lng: 46.67 }, ctx(rateOk(40), { mode: "full" }));
  assert.deepEqual(own, { status: 200, body: { covered: true, unknown: true } });
  for (const bad of [{}, { lat: "24.7", lng: 46 }, { lat: 91, lng: 46 }, { lat: 24, lng: 181 }, { lat: 0, lng: 0 }, { lat: NaN, lng: 46 }, null]) {
    assert.equal((await processCoverage(bad, ctx(rateOk(1)))).status, 400, JSON.stringify(bad));
  }
  for (const r of [inside, outside, down]) {
    assert.ok(!JSON.stringify(r.body).match(/fee/i), "لا رسوم للعميل");
  }
});
