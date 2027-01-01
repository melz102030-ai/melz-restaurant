// حساب الطلب من جهة الخادم — المصدر الوحيد الموثوق لأسعار الطلب وإجماليه.
// العميل يرسل معرّفات الأصناف والخيارات والكميات فقط؛ كل سعر هنا يُقرأ من
// قاعدة البيانات، حتى لا يؤثر أي تلاعب في المتصفح على المبلغ.
// دوال نقية بلا أي اتصال بالشبكة، ومغطّاة باختبارات pricing.test.mjs.

import { riyadhClock } from "./staff-actions.js";

export class OrderRejected extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const MAX_LINES = 50;
const MAX_OPTION_GROUPS = 20; // مجموعات الخيارات في السطر الواحد
const MAX_SELECTED = 50; // الخيارات المختارة في المجموعة الواحدة
const MAX_ID = 128;
const MAX_QTY = 99;
const MAX_NOTE = 120;
const MAX_ORDER_NOTES = 500;
const MAX_ADDRESS = 300;
const MAX_NAME = 60;
const MAX_PHONE = 20;
// فرق التقريب المسموح بين ما عرضه التطبيق وما حسبه الخادم
const TOTAL_TOLERANCE = 0.05;
const EARTH_RADIUS_M = 6378137; // نفس قيمة Geolocator.distanceBetween في التطبيق
const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000;

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const cleanText = (v, max) => {
  if (typeof v !== "string") return null;
  const t = v.trim().slice(0, max);
  return t.length ? t : null;
};

// معرّف العميل c_<رقمه الدولي> يصدره الخادم بعد رمز التحقق، فهو الرقم الموثَّق
export function verifiedPhone(uid) {
  const m = /^c_(\d{9,15})$/.exec(typeof uid === "string" ? uid : "");
  if (!m) return null;
  const e164 = `+${m[1]}`;
  return e164.startsWith("+9665") && e164.length === 13 ? `0${e164.slice(4)}` : e164;
}

// رقم الطلب هو رقم الدخول برمز التحقق، لا ما في الملف. الاسم من الملف.
// عميل بلا رقم موثَّق (جلسة ضيف قديمة) يُطلب منه الدخول برقمه أولاً
export function customerContact(profile, uid) {
  const phone = verifiedPhone(uid);
  if (!phone && profile?.role === "customer") {
    throw new OrderRejected("login-required", "سجّل دخولك برقم جوالك ثم أعد الطلب", 401);
  }
  return {
    customerName: cleanText(profile?.name, MAX_NAME) ?? "",
    customerPhone: phone ?? cleanText(profile?.phone, MAX_PHONE) ?? "",
  };
}

function validQty(v) {
  if (!Number.isInteger(v) || v < 1 || v > MAX_QTY) {
    throw new OrderRejected("invalid-quantity", "كمية غير صحيحة في الطلب");
  }
  return v;
}

// الخيار يصل بصيغة "id" أو "id*3" (نفس صيغة selectedIds في سلة التطبيق)
function parseSelectedId(raw) {
  if (typeof raw !== "string" || !raw) {
    throw new OrderRejected("invalid-option", "خيار غير صحيح في الطلب");
  }
  const star = raw.lastIndexOf("*");
  if (star < 0) return { id: raw, qty: 1 };
  return { id: raw.slice(0, star), qty: validQty(Number(raw.slice(star + 1))) };
}

// نوع مجموعة الخيارات: "size" (حجم: سنجل ودبل) أو "units" (أصناف: الصوصات بعددها).
// غيرهما مجموعة عادية. الصنف الذي فيه مجموعة حجم أو أصناف سعره من خياراتها وحدها
const PRICE_KINDS = new Set(["size", "units"]);
function groupKind(group) {
  return PRICE_KINDS.has(group?.kind) ? group.kind : null;
}
function hasPriceGroup(item) {
  return (Array.isArray(item.optionGroups) ? item.optionGroups : []).some((g) => groupKind(g) !== null);
}

// الخيارات تُعرض بمجموعها لكل الكمية (×4 بدون خس) في الصنف المسعّر بخياراته
function pricedByOptions(item) {
  return item.excludeBasePrice === true || hasPriceGroup(item);
}

