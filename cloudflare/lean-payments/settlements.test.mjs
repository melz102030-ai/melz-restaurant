// تحويلات ميسر: من أين جاء مبلغ التحويل. قراءة فقط، وبميسر مزيفة
import { test } from "node:test";
import assert from "node:assert/strict";
import { breakdown, pendingBreakdown, processSettlements, riyadhLabel } from "./settlements.js";

const env = { ONLINE_PAYMENTS: "test", FIREBASE_PROJECT_ID: "melz-staging", MOYASAR_SECRET_KEY: "sk_test_" + "x".repeat(8) };
const ADMIN = { role: "admin", name: "سعد", permissions: { orders: true } };
const SID = "3f1c9a2e-0000-4000-8000-000000000001";

const meta = (n, project = "melz-staging") => ({ project, checkout_id: "c" + n });
const line = (n, type, amount, fee, extra = {}) => ({
  payment_id: "p" + n, type, amount, fee, tax: 0, payment_amount: amount + fee,
  transacted_at: `2027-01-04T1${n % 10}:00:00Z`, metadata: meta(n), ...extra,
});
const order = (n, extra = {}) => ({ id: "c" + n, orderNumber: 1000 + n, paymentId: "p" + n, paymentStatus: "paid", ...extra });

function setup({ settlement = { id: SID, amount: 0, fee: 0 }, pages = [[]], orders = [], payments = {} } = {}) {
  const calls = [];
  const moyasar = {
    listSettlements: async (page) => {
      calls.push(["list", page]);
      return { ok: true, body: { settlements: [settlement], meta: { next_page: page < 2 ? 2 : null } } };
    },
    getSettlement: async (id) => {
      calls.push(["get", id]);
      return { ok: true, body: settlement };
    },
    listSettlementLines: async (id, page) => {
      calls.push(["lines", page]);
      const list = pages[page - 1] ?? [];
      return { ok: true, body: { lines: list, meta: { next_page: page < pages.length ? page + 1 : null } } };
    },
    getPayment: async (id) => {
      calls.push(["payment", id]);
      return payments[id] ? { ok: true, body: payments[id] } : { ok: false, definitive: true };
    },
  };
  const byId = new Map(orders.map((o) => [o.id, o]));
  const reads = [];
  const store = { getOrders: async (ids) => { reads.push(ids); return ids.map((id) => byId.get(id)).filter(Boolean); } };
  return { calls, reads, ctx: { env, store, moyasar, memo: new Map() } };
}

const show = (s) => processSettlements({ profile: ADMIN, action: "show", id: SID }, s.ctx);
const row = (body, key) => body.rows.find((r) => r.key === key);

test("التفصيل يجمع المبيعات والاسترجاعات ورسوم كل منها والتحويل البنكي، ويطابق المحوَّل", async () => {
  // مبيعتان 100 و50 برسوم 2 و1، واسترجاع 20 برسوم 0.30، ورسوم عملية فاشلة 0.50، ورسوم تحويل 5.75
  const lines = [
    line(1, "payment", 9800, 200),
    line(2, "payment", 4900, 100),
    line(1, "refund", -2030, 30),
    line(3, "fee", -50, 0),
  ];
  const s = setup({
    settlement: { id: SID, amount: 9800 + 4900 - 2030 - 50, fee: 575, created_at: "2027-01-05T06:00:00Z" },
    pages: [lines],
    orders: [order(1, { paymentStatus: "refunded" }), order(2), order(3, { paymentId: null, paymentStatus: "failed" })],
  });
  const { status, body } = await show(s);
  assert.equal(status, 200);
  assert.deepEqual(body.rows.map((r) => [r.key, r.label, r.total]), [
    ["sales", "مبيعات ناجحة (2 طلب)", 150],
    ["refunds", "استرجاعات (1 طلب)", -20],
    ["salesFees", "رسوم ميسر على المبيعات", -3],
    ["refundFees", "رسوم ميسر على الاسترجاعات", -0.3],
    ["failedFees", "رسوم على عمليات لم تكتمل (1)", -0.5],
    ["bankFee", "رسوم التحويل البنكي", -5.75],
  ]);
  assert.equal(body.settlement.transferred, 120.45);
  assert.equal(body.net, 120.45);
  assert.equal(body.matches, true);
  assert.equal(body.difference, 0);
  const sale = row(body, "sales").items;
  assert.deepEqual(sale.map((i) => [i.orderNumber, i.amount, i.fee, i.flagged]), [[1001, 100, 2, false], [1002, 50, 1, false]]);
  // رسوم العملية الفاشلة على طلب لم يُدفع: تُعلَّم، وبرقم طلبها
  assert.deepEqual(row(body, "failedFees").items.map((i) => [i.orderNumber, i.value, i.flagged]), [[1003, -0.5, true]]);
});

