// D-047: صفحة الدفعات، قراءة فقط
import { test } from "node:test";
import assert from "node:assert/strict";
import { processTransactions, viewOf } from "./transactions.js";

const env = { ONLINE_PAYMENTS: "test", FIREBASE_PROJECT_ID: "melz-staging", MOYASAR_SECRET_KEY: "sk_test_" + "x".repeat(8) };
const ADMIN = { role: "admin", name: "سعد", permissions: { orders: true } };
const NOW = new Date("2026-12-22T20:00:00Z");

const pay = (id, at, extra = {}) => ({
  id, status: "paid", amount: 2500, fee: 45, refunded: 0, created_at: at, updated_at: at, description: "Meals",
  ip: "1.2.3.4", callback_url: "https://x",
  metadata: { project: "melz-staging", checkout_id: "c-" + id },
  source: { type: "applepay", company: "mada", name: "حامل البطاقة", number: "XXXX-XXXX-XXXX-3024", token: "tok_secret",
    gateway_id: "moyasar_ap_1", reference_number: "635523172290", authorization_code: "123456", response_code: "00",
    message: "APPROVED", issuer_name: "BARQ", issuer_country: "SA", issuer_card_type: "debit", issuer_card_category: "classic" },
  ...extra,
});

function setup(pages) {
  const calls = [];
  const moyasar = { listPayments: async (page) => { calls.push(page); return pages[page - 1] ?? { ok: true, body: { payments: [], meta: {} } }; } };
  const store = { getOrders: async (ids) => ids.filter((id) => id !== "c-p9").map((id) => ({ id, orderNumber: 1400 + ids.indexOf(id) })) };
  return { calls, ctx: { env, store, moyasar, now: NOW } };
}

test("دفعات اليوم بتوقيت الرياض، ناجحة وفاشلة، لمطعمنا فقط، الأحدث أولاً، وبرقم الطلب", async () => {
  const { calls, ctx } = setup([
    { ok: true, body: { meta: { next_page: 2 }, payments: [
      pay("p1", "2026-12-22T21:30:00Z"), // 12:30 ص يوم 23 بتوقيت الرياض
      pay("p2", "2026-12-22T18:00:00Z", { status: "failed", amount: 2500, fee: 0, source: { type: "applepay", company: "mada", response_code: "57", message: "DECLINED" } }),
      pay("p3", "2026-12-22T10:00:00Z", { metadata: { project: "kababjik", checkout_id: "c-p3" } }),
    ] } },
    { ok: true, body: { meta: {}, payments: [pay("p9", "2026-12-21T22:30:00Z"), pay("p0", "2026-12-21T20:00:00Z")] } },
  ]);
  const { status, body } = await processTransactions({ profile: ADMIN, day: "2026-12-22" }, ctx);
  assert.equal(status, 200);
  assert.deepEqual(calls, [1, 2]);
  assert.deepEqual(body.payments.map((p) => p.id), ["p2", "p9"]);
  const [failed, paid] = body.payments;
  assert.deepEqual([failed.status, failed.source.responseCode, failed.source.message, failed.orderNumber], ["failed", "57", "DECLINED", 1400]);
  assert.deepEqual([paid.amount, paid.fee, paid.orderNumber, paid.source.issuerName], [25, 0.45, null, "BARQ"]);
  assert.equal(body.complete, true);
});

test("لا يخرج رمز البطاقة ولا اسم حاملها ولا عنوان العميل", () => {
  const v = JSON.stringify(viewOf(pay("p1", "2026-12-22T10:00:00Z"), null));
  for (const secret of ["tok_secret", "حامل البطاقة", "1.2.3.4", "callback"]) assert.ok(!v.includes(secret), secret);
  assert.ok(v.includes("635523172290") && v.includes("XXXX-XXXX-XXXX-3024"));
});

test("للمدير بصلاحية الطلبات وحده، ويوم صالح غير مستقبلي، وخطأ ميسر برسالة", async () => {
  const { ctx } = setup([]);
  for (const profile of [{ role: "kitchen", name: "خ" }, { role: "admin", name: "م", permissions: { menu: true } }, null]) {
    assert.equal((await processTransactions({ profile, day: "2026-12-22" }, ctx)).status, 403);
  }
  for (const day of ["2026-12-23", "2026-13-01", "x", undefined]) {
    assert.equal((await processTransactions({ profile: ADMIN, day }, ctx)).status, 400, String(day));
  }
  const down = setup([{ ok: false }]).ctx;
  assert.equal((await processTransactions({ profile: ADMIN, day: "2026-12-22" }, down)).status, 502);
  assert.equal((await processTransactions({ profile: ADMIN, day: "2026-12-22" }, { ...ctx, env: { ...env, MOYASAR_SECRET_KEY: undefined } })).status, 503);
});
