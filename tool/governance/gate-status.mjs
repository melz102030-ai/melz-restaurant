// يعرض حالة بوابات المدفوعات.
//   node tool/governance/gate-status.mjs
import { loadState, PHASE_NAMES, LAST_PHASE, CRITICAL_EDIT_PHASES } from "./gate-lib.mjs";

const root = process.cwd();
const s = loadState(root);
const icon = (n) => (s.approved.has(n) ? "✅ معتمدة" : n === s.phase ? "🟡 مفتوحة" : "🔒 مغلقة");

console.log("حالة بوابات مشروع المدفوعات");
console.log("──────────────────────────");
for (let n = 0; n <= LAST_PHASE; n++) {
  const a = s.approved.get(n);
  console.log(`${icon(n)}  المرحلة ${n}: ${PHASE_NAMES[n]}${a ? `  (${a.date} — ${a.by})` : ""}`);
}
console.log("");
console.log(`المرحلة المفتوحة: ${s.phase > LAST_PHASE ? "لا شيء (اكتملت كل المراحل)" : s.phase}`);
console.log(`تعديل المسارات الحرجة الآن: ${CRITICAL_EDIT_PHASES.includes(s.phase) ? "مسموح" : "مقفل"}`);
if (s.exceptions.length) {
  console.log("استثناءات سارية:");
  for (const e of s.exceptions) console.log(`  - ${e.glob} حتى ${e.until}: ${e.reason}`);
}
if (s.expiredExceptions.length) console.log(`استثناءات منتهية (لا أثر لها): ${s.expiredExceptions.length}`);
if (s.parseErrors.length) {
  console.log("⚠️ أسطر اعتماد بصيغة غير صحيحة (تُتجاهل):");
  for (const l of s.parseErrors) console.log(`  ${l}`);
}
console.log(`الدفع إلى main من الوكيل: ${s.config.allowAgentPushToMain ? "مسموح للمسارات غير الحرجة" : "ممنوع"}`);
if (s.approvalsMissing) console.log("⚠️ سجل الاعتمادات غير موجود: كل المسارات الحرجة مقفلة.");
