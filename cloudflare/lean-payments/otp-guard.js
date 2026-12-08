// حد المحاولات الخاطئة لرمز التحقق لكل رقم جوال (SEC-001).
// بلا هذا الحد يمكن تخمين الرمز ثم تغيير كلمة مرور أي موظف أو دخول حساب أي عميل.
// السجل في OTP_RATE بالرقم الموحد (+9665...)، فلا تُتجاوز الحدود بتغيير صيغة الرقم.
//
// قيد معروف: تخزين KV متسق تدريجياً بين مواقع Cloudflare (حتى دقيقة تقريباً)،
// فمهاجم يوزّع محاولاته على مواقع مختلفة قد يحصل على محاولات أكثر قليلاً من الحد
// قبل أن يصل القفل لكل المواقع. الحد اليومي يقيّد ذلك أيضاً.

export const OTP_MAX_FAILURES = 5; // محاولات خاطئة متتالية قبل القفل
export const OTP_LOCK_SECONDS = 15 * 60;
export const OTP_DAILY_MAX_FAILURES = 15; // بعدها يُقفل الرقم حتى نهاية اليوم
const DAY_SECONDS = 24 * 60 * 60;

const keyFor = (e164) => `otpfail:${e164}`;

// يعيد حالة القفل والسجل الحالي. أي خلل في التخزين يُعامَل كقفل (الأمان أولاً)
export async function checkOtpLock(kv, e164, nowMs = Date.now()) {
  if (!kv) return { locked: true, retryAfter: 60, record: null, unavailable: true };
  let record;
  try {
    record = await kv.get(keyFor(e164), { type: "json" });
  } catch {
    return { locked: true, retryAfter: 60, record: null, unavailable: true };
  }
  if (record?.lockedUntil > nowMs) {
    return { locked: true, retryAfter: Math.ceil((record.lockedUntil - nowMs) / 1000), record };
  }
  return { locked: false, retryAfter: 0, record };
}

// يسجّل نتيجة محاولة. النجاح يمسح العدّاد، والخطأ يزيده ويقفل عند الحد.
// يعيد retryAfter بالثواني إن أدّت هذه المحاولة للقفل، وإلا 0
export async function recordOtpResult(kv, e164, ok, record, nowMs = Date.now()) {
  if (!kv) return 0;
  const key = keyFor(e164);
  if (ok) {
    await kv.delete(key).catch(() => {});
    return 0;
  }

  const dayStart = record?.dayStart && nowMs - record.dayStart < DAY_SECONDS * 1000 ? record.dayStart : nowMs;
  const sameDay = dayStart === record?.dayStart;
  const dayFails = (sameDay ? record?.dayFails ?? 0 : 0) + 1;
  let fails = (sameDay ? record?.fails ?? 0 : 0) + 1;
  let lockedUntil = 0;

  if (dayFails >= OTP_DAILY_MAX_FAILURES) {
    lockedUntil = dayStart + DAY_SECONDS * 1000;
  } else if (fails >= OTP_MAX_FAILURES) {
    lockedUntil = nowMs + OTP_LOCK_SECONDS * 1000;
    fails = 0;
  }

  await kv
    .put(key, JSON.stringify({ fails, dayFails, dayStart, lockedUntil }), { expirationTtl: DAY_SECONDS })
    .catch(() => {});
  return lockedUntil ? Math.ceil((lockedUntil - nowMs) / 1000) : 0;
}

// رسالة القفل للمستخدم
export function otpLockedMessage(retryAfter) {
  const minutes = Math.ceil(retryAfter / 60);
  return minutes >= 60
    ? "محاولات خاطئة كثيرة لهذا الرقم، حاول مجدداً غداً"
    : `محاولات خاطئة كثيرة، حاول مجدداً بعد ${minutes} دقيقة`;
}
