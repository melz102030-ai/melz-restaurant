// تغييرات الموظفين التي تُبلَّغ بها الإدارة في البوت باسم من فعلها (D-033): حالة المطعم من
// المطبخ أو الإدارة، ووضع الصيانة، وإيقاف الأصناف. الخادم يكتبها ويسجّلها، فلا يُنسب تغيير
// لغير صاحبه. المخزن يُمرَّر، فتُختبر بلا Firestore.
import { hasAdminPermission, staffName } from "./staff.js";
import { isRestaurantOpen } from "./pricing.js";

const reply = (status, body) => ({ status, body });
const RIYADH_MS = 3 * 60 * 60 * 1000;
const ID_RE = /^[\w-]{1,128}$/;
export const BUSY_MINUTES = [15, 30, 45, 60];
const MAX_ITEMS = 100;

export const riyadhClock = (date) => {
  const t = new Date(new Date(date).getTime() + RIYADH_MS);
  const h = t.getUTCHours();
  return `${h % 12 || 12}:${String(t.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "ص" : "م"}`;
};

const runsKitchen = (p) =>
  p?.role === "kitchen" || hasAdminPermission(p, "kitchen") || hasAdminPermission(p, "dashboard") || hasAdminPermission(p, "workHours");
const editsMenu = (p) => p?.role === "kitchen" || hasAdminPermission(p, "kitchen") || hasAdminPermission(p, "menu");

function actor(profile, allowed) {
  if (!allowed(profile)) return { error: reply(403, { error: "forbidden", message: "ليست لديك صلاحية لهذا" }) };
  const name = staffName(profile);
  if (!name) return { error: reply(409, { error: "name-required", message: "أضف اسمك في حسابك أولاً" }) };
  return { name };
}

// مفتوح، أو مشغول مدة ثم يعود وحده بلا تنبيه، أو مغلق
export async function processRestaurantStatus({ uid, profile, state, minutes }, { store, now = new Date() }) {
  const who = actor(profile, runsKitchen);
  if (who.error) return who.error;
  let fields;
  let text;
  if (state === "open") {
    fields = { isOpen: true, busyUntil: null };
    text = "المطعم مفتوح";
  } else if (state === "closed") {
    fields = { isOpen: false, busyUntil: null };
    text = "المطعم مغلق";
  } else if (state === "busy" && BUSY_MINUTES.includes(minutes)) {
    const until = new Date(now.getTime() + minutes * 60_000);
    fields = { isOpen: true, busyUntil: until };
    text = `المطعم مشغول ${minutes} دقيقة، يعود ${riyadhClock(until)}`;
  } else {
    return reply(400, { error: "invalid-state" });
  }
  await store.patchSettings(fields);
  if (state === "open") await markOpened(store, now);
  await store.addStaffEvent({ type: "status", text, by: uid, byName: who.name, at: now, announced: false });
  return reply(200, { ok: true, busyUntil: fields.busyUntil });
}

// ─── اتصال المطبخ (D-033) ───────────────────────────────────────────────────
// جهاز المطبخ يبلّغ الخادم كل دقيقة. إن انقطع 3 دقائق والمطعم مفتوح، يظهر للعملاء «مشغول»
// ويُنبَّه البوت، وبعودته يعود الاستقبال ويُنبَّه. حالة الانقطاع في settings تُكتب عند التحول
// فقط، فلا تتكرر قراءات العملاء كل دقيقة
export const KITCHEN_OFFLINE_AFTER_MS = 3 * 60_000;
// عند فتح المطعم يبقى «مشغول» للعملاء حتى يتصل المطبخ، والبوت يُنبَّه بعد هذه المهلة فقط (D-046)
export const KITCHEN_OPENING_GRACE_MS = 15 * 60_000;

const presenceFields = (p) => ({ lastSeen: new Date(p.lastSeen), by: p.by ?? null, byName: p.byName ?? null });

// فتح يدوي أو إنهاء صيانة: تبدأ المهلة من الآن. ونبض المطبخ يكتب الوثيقة كاملة فيمحو الوقت
async function markOpened(store, now) {
  const presence = await store.getPresence();
  if (presence?.lastSeen) await store.setPresence({ ...presenceFields(presence), openedAt: now, offlineAlerted: presence.offlineAlerted === true });
}

// متى فُتح المطعم، بالجدول أو يدوياً، إن كان قريباً. وإلا null
function recentOpening(settings, presence, now) {
  const manual = presence.openedAt ? new Date(presence.openedAt).getTime() : 0;
  let scheduled = 0;
  for (let ms = 60_000; ms <= KITCHEN_OPENING_GRACE_MS + 5 * 60_000; ms += 60_000) {
    if (!isRestaurantOpen(settings, now.getTime() - ms)) {
      scheduled = now.getTime() - ms + 60_000;
      break;
    }
  }
  return Math.max(manual, scheduled) || null;
}

const minutesLabel = (ms) => {
  const n = Math.round(ms / 60_000);
  return n >= 3 && n <= 10 ? `${n} دقائق` : `${n} دقيقة`;
};

