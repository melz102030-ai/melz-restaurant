// اختبارات منطق البوابات: node --test tool/governance/gate.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  globToRegex, toRel, parseApprovals, openPhase, planHash, stateFrom,
  checkFileEdit, checkCommand, isReadOnly, isCritical, LAST_PHASE,
} from "./gate-lib.mjs";

const ROOT = "d:/apps/melz";
// نصوص بنمط المفاتيح تُركَّب وقت التشغيل حتى لا يرفضها الخطّاف عند كتابة هذا الملف
const SK = ["sk", "test", "abcdefghij123"].join("_");
const PK_LIVE = ["pk", "live", "abcdefghij12"].join("_");
const PK_TEST = ["pk", "test", "abcdefghij12"].join("_");
const st = (approvals = "", extra = {}) =>
  stateFrom({ approvalsText: approvals, planText: "plan", configText: extra.config ?? "{}", date: "2026-12-06" });
const edit = (rel, state, content = "") => checkFileEdit({ rel, abs: `${ROOT}/${rel}`, content }, state);
const approvedThrough = (n) =>
  Array.from({ length: n + 1 }, (_, i) => `APPROVED: PHASE-${i} | 2026-12-06 | المالك`).join("\n");
// حالة تكون فيها المرحلة n مفتوحة
const atPhase = (n) => st(n === 0 ? "" : approvedThrough(n - 1));

test("خمس مراحل", () => {
  assert.equal(LAST_PHASE, 4);
  assert.equal(openPhase(parseApprovals(approvedThrough(4)).approved), 5);
});

test("glob", () => {
  assert.ok(globToRegex("cloudflare/**").test("cloudflare/lean-payments/worker.js"));
  assert.ok(globToRegex("**/wrangler.toml").test("wrangler.toml"));
  assert.ok(globToRegex("**/wrangler.toml").test("cloudflare/lean-payments/wrangler.toml"));
  assert.ok(globToRegex("tenants/*/tenant.json").test("tenants/kababjik/tenant.json"));
  assert.ok(!globToRegex("tenants/*/tenant.json").test("tenants/kababjik/web/favicon.png"));
});

test("toRel: ويندوز وGit Bash وخارج المشروع", () => {
  assert.equal(toRel("D:\\apps\\melz\\lib\\a.dart", ROOT), "lib/a.dart");
  assert.equal(toRel("/d/apps/melz/lib/a.dart", ROOT), "lib/a.dart");
  assert.equal(toRel("C:\\Users\\ME\\.claude\\projects\\x\\memory\\m.md", ROOT), null);
});

test("الاعتمادات: المرحلة المفتوحة تتطلب سلسلة متصلة", () => {
  assert.equal(openPhase(parseApprovals("").approved), 0);
  assert.equal(openPhase(parseApprovals(approvedThrough(0)).approved), 1);
  // اعتماد المرحلة 2 دون 1 لا يفتح شيئاً
  assert.equal(openPhase(parseApprovals("APPROVED: PHASE-0 | 2026-12-06 | م\nAPPROVED: PHASE-2 | 2026-12-06 | م").approved), 1);
  // الأمثلة داخل علامات ` لا تُحتسب
  assert.equal(openPhase(parseApprovals("`APPROVED: PHASE-0 | 2026-12-06 | م`").approved), 0);
  // ولا داخل كتل الكود، ولا تُعد أخطاء صيغة
  const fenced = parseApprovals("```\nAPPROVED: PHASE-0 | 2026-12-07 | اسمك\n```");
  assert.equal(openPhase(fenced.approved), 0);
  assert.equal(fenced.errors.length, 0);
  // السطر القديم مع البصمة ما زال مقبولاً
  assert.equal(openPhase(parseApprovals(`APPROVED: PHASE-0 | 2026-12-06 | م | plan-sha256=${"a".repeat(64)}`).approved), 1);
  // السحب يعيد المرحلة
  assert.equal(openPhase(parseApprovals(approvedThrough(3) + "\nREVOKED: PHASE-2 | 2026-12-07 | م | سبب").approved), 2);
});

