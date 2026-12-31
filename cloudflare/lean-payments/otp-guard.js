// حدود رمز التحقق: محاولات التحقق الخاطئة (SEC-001)، وإرسال الرسائل (SEC-007، SEC-008).
// العدّادات في Firestore (مجموعة otp_guard للخادم وحده، ولا قاعدة تسمح لمتصفح بها)، وكل تحديث
// مشروط بنسخة المستند التي قُرئت، فلا يتجاوز الحدَّ طلبان متزامنان. المحاولة تُحجز قبل سؤال
// مزود الرسائل، وتعذّر قراءة العدّاد أو حجزه يرفض الطلب (الأمان أولاً).
// الدوال هنا نقية عدا atomicUpdate، والتخزين يُمرَّر إليها، فتُختبر بلا شبكة.

export const OTP_MAX_FAILURES = 5; // محاولات خاطئة متتالية قبل القفل
export const OTP_LOCK_SECONDS = 15 * 60;
export const OTP_DAILY_MAX_FAILURES = 15; // بعدها يُقفل الرقم حتى نهاية يومه
export const OTP_IP_VERIFY_FAILS_PER_HOUR = 30; // فلا يقفل عنوان واحد أرقاماً كثيرة
// الانتظار التصاعدي بين كل إرسال والذي يليه للرقم نفسه، ويُعاد بعد يوم من أول إرسال
export const OTP_SEND_BACKOFF = [60, 120, 300, 600, 1200, 1800]; // ثانية
export const OTP_PHONE_SENDS_PER_DAY = 8;
// عالٍ بما يكفي لعملاء يتشاركون عنواناً واحداً، كشبكة المطعم أو شبكة الجوال
export const OTP_IP_SENDS_PER_HOUR = 30;
// السقف العام لكل الأرقام معاً، ويُغيَّر بمتغيري الخادم OTP_GLOBAL_PER_HOUR وOTP_GLOBAL_PER_DAY
export const OTP_GLOBAL_PER_HOUR = 120;
export const OTP_GLOBAL_PER_DAY = 600;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
// للحذف التلقائي إن فُعّلت سياسة TTL على الحقل expireAt، وليس شرطاً لعمل الحدود
const KEEP_MS = 2 * DAY_MS;
const expiry = (now) => new Date(now + KEEP_MS);

const secs = (ms) => Math.max(1, Math.ceil(ms / 1000));

export class OtpGuardUnavailable extends Error {}

// السعودية وحدها: الرقم الموحد +9665 وثمانية أرقام
export const isSaudiMobile = (e164) => /^\+9665\d{8}$/.test(e164);

// عنوان IPv6 يُعدّ بأول 64 بت منه، فلا يتجاوز الحدَّ من يملك شبكة كاملة بتغيير عنوانه
export function ipBucket(ip) {
  const raw = String(ip ?? "").trim().split("%")[0];
  if (!raw) return "none";
  if (!raw.includes(":")) return raw.replace(/[^\w.]/g, "_").slice(0, 64);
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(raw);
  if (mapped) return mapped[1];
  const halves = raw.split("::");
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length > 1 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - tail.length;
  const groups = halves.length > 1 ? [...head, ...Array(Math.max(0, missing)).fill("0"), ...tail] : head;
  const prefix = groups.slice(0, 4);
  if (prefix.length < 4 || prefix.some((g) => !/^[0-9a-f]{1,4}$/i.test(g))) {
    return `v6_${raw.replace(/[^\w]/g, "_").slice(0, 60)}`;
  }
  return `v6_${prefix.map((g) => parseInt(g, 16).toString(16)).join("-")}`;
}

// الحدود العامة من متغيرات الخادم، وقيمة غير صحيحة تعني الافتراضي
export function globalLimits(env = {}) {
  const pick = (v, d) => {
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : d;
  };
  return {
    perHour: pick(env.OTP_GLOBAL_PER_HOUR, OTP_GLOBAL_PER_HOUR),
    perDay: pick(env.OTP_GLOBAL_PER_DAY, OTP_GLOBAL_PER_DAY),
  };
}