test("البنود الصفرية لا تظهر", async () => {
  const s = setup({ settlement: { id: SID, amount: 5000, fee: 0 }, pages: [[line(1, "payment", 5000, 0)]], orders: [order(1)] });
  const { body } = await show(s);
  assert.deepEqual(body.rows.map((r) => r.key), ["sales"]);
  assert.equal(body.matches, true);
});

test("رسوم سطر «رسوم» على طلب مدفوع تُحسب مع رسوم المبيعات، وعلى الملغاة مع ما لم يكتمل", async () => {
  const s = setup({
    settlement: { id: SID, amount: 10000 - 115 - 40 - 60, fee: 0 },
    pages: [[
      line(1, "payment", 10000, 0),
      line(1, "fee", -115, 0),
      { ...line(2, "void", -40, 40), payment_amount: 2500 },
      line(3, "fee", -60, 0, { metadata: undefined }),
    ]],
    orders: [order(1), order(2, { paymentStatus: "refunded", status: "cancelled" })],
  });
  const { body } = await show(s);
  assert.equal(row(body, "salesFees").total, -1.15);
  // الإلغاء بلا مبلغ صافٍ إلا رسومه، فبند الإلغاء صفر ولا يظهر
  assert.equal(row(body, "voids"), undefined);
  assert.equal(row(body, "failedFees").total, -1);
  assert.equal(row(body, "failedFees").label, "رسوم على عمليات لم تكتمل (2)");
  assert.equal(body.matches, true);
});

test("سطر بلا طلب عندنا يظهر برقم عملية ميسر ومعلَّماً، والدفعة المكررة كذلك", async () => {
  const s = setup({
    settlement: { id: SID, amount: 3000 + 2000 + 1000, fee: 0 },
    pages: [[
      line(1, "payment", 3000, 0),
      line(2, "payment", 2000, 0),
      line(4, "payment", 1000, 0, { metadata: { project: "melz-staging", checkout_id: "c1" } }),
    ]],
    orders: [order(1)],
  });
  const { body } = await show(s);
  const items = row(body, "sales").items;
  assert.deepEqual(items.map((i) => [i.paymentId, i.orderNumber, i.flagged]), [
    ["p1", 1001, false], ["p2", null, true], ["p4", 1001, true],
  ]);
  assert.equal(row(body, "sales").label, "مبيعات ناجحة (3 طلب)");
});

test("الأنواع الأخرى تُجمع في بنود مسماة ولا يسقط منها شيء", async () => {
  const lines = [
    line(1, "payment", 10000, 0),
    line(2, "chargeback", -3000, 0),
    line(2, "chargeback_penalty", -500, 0),
    line(3, "platform_duties", -100, 0),
    line(4, "other_duties", -25, 0),
    line(5, "vat_correction", 7, 0),
    line(6, "internal_transaction", 200, 0),
    line(7, "installment", 1500, 0),
    line(8, "something_new", -11, 0),
    line(9, "payment", 4000, 80, { metadata: meta(9, "kababjik") }),
  ];
  const total = lines.reduce((s, l) => s + l.amount, 0);
  const s = setup({ settlement: { id: SID, amount: total, fee: 100 }, pages: [lines], orders: [order(1)] });
  const { body } = await show(s);
  assert.deepEqual(body.rows.map((r) => [r.key, r.total]), [
    ["sales", 100],
    ["chargebacks", -35],
    ["otherProject", 40],
    ["vat", 0.07],
    ["installments", 15],
    ["internal", 2],
    ["otherFees", -1.25],
    ["other", -0.11],
    ["bankFee", -1],
  ]);
  assert.equal(row(body, "otherProject").label, "عمليات المطعم الآخر (1)");
  assert.equal(row(body, "otherProject").items[0].flagged, false);
  assert.equal(body.matches, true);
});

test("مجموع الأسطر لا يساوي المحوَّل: يظهر الفرق ولا «يطابق»", async () => {
  const s = setup({ settlement: { id: SID, amount: 10000, fee: 500 }, pages: [[line(1, "payment", 9950, 50)]], orders: [order(1)] });
  const { body } = await show(s);
  assert.equal(body.matches, false);
  assert.equal(body.difference, -0.5);
  assert.equal(body.net, 94.5);
  assert.equal(body.settlement.transferred, 95);
});