export async function processKitchenHeartbeat({ uid, profile }, { store, now = new Date() }) {
  const who = actor(profile, runsKitchen);
  if (who.error) return who.error;
  const settings = await store.getSettings();
  const wasOffline = settings.kitchenOffline === true;
  const alerted = wasOffline && (await store.getPresence())?.offlineAlerted === true;
  await store.setPresence({ lastSeen: now, by: uid, byName: who.name });
  if (wasOffline) await store.patchSettings({ kitchenOffline: false });
  // لا تُبلَّغ عودة لم يُبلَّغ انقطاعها
  if (alerted) {
    await store.addStaffEvent({ type: "system", text: "عاد اتصال المطبخ، والمطعم يستقبل الطلبات", by: uid, byName: who.name, at: now, announced: false });
  }
  return reply(200, { ok: true });
}

// كل دقيقة من المجدول: انقطاع المطبخ، وانتهاء «مشغول» (يعود وحده، ويُبلَّغ البوت)
export async function checkRestaurantState({ store, now = new Date() }) {
  const settings = await store.getSettings();
  const until = settings.busyUntil ? new Date(settings.busyUntil) : null;
  if (until && until <= now) {
    await store.patchSettings({ busyUntil: null });
    if (now - until < 6 * 60 * 60_000) {
      await store.addStaffEvent({ type: "system", text: "انتهت مدة «مشغول»، وعاد المطعم يستقبل الطلبات", at: now, announced: false });
    }
  }
  if (settings.maintenanceMode === true) return;
  const schedule = { ...settings, busyUntil: null, kitchenOffline: false };
  if (!isRestaurantOpen(schedule, now.getTime())) {
    // انتهى الدوام: لا يبقى انقطاع معلّق لليوم التالي
    if (settings.kitchenOffline === true) await store.patchSettings({ kitchenOffline: false });
    return;
  }
  const presence = await store.getPresence();
  // جهاز لم يبلّغ قط (قبل تحديث صفحة المطبخ): لا حكم
  if (!presence?.lastSeen) return;
  const silent = now - new Date(presence.lastSeen);
  if (silent < KITCHEN_OFFLINE_AFTER_MS) return;

  const isNew = settings.kitchenOffline !== true;
  if (isNew) await store.patchSettings({ kitchenOffline: true });
  else if (presence.offlineAlerted === true) return;

  const opened = recentOpening(schedule, presence, now);
  const sinceOpening = opened !== null && new Date(presence.lastSeen).getTime() < opened;
  const keep = { ...presenceFields(presence), openedAt: presence.openedAt ? new Date(presence.openedAt) : null };
  if (sinceOpening && now.getTime() - opened < KITCHEN_OPENING_GRACE_MS) {
    // علامة تنبيه من دوام سابق لا تمنع تنبيه هذا الدوام
    if (presence.offlineAlerted === true) await store.setPresence(keep);
    return;
  }
  await store.setPresence({ ...keep, offlineAlerted: true });
  await store.addStaffEvent({
    type: "system", at: now, announced: false,
    text: sinceOpening
      ? `المطبخ لم يتصل منذ فتح المطعم قبل ${minutesLabel(now.getTime() - opened)}\nالمطعم يظهر «مشغول» للعملاء حتى يتصل`
      : `انقطع اتصال المطبخ منذ ${minutesLabel(silent)}\nالمطعم يظهر «مشغول» للعملاء حتى يعود الاتصال`,
  });
}

// وضع الصيانة للإدارة وحدها (صلاحية ساعات العمل)
export async function processMaintenance({ uid, profile, on }, { store, now = new Date() }) {
  const who = actor(profile, (p) => hasAdminPermission(p, "workHours"));
  if (who.error) return who.error;
  if (typeof on !== "boolean") return reply(400, { error: "invalid-body" });
  await store.patchSettings({ maintenanceMode: on });
  if (!on) await markOpened(store, now);
  await store.addStaffEvent({
    type: "status", text: on ? "تفعيل وضع الصيانة" : "إيقاف وضع الصيانة", by: uid, byName: who.name, at: now, announced: false,
  });
  return reply(200, { ok: true });
}

// توفر الأصناف: يُكتب الحقل وحده. التنبيه عند الإيقاف فقط، لا عند الإعادة
export async function processItemsAvailability({ uid, profile, items }, { store, now = new Date() }) {
  const who = actor(profile, editsMenu);
  if (who.error) return who.error;
  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_ITEMS ||
      !items.every((i) => typeof i?.id === "string" && ID_RE.test(i.id) && typeof i.isAvailable === "boolean")) {
    return reply(400, { error: "invalid-body" });
  }
  const docs = await store.getMenuItems(items.map((i) => i.id));
  if (items.some((i) => !docs.has(i.id))) return reply(404, { error: "item-not-found", message: "لم يُعثر على الصنف، حدّث الصفحة" });
  // ما كان متوفراً قبل الحفظ ثم أُوقف
  const stopped = items.filter((i) => !i.isAvailable && docs.get(i.id).isAvailable !== false);
  const names = [...new Set(stopped.map((i) => String(docs.get(i.id).name ?? "").trim() || i.id))];
  await store.setItemsAvailability(items);
  if (names.length) {
    await store.addStaffEvent({ type: "items", names, by: uid, byName: who.name, at: now, announced: false });
  }
  return reply(200, { ok: true });
}
