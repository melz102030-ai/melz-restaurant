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
  await store.addStaffEvent({ type: "status", text, by: uid, byName: who.name, at: now, announced: false });
  return reply(200, { ok: true, busyUntil: fields.busyUntil });
}

// ─── اتصال المطبخ (D-033) ───────────────────────────────────────────────────
// جهاز المطبخ يبلّغ الخادم كل دقيقة. إن انقطع 3 دقائق والمطعم مفتوح، يظهر للعملاء «مشغول»
// ويُنبَّه البوت، وبعودته يعود الاستقبال ويُنبَّه. حالة الانقطاع في settings تُكتب عند التحول
// فقط، فلا تتكرر قراءات العملاء كل دقيقة
export const KITCHEN_OFFLINE_AFTER_MS = 3 * 60_000;

export async function processKitchenHeartbeat({ uid, profile }, { store, now = new Date() }) {
  const who = actor(profile, runsKitchen);
  if (who.error) return who.error;
  await store.setPresence({ lastSeen: now, by: uid, byName: who.name });
  const settings = await store.getSettings();
  if (settings.kitchenOffline === true) {
    await store.patchSettings({ kitchenOffline: false });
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
  if (settings.kitchenOffline === true || settings.maintenanceMode === true) return;
  if (!isRestaurantOpen({ ...settings, busyUntil: null }, now.getTime())) return;
  const presence = await store.getPresence();
  // جهاز لم يبلّغ قط (قبل تحديث صفحة المطبخ): لا حكم
  if (!presence?.lastSeen) return;
  const silent = now - new Date(presence.lastSeen);
  if (silent < KITCHEN_OFFLINE_AFTER_MS) return;
  await store.patchSettings({ kitchenOffline: true });
  await store.addStaffEvent({
    type: "system", at: now, announced: false,
    text: `انقطع اتصال المطبخ منذ ${Math.round(silent / 60_000)} دقائق\nالمطعم يظهر «مشغول» للعملاء حتى يعود الاتصال`,
  });
}

// وضع الصيانة للإدارة وحدها (صلاحية ساعات العمل)
export async function processMaintenance({ uid, profile, on }, { store, now = new Date() }) {
  const who = actor(profile, (p) => hasAdminPermission(p, "workHours"));
  if (who.error) return who.error;
  if (typeof on !== "boolean") return reply(400, { error: "invalid-body" });
  await store.patchSettings({ maintenanceMode: on });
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
