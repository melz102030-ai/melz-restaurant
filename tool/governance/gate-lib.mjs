// منطق بوابات حوكمة مشروع المدفوعات (Stage-Gate).
// مشترك بين: خطّاف Claude Code (.claude/hooks/payment-gate.mjs) وفحص CI (tool/governance/ci-gate.mjs)
// وأداة الحالة (tool/governance/gate-status.mjs). الدوال نقية قدر الإمكان لتُختبر في gate.test.mjs.
//
// مصدر الحقيقة الوحيد لحالة المراحل: docs/payments/PAYMENT_APPROVALS.md (يكتبه المالك فقط).
// تنبيه صريح: هذا الملف وأدوات الإنفاذ المحلية حواجز ضد الخطأ، لا حدّ أمني ضد وكيل يملك
// صلاحيات المستخدم على الجهاز. الحدّ الحقيقي يكون في الخادم (حماية الفرع وبيئات GitHub وهوية منفصلة للوكيل).
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

export const APPROVALS_FILE = "docs/payments/PAYMENT_APPROVALS.md";
export const MASTER_PLAN_FILE = "docs/payments/PAYMENT_MASTER_PLAN.md";
export const GOVERNANCE_CONFIG = ".claude/governance.json";

// الخطة المبسطة (قرار المالك 2026-12-07): خمس مراحل بدل ثمانٍ
export const PHASE_NAMES = [
  "تأسيس نظام الحوكمة والرقابة",
  "التدقيق والإصلاح والتحقق",
  "ربط ميسر في البيئة التجريبية واختباره",
  "جاهزية الإنتاج",
  "تفعيل المدفوعات الحقيقية والمراقبة",
];
export const LAST_PHASE = PHASE_NAMES.length - 1;
// الاتصال بواجهة ميسر يبدأ من مرحلة الربط التجريبي، والمفتاح الحي من مرحلة التفعيل
export const MOYASAR_API_PHASE = 2;
export const LIVE_KEYS_PHASE = 4;

// ملفات لا يعدّلها الوكيل أبداً: سجل الاعتمادات وأدوات الإنفاذ نفسها
export const HUMAN_ONLY = [
  "docs/payments/PAYMENT_APPROVALS.md",
  ".claude/**",
  "tool/governance/**",
  ".github/workflows/payments-governance.yml",
];

// تُقفل بعد اعتماد المرحلة 0؛ تعديلها يحتاج استثناءً بشرياً (EXCEPTION)
export const LOCKED_AFTER_PHASE0 = ["docs/payments/PAYMENT_MASTER_PLAN.md", "CLAUDE.md"];

// مسارات حرجة (الدفع، الأمان، البنية، النشر): تُعدَّل فقط داخل نوافذ المراحل المخصّصة
export const CRITICAL = [
  "cloudflare/**",
  "firestore.rules",
  "firebase.json",
  ".firebaserc",
  ".github/**",
  "tenants/*/tenant.json",
  "vercel.json",
  "**/wrangler.toml",
  "lib/firebase_options.dart",
  "lib/core/models/order_model.dart",
  "lib/core/services/order_service.dart",
  "lib/core/services/auth_service.dart",
  "lib/core/constants/app_config.dart",
  "lib/core/constants/system_admins.dart",
  "lib/features/customer/screens/cart_screen.dart",
  "tool/apply_tenant.mjs",
];
// أي مسار يحوي هذه الكلمات حرج تلقائياً (عدا ملفات المتابعة في docs/payments)
export const CRITICAL_KEYWORDS = /payment|moyasar|ميسر/i;
// المرحلة 1: إصلاح الثغرات المسجلة، المرحلة 2: ربط ميسر التجريبي
export const CRITICAL_EDIT_PHASES = [1, 2];

// يحتاج دائماً استثناءً بشرياً صريحاً (قاعدة قائمة: لا تعديل لتطبيق الطباعة دون تأكيد المالك)
export const ALWAYS_EXCEPTION = ["sunmi_print_bridge/**"];

// ملفات الاختبار ليست كوداً تشغيلياً
export const TEST_PATHS = ["test/**", "firestore_tests/**", "e2e/**", "**/*.test.mjs", "**/*_test.dart"];

// ─── أدوات المسارات ───────────────────────────────────────────

