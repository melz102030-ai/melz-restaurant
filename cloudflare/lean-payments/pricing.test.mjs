// node --test cloudflare/lean-payments/pricing.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {
  priceOrder,
  isRestaurantOpen,
  distanceKm,
  removeUnavailableItems,
  setOptionAvailability,
  optionState,
  OrderRejected,
  customerContact,
  verifiedPhone,
} from "./pricing.js";

const OPEN_SETTINGS = { minOrderAmount: 5, deliveryFee: 10, openTime: "", closeTime: "" };

const sauces = {
  id: "sauces",
  name: "الصوصات",
  price: 3,
  excludeBasePrice: true,
  optionGroups: [
    {
      id: "g1",
      name: "اختر الصوص",
      kind: "units",
      type: "multiple",
      required: true,
      allowQuantity: true,
      options: [
        { id: "garlic", name: "ثوم", priceAdjustment: 3 },
        { id: "hot", name: "حار", priceAdjustment: 3 },
        { id: "off", name: "متوقف", priceAdjustment: 3, isAvailable: false },
      ],
    },
  ],
};
const burger = {
  id: "burger",
  name: "برجر",
  price: 20,
  discountPercent: 10,
  optionGroups: [
    {
      id: "size",
      name: "الحجم",
      type: "single",
      options: [
        { id: "s", name: "عادي", priceAdjustment: 0 },
        { id: "l", name: "كبير", priceAdjustment: 5 },
      ],
    },
  ],
};
const combo = {
  id: "c1",
  name: "وجبة",
  price: 30,
  items: [{ itemId: "burger", qty: 1 }],
  optionItemIds: ["sauces"],
};

const itemsById = new Map([["sauces", sauces], ["burger", burger]]);
const combosById = new Map([["c1", combo]]);

const price = (request, settings = OPEN_SETTINGS, zones = []) =>
  priceOrder({
    request: { paymentMethod: "cash", orderType: "pickup", ...request },
    settings,
    zones,
    itemsById,
    combosById,
  });

const rejectsWith = (fn, code) =>
  assert.throws(fn, (e) => e instanceof OrderRejected && e.code === code);

test("صنف لا يُحتسب سعره: المبلغ من الخيارات وعددها فقط", () => {
  const r = price({
    items: [{ itemId: "sauces", quantity: 1, options: [{ groupId: "g1", selectedIds: ["garlic*2", "hot"] }] }],
  });
  assert.equal(r.total, 9);
  assert.deepEqual(r.items[0].selectedOptions[0].selectedNames, ["×2 ثوم", "×1 حار"]);
  assert.equal(r.items[0].selectedOptions[0].extra, 9);
  assert.deepEqual(r.items[0].selectedOptions[0].selectedExtras, [6, 3], "سعر كل خيار بجانب اسمه");
  assert.equal(r.items[0].displayQuantity, 3, "الكمية المعروضة مجموع الخيارات");
  assert.equal(r.items[0].quantity, 1, "كمية الحساب لا تتغير");
  // مجموعة متعددة (multiple) → لا يُضاف isSingle
  assert.equal(r.items[0].selectedOptions[0].isSingle, undefined, "مجموعة متعددة لا تحمل isSingle");
});

test("نفس تركيبة صنف لا يُحتسب سعره مرتين: العدد المعروض يتضاعف والإجمالي صحيح", () => {
  const r = price({
    items: [{ itemId: "sauces", quantity: 2, options: [{ groupId: "g1", selectedIds: ["garlic*2", "hot"] }] }],
  });
  assert.equal(r.total, 18);
  assert.equal(r.items[0].price, 9);
  assert.equal(r.items[0].quantity, 2);
  assert.equal(r.items[0].displayQuantity, 6);
  assert.deepEqual(r.items[0].selectedOptions[0].selectedNames, ["×4 ثوم", "×2 حار"]);
});

// أصناف ميلز كما في القائمة الحية: البرجر سعره من الحجم وحده، وفيه "بدون" و"إضافة" مجاناً
const burgerGroups = (sizeKind) => [
  {
    id: "sz",
    name: "حجم البرجر",
    type: "single",
    required: true,
    hidePlus: true,
    ...(sizeKind ? { kind: sizeKind } : {}),
    options: [
      { id: "single", name: "سنجل", priceAdjustment: 7 },
      { id: "double", name: "دبل", priceAdjustment: 12 },
      { id: "triple", name: "تربل", priceAdjustment: 15 },
    ],
  },
  {
    id: "rm",
    name: "خيارات البرجر",
    type: "multiple",
    options: [{ id: "nolettuce", name: "بدون خس", priceAdjustment: 0 }],
  },
  {
    id: "add",
    name: "اضافات البرجر",
    type: "multiple",
    showFree: true,
    options: [
      { id: "spicy", name: "إضافة صوص سبايسي", priceAdjustment: 0 },
      { id: "cheese", name: "إضافة جبنة", priceAdjustment: 2 },
    ],
  },
];
const legacyChicken = { id: "chk", name: "برجر دجاج", price: 7, excludeBasePrice: true, optionGroups: burgerGroups() };
const sizedChicken = { ...legacyChicken, id: "chk2", optionGroups: burgerGroups("size") };
const legacySauces = {
  ...sauces,
  id: "oldsauces",
  optionGroups: sauces.optionGroups.map(({ kind, ...g }) => g),
};
// برجر لغوصة: قبل التحويل سعر أساسي 10 والحجم فرق (0 و5)، وبعده الحجم بسعره الكامل
const lgOld = {
  id: "lg",
  name: "برجر لغوصة",
  price: 10,
  optionGroups: [
    {
      id: "lgs",
      name: "حجم البرجر",
      type: "single",
      required: true,
      options: [
        { id: "s", name: "سنجل", priceAdjustment: 0 },
        { id: "d", name: "دبل", priceAdjustment: 5 },
      ],
    },
  ],
};
const lgNew = {
  ...lgOld,
  id: "lg2",
  optionGroups: [
    {
      ...lgOld.optionGroups[0],
      kind: "size",
      hidePlus: true,
      options: [
        { id: "s", name: "سنجل", priceAdjustment: 10 },
        { id: "d", name: "دبل", priceAdjustment: 15 },
      ],
    },
  ],
};
for (const it of [legacyChicken, sizedChicken, legacySauces, lgOld, lgNew]) itemsById.set(it.id, it);