// أقل سعر متوفر في مجموعة الحجم أو الأصناف، أي سعر حبة واحدة من الصنف ("من 7")
function lowestPriceGroupPrice(item) {
  const group = (Array.isArray(item.optionGroups) ? item.optionGroups : []).find((g) => groupKind(g) !== null);
  const prices = (group?.options ?? [])
    .filter((o) => o?.isAvailable !== false)
    .map((o) => Number(o?.priceAdjustment ?? 0))
    .filter((p) => p > 0);
  return prices.length ? Math.min(...prices) : 0;
}

function itemBasePrice(item) {
  if (pricedByOptions(item)) return 0;
  const price = Number(item.price ?? 0);
  const discount = Number(item.discountPercent ?? 0);
  return discount > 0 ? price * (1 - discount / 100) : price;
}

// يتحقق من خيارات صنف واحد ويعيد فرق سعرها وشكلها المحفوظ في الطلب
function priceOptions(item, requested, displayMultiplier = 1) {
  // مجموعة مكررة بنفس المعرّف في بيانات قديمة تُحسب مرة واحدة فقط
  const seenGroups = new Set();
  const groups = (Array.isArray(item.optionGroups) ? item.optionGroups : []).filter(
    (g) => !seenGroups.has(g?.id) && seenGroups.add(g?.id)
  );
  const byGroup = new Map();
  for (const entry of Array.isArray(requested) ? requested : []) {
    const group = groups.find((g) => g.id === entry?.groupId);
    if (!group) {
      throw new OrderRejected(
        "item-changed",
        `تغيّرت خيارات "${item.name}"، احذفه من السلة وأضفه من جديد`,
        409
      );
    }
    byGroup.set(group.id, Array.isArray(entry.selectedIds) ? entry.selectedIds : []);
  }

  let extra = 0;
  // عدد القطع يأتي من مجموعة "أصناف" وحدها، لا من الإضافات ولا من الحجم
  let unitsCount = 0;
  const priceGroupItem = hasPriceGroup(item);
  // مجموعة حجم أو أصناف واحدة فقط في الصنف، وإلا تضاعف سعره (شاشة الإدارة تمنع ذلك أيضاً)
  if (groups.filter((g) => groupKind(g) !== null).length > 1) {
    throw new OrderRejected(
      "item-misconfigured",
      `"${item.name}" غير متاح للطلب حالياً، تواصل مع المطعم`,
      409
    );
  }
  const selectedOptions = [];
  for (const group of groups) {
    const parsed = (byGroup.get(group.id) ?? []).map(parseSelectedId);
    const kind = groupKind(group);
    if (parsed.length === 0) {
      if (group.required === true || kind !== null) {
        throw new OrderRejected(
          "required-option-missing",
          `اختر "${group.name}" في "${item.name}"`
        );
      }
      continue;
    }
    // الحجم اختيار واحد دائماً حتى لو حُفظت المجموعة بنوع آخر
    const single = group.type !== "multiple" || kind === "size";
    if (single && parsed.length > 1) {
      throw new OrderRejected("invalid-option", `اختر خياراً واحداً فقط من "${group.name}"`);
    }

    let groupExtra = 0;
    const names = [];
    // سعر كل خيار مختار بجانب اسمه، حتى تعرضه الفاتورة "+5" بجوار الخيار المدفوع
    const extras = [];
    for (const opt of group.options ?? []) {
      const sel = parsed.find((p) => p.id === opt.id);
      if (!sel) continue;
      if (opt.isAvailable === false) {
        throw new OrderRejected(
          "option-unavailable",
          `الخيار "${opt.name}" غير متوفر حالياً، عدّل "${item.name}" في السلة`,
          409
        );
      }
      if (sel.qty > 1 && (group.allowQuantity !== true || kind === "size")) {
        throw new OrderRejected("invalid-option", `لا يمكن زيادة عدد "${opt.name}"`);
      }
      // سعر الحجم أو الصنف هو سعر الصنف كله، فلا يُباع خيار بلا سعر بالخطأ
      if (kind !== null && !(Number(opt.priceAdjustment ?? 0) > 0)) {
        throw new OrderRejected(
          "option-unpriced",
          `"${opt.name}" في "${item.name}" بلا سعر حالياً، تواصل مع المطعم`,
          409
        );
      }
      groupExtra += Number(opt.priceAdjustment ?? 0) * sel.qty;
      if (kind === "units") unitsCount += sel.qty;
      const shown = sel.qty * displayMultiplier;
      // الرقم قبل الاسم، ويظهر حتى ×1 في الخيارات التي لها عدد. الحجم بلا رقم
      // لأن عدده عدد الصنف نفسه
      // والاختيار الواحد بلا رقم أبداً: "(برجر دجاج، دبل)" لا "(×2 برجر دجاج)"
      const showCount =
        !single &&
        (shown > 1 ||
          group.allowQuantity === true ||
          kind === "units" ||
          (item.excludeBasePrice === true && !priceGroupItem));
      names.push(showCount ? `×${shown} ${opt.name}` : opt.name);
      extras.push(Number(opt.priceAdjustment ?? 0) * shown);
    }
    if (names.length !== parsed.length) {
      throw new OrderRejected(
        "item-changed",
        `تغيّرت خيارات "${item.name}"، احذفه من السلة وأضفه من جديد`,
        409
      );
    }
    extra += groupExtra;
    selectedOptions.push({
      groupName: group.name,
      selectedNames: names,
      selectedExtras: extras,
      extra: groupExtra * displayMultiplier,
      ...(single ? { isSingle: true } : {}),
      ...(kind !== null ? { kind } : {}),
    });
  }
  return { extra, unitsCount, selectedOptions };
}

