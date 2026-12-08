// أدوات مشتركة لاختبارات خادم الطلبات على محاكي Firestore. كل الكتابة على المحاكي المحلي فقط
import worker from "../cloudflare/lean-payments/worker.js";

export const PROJECT = "demo-melz";
export const DOCS = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`;
const OWNER = { Authorization: "Bearer owner", "Content-Type": "application/json" };
const env = { FIREBASE_PROJECT_ID: PROJECT, FIRESTORE_EMULATOR_ORIGIN: "http://127.0.0.1:8080" };

function toFs(value) {
  if (value === null) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toFs) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toFs(v)])) } };
}

export async function put(path, data) {
  const res = await fetch(`${DOCS}/${path}`, {
    method: "PATCH",
    headers: OWNER,
    body: JSON.stringify({ fields: toFs(data).mapValue.fields }),
  });
  if (!res.ok) throw new Error(`put ${path}: ${res.status} ${await res.text()}`);
}

export async function ordersOf(uid) {
  const res = await fetch(`${DOCS}:runQuery`, {
    method: "POST",
    headers: OWNER,
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "orders" }],
        where: { fieldFilter: { field: { fieldPath: "customerId" }, op: "EQUAL", value: { stringValue: uid } } },
      },
    }),
  });
  return (await res.json()).filter((r) => r.document).map((r) => r.document.name.split("/").pop());
}

// توكن غير موقّع يقبله المحاكي وحده
export function tokenFor(uid) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: "none", typ: "JWT" })}.${b64({
    iss: `https://securetoken.google.com/${PROJECT}`,
    aud: PROJECT,
    sub: uid,
    user_id: uid,
    iat: now,
    exp: now + 3600,
    firebase: { sign_in_provider: "custom", identities: {} },
  })}.`;
}

export const order = (uid, extra = {}) =>
  worker.fetch(
    new Request("https://worker.test/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokenFor(uid)}` },
      body: JSON.stringify({
        items: [{ itemId: "plain", quantity: 1, options: [] }],
        combos: [],
        orderType: "pickup",
        paymentMethod: "cash",
        expectedTotal: 8,
        ...extra,
      }),
    }),
    env
  );

export async function seedMenu(customers) {
  await put("settings/restaurant", {
    isOpen: true, allowOrders: true, openTime: "", closeTime: "", minOrderAmount: 1,
    deliveryFee: 10, deliveryEnabled: false, useDeliveryZones: false, cashPaymentPolicy: "both",
    bankTransferEnabled: false,
  });
  await setPrice(8);
  for (const uid of customers) {
    await put(`users/${uid}`, { role: "customer", name: uid, phone: "0500000000", createdAt: new Date() });
  }
}

export const setPrice = (price) =>
  put("menu_items/plain", {
    name: "صنف", categoryId: "c1", categoryName: "الأصناف", price, isAvailable: true, optionGroups: [],
  });