const chickenOrder = (itemId) => ({
  items: [
    {
      itemId,
      quantity: 2,
      options: [
        { groupId: "sz", selectedIds: ["single"] },
        { groupId: "rm", selectedIds: ["nolettuce"] },
      ],
    },
  ],
});

test("طلب 1511: برجر دجاج سنجل ×2 بدون خس يظهر ×2 لا ×4، والمبلغ نفسه قبل ضبط النوع وبعده", () => {
  for (const id of ["chk", "chk2"]) {
    const r = price(chickenOrder(id));
    assert.equal(r.total, 14, id);
    assert.equal(r.items[0].quantity, 2, id);
    assert.equal(r.items[0].displayQuantity, undefined, `${id}: "بدون خس" لا تُعدّ برجراً`);
  }
  const old = price(chickenOrder("chk")).items[0].selectedOptions;
  // الاختيار الواحد بلا رقم أبداً (فحص 2026-12-30): "×2 سنجل" كانت تُقرأ أربع حبات
  assert.deepEqual(old[0].selectedNames, ["سنجل"], "صنف قديم بلا نوع: الاختيار الواحد بلا رقم");
  assert.equal(old[0].kind, undefined);
  const sized = price(chickenOrder("chk2")).items[0].selectedOptions;
  assert.deepEqual(sized[0].selectedNames, ["سنجل"], "الحجم بلا رقم، عدده عدد الصنف");
  assert.equal(sized[0].kind, "size");
  assert.equal(sized[0].isSingle, true);
  assert.deepEqual(sized[1].selectedNames, ["×2 بدون خس"], "الإضافات بمجموعها لكل الكمية");
  assert.equal(sized[1].kind, undefined, "المجموعة العادية بلا نوع");
});

test("طلب 1514: زنجر سنجل مع صوص سبايسي يظهر ×1، وإضافة مدفوعة لا تزيد العدد", () => {
  const r = price({
    items: [
      {
        itemId: "chk2",
        quantity: 1,
        options: [
          { groupId: "sz", selectedIds: ["single"] },
          { groupId: "add", selectedIds: ["spicy", "cheese"] },
        ],
      },
    ],
  });
  assert.equal(r.total, 9);
  assert.equal(r.items[0].displayQuantity, undefined);
  assert.deepEqual(r.items[0].selectedOptions[1].selectedNames, ["إضافة صوص سبايسي", "إضافة جبنة"]);
  assert.deepEqual(r.items[0].selectedOptions[1].selectedExtras, [0, 2]);
});

test("صوصات قبل ضبط نوع «أصناف»: المبلغ نفسه، والعدد كمية الصنف والأسماء بأعدادها", () => {
  const r = price({
    items: [{ itemId: "oldsauces", quantity: 1, options: [{ groupId: "g1", selectedIds: ["garlic*2", "hot"] }] }],
  });
  assert.equal(r.total, 9);
  assert.equal(r.items[0].displayQuantity, undefined);
  assert.deepEqual(r.items[0].selectedOptions[0].selectedNames, ["×2 ثوم", "×1 حار"]);
});

test("مجموعة الأصناف تحمل نوعها في الطلب المحفوظ", () => {
  const r = price({
    items: [{ itemId: "sauces", quantity: 1, options: [{ groupId: "g1", selectedIds: ["garlic"] }] }],
  });
  assert.equal(r.items[0].selectedOptions[0].kind, "units");
});

test("برجر لغوصة بعد تحويل الحجم إلى سعر كامل: المبلغ نفسه قبل التحويل", () => {
  for (const [sel, expected] of [["s", 10], ["d", 15]]) {
    const before = price({ items: [{ itemId: "lg", quantity: 3, options: [{ groupId: "lgs", selectedIds: [sel] }] }] });
    const after = price({ items: [{ itemId: "lg2", quantity: 3, options: [{ groupId: "lgs", selectedIds: [sel] }] }] });
    assert.equal(before.total, expected * 3);
    assert.equal(after.total, before.total, "السعر الأساسي يُتجاهل مع مجموعة الحجم");
    assert.deepEqual(after.items[0].selectedOptions[0].selectedNames, [sel === "s" ? "سنجل" : "دبل"]);
  }
});

