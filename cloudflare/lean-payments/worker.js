// خادم الطلبات (Cloudflare Workers) لكل مطعم: إنشاء الطلب وتسعيره من القائمة
// الحية، ورموز الجوال (OTP)، وإدارة حسابات الموظفين. يكتب في Firestore بحساب
// خدمة Firebase، فلا يمر أي سر عبر تطبيق العميل.
// كود لين أُزيل (القرار D-009، SEC-006)، واسم العامل "lean-payments" باقٍ.

import { checkRequestShape, priceOrder, removeUnavailableItems, setOptionAvailability, optionState, OrderRejected, customerContact } from "./pricing.js";
import { canAnswerForCustomer, canDeleteUser, canReclaimStaffAccount, canResetStaffPassword, newStaffPermissions, staffName } from "./staff.js";
import {
  atomicUpdate, globalLimits, guardIds, isSaudiMobile, otpLockedMessage,
  refundVerify, releaseVerify, reserveSend, reserveVerify,
} from "./otp-guard.js";
import {
  isOnlineMethod,
  onlinePaymentFields,
  onlinePaymentsMode,
  cartKey,
  checkOpenAttempts,
  checkoutIdSigned,
  signedCheckoutId,
  findRepeatOrder,
  processCheckoutState,
  processManualRefund,
  processPendingPayments,
  processRefund,
  processReturn,
  processWebhook,
  replaceAttempts,
  toHalalas,
} from "./payments.js";
import { nightlyReconciliation, processReconciliation } from "./reconcile.js";
import { processTransactions } from "./transactions.js";
import { processSettlements } from "./settlements.js";
import {
  checkRestaurantState, processItemsAvailability, processKitchenHeartbeat, processMaintenance, processRestaurantStatus,
} from "./staff-actions.js";
import { handleUpdate, processTelegramSettings, quotaDayStart, runAlerts, sendOnceAlert, validWebhook } from "./telegram.js";
import {
  alshrouqClient, deliveryConfig, isStagingProvider, processDeliverySettings, processDeliverySync, processDeliveryTrack, processDeliveryWebhook,
  runDeliveryCheck, checkCoverage, coverageMaxKm, COVERAGE_TTL_MS, memoCache, processCoverage, validLocation, withRoute,
} from "./delivery.js";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

function decodeUid(idToken) {
  try {
    const payload = idToken.split(".")[1];
    const b64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(atob(b64));
    return decoded.user_id || decoded.sub || null;
  } catch {
    return null;
  }
}

// PEM → ArrayBuffer، لازمة لاستيراد المفتاح الخاص لحساب خدمة Firebase
function pemToArrayBuffer(pem) {
  const b64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, "")
    .replace(/-----END PRIVATE KEY-----/, "")
    .replace(/\s+/g, "");
  const raw = atob(b64);
  const buf = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
  return buf.buffer;
}

function base64url(input) {
  const str =
    typeof input === "string"
      ? btoa(input)
      : btoa(String.fromCharCode(...new Uint8Array(input)));
  return str.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// توكن وصول Google بصلاحية إدارية (Service Account JWT bearer) — للكتابة
// على Firestore متجاوزاً قواعد أمان العميل، تماماً كعمل Admin SDK
// اختبارات الرحلة (e2e/) تضبط هذا المتغير فقط، فيعمل الخادم على المحاكي المحلي بدل
// Firestore الحقيقي. لا يوجد في النشر (wrangler.toml)، فلا أثر له على الموقع.
const firestoreOrigin = (env) => env.FIRESTORE_EMULATOR_ORIGIN || "https://firestore.googleapis.com";

// وكذلك خدمة الرسائل: اختبارات الرحلة تشغّل نسخة وهمية محلية (e2e/fake-authentica.mjs)
// تقبل رمزاً ثابتاً. لا يوجد في النشر، فالخادم المنشور يتصل بـ Authentica دائماً.
const authenticaOrigin = (env) => env.AUTHENTICA_ORIGIN || "https://api.authentica.sa";

// النسخة التجريبية (melz-staging) لا ترسل رسائل حقيقية: تقبل الرمز الثابت STAGING_FIXED_OTP.
// يعمل فقط إذا اجتمع الشرطان: المتغير مضبوط، ومشروع Firebase ينتهي بـ -staging. خوادم
// الإنتاج لا تضبط المتغير، ومشاريعها لا تنتهي بـ -staging، فلا يمكن تفعيله عليها خطأً.
export const stagingOtp = (env) =>
  /^\d{4,8}$/.test(env.STAGING_FIXED_OTP || "") && /-staging$/.test(env.FIREBASE_PROJECT_ID || "")
    ? env.STAGING_FIXED_OTP
    : null;

const otpConfigured = (env) => Boolean(env.AUTHENTICA_KEY || stagingOtp(env));

async function authenticaFetch(env, path, init) {
  const fixed = stagingOtp(env);
  if (fixed) {
    const body = JSON.parse(init.body || "{}");
    const reply = path.endsWith("/send-otp")
      ? { success: true }
      : { status: String(body.otp ?? "").trim() === fixed };
    return new Response(JSON.stringify(reply), { headers: { "Content-Type": "application/json" } });
  }
  return fetch(`${authenticaOrigin(env)}${path}`, init);
}

async function signServiceJwt(sa, claims) {
  const header = { alg: "RS256", typ: "JWT" };
  const unsigned = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claims))}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned)
  );
  return `${unsigned}.${base64url(sig)}`;
}

async function getFirestoreAdminToken(env, scope = "https://www.googleapis.com/auth/datastore") {
  if (env.FIRESTORE_EMULATOR_ORIGIN) return "owner"; // صلاحية المدير في المحاكي
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON);
  const now = Math.floor(Date.now() / 1000);
  const jwt = await signServiceJwt(sa, {
    iss: sa.client_email,
    scope,
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  });

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  if (!res.ok) throw new Error(`firebase-admin-auth-failed: ${await res.text()}`);
  const data = await res.json();
  return data.access_token;
}

async function patchOrder(env, orderId, fields, adminToken) {
  const token = adminToken || (await getFirestoreAdminToken(env));
  const mask = Object.keys(fields)
    .map((f) => `updateMask.fieldPaths=${f}`)
    .join("&");
  const url = `${firestoreOrigin(env)}/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/orders/${orderId}?${mask}`;
  const body = {
    fields: Object.fromEntries(
      Object.entries(fields).map(([k, v]) => [
        k,
        typeof v === "number" ? { doubleValue: v } : { stringValue: v },
      ])
    ),
  };
  const res = await fetch(url, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`firestore-patch-failed: ${await res.text()}`);
}

// ─── إنشاء الطلبات من جهة الخادم ─────────────────────────────────────────────
// التطبيق يرسل المعرّفات والكميات فقط (راجع pricing.js)، والخادم يقرأ الأسعار
// ويحسب الإجمالي ويكتب الطلب بحساب الخدمة، فلا يملك المتصفح أي تأثير على المبلغ.

const firestoreBase = (env) =>
  `${firestoreOrigin(env)}/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;

function fromFs(value) {
  if (!value || "nullValue" in value) return null;
  if ("stringValue" in value) return value.stringValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return value.doubleValue;
  if ("timestampValue" in value) return value.timestampValue;
  if ("arrayValue" in value) return (value.arrayValue.values ?? []).map(fromFs);
  if ("mapValue" in value) return docFields(value.mapValue.fields);
  return null;
}

function docFields(fields) {
  return Object.fromEntries(Object.entries(fields ?? {}).map(([k, v]) => [k, fromFs(v)]));
}

// الحقول العددية الصحيحة في Dart (quantity/orderNumber) يجب أن تُحفظ integerValue،
// وإلا فشل قراءتها في OrderItem.fromMap لأن النوع المتوقع int
const INT_FIELDS = new Set(["quantity", "displayQuantity", "orderNumber"]);

function toFs(value, key) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return INT_FIELDS.has(key) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (Array.isArray(value)) return { arrayValue: { values: value.map((v) => toFs(v)) } };
  return { mapValue: { fields: toFsFields(value) } };
}

function toFsFields(obj) {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, toFs(v, k)]));
}

async function fsFetch(env, token, path, init = {}) {
  return fetch(`${firestoreBase(env)}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
}

