// اختبارات قواعد الأمان على محاكي Firestore، وتعمل قبل كل نشر للقواعد.
// npx firebase-tools emulators:exec --only firestore --project demo-melz "npm --prefix firestore_tests test"
import test, { after, before, beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

let env;

const guest = (uid) =>
  env.authenticatedContext(uid, { firebase: { sign_in_provider: "anonymous" } }).firestore();
const staff = (uid) =>
  env.authenticatedContext(uid, { firebase: { sign_in_provider: "password" } }).firestore();

const seed = (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));

// الإلغاء باسم من ألغاه من ملفه، ووقته (المراجعة المستقلة 2026-12-19، البند 1)
const NAMES = { kitchen1: "مطبخ", admin1: "مدير", kitchenAdmin: "م", guest1: "ضيف" };
const stamp = (uid) => ({ cancelledBy: uid, cancelledByName: NAMES[uid], cancelledAt: serverTimestamp() });

const order = (over = {}) => ({
  customerId: "guest1",
  status: "pending",
  items: [{ menuItemId: "a", price: 10, quantity: 1 }],
  subtotal: 10,
  deliveryFee: 0,
  total: 10,
  paymentMethod: "cash",
  driverId: null,
  ...over,
});

const ticket = (over = {}) => ({
  customerId: "guest1",
  status: "open",
  messages: [{ senderRole: "customer", text: "مرحبا" }],
  ...over,
});

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-melz",
    firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") },
  });
});

after(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await seed(async (db) => {
    await setDoc(doc(db, "users/admin1"), { role: "admin", name: "مدير" });
    await setDoc(doc(db, "users/super1"), { role: "admin", name: "الأعلى", phone: "0561131125" });
    await setDoc(doc(db, "users/assistant1"), { role: "admin", name: "مساعد", phone: "0533333333", systemRole: "assistantAdmin" });
    await setDoc(doc(db, "users/ordersAdmin"), { role: "admin", name: "طلبات", phone: "0544444444", permissions: { orders: true } });
    await setDoc(doc(db, "users/usersAdmin"), { role: "admin", name: "أعضاء", phone: "0555555555", permissions: { users: true } });
    await setDoc(doc(db, "users/kitchen1"), { role: "kitchen", name: "مطبخ", phone: "0566666666" });
    await setDoc(doc(db, "users/driver1"), { role: "driver", name: "مندوب" });
    await setDoc(doc(db, "users/guest1"), { role: "customer", name: "ضيف", phone: "0500000000" });
    await setDoc(doc(db, "users/guest2"), { role: "customer", name: "آخر", phone: "0511111111" });
    await setDoc(doc(db, "users/oldAnonAdmin"), { role: "admin", name: "حساب استغل الثغرة" });
    await setDoc(doc(db, "menu_items/m1"), { name: "صنف", price: 5, isAvailable: true, optionGroups: [] });
    await setDoc(doc(db, "counters/orderSequence"), { next: 1448 });
    await setDoc(doc(db, "orders/o1"), order());
    await setDoc(doc(db, "support_tickets/t1"), ticket());
  });
});

test("صلاحيات: الضيف ينشئ ملف عميل عادي فقط", async () => {
  const plain = { role: "customer", name: "جديد", extraRoles: [], systemRole: "none", permissions: {} };
  await assertSucceeds(setDoc(doc(guest("new1"), "users/new1"), plain));
  await assertFails(setDoc(doc(guest("new2"), "users/new2"), { ...plain, role: "admin" }));
  await assertFails(setDoc(doc(guest("new3"), "users/new3"), { ...plain, systemRole: "assistantAdmin" }));
  await assertFails(setDoc(doc(guest("new4"), "users/new4"), { ...plain, extraRoles: ["kitchen"] }));
  await assertFails(setDoc(doc(guest("new5"), "users/new5"), { ...plain, permissions: { menu: true } }));
  await assertFails(setDoc(doc(guest("new6"), "users/other"), plain));
});

test("صلاحيات: لا أحد يرقّي نفسه، ويعدّل بياناته العادية", async () => {
  const db = guest("guest1");
  await assertFails(updateDoc(doc(db, "users/guest1"), { role: "admin" }));
  await assertFails(updateDoc(doc(db, "users/guest1"), { permissions: { menu: true } }));
  await assertFails(updateDoc(doc(db, "users/guest1"), { systemRole: "assistantAdmin" }));
  await assertSucceeds(updateDoc(doc(db, "users/guest1"), { name: "اسم جديد" }));
  await assertFails(updateDoc(doc(db, "users/guest2"), { name: "تخريب" }));
  await assertFails(updateDoc(doc(staff("kitchen1"), "users/kitchen1"), { role: "admin" }));
  // الرقم السري لتوفر الأصناف: يحفظه صاحب الحساب لنفسه فقط
  const availabilityPin = { hash: "h", salt: "s", iterations: 100000 };
  await assertSucceeds(updateDoc(doc(staff("kitchen1"), "users/kitchen1"), { availabilityPin }));
  await assertFails(updateDoc(doc(staff("kitchen1"), "users/admin1"), { availabilityPin }));
  await assertSucceeds(updateDoc(doc(staff("admin1"), "users/guest1"), { role: "driver" }));
});

test("صلاحيات: حساب مجهول مكتوب في ملفه مدير لا يُعامل كمدير", async () => {
  const db = guest("oldAnonAdmin");
  await assertFails(getDoc(doc(db, "users/guest1")));
  await assertFails(updateDoc(doc(db, "menu_items/m1"), { price: 1 }));
  await assertFails(deleteDoc(doc(db, "orders/o1")));
});