test("رفض: حجم أو صنف بلا سعر، أو مجموعة حجم لم يُختر منها شيء", () => {
  const zero = {
    ...lgNew,
    id: "zero",
    optionGroups: [{ ...lgNew.optionGroups[0], options: [{ id: "s", name: "سنجل", priceAdjustment: 0 }] }],
  };
  const zeroUnits = {
    ...sauces,
    id: "zerou",
    optionGroups: [{ ...sauces.optionGroups[0], options: [{ id: "garlic", name: "ثوم", priceAdjustment: 0 }] }],
  };
  const notRequired = {
    ...lgNew,
    id: "nr",
    optionGroups: [{ ...lgNew.optionGroups[0], required: false }],
  };
  for (const it of [zero, zeroUnits, notRequired]) itemsById.set(it.id, it);
  rejectsWith(
    () => price({ items: [{ itemId: "zero", quantity: 1, options: [{ groupId: "lgs", selectedIds: ["s"] }] }] }),
    "option-unpriced"
  );
  rejectsWith(
    () => price({ items: [{ itemId: "zerou", quantity: 1, options: [{ groupId: "g1", selectedIds: ["garlic"] }] }] }),
    "option-unpriced"
  );
  rejectsWith(() => price({ items: [{ itemId: "nr", quantity: 1, options: [] }] }), "required-option-missing");
});

test("الخصم والخيار والكمية تدخل في السعر، وتجاهل أي سعر يرسله العميل", () => {
  const r = price({
    items: [{ itemId: "burger", quantity: 2, price: 1, total: 1, options: [{ groupId: "size", selectedIds: ["l"] }] }],
  });
  assert.equal(r.items[0].price, 23);
  assert.equal(r.items[0].displayQuantity, undefined);
  assert.equal(r.subtotal, 46);
  assert.equal(r.total, 46);
  // مجموعة أحادية (single) → isSingle: true في الخيار المحفوظ مع الطلب
  assert.equal(r.items[0].selectedOptions[0].isSingle, true, "مجموعة أحادية يجب أن تحمل isSingle");
});

test("التركيبة: السعر في سطر الرأس وأصنافها بسعر صفر", () => {
  const r = price({ combos: [{ comboId: "c1", quantity: 2, optionItemId: "sauces" }] });
  assert.equal(r.total, 60);
  assert.deepEqual(r.items.map((l) => l.price), [30, 0, 0]);
  assert.equal(r.items[0].menuItemId, "combo_c1");
  // العميل والمطبخ والفاتورة يرون اسم الوجبة وحده
  assert.equal(r.items[0].name, "وجبة");
  assert.equal(r.items[1].name, "↳ برجر");
});

test("رفض التركيبة: صنف ثابت متوقف أو محذوف، أو خيار مختار متوقف", () => {
  const priceWith = (items) =>
    priceOrder({
      request: {
        paymentMethod: "cash",
        orderType: "pickup",
        combos: [{ comboId: "c1", quantity: 1, optionItemId: "sauces" }],
      },
      settings: OPEN_SETTINGS,
      zones: [],
      itemsById: new Map(items),
      combosById,
    });
  const off = (item) => ({ ...item, isAvailable: false });

  rejectsWith(() => priceWith([["sauces", sauces], ["burger", off(burger)]]), "item-unavailable");
  rejectsWith(() => priceWith([["sauces", sauces]]), "item-unavailable");
  rejectsWith(() => priceWith([["sauces", off(sauces)], ["burger", burger]]), "item-unavailable");
  assert.equal(priceWith([["sauces", sauces], ["burger", burger]]).total, 30);
});

test("رفض: مبلغ معروض مختلف، خيار متوقف، خيار إجباري ناقص، زيادة عدد غير مسموحة", () => {
  const sauce = { itemId: "sauces", quantity: 1, options: [{ groupId: "g1", selectedIds: ["garlic"] }] };
  rejectsWith(() => price({ items: [sauce, sauce, sauce, sauce], expectedTotal: 1 }), "price-changed");
  rejectsWith(
    () => price({ items: [{ itemId: "sauces", quantity: 4, options: [{ groupId: "g1", selectedIds: ["off"] }] }] }),
    "option-unavailable"
  );
  rejectsWith(() => price({ items: [{ itemId: "sauces", quantity: 4 }] }), "required-option-missing");
  rejectsWith(
    () => price({ items: [{ itemId: "burger", quantity: 1, options: [{ groupId: "size", selectedIds: ["l*2"] }] }] }),
    "invalid-option"
  );
  rejectsWith(
    () => price({ items: [{ itemId: "burger", quantity: 1, options: [{ groupId: "size", selectedIds: ["s", "l"] }] }] }),
    "invalid-option"
  );
  rejectsWith(() => price({ items: [{ itemId: "burger", quantity: 0 }] }), "invalid-quantity");
  rejectsWith(() => price({ items: [{ itemId: "burger", quantity: 1.5 }] }), "invalid-quantity");
  rejectsWith(() => price({ items: [{ itemId: "ghost", quantity: 1 }] }), "item-unavailable");
  rejectsWith(() => price({ combos: [{ comboId: "c1", quantity: 1 }] }), "required-option-missing");
  rejectsWith(() => price({}), "empty-order");
});