// وجبة مختارة على صنف (بطاطس ومشروب...): تُحفظ ضمن خيارات الصنف نفسه وتزيد
// سعره، فتظهر للعميل والمطبخ والفاتورة كأنها من خياراته
function itemCombo(item, req, combosById, itemsById) {
  if (req?.comboId == null) return null;
  const combo = combosById.get(req.comboId);
  const linked = Array.isArray(combo?.linkedItemIds) && combo.linkedItemIds.includes(item.id);
  if (!combo || combo.isActive === false || !linked) {
    throw new OrderRejected(
      "item-unavailable",
      `الوجبة المختارة مع "${item.name}" لم تعد متوفرة، احذفه من السلة وأضفه من جديد`,
      409
    );
  }
  const optionIds = Array.isArray(combo.optionItemIds) ? combo.optionItemIds : [];
  if (optionIds.length > 0 && !optionIds.includes(req.comboOptionItemId)) {
    throw new OrderRejected("required-option-missing", `اختر صنفاً من "${combo.name}"`);
  }
  const subIds = [
    ...(Array.isArray(combo.items) ? combo.items.map((r) => r.itemId) : []),
    ...(optionIds.length > 0 ? [req.comboOptionItemId] : []),
  ];
  // كل أصناف الوجبة يجب أن تكون متوفرة، لكن يُحفظ ما اختاره العميل منها فقط:
  // الفاتورة والمطبخ يعرضانها "اسم الوجبة (اختياره)"
  const choiceIds = optionIds.length > 0 ? [req.comboOptionItemId] : [];
  const names = subIds.map((id) => {
    const sub = itemsById.get(id);
    if (!sub || sub.isAvailable === false) {
      throw new OrderRejected(
        "item-unavailable",
        `"${combo.name}" غير متوفرة حالياً لتوقف أحد أصنافها، عدّل "${item.name}" في السلة`,
        409
      );
    }
    return choiceIds.includes(id) ? sub.name : null;
  }).filter((n) => n !== null);
  const price = Number(combo.price ?? 0);
  return { price, option: { groupName: combo.name, selectedNames: names, extra: price, isMeal: true } };
}

function orderLine({ menuItemId, name, price, quantity, imageUrl, selectedOptions = [], note, displayQuantity }) {
  return {
    menuItemId,
    name,
    price,
    quantity,
    imageUrl: imageUrl ?? null,
    selectedOptions,
    ...(note ? { note } : {}),
    ...(displayQuantity ? { displayQuantity } : {}),
  };
}

