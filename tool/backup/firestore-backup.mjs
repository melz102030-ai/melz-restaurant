// نسخة احتياطية لقاعدة Firestore بالقراءة فقط (SEC-012). لا يكتب في القاعدة أبداً.
//   node tool/backup/firestore-backup.mjs <full|recent> <ملف الإخراج>
// full: كل المجموعات كاملة. recent: الطلبات التي تغيّرت في آخر 3 أيام، وباقي المجموعات (صغيرة) كاملة،
// حتى لا تستهلك النسخة اليومية حصة القراءة المجانية مع تزايد الطلبات.
// الهوية: BACKUP_SA (مفتاح حساب خدمة بصلاحية قراءة فقط)، أو FIRESTORE_EMULATOR_HOST في الاختبار.
import { createSign } from "node:crypto";
import { writeFileSync } from "node:fs";

const RECENT_DAYS = 3;
const [mode, outFile] = process.argv.slice(2);
if (!["full", "recent"].includes(mode) || !outFile) {
  console.error("الاستخدام: firestore-backup.mjs <full|recent> <ملف الإخراج>");
  process.exit(2);
}

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const sa = emulator ? null : JSON.parse(process.env.BACKUP_SA || "null");
if (!emulator && !sa?.private_key) {
  console.error("BACKUP_SA غير مضبوط");
  process.exit(2);
}
const project = emulator ? process.env.BACKUP_PROJECT : sa.project_id;
const base = `${emulator ? `http://${emulator}` : "https://firestore.googleapis.com"}/v1/projects/${project}/databases/(default)/documents`;

async function accessToken() {
  if (emulator) return "owner";
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/datastore",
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

const token = await accessToken();
const call = async (path, init = {}) => {
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
};

async function collectionIds() {
  const ids = [];
  let pageToken;
  do {
    const page = await call(":listCollectionIds", {
      method: "POST",
      body: JSON.stringify({ pageSize: 100, ...(pageToken && { pageToken }) }),
    });
    ids.push(...(page.collectionIds ?? []));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return ids.sort();
}

async function allDocs(collection) {
  const docs = [];
  let pageToken;
  do {
    const q = new URLSearchParams({ pageSize: "300", ...(pageToken && { pageToken }) });
    const page = await call(`/${collection}?${q}`);
    docs.push(...(page.documents ?? []));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return docs;
}

async function recentOrders() {
  const since = new Date(Date.now() - RECENT_DAYS * 86400000).toISOString();
  const rows = await call(":runQuery", {
    method: "POST",
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "orders" }],
        where: {
          fieldFilter: { field: { fieldPath: "updatedAt" }, op: "GREATER_THAN_OR_EQUAL", value: { timestampValue: since } },
        },
      },
    }),
  });
  return rows.filter((r) => r.document).map((r) => r.document);
}

const collections = {};
for (const id of await collectionIds()) {
  collections[id] = mode === "recent" && id === "orders" ? await recentOrders() : await allDocs(id);
}
const counts = Object.fromEntries(Object.entries(collections).map(([k, v]) => [k, v.length]));
writeFileSync(outFile, JSON.stringify({ project, mode, createdAt: new Date().toISOString(), counts, collections }));
// الأعداد فقط في السجل، لا البيانات
console.log(`${project} ${mode}: ${JSON.stringify(counts)}`);
