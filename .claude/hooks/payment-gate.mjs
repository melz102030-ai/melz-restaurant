// خطّاف PreToolUse لبوابات حوكمة المدفوعات. يُستدعى قبل كل Edit/Write/Bash/PowerShell.
// الرفض = خروج بالرمز 2 مع السبب على stderr (يصل للوكيل ولا يُنفَّذ الأمر).
// يفشل مغلقاً: أي خطأ داخلي = رفض. (إن لم يوجد node أصلاً فالخطّاف لا يعمل — مخاطرة موثقة GOV-009.)
import { execFileSync } from "node:child_process";
import {
  loadState, checkFileEdit, checkCommand, toRel, normalize, describeState,
} from "../../tool/governance/gate-lib.mjs";

function block(reason, state) {
  const where = state ? `\nالمرحلة المفتوحة: ${describeState(state)}. الحالة: node tool/governance/gate-status.mjs` : "";
  process.stderr.write(`[بوابة حوكمة المدفوعات] مرفوض: ${reason}${where}\n`);
  process.exit(2);
}

function gitCtx(root, command) {
  if (!/\bgit\s+push\b/i.test(command || "")) return {};
  const run = (...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8" }).trim();
  const ctx = {};
  try { ctx.branch = run("rev-parse", "--abbrev-ref", "HEAD"); } catch {}
  try {
    ctx.outgoingFiles = run("log", "origin/main..HEAD", "--name-only", "--format=").split("\n").filter(Boolean);
  } catch {}
  return ctx;
}

let state = null;
try {
  const chunks = [];
  for await (const ch of process.stdin) chunks.push(ch);
  const input = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  state = loadState(root);
  const tool = input.tool_name || "";
  const ti = input.tool_input || {};
  let res = { deny: false };

  if (["Edit", "Write", "MultiEdit", "NotebookEdit"].includes(tool)) {
    const fp = ti.file_path || ti.notebook_path || "";
    const content = [ti.content, ti.new_string, ti.new_source, ...(Array.isArray(ti.edits) ? ti.edits.map((e) => e.new_string) : [])]
      .filter((x) => typeof x === "string").join("\n");
    res = checkFileEdit({ rel: toRel(fp, root), abs: normalize(fp), content }, state);
  } else if (tool === "Bash" || tool === "PowerShell") {
    res = checkCommand(ti.command, state, gitCtx(root, ti.command));
  }

  if (res.deny) block(res.reason, state);
  process.exit(0);
} catch (e) {
  block(`خطأ داخلي في الخطّاف (رفض احترازي): ${e && e.message ? e.message : e}`, state);
}
