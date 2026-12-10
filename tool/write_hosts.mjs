// يكتب <outDir>/hosts.js من إعداد المطعم: عنوان العميل (SITE_URL)، وعنوان الموظفين
// للإدارة والمناديب (STAFF_URL)، وعنوان المطبخ (KITCHEN_URL). لكل عنوان جلسة دخول
// وتطبيق تثبيت مستقل. تقرؤه web/index.html وصفحتا /a/ و/k/ قبل أي شيء آخر.
// بلا SITE_URL وSTAFF_URL يبقى كل شيء على عنوان واحد كما كان.
//
//   node tool/write_hosts.mjs <config.json> <outDir>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [configPath, outDir] = process.argv.slice(2);
if (!configPath || !outDir) {
  console.error("usage: node tool/write_hosts.mjs <config.json> <outDir>");
  process.exit(1);
}
const config = JSON.parse(readFileSync(configPath, "utf8"));

function origin(key) {
  const value = (config[key] ?? "").trim();
  if (!value) return "";
  let url;
  try {
    url = new URL(value);
  } catch {
    console.error(`${key} is not a URL: ${value}`);
    process.exit(1);
  }
  if (url.protocol !== "https:" || url.origin !== value.replace(/\/$/, "")) {
    console.error(`${key} must be a bare https origin like https://example.com: ${value}`);
    process.exit(1);
  }
  return url.origin;
}

const hosts = { site: origin("SITE_URL"), staff: origin("STAFF_URL"), kitchen: origin("KITCHEN_URL") };
if (Boolean(hosts.site) !== Boolean(hosts.staff)) {
  console.error("SITE_URL and STAFF_URL must be set together");
  process.exit(1);
}
const set = Object.values(hosts).filter(Boolean);
if (new Set(set).size !== set.length) {
  console.error("SITE_URL, STAFF_URL and KITCHEN_URL must differ");
  process.exit(1);
}
const data = hosts.site ? hosts : {};
writeFileSync(
  join(outDir, "hosts.js"),
  `// يُولَّد وقت البناء (tool/write_hosts.mjs). فارغ = كل الواجهات على عنوان واحد\nwindow.__HOSTS__ = ${JSON.stringify(data)};\n`,
);
console.log(`hosts.js: ${JSON.stringify(data)}`);