test("اسم العميل ورقمه يُقصَّان قبل وصولهما للمطبخ والفاتورة", () => {
  const { customerName, customerPhone } = customerContact({ name: "ا".repeat(5000), phone: "5".repeat(500) });
  assert.equal(customerName.length, 60);
  assert.equal(customerPhone.length, 20);
  assert.deepEqual(customerContact({ name: " علي ", phone: "05" }), { customerName: "علي", customerPhone: "05" });
  assert.deepEqual(customerContact(null), { customerName: "", customerPhone: "" });
});

test("رقم الطلب هو رقم الدخول برمز التحقق، لا الرقم المكتوب في الملف", () => {
  const profile = { name: "سارة", phone: "0599999999", role: "customer" };
  assert.deepEqual(customerContact(profile, "c_966512345678"), { customerName: "سارة", customerPhone: "0512345678" });
  // رقم دولي من خارج السعودية يبقى بصيغته الدولية
  assert.equal(customerContact(profile, "c_201001234567").customerPhone, "+201001234567");
  // جلسة ضيف قديمة بلا رقم موثَّق: يُطلب الدخول
  assert.throws(() => customerContact(profile, "AnonGuestUid123"),
    (e) => e instanceof OrderRejected && e.code === "login-required" && e.status === 401);
  assert.throws(() => customerContact(profile, "c_12"), (e) => e.code === "login-required");
  // الموظف يطلب برقمه المسجّل من الإدارة
  assert.equal(customerContact({ name: "مدير", phone: "0500000002", role: "admin" }, "staffUid").customerPhone, "0500000002");
  assert.equal(verifiedPhone("c_966512345678"), "0512345678");
  assert.equal(verifiedPhone(undefined), null);
});

test("الحد الأدنى وطرق الدفع", () => {
  const one = { items: [{ itemId: "burger", quantity: 1 }] };
  // D-044: الحد للدفع الإلكتروني وحده
  assert.equal(price(one, { ...OPEN_SETTINGS, minOrderAmount: 100 }).paymentMethod, "cash");
  assert.equal(price({ ...one, paymentMethod: "manualBankTransfer" }, { ...OPEN_SETTINGS, bankIban: "SA00", minOrderAmount: 100 }).paymentMethod, "manualBankTransfer");
  rejectsWith(() => price(one, { ...OPEN_SETTINGS, cashPaymentPolicy: "disabled" }), "cash-not-allowed");
  rejectsWith(() => price({ ...one, paymentMethod: "manualBankTransfer" }), "transfer-not-allowed");
  rejectsWith(() => price({ ...one, paymentMethod: "card" }), "payment-not-allowed");
  const r = price({ ...one, paymentMethod: "manualBankTransfer" }, { ...OPEN_SETTINGS, bankIban: "SA00" });
  assert.equal(r.paymentMethod, "manualBankTransfer");
});

test("مدى وApple Pay: عبر جلسة الدفع فقط، وبمفتاح الإيقاف مفعّلاً", () => {
  const one = { items: [{ itemId: "burger", quantity: 1 }] };
  const on = { ...OPEN_SETTINGS, onlinePaymentEnabled: true };
  const online = (method, settings, allowOnline) =>
    priceOrder({ request: { orderType: "pickup", ...one, paymentMethod: method }, settings, zones: [], itemsById, combosById, allowOnline });
  // مسار الطلبات العادي لا يقبلهما أبداً
  for (const m of ["mada", "applePay"]) rejectsWith(() => online(m, on, false), "payment-not-allowed");
  // جلسة الدفع: مفتاح الإيقاف مطفأ أو غير مضبوط يرفض
  rejectsWith(() => online("mada", OPEN_SETTINGS, true), "online-payment-disabled");
  rejectsWith(() => online("mada", { ...on, onlinePaymentEnabled: "true" }, true), "online-payment-disabled");
  assert.equal(online("mada", on, true).paymentMethod, "mada");
  assert.equal(online("applePay", on, true).paymentMethod, "applePay");
  // D-044: تحت الحد يُرفض برسالة باسم الطريقة، وعند الحد تماماً يُقبل
  const subtotal = online("mada", on, true).subtotal;
  for (const [m, label] of [["mada", "مدى"], ["applePay", "Apple Pay"]]) {
    assert.throws(() => online(m, { ...on, minOrderAmount: subtotal + 0.5 }, true),
      (e) => e.code === "below-minimum" && e.message === `الحد الأدنى للدفع عبر ${label} هو ${subtotal + 0.5} ريال`);
    assert.equal(online(m, { ...on, minOrderAmount: subtotal }, true).paymentMethod, m);
  }
  // فيزا وماستركارد خارج القرار D-016
  rejectsWith(() => online("card", on, true), "payment-not-allowed");
  // الطلب النقدي لا يتأثر بالمفتاح
  assert.equal(price(one, on).paymentMethod, "cash");
});