test("الخصوصية: كل مستخدم يقرأ ملفه فقط، والمدير يقرأ الكل، والمطبخ المناديب فقط (SEC-005)", async () => {
  await assertSucceeds(getDoc(doc(guest("guest1"), "users/guest1")));
  await assertFails(getDoc(doc(guest("guest1"), "users/guest2")));
  await assertFails(getDocs(collection(guest("guest1"), "users")));
  await assertFails(getDoc(doc(staff("driver1"), "users/guest1")));
  await assertSucceeds(getDocs(collection(staff("admin1"), "users")));

  const kitchen = staff("kitchen1");
  await assertFails(getDocs(collection(kitchen, "users")));
  await assertFails(getDoc(doc(kitchen, "users/guest1")));
  await assertFails(getDoc(doc(kitchen, "users/admin1")));
  await assertSucceeds(getDocs(query(collection(kitchen, "users"), where("role", "==", "driver"))));
  await assertSucceeds(getDoc(doc(kitchen, "users/driver1")));
  await assertSucceeds(getDoc(doc(kitchen, "users/kitchen1")));
});

test("صلاحيات المدراء: الإنشاء لا يمنح درجة مدير النظام ولا رقم المدير الأعلى (SEC-002)", async () => {
  const newStaff = (over = {}) => ({
    role: "kitchen", name: "جديد", phone: "0588888888",
    extraRoles: [], systemRole: "none", permissions: {}, ...over,
  });
  const users = staff("usersAdmin");
  await assertSucceeds(setDoc(doc(users, "users/new1"), newStaff()));
  await assertFails(setDoc(doc(users, "users/new2"), newStaff({ role: "admin", systemRole: "assistantAdmin" })));
  await assertFails(setDoc(doc(users, "users/new3"), newStaff({ role: "admin", phone: "0561131125" })));
  await assertFails(setDoc(doc(users, "users/new4"), newStaff({ role: "admin", phone: "+966544174551" })));
  await assertFails(setDoc(doc(staff("assistant1"), "users/new5"), newStaff({ role: "admin", systemRole: "assistantAdmin" })));
  await assertSucceeds(setDoc(doc(staff("super1"), "users/new6"), newStaff({ role: "admin", systemRole: "assistantAdmin" })));
});

test("الطلبات: المتصفح لا ينشئ طلباً ولا يعدّل عدّاد الأرقام", async () => {
  await assertFails(addDoc(collection(guest("guest1"), "orders"), order()));
  await assertFails(addDoc(collection(staff("admin1"), "orders"), order()));
  await assertFails(updateDoc(doc(guest("guest1"), "counters/orderSequence"), { next: 1 }));
  await assertFails(deleteDoc(doc(staff("admin1"), "counters/orderSequence")));
});

test("الطلبات: لا أحد يعدّل المبالغ، والعميل يقرأ طلبه فقط", async () => {
  await assertFails(updateDoc(doc(guest("guest1"), "orders/o1"), { total: 1 }));
  await assertFails(updateDoc(doc(staff("admin1"), "orders/o1"), { total: 1 }));
  await assertFails(updateDoc(doc(staff("kitchen1"), "orders/o1"), { items: [] }));
  await assertSucceeds(getDoc(doc(guest("guest1"), "orders/o1")));
  await assertFails(getDoc(doc(guest("guest2"), "orders/o1")));
  await assertSucceeds(updateDoc(doc(staff("kitchen1"), "orders/o1"), { status: "confirmed" }));
});

test("الطلبات: العميل يلغي طلبه وهو بالانتظار، أو عند نفاد أصنافه", async () => {
  const cancel = (db) => updateDoc(doc(db, "orders/o1"), { status: "cancelled" });
  await assertFails(cancel(guest("guest2")));
  await assertSucceeds(cancel(guest("guest1")));

  await seed((db) => setDoc(doc(db, "orders/o1"), order({ status: "preparing" })));
  await assertFails(cancel(guest("guest1")));

  await seed((db) => setDoc(doc(db, "orders/o1"), order({ status: "preparing", unavailableItemIds: ["a"] })));
  await assertSucceeds(cancel(guest("guest1")));

  await seed((db) => setDoc(doc(db, "orders/o1"), order({ status: "outForDelivery", unavailableItemIds: ["a"] })));
  await assertFails(cancel(guest("guest1")));
});

test("وضع الصيانة: أرقام التجربة يديرها صاحب صلاحية ساعات العمل، ولا يقرأ العميل إلا نفسه", async () => {
  await seed(async (db) => {
    await setDoc(doc(db, "maintenance_testers/guest1"), { phone: "+966500000000" });
    await setDoc(doc(db, "users/hoursAdmin"), { role: "admin", name: "س", phone: "0588888888", permissions: { workHours: true } });
    await setDoc(doc(db, "settings/restaurant"), { isOpen: true, maintenanceMode: false });
  });
  const at = (db, id = "guest1") => doc(db, `maintenance_testers/${id}`);
  await assertSucceeds(getDoc(at(guest("guest1"))));
  await assertSucceeds(getDoc(at(guest("guest2"), "guest2")));
  await assertFails(getDoc(at(guest("guest2"))));
  for (const db of [guest("guest1"), staff("kitchen1"), staff("driver1"), staff("ordersAdmin")]) {
    await assertFails(getDocs(collection(db, "maintenance_testers")));
    await assertFails(setDoc(at(db, "x"), { phone: "1" }));
    await assertFails(setDoc(doc(db, "settings/restaurant"), { maintenanceMode: false }, { merge: true }));
  }
  for (const db of [staff("hoursAdmin"), staff("admin1")]) {
    await assertSucceeds(getDocs(collection(db, "maintenance_testers")));
    await assertSucceeds(setDoc(at(db, "x"), { phone: "1" }));
    await assertSucceeds(deleteDoc(at(db, "x")));
    // تشغيلها وإطفاؤها عبر الخادم وحده، فيصل تنبيهها (مراجعة 2026-12-18، البند 2)
    await assertFails(setDoc(doc(db, "settings/restaurant"), { maintenanceMode: true }, { merge: true }));
  }
});