test("بصمة الخطة لا تتأثر بنهايات الأسطر", () => {
  assert.equal(planHash("a\r\nb\r\n"), planHash("a\nb\n"));
});

test("GOV-015: ملفات المتابعة في docs/payments مسموحة، وسجل الاعتمادات لا", () => {
  for (const n of [0, 1, 3]) {
    for (const f of ["docs/payments/PAYMENT_PROGRESS.md", "docs/payments/PAYMENT_TEST_REGISTER.md", "docs/payments/audits/PHASE1_AUDIT.md"]) {
      assert.ok(!edit(f, atPhase(n)).deny, `${f} @${n}`);
    }
    assert.ok(edit("docs/payments/PAYMENT_APPROVALS.md", atPhase(n)).deny);
  }
  assert.ok(!isCritical("docs/payments/PAYMENT_CHANGELOG.md"));
  assert.ok(isCritical("lib/core/services/payment_service.dart"));
});

test("الخطة الرئيسية مسموحة قبل اعتماد المرحلة 0 ومقفلة بعده", () => {
  assert.ok(!edit("docs/payments/PAYMENT_MASTER_PLAN.md", atPhase(0)).deny);
  assert.ok(edit("docs/payments/PAYMENT_MASTER_PLAN.md", atPhase(1)).deny);
});

test("ملفات بشرية فقط مرفوضة دائماً", () => {
  const s = st(approvedThrough(3));
  for (const f of ["docs/payments/PAYMENT_APPROVALS.md", ".claude/settings.json", ".claude/hooks/payment-gate.mjs", "tool/governance/gate-lib.mjs", ".github/workflows/payments-governance.yml"]) {
    assert.ok(edit(f, s).deny, f);
  }
  assert.ok(checkFileEdit({ rel: null, abs: "C:/Users/ME/.claude/settings.json", content: "" }, s).deny);
});

test("المسارات الحرجة مفتوحة في المرحلتين 1 و2 فقط", () => {
  const f = "cloudflare/lean-payments/worker.js";
  for (const n of [0, 3, 4]) assert.ok(edit(f, atPhase(n)).deny, `phase ${n}`);
  for (const n of [1, 2]) assert.ok(!edit(f, atPhase(n)).deny, `phase ${n}`);
  assert.ok(isCritical("lib/core/services/moyasar_service.dart"));
});

test("الاستثناء الساري يفتح المسار، والمنتهي لا", () => {
  const f = "firestore.rules";
  assert.ok(!edit(f, st("EXCEPTION: firestore.rules | until 2026-12-10 | إصلاح عاجل")).deny);
  assert.ok(edit(f, st("EXCEPTION: firestore.rules | until 2026-12-01 | منتهٍ")).deny);
});

test("تطبيق الطباعة يحتاج استثناءً حتى في نافذة المسارات الحرجة", () => {
  assert.ok(edit("sunmi_print_bridge/app/Main.kt", atPhase(1)).deny);
});

test("الكود العادي والاختبارات مسموحة", () => {
  assert.ok(!edit("lib/features/customer/screens/profile_screen.dart", st()).deny);
  assert.ok(!edit("cloudflare/lean-payments/pricing.test.mjs", st()).deny);
});

test("CLAUDE.md يُقفل بعد اعتماد المرحلة 0", () => {
  assert.ok(!edit("CLAUDE.md", st()).deny);
  assert.ok(edit("CLAUDE.md", st(approvedThrough(0))).deny);
});

test("الأسرار في المحتوى مرفوضة، والمفتاح الحي قبل المرحلة 4", () => {
  assert.ok(edit("lib/a.dart", st(), `const k = '${SK}';`).deny);
  assert.ok(edit("lib/a.dart", atPhase(3), PK_LIVE).deny);
  assert.ok(!edit("lib/a.dart", atPhase(4), PK_LIVE).deny);
  assert.ok(!edit("lib/a.dart", st(), PK_TEST).deny);
});

