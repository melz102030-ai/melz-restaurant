// بوت تيليجرام: رسالة واحدة لكل حالة، ولا جواب لغير المجموعة المربوطة، ولا بيانات عميل.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  answer, balanceStep, businessDayStart, handleUpdate, processTelegramSettings, refundDue, runAlerts, salesText,
  quotaDayStart, validWebhook, webhookSecret, workEnd,
} from "./telegram.js";
import worker from "./worker.js";

const NOW = new Date("2026-12-12T12:01:00Z");
const ago = (minutes) => new Date(NOW.getTime() - minutes * 60_000).toISOString();
const TOKEN = "123:test-token";
const env = { ONLINE_PAYMENTS: "test", FIREBASE_PROJECT_ID: "melz-staging", MOYASAR_SECRET_KEY: ["sk", "test", "x"].join("_"), TELEGRAM_BOT_TOKEN: TOKEN };
const NAME = "فهد السري";
const PHONE = "0512345678";

const order = (over = {}) => ({
  id: "chk_0000000000000001", orderNumber: 1453, status: "pending", orderType: "pickup", paymentMethod: "mada", paymentStatus: "paid",
  total: 35, paidAmount: 35, customerName: NAME, customerPhone: PHONE, createdAt: ago(20), updatedAt: ago(1),
  paymentId: "aaaa-bbbb-734102cfe2b0", items: [{ name: "برجر", quantity: 2 }], ...over,
});

function setup({ orders = [], tickets = [], checkouts = [], recon = [], config = {}, balance = null, settings = {}, fail = false } = {}) {
  const s = {
    config: config && { chatId: "-100", chatTitle: "الإدارة", botUsername: "melz_bot", ...config },
    alerts: new Map(), sent: [], calls: [], balanceCalls: 0, fail, orders, checkouts, balance,
  };
  const ctx = {
    env, now: NOW, slow: true,
    telegram: async (method, body) => {
      s.calls.push([method, body]);
      if (method === "getMe") return { ok: true, result: { username: "melz_bot" } };
      if (method === "sendMessage") {
        if (s.fail) return { ok: false, error: "Forbidden: bot was kicked" };
        s.sent.push(body);
        return { ok: true, result: { message_id: s.sent.length } };
      }
      return { ok: true, result: true };
    },
    reads: async () => { s.readsCalls = (s.readsCalls ?? 0) + 1; return s.reads ?? null; },
    balance: async () => { s.balanceCalls++; return s.balance; },
    // لا دوال لتعديل الطلبات هنا: أي محاولة تُفشل الاختبار
    store: {
      getTelegram: async () => s.config,
      saveTelegram: async (f) => { s.config = { ...s.config, ...f }; },
      knownAlerts: async (keys) => keys.filter((k) => s.alerts.has(k)),
      claimAlert: async (k, f) => (s.alerts.has(k) ? false : (s.alerts.set(k, f), true)),
      releaseAlert: async (k) => s.alerts.delete(k),
      listDueReminders: async (now) => [...s.alerts].filter(([, a]) => a.remindAt && a.remindAt <= now).map(([id, a]) => ({ id, ...a })),
      updateAlert: async (k, f) => s.alerts.set(k, { ...s.alerts.get(k), ...f }),
      listAlertsSince: async (d) => [...s.alerts].filter(([, a]) => new Date(a.createdAt) >= d).map(([id, a]) => ({ id, ...a })),
      listOpenAlerts: async () => [...s.alerts].filter(([, a]) => a.open === true).map(([id, a]) => ({ id, ...a })),
      getOrders: async (ids) => s.orders.filter((o) => ids.includes(o.id)),
      getTickets: async (ids) => tickets.filter((t) => ids.includes(t.id)),
      getReconciliations: async (ids) => recon.filter((r) => ids.includes(r.id)),
      listPendingOrders: async () => s.orders.filter((o) => o.paymentOpen),
      listWaitingCustomer: async (d) => s.orders.filter((o) => o.unavailableAt && new Date(o.unavailableAt) >= d),
      listPreparingOrders: async () => s.orders.filter((o) => ["pending", "confirmed", "preparing"].includes(o.status)),
      listStaffEvents: async () => (s.staffEvents ?? []).filter((e) => !e.announced),
      markStaffEvent: async (id) => { (s.staffEvents ?? []).find((e) => e.id === id).announced = true; },
      listProviderRefundsSince: async (d) => s.checkouts.filter((c) => c.providerRefundedAt && new Date(c.providerRefundedAt) >= d),
      listCheckoutsToAlert: async () => s.checkouts.filter((c) => c.needsAlert),
      updateCheckout: async (id, f) => Object.assign(s.checkouts.find((c) => c.id === id), f),
      getCheckout: async (id) => s.checkouts.find((c) => c.id === id) ?? null,
      listCancelledPaid: async () => s.orders.filter((o) => o.status === "cancelled" && o.paymentStatus === "paid"),
      listPaidOnline: async () => s.orders.filter((o) => o.paymentStatus === "paid"),
      listOrdersUpdatedSince: async (d) => s.orders.filter((o) => new Date(o.updatedAt) >= d),
      listOpenTickets: async () => tickets.filter((t) => t.status === "open"),
      listTicketsSince: async (d) => tickets.filter((t) => new Date(t.createdAt) >= d),
      listOpenReconciliations: async () => recon.filter((r) => r.status === "diff" && !r.reviewedAt),
      getSettings: async () => settings,
      getOrder: async (id) => s.orders.find((o) => o.id === id) ?? null,
      getOrderByNumber: async (n) => s.orders.find((o) => o.orderNumber === n) ?? null,
      listOrdersCreated: async (a, b) => s.orders.filter((o) => new Date(o.createdAt) >= a && new Date(o.createdAt) < b),
    },
  };
  return { s, ctx, texts: () => s.sent.map((m) => m.text) };
}

test("رصيد الرسائل: عند 20 ثم 15 ثم 10 ثم 5 ثم كل نقطة، ويعود بعد الشحن", () => {
  let alerted = null;
  const at = [];
  for (let v = 25; v >= 0; v--) {
    const step = balanceStep(alerted, v);
    if (step.alert) at.push(v);
    alerted = step.alerted;
  }
  assert.deepEqual(at, [20, 15, 10, 5, 4, 3, 2, 1, 0]);
  // نزل دفعة واحدة من 22 إلى 7: رسالة واحدة
  assert.deepEqual(balanceStep(null, 7), { alert: true, alerted: 10 });
  assert.deepEqual(balanceStep(10, 6), { alert: false, alerted: 10 });
  // شُحن ثم نزل: يُنبّه من جديد
  assert.deepEqual(balanceStep(3, 500), { alert: false, alerted: null });
  assert.deepEqual(balanceStep(null, 20), { alert: true, alerted: 20 });
});