test("التوصيل: رسم ثابت، نطاقات، خارج النطاق، وتعطيل التوصيل يحوّل لاستلام", () => {
  const order = { orderType: "delivery", deliveryLat: 24.8, deliveryLng: 46.7, items: [{ itemId: "burger", quantity: 1 }] };
  assert.equal(price(order).total, 28);
  assert.equal(price({ ...order, deliveryLat: undefined }, { ...OPEN_SETTINGS, deliveryEnabled: false }).orderType, "pickup");
  rejectsWith(() => price({ ...order, deliveryLat: undefined }), "location-required");

  const zoned = { ...OPEN_SETTINGS, useDeliveryZones: true, restaurantLat: 24.8, restaurantLng: 46.7 };
  const zones = [
    { id: "far", name: "بعيد", maxDistanceKm: 20, fee: 25 },
    { id: "near", name: "قريب", maxDistanceKm: 5, fee: 7 },
  ];
  const near = price(order, zoned, zones);
  assert.equal(near.deliveryFee, 7);
  assert.equal(near.deliveryZoneId, "near");
  assert.equal(price({ ...order, deliveryLat: 24.9 }, zoned, zones).deliveryFee, 25);
  rejectsWith(() => price({ ...order, deliveryLat: 26 }, zoned, zones), "outside-service-area");
});

test("أوقات العمل بتوقيت الرياض بغض النظر عن الجهاز", () => {
  // 2026-11-03 هو يوم ثلاثاء؛ 20:00 UTC = 23:00 بتوقيت الرياض
  const at = (iso) => Date.parse(iso);
  const s = { workingHours: { tue: [{ open: "16:00", close: "23:30" }], wed: [] } };
  assert.equal(isRestaurantOpen(s, at("2026-11-03T20:00:00Z")), true);
  assert.equal(isRestaurantOpen(s, at("2026-11-03T21:00:00Z")), false);
  assert.equal(isRestaurantOpen(s, at("2026-11-04T10:00:00Z")), false, "الأربعاء عطلة");

  // فترة تمتد لبعد منتصف الليل تُحسب على اليوم الذي بدأت فيه
  const night = { workingHours: { mon: [{ open: "16:00", close: "04:00" }], tue: [] } };
  assert.equal(isRestaurantOpen(night, at("2026-11-02T20:00:00Z")), true, "الإثنين 23:00");
  assert.equal(isRestaurantOpen(night, at("2026-11-02T23:00:00Z")), true, "الثلاثاء 02:00 ضمن فترة الإثنين");
  assert.equal(isRestaurantOpen(night, at("2026-11-03T02:00:00Z")), false, "الثلاثاء 05:00 بعد الإغلاق");
  assert.equal(isRestaurantOpen(night, at("2026-11-03T15:00:00Z")), false, "الثلاثاء عطلة");
  assert.equal(isRestaurantOpen(night, at("2026-11-01T23:00:00Z")), false, "الإثنين 02:00 قبل بدء الفترة");

  const overnight = { openTime: "22:00", closeTime: "02:00" };
  assert.equal(isRestaurantOpen(overnight, at("2026-11-03T22:00:00Z")), true, "01:00 بعد منتصف الليل");
  assert.equal(isRestaurantOpen(overnight, at("2026-11-03T10:00:00Z")), false);

  assert.equal(isRestaurantOpen({ ...s, isOpen: false }, at("2026-11-03T20:00:00Z")), false);
  assert.equal(isRestaurantOpen({ allowOrders: false, openTime: "", closeTime: "" }), false);
  rejectsWith(
    () => priceOrder({
      request: { items: [{ itemId: "burger", quantity: 1 }], paymentMethod: "cash" },
      settings: { ...OPEN_SETTINGS, isOpen: false }, zones: [], itemsById, combosById,
    }),
    "restaurant-closed"
  );
});

test("مشغول من المطبخ: يُرفض الطلب حتى انتهاء المدة برسالة بوقت العودة، ثم يُقبل وحده", () => {
  const itemsById = new Map([["a", { id: "a", name: "a", price: 50 }]]);
  const at = Date.parse("2026-12-18T18:10:00Z");
  const place = (settings, nowMs = at) => priceOrder({
    request: { paymentMethod: "cash", orderType: "pickup", items: [{ itemId: "a", quantity: 1, options: [] }] },
    settings: { ...OPEN_SETTINGS, ...settings }, zones: [], itemsById, combosById: new Map(), nowMs,
  });
  const busy = { busyUntil: "2026-12-18T18:40:00Z" };
  assert.throws(() => place(busy), (e) => e.code === "restaurant-busy" && /بعد 9:40 م/.test(e.message));
  assert.equal(place(busy, Date.parse("2026-12-18T18:40:01Z")).total, 50);
  assert.equal(place({ busyUntil: null }).total, 50);
  assert.throws(() => place({ kitchenOffline: true }), (e) => e.code === "restaurant-busy");
});

test("وضع الصيانة: يُرفض العميل ولو كان المطعم مفتوحاً، ورقم التجربة يطلب ولو كان مغلقاً", () => {
  const itemsById = new Map([["a", { id: "a", name: "a", price: 50 }]]);
  const place = (settings, tester) => priceOrder({
    request: { paymentMethod: "cash", orderType: "pickup", items: [{ itemId: "a", quantity: 1, options: [] }] },
    settings: { ...OPEN_SETTINGS, ...settings }, zones: [], itemsById, combosById: new Map(), tester,
  });
  rejectsWith(() => place({ maintenanceMode: true }), "maintenance");
  rejectsWith(() => place({ maintenanceMode: true }, false), "maintenance");
  assert.equal(place({ maintenanceMode: true, isOpen: false, allowOrders: false }, true).total, 50);
  // خارج الصيانة لا ميزة لرقم التجربة، وما ليس true لا يفعّلها
  rejectsWith(() => place({ isOpen: false }, true), "restaurant-closed");
  assert.equal(place({ maintenanceMode: false }).total, 50);
});