// نصيب كل صنف من سعر الوجبة الواحدة بنسبة سعره في المنيو، فهو سعره نفسه إن كانت الوجبة
// بمجموع أصنافها. بالهللة وبالفروق التراكمية، فمجموع الأنصبة سعر الوجبة تماماً
function comboShares(price, subs) {
  const total = Math.round(price * 100);
  // الصنف المسعّر بحجمه أو أصنافه وزنه سعر أصغر حجم فيه، لا صفر
  let weights = subs.map((s) =>
    Math.max(0, Math.round((hasPriceGroup(s) ? lowestPriceGroupPrice(s) : itemBasePrice(s)) * 100))
  );
  let sum = weights.reduce((a, b) => a + b, 0);
  if (sum === 0) {
    weights = subs.map(() => 1);
    sum = subs.length;
  }
  let seen = 0;
  let given = 0;
  return weights.map((w) => {
    seen += w;
    const upTo = Math.round((total * seen) / sum);
    const share = (upTo - given) / 100;
    given = upTo;
    return share;
  });
}

// حدود حجم الطلب قبل أي قراءة من قاعدة البيانات، فالطلب الضخم يُرفض بلا كلفة قراءة.
// الشكل التفصيلي يُفحص بعدها في buildOrderLines كما كان
export function checkRequestShape(request) {
  const reqItems = Array.isArray(request?.items) ? request.items : [];
  const reqCombos = Array.isArray(request?.combos) ? request.combos : [];
  if (reqItems.length + reqCombos.length > MAX_LINES) {
    throw new OrderRejected("too-many-lines", "عدد أصناف الطلب كبير جداً");
  }
  const longId = (v) => typeof v === "string" && v.length > MAX_ID;
  for (const req of reqItems) {
    const groups = req?.options;
    const tooMany = Array.isArray(groups) && (groups.length > MAX_OPTION_GROUPS ||
      groups.some((g) => Array.isArray(g?.selectedIds) && g.selectedIds.length > MAX_SELECTED));
    if (tooMany) throw new OrderRejected("invalid-option", "خيارات الطلب أكثر من المسموح");
    if (longId(req?.itemId) || longId(req?.comboId) || longId(req?.comboOptionItemId)) {
      throw new OrderRejected("invalid-item", "صنف غير صحيح في الطلب");
    }
  }
  for (const req of reqCombos) {
    if (longId(req?.comboId) || longId(req?.optionItemId)) {
      throw new OrderRejected("invalid-item", "صنف غير صحيح في الطلب");
    }
  }
}