// max: سقف دفاعي لعدد المستندات في القراءة الواحدة، فلا يضخّمها طلب واحد
async function batchGetDocs(env, token, collection, ids, max = 1000) {
  const unique = [...new Set(ids.filter((id) => typeof id === "string" && /^[\w-]+$/.test(id)))];
  const result = new Map();
  if (unique.length === 0) return result;
  if (unique.length > max) throw new Error(`batchget-too-many: ${collection} ${unique.length}`);
  const prefix = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${collection}`;
  const res = await fsFetch(env, token, ":batchGet", {
    method: "POST",
    body: JSON.stringify({ documents: unique.map((id) => `${prefix}/${id}`) }),
  });
  if (!res.ok) throw new Error(`firestore-batchget-failed: ${await res.text()}`);
  for (const row of await res.json()) {
    if (!row.found) continue;
    const id = row.found.name.split("/").pop();
    result.set(id, { id, ...docFields(row.found.fields) });
  }
  return result;
}

// سقف ما يقرؤه طلب واحد: الوجبات بعدد أسطره، والأصناف معها أصناف وجباتها
const MAX_ORDER_COMBOS = 100;
const MAX_ORDER_ITEMS = 400;

async function loadOrderContext(env, token, request, uid) {
  // حجم الطلب يُفحص قبل أي قراءة، وكذلك في المعالجين قبل قراءة ملف العميل
  checkRequestShape(request);
  const reqItems = Array.isArray(request.items) ? request.items : [];
  const reqCombos = Array.isArray(request.combos) ? request.combos : [];

  // الوجبات: المستقلة في السلة، والمختارة على صنف كأنها من خياراته
  const combosById = await batchGetDocs(env, token, "combos", [
    ...reqCombos.map((c) => c?.comboId),
    ...reqItems.map((i) => i?.comboId),
  ], MAX_ORDER_COMBOS);
  const itemIds = reqItems.map((i) => i?.itemId);
  for (const combo of combosById.values()) {
    for (const ref of combo.items ?? []) itemIds.push(ref.itemId);
    itemIds.push(...(combo.optionItemIds ?? []));
  }
  const itemsById = await batchGetDocs(env, token, "menu_items", itemIds, MAX_ORDER_ITEMS);

  const settingsRes = await fsFetch(env, token, "/settings/restaurant");
  if (!settingsRes.ok) throw new Error(`settings-read-failed: ${settingsRes.status}`);
  const settings = docFields((await settingsRes.json()).fields);

  const zonesRes = await fsFetch(env, token, "/deliveryZones?pageSize=100");
  if (!zonesRes.ok) throw new Error(`zones-read-failed: ${zonesRes.status}`);
  const zones = ((await zonesRes.json()).documents ?? []).map((d) => ({
    id: d.name.split("/").pop(),
    ...docFields(d.fields),
  }));

  // رقم تجربة في وضع الصيانة. uid موثَّق من المتصل، ورقمه موثَّق برمز التحقق
  const tester = settings.maintenanceMode === true &&
    (await batchGetDocs(env, token, "maintenance_testers", [uid])).has(uid);

  return { settings, zones, itemsById, combosById, tester };
}

function newDocId() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  return [...crypto.getRandomValues(new Uint8Array(20))].map((b) => chars[b % chars.length]).join("");
}

// أرقام الطلبات تصاعدية تبدأ من هنا عند أول طلب. لكل مطعم رقمه عبر متغير الخادم
const firstOrderNumber = (env) => Number(env.FIRST_ORDER_NUMBER) || 1448;

// يأخذ رقم الطلب التالي من العدّاد ويكتب الطلب في معاملة واحدة، فلا يضيع رقم
// ولا يتكرر. Firestore يعيد ABORTED عند تزاحم طلبات متزامنة فتُعاد المحاولة.
// مفتاح منع التكرار (SEC-009): معرّف الطلب مشتق من الحساب والمفتاح، فإعادة إرسال الطلب نفسه
// (كانقطاع الشبكة بعد الحفظ ثم إعادة المحاولة) تُرجع الطلب المحفوظ ولا تنشئ طلباً ثانياً
async function idempotentOrderId(uid, key) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${uid}:${key}`));
  return `k${[...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

// fixedId: معرّف مفتاح منع التكرار. إن وُجد طلب به أُرجع كما هو ({ existing }) بلا أي كتابة
async function commitOrder(env, token, fields, fixedId = null) {
  const docRoot = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  const counterName = `${docRoot}/counters/orderSequence`;
  const fixedName = fixedId ? `${docRoot}/orders/${fixedId}` : null;

  for (let attempt = 0; attempt < 6; attempt++) {
    if (attempt > 0) {
      await new Promise((r) => setTimeout(r, 150 * attempt + Math.random() * 250));
    }
    const txRes = await fsFetch(env, token, ":beginTransaction", { method: "POST", body: "{}" });
    if (!txRes.ok) throw new Error(`begin-transaction-failed: ${await txRes.text()}`);
    const { transaction } = await txRes.json();

    const getRes = await fsFetch(env, token, ":batchGet", {
      method: "POST",
      body: JSON.stringify({ documents: fixedName ? [counterName, fixedName] : [counterName], transaction }),
    });
    if (!getRes.ok) throw new Error(`counter-read-failed: ${await getRes.text()}`);
    const rows = await getRes.json();
    const existing = fixedName && rows.find((r) => r.found?.name === fixedName)?.found;
    if (existing) {
      await fsFetch(env, token, ":rollback", { method: "POST", body: JSON.stringify({ transaction }) }).catch(() => {});
      return { existing: docFields(existing.fields), orderId: fixedId };
    }
    const found = rows.find((r) => r.found?.name === counterName)?.found;
    const counter = found ? docFields(found.fields) : {};
    const orderNumber = Number.isInteger(counter.next) ? counter.next : firstOrderNumber(env);

    const orderId = fixedId ?? newDocId();
    const orderFields = { ...fields, orderNumber };
    const commitRes = await fsFetch(env, token, ":commit", {
      method: "POST",
      body: JSON.stringify({
        transaction,
        writes: [
          {
            update: {
              name: counterName,
              fields: { next: { integerValue: String(orderNumber + 1) } },
            },
          },
          {
            update: { name: `${docRoot}/orders/${orderId}`, fields: toFsFields(orderFields) },
            currentDocument: { exists: false },
          },
        ],
      }),
    });
    if (commitRes.ok) return { orderId, orderNumber };
    const failure = await commitRes.text();
    // طلب مكرر سبقه في اللحظة نفسها: المحاولة التالية تجده فتُرجعه
    const duplicate = fixedId && /FAILED_PRECONDITION|ALREADY_EXISTS/.test(failure);
    if (commitRes.status !== 409 && !duplicate) throw new Error(`commit-failed: ${failure}`);
  }
  throw new Error("commit-contention");
}

// حد الطلبات المفتوحة (لم تُسلَّم ولم تُلغَ) لكل عميل في الوقت نفسه (SEC-010، بقرار المالك)
const MAX_OPEN_ORDERS = 3;
const CLOSED_STATUSES = new Set(["delivered", "cancelled"]);

// طلبات العميل بحقول قليلة: لعدّ المفتوحة، ولكشف دفع السلة نفسها مرتين (PAY-008)
async function customerOrders(env, token, uid) {
  const res = await fsFetch(env, token, ":runQuery", {
    method: "POST",
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "orders" }],
        select: { fields: ["status", "paymentStatus", "paymentMethod", "createdAt", "cartKey"].map((fieldPath) => ({ fieldPath })) },
        where: {
          fieldFilter: { field: { fieldPath: "customerId" }, op: "EQUAL", value: { stringValue: uid } },
        },
      },
    }),
  });
  if (!res.ok) throw new Error(`open-orders-read-failed: ${res.status}`);
  return (await res.json())
    .filter((r) => r.document)
    .map((r) => ({ id: r.document.name.split("/").pop(), ...docFields(r.document.fields) }));
}

const openCount = (orders) => orders.filter((o) => !CLOSED_STATUSES.has(o.status)).length;

async function openOrdersCount(env, token, uid) {
  return openCount(await customerOrders(env, token, uid));
}

// حقول الطلب الجديد الثابتة. base: الطلب المسعَّر مع العميل وبيانات تواصله
function buildNewOrder(base, now, payment = { paymentStatus: "pending" }) {
  return {
    ...base,
    status: "pending",
    createdAt: now,
    updatedAt: now,
    estimatedTime: null,
    kitchenNotes: null,
    estimatedMinutes: null,
    estimatedSetAt: null,
    driverId: null,
    driverName: null,
    driverPhone: null,
    assignedAt: null,
    driverAcceptedAt: null,
    pickedUpAt: null,
    driverLat: null,
    driverLng: null,
    driverLocationUpdatedAt: null,
    paymentReceiptUrl: null,
    unavailableItemIds: [],
    ...payment,
  };
}

// رد الرفض إن تجاوز الطلب حدود حجمه، وإلا null
function shapeRejection(body) {
  try {
    checkRequestShape(body);
    return null;
  } catch (e) {
    if (e instanceof OrderRejected) return json({ error: e.code, message: e.message }, e.status);
    throw e;
  }
}

async function handleCreateOrder(request, env) {
  const authHeader = request.headers.get("Authorization") || "";
  const idToken = authHeader.replace(/^Bearer\s+/i, "").trim();
  const uid = idToken ? decodeUid(idToken) : null;
  if (!uid || !/^[\w-]+$/.test(uid)) return json({ error: "unauthenticated" }, 401);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }

  const key = body.idempotencyKey;
  if (key !== undefined && (typeof key !== "string" || !/^[\w-]{16,64}$/.test(key))) {
    return json({ error: "invalid-idempotency-key" }, 400);
  }
  // الطلب الضخم يُرفض قبل أي قراءة من قاعدة البيانات
  const shape = shapeRejection(body);
  if (shape) return shape;

  // كتابة الطلب تتم بصلاحية إدارية، فيجب التأكد من صحة هوية المتصل قبلها:
  // قراءة ملفه بتوكنه هو تجعل Firestore تتحقق من توقيع التوكن وترفض أي تزوير
  const profileRes = await fsFetch(env, idToken, `/users/${uid}`);
  if (profileRes.status === 401 || profileRes.status === 403) {
    return json({ error: "unauthenticated" }, 401);
  }
  if (!profileRes.ok && profileRes.status !== 404) {
    return json({ error: "profile-read-failed", message: "تعذّر إرسال الطلب، حاول مجدداً" }, 502);
  }
  const profile = profileRes.ok ? docFields((await profileRes.json()).fields) : null;
  // dryRun يحسب فقط بلا أي كتابة — للتحقق من سلامة الخادم بعد النشر
  if (!profile && body.dryRun !== true) {
    return json({ error: "profile-missing", message: "تعذّر إرسال الطلب، أعد تحميل الصفحة وحاول مجدداً" }, 403);
  }

  try {
    const adminToken = await getFirestoreAdminToken(env);
    const fixedId = key && body.dryRun !== true ? await idempotentOrderId(uid, key) : null;
    const sameOrder = (order, orderId) =>
      order.customerId === uid
        ? json({ orderId, orderNumber: order.orderNumber, total: order.total, duplicate: true })
        : json({ error: "idempotency-conflict" }, 409);

    // الطلب نفسه محفوظ من قبل: يُرجع قبل إعادة التسعير، فتغيّر الأسعار بعده لا يرفض إعادة المحاولة
    if (fixedId) {
      const prior = await fsFetch(env, adminToken, `/orders/${fixedId}`);
      if (prior.ok) return sameOrder(docFields((await prior.json()).fields), fixedId);
      if (prior.status !== 404) throw new Error(`idempotency-read-failed: ${prior.status}`);
    }

    if (body.dryRun !== true && (await openOrdersCount(env, adminToken, uid)) >= MAX_OPEN_ORDERS) {
      return json({
        error: "too-many-open-orders",
        message: `لديك ${MAX_OPEN_ORDERS} طلبات قيد التنفيذ، اطلب مجدداً بعد استلام أحدها`,
      }, 429);
    }

    const context = await loadOrderContext(env, adminToken, body, uid);
    const basePriced = priceOrder({ request: body, ...context });

    if (body.dryRun === true) return json({ dryRun: true, ...basePriced });
    const priced = await routeChecked(env, adminToken, context.settings, basePriced);

    const now = new Date();
    const { orderId, orderNumber, existing } = await commitOrder(
      env,
      adminToken,
      buildNewOrder({ ...priced, customerId: uid, ...customerContact(profile, uid) }, now),
      fixedId,
    );
    if (existing) return sameOrder(existing, orderId);
    return json({ orderId, orderNumber, total: priced.total });
  } catch (e) {
    if (e instanceof OrderRejected) {
      return json({ error: e.code, message: e.message }, e.status);
    }
    console.error("create-order-failed", String(e));
    return json({ error: "order-failed", message: "تعذّر إرسال الطلب، حاول مجدداً" }, 502);
  }
}

// العميل يوافق على إزالة ما نفد من طلبه — القواعد تمنع أي متصفح من تعديل الأسعار
// ─── الدفع الإلكتروني (ميسر، المرحلة 2) ─────────────────────────────────────
// المنطق في payments.js. هنا ربطه بـ Firestore وبهوية العميل فقط.

// الرمز وعد جاهز، أو دالة تجلبه عند أول قراءة فقط: الطلب المرفوض قبل أي قراءة لا يجلب رمزاً
function firestoreStore(env, tokenSource) {
  let pending = null;
  const token = () => (typeof tokenSource === "function" ? (pending ??= tokenSource()) : tokenSource);
  const docRoot = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;

  const getDoc = async (path) => {
    const res = await fsFetch(env, await token(), path);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`firestore-get-failed ${path}: ${res.status}`);
    const doc = await res.json();
    return { id: doc.name.split("/").pop(), ...docFields(doc.fields) };
  };
  // إنشاء بشرط عدم الوجود: false إن كان موجوداً
  const createDoc = async (path, fields) => {
    const res = await fsFetch(env, await token(), ":commit", {
      method: "POST",
      body: JSON.stringify({
        writes: [{ update: { name: `${docRoot}/${path}`, fields: toFsFields(fields) }, currentDocument: { exists: false } }],
      }),
    });
    if (res.ok) return true;
    const failure = await res.text();
    if (/FAILED_PRECONDITION|ALREADY_EXISTS/.test(failure)) return false;
    throw new Error(`firestore-create-failed ${path}: ${failure}`);
  };
  // تعديل حقول محددة لمستند موجود فقط، فلا يُنشأ مستند ناقص خطأً
  const patchDoc = async (path, fields) => {
    const mask = Object.keys(fields).map((f) => `updateMask.fieldPaths=${encodeURIComponent(f)}`).join("&");
    const res = await fsFetch(env, await token(), `${path}?${mask}&currentDocument.exists=true`, {
      method: "PATCH",
      body: JSON.stringify({ fields: toFsFields(fields) }),
    });
    if (!res.ok) throw new Error(`firestore-patch-failed ${path}: ${await res.text()}`);
  };

  const filter = (field, op, value) => ({ fieldFilter: { field: { fieldPath: field }, op, value: toFs(value, field) } });
  const isTrue = (field) => filter(field, "EQUAL", true);
  const all = (...filters) => ({ compositeFilter: { op: "AND", filters } });
  const isNull = (field) => ({ unaryFilter: { field: { fieldPath: field }, op: "IS_NULL" } });
  const queryDocs = async (collectionId, where, limit) => {
    const res = await fsFetch(env, await token(), ":runQuery", {
      method: "POST",
      body: JSON.stringify({ structuredQuery: { from: [{ collectionId }], where, ...(limit && { limit }) } }),
    });
    if (!res.ok) throw new Error(`${collectionId}-query-failed: ${res.status}`);
    return (await res.json())
      .filter((r) => r.document)
      .map((r) => ({ id: r.document.name.split("/").pop(), ...docFields(r.document.fields) }));
  };

  return {
    getEvent: (id) => getDoc(`/payment_events/${id}`),
    saveEvent: (id, fields) => createDoc(`payment_events/${id}`, fields),
    markEventProcessed: (id, fields) => patchDoc(`/payment_events/${id}`, { ...fields, processed: true }),
    getCheckout: (id) => getDoc(`/checkouts/${id}`),
    updateCheckout: (id, fields) => patchDoc(`/checkouts/${id}`, fields),
    getOrder: (id) => getDoc(`/orders/${id}`),
    patchOrder: (id, fields) => patchDoc(`/orders/${id}`, fields),
    // الاسترجاع: قفل لكل طلب، وسجل لكل محاولة. لا وصول لهما من المتصفح (القواعد ترفض الافتراضي)
    createRefundLock: (orderId, fields) => createDoc(`refund_locks/${orderId}`, fields),
    getRefundLock: (orderId) => getDoc(`/refund_locks/${orderId}`),
    replaceRefundLock: (orderId, fields) => patchDoc(`/refund_locks/${orderId}`, fields),
    deleteRefundLock: async (orderId) => {
      const res = await fsFetch(env, await token(), `/refund_locks/${orderId}`, { method: "DELETE" });
      if (!res.ok && res.status !== 404) throw new Error(`firestore-delete-failed refund_locks/${orderId}: ${res.status}`);
    },
    logRefund: (fields) => createDoc(`refunds/${newDocId()}`, fields),
    createOrder: async (checkout, pay, now) => {
      const fields = buildNewOrder(checkout.order, now, onlinePaymentFields(checkout, pay));
      const { existing } = await commitOrder(env, await token(), fields, checkout.id);
      return !existing;
    },
    createCheckout: (id, fields) => createDoc(`checkouts/${id}`, fields),
    // المطابقة: مستند لكل يوم، يقرؤه المدير ويكتبه الخادم وحده
    getReconciliation: (day) => getDoc(`/reconciliations/${day}`),
    reviewReconciliation: (day, fields) => patchDoc(`/reconciliations/${day}`, fields),
    saveReconciliation: async (day, fields) => {
      const res = await fsFetch(env, await token(), `/reconciliations/${day}`, {
        method: "PATCH",
        body: JSON.stringify({ fields: toFsFields(fields) }),
      });
      if (!res.ok) throw new Error(`reconciliation-save-failed: ${res.status}`);
    },
    getOrders: async (ids) => [...(await batchGetDocs(env, await token(), "orders", ids)).values()],
    listOrdersCreated: (start, end) =>
      queryDocs("orders", all(filter("createdAt", "GREATER_THAN_OR_EQUAL", start), filter("createdAt", "LESS_THAN", end))),
    // استعلامات الفحص الدوري (PAY-005): كل منها بحقل واحد، فيكفيه الفهرس التلقائي، ولا
    // يقرأ إلا ما يتابعه: طلبات إلكترونية معلّقة، وجلسات دفع لم تنتهِ
    listPendingOrders: () => queryDocs("orders", isTrue("paymentOpen"), 300),
    listOpenCheckouts: () => queryDocs("checkouts", isTrue("open"), 300),
    // تغييرات الموظفين للبوت (D-033): الخادم وحده يكتبها، ولا قاعدة تسمح لمتصفح بقراءتها
    addStaffEvent: (fields) => createDoc(`staff_events/${newDocId()}`, fields),
    listStaffEvents: () => queryDocs("staff_events", filter("announced", "EQUAL", false), 50),
    markStaffEvent: (id) => patchDoc(`/staff_events/${id}`, { announced: true }),
    patchSettings: (fields) => patchDoc("/settings/restaurant", fields),
    // نبض جهاز المطبخ: مستند للخادم وحده
    getPresence: () => getDoc("/presence/kitchen"),
    setPresence: async (fields) => {
      const res = await fsFetch(env, await token(), "/presence/kitchen", { method: "PATCH", body: JSON.stringify({ fields: toFsFields(fields) }) });
      if (!res.ok) throw new Error(`presence-write-failed: ${res.status}`);
    },
    getMenuItems: async (ids) => batchGetDocs(env, await token(), "menu_items", ids),
    setItemsAvailability: async (items) => {
      const res = await fsFetch(env, await token(), ":commit", {
        method: "POST",
        body: JSON.stringify({
          writes: items.map((i) => ({
            update: { name: `${docRoot}/menu_items/${i.id}`, fields: toFsFields({ isAvailable: i.isAvailable }) },
            updateMask: { fieldPaths: ["isAvailable"] },
            currentDocument: { exists: true },
          })),
        }),
      });
      if (!res.ok) throw new Error(`availability-commit-failed: ${await res.text()}`);
    },
    // استردادات ميسر حديثاً، من جلسات الدفع التي لا يحذفها متصفح (البند 3)
    listProviderRefundsSince: (since) => queryDocs("checkouts", filter("providerRefundedAt", "GREATER_THAN_OR_EQUAL", since), 50),
    listOpenCheckoutsOf: (uid) => queryDocs("checkouts", all(filter("customerId", "EQUAL", uid), isTrue("open")), 20),
    // أصناف غير متوفرة لم يُرد عليها: الوقت يُمسح عند الرد
    listWaitingCustomer: (since) => queryDocs("orders", filter("unavailableAt", "GREATER_THAN_OR_EQUAL", since), 50),
    listPreparingOrders: () => queryDocs("orders", filter("status", "IN", ["pending", "confirmed", "preparing"]), 100),
    listRecentCheckouts: (since) => queryDocs("checkouts", filter("createdAt", "GREATER_THAN_OR_EQUAL", since), 300),
    // بوت تيليجرام: إعداده وحالاته للخادم وحده (القواعد ترفض الافتراضي). وما زاد عن حقل
    // واحد هنا مساواة فقط، فلا يحتاج فهرساً مركباً
    getTelegram: () => getDoc("/telegram/config"),
    saveTelegram: async (fields) => {
      const mask = Object.keys(fields).map((f) => `updateMask.fieldPaths=${encodeURIComponent(f)}`).join("&");
      const res = await fsFetch(env, await token(), `/telegram/config?${mask}`, {
        method: "PATCH",
        body: JSON.stringify({ fields: toFsFields(fields) }),
      });
      if (!res.ok) throw new Error(`telegram-save-failed: ${res.status}`);
    },
    knownAlerts: async (keys) => [...(await batchGetDocs(env, await token(), "telegram_alerts", keys)).keys()],
    claimAlert: (key, fields) => createDoc(`telegram_alerts/${key}`, fields),
    releaseAlert: async (key) => {
      const res = await fsFetch(env, await token(), `/telegram_alerts/${key}`, { method: "DELETE" });
      if (!res.ok && res.status !== 404) throw new Error(`telegram-alert-release-failed: ${res.status}`);
    },
    listDueReminders: (now) => queryDocs("telegram_alerts", filter("remindAt", "LESS_THAN_OR_EQUAL", now), 10),
    updateAlert: (key, fields) => patchDoc(`/telegram_alerts/${key}`, fields),
    listAlertsSince: (since) => queryDocs("telegram_alerts", filter("createdAt", "GREATER_THAN_OR_EQUAL", since), 100),
    listOpenAlerts: () => queryDocs("telegram_alerts", isTrue("open"), 100),
    getTickets: async (ids) => [...(await batchGetDocs(env, await token(), "support_tickets", ids)).values()],
    getReconciliations: async (days) => [...(await batchGetDocs(env, await token(), "reconciliations", days)).values()],
    listCheckoutsToAlert: () => queryDocs("checkouts", isTrue("needsAlert"), 10),
    listCancelledPaid: () => queryDocs("orders", all(filter("status", "EQUAL", "cancelled"), filter("paymentStatus", "EQUAL", "paid")), 100),
    listPaidOnline: () => queryDocs("orders", filter("paymentStatus", "EQUAL", "paid")),
    listOrdersUpdatedSince: (since) => queryDocs("orders", filter("updatedAt", "GREATER_THAN_OR_EQUAL", since), 200),
    listOpenTickets: () => queryDocs("support_tickets", filter("status", "EQUAL", "open"), 100),
    listTicketsSince: (since) => queryDocs("support_tickets", filter("createdAt", "GREATER_THAN_OR_EQUAL", since), 50),
    listOpenReconciliations: () => queryDocs("reconciliations", all(filter("status", "EQUAL", "diff"), isNull("reviewedAt")), 5),
    getSettings: async () => (await getDoc("/settings/restaurant")) ?? {},
    // ربط التوصيل (D-050): المفتاح في مستند للخادم وحده (القواعد ترفض الافتراضي)، فلا يقرؤه عميل
    getDeliverySettings: () => getDoc("/integrations/delivery"),
    saveDeliverySettings: async (fields) => {
      const res = await fsFetch(env, await token(), "/integrations/delivery", { method: "PATCH", body: JSON.stringify({ fields: toFsFields(fields) }) });
      if (!res.ok) throw new Error(`delivery-settings-save-failed: ${res.status}`);
    },
    // قفل إرسال الطلب لشركة التوصيل: يُنشأ بشرط عدم الوجود، وقفل منتهٍ (عامل توقف) يُستبدل
    // بشرط أنه لم يتغير منذ قرأناه، فلا يأخذه اثنان معاً
    claimDispatch: async (orderId, now, lockMs) => {
      const path = `delivery_dispatch/${orderId}`;
      const until = new Date(now.getTime() + lockMs);
      if (await createDoc(path, { until })) return true;
      const res = await fsFetch(env, await token(), `/${path}`);
      if (res.status === 404) return createDoc(path, { until });
      if (!res.ok) throw new Error(`dispatch-lock-read-failed: ${res.status}`);
      const doc = await res.json();
      if (new Date(docFields(doc.fields).until ?? 0) > now) return false;
      const commit = await fsFetch(env, await token(), ":commit", {
        method: "POST",
        body: JSON.stringify({ writes: [{ update: { name: `${docRoot}/${path}`, fields: toFsFields({ until }) }, currentDocument: { updateTime: doc.updateTime } }] }),
      });
      if (commit.ok) return true;
      if (/FAILED_PRECONDITION/.test(await commit.text())) return false;
      throw new Error("dispatch-lock-claim-failed");
    },
    releaseDispatch: async (orderId) => {
      const res = await fsFetch(env, await token(), `/delivery_dispatch/${orderId}`, { method: "DELETE" });
      if (!res.ok && res.status !== 404) throw new Error(`dispatch-lock-release-failed: ${res.status}`);
    },
    // حقل واحد لكل استعلام، فيكفيه الفهرس التلقائي
    listDispatchCandidates: () => queryDocs("orders", filter("status", "IN", ["preparing", "ready"]), 50),
    listActiveDeliveries: () => queryDocs("orders", isTrue("delivery.active"), 50),
    getOrderByNumber: async (n) => (await queryDocs("orders", filter("orderNumber", "EQUAL", n), 1))[0] ?? null,
  };
}

// الفحص الدوري للطلبات المعلّقة (D-023). الجدولة في wrangler.toml للتجريبي وحده، والدالة
// نفسها لا تعمل خارج وضع الاختبار
async function runPendingPaymentsCheck(env) {
  try {
    const store = firestoreStore(env, () => getFirestoreAdminToken(env));
    const results = await processPendingPayments({ env, store, moyasar: moyasarClient(env), now: new Date() });
    if (results.length) console.log("pending-payments", JSON.stringify(results));
  } catch (e) {
    console.error("pending-payments-failed", String(e));
  }
}

// ─── بوت تيليجرام (telegram.js) ─────────────────────────────────────────────

// رمز البوت جزء من العنوان، فلا يُكتب العنوان ولا نص الخطأ الخام في السجل
const telegramClient = (env) => async (method, body) => {
  try {
    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json();
    if (data.ok === true) return { ok: true, result: data.result };
    console.error("telegram-failed", method, res.status);
    return { ok: false, error: String(data.description ?? res.status) };
  } catch {
    console.error("telegram-unreachable", method);
    return { ok: false, error: "unreachable" };
  }
};

async function authenticaBalance(env) {
  // النسخة التجريبية برمز ثابت بلا رسائل، فلا رصيد لها
  if (!env.AUTHENTICA_KEY || stagingOtp(env)) return null;
  try {
    const res = await fetch(`${authenticaOrigin(env)}/api/v2/balance`, {
      headers: { "X-Authorization": env.AUTHENTICA_KEY, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    const value = Number((await res.json())?.data?.balance ?? NaN);
    return res.ok && Number.isFinite(value) ? value : null;
  } catch (e) {
    console.error("authentica-balance-failed", String(e).slice(0, 120));
    return null;
  }
}

// قراءات Firestore منذ تجدد الحد اليومي. من خدمة المراقبة في Google، فلا تُحسب من الحد
// نفسه. يحتاج حساب الخادم دور Monitoring Viewer. عند التعذّر يرجع السبب نصاً، أو null
async function firestoreReadsToday(env, now = new Date()) {
  if (env.FIRESTORE_EMULATOR_ORIGIN) return null;
  try {
    const minutes = Math.floor((now.getTime() - quotaDayStart(now).getTime()) / 60_000);
    if (minutes < 1) return 0;
    const token = await getFirestoreAdminToken(env, "https://www.googleapis.com/auth/monitoring.read");
    const params = new URLSearchParams({
      filter: 'metric.type="firestore.googleapis.com/document/read_ops_count"',
      "interval.startTime": new Date(now.getTime() - minutes * 60_000).toISOString(),
      "interval.endTime": now.toISOString(),
      "aggregation.alignmentPeriod": `${minutes * 60}s`,
      "aggregation.perSeriesAligner": "ALIGN_SUM",
      "aggregation.crossSeriesReducer": "REDUCE_SUM",
    });
    const res = await fetch(`https://monitoring.googleapis.com/v3/projects/${env.FIREBASE_PROJECT_ID}/timeSeries?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const why = await res.text();
      console.error("firestore-reads-failed", res.status, why.slice(0, 200));
      return why.includes("SERVICE_DISABLED") ? "disabled" : res.status === 403 ? "denied" : null;
    }
    const points = ((await res.json()).timeSeries ?? []).flatMap((s) => s.points ?? []);
    return points.reduce((sum, p) => sum + Number(p.value?.int64Value ?? p.value?.doubleValue ?? 0), 0);
  } catch (e) {
    console.error("firestore-reads-failed", String(e).slice(0, 120));
    return null;
  }
}