// وجبة مجمّعة من أصناف بأسعارها في المنيو، كما يبنيها الخادم ثم يحدد المطبخ ما نفد
const mealOrder = (mealPrice, prices, { quantity = 1, extra = [] } = {}) => {
  const items = new Map(Object.entries(prices).map(([id, p]) => [id, { id, name: id, price: p }]));
  const meal = { id: "m", name: "وجبة", price: mealPrice, items: Object.keys(prices).map((itemId) => ({ itemId })) };
  const r = priceOrder({
    request: { paymentMethod: "cash", orderType: "pickup", items: extra, combos: [{ comboId: "m", quantity }] },
    settings: OPEN_SETTINGS, zones: [], itemsById: items, combosById: new Map([["m", meal]]),
  });
  return { ...r, status: "confirmed" };
};
const without = (order, ...ids) => removeUnavailableItems({ ...order, unavailableItemIds: ids });

test("وجبة نقص منها صنف: يُخصم سعره من الوجبة، وتبقى بسطرها وبقية أصنافها", () => {
  const order = mealOrder(40, { burger: 24, fries: 8, cola: 8 });
  assert.equal(order.total, 40);
  assert.deepEqual(order.items.map((i) => i.price), [40, 0, 0, 0]);
  const r = without(order, "cola");
  assert.equal(r.total, 32);
  assert.deepEqual(r.items.map((i) => [i.menuItemId, i.price]), [["combo_m", 32], ["burger", 0], ["fries", 0]]);
  // نقص ثانٍ بعد الأول
  assert.equal(without({ ...order, ...r }, "fries").total, 24);
  // الكمية 2: يُخصم من كل وجبة
  assert.equal(without(mealOrder(40, { burger: 24, fries: 8, cola: 8 }, { quantity: 2 }), "cola").total, 64);
});

test("وجبة سعرها غير مجموع أصنافها: الأنصبة بالنسبة، ومجموعها سعر الوجبة بالهللة", () => {
  assert.equal(without(mealOrder(30, { burger: 24, fries: 8, cola: 8 }), "cola").total, 24);
  for (const [meal, prices] of [[30, { a: 7, b: 11, c: 13 }], [29.99, { a: 1, b: 1, c: 1 }], [10, { a: 0, b: 0, c: 0 }], [50, { a: 12.5, b: 3.33, c: 0 }]]) {
    const order = mealOrder(meal, prices);
    const shares = order.items.slice(1).map((i) => i.comboShare);
    assert.ok(shares.every((s) => s >= 0), `نصيب سالب: ${shares}`);
    assert.equal(Math.round(shares.reduce((s, x) => s + x, 0) * 100), Math.round(meal * 100));
  }
});

test("نفدت كل أصناف الوجبة: تزول بسعرها، وإن لم يبق غيرها فلا يُعتمد الطلب", () => {
  const order = mealOrder(40, { burger: 24, fries: 8, cola: 8 }, { extra: [{ itemId: "fries", quantity: 1 }] });
  assert.equal(order.total, 48);
  const r = without(order, "burger", "cola");
  // البطاطس المستقلة 8، والوجبة بقي منها بطاطس بـ 8
  assert.equal(r.total, 16);
  rejectsWith(() => without(order, "burger", "fries", "cola"), "nothing-left");
  const alone = { ...order, items: [...order.items, { menuItemId: "salad", name: "سلطة", price: 5, quantity: 1 }] };
  const left = without(alone, "burger", "fries", "cola");
  assert.deepEqual(left.items.map((i) => i.menuItemId), ["salad"]);
  assert.equal(left.total, 5);
});

test("طلب قديم بلا أنصبة محفوظة: يبقى سعر الوجبة كما كان", () => {
  const order = mealOrder(40, { burger: 24, cola: 16 });
  const old = { ...order, items: order.items.map(({ comboShare: _omit, ...i }) => i) };
  assert.equal(without(old, "cola").total, 40);
});

test("إزالة الأصناف غير المتوفرة تعيد الحساب من الأسطر المحفوظة ورسوم التوصيل", () => {
  const order = {
    status: "confirmed",
    deliveryFee: 10,
    unavailableItemIds: ["b"],
    items: [
      { menuItemId: "a", price: 12.5, quantity: 2 },
      { menuItemId: "b", price: 30, quantity: 1 },
      { menuItemId: "c", price: 4, quantity: 3 },
    ],
  };
  const r = removeUnavailableItems(order);
  assert.deepEqual(r.items.map((i) => i.menuItemId), ["a", "c"]);
  assert.equal(r.subtotal, 37);
  assert.equal(r.total, 47);
  assert.deepEqual(r.unavailableItemIds, []);
  // ORD-013: يكمل من مرحلته، فلا تتغير حالته ولا وقت تحضيره
  assert.equal(r.unavailableAt, null);
  for (const field of ["status", "estimatedTime", "estimatedMinutes", "estimatedSetAt"]) assert.ok(!(field in r), field);

  assert.equal(removeUnavailableItems({ ...order, unavailableItemIds: [] }), null, "نقرة مكررة لا تغيّر شيئاً");
  rejectsWith(() => removeUnavailableItems({ ...order, status: "cancelled" }), "order-closed");
  rejectsWith(() => removeUnavailableItems({ ...order, unavailableItemIds: ["a", "b", "c"] }), "nothing-left");
});