test("الأسطر على صفحات تُقرأ كلها، وبلوغ الحد يجعلها ناقصة لا مطابقة", async () => {
  const pages = [[line(1, "payment", 1000, 0)], [line(2, "payment", 2000, 0)], [line(3, "payment", 3000, 0)]];
  const s = setup({ settlement: { id: SID, amount: 6000, fee: 0 }, pages, orders: [order(1), order(2), order(3)] });
  const { body } = await show(s);
  assert.deepEqual(s.calls.filter((c) => c[0] === "lines").map((c) => c[1]), [1, 2, 3]);
  assert.equal(row(body, "sales").total, 60);
  assert.equal(body.matches, true);

  const many = Array.from({ length: 30 }, (_, i) => [line(i + 1, "payment", 100, 0)]);
  const capped = setup({ settlement: { id: SID, amount: 3000, fee: 0 }, pages: many });
  const out = (await show(capped)).body;
  assert.equal(capped.calls.filter((c) => c[0] === "lines").length, 25);
  assert.equal(out.complete, false);
  assert.equal(out.matches, false);
});

test("مبلغ سطر غير صحيح بالهللة لا يُبنى عليه «يطابق»", async () => {
  const s = setup({ settlement: { id: SID, amount: 1000, fee: 0 }, pages: [[line(1, "payment", 1000, 0), { ...line(2, "fee", 0, 0), amount: "1.5" }]], orders: [order(1)] });
  const { body } = await show(s);
  assert.equal(body.complete, false);
  assert.equal(body.matches, false);
});

test("الوحدات: الهللة إلى الريال، والنص الرقمي يُقبل، والرسوم تُخصم أياً كانت إشارتها", () => {
  const out = breakdown({
    settlement: { id: SID, amount: "12345", fee: 345 },
    lines: [{ payment_id: "p1", type: "payment", amount: 12345, fee: -255, metadata: meta(1) }],
    complete: true,
    meta: new Map(),
    orders: new Map([["c1", order(1)]]),
    project: "melz-staging",
  });
  assert.equal(out.settlement.amount, 123.45);
  assert.equal(out.settlement.bankFee, 3.45);
  assert.equal(out.settlement.transferred, 120);
  assert.equal(row(out, "sales").total, 126);
  assert.equal(row(out, "salesFees").total, -2.55);
  assert.equal(out.net, 120);
  assert.equal(out.matches, true);
});

test("بيانات الدفعة من ميسر عند غيابها في السطر، بحد أقصى، والطلبات بقراءات مجمعة", async () => {
  const lines = Array.from({ length: 20 }, (_, i) => line(i + 1, "payment", 100, 0, { metadata: null }));
  const payments = Object.fromEntries(lines.map((l, i) => [l.payment_id, { id: l.payment_id, metadata: meta(i + 1) }]));
  const s = setup({ settlement: { id: SID, amount: 2000, fee: 0 }, pages: [lines], orders: lines.map((_, i) => order(i + 1)), payments });
  const { body } = await show(s);
  assert.equal(s.calls.filter((c) => c[0] === "payment").length, 15);
  assert.equal(row(body, "sales").items.filter((i) => !i.flagged).length, 15);
  assert.equal(s.reads.length, 1);
  // ما لم يُعرف طلبه يبقى في المجموع ومعلَّماً، فالتحويل يطابق
  assert.equal(body.matches, true);
});

test("ملف CSV: علامة الترميز، وسطر لكل عملية برقم الطلب، ورسوم التحويل، ولا معادلات", async () => {
  const s = setup({
    settlement: { id: SID, amount: 9800 - 2030, fee: 575, created_at: "2027-01-05T06:00:00Z" },
    pages: [[line(1, "payment", 9800, 200), line(1, "refund", -2030, 30), { ...line(2, "fee", -10, 0), payment_id: "=HYPERLINK(1)", metadata: {} }]],
    orders: [order(1)],
  });
  const { body } = await show(s);
  assert.ok(body.csv.startsWith("\uFEFF"));
  const rows = body.csv.slice(1).trim().split("\r\n");
  assert.equal(rows[0], "البند,رقم الطلب,رقم عملية ميسر,التاريخ والوقت,مبلغ العملية,رسوم ميسر,الصافي");
  assert.equal(rows[1], "مبيعات,1001,p1,2027-01-04 14:00,100.00,2.00,98.00");
  assert.equal(rows[2], "استرجاع,1001,p1,2027-01-04 14:00,-20.00,0.30,-20.30");
  assert.ok(rows[3].startsWith("رسوم,,'=HYPERLINK(1),"));
  assert.equal(rows[4], "رسوم التحويل البنكي,,,2027-01-05 09:00,,5.75,-5.75");
  assert.equal(rows.length, 5);
});