test("مراجعة 2026-12-18، البند 2: حالة المطعم عبر الخادم، وحقول الدفع والبنك لصاحب صلاحية الإعدادات", async () => {
  await seed(async (db) => {
    await setDoc(doc(db, "settings/restaurant"), { isOpen: true, bankIban: "SA00", restaurantName: "ميلز" });
    await setDoc(doc(db, "users/contentAdmin"), { role: "admin", name: "م", phone: "0577777771", permissions: { content: true } });
    await setDoc(doc(db, "users/settingsAdmin"), { role: "admin", name: "س", phone: "0577777772", permissions: { settings: true } });
  });
  const set = (who, f) => setDoc(doc(staff(who), "settings/restaurant"), f, { merge: true });
  for (const f of [{ bankIban: "SA99" }, { onlinePaymentEnabled: true }, { cashPaymentPolicy: "disabled" }, { bankTransferEnabled: true }]) {
    await assertFails(set("contentAdmin", f));
    await assertSucceeds(set("settingsAdmin", f));
  }
  for (const f of [{ isOpen: false }, { maintenanceMode: true }, { busyUntil: new Date() }, { kitchenOffline: true }]) {
    for (const who of ["contentAdmin", "settingsAdmin", "admin1", "super1"]) await assertFails(set(who, f));
  }
  // ما لم يتغير منها يُحفظ معه كالعادة
  await assertSucceeds(set("contentAdmin", { restaurantName: "ميلز", isOpen: true }));
});

test("مراجعة 2026-12-18، البند 3: الطلب المدفوع إلكترونياً لا يحذفه إلا مسح السجل", async () => {
  for (const [method, ok] of [["mada", false], ["applePay", false], ["cash", true]]) {
    await seed((db) => setDoc(doc(db, "orders/o1"), order({ paymentMethod: method })));
    await (ok ? assertSucceeds : assertFails)(deleteDoc(doc(staff("ordersAdmin"), "orders/o1")));
  }
  await seed((db) => setDoc(doc(db, "orders/o1"), order({ paymentMethod: "mada" })));
  await assertSucceeds(deleteDoc(doc(staff("super1"), "orders/o1")));
});

test("مراجعة 2026-12-18، البند 6: لا مدير بكل الصلاحيات ولا صلاحية لا يملكها مانحها", async () => {
  const none = Object.fromEntries(["dashboard", "orders", "menu", "users", "reports", "settings", "delivery", "workHours", "appearance", "content", "support", "kitchen", "clearHistory"].map((k) => [k, false]));
  const make = (who, permissions) => setDoc(doc(staff(who), "users/newAdmin"), { role: "admin", name: "جديد", phone: "0588888881", permissions });
  await assertFails(make("usersAdmin", {}));
  await assertFails(make("usersAdmin", { ...none, settings: true }));
  await assertSucceeds(make("usersAdmin", { ...none, users: true }));
  await assertSucceeds(make("usersAdmin", none));
  // تعديل صلاحيات مدير آخر بالشرط نفسه
  await assertFails(updateDoc(doc(staff("usersAdmin"), "users/newAdmin"), { permissions: { ...none, orders: true } }));
  await assertFails(updateDoc(doc(staff("usersAdmin"), "users/newAdmin"), { permissions: {} }));
  // مدير النظام والمدير القديم بكل الصلاحيات كما كانا
  await assertSucceeds(updateDoc(doc(staff("super1"), "users/newAdmin"), { permissions: {} }));
  await assertSucceeds(setDoc(doc(staff("admin1"), "users/newKitchen"), { role: "kitchen", name: "م", phone: "0588888882" }));
});

test("ORD-013: الطلب الموقوف على رد العميل لا يتقدم، ويُلغى، ويكمل بعد الرد", async () => {
  const put = (over) => seed((db) => setDoc(doc(db, "orders/o1"), order({ unavailableItemIds: ["a"], ...over })));
  const set = (who, fields) => updateDoc(doc(staff(who), "orders/o1"), { updatedAt: new Date(), ...fields });
  for (const [from, to] of [["pending", "preparing"], ["pending", "confirmed"], ["confirmed", "preparing"], ["preparing", "ready"], ["ready", "delivered"]]) {
    for (const who of ["kitchen1", "admin1"]) {
      await put({ status: from });
      await assertFails(set(who, { status: to }));
      await assertSucceeds(set(who, { status: "cancelled", ...stamp(who) }));
    }
    // بعد الرد، أو إن وُجدت الأصناف
    await put({ status: from });
    await assertSucceeds(set("kitchen1", { unavailableItemIds: [], unavailableAt: null }));
    await assertSucceeds(set("kitchen1", { status: to }));
  }
  // أطول مسار مسموح في القاعدة: مدير بصلاحية المطبخ وحدها وطلب إلكتروني مدفوع
  await seed((db) => setDoc(doc(db, "users/kitchenAdmin"), { role: "admin", name: "م", phone: "0577777777", permissions: { kitchen: true } }));
  for (const [from, to] of [["pending", "preparing"], ["preparing", "ready"], ["ready", "delivered"], ["ready", "cancelled"]]) {
    await put({ status: from, paymentMethod: "applePay", paymentStatus: "paid", unavailableItemIds: to === "cancelled" ? ["a"] : [] });
    await assertSucceeds(set("kitchenAdmin", { status: to, ...(to === "cancelled" ? stamp("kitchenAdmin") : {}) }));
  }
  await put({ status: "ready", driverId: "driver1" });
  await assertFails(set("driver1", { status: "outForDelivery", pickedUpAt: new Date() }));
  // خرج مع المندوب قبل تحديد الأصناف: يُسلَّم
  await put({ status: "outForDelivery", driverId: "driver1" });
  await assertSucceeds(set("driver1", { status: "delivered" }));
  // من سجّل الرد يكتبه الخادم وحده
  await put({ status: "pending" });
  await assertFails(set("kitchen1", { unavailableAnsweredBy: "customer" }));
});