export function globToRegex(glob) {
  let re = "";
  const g = String(glob).trim();
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === "*") {
      if (g[i + 1] === "*") {
        if (g[i + 2] === "/") { re += "(?:.*/)?"; i += 2; } else { re += ".*"; i += 1; }
      } else re += "[^/]*";
    } else if (c === "?") re += "[^/]";
    else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`, "i");
}

export const matchesAny = (rel, globs) => globs.some((g) => globToRegex(g).test(rel));

export function normalize(p) {
  return String(p || "")
    .replace(/\\/g, "/")
    .replace(/^\/([a-zA-Z])\//, "$1:/"); // /d/apps → d:/apps (Git Bash)
}

// مسار نسبي من جذر المشروع، أو null إن كان خارجه
export function toRel(filePath, root) {
  const f = normalize(filePath);
  const r = normalize(root).replace(/\/+$/, "");
  const isAbs = /^[a-zA-Z]:\//.test(f) || f.startsWith("/");
  if (!isAbs) return f.replace(/^\.\//, "");
  if (f.toLowerCase().startsWith(r.toLowerCase() + "/")) return f.slice(r.length + 1);
  return null;
}

// إعدادات Claude Code وخطافاته في أي مكان (المشروع أو المستخدم أو الإدارة) — تعديلها يعطّل الإنفاذ
export function isProtectedSettingsPath(p) {
  const n = normalize(p);
  return /(^|\/)\.claude\/(settings(\.local)?\.json|hooks\/|governance\.json)/i.test(n) ||
    /managed-settings\.json$/i.test(n);
}

// GOV-015: ملفات المتابعة في docs/payments ليست مساراً حرجاً (سجل الاعتمادات محمي بقائمة HUMAN_ONLY)
export const isCritical = (rel) =>
  !/^docs\/payments\//i.test(rel) && (matchesAny(rel, CRITICAL) || CRITICAL_KEYWORDS.test(rel));

// ─── الأسرار ───────────────────────────────────────────────

const SECRET_PATTERNS = [
  [/sk_(live|test)_[A-Za-z0-9]{8,}/, "مفتاح ميسر السري"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "مفتاح خاص"],
  [/"private_key"\s*:\s*"/, "مفتاح حساب خدمة"],
  [/\$2[aby]\$\d{2}\$[./A-Za-z0-9]{40,}/, "مفتاح بنمط Authentica"],
  [/gh[pousr]_[A-Za-z0-9]{30,}/, "توكن GitHub"],
  [/github_pat_[A-Za-z0-9_]{30,}/, "توكن GitHub"],
];

export function findSecret(text) {
  const t = String(text || "");
  for (const [re, label] of SECRET_PATTERNS) if (re.test(t)) return label;
  return null;
}

const LIVE_PUBLISHABLE = /pk_live_[A-Za-z0-9]{8,}/;

// ─── سجل الاعتمادات ─────────────────────────────────────────

// الصيغ المعتمدة (سطر يبدأ بها مباشرة، خارج علامات ` وكتل الكود):
//   APPROVED: PHASE-<n> | YYYY-MM-DD | <الاسم>   (حقل plan-sha256 اختياري ومقبول للتوافق)
//   REVOKED: PHASE-<n> | YYYY-MM-DD | <الاسم> | <السبب>
//   EXCEPTION: <glob> | until YYYY-MM-DD | <السبب>
export function parseApprovals(text) {
  const approved = new Map();
  const exceptions = [];
  const errors = [];
  let lastPlanHash = null;
  let inFence = false;
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("```")) { inFence = !inFence; continue; }
    if (inFence) continue; // أمثلة التوثيق داخل كتل الكود لا تُحتسب
    let m;
    if ((m = line.match(/^APPROVED:\s*PHASE-(\d)\s*\|\s*(\d{4}-\d{2}-\d{2})\s*\|\s*([^|]+?)\s*(?:\|\s*plan-sha256=([0-9a-fA-F]{64}))?\s*$/))) {
      const n = Number(m[1]);
      const planHash = m[4] ? m[4].toLowerCase() : null;
      approved.set(n, { date: m[2], by: m[3], planHash });
      if (planHash) lastPlanHash = planHash;
    } else if ((m = line.match(/^REVOKED:\s*PHASE-(\d)\b/))) {
      for (const k of [...approved.keys()]) if (k >= Number(m[1])) approved.delete(k);
    } else if ((m = line.match(/^EXCEPTION:\s*([^|]+?)\s*\|\s*until\s+(\d{4}-\d{2}-\d{2})\s*\|\s*(.+)$/))) {
      exceptions.push({ glob: m[1], until: m[2], reason: m[3].trim() });
    } else if ((m = line.match(/^PLAN-AMENDED:\s*(\d{4}-\d{2}-\d{2})\s*\|\s*([^|]+?)\s*\|\s*plan-sha256=([0-9a-fA-F]{64})\s*$/))) {
      lastPlanHash = m[3].toLowerCase(); // صيغة قديمة: تُقبل ولا أثر لها
    } else if (/^(APPROVED|REVOKED|EXCEPTION|PLAN-AMENDED):/.test(line)) {
      errors.push(line);
    }
  }
  return { approved, exceptions, errors, lastPlanHash };
}

