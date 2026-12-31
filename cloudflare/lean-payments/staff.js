// قرارات صلاحية إدارة الموظفين من جهة الخادم، مطابقة لقواعد الأمان في firestore.rules.
// دوال نقية بلا شبكة، ومغطّاة باختبارات staff.test.mjs.

const SUPER_PHONES = [
  "0561131125", "966561131125", "+966561131125", "00966561131125",
  "0544174551", "966544174551", "+966544174551", "00966544174551",
];

const isSuperPhone = (phone) => SUPER_PHONES.includes(phone);

const STAFF_ROLES = ["admin", "kitchen", "driver"];

// صلاحية في لوحة الإدارة، مطابقة لـ hasPerm في القواعد. caller ملف المتصل من
// users، وisAnonymous لحسابه (الضيف ليس موظفاً أبداً)
// اسم الموظف كما يُسجَّل في الاسترجاع وتنبيهاته: حرفان فأكثر، وليس رقماً (من لا اسم له
// يُحفظ جواله مكان الاسم). null: لا اسم، فيُطلب منه قبل أي عمل يُسجَّل باسمه
export function staffName(profile) {
  const name = String(profile?.name ?? "").trim().replace(/\s+/g, " ");
  if (name.length < 2 || /^[\d+\s()\-٠-٩]+$/.test(name)) return null;
  return name.slice(0, 40);
}

export function hasAdminPermission(caller, key, isAnonymous = false) {
  if (isAnonymous || !caller || caller.role !== "admin") return false;
  const permissions = caller.permissions ?? {};
  return (
    isSuperPhone(caller.phone ?? "") ||
    caller.systemRole === "assistantAdmin" ||
    Object.keys(permissions).length === 0 ||
    permissions[key] === true
  );
}

// المطبخ يسجّل رد عميله بعد الاتصال به على الأصناف غير المتوفرة، كمن يدير الطلب في القواعد
export const canAnswerForCustomer = (caller, isAnonymous = false) =>
  !isAnonymous && (caller?.role === "kitchen" ||
    hasAdminPermission(caller, "orders") || hasAdminPermission(caller, "kitchen"));

const hasUsersPermission = (caller, isAnonymous) => hasAdminPermission(caller, "users", isAnonymous);

// صلاحيات مدير كما تُقرأ في القواعد: الرقم الأعلى ومساعد المدير والخريطة الفارغة تعني كل
// الصلاحيات، عدا مسح السجل فلا يملكها إلا الرقم الأعلى أو من مُنحها صراحة (canClearHistory)
function holdsAllPermissions(p) {
  return p?.role === "admin" && (isSuperPhone(p.phone ?? "") || p.systemRole === "assistantAdmin" ||
    Object.keys(p.permissions ?? {}).length === 0);
}
const holdsClearHistory = (p) =>
  p?.role === "admin" && (isSuperPhone(p.phone ?? "") || p.permissions?.clearHistory === true);

// لا يدير المدير حساب مدير يملك صلاحية لا يملكها هو، فلا يغيّر كلمة مروره ولا يحذفه
export function targetWithinCaller(caller, target) {
  if (target?.role !== "admin") return true;
  if (holdsClearHistory(target) && !holdsClearHistory(caller)) return false;
  if (holdsAllPermissions(caller)) return true;
  if (holdsAllPermissions(target)) return false;
  return ADMIN_PERMISSION_KEYS.every((k) => target.permissions?.[k] !== true || caller.permissions?.[k] === true);
}

// المدير الأعلى يدير الجميع. غيره لا يمسّ المدير الأعلى ولا مساعده، ولا مديراً أقوى منه
function canManageTarget(caller, target) {
  if (isSuperPhone(caller.phone ?? "")) return true;
  return !isSuperPhone(target.phone ?? "") && target.systemRole !== "assistantAdmin" &&
    targetWithinCaller(caller, target);
}

export function canResetStaffPassword({ caller, target, isAnonymous, isSelf }) {
  if (!target || !hasUsersPermission(caller, isAnonymous)) return false;
  // صاحب الحساب يغيّرها بكلمته الحالية، ولا حسابات دخول بكلمة مرور للعملاء
  if (isSelf || target.role === "customer") return false;
  return canManageTarget(caller, target);
}

export function canDeleteUser({ caller, target, isAnonymous, isSelf }) {
  if (!target || isSelf || !hasUsersPermission(caller, isAnonymous)) return false;
  return canManageTarget(caller, target);
}

// إعادة استخدام حساب دخول بقي بلا ملف لموظف حُذف قبل حذف الحسابات مع الملفات
// صلاحيات المدير الجديد (مراجعة 2026-12-18، البند 6): لوحة التحكم والطلبات فقط، وما لا يملكه
// المُنشئ لا يمنحه. الخريطة كاملة المفاتيح فلا تُقرأ فارغةً بمعنى «كل الصلاحيات»
export const ADMIN_PERMISSION_KEYS = ["dashboard", "orders", "menu", "users", "reports", "settings",
  "delivery", "workHours", "appearance", "content", "support", "kitchen", "clearHistory"];
export function newStaffPermissions(caller, role) {
  if (role !== "admin") return {};
  return Object.fromEntries(ADMIN_PERMISSION_KEYS.map((k) =>
    [k, (k === "dashboard" || k === "orders") && hasAdminPermission(caller, k)]));
}

export function canReclaimStaffAccount({ caller, isAnonymous, role, phone }) {
  if (!hasUsersPermission(caller, isAnonymous) || !STAFF_ROLES.includes(role)) return false;
  return !isSuperPhone(phone) || isSuperPhone(caller.phone ?? "");
}