test("إلغاء الموظف يُسجَّل باسمه من ملفه ووقته، ولا يُعدَّل بعده (المراجعة المستقلة، البند 1)", async () => {
  const kitchen = doc(staff("kitchen1"), "orders/o1");
  const paid = () => seed((db) => setDoc(doc(db, "orders/o1"), order({ status: "preparing", paymentMethod: "mada", paymentStatus: "paid" })));
  await paid();
  await assertFails(updateDoc(kitchen, { status: "cancelled" }));
  await assertFails(updateDoc(kitchen, { status: "cancelled", ...stamp("kitchen1"), cancelledByName: "شخص آخر" }));
  await assertFails(updateDoc(kitchen, { status: "cancelled", ...stamp("kitchen1"), cancelledBy: "admin1" }));
  await assertFails(updateDoc(kitchen, { status: "cancelled", ...stamp("kitchen1"), cancelledAt: new Date(0) }));
  await assertSucceeds(updateDoc(kitchen, { status: "cancelled", ...stamp("kitchen1") }));
  // بعد الإلغاء لا يُغيَّر
  await assertFails(updateDoc(doc(staff("admin1"), "orders/o1"), { cancelledByName: "مدير" }));
  await assertFails(updateDoc(doc(staff("admin1"), "orders/o1"), stamp("admin1")));
  // ولا يُكتب بلا إلغاء
  await paid();
  await assertFails(updateDoc(kitchen, { status: "ready", ...stamp("kitchen1") }));
  // العميل: اختياري، وإن كُتب فباسمه هو
  await seed((db) => setDoc(doc(db, "orders/o1"), order()));
  await assertFails(updateDoc(doc(guest("guest1"), "orders/o1"), { status: "cancelled", ...stamp("guest1"), cancelledByName: "مدير" }));
  await assertSucceeds(updateDoc(doc(guest("guest1"), "orders/o1"), { status: "cancelled", ...stamp("guest1") }));
});

test("الطلبات: الحالة تتقدم بالترتيب ولا ترجع، حتى للمدير", async () => {
  const set = (db, status) => updateDoc(doc(db, "orders/o1"), { status });
  const kitchen = staff("kitchen1");
  const admin = staff("admin1");

  await assertFails(set(kitchen, "ready"));
  await assertFails(set(kitchen, "delivered"));
  await assertSucceeds(set(kitchen, "confirmed"));
  await assertFails(set(kitchen, "pending"));
  await assertSucceeds(set(kitchen, "preparing"));
  await assertFails(set(admin, "confirmed"));
  await assertSucceeds(set(kitchen, "ready"));
  await assertSucceeds(set(admin, "delivered"));

  await assertFails(set(admin, "cancelled"));
  await assertFails(set(admin, "ready"));

  // قبول الطلب ينقله من الانتظار إلى التحضير مباشرة
  await seed((db) => setDoc(doc(db, "orders/o1"), order({ status: "pending" })));
  await assertSucceeds(set(kitchen, "preparing"));

  await seed((db) => setDoc(doc(db, "orders/o1"), order({ status: "cancelled" })));
  await assertFails(set(admin, "pending"));
  await assertFails(set(kitchen, "confirmed"));

  await seed((db) => setDoc(doc(db, "orders/o1"), order({ status: "outForDelivery", driverId: "driver1" })));
  await assertFails(set(staff("driver1"), "ready"));
  await assertSucceeds(set(staff("driver1"), "delivered"));
});

test("الطلبات: رفع الإيصال لطلب التحويل البنكي فقط", async () => {
  const attach = (value = "receipt.pdf") =>
    updateDoc(doc(guest("guest1"), "orders/o1"), { paymentReceiptUrl: value });
  await assertFails(attach());
  await seed((db) => setDoc(doc(db, "orders/o1"), order({ paymentMethod: "manualBankTransfer" })));
  await assertFails(attach("https://evil.example/receipt.pdf"));
  await assertSucceeds(attach());
});

test("الطلبات: حالة الدفع لا يكتبها المطبخ ولا المندوب، والمندوب يعدّل حقول عمله فقط (SEC-003)", async () => {
  const pay = (db, value = "paid") => updateDoc(doc(db, "orders/o1"), { paymentStatus: value });

  // الدفع الإلكتروني: لا يكتب أحد حالته من المتصفح، فهي للخادم وحده
  await seed((d) => setDoc(doc(d, "orders/o1"), order({
    status: "ready", driverId: "driver1", paymentMethod: "card", paymentStatus: "pending",
  })));
  await assertFails(pay(staff("driver1")));
  await assertFails(pay(staff("kitchen1")));
  await assertFails(pay(staff("admin1")));
  await assertFails(pay(guest("guest1")));

  // المندوب لا ينقل الطلب لغيره، ولا يغيّر بيانات العميل أو الإيصال، ولا يلغي
  const drv = doc(staff("driver1"), "orders/o1");
  await assertFails(updateDoc(drv, { driverId: "driver2" }));
  await assertFails(updateDoc(drv, { customerPhone: "0599999999" }));
  await assertFails(updateDoc(drv, { deliveryAddress: "عنوان آخر" }));
  await assertFails(updateDoc(drv, { paymentReceiptUrl: "receipt.pdf" }));
  await assertFails(updateDoc(drv, { status: "cancelled" }));

  // وأعماله الفعلية تبقى تعمل: الموافقة، والموقع الحي، والاستلام، والتسليم
  await assertSucceeds(updateDoc(drv, { driverAcceptedAt: new Date(), updatedAt: new Date() }));
  await assertSucceeds(updateDoc(drv, { driverLat: 24.7, driverLng: 46.7, driverLocationUpdatedAt: new Date() }));
  await assertSucceeds(updateDoc(drv, { status: "outForDelivery", pickedUpAt: new Date(), updatedAt: new Date() }));
  await assertSucceeds(updateDoc(drv, { status: "delivered", updatedAt: new Date() }));

  // واعتذاره عن الطلب يزيل تعيينه
  await seed((d) => setDoc(doc(d, "orders/o1"), order({ status: "ready", driverId: "driver1", driverName: "مندوب" })));
  await assertSucceeds(updateDoc(drv, {
    driverId: null, driverName: null, driverPhone: null, assignedAt: null, driverAcceptedAt: null, updatedAt: new Date(),
  }));

  // المطبخ يبقى يعيّن المندوب
  await assertSucceeds(updateDoc(doc(staff("kitchen1"), "orders/o1"), {
    driverId: "driver1", driverName: "مندوب", assignedAt: new Date(), updatedAt: new Date(),
  }));

  // التحويل البنكي اليدوي: صاحب صلاحية الطلبات يؤكد ويسترجع، وغيره لا
  await seed((d) => setDoc(doc(d, "orders/o1"), order({ paymentMethod: "manualBankTransfer", paymentStatus: "pending" })));
  await assertFails(pay(staff("kitchen1")));
  await assertFails(pay(staff("usersAdmin")));
  await assertFails(updateDoc(doc(staff("ordersAdmin"), "orders/o1"), { paymentStatus: "paid", status: "confirmed" }));
  await assertFails(pay(staff("admin1"), "whatever"));
  await assertSucceeds(pay(staff("ordersAdmin")));
  await assertSucceeds(pay(staff("admin1"), "refunded"));
});