test("الرصيد: يُقرأ كل 30 دقيقة، وكل دقيقتين عند الاقتراب، وفشل الإرسال لا يضيّع التنبيه", async () => {
  const far = setup({ balance: 100, config: { balance: { value: 100, alerted: null, checkedAt: ago(20) } } });
  await runAlerts(far.ctx);
  assert.equal(far.s.balanceCalls, 0);

  const near = setup({ balance: 5, config: { balance: { value: 6, alerted: 10, checkedAt: ago(2) } }, fail: true });
  await runAlerts(near.ctx);
  assert.equal(near.s.config.balance.alerted, 10);
  near.s.fail = false;
  near.ctx.now = new Date(NOW.getTime() + 2 * 60_000);
  await runAlerts(near.ctx);
  assert.equal(near.s.config.balance.alerted, 5);
  assert.match(near.texts()[0], /رصيد رسائل التحقق: 5 نقطة/);
});

test("دفعة لم تتأكد: بعد 5 دقائق، ورسالة واحدة ولو تكررت الدورة", async () => {
  const t = setup({ orders: [
    order({ paymentStatus: "pending", paymentOpen: true, createdAt: ago(6), paymentCheck: "not-paid" }),
    order({ id: "chk_0000000000000002", orderNumber: 1454, paymentStatus: "pending", paymentOpen: true, createdAt: ago(3) }),
  ] });
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 1);
  assert.match(t.texts()[0], /#1453 · 35\.00 ر\.س · مدى/);
});

test("مبلغ يُسترجع: للملغى والناقص، وتذكير بعد ساعتين إن لم يُسترجع، ولا تذكير بعد استرجاعه", async () => {
  const cancelled = order({ status: "cancelled" });
  const t = setup({ orders: [cancelled, order({ id: "chk_0000000000000002", orderNumber: 1454, total: 30 })] });
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 2);
  assert.match(t.texts()[0], /#1453 \(ملغى\) · 35\.00/);
  assert.match(t.texts()[1], /#1454 \(نقصت أصنافه\) · 5\.00/);

  t.s.orders[1].refundedAmount = 5;
  await runAlerts(t.ctx);
  assert.match(t.s.sent.pop().text, /تم الاسترجاع: 5\.00/);
  t.ctx.now = new Date(NOW.getTime() + 121 * 60_000);
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 3);
  assert.match(t.texts()[2], /تذكير.*\n.*#1453/);
});

test("عند انتهاء الحالة يرد البوت على رسالتها مرة واحدة، ولا يرد قبل انتهائها", async () => {
  const tickets = [{ id: "t1", status: "open", category: "شكوى", createdAt: ago(1), messages: [] }];
  const recon = [{ id: "2026-12-11", status: "diff", diffsCount: 1, diffKey: "k", diffs: [] }];
  const t = setup({ tickets, recon, orders: [
    order({ status: "cancelled" }),
    order({ id: "chk_0000000000000002", orderNumber: 1454, paymentStatus: "pending", paymentOpen: true }),
    order({ id: "chk_0000000000000003", orderNumber: 1455, paymentStatus: "pending", paymentOpen: true }),
  ] });
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 5);
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 5);
  const original = (pattern) => t.s.sent.findIndex((m) => pattern.test(m.text)) + 1;
  const refundId = original(/#1453/);

  // استُرجع من الإدارة أو من لوحة ميسر: البوت يقرأ الطلب نفسه
  Object.assign(t.s.orders[0], { paymentStatus: "refunded", refundedAmount: 35, refundedAt: "2026-12-12T17:40:00Z" });
  Object.assign(t.s.orders[1], { paymentStatus: "paid", paymentOpen: false, paidAt: "2026-12-12T06:05:00Z" });
  Object.assign(t.s.orders[2], { status: "cancelled" });
  tickets[0].status = "closed";
  recon[0].reviewedAt = NOW.toISOString();
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  const replies = t.s.sent.slice(5);
  assert.equal(replies.length, 5);
  const to = (id) => replies.find((m) => m.reply_parameters.message_id === id).text;
  assert.match(to(refundId), /تم الاسترجاع: 35\.00 ر\.س، 8:40 م/);
  assert.match(to(original(/#1454/)), /تأكد الدفع، 9:05 ص/);
  assert.match(to(original(/#1455/)), /أُلغي الطلب/);
  assert.match(to(original(/طلب دعم جديد/)), /أُغلق طلب الدعم/);
  assert.match(to(original(/فروقات في مطابقة/)), /تمت المراجعة/);
});

test("نقص أصناف ثم إلغاء: رد واحد بالمبلغ الأخير", async () => {
  const t = setup({ orders: [order({ total: 30 })] });
  await runAlerts(t.ctx);
  t.s.orders[0].status = "cancelled";
  t.ctx.now = new Date(NOW.getTime() + 60_000);
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 2);
  Object.assign(t.s.orders[0], { paymentStatus: "refunded", refundedAmount: 35 });
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 3);
  assert.match(t.texts()[2], /تم الاسترجاع: 35\.00/);
  assert.equal(t.s.sent[2].reply_parameters.message_id, 2);
});

test("فشل الرد يُعاد، وإيقاف النوع يغلق الحالة بلا رد", async () => {
  const t = setup({ orders: [order({ status: "cancelled" })] });
  await runAlerts(t.ctx);
  Object.assign(t.s.orders[0], { paymentStatus: "refunded", refundedAmount: 35 });
  t.s.fail = true;
  await runAlerts(t.ctx);
  t.s.fail = false;
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 2);

  const off = setup({ orders: [order({ status: "cancelled" })] });
  await runAlerts(off.ctx);
  Object.assign(off.s.orders[0], { paymentStatus: "refunded", refundedAmount: 35 });
  off.s.config.alerts = { refund: false };
  await runAlerts(off.ctx);
  assert.equal(off.s.sent.length, 1);
  assert.equal([...off.s.alerts.values()][0].open, false);
});

test("الدورة العادية كل دقيقة: الحديث يصل فوراً ويُرد عليه، بلا قراءة القوائم الكاملة", async () => {
  const tickets = [{ id: "t1", status: "open", category: "شكوى", createdAt: ago(1), messages: [] }];
  const t = setup({ tickets, orders: [order({ status: "cancelled" })] });
  t.ctx.slow = false;
  for (const heavy of ["listCancelledPaid", "listOpenTickets", "listOpenReconciliations", "listOpenAlerts", "listDueReminders"]) {
    t.ctx.store[heavy] = () => assert.fail(heavy);
  }
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 2);
  tickets[0].status = "closed";
  Object.assign(t.s.orders[0], { paymentStatus: "refunded", refundedAmount: 35 });
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 4);
});

test("حالة قديمة وطلب أُلغي بساعة جهاز خاطئة: تلتقطهما الدورة الشاملة", async () => {
  const t = setup({ orders: [order({ status: "cancelled", updatedAt: ago(300) })] });
  t.ctx.slow = false;
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 0);
  t.ctx.slow = true;
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 1);
  Object.assign(t.s.orders[0], { paymentStatus: "refunded", refundedAmount: 35 });
  t.ctx.now = new Date(NOW.getTime() + 3 * 60 * 60_000);
  t.ctx.slow = false;
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 1);
  t.ctx.slow = true;
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 2);
});