test("قائمة التحويلات: الأحدث أولاً، والواصل للبنك بعد رسوم التحويل، والصفحة التالية", async () => {
  const s = setup({ settlement: { id: SID, amount: 411684, fee: 575, created_at: "2027-01-05T06:00:00Z", currency: "SAR", reference: "2027010506000001", settlement_count: 38 } });
  const { status, body } = await processSettlements({ profile: ADMIN, action: "list", page: 1 }, s.ctx);
  assert.equal(status, 200);
  assert.deepEqual(body.settlements, [{ id: SID, createdAt: "2027-01-05T06:00:00Z", reference: "2027010506000001", count: 38, currency: "SAR", amount: 4116.84, bankFee: 5.75, transferred: 4111.09, range: null }]);
  assert.equal(body.nextPage, 2);
  assert.equal((await processSettlements({ profile: ADMIN, action: "list", page: 2 }, s.ctx)).body.nextPage, null);
});

test("للمدير بصلاحية الطلبات وحده، ورقم تحويل صالح، وخطأ ميسر برسالة، ولا كتابة", async () => {
  const s = setup();
  for (const profile of [{ role: "kitchen", name: "خ" }, { role: "admin", name: "م", permissions: { menu: true } }, null]) {
    for (const action of ["list", "show", "pending", "x"]) {
      assert.equal((await processSettlements({ profile, action, id: SID }, s.ctx)).status, 403, action);
    }
  }
  assert.equal(s.calls.length, 0);
  assert.equal((await processSettlements({ profile: ADMIN, action: "x" }, s.ctx)).status, 400);
  for (const id of ["../x", "", 5, "a".repeat(65)]) {
    assert.equal((await processSettlements({ profile: ADMIN, action: "show", id }, s.ctx)).status, 400, String(id));
  }
  const noKey = { ...s.ctx, env: { ...env, MOYASAR_SECRET_KEY: undefined } };
  assert.equal((await processSettlements({ profile: ADMIN, action: "list" }, noKey)).status, 503);

  const down = { ...s.ctx, moyasar: { ...s.ctx.moyasar, listSettlements: async () => ({ ok: false }), getSettlement: async () => ({ ok: false, definitive: false }) } };
  assert.equal((await processSettlements({ profile: ADMIN, action: "list" }, down)).status, 502);
  assert.equal((await processSettlements({ profile: ADMIN, action: "show", id: SID }, down)).status, 502);
  const missing = { ...s.ctx, moyasar: { ...s.ctx.moyasar, getSettlement: async () => ({ ok: false, definitive: true }) } };
  assert.equal((await processSettlements({ profile: ADMIN, action: "show", id: SID }, missing)).status, 404);
  const badLines = { ...s.ctx, moyasar: { ...s.ctx.moyasar, listSettlementLines: async () => ({ ok: true, body: {} }) } };
  assert.equal((await processSettlements({ profile: ADMIN, action: "show", id: SID }, badLines)).status, 502);
  // المتجر المزيف لا يملك إلا القراءة: أي كتابة كانت ستفشل
  assert.deepEqual(Object.keys(s.ctx.store), ["getOrders"]);
});

// سطر بصيغة ملف التصدير من لوحة ميسر: "pay"، والإجمالي في amount، والصافي في net_amount،
// والرسوم بلا ضريبة في fee وشاملة لها في total_fee، ورقم الجلسة والمطعم في السطر نفسه
const exported = (n, type, amount, fee, vat, extra = {}) => ({
  payment_id: "p" + n, type, amount, fee, vat, total_fee: fee + vat, net_amount: amount - fee - vat,
  currency: "SAR", transaction_date: "2026-12-27T15:00:00Z", checkout_id: "c" + n, project: "melz-staging", ...extra,
});