test("الدفع الإلكتروني (مدى، Apple Pay): لا تسليم قبل تأكيد ميسر، ولا أحد يكتب حقول الدفع (المرحلة 2)", async () => {
  for (const method of ["mada", "applePay"]) {
    // بانتظار التأكيد: التحضير مسموح، والخروج للتوصيل والتسليم ممنوعان على الجميع
    await seed((d) => setDoc(doc(d, "orders/o1"), order({
      status: "ready", driverId: "driver1", paymentMethod: method, paymentStatus: "pending",
    })));
    await assertFails(updateDoc(doc(staff("kitchen1"), "orders/o1"), { status: "delivered", updatedAt: new Date() }));
    await assertFails(updateDoc(doc(staff("admin1"), "orders/o1"), { status: "outForDelivery", updatedAt: new Date() }));
    await assertFails(updateDoc(doc(staff("driver1"), "orders/o1"), { status: "outForDelivery", updatedAt: new Date() }));
    await seed((d) => setDoc(doc(d, "orders/o1"), order({ status: "pending", paymentMethod: method, paymentStatus: "pending" })));
    await assertSucceeds(updateDoc(doc(staff("kitchen1"), "orders/o1"), { status: "preparing", updatedAt: new Date() }));

    // حقول الدفع للخادم وحده، حتى للمدير
    for (const field of ["paymentStatus", "paymentId", "paidAt", "paidAmount", "paymentConfirmedBy", "paymentIssue", "paymentOpen", "paymentCheck", "checkoutId", "refundedAt", "refundedAmount", "manualRefundedAmount", "manualRefundedAt", "manualRefundedBy"]) {
      await assertFails(updateDoc(doc(staff("admin1"), "orders/o1"), { [field]: "x" }));
      await assertFails(updateDoc(doc(staff("ordersAdmin"), "orders/o1"), { [field]: "x" }));
    }

    // المؤكَّد دفعه يُسلَّم عادياً
    await seed((d) => setDoc(doc(d, "orders/o1"), order({ status: "ready", paymentMethod: method, paymentStatus: "paid" })));
    await assertSucceeds(updateDoc(doc(staff("kitchen1"), "orders/o1"), { status: "delivered", updatedAt: new Date() }));

    // العميل لا يلغي طلبه المدفوع إلكترونياً بنفسه (الاسترداد عبر المطعم)
    await seed((d) => setDoc(doc(d, "orders/o1"), order({ status: "pending", paymentMethod: method, paymentStatus: "paid" })));
    await assertFails(updateDoc(doc(guest("guest1"), "orders/o1"), { status: "cancelled", updatedAt: new Date() }));

    // إلا عند نفاد أصناف حدّدها المدير: يلغي ويسترجع المدير المبلغ
    for (const status of ["pending", "preparing", "ready"]) {
      await seed((d) => setDoc(doc(d, "orders/o1"), order({ status, paymentMethod: method, paymentStatus: "paid", unavailableItemIds: ["a"] })));
      await assertFails(updateDoc(doc(guest("guest2"), "orders/o1"), { status: "cancelled", updatedAt: new Date() }));
      await assertSucceeds(updateDoc(doc(guest("guest1"), "orders/o1"), { status: "cancelled", updatedAt: new Date() }));
    }
    await seed((d) => setDoc(doc(d, "orders/o1"), order({ status: "outForDelivery", driverId: "driver1", paymentMethod: method, paymentStatus: "paid", unavailableItemIds: ["a"] })));
    await assertFails(updateDoc(doc(guest("guest1"), "orders/o1"), { status: "cancelled", updatedAt: new Date() }));
  }

  // الطلب النقدي لم يتأثر: يُسلَّم بلا دفع مسبق، ويلغيه العميل وهو بالانتظار
  await seed((d) => setDoc(doc(d, "orders/o1"), order({ status: "ready", paymentMethod: "cash", paymentStatus: "pending" })));
  await assertSucceeds(updateDoc(doc(staff("kitchen1"), "orders/o1"), { status: "delivered", updatedAt: new Date() }));
  await seed((d) => setDoc(doc(d, "orders/o1"), order({ status: "pending", paymentMethod: "cash" })));
  await assertSucceeds(updateDoc(doc(guest("guest1"), "orders/o1"), { status: "cancelled", updatedAt: new Date() }));

  // جلسات الدفع وسجل الإشعارات: لا يصل إليها أي متصفح
  await seed(async (d) => {
    await setDoc(doc(d, "checkouts/c1"), { customerId: "guest1", amountHalalas: 1000 });
    await setDoc(doc(d, "payment_events/e1"), { type: "payment_paid" });
    await setDoc(doc(d, "telegram/config"), { chatId: "-100" });
  });
  for (const db of [guest("guest1"), staff("admin1"), staff("kitchen1")]) {
    await assertFails(getDoc(doc(db, "checkouts/c1")));
    await assertFails(getDoc(doc(db, "payment_events/e1")));
    await assertFails(getDoc(doc(db, "telegram/config")));
    await assertFails(setDoc(doc(db, "telegram/config"), { chatId: "-200" }));
    await assertFails(setDoc(doc(db, "checkouts/c2"), { customerId: "guest1" }));
  }
});

