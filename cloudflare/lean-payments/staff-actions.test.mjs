// D-033: حالة المطعم والصيانة وإيقاف الأصناف، باسم من فعلها
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRestaurantState, processItemsAvailability, processKitchenHeartbeat, processMaintenance, processRestaurantStatus } from "./staff-actions.js";

const NOW = new Date("2026-12-18T18:10:00Z"); // 9:10 م بتوقيت الرياض
const KITCHEN = { role: "kitchen", name: "خالد" };

function memory(items = {}) {
  const s = { settings: { isOpen: true }, events: [], items: new Map(Object.entries(items)) };
  return {
    s,
    patchSettings: async (f) => Object.assign(s.settings, f),
    addStaffEvent: async (e) => s.events.push(e),
    getMenuItems: async (ids) => new Map(ids.filter((id) => s.items.has(id)).map((id) => [id, s.items.get(id)])),
    getSettings: async () => ({ ...s.settings }),
    getPresence: async () => s.presence ?? null,
    setPresence: async (f) => { s.presence = { ...f }; },
    setItemsAvailability: async (list) => list.forEach((i) => Object.assign(s.items.get(i.id), { isAvailable: i.isAvailable })),
  };
}

test("المطبخ: مفتوح ومشغول بمدة ومغلق، وكلها باسمه", async () => {
  const store = memory();
  const set = (state, minutes) => processRestaurantStatus({ uid: "k1", profile: KITCHEN, state, minutes }, { store, now: NOW });
  assert.equal((await set("busy", 30)).status, 200);
  assert.equal(store.s.settings.busyUntil.toISOString(), "2026-12-18T18:40:00.000Z");
  assert.equal(store.s.events.at(-1).text, "المطعم مشغول 30 دقيقة، يعود 9:40 م");
  assert.equal(store.s.events.at(-1).byName, "خالد");
  await set("closed");
  assert.deepEqual([store.s.settings.isOpen, store.s.settings.busyUntil], [false, null]);
  await set("open");
  assert.deepEqual([store.s.settings.isOpen, store.s.settings.busyUntil], [true, null]);
  assert.deepEqual(store.s.events.map((e) => e.text).slice(1), ["المطعم مغلق", "المطعم مفتوح"]);
  for (const [state, minutes] of [["busy", 20], ["busy", undefined], ["paused"], [undefined]]) {
    assert.equal((await set(state, minutes)).status, 400, `${state} ${minutes}`);
  }
  assert.equal(store.s.events.length, 3);
});

test("من لا يدير المطبخ لا يغيّر الحالة، ومن لا اسم له يُطلب اسمه، ولا شيء يُكتب", async () => {
  for (const [profile, status] of [[{ role: "driver", name: "س" + "ع" }, 403], [{ role: "customer", name: "عميل" }, 403], [null, 403],
    [{ role: "admin", name: "م د", permissions: { menu: true } }, 403], [{ role: "kitchen", name: "0566666666" }, 409]]) {
    const store = memory();
    assert.equal((await processRestaurantStatus({ uid: "x", profile, state: "closed" }, { store, now: NOW })).status, status);
    assert.deepEqual([store.s.settings.isOpen, store.s.events.length], [true, 0]);
  }
  const ok = memory();
  assert.equal((await processRestaurantStatus({ uid: "a", profile: { role: "admin", name: "سعد", permissions: { dashboard: true } }, state: "closed" }, { store: ok, now: NOW })).status, 200);
});

test("الصيانة للإدارة بصلاحية ساعات العمل وحدها", async () => {
  const store = memory();
  assert.equal((await processMaintenance({ uid: "k", profile: KITCHEN, on: true }, { store, now: NOW })).status, 403);
  assert.equal((await processMaintenance({ uid: "a", profile: { role: "admin", name: "سعد", permissions: { workHours: true } }, on: true }, { store, now: NOW })).status, 200);
  assert.equal(store.s.settings.maintenanceMode, true);
  assert.equal(store.s.events.at(-1).text, "تفعيل وضع الصيانة");
  assert.equal((await processMaintenance({ uid: "a", profile: { role: "admin", name: "سعد" }, on: "yes" }, { store, now: NOW })).status, 400);
});