test("صيغة ملف التصدير: مبيعة ثم استرجاعها، ومبيعة صغيرة صافيها سالب، والرسوم شاملة الضريبة مرة واحدة", async () => {
  const lines = [
    exported(1, "pay", 9800, 198, 30),
    exported(2, "pay", 100, 101, 15),
    exported(3, "pay", 5000, 150, 23),
    exported(1, "refund", -1200, 100, 15),
  ];
  const total = lines.reduce((s, l) => s + l.net_amount, 0);
  assert.equal(total, 13068);
  const s = setup({
    settlement: { id: SID, amount: total, fee: 0, tax: 0 },
    pages: [lines],
    orders: [order(1, { paymentStatus: "paid" }), order(2), order(3)],
  });
  const { body } = await show(s);
  // رسوم التحويل صفر فلا يظهر بندها
  assert.deepEqual(body.rows.map((r) => [r.label, r.total]), [
    ["مبيعات ناجحة (3 طلب)", 149],
    ["استرجاعات (1 طلب)", -12],
    ["رسوم ميسر على المبيعات", -5.17],
    ["رسوم ميسر على الاسترجاعات", -1.15],
  ]);
  assert.equal(body.net, 130.68);
  assert.equal(body.settlement.transferred, 130.68);
  assert.equal(body.matches, true);
  // المبيعة الصغيرة: مبلغها 1.00 ورسومها 1.16
  assert.deepEqual(row(body, "sales").items.find((i) => i.paymentId === "p2"), {
    orderId: "c2", orderNumber: 1002, paymentId: "p2", at: "2026-12-27T15:00:00Z", atText: "27 ديسمبر 6:00 م",
    amount: 1, fee: 1.16, net: -0.16, flagged: false, value: 1,
  });
  // رقم الجلسة من السطر نفسه، فلا سؤال لميسر عن الدفعات
  assert.equal(s.calls.filter((c) => c[0] === "payment").length, 0);
});

test("رسوم بلا ضريبة على خلاف الافتراض تظهر فرقاً في المطابقة لا خطأً صامتاً", async () => {
  // صيغة الواجهة: amount صافٍ 95.72، والإجمالي 98.00، والرسوم 1.98 بلا ضريبتها 0.30
  const lines = [{ payment_id: "p1", type: "payment", amount: 9572, payment_amount: 9800, fee: 198, tax: 30, metadata: meta(1) }];
  const s = setup({ settlement: { id: SID, amount: 9572, fee: 0 }, pages: [lines], orders: [order(1)] });
  const { body } = await show(s);
  assert.equal(body.matches, false);
  assert.equal(body.difference, 0.3);
});

// ===== تاريخ كل طلب وفترة التحويل =====

test("توقيت الرياض: «26 ديسمبر 7:51 م»، وبعد منتصف الليل يومه التالي، والظهر والليل باثنتي عشرة", () => {
  assert.equal(riyadhLabel("2026-12-26T16:51:00Z"), "26 ديسمبر 7:51 م");
  assert.equal(riyadhLabel("2026-12-31T21:05:00Z"), "1 يناير 12:05 ص");
  assert.equal(riyadhLabel("2027-01-01T09:00:00Z"), "1 يناير 12:00 م");
  assert.equal(riyadhLabel("2027-01-01T08:59:00+03:00"), "1 يناير 8:59 ص");
  assert.equal(riyadhLabel(null), null);
  assert.equal(riyadhLabel("x"), null);
});

test("كل طلب في التحويل بتاريخه ووقته، ووقت طلبنا عند غياب وقت العملية، وفي الملف كذلك", async () => {
  const s = setup({
    settlement: { id: SID, amount: 3000, fee: 0 },
    pages: [[
      line(1, "payment", 1000, 0, { transacted_at: "2026-12-26T16:51:00Z" }),
      line(2, "payment", 2000, 0, { transacted_at: undefined }),
    ]],
    orders: [order(1), order(2, { createdAt: "2026-12-25T21:30:00Z" })],
  });
  const { body } = await show(s);
  assert.deepEqual(row(body, "sales").items.map((i) => [i.orderNumber, i.at, i.atText]), [
    [1002, "2026-12-25T21:30:00Z", "26 ديسمبر 12:30 ص"],
    [1001, "2026-12-26T16:51:00Z", "26 ديسمبر 7:51 م"],
  ]);
  const rows = body.csv.slice(1).trim().split("\r\n");
  assert.equal(rows[1], "مبيعات,1002,p2,2026-12-26 00:30,20.00,0.00,20.00");
  assert.equal(rows[2], "مبيعات,1001,p1,2026-12-26 19:51,10.00,0.00,10.00");
});