test("القائمة: الجميع يقرأ، والمطبخ يغيّر توفر الصنف فقط", async () => {
  await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), "menu_items/m1")));
  await assertFails(updateDoc(doc(guest("guest1"), "menu_items/m1"), { price: 1 }));
  await assertSucceeds(updateDoc(doc(staff("kitchen1"), "menu_items/m1"), { isAvailable: false }));
  await assertFails(updateDoc(doc(staff("kitchen1"), "menu_items/m1"), { price: 1 }));
  await assertFails(updateDoc(doc(staff("kitchen1"), "menu_items/m1"), { optionGroups: [{ id: "g" }] }));
  await assertSucceeds(updateDoc(doc(staff("admin1"), "menu_items/m1"), { price: 7 }));
});

test("المستندات القانونية: الجميع يقرأ، ويعدّلها صاحب صلاحية الإعدادات فقط", async () => {
  await seed((d) => setDoc(doc(d, "legal/privacy_policy"), { title: "سياسة الخصوصية", sections: [] }));
  await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), "legal/privacy_policy")));
  await assertSucceeds(setDoc(doc(staff("admin1"), "legal/terms_conditions"), { title: "الشروط", sections: [] }));
  await assertFails(setDoc(doc(staff("ordersAdmin"), "legal/privacy_policy"), { title: "x" }));
  await assertFails(setDoc(doc(staff("kitchen1"), "legal/privacy_policy"), { title: "x" }));
  await assertFails(setDoc(doc(guest("guest1"), "legal/privacy_policy"), { title: "x" }));
});

test("عميل الرقم (Custom Token): لا يرقّي نفسه ولا يقرأ إلا طلبه", async () => {
  const customer = (uid) =>
    env.authenticatedContext(uid, { firebase: { sign_in_provider: "custom" } }).firestore();
  await seed((d) => setDoc(doc(d, "users/c_966500000000"), { role: "customer", name: "0500000000", phone: "0500000000" }));
  const db = customer("c_966500000000");
  await assertFails(updateDoc(doc(db, "users/c_966500000000"), { role: "admin" }));
  await assertFails(updateDoc(doc(db, "users/c_966500000000"), { permissions: { users: true } }));
  await assertFails(setDoc(doc(customer("c_966511111111"), "users/c_966511111111"), { role: "admin", name: "x" }));
  await assertFails(getDoc(doc(db, "orders/o1")));
  await assertFails(setDoc(doc(db, "legal/privacy_policy"), { title: "x" }));
});

test("توثيق الأرقام: للمطبخ والمدير فقط", async () => {
  const mark = (db) => setDoc(doc(db, "verified_phones/0500000000"), { verifiedBy: "x" });
  await assertSucceeds(mark(staff("kitchen1")));
  await assertSucceeds(mark(staff("admin1")));
  await assertFails(mark(guest("guest1")));
  await assertFails(mark(staff("driver1")));
  await assertFails(getDocs(collection(guest("guest1"), "verified_phones")));
  await assertSucceeds(getDocs(collection(staff("kitchen1"), "verified_phones")));
});

test("الدعم: العميل يضيف رسالته فقط، ولا يعبث بالتذكرة", async () => {
  const db = guest("guest1");
  const ref = doc(db, "support_tickets/t1");
  const mine = { senderRole: "customer", text: "سؤال" };

  await assertSucceeds(updateDoc(ref, { messages: arrayUnion(mine), updatedAt: new Date() }));
  await assertFails(updateDoc(ref, { messages: [] }));
  await assertFails(updateDoc(ref, { messages: [{ senderRole: "customer", text: "تحريف" }] }));
  await assertFails(updateDoc(ref, { messages: arrayUnion({ senderRole: "admin", text: "رد مزيف" }) }));
  await assertFails(updateDoc(ref, { status: "closed" }));
  await assertFails(updateDoc(ref, { customerId: "guest2" }));
  await assertFails(updateDoc(doc(guest("guest2"), "support_tickets/t1"), { messages: arrayUnion(mine) }));

  await seed((d) => setDoc(doc(d, "support_tickets/t1"), ticket({ status: "closed" })));
  await assertSucceeds(updateDoc(ref, { messages: arrayUnion(mine), status: "open" }));

  await assertSucceeds(
    updateDoc(doc(staff("admin1"), "support_tickets/t1"), {
      messages: arrayUnion({ senderRole: "admin", text: "رد" }),
      status: "closed",
    })
  );
});

test("ملخصات التقارير: لمن له صلاحية التقارير فقط", async () => {
  const path = "daily_summaries/2026-11-01";
  await assertSucceeds(setDoc(doc(staff("admin1"), path), { totalOrders: 1 }));
  await assertSucceeds(getDoc(doc(staff("admin1"), path)));
  await assertFails(getDoc(doc(staff("ordersAdmin"), path)));
  await assertFails(setDoc(doc(staff("ordersAdmin"), path), { totalOrders: 9 }));
  await assertFails(getDoc(doc(staff("kitchen1"), path)));
  await assertFails(getDoc(doc(guest("guest1"), path)));
});

test("حدود الطول: الملف الشخصي ورسائل الدعم", async () => {
  const long = (n) => "ا".repeat(n);
  const me = doc(guest("guest1"), "users/guest1");
  await assertSucceeds(updateDoc(me, { name: long(60) }));
  await assertFails(updateDoc(me, { name: long(61) }));

  const plain = { role: "customer", extraRoles: [], systemRole: "none", permissions: {} };
  await assertFails(setDoc(doc(guest("new1"), "users/new1"), { ...plain, name: long(61) }));

  const ref = doc(guest("guest1"), "support_tickets/t1");
  const say = (text) => ({ messages: arrayUnion({ senderRole: "customer", text }) });
  await assertSucceeds(updateDoc(ref, say(long(1000))));
  await assertFails(updateDoc(ref, say(long(1001))));

  const newTicket = (text, over = {}) =>
    setDoc(doc(guest("guest1"), "support_tickets/n1"), ticket({
      messages: [{ senderRole: "customer", text }],
      ...over,
    }));
  await assertFails(newTicket(long(1001)));
  await assertFails(newTicket("سؤال", { customerName: long(61) }));
  await assertSucceeds(newTicket(long(1000), { customerName: long(60) }));

  const many = Array.from({ length: 200 }, (_, i) => ({ senderRole: "customer", text: String(i) }));
  await seed((d) => setDoc(doc(d, "support_tickets/t1"), ticket({ messages: many })));
  await assertFails(updateDoc(ref, say("الرسالة 201")));
});

