import { test } from "node:test";
import assert from "node:assert/strict";
import {
  atomicUpdate,
  globalLimits,
  ipBucket,
  isSaudiMobile,
  otpLockedMessage,
  OtpGuardUnavailable,
  refundVerify,
  releaseVerify,
  reserveSend,
  reserveVerify,
  OTP_DAILY_MAX_FAILURES,
  OTP_GLOBAL_PER_DAY,
  OTP_GLOBAL_PER_HOUR,
  OTP_LOCK_SECONDS,
  OTP_MAX_FAILURES,
  OTP_PHONE_SENDS_PER_DAY,
} from "./otp-guard.js";

// تخزين وهمي بالواجهة نفسها (read وcommit المشروط بالنسخة)، بتداخل الطلبات المتزامنة
function fakeStore() {
  const docs = new Map();
  let clock = 0;
  const tick = () => new Promise((r) => setImmediate(r));
  return {
    docs,
    async read(ids) {
      await tick();
      return new Map(ids.filter((id) => docs.has(id)).map((id) => [id, docs.get(id)]));
    },
    async commit(list) {
      await tick();
      if (list.some(({ id, version }) => (docs.get(id)?.version ?? null) !== version)) return false;
      for (const { id, data } of list) {
        if (data === null) docs.delete(id);
        else docs.set(id, { data: structuredClone(data), version: ++clock });
      }
      return true;
    },
  };
}

const IDS = { phone: "vp_966500000000", ip: "vi_203.0.113.1" };
const MIN = 60 * 1000;
const noPause = { pause: async () => {} };

// محاولة كاملة كما يفعلها الخادم: حجز، ثم نتيجة المزود
async function attempt(store, ok, now) {
  const hold = await atomicUpdate(store, IDS, (r) => reserveVerify(r, now), noPause);
  if (hold.locked) return "locked";
  if (ok) await atomicUpdate(store, IDS, (r) => releaseVerify(r, hold.reserved, now), noPause);
  return ok ? "ok" : "wrong";
}

test("القفل بعد الحد من المحاولات الخاطئة، فلا يُسأل مزود الرمز بعدها", async () => {
  const store = fakeStore();
  const t = 1_000_000;
  for (let i = 0; i < OTP_MAX_FAILURES; i++) assert.equal(await attempt(store, false, t + i), "wrong");
  assert.equal(await attempt(store, true, t + 10), "locked");
  const hold = reserveVerify({ phone: store.docs.get(IDS.phone).data }, t + 10);
  assert.ok(hold.retryAfter > OTP_LOCK_SECONDS - 5 && hold.retryAfter <= OTP_LOCK_SECONDS);
});

test("المحاولة الخامسة تحجز القفل قبل سؤال المزود", () => {
  let phone = null;
  for (let i = 0; i < OTP_MAX_FAILURES - 1; i++) phone = reserveVerify({ phone }, 1).writes.phone;
  const fifth = reserveVerify({ phone }, 1);
  assert.equal(fifth.lockAfter, OTP_LOCK_SECONDS);
  assert.equal(reserveVerify({ phone: fifth.writes.phone }, 2).locked, true);
});

test("القفل ينتهي بعد مدته، والرمز الصحيح يمسح عدّاد الرقم", async () => {
  const store = fakeStore();
  const t = 1_000_000;
  for (let i = 0; i < OTP_MAX_FAILURES; i++) await attempt(store, false, t);
  assert.equal(await attempt(store, true, t + 16 * MIN), "ok");
  assert.equal(store.docs.has(IDS.phone), false);
});

test("محاولات خاطئة أقل من الحد ثم الصحيح: لا قفل", async () => {
  const store = fakeStore();
  for (let i = 0; i < OTP_MAX_FAILURES - 1; i++) await attempt(store, false, 1);
  assert.equal(await attempt(store, true, 2), "ok");
});

test("الحد اليومي: بعد انتهاء الأقفال القصيرة يُقفل الرقم لبقية اليوم", async () => {
  const store = fakeStore();
  let t = 1_000_000;
  let wrong = 0;
  while (wrong < OTP_DAILY_MAX_FAILURES) {
    if ((await attempt(store, false, t)) === "wrong") wrong++;
    t += 61 * MIN; // ينتظر انتهاء كل قفل قصير، وساعة العنوان
  }
  const hold = reserveVerify({ phone: store.docs.get(IDS.phone).data }, t);
  assert.equal(hold.locked, true);
  assert.ok(hold.retryAfter > OTP_LOCK_SECONDS, "القفل اليومي أطول من القصير");
  assert.equal(await attempt(store, true, 1_000_000 + 24 * 60 * MIN + 1), "ok");
});

test("التزامن: من 40 محاولة متزامنة لا يُحجز أكثر من الحد", async () => {
  const store = fakeStore();
  const results = await Promise.allSettled(Array.from({ length: 40 }, (_, i) =>
    atomicUpdate(store, { phone: IDS.phone, ip: `vi_ip${i}` }, (r) => reserveVerify(r, 5), { tries: 50, ...noPause })));
  const reserved = results.filter((r) => r.status === "fulfilled" && !r.value.locked);
  assert.equal(reserved.length, OTP_MAX_FAILURES);
  assert.equal(results.filter((r) => r.status === "rejected").length, 0);
});