test("توقيف خيار يغيّر توفره فقط ويبقي السعر والبقية كما هي", () => {
  const option = (id) => ({
    mapValue: { fields: { id: { stringValue: id }, name: { stringValue: id }, priceAdjustment: { integerValue: "3" } } },
  });
  const value = () => ({
    arrayValue: {
      values: [
        {
          mapValue: {
            fields: {
              id: { stringValue: "g1" },
              kitchenControl: { booleanValue: true },
              options: { arrayValue: { values: [option("a"), option("b")] } },
            },
          },
        },
        { mapValue: { fields: { id: { stringValue: "g2" }, options: { arrayValue: { values: [option("c")] } } } } },
      ],
    },
  });
  const updated = setOptionAvailability(value(), "g1", "b", false);
  const [a, b] = updated.arrayValue.values[0].mapValue.fields.options.arrayValue.values;
  assert.deepEqual(b.mapValue.fields.isAvailable, { booleanValue: false });
  assert.deepEqual(b.mapValue.fields.priceAdjustment, { integerValue: "3" });
  assert.equal(a.mapValue.fields.isAvailable, undefined);

  rejectsWith(() => setOptionAvailability(value(), "g1", "ghost", false), "option-not-found");
  rejectsWith(() => setOptionAvailability(value(), "ghost", "a", false), "option-not-found");
  // قسم لم تسمح الإدارة للمطبخ بالتحكم به
  rejectsWith(() => setOptionAvailability(value(), "g2", "c", false), "option-not-allowed");

  // D-042: اسم الخيار وتوفره قبل التغيير، لتنبيه البوت عند الإيقاف وحده
  assert.deepEqual(optionState(value(), "g1", "b"), { name: "b", isAvailable: true });
  const off = value();
  setOptionAvailability(off, "g1", "b", false);
  assert.deepEqual(optionState(off, "g1", "b"), { name: "b", isAvailable: false });
  assert.equal(optionState(value(), "g1", "ghost"), null);
});

test("حساب المسافة قريب من القيمة المعروفة", () => {
  // درجة عرض واحدة ≈ 111.3 كم بنصف القطر المستخدم
  assert.ok(Math.abs(distanceKm(24, 46, 25, 46) - 111.3) < 0.5);
});

test("وجبة على الصنف: تزيد سعره وتُحفظ ضمن خياراته لا سطراً مستقلاً", () => {
  const fries = { id: "fries", name: "بطاطس", price: 3 };
  const pepsi = { id: "pepsi", name: "بيبسي", price: 2 };
  const meal = { id: "m1", name: "وجبة كاملة", price: 5, linkedItemIds: ["burger"], items: [{ itemId: "fries" }], optionItemIds: ["pepsi"] };
  const run = (req, items = [["burger", burger], ["fries", fries], ["pepsi", pepsi]], combos = [["m1", meal]]) =>
    priceOrder({
      request: { paymentMethod: "cash", orderType: "pickup", items: [{ itemId: "burger", quantity: 2, ...req }] },
      settings: OPEN_SETTINGS,
      zones: [],
      itemsById: new Map(items),
      combosById: new Map(combos),
    });

  const r = run({ comboId: "m1", comboOptionItemId: "pepsi" });
  assert.equal(r.items.length, 1, "سطر واحد للصنف بلا سطر للوجبة");
  assert.equal(r.items[0].price, 23); // 18 بعد الخصم + 5
  assert.equal(r.total, 46);
  assert.deepEqual(r.items[0].selectedOptions.at(-1), { groupName: "وجبة كاملة", selectedNames: ["بيبسي"], extra: 5, isMeal: true });

  rejectsWith(() => run({ comboId: "m1" }), "required-option-missing");
  rejectsWith(() => run({ comboId: "m1", comboOptionItemId: "pepsi" }, undefined, [["m1", { ...meal, linkedItemIds: ["other"] }]]), "item-unavailable");
  rejectsWith(() => run({ comboId: "m1", comboOptionItemId: "pepsi" }, [["burger", burger], ["pepsi", pepsi]]), "item-unavailable");
  rejectsWith(() => run({ comboId: "gone", comboOptionItemId: "pepsi" }), "item-unavailable");
});

test("مجموعة خيارات مكررة في بيانات قديمة تُحسب وتظهر مرة واحدة", () => {
  const dup = { ...burger, optionGroups: [burger.optionGroups[0], burger.optionGroups[0]] };
  const r = priceOrder({
    request: { paymentMethod: "cash", orderType: "pickup", items: [{ itemId: "burger", quantity: 1, options: [{ groupId: "size", selectedIds: ["l"] }] }] },
    settings: OPEN_SETTINGS,
    zones: [],
    itemsById: new Map([["burger", dup]]),
    combosById: new Map(),
  });
  assert.equal(r.items[0].selectedOptions.length, 1);
  assert.equal(r.total, 23);
});