test("فترة التحويل من أقدم سطر إلى أحدثه بتوقيت الرياض، ولا فترة إن لم تكتمل الأسطر", async () => {
  const lines = [
    line(1, "payment", 1000, 0, { transacted_at: "2026-12-25T21:30:00Z" }),
    line(2, "payment", 1000, 0, { transacted_at: "2026-12-26T16:51:00Z" }),
    line(3, "fee", -10, 0, { transacted_at: "2026-12-24T15:58:00Z" }),
  ];
  const s = setup({ settlement: { id: SID, amount: 1990, fee: 0 }, pages: [lines], orders: [order(1), order(2)] });
  const { body } = await show(s);
  assert.deepEqual(body.settlement.range, {
    from: "2026-12-24T15:58:00Z",
    to: "2026-12-26T16:51:00Z",
    text: "يشمل الطلبات من 24 ديسمبر 6:58 م إلى 26 ديسمبر 7:51 م",
  });
  const many = Array.from({ length: 30 }, (_, i) => [line(i + 1, "payment", 100, 0)]);
  assert.equal((await show(setup({ settlement: { id: SID, amount: 3000, fee: 0 }, pages: many }))).body.settlement.range, null);
});

// ميسر مزيفة بعدة تحويلات، لكل منها أسطره، وبالرصيد والدفعات
function multi({ settlements, lines = {}, balance = { currency: "SAR", total: 0, available: 0 }, payments = [[]], linesOk = () => true }) {
  const calls = [];
  const moyasar = {
    getBalance: async () => {
      calls.push(["balance"]);
      return { ok: true, body: balance };
    },
    listSettlements: async (page) => {
      calls.push(["list", page]);
      return { ok: true, body: { settlements, meta: { next_page: null } } };
    },
    listSettlementLines: async (id, page) => {
      calls.push(["lines", id, page]);
      if (!linesOk(id)) return { ok: false, definitive: false };
      const pages = lines[id] ?? [[]];
      return { ok: true, body: { lines: pages[page - 1] ?? [], meta: { next_page: page < pages.length ? page + 1 : null } } };
    },
    listPaymentsUpdatedSince: async (since, page) => {
      calls.push(["payments", since, page]);
      return { ok: true, body: { payments: payments[page - 1] ?? [], meta: { current_page: page, next_page: page < payments.length ? page + 1 : null } } };
    },
  };
  const store = { getOrders: async (ids) => ids.map((id) => ({ id, orderNumber: 1000 + Number(id.slice(1)), paymentId: "p" + id.slice(1), paymentStatus: "paid" })) };
  return { calls, ctx: { env, store, moyasar, memo: new Map() } };
}
const S = (n, created) => ({ id: `${SID.slice(0, -2)}0${n}`, amount: 0, fee: 0, created_at: created });

test("قائمة التحويلات: فترة كل تحويل، وتُحفظ فلا تُطلب أسطره ثانية، وبحد لعدد التحويلات", async () => {
  const list = Array.from({ length: 8 }, (_, i) => S(i + 1, `2027-01-0${8 - i}T06:00:00Z`));
  const lines = Object.fromEntries(list.map((s, i) => [s.id, [[line(1, "payment", 100, 0, { transacted_at: `2027-01-0${8 - i}T03:00:00Z` })]]]));
  const m = multi({ settlements: list, lines });
  const first = (await processSettlements({ profile: ADMIN, action: "list", page: 1 }, m.ctx)).body;
  assert.equal(first.settlements[0].range.text, "يشمل الطلبات من 8 يناير 6:00 ص إلى 8 يناير 6:00 ص");
  assert.equal(first.settlements.filter((s) => s.range).length, 6);
  assert.equal(m.calls.filter((c) => c[0] === "lines").length, 6);
  // فتح التحويل السابع يحفظ فترته، فتظهر في القائمة بعدها بلا أسطر جديدة
  await processSettlements({ profile: ADMIN, action: "show", id: list[6].id }, { ...m.ctx, moyasar: { ...m.ctx.moyasar, getSettlement: async () => ({ ok: true, body: list[6] }) } });
  const before = m.calls.length;
  const again = (await processSettlements({ profile: ADMIN, action: "list", page: 1 }, m.ctx)).body;
  assert.equal(again.settlements.filter((s) => s.range).length, 7);
  assert.deepEqual(m.calls.slice(before), [["list", 1]]);
});

