// تهيئة أولى لقاعدة مطعم جديد، ولا يكرر شيئاً موجوداً:
//   • حساب المدير الأعلى بكلمة مرور عشوائية، يضع كلمته بنفسه من "نسيت كلمة المرور"
//   • المظهر (الألوان والخط) منسوخ من ميلز نقطة بداية. بيانات المطعم نفسها (الاسم
//     والأرقام والحساب البنكي) لا تُنسخ، فتُضبط من لوحة أدمن المطعم الجديد.
// TENANT: المطعم الجديد. FIREBASE_SERVICE_ACCOUNT_JSON: حساب خدمة مشروعه.
// SOURCE_FIREBASE_SERVICE_ACCOUNT_JSON: حساب خدمة ميلز (للقراءة فقط).
import { createSign, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

// نفس أرقام مدراء النظام في lib/core/constants/system_admins.dart
const SUPER_ADMIN_PHONES = ["0531131125", "0544174551"];

const fail = (msg) => {
  console.log(`::error::${String(msg).replace(/\r?\n/g, " ").slice(0, 1500)}`);
  process.exit(1);
};

const tenantId = process.env.TENANT;
if (!tenantId || tenantId === "melz") fail("TENANT must be a new restaurant, not melz");
const tenant = JSON.parse(readFileSync(`tenants/${tenantId}/tenant.json`, "utf8"));
const source = JSON.parse(readFileSync("tenants/melz/tenant.json", "utf8"));

async function accessToken(sa) {
  const b64 = (v) => Buffer.from(v).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/cloud-platform",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 600,
    })
  )}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(sa.private_key, "base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
  });
  if (!res.ok) fail(`auth: ${await res.text()}`);
  return (await res.json()).access_token;
}

const targetSa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
if (targetSa.project_id !== tenant.FIREBASE_PROJECT_ID) {
  fail(`service account is for ${targetSa.project_id}, expected ${tenant.FIREBASE_PROJECT_ID}`);
}
const token = await accessToken(targetSa);
const docs = (project) => `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
const auth = `https://identitytoolkit.googleapis.com/v1/projects/${tenant.FIREBASE_PROJECT_ID}`;
const call = (url, init = {}, bearer = token) =>
  fetch(url, { ...init, headers: { Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" } });

// يُنشئ المستند فقط إن لم يكن موجوداً
async function createIfMissing(path, fields) {
  const res = await call(`${docs(tenant.FIREBASE_PROJECT_ID)}/${path}?currentDocument.exists=false`, {
    method: "PATCH",
    body: JSON.stringify({ fields }),
  });
  if (res.ok) return console.log(`::notice::${path} created`);
  if ([400, 409, 412].includes(res.status)) return console.log(`::notice::${path} already exists, left unchanged`);
  fail(`${path}: ${res.status} ${await res.text()}`);
}

// ─── مدراء النظام ─────────────────────────────────────────────────────────────
for (const phone of SUPER_ADMIN_PHONES) {
  const email = `${phone}@meals.local`;
  const lookup = await call(`${auth}/accounts:lookup`, { method: "POST", body: JSON.stringify({ email: [email] }) });
  if (!lookup.ok) fail(`lookup admin ${phone}: ${lookup.status} ${await lookup.text()}`);
  let uid = (await lookup.json()).users?.[0]?.localId;
  if (!uid) {
    const created = await call(`${auth}/accounts`, {
      method: "POST",
      body: JSON.stringify({ email, password: randomBytes(24).toString("base64url") }),
    });
    if (!created.ok) fail(`create admin ${phone}: ${created.status} ${await created.text()}`);
    uid = (await created.json()).localId;
    console.log(`::notice::admin login ${phone} created (set its password via نسيت كلمة المرور)`);
  } else {
    console.log(`::notice::admin login ${phone} already exists`);
  }
  await createIfMissing(`users/${uid}`, {
    phone: { stringValue: phone },
    name: { stringValue: "المدير" },
    role: { stringValue: "admin" },
    createdAt: { timestampValue: new Date().toISOString() },
  });
}

// ─── المظهر من ميلز ──────────────────────────────────────────────────────────
if (process.env.SOURCE_FIREBASE_SERVICE_ACCOUNT_JSON) {
  const sourceToken = await accessToken(JSON.parse(process.env.SOURCE_FIREBASE_SERVICE_ACCOUNT_JSON));
  for (const path of ["settings/theme", "settings/themeDefault"]) {
    const res = await call(`${docs(source.FIREBASE_PROJECT_ID)}/${path}`, {}, sourceToken);
    if (res.status === 404) continue;
    if (!res.ok) fail(`read melz ${path}: ${res.status} ${await res.text()}`);
    await createIfMissing(path, (await res.json()).fields ?? {});
  }
}