// ── فحص 2026-12-30 المستقل لنوع المجموعة ──────────────────────────────────────

test("فحص: صنف بلا سعر يُرفض (حُذفت مجموعة حجم برجر سعره من الحجم)", () => {
  const noSize = { ...legacyChicken, id: "nosize", optionGroups: burgerGroups().slice(1) };
  const r = () =>
    priceOrder({
      request: { paymentMethod: "cash", orderType: "pickup", items: [{ itemId: "nosize", quantity: 1, options: [] }] },
      settings: OPEN_SETTINGS, zones: [], itemsById: new Map([["nosize", noSize]]), combosById: new Map(),
    });
  rejectsWith(r, "item-unpriced");
  // مع إضافة مدفوعة فقط يبقى سعره موجباً فيُقبل بسعرها (سلوك قائم، لا يُباع مجاناً)
  const withCheese = priceOrder({
    request: { paymentMethod: "cash", orderType: "pickup", items: [{ itemId: "nosize", quantity: 1, options: [{ groupId: "add", selectedIds: ["cheese"] }] }] },
    settings: OPEN_SETTINGS, zones: [], itemsById: new Map([["nosize", noSize]]), combosById: new Map(),
  });
  assert.equal(withCheese.total, 2);
});

test("فحص: الاختيار الواحد بلا رقم مع كمية أكبر من 1: «(برجر دجاج، دبل)» لا «×2 برجر دجاج»", () => {
  const lgTyped = {
    ...lgNew,
    id: "lg3",
    optionGroups: [
      {
        id: "type", name: "النوع", type: "single", required: true,
        options: [{ id: "chk", name: "برجر دجاج", priceAdjustment: 0 }],
      },
      lgNew.optionGroups[0],
    ],
  };
  const r = priceOrder({
    request: {
      paymentMethod: "cash", orderType: "pickup",
      items: [{ itemId: "lg3", quantity: 2, options: [{ groupId: "type", selectedIds: ["chk"] }, { groupId: "lgs", selectedIds: ["d"] }] }],
    },
    settings: OPEN_SETTINGS, zones: [], itemsById: new Map([["lg3", lgTyped]]), combosById: new Map(),
  });
  assert.equal(r.total, 30);
  assert.deepEqual(r.items[0].selectedOptions.map((o) => o.selectedNames), [["برجر دجاج"], ["دبل"]]);
  assert.ok(r.items[0].selectedOptions.every((o) => o.isSingle));
});

test("فحص: مجموعة الحجم اختيار واحد في الخادم، ومجموعتا سعر في صنف واحد تُرفضان", () => {
  const multiSize = {
    ...sizedChicken,
    id: "ms",
    optionGroups: [{ ...burgerGroups("size")[0], type: "multiple", allowQuantity: true }],
  };
  const items = new Map([["ms", multiSize]]);
  const order = (opts) => () =>
    priceOrder({
      request: { paymentMethod: "cash", orderType: "pickup", items: [{ itemId: "ms", quantity: 1, options: opts }] },
      settings: OPEN_SETTINGS, zones: [], itemsById: items, combosById: new Map(),
    });
  rejectsWith(order([{ groupId: "sz", selectedIds: ["single", "double"] }]), "invalid-option");
  rejectsWith(order([{ groupId: "sz", selectedIds: ["single*2"] }]), "invalid-option");
  const twoGroups = {
    ...sizedChicken,
    id: "tg",
    optionGroups: [burgerGroups("size")[0], { ...sauces.optionGroups[0], id: "u" }],
  };
  rejectsWith(
    () =>
      priceOrder({
        request: {
          paymentMethod: "cash", orderType: "pickup",
          items: [{ itemId: "tg", quantity: 1, options: [{ groupId: "sz", selectedIds: ["single"] }, { groupId: "u", selectedIds: ["garlic"] }] }],
        },
        settings: OPEN_SETTINGS, zones: [], itemsById: new Map([["tg", twoGroups]]), combosById: new Map(),
      }),
    "item-misconfigured"
  );
});

test("فحص: نصيب صنف مسعّر بحجمه في وجبة مستقلة من أصغر حجم متوفر، لا صفر", () => {
  const items = new Map([
    ["lg2", lgNew],
    ["fries", { id: "fries", name: "بطاطس", price: 3 }],
  ]);
  const meal = { id: "m", name: "وجبة", price: 13, items: [{ itemId: "lg2" }, { itemId: "fries" }] };
  const order = {
    ...priceOrder({
      request: { paymentMethod: "cash", orderType: "pickup", combos: [{ comboId: "m", quantity: 1 }] },
      settings: OPEN_SETTINGS, zones: [], itemsById: items, combosById: new Map([["m", meal]]),
    }),
    status: "confirmed",
  };
  assert.deepEqual(order.items.slice(1).map((i) => i.comboShare), [10, 3]);
  assert.equal(without(order, "lg2").total, 3, "نفدت اللغوصة: يبقى نصيب البطاطس فقط");
});