// ===== لم يُحوَّل بعد =====

const pay = (n, extra = {}) => ({
  id: "p" + n, status: "paid", amount: 10000, fee: 230, refunded: 0, currency: "SAR",
  created_at: "2027-01-06T10:00:00Z", updated_at: "2027-01-06T10:00:00Z", metadata: meta(n), ...extra,
});

function pendingFixture(total) {
  const latest = S(1, "2027-01-06T06:00:00Z");
  const older = S(2, "2027-01-02T06:00:00Z");
  const lines = {
    [latest.id]: [[
      line(1, "payment", 9770, 230, { transacted_at: "2027-01-05T20:00:00Z" }),
      line(2, "payment", 4870, 130, { transacted_at: "2027-01-04T10:00:00Z" }),
      line(2, "refund", -1030, 30, { transacted_at: "2027-01-05T12:00:00Z" }),
    ]],
    [older.id]: [[line(3, "payment", 2930, 70, { transacted_at: "2027-01-01T10:00:00Z" })]],
  };
  const payments = [[
    // حُوِّلت في أحدث تحويل
    pay(1, { created_at: "2027-01-05T20:00:00Z" }),
    // مبيعات بعد الحد الفاصل
    pay(5),
    pay(6, { amount: 5000, fee: 130, refunded: 2000, refunded_at: "2027-01-06T12:00:00Z", updated_at: "2027-01-06T12:00:00Z" }),
    // استرجاع كامل لمبيعة حُوِّلت في تحويل أقدم
    pay(3, { status: "refunded", amount: 3000, fee: 70, refunded: 3000, created_at: "2027-01-01T10:00:00Z", refunded_at: "2027-01-06T09:00:00Z" }),
    // استرجاع ثانٍ بعد أن حُوِّل الأول: الباقي 5.00 فقط
    pay(2, { amount: 5000, fee: 130, refunded: 1500, created_at: "2027-01-04T10:00:00Z", refunded_at: "2027-01-06T08:00:00Z" }),
  ], [
    pay(7, { status: "failed", fee: 50 }),
    pay(8, { status: "voided", voided_at: "2027-01-06T10:05:00Z" }),
    pay(9, { status: "initiated" }),
    pay(10, { status: "expired" }),
    pay(13, { status: "authorized" }),
    pay(11, { amount: 4000, fee: 100, metadata: meta(11, "kababjik") }),
    // أقدم من الهامش وليست في الأسطر: حُوِّلت في تحويل أقدم
    pay(12, { created_at: "2026-12-20T10:00:00Z", updated_at: "2027-01-06T10:00:00Z" }),
    // مكررة في صفحتين
    pay(5),
  ]];
  return multi({
    settlements: [older, latest],
    lines,
    payments,
    balance: {
      currency: "SAR", total, available: 12000, transferred: 2500000,
      balances: [{ currency: "SAR", settles_in: "SAR", pending: total - 12000, available: 12000, in_settlement: 0, updated_at: "2027-01-06T12:00:00Z" }],
    },
  });
}

const pending = (m, profile = ADMIN) => processSettlements({ profile, action: "pending" }, m.ctx);

test("لم يُحوَّل بعد: المبيعات والاسترجاعات (ومنها استرجاع مبيعة حُوِّلت) والرسوم التقديرية والمطعم الآخر، ويطابق الرصيد", async () => {
  const m = pendingFixture(13040);
  const { status, body } = await pending(m);
  assert.equal(status, 200);
  assert.deepEqual(body.rows.map((r) => [r.key, r.label, r.total]), [
    ["sales", "مبيعات لم تُحوَّل (2)", 150],
    ["refunds", "استرجاعات لم تُحوَّل (3)", -55],
    ["fees", "رسوم تقديرية", -3.6],
    ["otherProject", "عمليات المطعم الآخر (1)", 39],
  ]);
  assert.equal(body.net, 130.4);
  assert.equal(body.total, 130.4);
  assert.equal(body.matches, true);
  assert.equal(body.complete, true);
  assert.equal(body.difference, 0);
  assert.deepEqual(row(body, "sales").items.map((i) => [i.orderNumber, i.atText, i.amount, i.fee]), [
    [1005, "6 يناير 1:00 م", 100, 2.3],
    [1006, "6 يناير 1:00 م", 50, 1.3],
  ]);
  assert.deepEqual(row(body, "refunds").items.map((i) => [i.orderNumber, i.value, i.atText]), [
    [1002, -5, "6 يناير 11:00 ص"],
    [1003, -30, "6 يناير 12:00 م"],
    [1006, -20, "6 يناير 3:00 م"],
  ]);
  // الحد الفاصل أحدث سطر في أحدث تحويل، والدفعات منذ يومين قبله
  assert.equal(body.cutoff, "2027-01-05T20:00:00Z");
  assert.deepEqual(m.calls.filter((c) => c[0] === "payments").map((c) => c[1]), ["2027-01-03T20:00:00.000Z", "2027-01-03T20:00:00.000Z"]);
  // أجزاء الرصيد غير الصفرية بالريال
  assert.deepEqual(body.parts, [
    { key: "processing", label: "قيد المعالجة", amount: 10.4 },
    { key: "available", label: "بانتظار التحويل القادم", amount: 120 },
  ]);
});