// يبني أسطر الطلب من طلب العميل وبيانات الأصناف والتركيبات الحية
export function buildOrderLines(request, itemsById, combosById) {
  const reqItems = Array.isArray(request.items) ? request.items : [];
  const reqCombos = Array.isArray(request.combos) ? request.combos : [];
  if (reqItems.length + reqCombos.length === 0) {
    throw new OrderRejected("empty-order", "السلة فارغة");
  }
  if (reqItems.length + reqCombos.length > MAX_LINES) {
    throw new OrderRejected("too-many-lines", "عدد أصناف الطلب كبير جداً");
  }

  const lines = [];
  let subtotal = 0;

  for (const req of reqItems) {
    const item = itemsById.get(req?.itemId);
    const quantity = validQty(req?.quantity);
    if (!item) {
      throw new OrderRejected("item-unavailable", "أحد أصناف السلة لم يعد موجوداً، احذفه وحاول مجدداً", 409);
    }
    if (item.isAvailable === false) {
      throw new OrderRejected("item-unavailable", `"${item.name}" غير متوفر حالياً، احذفه من السلة`, 409);
    }
    const { extra, unitsCount, selectedOptions } = priceOptions(
      item,
      req.options,
      pricedByOptions(item) ? quantity : 1
    );
    const combo = itemCombo(item, req, combosById, itemsById);
    const unit = itemBasePrice(item) + extra + (combo?.price ?? 0);
    // صنف بلا سعر (مثلاً حُذفت مجموعة حجمه) لا يُباع مجاناً بالخطأ
    if (!(unit > 0)) {
      throw new OrderRejected(
        "item-unpriced",
        `"${item.name}" بلا سعر حالياً، احذفه من السلة أو تواصل مع المطعم`,
        409
      );
    }
    subtotal += unit * quantity;
    lines.push(
      orderLine({
        menuItemId: item.id,
        name: item.name,
        price: unit,
        quantity,
        imageUrl: item.imageUrl,
        selectedOptions: combo ? [...selectedOptions, combo.option] : selectedOptions,
        note: cleanText(req.note, MAX_NOTE),
        // صنف مجموعته "أصناف": عدد قطعه مجموع خياراتها (٥ كوكتيل + ٣ كاتشب = ٨)،
        // للعرض فقط والحساب يبقى price × quantity. غيره عدده كميته نفسها، فلا تُعدّ
        // "بدون خس" و"إضافة صوص" برجراً إضافياً
        displayQuantity: unitsCount > 0 ? unitsCount * quantity : undefined,
      })
    );
  }

  for (const req of reqCombos) {
    const combo = combosById.get(req?.comboId);
    const quantity = validQty(req?.quantity);
    if (!combo || combo.isActive === false) {
      throw new OrderRejected("item-unavailable", "إحدى الوجبات في السلة لم تعد متوفرة، احذفها وحاول مجدداً", 409);
    }
    const optionIds = Array.isArray(combo.optionItemIds) ? combo.optionItemIds : [];
    if (optionIds.length > 0 && !optionIds.includes(req.optionItemId)) {
      throw new OrderRejected("required-option-missing", `اختر صنفاً من "${combo.name}"`);
    }

    const price = Number(combo.price ?? 0);
    subtotal += price * quantity;
    lines.push(
      orderLine({
        menuItemId: `combo_${combo.id}`,
        name: combo.name,
        price,
        quantity,
        imageUrl: combo.imageUrl,
      })
    );

    // أصناف التركيبة تُحفظ بسعر صفر حتى يراها المطبخ، والسعر كله في سطر الرأس. ونصيب كل
    // صنف منه (comboShare) يُخصم إن نفد بعد الطلب (removeUnavailableItems)
    const subIds = [
      ...(Array.isArray(combo.items) ? combo.items.map((r) => r.itemId) : []),
      ...(optionIds.length > 0 ? [req.optionItemId] : []),
    ];
    const subs = subIds.map((id) => {
      const sub = itemsById.get(id);
      if (!sub || sub.isAvailable === false) {
        throw new OrderRejected(
          "item-unavailable",
          `"${combo.name}" غير متوفرة حالياً لتوقف أحد أصنافها، احذفها من السلة`,
          409
        );
      }
      return sub;
    });
    const shares = comboShares(price, subs);
    subs.forEach((sub, i) => {
      lines.push({
        ...orderLine({
          menuItemId: sub.id,
          name: `↳ ${sub.name}`,
          price: 0,
          quantity,
          imageUrl: sub.imageUrl,
        }),
        comboShare: shares[i],
      });
    });
  }

  return { lines, subtotal: round2(subtotal) };
}

export function distanceKm(lat1, lng1, lat2, lng2) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLng / 2) ** 2 * Math.cos(rad(lat1)) * Math.cos(rad(lat2));
  return (EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))) / 1000;
}

// الرسالة نفسها لنطاقاتنا بالخط المستقيم ولمسافة شركة التوصيل بالطريق (delivery.js)
export const outsideServiceArea = () =>
  new OrderRejected("outside-service-area", "عذراً، موقعك خارج نطاق التوصيل المتاح");

function resolveDelivery(settings, zones, lat, lng) {
  const flatFee = Number(settings.deliveryFee ?? 10);
  const hasLocation = settings.restaurantLat != null && settings.restaurantLng != null;
  if (settings.useDeliveryZones !== true || !hasLocation || zones.length === 0) {
    return { fee: flatFee, zoneId: null, zoneName: null };
  }
  const distance = distanceKm(settings.restaurantLat, settings.restaurantLng, lat, lng);
  const sorted = [...zones].sort((a, b) => Number(a.maxDistanceKm ?? 0) - Number(b.maxDistanceKm ?? 0));
  const zone = sorted.find((z) => distance <= Number(z.maxDistanceKm ?? 0));
  if (!zone) {
    throw outsideServiceArea();
  }
  return { fee: Number(zone.fee ?? 0), zoneId: zone.id, zoneName: zone.name ?? "" };
}