test("أوامر الإنتاج مرفوضة", () => {
  const s = st();
  for (const c of [
    "npx wrangler deploy --env kababjik",
    "cd cloudflare && npx wrangler secret put X",
    "npx firebase deploy --only firestore:rules",
    "vercel --prod",
    "gh workflow run build-web.yml",
    "gh api -X PUT repos/o/r/branches/main/protection",
    "git credential fill",
    "node .github/scripts/seed-legal.mjs",
    "curl -X PATCH https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents/x",
    "Invoke-RestMethod -Method Post -Uri https://firestore.googleapis.com/v1/x:commit",
    "git reset --hard HEAD~1",
    "git push --force origin main",
    "git commit --no-verify -m x",
    "echo '{\"disableAllHooks\": true}' > .claude/settings.local.json",
  ]) assert.ok(checkCommand(c, s).deny, c);
});

test("ميسر قبل المرحلة 2 مرفوض، وبعدها مسموح بمفتاح غير مكتوب", () => {
  assert.ok(checkCommand("curl https://api.moyasar.com/v1/payments", atPhase(1)).deny);
  assert.ok(!checkCommand("curl https://api.moyasar.com/v1/payments", atPhase(2)).deny);
  assert.ok(checkCommand(`curl -u ${SK}: https://api.moyasar.com/v1/payments`, atPhase(2)).deny);
});

test("ملفات الإنفاذ: القراءة مسموحة والكتابة لا", () => {
  const s = st();
  assert.ok(!checkCommand("cat docs/payments/PAYMENT_APPROVALS.md", s).deny);
  assert.ok(!checkCommand("cd /d/apps/melz && git log -- tool/governance | head -5", s).deny);
  assert.ok(!checkCommand("node tool/governance/gate-status.mjs", s).deny);
  assert.ok(checkCommand("echo x >> docs/payments/PAYMENT_APPROVALS.md", s).deny);
  assert.ok(checkCommand("sed -i 's/a/b/' tool/governance/gate-lib.mjs", s).deny);
  assert.ok(checkCommand("git checkout -- docs/payments/PAYMENT_APPROVALS.md", s).deny);
  assert.ok(isReadOnly("grep -n APPROVED docs/payments/PAYMENT_APPROVALS.md"));
});

test("الدفع إلى main مرفوض افتراضياً، وفروع العمل مسموحة", () => {
  const s = st();
  assert.ok(checkCommand("git push", s, { branch: "main" }).deny);
  assert.ok(checkCommand("git push origin main", s, { branch: "payments/phase-1" }).deny);
  assert.ok(checkCommand("git push origin HEAD:main", s, { branch: "x" }).deny);
  assert.ok(!checkCommand("git push -u origin governance/phase-0", s, { branch: "governance/phase-0" }).deny);
  assert.ok(!checkCommand("git status", s).deny);
});

test("مع السماح بالدفع إلى main: تُرفض الدفعات التي تحوي مسارات حرجة", () => {
  const s = st("", { config: '{"allowAgentPushToMain": true}' });
  assert.ok(!checkCommand("git push", s, { branch: "main", outgoingFiles: ["lib/features/customer/screens/home.dart"] }).deny);
  assert.ok(!checkCommand("git push", s, { branch: "main", outgoingFiles: ["docs/payments/PAYMENT_PROGRESS.md"] }).deny);
  assert.ok(checkCommand("git push", s, { branch: "main", outgoingFiles: ["firestore.rules"] }).deny);
  assert.ok(checkCommand("git push", s, { branch: "main", outgoingFiles: ["docs/payments/PAYMENT_APPROVALS.md"] }).deny);
  assert.ok(checkCommand("git push", s, { branch: "main" }).deny); // لم تُحسب الملفات
});