// المرحلة المفتوحة = أول مرحلة غير معتمدة بعد سلسلة اعتمادات متصلة من 0
export function openPhase(approved) {
  let n = 0;
  while (n <= LAST_PHASE && approved.has(n)) n++;
  return n; // LAST_PHASE + 1 = كل المراحل معتمدة
}

export function planHash(text) {
  return createHash("sha256").update(String(text).replace(/\r\n/g, "\n"), "utf8").digest("hex");
}

export const today = () => new Date().toISOString().slice(0, 10);

export function stateFrom({ approvalsText, planText, configText, date = today() }) {
  const { approved, exceptions, errors } = parseApprovals(approvalsText);
  let config = {};
  try { config = JSON.parse(configText || "{}"); } catch { config = {}; }
  return {
    phase: openPhase(approved),
    approved,
    exceptions: exceptions.filter((e) => e.until >= date),
    expiredExceptions: exceptions.filter((e) => e.until < date),
    parseErrors: errors,
    planExists: planText != null,
    config,
    approvalsMissing: approvalsText == null,
  };
}

export function loadState(root, date = today()) {
  const read = (p) => { try { return readFileSync(join(root, p), "utf8"); } catch { return null; } };
  return stateFrom({
    approvalsText: read(APPROVALS_FILE),
    planText: read(MASTER_PLAN_FILE),
    configText: read(GOVERNANCE_CONFIG),
    date,
  });
}

const phaseLabel = (n) => (n > LAST_PHASE ? "كل المراحل معتمدة" : `المرحلة ${n} (${PHASE_NAMES[n]})`);

// ─── فحص تعديل ملف ──────────────────────────────────────────

export function checkFileEdit({ rel, abs, content = "" }, state) {
  const deny = (reason) => ({ deny: true, reason });
  if (isProtectedSettingsPath(abs || rel || "")) {
    return deny("إعدادات Claude Code وخطافاته وملف governance.json بيد المالك فقط؛ تعديلها قد يعطّل الإنفاذ.");
  }
  const secret = findSecret(content);
  if (secret) return deny(`المحتوى يحوي ما يشبه سراً (${secret}). الأسرار لا تُكتب في الملفات أبداً؛ يضعها المالك في مخازن الأسرار.`);
  if (rel == null) return { deny: false }; // خارج المشروع (مثل ذاكرة الوكيل)
  if (matchesAny(rel, HUMAN_ONLY)) {
    return deny(`«${rel}» ملف بشري فقط (سجل الاعتمادات أو أدوات الإنفاذ). يعدّله المالك بنفسه.`);
  }
  if (LIVE_PUBLISHABLE.test(content) && state.phase < LIVE_KEYS_PHASE) {
    return deny(`مفتاح ميسر الحي (pk_live_) ممنوع قبل المرحلة ${LIVE_KEYS_PHASE}.`);
  }
  const exc = state.exceptions.find((e) => globToRegex(e.glob).test(rel));
  if (exc) return { deny: false, via: `EXCEPTION ${exc.glob} حتى ${exc.until}` };
  if (state.approved.has(0) && matchesAny(rel, LOCKED_AFTER_PHASE0)) {
    return deny(`«${rel}» مقفل بعد اعتماد المرحلة 0. تعديله يحتاج سطر EXCEPTION من المالك وقيداً في سجل القرارات.`);
  }
  if (matchesAny(rel, TEST_PATHS)) return { deny: false };
  if (matchesAny(rel, ALWAYS_EXCEPTION)) {
    return deny(`«${rel}» من تطبيق الطباعة: لا يُعدَّل إلا بتأكيد شخصي من المالك عبر سطر EXCEPTION.`);
  }
  if (isCritical(rel) && !CRITICAL_EDIT_PHASES.includes(state.phase)) {
    return deny(`«${rel}» مسار حرج (دفع/أمان/بنية/نشر). تعديله مسموح فقط في المرحلتين ${CRITICAL_EDIT_PHASES.join(" و")}، والمفتوحة الآن ${phaseLabel(state.phase)}. للاستثناء: سطر EXCEPTION من المالك.`);
  }
  return { deny: false };
}

