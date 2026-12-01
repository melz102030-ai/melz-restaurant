// يحوّل مخرجات بناء الويب (المبنية بإعداد المطعم عبر --dart-define-from-file)
// إلى هوية مطعم آخر في الملفات الثابتة: صفحة الموقع، المطبخ الخفيف، المنيو الخفيف،
// صفحة الإدارة. ميلز هو الأصل في المستودع، فلا يُغيَّر شيء عند بنائه.
//
//   node tool/apply_tenant.mjs <tenant> <outDir>
//
// ثم ينسخ tenants/<tenant>/web/ فوق المخرجات (أيقونات وغيرها)، ويرفض البناء إن
// بقيت أي قيمة من قيم ميلز (مشروع Firebase أو روابط الخوادم) في مخرجات مطعم آخر.
import { cpSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [tenant, outDir] = process.argv.slice(2);
if (!tenant || !outDir) {
  console.error("usage: node tool/apply_tenant.mjs <tenant> <outDir>");
  process.exit(1);
}

const load = (t) => JSON.parse(readFileSync(`tenants/${t}/tenant.json`, "utf8"));
const base = load("melz");
const target = load(tenant);

if (tenant === "melz") {
  console.log("melz is the base: nothing to apply");
  process.exit(0);
}

const REQUIRED = [
  "FIREBASE_API_KEY", "FIREBASE_APP_ID", "FIREBASE_SENDER_ID", "FIREBASE_PROJECT_ID",
  "FIREBASE_AUTH_DOMAIN", "FIREBASE_STORAGE_BUCKET", "WORKER_URL", "IMAGE_WORKER_URL",
  "BRAND_NAME", "BRAND_NAME_AR", "BRAND_TAGLINE",
];
const missing = REQUIRED.filter((k) => !target[k]);
if (missing.length) {
  console.error(`tenants/${tenant}/tenant.json is missing: ${missing.join(", ")}`);
  process.exit(1);
}

const KEYS = [...REQUIRED, "SHARE_IMAGE_URL"];
// الأطول أولاً: الشعار الكامل قبل الاسم المختصر، ونطاق المشروع قبل معرّفه
const pairs = KEYS.map((k) => [base[k], target[k] ?? ""])
  .filter(([from, to]) => from && from !== to)
  .sort((a, b) => b[0].length - a[0].length);

const TEXT = /\.(html|js|json|css|txt|webmanifest)$/;
const isFlutterOutput = (name) => name.startsWith("main.dart.js") || name === "canvaskit" || name === "assets";

function walk(dir, { skipFlutter }, visit) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (skipFlutter && dir === outDir && isFlutterOutput(name)) continue;
    if (statSync(path).isDirectory()) walk(path, { skipFlutter: false }, visit);
    else if (TEXT.test(name)) visit(path);
  }
}

let changed = 0;
walk(outDir, { skipFlutter: true }, (path) => {
  const before = readFileSync(path, "utf8");
  let after = before;
  for (const [from, to] of pairs) after = after.split(from).join(to);
  if (after !== before) {
    writeFileSync(path, after);
    changed++;
  }
});
console.log(`rebranded ${changed} files for ${tenant}`);

// لغة تصميم المطعم في شاشة التحميل (راجع data-design في web/index.html)
if (target.DESIGN && target.DESIGN !== "soft") {
  const indexPath = join(outDir, "index.html");
  const html = readFileSync(indexPath, "utf8");
  writeFileSync(indexPath, html.replace(/<html(\s|>)/, `<html data-design="${target.DESIGN}"$1`));
  console.log(`design ${target.DESIGN} applied to index.html`);
}

const overrides = `tenants/${tenant}/web`;
if (existsSync(overrides)) {
  cpSync(overrides, outDir, { recursive: true });
  console.log(`copied ${overrides} over ${outDir}`);
}

// نسخة vercel.json داخل المخرجات، لمشروع Vercel جذره هذا المجلد
const vercel = JSON.parse(readFileSync("vercel.json", "utf8"));
vercel.outputDirectory = ".";
writeFileSync(join(outDir, "vercel.json"), JSON.stringify(vercel, null, 2));

// لا يخرج بناء مطعم وفيه أي ربط بقاعدة بيانات ميلز أو خوادمها
const LEAK_KEYS = ["FIREBASE_API_KEY", "FIREBASE_APP_ID", "FIREBASE_AUTH_DOMAIN", "WORKER_URL", "IMAGE_WORKER_URL"];
const leakValues = [...LEAK_KEYS.map((k) => base[k]), `projects/${base.FIREBASE_PROJECT_ID}/`];
const leaks = [];
walk(outDir, { skipFlutter: false }, (path) => {
  const text = readFileSync(path, "utf8");
  for (const v of leakValues) if (text.includes(v)) leaks.push(`${path}: ${v}`);
});
if (leaks.length) {
  console.error(`melz values leaked into the ${tenant} build:\n${leaks.join("\n")}`);
  process.exit(1);
}
console.log(`leak check passed for ${tenant}`);