test("القراءات: تنبيه عند 50% و75% و90% مرة لكل حد في اليوم، ويبدأ من جديد بعد التجدد", async () => {
  const t = setup();
  const at = async (value, minutes = 0) => {
    t.s.reads = value;
    t.ctx.now = new Date(NOW.getTime() + minutes * 60_000);
    const before = t.s.sent.length;
    await runAlerts(t.ctx);
    return t.texts().slice(before).join();
  };
  assert.equal(await at(24_999), "");
  assert.match(await at(25_100), /25,100 من 50,000 \(50%\)/);
  assert.equal(await at(30_000), "");
  assert.match(await at(46_000), /92%/);
  assert.equal(await at(49_000), "");
  // اليوم التالي بعد التجدد
  assert.equal(await at(100, 24 * 60), "");
  assert.match(await at(26_000, 24 * 60 + 10), /52%/);
  // تعذّر القراءة لا يرسل شيئاً، والسؤال عنها يقول ذلك صراحة
  assert.equal(await at(null), "");
  assert.match(await answer(t.ctx, "قراءات قاعدة البيانات"), /تعذّرت/);
  // سبب التعذّر من Google يظهر في الرد، ولا يُحسب رقماً في التنبيه
  assert.equal(await at("denied"), "");
  assert.match(await answer(t.ctx, "قراءات القاعدة"), /Monitoring Viewer/);
  t.s.reads = "disabled";
  assert.match(await answer(t.ctx, "قراءات القاعدة"), /غير مفعّلة/);

  const off = setup({ config: { alerts: { reads: false } } });
  off.s.reads = 49_000;
  await runAlerts(off.ctx);
  assert.equal(off.s.sent.length, 0);
});

test("يوم الحد يبدأ منتصف الليل بتوقيت المحيط الهادئ، صيفاً وشتاءً", () => {
  assert.equal(quotaDayStart(new Date("2026-12-12T12:01:05.250Z")).toISOString(), "2026-12-12T08:00:00.000Z");
  assert.equal(quotaDayStart(new Date("2026-12-12T07:59:00Z")).toISOString(), "2026-12-11T08:00:00.000Z");
  assert.equal(quotaDayStart(new Date("2026-07-12T12:00:00Z")).toISOString(), "2026-07-12T07:00:00.000Z");
});

test("رصيد الرسائل في التجريبي: لا رصيد لها، لا خطأ قراءة", async () => {
  const t = setup();
  t.s.balance = null;
  t.ctx.env = { ...t.ctx.env, FIREBASE_PROJECT_ID: "melz-staging" };
  assert.match(await answer(t.ctx, "رصيد"), /فلا رصيد لها/);
  t.ctx.env = { ...t.ctx.env, FIREBASE_PROJECT_ID: "melz-live" };
  assert.match(await answer(t.ctx, "رصيد"), /تعذّرت/);
});

