// node --test cloudflare/lean-payments/staff.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { canAnswerForCustomer, canDeleteUser, canReclaimStaffAccount, canResetStaffPassword, newStaffPermissions, ADMIN_PERMISSION_KEYS } from "./staff.js";

test("المدير الجديد بصلاحيات محدودة لا كاملة، ولا يُمنح ما لا يملكه مُنشئه (البند 6)", () => {
  const full = newStaffPermissions(admin, "admin");
  assert.deepEqual(Object.keys(full).sort(), [...ADMIN_PERMISSION_KEYS].sort());
  assert.deepEqual(Object.keys(full).filter((k) => full[k]), ["dashboard", "orders"]);
  const limited = newStaffPermissions(usersAdmin, "admin");
  assert.equal(Object.values(limited).some(Boolean), false);
  assert.equal(Object.keys(limited).length, ADMIN_PERMISSION_KEYS.length);
  assert.deepEqual(Object.keys(newStaffPermissions(top, "admin")).filter((k) => newStaffPermissions(top, "admin")[k]), ["dashboard", "orders"]);
  assert.deepEqual(newStaffPermissions(admin, "kitchen"), {});
  assert.deepEqual(newStaffPermissions(admin, "driver"), {});
});

const admin = { role: "admin", phone: "0500000001" };
const usersAdmin = { role: "admin", phone: "0500000002", permissions: { users: true } };
const ordersAdmin = { role: "admin", phone: "0500000003", permissions: { orders: true } };
const assistant = { role: "admin", phone: "0500000004", systemRole: "assistantAdmin", permissions: { menu: true } };
const top = { role: "admin", phone: "0561131125" };
const driver = { role: "driver", phone: "0500000005" };
const customer = { role: "customer", phone: "0500000006" };

test("رد العميل بالهاتف يسجله المطبخ أو من يدير الطلبات فقط (ORD-013)", () => {
  for (const c of [{ role: "kitchen" }, admin, ordersAdmin, { role: "admin", permissions: { kitchen: true } }]) {
    assert.equal(canAnswerForCustomer(c), true, JSON.stringify(c));
    assert.equal(canAnswerForCustomer(c, true), false);
  }
  for (const c of [usersAdmin, driver, customer, null, undefined]) assert.equal(canAnswerForCustomer(c), false, JSON.stringify(c));
});

const can = (caller, target, extra = {}) => canResetStaffPassword({ caller, target, ...extra });

test("مدير له صلاحية الأعضاء يعيد كلمة مرور موظف", () => {
  assert.equal(can(admin, driver), true);
  assert.equal(can(usersAdmin, driver), true);
  assert.equal(can(assistant, driver), true);
  assert.equal(can(top, driver), true);
});

test("بلا صلاحية الأعضاء أو بغير دور مدير يُرفض", () => {
  assert.equal(can(ordersAdmin, driver), false);
  assert.equal(can(driver, admin), false);
  assert.equal(can(customer, driver), false);
  assert.equal(can(admin, driver, { isAnonymous: true }), false);
  assert.equal(can(null, driver), false);
  assert.equal(can(admin, null), false);
});

test("المدير الأعلى ومساعده محميان", () => {
  assert.equal(can(admin, top), false);
  assert.equal(can(assistant, top), false);
  assert.equal(can(usersAdmin, assistant), false);
  assert.equal(can(top, assistant), true);
});

test("حذف المستخدم: بصلاحية الأعضاء، ويشمل العميل، ولا يشمل النفس", () => {
  const del = (caller, target, extra = {}) => canDeleteUser({ caller, target, ...extra });
  assert.equal(del(admin, driver), true);
  assert.equal(del(admin, customer), true);
  assert.equal(del(ordersAdmin, driver), false);
  assert.equal(del(admin, top), false);
  assert.equal(del(usersAdmin, assistant), false);
  assert.equal(del(top, assistant), true);
  assert.equal(del(admin, admin, { isSelf: true }), false);
  assert.equal(del(admin, driver, { isAnonymous: true }), false);
});

test("إعادة استخدام حساب محذوف الملف: لدور موظف وبصلاحية الأعضاء", () => {
  const reclaim = (caller, role, phone = "0500000009", extra = {}) =>
    canReclaimStaffAccount({ caller, role, phone, ...extra });
  assert.equal(reclaim(admin, "driver"), true);
  assert.equal(reclaim(admin, "kitchen"), true);
  assert.equal(reclaim(admin, "customer"), false);
  assert.equal(reclaim(ordersAdmin, "driver"), false);
  assert.equal(reclaim(driver, "driver"), false);
  assert.equal(reclaim(admin, "driver", "0500000009", { isAnonymous: true }), false);
  assert.equal(reclaim(admin, "admin", "0561131125"), false);
  assert.equal(reclaim(top, "admin", "0561131125"), true);
});

test("لا يعيد كلمة مروره بنفسه ولا كلمة مرور عميل", () => {
  assert.equal(can(admin, admin, { isSelf: true }), false);
  assert.equal(can(admin, customer), false);
});

test("لا يدير المدير حساب مدير يملك صلاحية لا يملكها هو (كلمة المرور والحذف)", () => {
  const del = (caller, target) => canDeleteUser({ caller, target });
  const menuUsers = { role: "admin", phone: "0500000010", permissions: { users: true, menu: true } };
  const reportsAdmin = { role: "admin", phone: "0500000011", permissions: { reports: true } };
  const menuOnly = { role: "admin", phone: "0500000012", permissions: { menu: true, orders: false } };
  const legacyAll = { role: "admin", phone: "0500000013", permissions: {} };
  const cleaner = { role: "admin", phone: "0500000014", permissions: { orders: true, clearHistory: true } };

  // الهدف يملك صلاحية ليست عند المتصل
  for (const fn of [can, del]) {
    assert.equal(fn(usersAdmin, ordersAdmin), false);
    assert.equal(fn(menuUsers, reportsAdmin), false);
    assert.equal(fn(usersAdmin, legacyAll), false, "الخريطة الفارغة تعني كل الصلاحيات");
    assert.equal(fn(menuUsers, admin), false);
    assert.equal(fn(admin, cleaner), false, "مسح السجل لا تشمله كل الصلاحيات");
  }
  // الهدف لا يملك إلا ما عند المتصل
  for (const fn of [can, del]) {
    assert.equal(fn(menuUsers, menuOnly), true);
    assert.equal(fn(menuUsers, usersAdmin), true);
    assert.equal(fn(admin, legacyAll), true);
    assert.equal(fn(admin, ordersAdmin), true);
    assert.equal(fn(assistant, ordersAdmin), true);
    assert.equal(fn(top, cleaner), true);
    assert.equal(fn(top, legacyAll), true);
  }
  // غير المدراء لا صلاحيات إدارة لهم، فيبقون كما كانوا
  assert.equal(can(usersAdmin, { role: "kitchen", permissions: { menu: true } }), true);
});