test("تعذّر الحفظ بعد المحاولات يرفض (الأمان أولاً)", async () => {
  const store = { read: async () => new Map(), commit: async () => false };
  await assert.rejects(atomicUpdate(store, IDS, (r) => reserveVerify(r, 1), noPause), OtpGuardUnavailable);
  const broken = { read: async () => { throw new Error("down"); } };
  await assert.rejects(atomicUpdate(broken, IDS, (r) => reserveVerify(r, 1), noPause));
});

test("رفض المزود لمفتاحنا يعيد السجل كما كان، إلا إن تغيّر بعد الحجز", () => {
  const hold = reserveVerify({ phone: null, ip: null }, 10);
  const back = refundVerify({ phone: hold.writes.phone, ip: hold.writes.ip }, hold.reserved, 10);
  assert.equal(back.writes.phone, null);
  assert.equal(back.writes.ip.count, 0);
  const changed = { ...hold.writes.phone, fails: 3 };
  assert.equal("phone" in refundVerify({ phone: changed, ip: null }, hold.reserved, 10).writes, false);
});

test("رسالة القفل بالدقائق، ولليوم الكامل رسالة الغد", () => {
  assert.equal(otpLockedMessage(15 * 60), "محاولات خاطئة كثيرة، حاول مجدداً بعد 15 دقيقة");
  assert.equal(otpLockedMessage(5 * 60 * 60), "محاولات خاطئة كثيرة لهذا الرقم، حاول مجدداً غداً");
});

test("الجوال السعودي وحده", () => {
  for (const ok of ["+966500000000", "+966599999999"]) assert.equal(isSaudiMobile(ok), true, ok);
  for (const bad of ["+96650000000", "+966400000000", "+12025550123", "0500000000", "+9665000000001"]) {
    assert.equal(isSaudiMobile(bad), false, bad);
  }
});

test("مجموعة العنوان: IPv4 كما هو، وIPv6 بأول 64 بت", () => {
  assert.equal(ipBucket("203.0.113.7"), "203.0.113.7");
  assert.equal(ipBucket("2001:db8:1:2::1"), "v6_2001-db8-1-2");
  assert.equal(ipBucket("2001:0DB8:0001:0002:aaaa:bbbb:cccc:dddd"), "v6_2001-db8-1-2");
  assert.equal(ipBucket("2001:db8::5"), "v6_2001-db8-0-0");
  assert.equal(ipBucket("::ffff:198.51.100.4"), "198.51.100.4");
  assert.equal(ipBucket(""), "none");
  assert.equal(ipBucket(null), "none");
  assert.match(ipBucket("bad/../value"), /^[\w.]+$/);
});

test("الحدود العامة من المتغيرات، والقيمة غير الصحيحة تعني الافتراضي", () => {
  assert.deepEqual(globalLimits({}), { perHour: OTP_GLOBAL_PER_HOUR, perDay: OTP_GLOBAL_PER_DAY });
  assert.deepEqual(globalLimits({ OTP_GLOBAL_PER_HOUR: "50", OTP_GLOBAL_PER_DAY: "200" }), { perHour: 50, perDay: 200 });
  assert.deepEqual(globalLimits({ OTP_GLOBAL_PER_HOUR: "x", OTP_GLOBAL_PER_DAY: "-1" }), { perHour: 120, perDay: 600 });
});

test("الإرسال: انتظار تصاعدي، وحد يومي للرقم", () => {
  const limits = { perHour: 1000, perDay: 1000 };
  let phone = null;
  let t = 0;
  for (let i = 0; i < OTP_PHONE_SENDS_PER_DAY; i++) {
    const slot = reserveSend({ phone }, t, limits);
    assert.equal(slot.limited, undefined, `الإرسال ${i + 1}`);
    phone = slot.writes.phone;
    assert.equal(reserveSend({ phone }, t + 1000, limits).limited, "phone", "قبل انتهاء الانتظار");
    t = phone.nextAllowedAt;
  }
  const capped = reserveSend({ phone }, t, limits);
  assert.equal(capped.limited, "phone");
  assert.ok(capped.retryAfter > 0);
  assert.equal(reserveSend({ phone }, 24 * 60 * MIN + 1, limits).limited, undefined, "يُعاد بعد يوم");
});

test("الإرسال: السقف العام في الساعة وفي اليوم", () => {
  const now = 10 * 60 * MIN;
  const hour = Math.floor(now / (60 * MIN));
  const day = Math.floor(now / (24 * 60 * MIN));
  const limits = { perHour: 3, perDay: 5 };
  assert.equal(reserveSend({ hour: { hour, count: 3 } }, now, limits).limited, "global");
  assert.equal(reserveSend({ hour: { hour: hour - 1, count: 3 } }, now, limits).limited, undefined);
  assert.equal(reserveSend({ day: { day, count: 5 } }, now, limits).limited, "global");
  const ok = reserveSend({ hour: { hour, count: 2 }, day: { day, count: 4 } }, now, limits);
  assert.equal(ok.writes.hour.count, 3);
  assert.equal(ok.writes.day.count, 5);
});