const defaultPause = (n) => new Promise((r) => setTimeout(r, 15 * n + Math.random() * 35));

// تحديث ذري لعدة مستندات معاً. docs: { دور: معرّف }. decide تأخذ السجلات بأدوارها وتعيد
// { writes: { دور: سجل جديد أو null للحذف }, ...النتيجة }. الحفظ مشروط بأن المستندات لم
// تتغير منذ قراءتها، وإلا أعيدت القراءة والقرار. store: read(ids) وcommit(list)
export async function atomicUpdate(store, docs, decide, { tries = 8, pause = defaultPause } = {}) {
  const roles = Object.keys(docs);
  const ids = roles.map((r) => docs[r]);
  for (let attempt = 0; attempt < tries; attempt++) {
    if (attempt > 0) await pause(attempt);
    const found = await store.read(ids);
    const records = Object.fromEntries(roles.map((r) => [r, found.get(docs[r])?.data ?? null]));
    const { writes = {}, ...result } = decide(records);
    const list = Object.entries(writes)
      .filter(([role, data]) => data !== null || found.has(docs[role]))
      .map(([role, data]) => ({ id: docs[role], data, version: found.get(docs[role])?.version ?? null }));
    if (list.length === 0 || (await store.commit(list))) return result;
  }
  throw new OtpGuardUnavailable("otp-guard-contention");
}

// ─── التحقق من الرمز ─────────────────────────────────────────────────────────

const COUNT_FIELDS = ["fails", "dayFails", "dayStart", "lockedUntil"];
const counts = (rec, now) => ({ ...Object.fromEntries(COUNT_FIELDS.map((k) => [k, rec?.[k] ?? 0])), expireAt: expiry(now) });
const sameCounts = (a, b) => Boolean(a && b) && COUNT_FIELDS.every((k) => (a[k] ?? 0) === (b[k] ?? 0));

// السجل بعد محاولة خاطئة: القفل القصير عند الحد، واليومي عند حده
function failedRecord(record, now) {
  const sameDay = typeof record?.dayStart === "number" && now - record.dayStart < DAY_MS;
  const dayStart = sameDay ? record.dayStart : now;
  const dayFails = (sameDay ? record?.dayFails ?? 0 : 0) + 1;
  let fails = (sameDay ? record?.fails ?? 0 : 0) + 1;
  let lockedUntil = 0;
  if (dayFails >= OTP_DAILY_MAX_FAILURES) {
    lockedUntil = dayStart + DAY_MS;
  } else if (fails >= OTP_MAX_FAILURES) {
    lockedUntil = now + OTP_LOCK_SECONDS * 1000;
    fails = 0;
  }
  return { fails, dayFails, dayStart, lockedUntil, expireAt: expiry(now) };
}

const hourOf = (now) => Math.floor(now / HOUR_MS);
const countIn = (rec, field, value) => (rec?.[field] === value ? rec.count ?? 0 : 0);

// يحجز محاولة كأنها خاطئة قبل سؤال المزود. الرقم المقفول أو العنوان الذي بلغ حده يُرفض بلا كتابة.
// النتيجة: { locked, retryAfter } أو { writes, lockAfter, reserved }
export function reserveVerify({ phone, ip }, now) {
  if (phone?.lockedUntil > now) return { locked: true, retryAfter: secs(phone.lockedUntil - now) };
  const hour = hourOf(now);
  const ipCount = countIn(ip, "hour", hour);
  if (ipCount >= OTP_IP_VERIFY_FAILS_PER_HOUR) {
    return { locked: true, retryAfter: secs((hour + 1) * HOUR_MS - now) };
  }
  const next = failedRecord(phone, now);
  return {
    writes: { phone: next, ip: { hour, count: ipCount + 1, expireAt: expiry(now) } },
    lockAfter: next.lockedUntil ? secs(next.lockedUntil - now) : 0,
    reserved: { before: phone, after: next, hour },
  };
}