const telegramContext = (env) => ({
  env,
  store: firestoreStore(env, () => getFirestoreAdminToken(env)),
  telegram: telegramClient(env),
  balance: () => authenticaBalance(env),
  reads: () => firestoreReadsToday(env),
  now: new Date(),
});

async function runTelegramAlerts(env, slow) {
  try {
    await runAlerts({ ...telegramContext(env), slow });
  } catch (e) {
    console.error("telegram-alerts-failed", String(e).slice(0, 200));
  }
}

// تيليجرام يعيد إرسال ما لم يُرد عليه بـ 200، فلا يُعاد السؤال نفسه عند خطأ عندنا
async function handleTelegramWebhook(request, env) {
  if (!(await validWebhook(env, request.headers.get("X-Telegram-Bot-Api-Secret-Token")))) {
    return json({ error: "unauthorized" }, 401);
  }
  let update;
  try {
    update = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  try {
    return json({ result: await handleUpdate(update, telegramContext(env)) });
  } catch (e) {
    console.error("telegram-update-failed", String(e).slice(0, 200));
    return json({ result: "error" });
  }
}

async function handleTelegramSettings(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const caller = await verifiedCustomer(request, env);
  if (caller.error) return caller.error;
  try {
    const webhookUrl = `${new URL(request.url).origin}/telegram/webhook`;
    const { status, body: out } = await processTelegramSettings({ profile: caller.staffProfile, body, webhookUrl }, telegramContext(env));
    return json(out, status);
  } catch (e) {
    console.error("telegram-settings-failed", String(e).slice(0, 200));
    return json({ error: "telegram-failed", message: "تعذّر الحفظ، حاول بعد قليل" }, 502);
  }
}

// هوية العميل: قراءة ملفه بتوكنه تجعل Firestore تتحقق من التوقيع (كما في handleCreateOrder)
async function verifiedCustomer(request, env) {
  const idToken = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const uid = idToken ? decodeUid(idToken) : null;
  if (!uid || !/^[\w-]+$/.test(uid)) return { error: json({ error: "unauthenticated" }, 401) };
  const res = await fsFetch(env, idToken, `/users/${uid}`);
  if (res.status === 401 || res.status === 403) return { error: json({ error: "unauthenticated" }, 401) };
  if (res.status === 404) {
    return { error: json({ error: "profile-missing", message: "تعذّر بدء الدفع، أعد تحميل الصفحة وحاول مجدداً" }, 403) };
  }
  if (!res.ok) return { error: json({ error: "profile-read-failed", message: "تعذّر بدء الدفع، حاول مجدداً" }, 502) };
  const profile = docFields((await res.json()).fields);
  const claims = JSON.parse(atob(idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  // حساب الضيف ليس موظفاً أبداً، مهما كُتب في ملفه، كما في قواعد قاعدة البيانات. لأعمال الإدارة
  const staffProfile = claims.firebase?.sign_in_provider === "anonymous" ? null : profile;
  return { uid, profile, staffProfile };
}

const onlineDisabled = () =>
  json({ error: "online-payment-disabled", message: "الدفع الإلكتروني غير متاح حالياً" }, 403);

async function handleCreateCheckout(request, env) {
  if (!onlinePaymentsMode(env)) return onlineDisabled();
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  if (!isOnlineMethod(body?.paymentMethod)) return json({ error: "invalid-payment-method" }, 400);
  const shape = shapeRejection(body);
  if (shape) return shape;

  const caller = await verifiedCustomer(request, env);
  if (caller.error) return caller.error;
  const { uid, profile } = caller;

  try {
    const adminToken = await getFirestoreAdminToken(env);
    const mine = await customerOrders(env, adminToken, uid);
    if (openCount(mine) >= MAX_OPEN_ORDERS) {
      return json({
        error: "too-many-open-orders",
        message: `لديك ${MAX_OPEN_ORDERS} طلبات قيد التنفيذ، اطلب مجدداً بعد استلام أحدها`,
      }, 429);
    }
    const context = await loadOrderContext(env, adminToken, body, uid);
    // خارج مسافة شركة التوصيل يُرفض هنا، قبل أي جلسة دفع
    const priced = await routeChecked(env, adminToken, context.settings, priceOrder({ request: body, ...context, allowOnline: true }));
    const key = await cartKey(priced);
    // دفع ثم أغلق الصفحة فبقيت سلته: يُسأل قبل أن يدفعها مرة ثانية، والقرار له
    const repeat = body.confirmRepeat === true ? null : findRepeatOrder(mine, key, new Date());
    if (repeat) {
      return json({ error: "repeat-paid-order", orderId: repeat, message: "لديك طلب مدفوع بنفس الأصناف" }, 409);
    }
    const now = new Date();
    const store = firestoreStore(env, Promise.resolve(adminToken));
    // دفعة سابقة للسلة نفسها لم يصلنا خبرها بعد (PAY-014)
    const before = await checkOpenAttempts({ uid, key }, { env, store, moyasar: moyasarClient(env), now });
    if (before.orderId && body.confirmRepeat !== true) {
      return json({ error: "repeat-paid-order", orderId: before.orderId, message: "لديك طلب مدفوع بنفس الأصناف" }, 409);
    }
    if (before.waiting && body.confirmWaiting !== true) {
      return json({ error: "payment-in-progress", message: "لديك دفعة قيد التأكيد" }, 409);
    }
    const amountHalalas = toHalalas(priced.total);
    const checkoutId = await signedCheckoutId(newDocId(), env.MOYASAR_WEBHOOK_SECRET);
    await store.createCheckout(checkoutId, {
      customerId: uid,
      method: body.paymentMethod,
      amountHalalas,
      total: priced.total,
      order: { ...priced, cartKey: key, customerId: uid, ...customerContact(profile, uid) },
      state: "initiated",
      open: true,
      createdAt: now,
      updatedAt: now,
    });
    await replaceAttempts(before.attempts.filter((c) => c.id !== before.orderId), checkoutId, { store, now });
    return json({ checkoutId, amountHalalas, total: priced.total, project: env.FIREBASE_PROJECT_ID });
  } catch (e) {
    if (e instanceof OrderRejected) return json({ error: e.code, message: e.message }, e.status);
    console.error("create-checkout-failed", String(e));
    return json({ error: "checkout-failed", message: "تعذّر بدء الدفع، حاول مجدداً" }, 502);
  }
}

// صفحة الدفع تسأل هل صار للجلسة طلب، قبل عرض النموذج (PAY-008). بلا دخول: الصفحة ثابتة،
// والرد رقم الجلسة نفسها فقط
async function handleCheckoutState(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  // رقم بلا توقيع صحيح يُرفض قبل أي قراءة (مراجعة 2026-12-18، البند 4)
  if (!(await checkoutIdSigned(body?.checkoutId, env.MOYASAR_WEBHOOK_SECRET))) {
    return json({ error: "checkout-not-found" }, 404);
  }
  try {
    const store = firestoreStore(env, () => getFirestoreAdminToken(env));
    const { status, body: out } = await processCheckoutState({ checkoutId: body?.checkoutId }, { env, store });
    return json(out, status);
  } catch (e) {
    console.error("checkout-state-failed", String(e));
    return json({ error: "state-failed" }, 502);
  }
}

async function handleCheckoutReturn(request, env) {
  if (!onlinePaymentsMode(env)) return onlineDisabled();
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const caller = await verifiedCustomer(request, env);
  if (caller.error) return caller.error;
  try {
    const store = firestoreStore(env, () => getFirestoreAdminToken(env));
    const { status, body: out } = await processReturn(
      { uid: caller.uid, checkoutId: body?.checkoutId, status: body?.status, paymentId: body?.paymentId },
      { env, store, moyasar: moyasarClient(env) },
    );
    return json(out, status);
  } catch (e) {
    console.error("checkout-return-failed", String(e));
    return json({ error: "return-failed", message: "تعذّر التحقق من الدفع، حدّث الصفحة" }, 502);
  }
}

// واجهة ميسر بالمفتاح السري (يضعه المالك في أسرار Cloudflare، لا يراه أحد). للاسترجاع وحده
function moyasarClient(env) {
  const auth = "Basic " + btoa(env.MOYASAR_SECRET_KEY + ":");
  const call = async (path, init = {}) => {
    let res;
    try {
      // حد أقصى للانتظار: العميل العائد من صفحة الدفع لا ينتظر ميسر بطيئة. بعده النتيجة
      // "غير مؤكدة"، فيكمل المسار السابق، ولا يُعاد استرداد لم يتأكد
      res = await fetch("https://api.moyasar.com/v1" + path, {
        ...init,
        headers: { Authorization: auth, "Content-Type": "application/json" },
        signal: AbortSignal.timeout(8000),
      });
    } catch (e) {
      return { ok: false, definitive: false, error: String(e).slice(0, 200) };
    }
    let body = null;
    try { body = await res.json(); } catch { /* رد بلا JSON */ }
    if (res.ok) return { ok: true, body };
    // 4xx رفض صريح (لم يُنفذ شيء). 5xx غير مؤكد
    return {
      ok: false,
      definitive: res.status >= 400 && res.status < 500,
      error: String(body?.message ?? body?.type ?? res.status).slice(0, 200),
    };
  };
  return {
    getPayment: (id) => call("/payments/" + encodeURIComponent(id)),
    voidPayment: (id) => call("/payments/" + encodeURIComponent(id) + "/void", { method: "POST" }),
    // صفحة من كل الدفعات، الأحدث أولاً (للمطابقة، وللفحص الدوري)
    listPayments: (page) => call("/payments?page=" + encodeURIComponent(page)),
    // الدفعات المرفق بها رقم الجلسة (البيانات المرفقة قابلة للبحث في قائمة الدفعات)
    findPayments: (checkoutId) => call("/payments?metadata%5Bcheckout_id%5D=" + encodeURIComponent(checkoutId)),
    refund: (id, amount) => call("/payments/" + encodeURIComponent(id) + "/refund", {
      method: "POST",
      body: JSON.stringify({ amount }),
    }),
    // التحويلات البنكية وأسطرها، للقراءة فقط
    listSettlements: (page) => call("/settlements?page=" + encodeURIComponent(page)),
    getSettlement: (id) => call("/settlements/" + encodeURIComponent(id)),
    listSettlementLines: (id, page) =>
      call("/settlements/" + encodeURIComponent(id) + "/lines?page=" + encodeURIComponent(page)),
    // رصيد ميسر الذي لم يُحوَّل بعد، والدفعات التي تغيّرت منذ وقت معيّن (بلا وقت: كل الدفعات)
    getBalance: () => call("/balance"),
    listPaymentsUpdatedSince: (since, page) =>
      call("/payments?page=" + encodeURIComponent(page) + (since ? "&updated%5Bgt%5D=" + encodeURIComponent(since) : "")),
  };
}

async function handleReconciliation(request, env) {
  if (!onlinePaymentsMode(env)) return onlineDisabled();
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const caller = await verifiedCustomer(request, env);
  if (caller.error) return caller.error;
  try {
    const store = firestoreStore(env, () => getFirestoreAdminToken(env));
    const { status, body: out } = await processReconciliation(
      { uid: caller.uid, profile: caller.staffProfile, action: body?.action, day: body?.day },
      { env, store, moyasar: moyasarClient(env) },
    );
    return json(out, status);
  } catch (e) {
    console.error("reconciliation-failed", String(e));
    return json({ error: "reconciliation-failed", message: "تعذّرت المطابقة، حاول بعد قليل" }, 502);
  }
}

// صفحة الدفعات (D-047): قراءة فقط
async function handleTransactions(request, env) {
  if (!onlinePaymentsMode(env)) return onlineDisabled();
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const caller = await verifiedCustomer(request, env);
  if (caller.error) return caller.error;
  try {
    const store = firestoreStore(env, () => getFirestoreAdminToken(env));
    const { status, body: out } = await processTransactions(
      { profile: caller.staffProfile, day: body?.day },
      { env, store, moyasar: moyasarClient(env) },
    );
    return json(out, status);
  } catch (e) {
    console.error("transactions-failed", String(e).slice(0, 300));
    return json({ error: "transactions-failed", message: "تعذّر تحميل الدفعات، حاول بعد قليل" }, 502);
  }
}

// صفحة تحويلات ميسر: من أين جاء مبلغ كل تحويل. قراءة فقط
async function handleSettlements(request, env) {
  if (!onlinePaymentsMode(env)) return onlineDisabled();
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const caller = await verifiedCustomer(request, env);
  if (caller.error) return caller.error;
  try {
    const store = firestoreStore(env, () => getFirestoreAdminToken(env));
    const { status, body: out } = await processSettlements(
      { profile: caller.staffProfile, action: body?.action, id: body?.id, page: body?.page },
      { env, store, moyasar: moyasarClient(env) },
    );
    return json(out, status);
  } catch (e) {
    console.error("settlements-failed", String(e).slice(0, 300));
    return json({ error: "settlements-failed", message: "تعذّر تحميل التحويلات، حاول بعد قليل" }, 502);
  }
}

async function runNightlyReconciliation(env) {
  try {
    // التوكن يُطلب عند أول قراءة فقط: الدالة تنتهي فوراً خارج وقتها
    let tokenPromise;
    const lazyToken = { then: (ok, fail) => (tokenPromise ??= getFirestoreAdminToken(env)).then(ok, fail) };
    const doc = await nightlyReconciliation({ env, store: firestoreStore(env, lazyToken), moyasar: moyasarClient(env) });
    if (doc) console.log("reconciliation", doc.day, doc.status, doc.diffsCount);
  } catch (e) {
    console.error("nightly-reconciliation-failed", String(e));
  }
}

// حالة المطعم والصيانة وتوفر الأصناف، باسم المتصل (D-033)
async function handleStaffAction(request, env, process) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const caller = await verifiedCustomer(request, env);
  if (caller.error) return caller.error;
  try {
    const store = firestoreStore(env, () => getFirestoreAdminToken(env));
    // الحقول المطلوبة وحدها من الطلب، والهوية من الخادم دائماً: ما يرسله المتصل لا يحل
    // محل ملفه ولا رقمه (مراجعة 2026-12-18، البند 1)
    const { state, minutes, on, items } = body ?? {};
    const { status, body: out } = await process(
      { state, minutes, on, items, uid: caller.uid, profile: caller.staffProfile }, { store });
    return json(out, status);
  } catch (e) {
    console.error("staff-action-failed", String(e).slice(0, 300));
    return json({ error: "action-failed", message: "تعذّر الحفظ، حاول مجدداً" }, 502);
  }
}

async function handleRefund(request, env, process = processRefund) {
  if (!onlinePaymentsMode(env)) return onlineDisabled();
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const caller = await verifiedCustomer(request, env);
  if (caller.error) return caller.error;
  try {
    const store = firestoreStore(env, () => getFirestoreAdminToken(env));
    const { status, body: out } = await process(
      { uid: caller.uid, profile: caller.staffProfile, orderId: body?.orderId, amount: body?.amount },
      { env, store, moyasar: moyasarClient(env) },
    );
    return json(out, status);
  } catch (e) {
    console.error("refund-failed", String(e));
    return json({ error: "refund-failed", message: "تعذّر الاسترجاع، حدّث الصفحة وتأكد من حالته قبل إعادة المحاولة" }, 502);
  }
}

const MAX_WEBHOOK_BYTES = 64 * 1024;

// ─── ربط التوصيل مع الشروق (delivery.js، D-050) ─────────────────────────────

// ALSHROUQ_POLL = "off" (بيئة التجربة وحدها): لا سؤال دوري عن الحالة، فتأتي من إشعاراتهم فقط.
// بدون المتغير (الإنتاج) السؤال يعمل كما كان
const deliveryContext = (env, store) => {
  const cfg = deliveryConfig(env);
  return { env, store, cfg, client: cfg ? alshrouqClient(cfg) : null, now: new Date(), poll: env.ALSHROUQ_POLL !== "off" };
};

async function handleDeliveryStaff(request, env, process) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const caller = await verifiedCustomer(request, env);
  if (caller.error) return caller.error;
  try {
    const store = firestoreStore(env, () => getFirestoreAdminToken(env));
    const { status, body: out } = await process(
      { profile: caller.staffProfile, body, orderId: body?.orderId, manual: body?.manual }, deliveryContext(env, store));
    return json(out, status);
  } catch (e) {
    console.error("delivery-staff-failed", String(e).slice(0, 200));
    return json({ error: "delivery-failed", message: "تعذّر الاتصال بشركة التوصيل، حاول مجدداً" }, 502);
  }
}

async function handleDeliveryWebhook(request, env) {
  if (Number(request.headers.get("Content-Length") || 0) > MAX_WEBHOOK_BYTES) return json({ error: "too-large" }, 413);
  let event;
  try {
    const text = await request.text();
    if (text.length > MAX_WEBHOOK_BYTES) return json({ error: "too-large" }, 413);
    event = JSON.parse(text);
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  try {
    // التوكن يُطلب عند أول قراءة فقط، أي بعد التحقق من المفتاح
    let tokenPromise;
    const lazyToken = { then: (ok, fail) => (tokenPromise ??= getFirestoreAdminToken(env)).then(ok, fail) };
    const store = firestoreStore(env, lazyToken);
    const { status, body } = await processDeliveryWebhook(
      { authorization: request.headers.get("Authorization"), event }, { env, store, now: new Date() });
    // بيئة التجربة: سطر لكل إشعار، بلا اسم العميل ولا جواله ولا عنوانه
    if (isStagingProvider(env)) {
      console.log("delivery-webhook", JSON.stringify({
        order: event?.client_order_id ?? null, ref: event?.order_id ?? null, status_id: event?.status_id ?? null,
        http: status, changed: body?.changed ?? null, ignored: body?.ignored ?? null,
      }));
    }
    return json(body, status);
  } catch (e) {
    console.error("delivery-webhook-failed", String(e).slice(0, 200));
    return json({ error: "internal" }, 500);
  }
}

// تتبع المندوب لصفحة العميل. الطلب يُقرأ بتوكن العميل نفسه، فالقواعد هي من تقرر أنه طلبه.
// ذاكرة ثوانٍ في العامل (Cache API لا يعمل على workers.dev) تمنع تضاعف أسئلتنا لهم
const TRACK_TTL_MS = 12_000;
const trackMemo = new Map();
const trackCache = {
  get: async (ref) => {
    const hit = trackMemo.get(ref);
    return hit && Date.now() - hit.at < TRACK_TTL_MS ? hit.live : undefined;
  },
  put: async (ref, live) => {
    if (trackMemo.size > 500) trackMemo.clear();
    trackMemo.set(ref, { at: Date.now(), live });
  },
};

async function handleDeliveryTrack(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const orderId = body?.orderId;
  if (typeof orderId !== "string" || !/^[\w-]{1,128}$/.test(orderId)) return json({ error: "invalid-body" }, 400);
  const idToken = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!idToken) return json({ error: "unauthenticated" }, 401);
  try {
    const res = await fsFetch(env, idToken, `/orders/${orderId}`);
    if (res.status === 401) return json({ error: "unauthenticated" }, 401);
    if (!res.ok) return json({ error: "order-not-found" }, 404);
    const order = docFields((await res.json()).fields);
    const cfg = deliveryConfig(env);
    const view = await processDeliveryTrack(order, {
      client: cfg ? alshrouqClient(cfg) : null,
      cache: trackCache,
      etaUnit: env.ALSHROUQ_ETA_UNIT,
      now: new Date(),
    });
    return json(view);
  } catch (e) {
    console.error("delivery-track-failed", String(e).slice(0, 200));
    return json({ active: false });
  }
}

// ─── نطاق التوصيل بالطريق (وضع شركة التوصيل) ───────────────────────────────
// ذاكرة 10 دقائق لكل موقع في نسخة العامل، فلا يتكرر سؤالهم عن الموقع نفسه
const coverageCache = memoCache(COVERAGE_TTL_MS);
const coverageContext = (env, store, settings) => {
  const cfg = deliveryConfig(env);
  return { store, settings, client: cfg ? alshrouqClient(cfg) : null, cache: coverageCache, maxKm: coverageMaxKm(env) };
};

// طلب التوصيل: ما بعد المسافة المسموحة بالطريق يُرفض قبل الحفظ وقبل أي دفع، والمغطى تُحفظ
// مسافته ورسومهم للموظفين. تعذّر سؤالهم لا يوقف الطلب
async function routeChecked(env, adminToken, settings, priced) {
  if (priced.orderType !== "delivery") return priced;
  const store = firestoreStore(env, Promise.resolve(adminToken));
  const out = await checkCoverage({ lat: priced.deliveryLat, lng: priced.deliveryLng }, coverageContext(env, store, settings));
  if (out.unknown) console.warn("delivery-coverage-unknown", out.reason);
  return withRoute(priced, out, new Date());
}

// العميل عند تأكيد موقعه على الخريطة. أي خطأ هنا يعني «مغطى»، والفحص الحاسم عند إرسال الطلب
async function handleDeliveryCoverage(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  if (!validLocation(body?.lat, body?.lng)) return json({ error: "invalid-location" }, 400);
  const idToken = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const uid = idToken ? decodeUid(idToken) : null;
  if (!uid || !/^[\w-]+$/.test(uid)) return json({ error: "unauthenticated" }, 401);
  try {
    // قراءة ملفه بتوكنه تجعل Firestore تتحقق من التوقيع، كما في إنشاء الطلب
    const profileRes = await fsFetch(env, idToken, `/users/${uid}`);
    if (profileRes.status === 401 || profileRes.status === 403) return json({ error: "unauthenticated" }, 401);
    if (!profileRes.ok && profileRes.status !== 404) return json({ covered: true, unknown: true });
    const store = firestoreStore(env, () => getFirestoreAdminToken(env));
    const { status, body: out } = await processCoverage(body, coverageContext(env, store, null));
    return json(out, status);
  } catch (e) {
    console.error("delivery-coverage-failed", String(e).slice(0, 200));
    return json({ covered: true, unknown: true });
  }
}

// كل دقيقة، ولا يقرأ شيئاً قبل إعداد الربط (رقم الفرع والمفتاح) لهذا الخادم
async function runDeliveryScheduled(env) {
  if (!deliveryConfig(env)) return;
  try {
    const store = firestoreStore(env, () => getFirestoreAdminToken(env));
    const results = await runDeliveryCheck(deliveryContext(env, store));
    if (results.length) console.log("delivery-check", JSON.stringify(results));
  } catch (e) {
    console.error("delivery-check-failed", String(e).slice(0, 200));
  }
}

async function handleMoyasarWebhook(request, env) {
  if (Number(request.headers.get("Content-Length") || 0) > MAX_WEBHOOK_BYTES) {
    return json({ error: "too-large" }, 413);
  }
  let event;
  try {
    const text = await request.text();
    if (text.length > MAX_WEBHOOK_BYTES) return json({ error: "too-large" }, 413);
    event = JSON.parse(text);
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  try {
    // التوكن يُطلب عند أول قراءة فقط، أي بعد التحقق من السر
    let tokenPromise;
    const lazyToken = { then: (ok, fail) => (tokenPromise ??= getFirestoreAdminToken(env)).then(ok, fail) };
    const store = firestoreStore(env, lazyToken);
    const { status, body } = await processWebhook(event, { env, store });
    return json(body, status);
  } catch (e) {
    // 500 لتعيد ميسر الإرسال (حتى 5 مرات)؛ المعالجة آمنة للتكرار
    console.error("moyasar-webhook-failed", String(e));
    return json({ error: "internal" }, 500);
  }
}

async function handleAcknowledgeUnavailable(request, env) {
  const authHeader = request.headers.get("Authorization") || "";
  const idToken = authHeader.replace(/^Bearer\s+/i, "").trim();
  const uid = idToken ? decodeUid(idToken) : null;
  if (!uid) return json({ error: "unauthenticated" }, 401);

  let orderId, itemIds;
  try {
    ({ orderId, itemIds } = await request.json());
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  if (typeof orderId !== "string" || !/^[\w-]+$/.test(orderId)) {
    return json({ error: "orderId-required" }, 400);
  }

  const failure = { error: "update-failed", message: "تعذّر تحديث الطلب، حاول مجدداً" };
  try {
    // القراءة بتوكن المتصل تتحقق من صحته، ثم نتأكد أن الطلب طلبه هو، أو أنه موظف اتصل بالعميل
    const orderRes = await fsFetch(env, idToken, `/orders/${orderId}`);
    if (!orderRes.ok) return json({ error: "order-not-found-or-forbidden", message: failure.message }, 403);
    const doc = await orderRes.json();
    const order = docFields(doc.fields);
    const byCustomer = order.customerId === uid;
    if (!byCustomer) {
      const caller = await verifiedCustomer(request, env);
      if (caller.error || !canAnswerForCustomer(caller.staffProfile)) {
        return json({ error: "order-not-found-or-forbidden", message: failure.message }, 403);
      }
    }

    const changes = removeUnavailableItems(order);
    if (!changes) return json({ ok: true, alreadyDone: true });
    // الموافقة على ما رآه العميل أو ما قيل له فقط. النسخ الأقدم من التطبيق لا ترسل القائمة
    const same = (ids) => JSON.stringify([...new Set(ids)].sort());
    if (itemIds !== undefined && (!Array.isArray(itemIds) || same(itemIds) !== same(order.unavailableItemIds))) {
      return json({ error: "items-changed", message: "تغيّرت الأصناف غير المتوفرة، راجعها من جديد" }, 409);
    }

    const fields = { ...changes, unavailableAnsweredBy: byCustomer ? "customer" : uid, updatedAt: new Date() };
    const adminToken = await getFirestoreAdminToken(env);
    // بشرط أن الطلب لم يتغير منذ قراءته، فلا يُكتب رد على قائمة أُلغيت في اللحظة نفسها
    const patchRes = await fsFetch(env, adminToken, ":commit", {
      method: "POST",
      body: JSON.stringify({
        writes: [{
          update: { name: doc.name, fields: toFsFields(fields) },
          updateMask: { fieldPaths: Object.keys(fields) },
          currentDocument: { updateTime: doc.updateTime },
        }],
      }),
    });
    if (!patchRes.ok) {
      console.error("ack-unavailable-patch-failed", await patchRes.text());
      return json(failure, 502);
    }
    return json({ ok: true, subtotal: changes.subtotal, total: changes.total });
  } catch (e) {
    if (e instanceof OrderRejected) return json({ error: e.code, message: e.message }, e.status);
    console.error("ack-unavailable-failed", String(e));
    return json(failure, 502);
  }
}

// المطبخ يوقف/يشغّل خياراً واحداً نفد — عبر الخادم، لأن السماح له بكتابة حقل
// optionGroups كاملاً في القواعد يتيح له تغيير الأسعار أيضاً
async function handleOptionAvailability(request, env) {
  const authHeader = request.headers.get("Authorization") || "";
  const idToken = authHeader.replace(/^Bearer\s+/i, "").trim();
  const uid = idToken ? decodeUid(idToken) : null;
  if (!uid || !/^[\w-]+$/.test(uid)) return json({ error: "unauthenticated" }, 401);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const { itemId, groupId, optionId, isAvailable } = body;
  const validIds = [itemId, groupId, optionId].every((v) => typeof v === "string" && v.length > 0);
  if (!validIds || !/^[\w-]+$/.test(itemId) || typeof isAvailable !== "boolean") {
    return json({ error: "invalid-body", message: "طلب غير صحيح" }, 400);
  }

  const failure = { error: "update-failed", message: "تعذّر تحديث الخيار، حاول مجدداً" };
  try {
    // قراءة الملف بتوكن المتصل تتحقق من صحته. الحساب المجهول ليس موظفاً مهما كان دوره
    const profileRes = await fsFetch(env, idToken, `/users/${uid}`);
    if (!profileRes.ok) return json({ error: "permission-denied", message: "لا تملك صلاحية هذا الإجراء" }, 403);
    const profile = await profileRes.json();
    const role = profile.fields?.role?.stringValue;
    const claims = JSON.parse(atob(idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    const isGuest = claims.firebase?.sign_in_provider === "anonymous";
    if (isGuest || (role !== "kitchen" && role !== "admin")) {
      return json({ error: "permission-denied", message: "لا تملك صلاحية هذا الإجراء" }, 403);
    }

    const adminToken = await getFirestoreAdminToken(env);
    const itemRes = await fsFetch(env, adminToken, `/menu_items/${itemId}`);
    if (!itemRes.ok) return json({ error: "item-not-found", message: "لم يُعثر على هذا الصنف، حدّث الصفحة" }, 404);
    const doc = await itemRes.json();

    const before = optionState(doc.fields?.optionGroups, groupId, optionId);
    const optionGroups = setOptionAvailability(doc.fields?.optionGroups, groupId, optionId, isAvailable);
    const precondition = `currentDocument.updateTime=${encodeURIComponent(doc.updateTime)}`;
    const patchRes = await fsFetch(
      env,
      adminToken,
      `/menu_items/${itemId}?updateMask.fieldPaths=optionGroups&${precondition}`,
      { method: "PATCH", body: JSON.stringify({ fields: { optionGroups } }) }
    );
    if (!patchRes.ok) {
      console.error("option-availability-patch-failed", await patchRes.text());
      return json(failure, 502);
    }
    // إيقاف خيار كان متوفراً يصل البوت باسم من أوقفه، مع إيقاف الأصناف (D-042). تعذّر
    // التسجيل لا يُفشل الإيقاف نفسه
    if (!isAvailable && before?.isAvailable) {
      const itemName = String(doc.fields?.name?.stringValue ?? "").trim() || itemId;
      try {
        await firestoreStore(env, () => adminToken).addStaffEvent({
          type: "items", names: [`${before.name} (${itemName})`], by: uid,
          byName: staffName(docFields(profile.fields ?? {})), at: new Date(), announced: false,
        });
      } catch (e) {
        console.error("option-stop-event-failed", String(e).slice(0, 200));
      }
    }
    return json({ ok: true });
  } catch (e) {
    if (e instanceof OrderRejected) return json({ error: e.code, message: e.message }, e.status);
    console.error("option-availability-failed", String(e));
    return json(failure, 502);
  }
}

// المدير يعيّن كلمة مرور جديدة لموظف نسيها — يتطلب صلاحية حساب الخدمة، فلا يمكن من
// المتصفح. بعدها تُبطَل جلسات الموظف المفتوحة حتى يدخل بالكلمة الجديدة.
async function handleResetStaffPassword(request, env) {
  const authHeader = request.headers.get("Authorization") || "";
  const idToken = authHeader.replace(/^Bearer\s+/i, "").trim();
  const uid = idToken ? decodeUid(idToken) : null;
  if (!uid || !/^[\w-]+$/.test(uid)) return json({ error: "unauthenticated" }, 401);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const { userId, newPassword } = body;
  if (typeof userId !== "string" || !/^[\w-]+$/.test(userId)) {
    return json({ error: "invalid-body", message: "طلب غير صحيح" }, 400);
  }
  if (typeof newPassword !== "string" || newPassword.length < 6 || newPassword.length > 128) {
    return json({ error: "weak-password", message: "كلمة المرور يجب أن تكون 6 أحرف على الأقل" }, 400);
  }

  const denied = { error: "permission-denied", message: "لا تملك صلاحية تغيير كلمة مرور هذا الموظف" };
  const failure = { error: "reset-failed", message: "تعذّر تغيير كلمة المرور، حاول مجدداً" };
  try {
    // قراءة ملف المتصل بتوكنه تتحقق من صحته
    const callerRes = await fsFetch(env, idToken, `/users/${uid}`);
    if (!callerRes.ok) return json(denied, 403);
    const caller = docFields((await callerRes.json()).fields);

    const adminToken = await getFirestoreAdminToken(env);
    const targetRes = await fsFetch(env, adminToken, `/users/${userId}`);
    if (!targetRes.ok) return json({ error: "user-not-found", message: "لم يُعثر على هذا الموظف" }, 404);
    const target = docFields((await targetRes.json()).fields);

    const claims = JSON.parse(atob(idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    const allowed = canResetStaffPassword({
      caller,
      target,
      isAnonymous: claims.firebase?.sign_in_provider === "anonymous",
      isSelf: uid === userId,
    });
    if (!allowed) return json(denied, 403);

    const authToken = await getFirestoreAdminToken(env, "https://www.googleapis.com/auth/identitytoolkit");
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts:update`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${authToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          localId: userId,
          password: newPassword,
          validSince: String(Math.floor(Date.now() / 1000)),
        }),
      }
    );
    if (!res.ok) {
      console.error("reset-password-failed", res.status, await res.text());
      return json(failure, 502);
    }
    return json({ ok: true });
  } catch (e) {
    console.error("reset-password-error", String(e));
    return json(failure, 502);
  }
}

// هوية المتصل بعد تحقق Firestore من توكنه، أو null إن كان غير صالح
async function readCaller(request, env) {
  const authHeader = request.headers.get("Authorization") || "";
  const idToken = authHeader.replace(/^Bearer\s+/i, "").trim();
  const uid = idToken ? decodeUid(idToken) : null;
  if (!uid || !/^[\w-]+$/.test(uid)) return null;
  const res = await fsFetch(env, idToken, `/users/${uid}`);
  if (!res.ok) return null;
  const claims = JSON.parse(atob(idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  return {
    uid,
    profile: docFields((await res.json()).fields),
    isAnonymous: claims.firebase?.sign_in_provider === "anonymous",
  };
}

const AUTH_SCOPE = "https://www.googleapis.com/auth/identitytoolkit";
const authApi = (env, action) =>
  `https://identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts:${action}`;

async function authAdminCall(env, token, action, body) {
  return fetch(authApi(env, action), {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// حذف مستخدم: حساب الدخول مع ملفه، حتى يصير رقمه متاحاً لإضافته من جديد
async function handleDeleteUser(request, env) {
  const denied = { error: "permission-denied", message: "لا تملك صلاحية حذف هذا المستخدم" };
  const failure = { error: "delete-failed", message: "تعذّر حذف المستخدم، حاول مجدداً" };
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const { userId } = body;
  if (typeof userId !== "string" || !/^[\w-]+$/.test(userId)) {
    return json({ error: "invalid-body", message: "طلب غير صحيح" }, 400);
  }
  try {
    const caller = await readCaller(request, env);
    if (!caller) return json(denied, 403);

    const adminToken = await getFirestoreAdminToken(env);
    const targetRes = await fsFetch(env, adminToken, `/users/${userId}`);
    if (!targetRes.ok) return json({ error: "user-not-found", message: "لم يُعثر على هذا المستخدم" }, 404);
    const target = docFields((await targetRes.json()).fields);

    const allowed = canDeleteUser({
      caller: caller.profile,
      target,
      isAnonymous: caller.isAnonymous,
      isSelf: caller.uid === userId,
    });
    if (!allowed) return json(denied, 403);

    const authToken = await getFirestoreAdminToken(env, AUTH_SCOPE);
    const authRes = await authAdminCall(env, authToken, "delete", { localId: userId });
    // حساب دخول محذوف من قبل لا يمنع إكمال حذف الملف
    if (!authRes.ok) {
      const detail = await authRes.text();
      if (!detail.includes("USER_NOT_FOUND")) {
        console.error("delete-user-auth-failed", authRes.status, detail);
        return json(failure, 502);
      }
    }
    const docRes = await fsFetch(env, adminToken, `/users/${userId}`, { method: "DELETE" });
    if (!docRes.ok) {
      console.error("delete-user-doc-failed", docRes.status, await docRes.text());
      return json(failure, 502);
    }
    return json({ ok: true });
  } catch (e) {
    console.error("delete-user-error", String(e));
    return json(failure, 502);
  }
}

// رقم محجوز بحساب دخول بلا ملف، من موظف حُذف قبل حذف الحسابات مع ملفاتها: يُعاد
// استخدامه للموظف الجديد بكلمة المرور الجديدة. رقم موظف موجود فعلاً يبقى مرفوضاً.
async function handleReclaimStaffAccount(request, env) {
  const denied = { error: "permission-denied", message: "لا تملك صلاحية إضافة موظفين" };
  const inUse = { error: "phone-in-use", message: "يوجد موظف مسجّل بهذا الرقم مسبقاً" };
  const failure = { error: "reclaim-failed", message: "تعذّرت إضافة الموظف، حاول مجدداً" };
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const { phone, name, role, password } = body;
  const valid =
    typeof phone === "string" && /^[+\d]{7,20}$/.test(phone) &&
    typeof name === "string" && name.trim().length > 0 && name.length <= 100 &&
    typeof password === "string" && password.length >= 6 && password.length <= 128;
  if (!valid) return json({ error: "invalid-body", message: "بيانات الموظف غير صحيحة" }, 400);

  try {
    const caller = await readCaller(request, env);
    if (!caller) return json(denied, 403);
    const allowed = canReclaimStaffAccount({
      caller: caller.profile,
      isAnonymous: caller.isAnonymous,
      role,
      phone,
    });
    if (!allowed) return json(denied, 403);

    const authToken = await getFirestoreAdminToken(env, AUTH_SCOPE);
    const lookup = await authAdminCall(env, authToken, "lookup", { email: [`${phone}@meals.local`] });
    if (!lookup.ok) {
      console.error("reclaim-lookup-failed", lookup.status, await lookup.text());
      return json(failure, 502);
    }
    const uid = (await lookup.json()).users?.[0]?.localId;
    if (!uid) return json(failure, 404);

    const adminToken = await getFirestoreAdminToken(env);
    const existing = await fsFetch(env, adminToken, `/users/${uid}`);
    if (existing.ok) return json(inUse, 409);
    if (existing.status !== 404) return json(failure, 502);

    const update = await authAdminCall(env, authToken, "update", {
      localId: uid,
      password,
      disableUser: false,
      validSince: String(Math.floor(Date.now() / 1000)),
    });
    if (!update.ok) {
      console.error("reclaim-update-failed", update.status, await update.text());
      return json(failure, 502);
    }

    const doc = await fsFetch(
      env,
      adminToken,
      `/users/${uid}?currentDocument.exists=false`,
      {
        method: "PATCH",
        body: JSON.stringify({
          fields: toFsFields({
            phone,
            name: name.trim(),
            role,
            createdAt: new Date(),
            fcmToken: null,
            isAvailable: true,
            vehicleType: null,
            savedLat: null,
            savedLng: null,
            savedAddress: null,
            extraRoles: [],
            systemRole: "none",
            permissions: newStaffPermissions(caller.profile, role),
          }),
        }),
      }
    );
    if (!doc.ok) {
      console.error("reclaim-doc-failed", doc.status, await doc.text());
      return json(failure, 502);
    }
    return json({ ok: true, uid });
  } catch (e) {
    console.error("reclaim-error", String(e));
    return json(failure, 502);
  }
}

// ─── أرقام الجوال ────────────────────────────────────────────────────────────
// مطابقة لـ AuthenticaService.normalizePhone: الصيغة الدولية التي يُرسَل لها الرمز
function normalizePhone(phone) {
  const p = phone.replace(/[\s\-()]/g, "");
  if (p.startsWith("05") && p.length === 10) return `+966${p.slice(1)}`;
  if (p.startsWith("5") && p.length === 9) return `+966${p}`;
  if (p.startsWith("00966")) return `+${p.slice(2)}`;
  if (p.startsWith("966")) return `+${p}`;
  return p;
}

// الصيغة المحلية المعروضة للمطعم (05XXXXXXXX) لأي رقم سعودي
function localPhone(e164) {
  return e164.startsWith("+9665") && e164.length === 13 ? `0${e164.slice(4)}` : e164;
}

// حساب الموظف محفوظ بالرقم كما كتبه الأدمن عند إنشائه، فنبحث بكل صيغه
function phoneVariants(phone) {
  const raw = phone.replace(/[\s\-()]/g, "");
  const e164 = normalizePhone(raw);
  const set = new Set([raw, e164]);
  if (e164.startsWith("+966")) {
    const national = e164.slice(4);
    set.add(`0${national}`).add(national).add(`966${national}`).add(`00966${national}`);
  }
  return [...set];
}

async function findStaffByPhone(env, phone) {
  const authToken = await getFirestoreAdminToken(env, AUTH_SCOPE);
  const lookup = await authAdminCall(env, authToken, "lookup", {
    email: phoneVariants(phone).map((p) => `${p}@meals.local`),
  });
  if (!lookup.ok) return { error: "user-not-found" };
  const uid = (await lookup.json()).users?.[0]?.localId;
  if (!uid) return { error: "user-not-found" };

  const adminToken = await getFirestoreAdminToken(env);
  const profileRes = await fsFetch(env, adminToken, `/users/${uid}`);
  if (!profileRes.ok) return { error: "user-not-found" };
  const profile = docFields((await profileRes.json()).fields);
  if (profile.role === "customer") return { error: "not-a-staff-member" };
  return { uid, authToken };
}

const STAFF_LOOKUP_ERRORS = {
  "user-not-found": [{ error: "user-not-found", message: "الرقم غير مسجّل في النظام" }, 404],
  "not-a-staff-member": [{ error: "not-a-staff-member", message: "هذا الرقم ليس حساب موظف" }, 403],
};

// رفض Authentica لمفتاحنا ليس خطأ من المستخدم، فلا يُعدّ عليه
const OTP_SERVICE_AUTH_FAILED = "otp-service-auth-failed";

// e164 الرقم الموحد بعد التحقق منه، لا ما أرسله المتصل
async function verifyOtpServerSide(env, e164, otp) {
  const res = await authenticaFetch(env, "/api/v2/verify-otp", {
    method: "POST",
    headers: {
      "X-Authorization": env.AUTHENTICA_KEY,
      "Accept": "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ phone: e164, otp: otp.trim() }),
  });
  if (res.status === 401) throw new Error(OTP_SERVICE_AUTH_FAILED);
  const data = await res.json().catch(() => ({}));
  return data.status === true;
}

// عدّادات حدود الرمز في Firestore (otp-guard.js). مجموعة للخادم وحده: لا قاعدة لها في
// firestore.rules، فيرفضها أي متصفح. كل كتابة مشروطة بنسخة المستند التي قُرئت
const OTP_GUARD = "otp_guard";

function otpGuardStore(env) {
  const root = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  const name = (id) => `${root}/${OTP_GUARD}/${id}`;
  let pending = null;
  const token = () => (pending ??= getFirestoreAdminToken(env));
  return {
    async read(ids) {
      const res = await fsFetch(env, await token(), ":batchGet", {
        method: "POST",
        body: JSON.stringify({ documents: ids.map(name) }),
      });
      if (!res.ok) throw new Error(`otp-guard-read-failed: ${res.status}`);
      const found = new Map();
      for (const row of await res.json()) {
        if (!row.found) continue;
        found.set(row.found.name.split("/").pop(), { data: docFields(row.found.fields), version: row.found.updateTime });
      }
      return found;
    },
    // false: تغيّر مستند بعد قراءته، فيُعاد القرار. وأي خطأ آخر يرفض الطلب
    async commit(list) {
      const writes = list.map(({ id, data, version }) => {
        const currentDocument = version ? { updateTime: version } : { exists: false };
        return data === null
          ? { delete: name(id), currentDocument }
          : { update: { name: name(id), fields: toFsFields(data) }, currentDocument };
      });
      const res = await fsFetch(env, await token(), ":commit", { method: "POST", body: JSON.stringify({ writes }) });
      if (res.ok) return true;
      const failure = await res.text();
      if (res.status === 409 || /FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED/.test(failure)) return false;
      throw new Error(`otp-guard-commit-failed: ${res.status}`);
    },
  };
}

// عمل بعد الرد إن أمكن، وإلا (الاختبارات) ينتظره الرد
async function inBackground(ctx, promise) {
  if (ctx?.waitUntil) ctx.waitUntil(promise);
  else await promise;
}

const callerIp = (request) => request.headers.get("CF-Connecting-IP");

// كل تحقق من رمز يمر من هنا (SEC-001): تُحجز المحاولة كأنها خاطئة قبل سؤال Authentica، فلا
// تصله أكثر من حدها مهما تزامنت الطلبات، وتُمسح عند صحة الرمز. تعذّر العدّاد يرفض بلا سؤال.
// النتيجة: { ok } أو { locked, retryAfter } أو { unavailable } أو { serviceAuthFailed }
async function verifyOtpLimited(request, env, e164, otp) {
  const store = otpGuardStore(env);
  const ids = guardIds.verify(e164, callerIp(request));
  let hold;
  try {
    hold = await atomicUpdate(store, ids, (records) => reserveVerify(records, Date.now()));
  } catch (e) {
    console.error("otp-guard-failed", String(e).slice(0, 200));
    return { unavailable: true };
  }
  if (hold.locked) return { locked: true, retryAfter: hold.retryAfter };

  let ok;
  try {
    ok = await verifyOtpServerSide(env, e164, otp);
  } catch (e) {
    if (e?.message !== OTP_SERVICE_AUTH_FAILED) {
      // المحاولة تبقى محسوبة: لا يُعاد ما لم يتأكد أنه ليس من المستخدم
      console.error("otp-verify-unreachable", String(e).slice(0, 200));
      return { unavailable: true };
    }
    await atomicUpdate(store, ids, (records) => refundVerify(records, hold.reserved, Date.now()))
      .catch((err) => console.error("otp-guard-refund-failed", String(err).slice(0, 200)));
    return { serviceAuthFailed: true };
  }
  if (ok) {
    await atomicUpdate(store, ids, (records) => releaseVerify(records, hold.reserved, Date.now()))
      .catch((err) => console.error("otp-guard-release-failed", String(err).slice(0, 200)));
    return { ok: true };
  }
  return hold.lockAfter ? { ok: false, locked: true, retryAfter: hold.lockAfter } : { ok: false };
}

const otpLockedResponse = (retryAfter) =>
  json({ error: "otp-locked", retryAfter, message: otpLockedMessage(retryAfter) }, 429);

const OTP_UNAVAILABLE = "تعذّر التحقق الآن، حاول بعد قليل";

// رد التحقق غير الناجح، واحد لكل المسارات
function otpCheckFailure(check) {
  if (check.locked) return otpLockedResponse(check.retryAfter);
  if (check.serviceAuthFailed) return json({ error: OTP_SERVICE_AUTH_FAILED, message: OTP_UNAVAILABLE }, 503);
  if (check.unavailable) return json({ error: "otp-unavailable", message: OTP_UNAVAILABLE }, 503);
  return json({ error: "otp-invalid", message: "رمز التحقق غير صحيح" }, 401);
}

// الرقم كما يصل في الطلب: مطلوب، ويُقبل الجوال السعودي وحده بصيغته الموحدة
function parseOtpPhone(phone) {
  if (typeof phone !== "string" || phone.trim().length < 7) return { missing: true };
  const e164 = normalizePhone(phone.trim());
  return isSaudiMobile(e164) ? { e164 } : { invalid: true };
}

const invalidPhone = () => json({ error: "invalid-phone", message: "رقم جوال غير صحيح" }, 400);

// كانت النسخ القديمة من التطبيق تسأل هنا هل الرقم لموظف قبل الإرسال. الإجابة الآن واحدة لأي رقم،
// فلا تكشف أرقام الموظفين (SEC-008). التطبيق الحالي يستخدم /staff/otp/send
async function handleCheckStaffPhone() {
  return json({ ok: true });
}

// ─── دخول العميل برقم جواله ──────────────────────────────────────────────────
// يتحقق الخادم من الرمز ثم يُصدر Custom Token بمعرّف ثابت لكل رقم، فيكون للعميل
// الحساب نفسه وطلباته نفسها في أي جهاز
async function handleCustomerLoginOtp(request, env) {
  let phone, otp, idToken;
  try {
    ({ phone, otp, idToken } = await request.json());
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const parsed = parseOtpPhone(phone);
  if (parsed.missing) {
    return json({ error: "invalid-body", message: "رقم الجوال مطلوب" }, 400);
  }
  if (typeof otp !== "string" || otp.trim().length < 4) {
    return json({ error: "invalid-body", message: "رمز التحقق مطلوب" }, 400);
  }
  if (!otpConfigured(env)) return json({ error: "otp-not-configured" }, 503);

  if (parsed.invalid) return invalidPhone();
  const { e164 } = parsed;
  const check = await verifyOtpLimited(request, env, e164, otp);
  if (!check.ok) return otpCheckFailure(check);

  const uid = `c_${e164.slice(1)}`;
  const display = localPhone(e164);
  const adminToken = await getFirestoreAdminToken(env);

  // ملف العميل يُنشأ هنا إن لم يوجد، برقمه الموثَّق
  const nowIso = new Date().toISOString();
  const create = await fsFetch(env, adminToken, `/users/${uid}?currentDocument.exists=false`, {
    method: "PATCH",
    body: JSON.stringify({
      fields: {
        phone: { stringValue: display },
        name: { stringValue: display },
        role: { stringValue: "customer" },
        createdAt: { timestampValue: nowIso },
      },
    }),
  });
  if (!create.ok && create.status !== 400 && create.status !== 409) {
    console.error("customer-profile-create-failed", create.status, await create.text());
    return json({ error: "login-failed", message: "تعذّر تسجيل الدخول، حاول مجدداً" }, 502);
  }

  // طلبات جلسة الضيف القديمة على هذا الجهاز تنتقل لحساب الرقم، بشرط أن تكون الجلسة
  // صحيحة (Firestore تتحقق من توقيع التوكن عند قراءة الملف به) وبالرقم نفسه
  if (typeof idToken === "string" && idToken) {
    await migrateGuestOrders(env, adminToken, idToken, e164, uid).catch((e) =>
      console.error("guest-orders-migration-failed", String(e))
    );
  }

  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON);
  const now = Math.floor(Date.now() / 1000);
  const customToken = await signServiceJwt(sa, {
    iss: sa.client_email,
    sub: sa.client_email,
    aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit",
    iat: now,
    exp: now + 3600,
    uid,
  });
  return json({ ok: true, customToken });
}

async function migrateGuestOrders(env, adminToken, idToken, e164, newUid) {
  const oldUid = decodeUid(idToken);
  if (!oldUid || oldUid === newUid || !/^[\w-]+$/.test(oldUid)) return;

  const profileRes = await fsFetch(env, idToken, `/users/${oldUid}`);
  if (!profileRes.ok) return;
  const oldPhone = docFields((await profileRes.json()).fields).phone;
  if (typeof oldPhone !== "string" || normalizePhone(oldPhone) !== e164) return;

  const q = await fsFetch(env, adminToken, ":runQuery", {
    method: "POST",
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "orders" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "customerId" },
            op: "EQUAL",
            value: { stringValue: oldUid },
          },
        },
      },
    }),
  });
  if (!q.ok) throw new Error(`orders-query-failed: ${await q.text()}`);
  const rows = await q.json();
  for (const row of rows) {
    const name = row?.document?.name;
    if (!name) continue;
    await patchOrder(env, name.split("/").pop(), { customerId: newUid }, adminToken);
  }
}

// استعادة كلمة مرور الموظف على خطوتين، بلا جلسة Firebase:
// 1) /staff/verify-reset-otp يتحقق من الرمز مرة واحدة (بعدّاد الأخطاء والقفل)، ويعطي تصريحاً
//    لمرة واحدة صالحاً 10 دقائق، فلا تُطلب كلمة مرور جديدة قبل صحة الرمز.
// 2) /staff/reset-password-otp يغيّر كلمة المرور بالتصريح. ويقبل الرمز مباشرة للنسخ القديمة من التطبيق.
const RESET_TOKEN_TTL = 600;

async function handleVerifyResetOtp(request, env) {
  let phone, otp;
  try {
    ({ phone, otp } = await request.json());
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const parsed = parseOtpPhone(phone);
  if (parsed.missing) {
    return json({ error: "invalid-body", message: "رقم الجوال مطلوب" }, 400);
  }
  if (typeof otp !== "string" || otp.trim().length < 4) {
    return json({ error: "invalid-body", message: "رمز التحقق مطلوب" }, 400);
  }
  if (!otpConfigured(env) || !env.OTP_RATE) return json({ error: "otp-not-configured" }, 503);

  if (parsed.invalid) return invalidPhone();
  const { e164 } = parsed;
  const check = await verifyOtpLimited(request, env, e164, otp);
  if (!check.ok) return otpCheckFailure(check);
  // الرمز لا يصل إلا لرقم موظف (/staff/otp/send)، فهذا تحقق إضافي فقط بالإجابة نفسها
  const staff = await findStaffByPhone(env, e164);
  if (staff.error) return json({ error: "otp-invalid", message: "رمز التحقق غير صحيح" }, 401);

  const resetToken = [...crypto.getRandomValues(new Uint8Array(32))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  await env.OTP_RATE.put(`reset:${resetToken}`, JSON.stringify({ e164 }), { expirationTtl: RESET_TOKEN_TTL });
  return json({ ok: true, resetToken, expiresIn: RESET_TOKEN_TTL });
}

async function handleResetPasswordByOtp(request, env) {
  let phone, otp, resetToken, newPassword;
  try {
    ({ phone, otp, resetToken, newPassword } = await request.json());
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  const parsed = parseOtpPhone(phone);
  if (parsed.missing) {
    return json({ error: "invalid-body", message: "رقم الجوال مطلوب" }, 400);
  }
  const byToken = typeof resetToken === "string" && /^[0-9a-f]{64}$/.test(resetToken);
  if (!byToken && (typeof otp !== "string" || otp.trim().length < 4)) {
    return json({ error: "invalid-body", message: "رمز التحقق مطلوب" }, 400);
  }
  if (typeof newPassword !== "string" || newPassword.length < 6 || newPassword.length > 128) {
    return json({ error: "weak-password", message: "كلمة المرور يجب أن تكون 6 أحرف على الأقل" }, 400);
  }
  if (!otpConfigured(env)) return json({ error: "otp-not-configured" }, 503);

  if (parsed.invalid) return invalidPhone();
  const { e164 } = parsed;
  if (byToken) {
    // التصريح لمرة واحدة ولرقمه فقط: يُحذف قبل أي تغيير
    const key = `reset:${resetToken}`;
    const grant = env.OTP_RATE ? await env.OTP_RATE.get(key, { type: "json" }).catch(() => null) : null;
    if (!grant || grant.e164 !== e164) {
      return json({ error: "reset-expired", message: "انتهت صلاحية التحقق، اطلب رمزاً جديداً" }, 401);
    }
    await env.OTP_RATE.delete(key);
  } else {
    const check = await verifyOtpLimited(request, env, e164, otp);
    if (!check.ok) return otpCheckFailure(check);
  }

  const staff = await findStaffByPhone(env, e164);
  if (staff.error) return json(...STAFF_LOOKUP_ERRORS[staff.error]);

  // إعادة تعيين كلمة المرور وإبطال الجلسات المفتوحة
  const update = await authAdminCall(env, staff.authToken, "update", {
    localId: staff.uid,
    password: newPassword,
    validSince: String(Math.floor(Date.now() / 1000)),
  });
  if (!update.ok) {
    console.error("reset-by-otp-failed", update.status, await update.text());
    return json({ error: "reset-failed", message: "تعذّر تغيير كلمة المرور، حاول مجدداً" }, 502);
  }
  return json({ ok: true });
}

// ─── OTP عبر Authentica ───────────────────────────────────────────────────────
// الطلبات تمر هنا بدل الاستدعاء المباشر من المتصفح لتفادي قيود CORS،
// والمفتاح يُخزَّن سرّاً في Cloudflare ولا يُرسَل للعميل أبداً

async function readOtpPhone(request) {
  let phone;
  try {
    ({ phone } = await request.json());
  } catch {
    return { error: json({ error: "invalid-body" }, 400) };
  }
  const parsed = parseOtpPhone(phone);
  if (parsed.missing) return { error: json({ error: "phone-required" }, 400) };
  if (parsed.invalid) return { error: invalidPhone() };
  return { e164: parsed.e164 };
}

const OTP_SEND_BUSY = "خدمة رسائل التحقق مزدحمة الآن، حاول بعد قليل";

// بلوغ السقف العام يصل مجموعة الإدارة في تيليجرام برسالة واحدة في الساعة
async function alertOtpCap(env) {
  if (!env.TELEGRAM_BOT_TOKEN) return;
  try {
    const ctx = telegramContext(env);
    const { perHour, perDay } = globalLimits(env);
    const key = `otpcap_${Math.floor(ctx.now.getTime() / 3600000)}`;
    await sendOnceAlert(ctx, key, "otp",
      `بلغت رسائل رمز التحقق السقف العام (${perHour} في الساعة، ${perDay} في اليوم)، وأُوقف الإرسال مؤقتاً لكل الأرقام. ` +
      "إن لم يكن ضغط طلبات طبيعياً فقد تكون محاولة لاستهلاك رصيد الرسائل");
  } catch (e) {
    console.error("otp-cap-alert-failed", String(e).slice(0, 200));
  }
}

// يحجز إرسالاً في كل الحدود معاً قبل أي رسالة (SEC-007): الرقم بصيغته الموحدة (انتظار تصاعدي
// وحد يومي)، والعنوان، والسقف العام. الحجز ذري، وتعذّره يرفض الإرسال.
// النتيجة: { retryAfter } أو { response } جاهز للرفض
async function reserveOtpSend(request, env, ctx, e164) {
  let slot;
  try {
    slot = await atomicUpdate(otpGuardStore(env), guardIds.send(e164, callerIp(request)),
      (records) => reserveSend(records, Date.now(), globalLimits(env)));
  } catch (e) {
    console.error("otp-guard-failed", String(e).slice(0, 200));
    return { response: json({ error: "otp-unavailable", message: "تعذّر إرسال الرمز الآن، حاول بعد قليل" }, 503) };
  }
  if (!slot.limited) return { retryAfter: slot.retryAfter };
  const global = slot.limited === "global";
  if (global) await inBackground(ctx, alertOtpCap(env));
  return {
    response: json({ error: "rate-limited", retryAfter: slot.retryAfter, ...(global && { message: OTP_SEND_BUSY }) }, 429),
  };
}

// يرسل الرمز ويعيد هل وصل للمزود. تفاصيل رد المزود للسجل وحده، لا للمتصفح
async function deliverOtp(env, e164) {
  try {
    const res = await authenticaFetch(env, "/api/v2/send-otp", {
      method: "POST",
      headers: {
        "X-Authorization": env.AUTHENTICA_KEY,
        "Accept": "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ method: "sms", phone: e164 }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success === true) return true;
    console.error("otp-send-failed", res.status, JSON.stringify(data).slice(0, 300));
  } catch (e) {
    console.error("otp-send-unreachable", String(e).slice(0, 200));
  }
  return false;
}

async function handleOtpSend(request, env, ctx) {
  const { e164, error } = await readOtpPhone(request);
  if (error) return error;
  if (!otpConfigured(env)) return json({ error: "otp-not-configured" }, 503);
  const slot = await reserveOtpSend(request, env, ctx, e164);
  if (slot.response) return slot.response;
  if (!(await deliverOtp(env, e164))) {
    return json({ error: "send-failed", message: "تعذّر إرسال الرمز، حاول بعد قليل" }, 502);
  }
  return json({ ok: true, retryAfter: slot.retryAfter });
}

// رمز استعادة كلمة مرور الموظف: يُرسل لرقم الموظف فقط، والإجابة واحدة لأي رقم (SEC-008).
// الحدود تُحجز قبل البحث عن الموظف، فتُطبَّق على كل رقم بالطريقة نفسها. والبحث والإرسال بعد
// الرد، فلا يختلف الرد ولا وقته بين رقم موظف وغيره. تعذّر الإرسال يُسجَّل للخادم وحده، والرد
// نجاح لأي رقم، فيعيد الموظف الطلب بعد مدة الانتظار
async function handleStaffOtpSend(request, env, ctx) {
  const { e164, error } = await readOtpPhone(request);
  if (error) return error;
  if (!otpConfigured(env)) return json({ error: "otp-not-configured" }, 503);
  const slot = await reserveOtpSend(request, env, ctx, e164);
  if (slot.response) return slot.response;
  await inBackground(ctx, (async () => {
    const staff = await findStaffByPhone(env, e164);
    if (!staff.error) await deliverOtp(env, e164);
  })().catch((e) => console.error("staff-otp-send-failed", String(e).slice(0, 200))));
  return json({ ok: true, retryAfter: slot.retryAfter });
}

async function handleOtpVerify(request, env) {
  let phone, otp;
  try {
    ({ phone, otp } = await request.json());
  } catch {
    return json({ error: "invalid-body" }, 400);
  }
  if (typeof phone !== "string" || typeof otp !== "string") {
    return json({ error: "phone-and-otp-required" }, 400);
  }
  // الرقم بالتحقق نفسه الذي في الإرسال، وما يصل Authentica صيغته الموحدة لا ما أرسله المتصل
  const parsed = parseOtpPhone(phone);
  if (parsed.missing) return json({ error: "phone-and-otp-required" }, 400);
  if (parsed.invalid) return invalidPhone();
  if (otp.trim().length < 4 || otp.length > 12) return json({ verified: false });
  if (!otpConfigured(env)) return json({ error: "otp-not-configured" }, 503);

  const check = await verifyOtpLimited(request, env, parsed.e164, otp);
  if (check.ok) return json({ verified: true });
  if (check.locked || check.unavailable || check.serviceAuthFailed) return otpCheckFailure(check);
  return json({ verified: false });
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(request.url);
    if (request.method !== "POST") return json({ error: "method-not-allowed" }, 405);
    if (url.pathname === "/otp/send") return handleOtpSend(request, env, ctx);
    if (url.pathname === "/staff/otp/send") return handleStaffOtpSend(request, env, ctx);
    if (url.pathname === "/otp/verify") return handleOtpVerify(request, env);
    if (url.pathname === "/orders") return handleCreateOrder(request, env);
    if (url.pathname === "/menu/option-availability") return handleOptionAvailability(request, env);
    if (url.pathname === "/staff/reset-password") return handleResetStaffPassword(request, env);
    if (url.pathname === "/staff/verify-reset-otp") return handleVerifyResetOtp(request, env);
    if (url.pathname === "/staff/reset-password-otp") return handleResetPasswordByOtp(request, env);
    if (url.pathname === "/staff/check-phone") return handleCheckStaffPhone(request, env);
    if (url.pathname === "/customer/login-otp") return handleCustomerLoginOtp(request, env);
    if (url.pathname === "/staff/delete") return handleDeleteUser(request, env);
    if (url.pathname === "/staff/reclaim") return handleReclaimStaffAccount(request, env);
    if (url.pathname === "/orders/acknowledge-unavailable") {
      return handleAcknowledgeUnavailable(request, env);
    }
    if (url.pathname === "/checkouts") return handleCreateCheckout(request, env);
    if (url.pathname === "/checkouts/return") return handleCheckoutReturn(request, env);
    if (url.pathname === "/checkouts/state") return handleCheckoutState(request, env);
    if (url.pathname === "/staff/restaurant-status") return handleStaffAction(request, env, processRestaurantStatus);
    if (url.pathname === "/staff/maintenance") return handleStaffAction(request, env, processMaintenance);
    if (url.pathname === "/kitchen/heartbeat") return handleStaffAction(request, env, processKitchenHeartbeat);
    if (url.pathname === "/menu/availability") return handleStaffAction(request, env, processItemsAvailability);
    if (url.pathname === "/orders/refund") return handleRefund(request, env);
    if (url.pathname === "/orders/refund/manual") return handleRefund(request, env, processManualRefund);
    if (url.pathname === "/payments/reconciliation") return handleReconciliation(request, env);
    if (url.pathname === "/payments/day") return handleTransactions(request, env);
    if (url.pathname === "/payments/settlements") return handleSettlements(request, env);
    if (url.pathname === "/telegram/settings") return handleTelegramSettings(request, env);
    if (url.pathname === "/telegram/webhook") return handleTelegramWebhook(request, env);
    if (url.pathname === "/payments/moyasar/webhook") return handleMoyasarWebhook(request, env);
    if (url.pathname === "/delivery/sync") return handleDeliveryStaff(request, env, processDeliverySync);
    if (url.pathname === "/delivery/settings") return handleDeliveryStaff(request, env, processDeliverySettings);
    if (url.pathname === "/delivery/alshrouq/webhook") return handleDeliveryWebhook(request, env);
    if (url.pathname === "/delivery/track") return handleDeliveryTrack(request, env);
    if (url.pathname === "/delivery/coverage") return handleDeliveryCoverage(request, env);
    return json({ error: "not-found" }, 404);
  },

  async scheduled(event, env, ctx) {
    // البوت كل دقيقة، عدا التي يقرأ فيها فحص الدفعات قائمته الطويلة: عدد الاتصالات في
    // الدورة محدود، وتأكيد الدفع أولى من التنبيه
    const tick = new Date(event.scheduledTime ?? Date.now()).getUTCMinutes() % 10;
    ctx.waitUntil(checkRestaurantState({ store: firestoreStore(env, () => getFirestoreAdminToken(env)) })
      .catch((e) => console.error("restaurant-state-failed", String(e).slice(0, 200))));
    if (env.TELEGRAM_BOT_TOKEN && tick !== 0) ctx.waitUntil(runTelegramAlerts(env, tick === 1));
    ctx.waitUntil(runDeliveryScheduled(env));
    if (!onlinePaymentsMode(env)) return;
    ctx.waitUntil(runPendingPaymentsCheck(env));
    ctx.waitUntil(runNightlyReconciliation(env));
  },
};