function minutesOf(hhmm) {
  const parts = String(hhmm).trim().split(":");
  if (parts.length !== 2) return null;
  const h = Number.parseInt(parts[0], 10);
  const m = Number.parseInt(parts[1], 10);
  return Number.isNaN(h) || Number.isNaN(m) ? null : h * 60 + m;
}

// true/false حسب وقوع الدقيقة الحالية ضمن فترة، مع تجاوز منتصف الليل (22:00 - 02:00)
function inShift(nowMin, open, close) {
  if (close <= open) return nowMin > open || nowMin < close;
  return nowMin > open && nowMin < close;
}

// نفس منطق effectivelyOpen في التطبيق، لكن بتوقيت الرياض دائماً لا بساعة الجهاز
// وقت انتهاء «مشغول» إن كان سارياً، وإلا null
// انقطاع اتصال المطبخ: «مشغول» بلا وقت عودة (D-033)
const kitchenOffline = (settings) => settings.kitchenOffline === true;

export function busyUntil(settings, nowMs = Date.now()) {
  const until = settings.busyUntil ? new Date(settings.busyUntil).getTime() : NaN;
  return Number.isFinite(until) && until > nowMs ? new Date(until) : null;
}

export function isRestaurantOpen(settings, nowMs = Date.now()) {
  if (settings.isOpen === false || settings.allowOrders === false || busyUntil(settings, nowMs) || kitchenOffline(settings)) return false;

  const riyadh = new Date(nowMs + RIYADH_OFFSET_MS);
  const nowMin = riyadh.getUTCHours() * 60 + riyadh.getUTCMinutes() + riyadh.getUTCSeconds() / 60;
  const hours = settings.workingHours;

  if (hours && typeof hours === "object" && Object.keys(hours).length > 0) {
    const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    const today = riyadh.getUTCDay();
    const shiftsOf = (day) => (Array.isArray(hours[days[day]]) ? hours[days[day]] : []);
    for (const shift of shiftsOf(today)) {
      const open = minutesOf(shift.open ?? "08:00");
      const close = minutesOf(shift.close ?? "22:00");
      if (open == null || close == null) continue;
      if (close <= open ? nowMin > open : nowMin > open && nowMin < close) return true;
    }
    // فترة بدأت أمس وتمتد لبعد منتصف الليل ولا تزال سارية، حتى لو كان اليوم عطلة
    for (const shift of shiftsOf((today + 6) % 7)) {
      const open = minutesOf(shift.open ?? "08:00");
      const close = minutesOf(shift.close ?? "22:00");
      if (open != null && close != null && close <= open && nowMin < close) return true;
    }
    return false;
  }

  const openTime = settings.openTime ?? "08:00";
  const closeTime = settings.closeTime ?? "00:00";
  if (!openTime || !closeTime) return true;
  const open = minutesOf(openTime);
  const close = minutesOf(closeTime);
  if (open == null || close == null) return true;
  return inShift(nowMin, open, close);
}

function cashAllowed(settings, isDelivery) {
  switch (settings.cashPaymentPolicy) {
    case "disabled":
      return false;
    case "deliveryOnly":
      return isDelivery;
    case "pickupOnly":
      return !isDelivery;
    default:
      return true;
  }
}

const ONLINE_LABELS = { mada: "مدى", applePay: "Apple Pay" };

function checkPayment(method, settings, isDelivery, allowOnline = false) {
  if (method === "cash") {
    if (!cashAllowed(settings, isDelivery)) {
      throw new OrderRejected(
        "cash-not-allowed",
        isDelivery ? "الدفع نقداً غير متاح للتوصيل حالياً" : "الدفع نقداً غير متاح للاستلام من المطعم حالياً"
      );
    }
    return;
  }
  if (method === "manualBankTransfer") {
    const enabled = settings.bankTransferEnabled !== false;
    if (!enabled || !String(settings.bankIban ?? "").trim()) {
      throw new OrderRejected("transfer-not-allowed", "التحويل البنكي غير متاح حالياً");
    }
    return;
  }
  // مدى وApple Pay (D-016): عبر جلسة الدفع وحدها (/checkouts)، التي تتحقق من مفتاح الإيقاف.
  // مسار الطلبات العادي (/orders) لا يمرر allowOnline، فلا يُنشأ منه طلب إلكتروني بلا دفع.
  if (allowOnline && (method === "mada" || method === "applePay")) {
    if (settings.onlinePaymentEnabled !== true) {
      throw new OrderRejected("online-payment-disabled", "الدفع الإلكتروني غير متاح حالياً", 403);
    }
    return;
  }
  throw new OrderRejected("payment-not-allowed", "طريقة الدفع غير متاحة حالياً");
}