test("PAY-006: الباقي بعد استرداد ميسر يُطلب بتحويل، ويرد البوت بعد تأكيد المدير", async () => {
  const t = setup({ orders: [order({ status: "cancelled", total: 30, refundedAmount: 5 })] });
  await runAlerts(t.ctx);
  assert.match(t.texts()[0], /بتحويل منكم[\s\S]*30\.00[\s\S]*أكّدوه/);
  assert.match(await answer(t.ctx, "استرجاع"), /30\.00 ر\.س · بتحويل منكم/);
  // D-032: رسالة باسم من أكّد الإرجاع، بدل الرد على التنبيه
  t.s.checkouts.push({ id: "chk_0000000000000001", adminRefundedHalalas: 500, adminRefundedByName: "خالد", manualRefundedHalalas: 3000, manualRefundedByName: "سعد" });
  Object.assign(t.s.orders[0], { paymentStatus: "refunded", manualRefundedAmount: 30, manualRefundedAt: "2026-12-12T17:40:00Z" });
  await runAlerts(t.ctx);
  assert.ok(t.texts().slice(1).some((x) => /إرجاع بتحويل من المطعم\nالطلب #1453 · 30\.00 ر\.س\nأكّده: سعد$/.test(x)), t.texts().join("\n---\n"));
  assert.ok(!t.texts().some((x) => /تم الاسترجاع/.test(x)));
});

test("زر «فتح الاسترجاع» في تنبيه الاسترجاع وتذكيره، وبلا عنوان للإدارة لا زر", async () => {
  const t = setup({ orders: [order({ status: "cancelled" })] });
  t.ctx.env = { ...env, ADMIN_URL: "https://admin.test" };
  await runAlerts(t.ctx);
  t.ctx.now = new Date(NOW.getTime() + 121 * 60_000);
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 2);
  for (const m of t.s.sent) {
    assert.equal(m.reply_markup.inline_keyboard[0][0].url, "https://admin.test/#/admin/orders?tab=refunds");
  }
  const bare = setup({ orders: [order({ status: "cancelled" })] });
  await runAlerts(bare.ctx);
  assert.equal(bare.s.sent[0].reply_markup, undefined);
  assert.match(bare.texts()[0], /من الإدارة: الطلبات/);
});

test("الطلب النقدي الملغى والتحويل لا يظهران في الاسترجاع", () => {
  assert.equal(refundDue(order({ status: "cancelled", paymentMethod: "cash" })), 0);
  assert.equal(refundDue(order({ status: "cancelled", paymentMethod: "manualBankTransfer" })), 0);
  assert.equal(refundDue(order()), 0);
  assert.equal(refundDue(order({ status: "cancelled", refundedAmount: 5 })), 30);
});

test("D-031: استرداد من لوحة ميسر لا من زر الإدارة: تنبيه أياً كانت حالة الطلب، وما أجراه الزر لا يُنبَّه", async () => {
  const refunded = (over) => order({ paymentStatus: "refunded", refundedAmount: 35, refundedAt: ago(4), updatedAt: ago(4), ...over });
  const t = setup({
    orders: [
      refunded({ status: "preparing" }),
      refunded({ id: "chk_done", orderNumber: 1454, status: "delivered", paymentStatus: "paid", refundedAmount: 10 }),
      refunded({ id: "chk_admin", orderNumber: 1455, status: "cancelled" }),
      refunded({ id: "chk_part", orderNumber: 1456, status: "cancelled", paymentStatus: "paid", refundedAmount: 30 }),
      refunded({ id: "chk_new", orderNumber: 1457, status: "delivered", refundedAt: ago(1), updatedAt: ago(1) }),
    ],
    // ما سجّله إشعار ميسر في جلسة الدفع، وما سجّله زر الإدارة
    checkouts: [
      { id: "chk_0000000000000001", providerRefundedHalalas: 3500, providerRefundedAt: ago(4) },
      { id: "chk_done", providerRefundedHalalas: 1000, providerRefundedAt: ago(4) },
      { id: "chk_admin", providerRefundedHalalas: 3500, providerRefundedAt: ago(4), adminRefundedHalalas: 3500 },
      { id: "chk_part", providerRefundedHalalas: 3000, providerRefundedAt: ago(4), adminRefundedHalalas: 2000 },
      { id: "chk_new", providerRefundedHalalas: 3500, providerRefundedAt: ago(1) },
      // حُذف طلبها، ويبقى أثرها (مراجعة 2026-12-18، البند 3)
      { id: "chk_gone", providerRefundedHalalas: 3500, providerRefundedAt: ago(4) },
    ],
  });
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  const texts = t.texts().filter((x) => /لوحة ميسر/.test(x));
  assert.equal(texts.length, 4, texts.join("\n---\n"));
  assert.ok(texts.some((x) => /طلب محذوف · 35\.00 ر\.س\nإن لم تعرفوا من أجراه/.test(x)), "الطلب المحذوف يُنبَّه عنه");
  assert.match(texts.find((x) => x.includes("#1453")), /استرداد من لوحة ميسر، لا من زر «استرجاع»\nالطلب #1453 \(قيد التحضير\) · 35\.00 ر\.س\nأوقفوا تحضيره أو ألغوه/);
  assert.match(texts.find((x) => x.includes("#1454")), /\(تم التسليم\) · 10\.00 ر\.س\nإن لم تعرفوا من أجراه/);
  // الزر استرد 20 وزادت اللوحة 10
  assert.match(texts.find((x) => x.includes("#1456")), /· 10\.00 ر\.س/);
  assert.ok(!texts.some((x) => x.includes("#1455")), "ما أجراه زر الإدارة لا يُنبَّه");

  // الحديث ينتظر حتى يكمل زر الإدارة، ثم يُنبَّه إن لم يكن منه
  t.ctx.now = new Date(NOW.getTime() + 3 * 60_000);
  await runAlerts(t.ctx);
  assert.ok(t.texts().some((x) => /#1457 \(تم التسليم\)/.test(x)));

  const sent = t.s.sent.length;
  t.s.orders[0].status = "cancelled";
  await runAlerts(t.ctx);
  assert.match(t.texts().slice(sent).join(), /أُلغي الطلب/);
  assert.ok(!t.texts().slice(sent).some((x) => /سُلّم الطلب/.test(x)), "المسلَّم قبل التنبيه لا يُرد عليه");
});

test("PAY-008: رسالة لكل دفعة زائدة مرة واحدة، ودفعة تصل أثناء الإرسال لا يضيع تنبيهها", async () => {
  const t = setup({ checkouts: [{ id: "c1", needsAlert: true, total: 35, paymentId: "p-0", duplicatePaymentIds: ["x-y-111111111111", "x-y-222222222222"] }] });
  const send = t.ctx.telegram;
  let added = false;
  t.ctx.telegram = async (method, body) => {
    const r = await send(method, body);
    // وصلت دفعة ثالثة بين قراءة الجلسة وحفظ ما أُرسل
    if (method === "sendMessage" && !added) {
      added = true;
      Object.assign(t.s.checkouts[0], { duplicatePaymentIds: [...t.s.checkouts[0].duplicatePaymentIds, "x-y-333333333333"], needsAlert: true });
    }
    return r;
  };
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 2);
  assert.equal(t.s.checkouts[0].needsAlert, true);
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  assert.deepEqual(t.texts().map((x) => x.match(/\d{12}/)[0]), ["111111111111", "222222222222", "333333333333"]);
  assert.equal(t.s.checkouts[0].needsAlert, false);
});

test("دفعة غير مطابقة ومكررة، وطلب دعم، وفروقات المطابقة: رسالة لكل منها", async () => {
  const t = setup({
    checkouts: [
      { id: "c1", needsAlert: true, total: 35, mismatchPaymentId: "x-y-111111111111" },
      { id: "c2", needsAlert: true, total: 20, mismatchPaymentId: "x", duplicatePaymentId: "x-y-222222222222" },
    ],
    tickets: [{ id: "t1", status: "open", category: "شكوى", createdAt: ago(1), customerName: NAME, messages: [{ senderRole: "customer", text: `رقمي ${PHONE}` }] }],
    recon: [{ id: "2026-12-11", status: "diff", diffsCount: 1, diffKey: "k", diffs: [{ type: "amount", orderNumber: 1453, ours: 35, moyasar: 30 }] }],
  });
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  // c2 فيها دفعتان: مخالفة (x) ومكررة، فلكل منهما رسالة
  assert.equal(t.s.sent.length, 5);
  const text = t.texts().join("\n");
  assert.match(text, /لا تطابق الطلب\n.*111111111111/);
  assert.match(text, /مكررة.*\n.*222222222222/);
  assert.match(text, /طلب دعم جديد\nشكوى/);
  assert.match(text, /المبلغ مختلف #1453: عندنا 35\.00 ر\.س، في ميسر 30\.00/);
});

test("ORD-013: عميل لم يرد على نقص أصناف: تنبيه واحد بعد 5 دقائق، ورد عند انتهاء الحالة", async () => {
  const waiting = (over = {}) => order({ paymentMethod: "cash", paymentStatus: "pending", status: "pending", unavailableItemIds: ["a"], unavailableAt: ago(6), ...over });
  const t = setup({ orders: [waiting()] });
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 1);
  assert.match(t.texts()[0], /لم يرد[^]*1453/);
  Object.assign(t.s.orders[0], { unavailableItemIds: [], unavailableAt: null });
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 2);
  assert.match(t.texts()[1], /رد العميل/);

  const cancelled = setup({ orders: [waiting()] });
  await runAlerts(cancelled.ctx);
  cancelled.s.orders[0].status = "cancelled";
  await runAlerts(cancelled.ctx);
  assert.match(cancelled.texts()[1], /أُلغي/);

  for (const over of [{ unavailableAt: ago(4) }, { unavailableItemIds: [] }, { status: "cancelled" }, { status: "outForDelivery" }]) {
    const quiet = setup({ orders: [waiting(over)] });
    await runAlerts(quiet.ctx);
    assert.equal(quiet.s.sent.length, 0, JSON.stringify(over));
  }
});

test("D-038: تقرير المبيعات مرة واحدة عند نهاية العمل، لا عند الاستراحة بين فترتين", async () => {
  const week = (shifts) => ({ workingHours: Object.fromEntries(["sun", "mon", "tue", "wed", "thu", "fri", "sat"].map((d) => [d, shifts])) });
  const twoShifts = week([{ open: "12:00", close: "15:00" }, { open: "18:00", close: "03:30" }]);
  // 03:30 بتوقيت الرياض يوم 13 ديسمبر، ويوم العمل بدأ 03:30 يوم 12
  const close = Date.parse("2026-12-13T00:30:00Z");
  assert.deepEqual(workEnd(twoShifts, new Date(close + 5 * 60_000)), { start: Date.parse("2026-12-12T00:30:00Z"), end: close });

  const orders = [
    order({ id: "a", status: "delivered", total: 35, createdAt: "2026-12-12T15:00:00Z" }),
    order({ id: "b", status: "cancelled", paymentMethod: "cash", paymentStatus: "pending", createdAt: "2026-12-12T16:00:00Z" }),
    order({ id: "c", status: "delivered", total: 99, createdAt: "2026-12-12T00:00:00Z" }), // يوم العمل السابق
  ];
  const at = (ms) => new Date(ms);
  const t = setup({ orders, settings: twoShifts });
  t.ctx.now = at(close + 2 * 60_000);
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 1);
  assert.equal(t.texts()[0], "[تجريبي] مبيعات اليوم\nالمُسلَّمة: 1 · 35.00 ر.س\nإلكتروني: 1 · 35.00 ر.س\nالملغاة: 1");

  // الاستراحة 15:00 ليست نهاية العمل، وبعد نصف ساعة من الإغلاق يفوت
  for (const ms of [Date.parse("2026-12-12T12:05:00Z"), close + 31 * 60_000, close - 60_000]) {
    const quiet = setup({ orders, settings: twoShifts });
    quiet.ctx.now = at(ms);
    await runAlerts(quiet.ctx);
    assert.equal(quiet.s.sent.length, 0, new Date(ms).toISOString());
  }
  // إغلاق قبل منتصف الليل: 23:00 بتوقيت الرياض
  const evening = setup({ orders: [], settings: week([{ open: "08:00", close: "23:00" }]) });
  evening.ctx.now = at(Date.parse("2026-12-12T20:10:00Z"));
  await runAlerts(evening.ctx);
  assert.match(evening.texts()[0], /مبيعات اليوم\nالمُسلَّمة: 0/);
  // يوم عطلة (12 ديسمبر سبت): لا تقرير
  const off = setup({ orders, settings: { workingHours: { ...twoShifts.workingHours, sat: [] } } });
  off.ctx.now = at(close + 2 * 60_000);
  await runAlerts(off.ctx);
  assert.equal(off.s.sent.length, 0);
  const muted = setup({ orders, settings: twoShifts, config: { alerts: { daily: false } } });
  muted.ctx.now = at(close + 2 * 60_000);
  await runAlerts(muted.ctx);
  assert.equal(muted.s.sent.length, 0);
});

test("D-037: طلب تجاوز وقته ولم يجهز: رسالة واحدة ثم تذكير بعد 10 دقائق، ولا شيء بعد التجهيز", async () => {
  const late = (minutesLate, over = {}) => order({ status: "preparing", estimatedMinutes: 15, estimatedSetAt: ago(15 + minutesLate), ...over });
  const t = setup({ orders: [late(1)] });
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 1);
  assert.equal(t.texts()[0], "[تجريبي] طلب #1453 تجاوز وقته ولم يجهز\nمتأخر 1 د · استلام من الفرع · 35.00 ر.س");
  t.s.orders[0].estimatedSetAt = ago(15 + 11);
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 2);
  assert.equal(t.texts()[1], "[تجريبي] طلب #1453 ما زال لم يجهز · متأخر 11 د");

  // تمديد الوقت من المطبخ يعطي حالة جديدة
  t.s.orders[0].estimatedSetAt = ago(15 + 2);
  t.s.orders[0].estimatedMinutes = 14;
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 3);

  for (const over of [
    { status: "ready" }, { status: "outForDelivery" }, { status: "cancelled" },
    { estimatedMinutes: null }, { estimatedSetAt: null }, { estimatedSetAt: ago(10) },
    { estimatedSetAt: ago(15 + 30) },
  ]) {
    const quiet = setup({ orders: [late(1, over)] });
    await runAlerts(quiet.ctx);
    assert.equal(quiet.texts().filter((x) => /يجهز/.test(x)).length, 0, JSON.stringify(over));
  }
  const off = setup({ orders: [late(1)], config: { alerts: { late: false } } });
  await runAlerts(off.ctx);
  assert.equal(off.s.sent.length, 0);
});