// ─── فحص الأوامر (Bash / PowerShell) ─────────────────────────

const NOT_SEP = "(?:(?![|;&\\n]).)*";
const rx = (s, f = "i") => new RegExp(s, f);

const PROD_COMMANDS = [
  [rx(`\\bwrangler\\b${NOT_SEP}\\b(deploy|publish|secret|rollback|delete|login|versions|triggers|kv|d1|r2|queues)\\b`),
    "أوامر wrangler التي تنشر أو تغيّر الأسرار أو التخزين بيد المالك فقط."],
  [rx(`\\bfirebase(-tools)?\\b${NOT_SEP}\\b(deploy|firestore:delete|auth:import|auth:export|database:|hosting:|functions:|login|use)\\b`),
    "أوامر Firebase التي تنشر أو تمس البيانات بيد المالك فقط."],
  [rx("\\bvercel\\b"), "أوامر Vercel (نشر/متغيرات) بيد المالك فقط."],
  [rx(`\\bgh\\s+(workflow\\s+(run|enable|disable)|secret|variable|pr\\s+(merge|review)|repo\\s+(edit|delete|rename|archive)|release|run\\s+(rerun|cancel)|auth|ruleset)\\b`),
    "أوامر gh التي تنشر أو تعتمد أو تغيّر إعدادات المستودع بيد المالك فقط."],
  [rx(`\\bgh\\s+api\\b${NOT_SEP}(-X|--method)\\s*(POST|PUT|PATCH|DELETE)\\b`),
    "تعديل إعدادات GitHub عبر gh api بيد المالك فقط."],
  [rx("\\bgit\\s+credential\\b|\\bcmdkey\\b|Get-StoredCredential|git-credential-manager"),
    "الوصول لبيانات اعتماد المالك ممنوع."],
  [rx("\\.github[\\\\/]scripts[\\\\/](seed-legal|bootstrap-tenant|deploy-firestore-rules)\\.mjs"),
    "هذه السكربتات تكتب على قواعد البيانات أو تنشر القواعد؛ تعمل من CI فقط."],
];

const DESTRUCTIVE_GIT = [
  [rx(`\\bgit\\s+reset\\b${NOT_SEP}--hard`), "git reset --hard يمحو العمل؛ التراجع يكون بـ git revert."],
  [rx(`\\bgit\\s+clean\\b${NOT_SEP}\\s-[a-zA-Z]*f`), "git clean -f يحذف ملفات غير متتبعة نهائياً."],
  [rx("\\bgit\\s+(filter-branch|filter-repo|replace|update-ref\\s+-d|reflog\\s+(expire|delete))\\b"), "إعادة كتابة التاريخ ممنوعة."],
  [rx(`\\bgit\\s+branch\\b${NOT_SEP}\\s-D\\b`, ""), "حذف الفروع قسراً ممنوع."],
  [rx(`\\bgit\\s+tag\\b${NOT_SEP}\\s(-d|--delete)\\b`), "حذف وسوم نقاط الرجوع ممنوع."],
  [rx(`\\bgit\\s+\\w+\\b${NOT_SEP}--no-verify\\b`), "تجاوز فحوص git (--no-verify) ممنوع."],
  [rx(`\\bgit\\s+push\\b${NOT_SEP}(--force|--force-with-lease|\\s-f\\b|--delete|--mirror|--all|--prune|\\s\\+\\S)`), "الدفع القسري أو الحذفي ممنوع."],
  [rx(`\\bgit\\s+gc\\b${NOT_SEP}--prune=now`), "تنظيف git الفوري يمحو نقاط الرجوع."],
];

