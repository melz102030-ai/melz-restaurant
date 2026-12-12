// الدفع الإلكتروني (المرحلة 2) على محاكي Firestore: خادم الطلبات نفسه بقاعدة بيانات حقيقية
// محلية. يتحقق من ربط payments.js بـ Firestore (الإنشاء بشرط، والتعديل الجزئي، والطلب بمعرّف
// الجلسة). يعمل داخل: firebase emulators:exec --only firestore. لا اتصال بميسر إطلاقاً.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import worker from "../cloudflare/lean-payments/worker.js";
import { DOCS, PROJECT, ordersOf, put, seedMenu, tokenFor } from "./order-helpers.mjs";

const SECRET = "emulator-webhook-secret-0123";
const env = {
  FIREBASE_PROJECT_ID: PROJECT,
  FIRESTORE_EMULATOR_ORIGIN: "http://127.0.0.1:8080",
  ONLINE_PAYMENTS: "test",
  MOYASAR_WEBHOOK_SECRET: SECRET,
};
const OWNER = { Authorization: "Bearer owner" };

const call = (path, body, uid) =>
  worker.fetch(
    new Request(`https://worker.test${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(uid ? { Authorization: `Bearer ${tokenFor(uid)}` } : {}) },
      body: JSON.stringify(body),
    }),
    env,
  );

const checkoutFor = (uid, method = "mada") =>
  call("/checkouts", {
    items: [{ itemId: "plain", quantity: 1, options: [] }],
    combos: [],
    orderType: "pickup",
    paymentMethod: method,
    expectedTotal: 8,
  }, uid);

const webhook = (checkoutId, over = {}, data = {}) =>
  call("/payments/moyasar/webhook", {
    id: `evt_${checkoutId}_${over.type ?? "paid"}_${data.amount ?? 800}`,
    type: "payment_paid",
    live: false,
    secret_token: SECRET,
    data: {
      id: `pay_${checkoutId}`,
      status: "paid",
      amount: 800,
      currency: "SAR",
      source: { type: "creditcard", company: "mada" },
      metadata: { checkout_id: checkoutId, project: PROJECT },
      ...data,
    },
    ...over,
  });

async function getDoc(path) {
  const res = await fetch(`${DOCS}/${path}`, { headers: OWNER });
  if (res.status === 404) return null;
  return res.json();
}
const field = (doc, name) => {
  const v = doc?.fields?.[name];
  return v ? Object.values(v)[0] : undefined;
};

before(async () => {
  await seedMenu(["c_966500000101", "c_966500000102", "c_966500000103", "c_966500000104", "c_966500000105", "c_966500000106", "c_966500000107", "c_966500000108", "c_966500000109"]);
  await put("settings/restaurant", {
    isOpen: true, allowOrders: true, openTime: "", closeTime: "", minOrderAmount: 1,
    deliveryFee: 10, deliveryEnabled: false, useDeliveryZones: false, cashPaymentPolicy: "both",
    bankTransferEnabled: false, onlinePaymentEnabled: true,
  });
});

test("جلسة الدفع لا تنشئ طلباً، والإشعار المطابق ينشئه مدفوعاً برقم تسلسلي", async () => {
  const res = await checkoutFor("c_966500000101");
  assert.equal(res.status, 200);
  const { checkoutId, amountHalalas } = await res.json();
  assert.equal(amountHalalas, 800);
  assert.deepEqual(await ordersOf("c_966500000101"), []);

  const hook = await webhook(checkoutId);
  assert.equal(hook.status, 200);
  assert.equal((await hook.json()).result, "paid");
  assert.deepEqual(await ordersOf("c_966500000101"), [checkoutId]);
  const order = await getDoc(`orders/${checkoutId}`);
  assert.equal(field(order, "paymentStatus"), "paid");
  assert.equal(field(order, "paymentMethod"), "mada");
  assert.equal(field(order, "status"), "pending");
  assert.ok(Number(field(order, "orderNumber")) >= 1448);
  assert.equal(field(await getDoc(`checkouts/${checkoutId}`), "state"), "ordered");

  // تكرار الإشعار لا ينشئ طلباً ثانياً
  assert.equal((await (await webhook(checkoutId)).json()).duplicate, true);
  assert.deepEqual(await ordersOf("c_966500000101"), [checkoutId]);
});

test("مبلغ غير مطابق: لا طلب", async () => {
  const { checkoutId } = await (await checkoutFor("c_966500000102")).json();
  const hook = await webhook(checkoutId, {}, { amount: 100 });
  assert.equal((await hook.json()).result, "mismatch");
  assert.deepEqual(await ordersOf("c_966500000102"), []);
  assert.equal(field(await getDoc(`checkouts/${checkoutId}`), "state"), "mismatch");
});

test("العودة قبل الإشعار: طلب بانتظار التأكيد، ثم يصبح مدفوعاً بالإشعار", async () => {
  const { checkoutId } = await (await checkoutFor("c_966500000103", "applePay")).json();
  const back = await call("/checkouts/return", { checkoutId, status: "paid" }, "c_966500000103");
  assert.equal(back.status, 200);
  assert.equal((await back.json()).paymentStatus, "pending");
  assert.equal(field(await getDoc(`orders/${checkoutId}`), "paymentStatus"), "pending");

  const hook = await webhook(checkoutId, {}, { source: { type: "applepay", company: "mada" } });
  assert.equal((await hook.json()).result, "paid");
  assert.equal(field(await getDoc(`orders/${checkoutId}`), "paymentStatus"), "paid");
  assert.deepEqual(await ordersOf("c_966500000103"), [checkoutId]);
});

test("عميل آخر لا يستطيع العودة بجلسة غيره", async () => {
  const { checkoutId } = await (await checkoutFor("c_966500000104")).json();
  const back = await call("/checkouts/return", { checkoutId, status: "paid" }, "c_966500000105");
  assert.equal(back.status, 404);
  assert.deepEqual(await ordersOf("c_966500000104"), []);
});

test("S-S01: مبلغ أو عملة أو سعر يرسله المتصفح مع جلسة الدفع يُتجاهل، والمبلغ من القائمة", async () => {
  const res = await call("/checkouts", {
    items: [{ itemId: "plain", quantity: 1, options: [], price: 0.01, unitPrice: 0.01, total: 0.01 }], combos: [],
    orderType: "pickup", paymentMethod: "mada", expectedTotal: 8,
    amountHalalas: 1, amount: 1, total: 0.01, currency: "USD", customerId: "c_966500000101",
  }, "c_966500000106");
  assert.equal(res.status, 200);
  const { checkoutId, amountHalalas } = await res.json();
  assert.equal(amountHalalas, 800);
  const saved = await getDoc(`checkouts/${checkoutId}`);
  assert.equal(Number(field(saved, "amountHalalas")), 800);
  assert.equal(field(saved, "customerId"), "c_966500000106");
});

test("S-O03: إشعارات وعودة وطلبات نقدية في اللحظة نفسها: طلب واحد للجلسة، وأرقام غير مكررة", async () => {
  const { checkoutId } = await (await checkoutFor("c_966500000107")).json();
  const cash = (uid) => call("/orders", {
    items: [{ itemId: "plain", quantity: 1, options: [] }], combos: [], orderType: "pickup",
    paymentMethod: "cash", expectedTotal: 8,
  }, uid);
  const [, , , first, second] = await Promise.all([
    webhook(checkoutId),
    webhook(checkoutId, { id: `evt_again_${checkoutId}` }),
    call("/checkouts/return", { checkoutId, status: "paid" }, "c_966500000107"),
    cash("c_966500000106"),
    cash("c_966500000108"),
  ]);
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  // ما تعذّر من الإشعارات بسبب التزاحم تعيد ميسر إرساله
  assert.equal((await webhook(checkoutId, { id: `evt_retry_${checkoutId}` })).status, 200);
  assert.deepEqual(await ordersOf("c_966500000107"), [checkoutId]);
  const ids = [checkoutId, ...(await ordersOf("c_966500000106")), ...(await ordersOf("c_966500000108"))];
  const orders = await Promise.all(ids.map((id) => getDoc(`orders/${id}`)));
  assert.equal(ids.length, 3);
  assert.equal(new Set(orders.map((o) => field(o, "orderNumber"))).size, 3);
  assert.equal(field(orders[0], "paymentStatus"), "paid");
  assert.equal(field(orders[0], "paymentOpen"), false);
});

test("PAY-005: الفحص الدوري على قاعدة بيانات حقيقية يجد الجلسة المدفوعة ويؤكد الطلب المعلّق", async () => {
  const age = async (path) => {
    const at = new Date(Date.now() - 3 * 60_000).toISOString();
    const res = await fetch(`${DOCS}/${path}?updateMask.fieldPaths=createdAt`, {
      method: "PATCH",
      headers: { ...OWNER, "Content-Type": "application/json" },
      body: JSON.stringify({ fields: { createdAt: { timestampValue: at } } }),
    });
    assert.equal(res.status, 200);
  };
  const lost = (await (await checkoutFor("c_966500000109")).json()).checkoutId;
  const waiting = (await (await checkoutFor("c_966500000109")).json()).checkoutId;
  await call("/checkouts/return", { checkoutId: waiting, status: "paid" }, "c_966500000109");
  assert.equal(field(await getDoc(`orders/${waiting}`), "paymentOpen"), true);
  await Promise.all([age(`checkouts/${lost}`), age(`orders/${waiting}`)]);

  // ميسر وهمية: أي اتصال بها يُرد من هنا، ولا يخرج شيء من الجهاز
  const paidFor = (id) => ({
    id: `pay_${id}`, status: "paid", amount: 800, currency: "SAR", created_at: new Date().toISOString(),
    source: { type: "creditcard", company: "mada" }, metadata: { checkout_id: id, project: PROJECT },
  });
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = new URL(typeof input === "string" ? input : input.url);
    if (url.hostname !== "api.moyasar.com") return realFetch(input, init);
    const id = url.searchParams.get("metadata[checkout_id]");
    return Response.json({ payments: id ? [paidFor(id)] : [paidFor(lost)], meta: { next_page: null } });
  };
  try {
    const jobs = [];
    await worker.scheduled({}, { ...env, MOYASAR_SECRET_KEY: ["sk", "test", "emulator"].join("_") }, { waitUntil: (p) => jobs.push(p) });
    await Promise.all(jobs);
  } finally {
    globalThis.fetch = realFetch;
  }
  for (const id of [lost, waiting]) {
    const order = await getDoc(`orders/${id}`);
    assert.equal(field(order, "paymentStatus"), "paid", id);
    assert.equal(field(order, "paymentOpen"), false);
    assert.equal(field(order, "paymentConfirmedBy"), "recheck");
    assert.equal(field(await getDoc(`checkouts/${id}`), "open"), false);
  }
});

test("بوت تيليجرام على قاعدة بيانات حقيقية: الاستعلامات تعمل، ورسالة واحدة لكل حالة، والأسئلة تُجاب", async () => {
  const bot = { ...env, TELEGRAM_BOT_TOKEN: "123:emulator" };
  const now = new Date();
  await put("telegram/config", { chatId: "-100", botUsername: "melz_bot", alerts: {} });
  await put("orders/tg_cancelled", {
    orderNumber: 900001, status: "cancelled", paymentMethod: "mada", paymentStatus: "paid", orderType: "pickup",
    total: 35, paidAmount: 35, customerId: "tg", createdAt: now, updatedAt: now, items: [],
  });
  await put("support_tickets/tg_ticket", { status: "open", category: "شكوى", createdAt: now, updatedAt: now, messages: [] });
  await put("reconciliations/2026-01-01", { day: "2026-01-01", status: "diff", diffsCount: 1, diffKey: "k", reviewedAt: null, diffs: [] });
  await put("reconciliations/2026-01-02", { day: "2026-01-02", status: "diff", diffsCount: 1, diffKey: "k", reviewedAt: now, diffs: [] });
  await put("telegram_alerts/tg_old", { ref: "tg_cancelled", remindAt: new Date(now.getTime() - 60_000) });

  const sent = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = new URL(typeof input === "string" ? input : input.url);
    if (url.hostname !== "api.telegram.org") return realFetch(input, init);
    if (url.pathname.endsWith("/sendMessage")) sent.push(JSON.parse(init.body).text);
    return Response.json({ ok: true, result: { message_id: sent.length } });
  };
  try {
    const tick = async () => {
      const jobs = [];
      await worker.scheduled({ scheduledTime: Date.parse("2026-12-12T12:01:00Z") }, bot, { waitUntil: (p) => jobs.push(p) });
      await Promise.all(jobs);
    };
    await tick();
    const text = sent.join("\n");
    assert.match(text, /#900001 \(ملغى\) · 35\.00/);
    assert.match(text, /تذكير/);
    assert.match(text, /طلب دعم جديد/);
    assert.match(text, /مطابقة 2026-01-01/);
    assert.doesNotMatch(text, /مطابقة 2026-01-02/);
    const before = sent.length;
    await tick();
    assert.equal(sent.length, before);

    // انتهت الحالات: رد واحد لكل منها
    await put("orders/tg_cancelled", {
      orderNumber: 900001, status: "cancelled", paymentMethod: "mada", paymentStatus: "refunded", orderType: "pickup",
      total: 35, paidAmount: 35, refundedAmount: 35, refundedAt: now, customerId: "tg", createdAt: now, updatedAt: now, items: [],
    });
    await put("support_tickets/tg_ticket", { status: "closed", category: "شكوى", createdAt: now, updatedAt: now, messages: [] });
    await put("reconciliations/2026-01-01", { day: "2026-01-01", status: "diff", diffsCount: 1, diffKey: "k", reviewedAt: now, diffs: [] });
    await tick();
    await tick();
    const replies = sent.slice(before).join("\n");
    assert.equal(sent.length, before + 3, replies);
    assert.match(replies, /تم الاسترجاع: 35\.00/);
    assert.match(replies, /أُغلق طلب الدعم/);
    assert.match(replies, /تمت المراجعة/);

    const { webhookSecret } = await import("../cloudflare/lean-payments/telegram.js");
    const secret = await webhookSecret(bot);
    const ask = async (q) => {
      sent.length = 0;
      const res = await worker.fetch(new Request("https://worker.test/telegram/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Telegram-Bot-Api-Secret-Token": secret },
        body: JSON.stringify({ message: { text: q, chat: { id: -100, type: "group" } } }),
      }), bot);
      assert.equal(res.status, 200);
      return sent[0];
    };
    assert.match(await ask("/order 900001"), /الطلب #900001 · ملغى/);
    for (const q of ["/sales", "/orders", "/refunds", "/top", "/pending", "/support", "/recon", "/status", "/week"]) {
      assert.doesNotMatch(await ask(q), /تعذّر/, q);
    }
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("مفتاح الإيقاف مطفأ: لا جلسة دفع، والطلب النقدي يعمل", async () => {
  await put("settings/restaurant", {
    isOpen: true, allowOrders: true, openTime: "", closeTime: "", minOrderAmount: 1,
    deliveryFee: 10, deliveryEnabled: false, useDeliveryZones: false, cashPaymentPolicy: "both",
    bankTransferEnabled: false, onlinePaymentEnabled: false,
  });
  const res = await checkoutFor("c_966500000105");
  assert.equal(res.status, 403);
  assert.equal((await res.json()).error, "online-payment-disabled");
  const cash = await call("/orders", {
    items: [{ itemId: "plain", quantity: 1, options: [] }], combos: [], orderType: "pickup",
    paymentMethod: "cash", expectedTotal: 8,
  }, "c_966500000105");
  assert.equal(cash.status, 200);
});

test("مسار الطلبات العادي لا يقبل مدى ولا Apple Pay أبداً", async () => {
  for (const paymentMethod of ["mada", "applePay"]) {
    const res = await call("/orders", {
      items: [{ itemId: "plain", quantity: 1, options: [] }], combos: [], orderType: "pickup",
      paymentMethod, expectedTotal: 8,
    }, "c_966500000105");
    assert.equal(res.status, 400);
  }
});