test("صلاحيات المدراء: المدير المحدود يعمل في صلاحيته فقط", async () => {
  const limited = staff("ordersAdmin");
  await assertSucceeds(updateDoc(doc(limited, "orders/o1"), { status: "confirmed" }));
  await assertFails(updateDoc(doc(limited, "menu_items/m1"), { price: 1 }));
  await assertFails(setDoc(doc(limited, "settings/restaurant"), { isOpen: false }));
  await assertFails(updateDoc(doc(limited, "users/guest1"), { role: "driver" }));
  await assertFails(updateDoc(doc(limited, "users/ordersAdmin"), { permissions: { users: true } }));
  await assertFails(deleteDoc(doc(limited, "users/guest1")));
  await assertFails(updateDoc(doc(staff("usersAdmin"), "orders/o1"), { status: "confirmed" }));
});

test("صلاحيات المدراء: حماية المدير الأعلى ومساعده", async () => {
  const users = staff("usersAdmin");
  await assertSucceeds(updateDoc(doc(users, "users/guest1"), { role: "driver" }));
  await assertFails(updateDoc(doc(users, "users/super1"), { role: "customer" }));
  await assertFails(deleteDoc(doc(users, "users/super1")));
  await assertFails(updateDoc(doc(users, "users/assistant1"), { name: "تعديل" }));
  await assertFails(updateDoc(doc(users, "users/guest2"), { systemRole: "assistantAdmin" }));
  await assertFails(updateDoc(doc(users, "users/usersAdmin"), { permissions: { users: true, menu: true } }));
  await assertFails(updateDoc(doc(users, "users/guest2"), { phone: "0561131125" }));

  const assistant = staff("assistant1");
  await assertSucceeds(updateDoc(doc(assistant, "users/guest2"), { name: "تعديل" }));
  await assertSucceeds(updateDoc(doc(assistant, "users/assistant1"), { permissions: { menu: true } }));
  await assertFails(updateDoc(doc(assistant, "users/super1"), { name: "تعديل" }));
  await assertFails(updateDoc(doc(assistant, "users/guest2"), { systemRole: "assistantAdmin" }));

  const top = staff("super1");
  await assertSucceeds(updateDoc(doc(top, "users/assistant1"), { systemRole: "none" }));
  await assertSucceeds(updateDoc(doc(top, "users/usersAdmin"), { systemRole: "assistantAdmin" }));
  await assertSucceeds(updateDoc(doc(top, "users/super1"), { permissions: { menu: false } }));
  await assertSucceeds(updateDoc(doc(top, "menu_items/m1"), { price: 9 }));
});

test("لا أحد يغيّر رقمه بنفسه، موظفاً كان أو عميلاً، ولا يأخذ أحد رقم المدير الأعلى", async () => {
  await assertFails(updateDoc(doc(staff("kitchen1"), "users/kitchen1"), { phone: "0599999999" }));
  // الموظف لا يكتب اسمه ولا يغيّره (البند 5، وD-039)، ولو كان مكانه رقمه. الإدارة تسمّيه
  await assertFails(updateDoc(doc(staff("kitchen1"), "users/kitchen1"), { name: "اسم جديد" }));
  await seed((d) => setDoc(doc(d, "users/kitchen2"), { role: "kitchen", name: "0566666667", phone: "0566666667" }));
  await assertFails(updateDoc(doc(staff("kitchen2"), "users/kitchen2"), { name: "خالد" }));
  await assertSucceeds(updateDoc(doc(staff("usersAdmin"), "users/kitchen2"), { name: "خالد" }));
  // العميل: رقمه هو رقم الدخول برمز التحقق، فلا يغيّره ولا يمسحه
  await assertFails(updateDoc(doc(guest("guest1"), "users/guest1"), { phone: "0522222222" }));
  await assertFails(updateDoc(doc(guest("guest1"), "users/guest1"), { phone: null }));
  await assertSucceeds(updateDoc(doc(guest("guest1"), "users/guest1"), { name: "اسم آخر" }));
  await assertFails(updateDoc(doc(guest("guest1"), "users/guest1"), { phone: "0561131125" }));
});

test("الدعم: التذكرة الجديدة باسم العميل وبرسالته", async () => {
  const col = collection(guest("guest1"), "support_tickets");
  await assertSucceeds(addDoc(col, ticket()));
  await assertFails(addDoc(col, ticket({ customerId: "guest2" })));
  await assertFails(addDoc(col, ticket({ messages: [{ senderRole: "admin", text: "مزيف" }] })));
  await assertFails(addDoc(col, ticket({ status: "closed" })));
});

test("مسح السجل: للمدير الأعلى ولمن منحه إياها فقط", async () => {
  await seed(async (d) => {
    await setDoc(doc(d, "users/cleaner"), { role: "admin", name: "ماسح", phone: "0577777777", permissions: { clearHistory: true } });
    await setDoc(doc(d, "daily_summaries/2026-11-01"), { totalOrders: 1 });
  });

  // المدير بلا صلاحيات محددة ومساعد المدير لا يمسحان الملخصات بهذه الصلاحية
  await assertFails(deleteDoc(doc(staff("ordersAdmin"), "daily_summaries/2026-11-01")));
  await assertFails(deleteDoc(doc(guest("guest1"), "orders/o1")));

  const cleaner = staff("cleaner");
  await assertSucceeds(getDocs(collection(cleaner, "orders")));
  await assertSucceeds(deleteDoc(doc(cleaner, "orders/o1")));
  await assertSucceeds(deleteDoc(doc(cleaner, "daily_summaries/2026-11-01")));
  // ولا تمتد لغير الطلبات
  await assertFails(deleteDoc(doc(cleaner, "support_tickets/t1")));
  await assertFails(deleteDoc(doc(cleaner, "menu_items/m1")));
});