// يتحقق من كل شروط الطلب ويحسبه بالكامل. يعيد الحقول المالية وحقول التوصيل
// الجاهزة للحفظ، أو يرمي OrderRejected برسالة تُعرض للعميل كما هي.
export function priceOrder({ request, settings, zones, itemsById, combosById, nowMs = Date.now(), allowOnline = false, tester = false }) {
  // وضع «صيانة وتحديث»: العملاء لا يطلبون، وأرقام التجربة تطلب ولو كان المطعم مغلقاً
  if (settings.maintenanceMode === true) {
    if (!tester) throw new OrderRejected("maintenance", "الموقع تحت الصيانة والتحديث", 503);
  } else if (kitchenOffline(settings)) {
    throw new OrderRejected("restaurant-busy", "المطعم مشغول حالياً، حاول بعد قليل");
  } else if (busyUntil(settings, nowMs)) {
    // «مشغول» من المطبخ: يعود وحده بانتهاء المدة (D-033)
    throw new OrderRejected("restaurant-busy", `المطعم مشغول حالياً، نستقبل الطلبات بعد ${riyadhClock(busyUntil(settings, nowMs))}`);
  } else if (!isRestaurantOpen(settings, nowMs)) {
    throw new OrderRejected("restaurant-closed", "المطعم مغلق حالياً، لا يمكن إرسال الطلب");
  }

  const { lines, subtotal } = buildOrderLines(request, itemsById, combosById);

  const isDelivery = settings.deliveryEnabled !== false && request.orderType === "delivery";
  let delivery = { fee: 0, zoneId: null, zoneName: null };
  let lat = null;
  let lng = null;
  if (isDelivery) {
    lat = request.deliveryLat;
    lng = request.deliveryLng;
    const validCoords =
      Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    if (!validCoords) {
      throw new OrderRejected("location-required", "الرجاء تحديد موقع التوصيل على الخريطة أولاً");
    }
    delivery = resolveDelivery(settings, zones, lat, lng);
  }

  checkPayment(request.paymentMethod, settings, isDelivery, allowOnline);
  // الحد الأدنى للدفع الإلكتروني وحده، والنقد والتحويل بلا حد (D-044)
  const online = ONLINE_LABELS[request.paymentMethod];
  const minOnline = Number(settings.minOrderAmount ?? 30);
  if (online && round2(subtotal) < minOnline) {
    throw new OrderRejected("below-minimum", `الحد الأدنى للدفع عبر ${online} هو ${round2(minOnline)} ريال`);
  }

  const total = round2(subtotal + delivery.fee);

  // السعر الذي رآه العميل قد يكون قديماً (سلة محفوظة قبل تعديل الأسعار) —
  // لا يُحفظ طلب بمبلغ مختلف عمّا وافق عليه
  if (
    typeof request.expectedTotal === "number" &&
    Math.abs(request.expectedTotal - total) > TOTAL_TOLERANCE
  ) {
    throw new OrderRejected(
      "price-changed",
      `تغيّر إجمالي طلبك إلى ${total.toFixed(2)} ر.س بسبب تحديث الأسعار. احذف الأصناف من السلة وأضفها من جديد`,
      409
    );
  }

  return {
    items: lines,
    subtotal,
    deliveryFee: delivery.fee,
    total,
    orderType: isDelivery ? "delivery" : "pickup",
    deliveryLat: lat,
    deliveryLng: lng,
    deliveryAddress: isDelivery ? cleanText(request.deliveryAddress, MAX_ADDRESS) : null,
    deliveryZoneId: delivery.zoneId,
    deliveryZoneName: delivery.zoneName,
    paymentMethod: request.paymentMethod,
    notes: cleanText(request.notes, MAX_ORDER_NOTES),
  };
}

const isComboHead = (line) => String(line.menuItemId ?? "").startsWith("combo_");
const isComboPart = (line) => String(line.name ?? "").startsWith("↳ ");