const ipRefund = (ip, hour, now) =>
  ip?.hour === hour && ip.count > 0 ? { hour, count: ip.count - 1, expireAt: expiry(now) } : undefined;

// الرمز صحيح: يُمسح سجل الرقم، وتُعاد محاولة العنوان
export function releaseVerify({ ip }, reserved, now) {
  const back = ipRefund(ip, reserved.hour, now);
  return { writes: { phone: null, ...(back && { ip: back }) } };
}

// المزود رفض مفتاحنا، فالمحاولة ليست خطأ المستخدم: يعود سجل الرقم كما كان، بشرط ألا يكون
// قد تغيّر بعد حجزنا. وإلا بقيت المحاولة محسوبة (الأمان أولاً)
export function refundVerify({ phone, ip }, reserved, now) {
  const writes = {};
  if (sameCounts(phone, reserved.after)) writes.phone = reserved.before ? counts(reserved.before, now) : null;
  const back = ipRefund(ip, reserved.hour, now);
  if (back) writes.ip = back;
  return { writes };
}

// رسالة القفل للمستخدم
export function otpLockedMessage(retryAfter) {
  const minutes = Math.ceil(retryAfter / 60);
  return minutes >= 60
    ? "محاولات خاطئة كثيرة لهذا الرقم، حاول مجدداً غداً"
    : `محاولات خاطئة كثيرة، حاول مجدداً بعد ${minutes} دقيقة`;
}

// ─── إرسال الرمز ─────────────────────────────────────────────────────────────

// يحجز إرسالاً واحداً في كل الحدود معاً، أو يرفض بلا كتابة. النتيجة:
// { limited: "phone" | "ip" | "global", retryAfter } أو { writes, retryAfter }
export function reserveSend({ phone, ip, hour: hourRec, day: dayRec }, now, limits) {
  const fresh = !(typeof phone?.dayStart === "number" && now - phone.dayStart < DAY_MS);
  const p = fresh ? { count: 0, dayCount: 0, dayStart: now, nextAllowedAt: 0 } : phone;
  if (p.nextAllowedAt > now) return { limited: "phone", retryAfter: secs(p.nextAllowedAt - now) };
  if ((p.dayCount ?? 0) >= OTP_PHONE_SENDS_PER_DAY) {
    return { limited: "phone", retryAfter: secs(p.dayStart + DAY_MS - now) };
  }
  const hour = hourOf(now);
  const ipCount = countIn(ip, "hour", hour);
  if (ipCount >= OTP_IP_SENDS_PER_HOUR) return { limited: "ip", retryAfter: secs((hour + 1) * HOUR_MS - now) };
  const hourCount = countIn(hourRec, "hour", hour);
  if (hourCount >= limits.perHour) return { limited: "global", retryAfter: secs((hour + 1) * HOUR_MS - now) };
  const day = Math.floor(now / DAY_MS);
  const dayCount = countIn(dayRec, "day", day);
  if (dayCount >= limits.perDay) return { limited: "global", retryAfter: secs((day + 1) * DAY_MS - now) };

  const count = (p.count ?? 0) + 1;
  const retryAfter = OTP_SEND_BACKOFF[Math.min(count - 1, OTP_SEND_BACKOFF.length - 1)];
  const expireAt = expiry(now);
  return {
    retryAfter,
    writes: {
      phone: { count, dayCount: (p.dayCount ?? 0) + 1, dayStart: p.dayStart, nextAllowedAt: now + retryAfter * 1000, expireAt },
      ip: { hour, count: ipCount + 1, expireAt },
      hour: { hour, count: hourCount + 1, expireAt },
      day: { day, count: dayCount + 1, expireAt },
    },
  };
}

// معرّفات المستندات: الرقم بأرقامه فقط، والعنوان بمجموعته
export const guardIds = {
  verify: (e164, ip) => ({ phone: `vp_${e164.slice(1)}`, ip: `vi_${ipBucket(ip)}` }),
  send: (e164, ip) => ({ phone: `sp_${e164.slice(1)}`, ip: `si_${ipBucket(ip)}`, hour: "sg_hour", day: "sg_day" }),
};