test("مدير النظام الثاني (0544174551) له صلاحيات المدير الأعلى نفسها", async () => {
  await seed((d) => setDoc(doc(d, "users/super2"), { role: "admin", name: "مدير ثانٍ", phone: "0544174551", permissions: { orders: true } }));
  const second = staff("super2");
  await assertSucceeds(updateDoc(doc(second, "users/ordersAdmin"), { permissions: { orders: true, clearHistory: true } }));
  await assertSucceeds(updateDoc(doc(second, "menu_items/m1"), { price: 9 }));
  await assertSucceeds(deleteDoc(doc(second, "orders/o1")));
  // ولا يأخذ أحد رقمه
  await assertFails(updateDoc(doc(guest("guest1"), "users/guest1"), { phone: "0544174551" }));
});

test("مسح السجل: لا يمنحها إلا المدير الأعلى", async () => {
  const users = staff("usersAdmin");
  await assertFails(updateDoc(doc(users, "users/ordersAdmin"), { permissions: { orders: true, clearHistory: true } }));
  // لا يمنح صلاحية ليست عنده (البند 6)
  await assertFails(updateDoc(doc(users, "users/ordersAdmin"), { permissions: { orders: true, menu: true } }));
  // ولا يعدّل مديراً يملك صلاحية ليست عنده (ordersAdmin يملك الطلبات)، ويعدّل من هو ضمن صلاحياته
  await assertFails(updateDoc(doc(users, "users/ordersAdmin"), { permissions: { orders: false, users: true } }));
  await seed((d) => setDoc(doc(d, "users/plainAdmin"), { role: "admin", name: "عادي", phone: "0588888883", permissions: { orders: false } }));
  await assertSucceeds(updateDoc(doc(users, "users/plainAdmin"), { permissions: { orders: false, users: true } }));
  await assertFails(setDoc(doc(users, "users/newAdmin"), { role: "admin", name: "جديد", phone: "0588888888", permissions: { clearHistory: true } }));
  await assertFails(updateDoc(doc(staff("assistant1"), "users/assistant1"), { permissions: { clearHistory: true } }));
  await assertSucceeds(updateDoc(doc(staff("super1"), "users/ordersAdmin"), { permissions: { orders: true, clearHistory: true } }));
  await seed((d) => setDoc(doc(d, "daily_summaries/2026-11-02"), { totalOrders: 1 }));
  await assertSucceeds(deleteDoc(doc(staff("ordersAdmin"), "daily_summaries/2026-11-02")));
});

test("المطابقة: يقرؤها المدير بصلاحية الطلبات وحده، ولا يكتبها أحد من المتصفح", async () => {
  await seed((db) => setDoc(doc(db, "reconciliations/2026-12-12"), { day: "2026-12-12", status: "diff" }));
  await assertSucceeds(getDoc(doc(staff("ordersAdmin"), "reconciliations/2026-12-12")));
  for (const db of [staff("usersAdmin"), staff("kitchen1"), staff("driver1"), guest("guest1")]) {
    await assertFails(getDoc(doc(db, "reconciliations/2026-12-12")));
  }
  await assertFails(updateDoc(doc(staff("ordersAdmin"), "reconciliations/2026-12-12"), { status: "ok" }));
  await assertFails(setDoc(doc(staff("super1"), "reconciliations/2026-12-13"), { status: "ok" }));
});

test("صلاحيات المدراء: لا يعدّل المدير المحدود ملف مدير أقوى منه ولا يحذفه", async () => {
  await seed(async (d) => {
    await setDoc(doc(d, "users/menuUsers"), { role: "admin", name: "قائمة", phone: "0577777781", permissions: { users: true, menu: true } });
    await setDoc(doc(d, "users/menuOnly"), { role: "admin", name: "قائمة فقط", phone: "0577777782", permissions: { menu: true } });
    await setDoc(doc(d, "users/reportsOnly"), { role: "admin", name: "تقارير", phone: "0577777783", permissions: { reports: true } });
    await setDoc(doc(d, "users/cleaner2"), { role: "admin", name: "ماسح", phone: "0577777784", permissions: { orders: true, clearHistory: true } });
  });
  const limited = staff("menuUsers");
  // الهدف يملك صلاحية ليست عند المتصل، أو كل الصلاحيات (الخريطة الفارغة)
  await assertFails(updateDoc(doc(limited, "users/reportsOnly"), { name: "تعديل" }));
  await assertFails(deleteDoc(doc(limited, "users/reportsOnly")));
  await assertFails(updateDoc(doc(limited, "users/admin1"), { name: "تعديل" }));
  await assertFails(deleteDoc(doc(limited, "users/admin1")));
  // الهدف ضمن صلاحيات المتصل
  await assertSucceeds(updateDoc(doc(limited, "users/menuOnly"), { name: "تعديل" }));
  await assertSucceeds(updateDoc(doc(limited, "users/kitchen1"), { name: "تعديل" }));
  await assertSucceeds(deleteDoc(doc(limited, "users/menuOnly")));
  // المدير بكل الصلاحيات لا يمس من مُنح مسح السجل، والمدير الأعلى يمسه
  await assertFails(updateDoc(doc(staff("admin1"), "users/cleaner2"), { name: "تعديل" }));
  await assertSucceeds(updateDoc(doc(staff("admin1"), "users/ordersAdmin"), { name: "تعديل" }));
  await assertSucceeds(updateDoc(doc(staff("super1"), "users/cleaner2"), { name: "تعديل" }));
});

test("عدّادات رمز التحقق (otp_guard) للخادم وحده", async () => {
  await seed((d) => setDoc(doc(d, "otp_guard/vp_966500000000"), { fails: 4 }));
  for (const db of [guest("guest1"), staff("super1"), staff("admin1")]) {
    await assertFails(getDoc(doc(db, "otp_guard/vp_966500000000")));
    await assertFails(setDoc(doc(db, "otp_guard/vp_966500000000"), { fails: 0 }));
    await assertFails(deleteDoc(doc(db, "otp_guard/vp_966500000000")));
  }
});