// الأسطر الباقية. الوجبة المجمّعة سطر رأس بسعرها ثم أصنافها (↳): ما نفد منها يُخصم نصيبه
// من سعرها، وإن نفدت كلها زالت بسعرها
function keepAvailable(lines, removed) {
  const kept = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!isComboHead(line)) {
      if (!removed.has(line.menuItemId)) kept.push(line);
      continue;
    }
    const parts = [];
    while (i + 1 < lines.length && isComboPart(lines[i + 1])) parts.push(lines[++i]);
    const left = parts.filter((p) => !removed.has(p.menuItemId));
    if (removed.has(line.menuItemId) || (parts.length > 0 && left.length === 0)) continue;
    const gone = parts.filter((p) => removed.has(p.menuItemId)).reduce((s, p) => s + Number(p.comboShare ?? 0), 0);
    kept.push(gone > 0 ? { ...line, price: Math.max(0, round2(Number(line.price ?? 0) - gone)) } : line, ...left);
  }
  return kept;
}

// موافقة العميل على إزالة ما أبلغ المطبخ بعدم توفره: يُعاد حساب الطلب من أسعار
// أسطره المحفوظة ورسوم توصيله، فالسعر لا يأتي من المتصفح. null تعني لا شيء لإزالته.
export function removeUnavailableItems(order) {
  const removedIds = Array.isArray(order.unavailableItemIds) ? order.unavailableItemIds : [];
  if (removedIds.length === 0) return null;
  if (order.status === "delivered" || order.status === "cancelled") {
    throw new OrderRejected("order-closed", "لا يمكن تعديل هذا الطلب بعد إغلاقه", 409);
  }
  const items = keepAvailable(order.items ?? [], new Set(removedIds));
  if (items.length === 0) {
    throw new OrderRejected("nothing-left", "لا تتبقى أصناف في طلبك، بإمكانك إلغاء الطلب", 409);
  }
  const subtotal = round2(items.reduce((sum, i) => sum + Number(i.price ?? 0) * i.quantity, 0));
  // يكمل من مرحلته نفسها: كان موقوفاً في المطبخ بانتظار الرد، ووقت تحضيره محفوظ (ORD-013)
  return {
    items,
    subtotal,
    total: round2(subtotal + Number(order.deliveryFee ?? 0)),
    unavailableItemIds: [],
    unavailableAt: null,
  };
}

// يغيّر توفر خيار واحد داخل optionGroups بصيغة Firestore الخام، ويرمي خطأ إن لم
// يجده. لا يمس أي حقل آخر، فلا يستطيع المطبخ عبره تغيير سعر أو اسم.
export function setOptionAvailability(optionGroupsValue, groupId, optionId, isAvailable) {
  const groups = optionGroupsValue?.arrayValue?.values ?? [];
  const group = groups.find((g) => g.mapValue?.fields?.id?.stringValue === groupId);
  if (group && group.mapValue.fields.kitchenControl?.booleanValue !== true) {
    throw new OrderRejected("option-not-allowed", "هذه الخيارات لا يتحكم بها المطبخ", 403);
  }
  const options = group?.mapValue?.fields?.options?.arrayValue?.values ?? [];
  const option = options.find((o) => o.mapValue?.fields?.id?.stringValue === optionId);
  if (!option) throw new OrderRejected("option-not-found", "لم يُعثر على هذا الخيار، حدّث الصفحة", 404);
  option.mapValue.fields.isAvailable = { booleanValue: isAvailable };
  return optionGroupsValue;
}

// اسم الخيار وتوفره قبل التغيير، لتنبيه البوت عند الإيقاف وحده (D-042). null إن لم يوجد
export function optionState(optionGroupsValue, groupId, optionId) {
  const group = (optionGroupsValue?.arrayValue?.values ?? []).find((g) => g.mapValue?.fields?.id?.stringValue === groupId);
  const option = (group?.mapValue?.fields?.options?.arrayValue?.values ?? [])
    .find((o) => o.mapValue?.fields?.id?.stringValue === optionId);
  if (!option) return null;
  const f = option.mapValue.fields;
  return { name: String(f.name?.stringValue ?? "").trim() || optionId, isAvailable: f.isAvailable?.booleanValue !== false };
}
