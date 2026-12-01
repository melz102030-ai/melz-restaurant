// تشغيل لمرة واحدة: يضبط مظهر كبابجي في قاعدة بياناته كما تحفظه شاشة "المظهر"
// في لوحة الأدمن، ثم يُحذف هذا الملف. التعديل بعدها من لوحة الأدمن فقط.
import { createHash, createSign } from "node:crypto";
import { readFileSync } from "node:fs";

const PROJECT = "kababjik";
const CLOUD = "dwbzohzt9";
const FOLDER = "kababjik";

const fail = (msg) => {
  console.log(`::error::${String(msg).replace(/\r?\n/g, " ").slice(0, 1500)}`);
  process.exit(1);
};

// ألوان مأخوذة من الشعار: برتقالي بإطار أسود
const THEME = {
  primaryColor: 0xff2b1d12, // بني-أسود دافئ: الأزرار والأسعار والعناصر المختارة (تباين عالٍ مع الأبيض)
  secondaryColor: 0xffe8890c, // برتقالي الشعار: الترويسات والتدرجات
  backgroundColor: 0xfffff6e9, // كريمي دافئ
  cardColor: 0xffffffff,
  textColor: 0xff1e140c,
  inputFieldColor: 0xfffdf0dc,
  transparentItemBgColor: 0xfffff1dc,
  fontFamily: "Changa", // خط هندسي عريض قريب من خط الشعار
  cardStyle: "rounded",
};

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
if (sa.project_id !== PROJECT) fail(`service account is for ${sa.project_id}`);

async function accessToken() {
  const b64 = (v) => Buffer.from(v).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/datastore",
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

// ─── رفع الشعار إلى مجلد كبابجي في Cloudinary (رفع موقّع) ──────────────────
const params = { folder: FOLDER, public_id: "logo", overwrite: "true", timestamp: String(Math.floor(Date.now() / 1000)) };
const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
const signature = createHash("sha1").update(toSign + process.env.CLOUDINARY_API_SECRET).digest("hex");
const form = new FormData();
for (const [k, v] of Object.entries(params)) form.append(k, v);
form.append("api_key", process.env.CLOUDINARY_API_KEY);
form.append("signature", signature);
form.append("file", `data:image/png;base64,${readFileSync("tenants/kababjik/logo.png").toString("base64")}`);
const upload = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: "POST", body: form });
if (!upload.ok) fail(`logo upload: ${upload.status} ${await upload.text()}`);
const logoUrl = (await upload.json()).secure_url;
console.log(`::notice::logo uploaded: ${logoUrl}`);

// ─── الكتابة في Firestore بنفس حقول شاشة المظهر ─────────────────────────────
const token = await accessToken();
const docs = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const toFs = (v) => (typeof v === "number" ? { integerValue: String(v) } : { stringValue: v });

async function merge(path, data) {
  const mask = Object.keys(data).map((f) => `updateMask.fieldPaths=${f}`).join("&");
  const res = await fetch(`${docs}/${path}?${mask}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, toFs(v)])) }),
  });
  if (!res.ok) fail(`${path}: ${res.status} ${await res.text()}`);
  console.log(`::notice::${path} updated`);
}

await merge("settings/theme", THEME);
// "استعادة الافتراضي" في شاشة المظهر تعود لمظهر كبابجي هذا
await merge("settings/themeDefault", THEME);
await merge("settings/restaurant", { restaurantName: "كبابجي", logoUrl });