test("الأصناف: الإيقاف يُسجَّل بأسمائها، والإعادة وما كان موقوفاً لا تُسجَّل", async () => {
  const store = memory({ b: { name: "برجر", isAvailable: true }, f: { name: "بطاطس" }, c: { name: "كولا", isAvailable: false } });
  const set = (items, profile = KITCHEN) => processItemsAvailability({ uid: "k1", profile, items }, { store, now: NOW });
  assert.equal((await set([{ id: "b", isAvailable: false }, { id: "f", isAvailable: false }, { id: "c", isAvailable: false }])).status, 200);
  assert.deepEqual(store.s.events.at(-1).names, ["برجر", "بطاطس"]);
  assert.equal(store.s.items.get("b").isAvailable, false);
  await set([{ id: "b", isAvailable: true }]);
  assert.equal(store.s.events.length, 1);
  assert.equal(store.s.items.get("b").isAvailable, true);
  for (const bad of [[], [{ id: "b" }], [{ id: "../x", isAvailable: false }], "b", Array(101).fill({ id: "b", isAvailable: true })]) {
    assert.equal((await set(bad)).status, 400);
  }
  assert.equal((await set([{ id: "zz", isAvailable: false }])).status, 404);
  assert.equal((await set([{ id: "b", isAvailable: false }], { role: "driver", name: "سعد" })).status, 403);
  assert.equal(store.s.items.get("b").isAvailable, true);
});

test("انقطاع المطبخ 3 دقائق والمطعم مفتوح: «مشغول» للعملاء وتنبيه، وبعودته يعود الاستقبال بتنبيه", async () => {
  const store = memory();
  const at = (min) => new Date(NOW.getTime() + min * 60_000);
  // جهاز لم يبلّغ قط: لا حكم
  await checkRestaurantState({ store, now: NOW });
  assert.equal(store.s.events.length, 0);
  await processKitchenHeartbeat({ uid: "k1", profile: KITCHEN }, { store, now: NOW });
  await checkRestaurantState({ store, now: at(2) });
  assert.notEqual(store.s.settings.kitchenOffline, true);
  await checkRestaurantState({ store, now: at(4) });
  assert.equal(store.s.settings.kitchenOffline, true);
  assert.match(store.s.events.at(-1).text, /انقطع اتصال المطبخ منذ 4 دقائق/);
  await checkRestaurantState({ store, now: at(5) });
  assert.equal(store.s.events.length, 1, "تنبيه واحد للانقطاع");
  await processKitchenHeartbeat({ uid: "k1", profile: KITCHEN }, { store, now: at(6) });
  assert.equal(store.s.settings.kitchenOffline, false);
  assert.match(store.s.events.at(-1).text, /عاد اتصال المطبخ/);
  await processKitchenHeartbeat({ uid: "k1", profile: KITCHEN }, { store, now: at(7) });
  assert.equal(store.s.events.length, 2);

  // المطعم مغلق أو في الصيانة: لا انقطاع
  for (const settings of [{ isOpen: false }, { maintenanceMode: true }]) {
    const quiet = memory();
    Object.assign(quiet.s.settings, settings);
    quiet.s.presence = { lastSeen: NOW };
    await checkRestaurantState({ store: quiet, now: at(30) });
    assert.equal(quiet.s.events.length, 0, JSON.stringify(settings));
  }
  assert.equal((await processKitchenHeartbeat({ uid: "d", profile: { role: "driver", name: "سعد" } }, { store, now: NOW })).status, 403);
});

test("انتهاء «مشغول»: يعود الاستقبال وحده ويُبلَّغ البوت مرة واحدة", async () => {
  const store = memory();
  await processRestaurantStatus({ uid: "k1", profile: KITCHEN, state: "busy", minutes: 15 }, { store, now: NOW });
  await checkRestaurantState({ store, now: new Date(NOW.getTime() + 10 * 60_000) });
  assert.equal(store.s.events.length, 1);
  await checkRestaurantState({ store, now: new Date(NOW.getTime() + 16 * 60_000) });
  await checkRestaurantState({ store, now: new Date(NOW.getTime() + 17 * 60_000) });
  assert.equal(store.s.settings.busyUntil, null);
  assert.deepEqual(store.s.events.map((e) => e.text).slice(1), ["انتهت مدة «مشغول»، وعاد المطعم يستقبل الطلبات"]);
});

