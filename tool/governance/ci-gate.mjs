// بوابة جودة في CI لمشروع المدفوعات. تفحص التغييرات بين التزامين:
//   node tool/governance/ci-gate.mjs <base-sha> <head-sha>
// تفشل (exit 1) عند:
//   1) ما يشبه سراً في الأسطر المضافة
//   2) تعديل مسار حرج خارج نافذة مرحلته دون استثناء ساري
//   3) تعديل أدوات الإنفاذ أو الملفات المقفلة بعد اعتماد المرحلة 0 دون استثناء
//   4) التزام يعدّل سجل الاعتمادات مع ملفات أخرى (الاعتماد يكون في التزام مستقل؛ إنشاء السجل أول مرة مستثنى)
// تنبيه: بلا حماية فرع تجعل هذا الفحص إلزامياً، تبقى نتيجته استشارية.
import { execFileSync } from "node:child_process";
import {
  loadState, findSecret, isCritical, matchesAny, globToRegex,
  HUMAN_ONLY, LOCKED_AFTER_PHASE0, ALWAYS_EXCEPTION, TEST_PATHS, CRITICAL_EDIT_PHASES, APPROVALS_FILE, LIVE_KEYS_PHASE,
} from "./gate-lib.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();

let [base, head] = process.argv.slice(2);
head = head || "HEAD";
if (!base || /^0+$/.test(base)) {
  try { base = git("rev-parse", `${head}~1`); } catch { console.log("لا يوجد التزام سابق للمقارنة؛ تخطٍّ."); process.exit(0); }
}

const state = loadState(process.cwd());
const failures = [];
const files = git("diff", "--name-only", base, head).split("\n").filter(Boolean);

// 1) الأسرار في الأسطر المضافة
const added = git("diff", "-U0", base, head).split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++"));
for (const l of added) {
  const s = findSecret(l);
  if (s) failures.push(`سطر مضاف يحوي ما يشبه سراً (${s}).`);
}
if (added.some((l) => /pk_live_[A-Za-z0-9]{8,}/.test(l)) && state.phase < LIVE_KEYS_PHASE) {
  failures.push(`مفتاح ميسر الحي قبل المرحلة ${LIVE_KEYS_PHASE}.`);
}

// 2) و 3) المسارات
const excepted = (f) => state.exceptions.some((e) => globToRegex(e.glob).test(f));
const phase0Approved = state.approved.has(0);
for (const f of files) {
  if (f === APPROVALS_FILE) continue; // يُفحص في (4)
  if (excepted(f)) continue;
  if (matchesAny(f, HUMAN_ONLY) || matchesAny(f, LOCKED_AFTER_PHASE0)) {
    if (phase0Approved) failures.push(`«${f}» مقفل بعد اعتماد المرحلة 0 ويحتاج EXCEPTION.`);
    continue;
  }
  if (matchesAny(f, TEST_PATHS)) continue;
  if (matchesAny(f, ALWAYS_EXCEPTION)) { failures.push(`«${f}» (تطبيق الطباعة) يحتاج EXCEPTION.`); continue; }
  if (isCritical(f) && !CRITICAL_EDIT_PHASES.includes(state.phase)) {
    failures.push(`«${f}» مسار حرج عُدّل والمرحلة المفتوحة ${state.phase}.`);
  }
}

// 4) الاعتماد في التزام مستقل (GOV-016: إنشاء السجل أول مرة ليس اعتماداً)
for (const sha of git("rev-list", `${base}..${head}`).split("\n").filter(Boolean)) {
  const touched = git("show", "--name-status", "--format=", sha).split("\n").filter(Boolean).map((l) => l.split("\t"));
  const modifiesApprovals = touched.some(([st, p]) => p === APPROVALS_FILE && st !== "A");
  if (modifiesApprovals && touched.length > 1) {
    failures.push(`الالتزام ${sha.slice(0, 7)} يعدّل سجل الاعتمادات مع ملفات أخرى.`);
  }
}
if (state.parseErrors.length) failures.push(`أسطر اعتماد بصيغة غير صحيحة: ${state.parseErrors.length}`);

console.log(`المرحلة المفتوحة: ${state.phase} | الملفات المتغيرة: ${files.length}`);
if (failures.length) {
  console.error("❌ بوابة الحوكمة فشلت:");
  for (const f of [...new Set(failures)]) console.error(`  - ${f}`);
  process.exit(1);
}
console.log("✅ بوابة الحوكمة نجحت.");