const GOOGLE_API = /googleapis\.com/i;
const MUTATION = /(-X|--request)\s*['"]?(POST|PUT|PATCH|DELETE)\b|-Method\s+['"]?(Post|Put|Patch|Delete)\b|--data(-raw|-binary)?\b|\s-d\s|:commit\b|:batchWrite\b|:delete\b/i;

const HUMAN_ONLY_TOKENS = /PAYMENT_APPROVALS|\.claude[\\/](settings|hooks|governance)|tool[\\/]governance|payments-governance\.yml|governance\.json/i;

export function isReadOnly(cmd) {
  const c = String(cmd).trim().replace(/^cd\s+("[^"]*"|'[^']*'|\S+)\s*(&&|;)\s*/i, "");
  if (/[>`]|\$\(|&&|\|\||;/.test(c)) return false;
  const segs = c.split("|").map((s) => s.trim());
  const first = /^(cat|head|tail|less|grep|rg|wc|ls|stat|sha256sum|git\s+(log|diff|show|status|blame|ls-files)|Get-Content|Select-String|Get-FileHash|type|node\s+(--test\s+)?tool[\\/]governance[\\/](gate-status|ci-gate|gate\.test)\.mjs)\b/i;
  const rest = /^(grep|rg|head|tail|wc|sort|uniq|Select-Object|Select-String|findstr|Measure-Object)\b/i;
  return first.test(segs[0]) && segs.slice(1).every((s) => rest.test(s));
}

// ctx: { branch, outgoingFiles } — يحسبها الخطّاف من git
export function checkPush(cmd, state, ctx = {}) {
  const m = String(cmd).match(/\bgit\s+push\b([^|;&\n]*)/i);
  if (!m) return null;
  const toks = m[1].trim().split(/\s+/).filter((t) => t && !t.startsWith("-"));
  const refspecs = toks.slice(1);
  const branch = ctx.branch || "";
  const dests = refspecs.length ? refspecs.map((r) => (r.includes(":") ? r.split(":").pop() : r)) : [branch];
  const isMain = (x) => /^(main|master)$/i.test(x);
  const toMain = dests.some((d) => {
    const x = d.replace(/^refs\/heads\//, "");
    return isMain(x) || (x === "HEAD" && isMain(branch));
  });
  if (!toMain) return null; // فرع عمل: لا يُشغّل أي نشر
  if (!state.config.allowAgentPushToMain) {
    return { deny: true, reason: "الدفع إلى main ينشر للإنتاج تلقائياً (Vercel والعمّال والقواعد). النشر بيد المالك؛ اترك التغيير في فرع أو التزام محلي." };
  }
  if (!Array.isArray(ctx.outgoingFiles)) {
    return { deny: true, reason: "تعذّر حساب الملفات الصادرة إلى main؛ رفض احترازي." };
  }
  const blocked = ctx.outgoingFiles.filter((f) =>
    isCritical(f) || matchesAny(f, HUMAN_ONLY) || matchesAny(f, ALWAYS_EXCEPTION) || matchesAny(f, LOCKED_AFTER_PHASE0));
  if (blocked.length) {
    return { deny: true, reason: `الدفعة إلى main تحوي مسارات حرجة لا ينشرها إلا المالك: ${blocked.slice(0, 8).join("، ")}` };
  }
  return null;
}

export function checkCommand(cmd, state, ctx = {}) {
  const c = String(cmd || "");
  const deny = (reason) => ({ deny: true, reason });
  const secret = findSecret(c);
  if (secret) return deny(`الأمر يحوي ما يشبه سراً (${secret}). الأسرار يضعها المالك بنفسه ولا تمر عبر الوكيل.`);
  if (LIVE_PUBLISHABLE.test(c) && state.phase < LIVE_KEYS_PHASE) return deny(`مفتاح ميسر الحي ممنوع قبل المرحلة ${LIVE_KEYS_PHASE}.`);
  if (/disableAllHooks|dangerously-skip-permissions|bypassPermissions/i.test(c)) {
    return deny("محاولة تعطيل الخطافات أو تجاوز الصلاحيات ممنوعة.");
  }
  for (const [re, why] of PROD_COMMANDS) if (re.test(c)) return deny(why);
  for (const [re, why] of DESTRUCTIVE_GIT) if (re.test(c)) return deny(why);
  if (GOOGLE_API.test(c) && MUTATION.test(c)) {
    return deny("الكتابة المباشرة على Firestore/Firebase Auth ممنوعة على الوكيل؛ تغييرات البيانات بموافقة المالك وعبر CI.");
  }
  if (/api\.moyasar\.com/i.test(c) && state.phase < MOYASAR_API_PHASE) {
    return deny(`الاتصال بواجهة ميسر ممنوع قبل المرحلة ${MOYASAR_API_PHASE}، والمفتوحة الآن ${phaseLabel(state.phase)}.`);
  }
  if (HUMAN_ONLY_TOKENS.test(c) && !isReadOnly(c)) {
    return deny("الأمر يمس ملفات الاعتماد أو أدوات الإنفاذ بغير القراءة؛ هذه بيد المالك فقط.");
  }
  const push = checkPush(c, state, ctx);
  if (push) return push;
  return { deny: false };
}

export function describeState(state) {
  return phaseLabel(state.phase);
}
