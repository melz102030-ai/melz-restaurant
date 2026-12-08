// يملأ المشروع التجريبي (melz-staging) ببيانات أولية: إعدادات المطعم، وقسم وأصناف، وحسابا موظفين.
//   STAGING_SA='<مفتاح حساب الخدمة>' node tool/staging/seed.mjs
// يرفض العمل على أي مشروع لا ينتهي بـ -staging، فلا يمكن أن يكتب على قاعدة الإنتاج.
// ولا يكتب شيئاً إن كانت الإعدادات موجودة، حتى لا يمسح ما عدّله المالك في النسخة التجريبية.
// كلمات مرور الموظفين عشوائية ولا تُطبع: المالك يعيّنها من "نسيت كلمة المرور" بالرمز التجريبي الثابت.
import { createSign, randomBytes } from "node:crypto";

export const STAFF = [
  { phone: "0500000001", role: "kitchen", name: "مطبخ تجريبي" },
  { phone: "0500000002", role: "admin", name: "مدير تجريبي" },
];

export function assertStagingProject(project) {
  if (!/-staging$/.test(project || "")) {
    throw new Error(`رفض: المشروع "${project}" ليس مشروعاً تجريبياً (يجب أن ينتهي بـ -staging)`);
  }
}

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

async function accessToken(sa) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/cloud-platform",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(sa.private_key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
  });
  if (!res.ok) throw new Error(`token: ${res.status}`);
  return (await res.json()).access_token;
}

const option = (id, name, price = 0) => ({ id, name, priceAdjustment: price, isAvailable: true });

export function seedDocs() {
  return {
    "settings/restaurant": {
      restaurantName: "ميلز (تجريبي)",
      isOpen: true,
      allowOrders: true,
      openTime: "",
      closeTime: "",
      minOrderAmount: 1,
      deliveryFee: 10,
      deliveryEnabled: false,
      useDeliveryZones: false,
      cashPaymentPolicy: "both",
      bankTransferEnabled: false,
      estimatedPrepTime: 15,
      restaurantPhone: "0500000000",
    },
    "categories/burgers": { name: "برجر", sortOrder: 0, isActive: true },
    "categories/sides": { name: "إضافات", sortOrder: 1, isActive: true },
    "menu_items/classic": {
      name: "برجر كلاسيك", description: "صنف تجريبي", categoryId: "burgers", categoryName: "برجر",
      price: 15, isAvailable: true, sortOrder: 0,
      optionGroups: [{
        id: "size", name: "الحجم", type: "single", required: true,
        options: [option("single", "عادي"), option("double", "دبل", 7)],
      }],
    },
    "menu_items/fries": {
      name: "بطاطس", description: "صنف تجريبي", categoryId: "sides", categoryName: "إضافات",
      price: 5, isAvailable: true, sortOrder: 0, optionGroups: [],
    },
  };
}

export async function seed({ sa, fetchImpl = fetch, log = console.log }) {
  assertStagingProject(sa?.project_id);
  const project = sa.project_id;
  const token = await accessToken(sa);
  const auth = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const docs = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;

  const existing = await fetchImpl(`${docs}/settings/restaurant`, { headers: auth });
  if (existing.ok) {
    log("البيانات موجودة مسبقاً، لم يُكتب شيء");
    return { seeded: false };
  }
  if (existing.status !== 404) throw new Error(`read settings: ${existing.status}`);

  const put = async (path, data) => {
    const res = await fetchImpl(`${docs}/${path}`, {
      method: "PATCH",
      headers: auth,
      body: JSON.stringify({ fields: toFs(data).mapValue.fields }),
    });
    if (!res.ok) throw new Error(`write ${path}: ${res.status} ${await res.text()}`);
  };

  for (const [path, data] of Object.entries(seedDocs())) await put(path, data);

  for (const s of STAFF) {
    const res = await fetchImpl(`https://identitytoolkit.googleapis.com/v1/projects/${project}/accounts`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({ email: `${s.phone}@meals.local`, password: randomBytes(18).toString("base64url") }),
    });
    if (!res.ok) throw new Error(`staff ${s.phone}: ${res.status} ${await res.text()}`);
    const { localId } = await res.json();
    await put(`users/${localId}`, { role: s.role, name: s.name, phone: s.phone, createdAt: new Date(), isAvailable: true });
  }
  log("تمت تهيئة المشروع التجريبي");
  return { seeded: true };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("seed.mjs")) {
  const sa = JSON.parse(process.env.STAGING_SA || "null");
  if (!sa?.private_key) {
    console.error("STAGING_SA غير مضبوط");
    process.exit(2);
  }
  seed({ sa }).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
