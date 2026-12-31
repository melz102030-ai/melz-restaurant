// تحويلات ميسر: من أين جاء مبلغ التحويل. قراءة فقط، وبميسر مزيفة
import { test } from "node:test";
import assert from "node:assert/strict";
import { breakdown, processSettlements } from "./settlements.js";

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
  return { calls, reads, ctx: { env, store, moyasar } };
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
  assert.equal(rows[0], "البند,رقم الطلب,رقم عملية ميسر,التاريخ,مبلغ العملية,رسوم ميسر,الصافي");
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
  assert.deepEqual(body.settlements, [{ id: SID, createdAt: "2027-01-05T06:00:00Z", reference: "2027010506000001", count: 38, currency: "SAR", amount: 4116.84, bankFee: 5.75, transferred: 4111.09 }]);
  assert.equal(body.nextPage, 2);
  assert.equal((await processSettlements({ profile: ADMIN, action: "list", page: 2 }, s.ctx)).body.nextPage, null);
});

test("للمدير بصلاحية الطلبات وحده، ورقم تحويل صالح، وخطأ ميسر برسالة، ولا كتابة", async () => {
  const s = setup();
  for (const profile of [{ role: "kitchen", name: "خ" }, { role: "admin", name: "م", permissions: { menu: true } }, null]) {
    for (const action of ["list", "show", "x"]) {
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
    orderId: "c2", orderNumber: 1002, paymentId: "p2", at: "2026-12-27T15:00:00Z",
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