// D-046: ما حصل في 2026-12-20: آخر اتصال 4:05 ص، والفتح 4:00 م، وجهاز المطبخ فُتح 4:14 م
const riyadh = (hhmm, day = 20) => new Date(`2026-12-${day}T${hhmm}:00+03:00`);
const HOURS = Object.fromEntries(["sun", "mon", "tue", "wed", "thu", "fri", "sat"].map((d) => [d, [{ open: "16:00", close: "04:00" }]]));
function afterNight() {
  const store = memory();
  store.s.settings.workingHours = HOURS;
  store.s.presence = { lastSeen: riyadh("04:05"), by: "k1", byName: "خالد" };
  return store;
}
async function minutes(store, from, to, day = 20) {
  for (let t = riyadh(from, day).getTime(); t <= riyadh(to, day).getTime(); t += 60_000) await checkRestaurantState({ store, now: new Date(t) });
}
const beat = (store, now) => processKitchenHeartbeat({ uid: "k1", profile: KITCHEN }, { store, now });

test("بداية الدوام: لا رسالة إن اتصل المطبخ خلال ربع ساعة، والعملاء يرون «مشغول» حتى يتصل", async () => {
  const store = afterNight();
  await minutes(store, "15:30", "16:14");
  assert.equal(store.s.settings.kitchenOffline, true);
  await beat(store, riyadh("16:14"));
  assert.equal(store.s.settings.kitchenOffline, false);
  await minutes(store, "16:15", "16:16");
  assert.deepEqual(store.s.events, []);
});

test("بداية الدوام: المطبخ لم يتصل ربع ساعة: تنبيه واحد من وقت الفتح لا من الليل، ثم عودته", async () => {
  const store = afterNight();
  await minutes(store, "15:58", "16:40");
  assert.deepEqual(store.s.events.map((e) => e.text), ["المطبخ لم يتصل منذ فتح المطعم قبل 15 دقيقة\nالمطعم يظهر «مشغول» للعملاء حتى يتصل"]);
  await beat(store, riyadh("16:41"));
  assert.match(store.s.events.at(-1).text, /عاد اتصال المطبخ/);
  // انقطاع أثناء الدوام يبقى تنبيهه بعد 3 دقائق
  await minutes(store, "16:42", "16:50");
  assert.equal(store.s.events.length, 3);
  assert.match(store.s.events.at(-1).text, /انقطع اتصال المطبخ منذ 3 دقائق/);
});

test("جهاز أُغلق قبل نهاية الدوام: لا يبقى معلّقاً، ولا رسالة عودة في اليوم التالي، والتنبيه يعمل", async () => {
  const store = afterNight();
  store.s.presence.lastSeen = riyadh("03:50");
  await minutes(store, "03:51", "04:02");
  assert.equal(store.s.events.length, 1);
  assert.equal(store.s.settings.kitchenOffline, false);
  const next = structuredClone({ settings: store.s.settings, presence: store.s.presence });
  await minutes(store, "15:59", "16:05");
  await beat(store, riyadh("16:05"));
  assert.equal(store.s.events.length, 1);
  // ولو لم يتصل في اليوم التالي يصل تنبيهه
  const late = memory();
  Object.assign(late.s, next);
  await minutes(late, "15:59", "16:20");
  assert.equal(late.s.events.length, 1);
});

test("فتح المطعم يدوياً أو إنهاء الصيانة والمطبخ غير متصل: المهلة من وقت الفتح", async () => {
  const admin = { role: "admin", name: "سعد", permissions: { dashboard: true, workHours: true } };
  for (const open of [
    (store, now) => processRestaurantStatus({ uid: "a", profile: admin, state: "open" }, { store, now }),
    (store, now) => processMaintenance({ uid: "a", profile: admin, on: false }, { store, now }),
  ]) {
    const store = afterNight();
    await open(store, riyadh("20:00"));
    await minutes(store, "20:01", "20:14");
    assert.equal(store.s.events.length, 1);
    await minutes(store, "20:15", "20:20");
    assert.equal(store.s.events.length, 2);
    assert.match(store.s.events.at(-1).text, /منذ فتح المطعم قبل 15 دقيقة/);
  }
});