test("D-032: كل استرجاع من الإدارة برسالة باسم من نفّذه، وتنبيه المبلغ يُغلق بلا رد ثانٍ", async () => {
  const t = setup({ orders: [order({ status: "cancelled" })] });
  await runAlerts(t.ctx);
  assert.match(t.texts()[0], /مبلغ يُسترجع للعميل/);
  // الإدارة استرجعت بزرها: الخادم كتب الجلسة ثم الطلب
  t.s.checkouts.push({ id: "chk_0000000000000001", adminRefundedHalalas: 3500, adminRefundedByName: "خالد" });
  Object.assign(t.s.orders[0], { paymentStatus: "refunded", refundedAmount: 35, refundedAt: ago(0), updatedAt: ago(0) });
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  t.ctx.now = new Date(NOW.getTime() + 5 * 60_000);
  await runAlerts(t.ctx);
  const after = t.texts().slice(1);
  assert.equal(after.length, 1, after.join("\n---\n"));
  assert.match(after[0], /^(\[تجريبي\] )?استرجاع من الإدارة\nالطلب #1453 · 35\.00 ر\.س\nبواسطة: خالد$/);

  // الباقي بتحويل من المطعم، وأكّده مدير آخر
  const m = setup({ orders: [order({ status: "cancelled", refundedAmount: 5, manualRefundedAmount: 30, paymentStatus: "refunded", refundedAt: ago(10) })],
    checkouts: [{ id: "chk_0000000000000001", adminRefundedHalalas: 500, adminRefundedByName: "خالد", manualRefundedHalalas: 3000, manualRefundedByName: "سعد" }] });
  await runAlerts(m.ctx);
  assert.ok(m.texts().some((x) => /إرجاع بتحويل من المطعم\nالطلب #1453 · 30\.00 ر\.س\nأكّده: سعد$/.test(x)), m.texts().join("\n---\n"));
  assert.ok(!m.texts().some((x) => /لوحة ميسر/.test(x)));
});

test("D-033: تغييرات الموظفين باسم من فعلها، وإيقاف الأصناف المتتالي رسالة واحدة", async () => {
  const t = setup();
  t.s.staffEvents = [
    { id: "e1", type: "status", text: "المطعم مشغول 30 دقيقة، يعود 9:40 م", by: "k1", byName: "خالد", at: ago(2) },
    { id: "e2", type: "items", names: ["برجر"], by: "k1", byName: "خالد", at: ago(1) },
    { id: "e3", type: "items", names: ["بطاطس", "برجر"], by: "k1", byName: "خالد", at: ago(1) },
    { id: "e4", type: "items", names: ["كولا"], by: "a1", byName: "سعد", at: ago(1) },
    { id: "sys", type: "system", text: "انقطع اتصال المطبخ منذ 3 دقائق", at: ago(1) },
    { id: "old", type: "status", text: "المطعم مغلق", by: "k1", byName: "خالد", at: ago(7 * 60) },
  ];
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  const texts = t.texts().map((x) => x.replace(/^\[تجريبي\] /, ""));
  assert.deepEqual(texts, [
    "المطعم مشغول 30 دقيقة، يعود 9:40 م\nبواسطة: خالد",
    "أُوقف من المنيو: برجر، بطاطس\nبواسطة: خالد",
    "أُوقف من المنيو: كولا\nبواسطة: سعد",
    "انقطع اتصال المطبخ منذ 3 دقائق",
  ]);
  assert.ok(t.s.staffEvents.every((e) => e.announced));

  const off = setup({ config: { alerts: { staff: false } } });
  off.s.staffEvents = [{ id: "x", type: "status", text: "المطعم مغلق", by: "k", byName: "خالد", at: ago(1) }];
  await runAlerts(off.ctx);
  assert.equal(off.s.sent.length, 0);
  assert.equal(off.s.staffEvents[0].announced, true);
});

test("لا اسم عميل ولا جواله ولا نص رسالته في أي تنبيه أو جواب", async () => {
  const t = setup({
    orders: [order({ status: "cancelled" }), order({ id: "chk_0000000000000009", orderNumber: 1460, paymentStatus: "pending", paymentOpen: true }),
      order({ id: "chk_0000000000000010", orderNumber: 1461, unavailableItemIds: ["a"], unavailableAt: ago(6) })],
    tickets: [{ id: "t1", status: "open", category: "شكوى", createdAt: ago(1), customerName: NAME, customerPhone: PHONE, messages: [{ senderRole: "customer", senderName: NAME, text: PHONE }] }],
  });
  await runAlerts(t.ctx);
  for (const q of ["المبيعات", "الطلبات", "طلب 1453", "استرجاع", "دعم", "الاكثر", "معلق", "رصيد", "مفتوح؟"]) t.s.sent.push({ text: await answer(t.ctx, q) });
  assert.ok(t.s.sent.length > 10);
  for (const text of t.texts()) {
    assert.ok(text);
    assert.ok(!text.includes(NAME) && !text.includes(PHONE), text);
  }
});

test("فشل الإرسال: يُعاد في الدورة التالية، ويظهر في الإدارة", async () => {
  const t = setup({ orders: [order({ status: "cancelled" })], fail: true });
  await runAlerts(t.ctx);
  assert.equal(t.s.alerts.size, 0);
  assert.match(t.s.config.lastError, /kicked/);
  t.s.fail = false;
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 1);
  assert.equal(t.s.config.lastError, null);
});

test("إيقاف نوع من الإدارة يوقفه وحده، وبلا ربط لا يُرسل شيء", async () => {
  const off = setup({ orders: [order({ status: "cancelled" })], checkouts: [{ id: "c1", needsAlert: true, total: 1 }], config: { alerts: { refund: false } } });
  await runAlerts(off.ctx);
  assert.equal(off.s.sent.length, 1);
  assert.match(off.texts()[0], /لا تطابق/);

  const none = setup({ orders: [order({ status: "cancelled" })], config: null });
  assert.equal(await runAlerts(none.ctx), 0);
  assert.equal(none.s.calls.length, 0);
});

// ─── الربط والأسئلة ─────────────────────────────────────────────────────────

const admin = { role: "admin", phone: "1", permissions: { settings: true } };
const settingsCall = (t, body, profile = admin, e = env) =>
  processTelegramSettings({ profile, body, webhookUrl: "https://w.test/telegram/webhook" }, { ...t.ctx, env: e });
const message = (text, over = {}) => ({ message: { text, chat: { id: -100, type: "group", title: "الإدارة" }, ...over } });

test("الربط برمز من الإدارة لمرة واحدة، ورمز خاطئ أو منتهٍ لا يربط", async () => {
  const t = setup({ config: null });
  const res = await settingsCall(t, { action: "link" });
  assert.equal(res.status, 200);
  const { code } = res.body;
  assert.match(code, /^[A-Z2-9]{8}$/);
  assert.ok(!JSON.stringify(t.s.config).includes(code));
  const hook = t.s.calls.find(([m]) => m === "setWebhook")[1];
  assert.equal(hook.secret_token, await webhookSecret(env));

  assert.equal(await handleUpdate(message("/link AAAAAAAA"), t.ctx), "link-refused");
  assert.equal(await handleUpdate(message(`/link@melz_bot ${code}`), t.ctx), "linked");
  assert.equal(t.s.config.chatId, "-100");
  assert.equal(await handleUpdate(message(`/link ${code}`, { chat: { id: -200, type: "group" } }), t.ctx), "link-refused");
  assert.equal(t.s.config.chatId, "-100");

  const late = setup({ config: null });
  const second = await settingsCall(late, { action: "link" });
  late.ctx.now = new Date(NOW.getTime() + 11 * 60_000);
  assert.equal(await handleUpdate(message(`/link ${second.body.code}`), late.ctx), "link-refused");
});

test("بعد 5 رموز خاطئة يسقط الرمز الصحيح أيضاً", async () => {
  const t = setup({ config: null });
  const { code } = (await settingsCall(t, { action: "link" })).body;
  for (let i = 0; i < 5; i++) await handleUpdate(message("/link AAAAAAAA"), t.ctx);
  assert.equal(await handleUpdate(message(`/link ${code}`), t.ctx), "link-refused");
});

test("محادثة غير مربوطة لا تأخذ جواباً ولا تنفذ زراً", async () => {
  const t = setup({ orders: [order()] });
  const stranger = { chat: { id: 999, type: "private" } };
  assert.equal(await handleUpdate(message("/sales", stranger), t.ctx), "ignored");
  assert.equal(await handleUpdate({ callback_query: { id: "1", data: "sales", message: stranger } }, t.ctx), "ignored");
  assert.equal(t.s.sent.length, 0);
});

test("في المجموعة يجيب من خاطبه فقط، والأزرار تعمل", async () => {
  const t = setup({ orders: [order()] });
  assert.equal(await handleUpdate(message("كم مبيعات اليوم؟"), t.ctx), "ignored");
  await handleUpdate(message("@melz_bot كم مبيعات اليوم؟"), t.ctx);
  await handleUpdate(message("طلب ١٤٥٣", { reply_to_message: { from: { is_bot: true, username: "melz_bot" } } }), t.ctx);
  await handleUpdate({ callback_query: { id: "1", data: "refunds", message: { chat: { id: -100 } } } }, t.ctx);
  await handleUpdate(message("/start"), t.ctx);
  const [salesReply, one, refunds, menu] = t.s.sent;
  assert.match(salesReply.text, /مبيعات اليوم/);
  assert.match(one.text, /الطلب #1453/);
  assert.match(refunds.text, /لا مبالغ للاسترجاع/);
  assert.ok(menu.reply_markup.inline_keyboard.flat().length >= 11);
});

test("تحوّل المجموعة إلى خارقة ينقل الربط", async () => {
  const t = setup();
  await handleUpdate({ message: { chat: { id: -100 }, migrate_to_chat_id: -100123 } }, t.ctx);
  assert.equal(t.s.config.chatId, "-100123");
});

test("خطأ في القراءة: جواب صريح بلا تفاصيل", async () => {
  const t = setup();
  t.ctx.store.listOrdersCreated = async () => { throw new Error("secret detail"); };
  await handleUpdate(message("/sales"), t.ctx);
  assert.match(t.texts()[0], /تعذّر الجواب/);
  assert.ok(!t.texts()[0].includes("secret"));
});

test("المبيعات بأرقام تقرير الإغلاق: المُسلَّم وحده مبيعات، والنقد عند التسليم، والملغى خارجها", () => {
  const text = salesText("مبيعات اليوم", [
    order({ status: "delivered", paymentMethod: "cash", paymentStatus: "pending", total: 20 }),
    order({ status: "delivered", total: 35 }),
    order({ status: "preparing", total: 10 }),
    order({ status: "pending", paymentMethod: "cash", paymentStatus: "pending", total: 99 }),
    order({ status: "cancelled", total: 500 }),
  ]);
  assert.match(text, /المُسلَّمة: 2 · 55\.00/);
  assert.match(text, /نقداً: 1 · 20\.00/);
  assert.match(text, /إلكتروني: 2 · 45\.00/);
  assert.match(text, /لم تكتمل بعد: 2 · 109\.00/);
  assert.match(text, /الملغاة: 1/);
});

test("يوم العمل يبدأ عند آخر إغلاق بعد منتصف الليل بتوقيت الرياض", () => {
  const settings = { openTime: "16:00", closeTime: "02:00" };
  // 1:30 ليلاً تابعة لوردية أمس
  assert.equal(businessDayStart(settings, new Date("2026-12-11T22:30:00Z")).toISOString(), "2026-12-10T23:00:00.000Z");
  assert.equal(businessDayStart(settings, new Date("2026-12-11T23:30:00Z")).toISOString(), "2026-12-11T23:00:00.000Z");
  assert.equal(businessDayStart({}, new Date("2026-12-12T12:00:00Z")).toISOString(), "2026-12-11T21:00:00.000Z");
});

test("الإدارة: بصلاحية الإعدادات وحدها، وبلا رمز البوت تظهر الحالة فقط", async () => {
  const t = setup();
  for (const profile of [{ role: "kitchen" }, { role: "customer" }, { role: "admin", phone: "1", permissions: { orders: true } }]) {
    assert.equal((await settingsCall(t, { action: "status" }, profile)).status, 403);
  }
  const bare = await settingsCall(t, { action: "status" }, admin, { ...env, TELEGRAM_BOT_TOKEN: undefined });
  assert.equal(bare.body.configured, false);
  assert.equal((await settingsCall(t, { action: "link" }, admin, { ...env, TELEGRAM_BOT_TOKEN: undefined })).status, 503);

  const res = await settingsCall(t, { action: "set", alert: "refund", on: false });
  assert.equal(res.body.alerts.refund, false);
  assert.equal(res.body.alerts.support, true);
  assert.equal((await settingsCall(t, { action: "set", alert: "x", on: false })).status, 400);
  assert.equal((await settingsCall(t, { action: "unlink" })).body.linked, false);
});

test("الإشعار بلا سر تيليجرام الصحيح يُرفض بلا أي اتصال", async () => {
  assert.equal(await validWebhook(env, await webhookSecret(env)), true);
  assert.equal(await validWebhook(env, "wrong"), false);
  assert.equal(await validWebhook({}, await webhookSecret({})), false);
  const realFetch = globalThis.fetch;
  globalThis.fetch = () => assert.fail("اتصال غير متوقع");
  try {
    for (const headers of [{}, { "X-Telegram-Bot-Api-Secret-Token": "wrong" }]) {
      const res = await worker.fetch(new Request("https://w.test/telegram/webhook", { method: "POST", headers, body: "{}" }), env);
      assert.equal(res.status, 401);
    }
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("مطابقة الليلة الماضية لم تكتمل: تنبيه واحد، ويُرد عليه حين تُعاد فتطابق (المراجعة المستقلة، البند 3)", async () => {
  const recon = [{ id: "2026-12-11", status: "failed", diffsCount: 0, diffs: [] }];
  const t = setup({ recon });
  await runAlerts(t.ctx);
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 1);
  assert.match(t.texts()[0], /مطابقة 2026-12-11 لم تكتمل/);
  recon[0].status = "ok";
  await runAlerts(t.ctx);
  assert.equal(t.s.sent.length, 2);
  assert.match(t.texts()[1], /أُعيدت المطابقة: مطابق/);

  const partial = setup({ recon: [{ id: "2026-12-11", status: "partial", diffsCount: 0, diffs: [] }] });
  await runAlerts(partial.ctx);
  assert.match(partial.texts()[0], /مطابقة 2026-12-11 فحص ناقص/);

  // قبل نهاية مهلة الليلة (4:20 فجراً) يُنظر لليوم الذي قبله، فلا تنبيه على مطابقة لم يحن وقتها
  const early = setup({ recon: [{ id: "2026-12-11", status: "failed", diffsCount: 0, diffs: [] }] });
  early.ctx.now = new Date("2026-12-12T01:10:00Z");
  await runAlerts(early.ctx);
  assert.equal(early.s.sent.length, 0);

  // كبابجي بلا دفع إلكتروني: لا تنبيه
  const off = setup({ recon: [{ id: "2026-12-11", status: "failed", diffsCount: 0, diffs: [] }] });
  off.ctx.env = { ...env, ONLINE_PAYMENTS: "" };
  await runAlerts(off.ctx);
  assert.equal(off.s.sent.length, 0);
});

test("تنبيه الاسترجاع لطلب ملغى يذكر من ألغاه (المراجعة المستقلة، البند 1)", async () => {
  const t = setup({ orders: [order({ status: "cancelled", cancelledBy: "k1", cancelledByName: "خالد" })] });
  await runAlerts(t.ctx);
  assert.match(t.texts()[0], /الطلب #1453 \(ملغى\) · 35\.00 ر\.س\nألغاه: خالد/);
});

test("نتيجة المطابقة كل ليلة: السليمة رسالة واحدة بأرقامها، والتي لم تعمل تنبيه يُرد عليه حين تُشغَّل (D-045)", async () => {
  const at = new Date("2026-12-12T01:30:00Z"); // 4:30 فجراً
  const day = { id: "2026-12-11", status: "ok", diffsCount: 0, diffs: [], paymentsCount: 2, paymentsPaid: 38, paymentsReturned: 12 };
  const ok = setup({ recon: [day] });
  ok.ctx.now = at;
  await runAlerts(ok.ctx);
  await runAlerts(ok.ctx);
  assert.equal(ok.s.sent.length, 1);
  assert.match(ok.texts()[0], /مطابقة 2026-12-11: مطابق\nالدفعات: 2 · 38\.00 ر\.س\nالمسترجع: 12\.00/);

  const none = setup({ recon: [{ ...day, paymentsCount: 0, paymentsPaid: 0, paymentsReturned: 0 }] });
  none.ctx.now = at;
  await runAlerts(none.ctx);
  assert.match(none.texts()[0], /لا دفعات إلكترونية$/);

  const recon = [];
  const missing = setup({ recon });
  missing.ctx.now = at;
  await runAlerts(missing.ctx);
  await runAlerts(missing.ctx);
  assert.equal(missing.s.sent.length, 1);
  assert.match(missing.texts()[0], /مطابقة 2026-12-11 لم تعمل/);
  recon.push(day);
  missing.ctx.now = new Date("2026-12-12T06:00:00Z");
  await runAlerts(missing.ctx);
  assert.equal(missing.s.sent.length, 2);
  assert.match(missing.texts()[1], /أُعيدت المطابقة: مطابق/);

  // بعد ساعتين من المهلة لا تُرسل نتيجة قديمة، ومن أوقف النوع لا تصله
  const late = setup({ recon: [day] });
  late.ctx.now = new Date("2026-12-12T04:00:00Z");
  await runAlerts(late.ctx);
  assert.equal(late.s.sent.length, 0);
  const muted = setup({ recon: [day] });
  muted.ctx.now = at;
  muted.s.config.alerts = { reconciliation: false };
  await runAlerts(muted.ctx);
  assert.equal(muted.s.sent.length, 0);
  const off = setup({ recon: [] });
  off.ctx.now = at;
  off.ctx.env = { ...env, ONLINE_PAYMENTS: "" };
  await runAlerts(off.ctx);
  assert.equal(off.s.sent.length, 0);
});

test("سطر الصنف في البوت: الحجم بين قوسين، والأصناف بلا عدد مجمّع، والقديم كما كان", async () => {
  const { itemSummary } = await import("./telegram.js");
  assert.equal(
    itemSummary({ name: "برجر لحم", quantity: 2, selectedOptions: [{ kind: "size", selectedNames: ["سنجل"] }] }),
    "• 2 × برجر لحم (سنجل)"
  );
  assert.equal(
    itemSummary({ name: "صوصات", quantity: 1, displayQuantity: 3, selectedOptions: [{ kind: "units", selectedNames: ["×2 صوص ثوم", "×1 صوص حراق"] }] }),
    "• صوصات (×2 صوص ثوم، ×1 صوص حراق)"
  );
  assert.equal(itemSummary({ name: "ماء", quantity: 3, selectedOptions: [] }), "• 3 × ماء");
  assert.equal(itemSummary({ name: "صوصات", quantity: 1, displayQuantity: 8 }), "• 8 × صوصات");
});
