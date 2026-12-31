// ربط التوصيل مع الشروق (D-050): الإرسال والمبلغ والحالات والإلغاء والفحص الدوري، بلا شبكة
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyStatus, cancelDelivery, collection, createPayload, deliveryConfig, dispatchOrder, driverDetails, formatPhone,
  processDeliverySettings, processDeliverySync, processDeliveryWebhook, runDeliveryCheck, MAX_ATTEMPTS,
} from "./delivery.js";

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