test("لم يُحوَّل بعد: الفرق عن الرصيد يظهر صريحاً ولا «يطابق»", async () => {
  const { body } = await pending(pendingFixture(13100));
  assert.equal(body.matches, false);
  assert.equal(body.complete, true);
  assert.equal(body.difference, -0.6);
});

test("الرصيد بلا أرصدة العملات (الوضع التجريبي): قيد المعالجة من الإجمالي، والهللة إلى الريال", () => {
  const out = pendingBreakdown({
    balance: { currency: "SAR", total: "15000", available: 10000, transferred: 0 },
    payments: [], complete: true, cutoff: null, settled: { sales: new Set(), refunds: new Map() }, orders: new Map(), project: "melz-staging",
  });
  assert.equal(out.total, 150);
  assert.deepEqual(out.parts.map((p) => [p.label, p.amount]), [["قيد المعالجة", 50], ["بانتظار التحويل القادم", 100]]);
  assert.equal(out.matches, false);
  assert.equal(out.difference, -150);
  // رصيد مجهول: لا فرق ولا مطابقة
  const unknown = pendingBreakdown({ balance: {}, payments: [], complete: true, cutoff: null, settled: { sales: new Set(), refunds: new Map() }, orders: new Map(), project: "x" });
  assert.equal(unknown.total, null);
  assert.equal(unknown.difference, null);
  assert.equal(unknown.matches, false);
});

test("لم يُحوَّل بعد: بلوغ حد الصفحات يجعل النتيجة ناقصة، ولا تحويلات سابقة: كل الدفعات بلا حد زمني", async () => {
  const pages = Array.from({ length: 15 }, (_, i) => [pay(100 + i, { fee: 0 })]);
  const m = multi({ settlements: [], payments: pages, balance: { currency: "SAR", total: 150000, available: 0 } });
  const { body } = await pending(m);
  const calls = m.calls.filter((c) => c[0] === "payments");
  assert.equal(calls.length, 10);
  assert.equal(calls[0][1], null);
  assert.equal(body.complete, false);
  assert.equal(body.matches, false);
  assert.equal(row(body, "sales").total, 1000);
});

test("لم يُحوَّل بعد: أسطر أحدث تحويل لم تُقرأ: وقت إنشائه حداً فاصلاً والنتيجة ناقصة، وتعذّر ميسر برسالة", async () => {
  const latest = S(1, "2027-01-06T06:00:00Z");
  const m = multi({ settlements: [latest], linesOk: () => false, balance: { currency: "SAR", total: 0, available: 0 } });
  const { status, body } = await pending(m);
  assert.equal(status, 200);
  assert.equal(body.cutoff, "2027-01-06T06:00:00Z");
  assert.equal(body.complete, false);

  const down = multi({ settlements: [] });
  down.ctx.moyasar.getBalance = async () => ({ ok: false, definitive: false });
  assert.equal((await pending(down)).status, 502);
  const noPayments = multi({ settlements: [] });
  noPayments.ctx.moyasar.listPaymentsUpdatedSince = async () => ({ ok: false });
  assert.equal((await pending(noPayments)).status, 502);
});

test("لم يُحوَّل بعد: للمدير بصلاحية الطلبات وحده، ولا اتصال بميسر قبل التحقق", async () => {
  const m = pendingFixture(0);
  for (const profile of [{ role: "kitchen", name: "خ" }, { role: "admin", name: "م", permissions: { menu: true } }, null]) {
    assert.equal((await pending(m, profile)).status, 403);
  }
  assert.equal(m.calls.length, 0);
});
