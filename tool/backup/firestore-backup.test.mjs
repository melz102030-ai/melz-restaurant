// اختبار النسخة الاحتياطية على محاكي Firestore (مشروع تجريبي منفصل). يعمل داخل:
//   firebase emulators:exec --only firestore "node --test tool/backup/firestore-backup.test.mjs"
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PROJECT = "demo-backup-test";
const HOST = "127.0.0.1:8080";
const DOCS = `http://${HOST}/v1/projects/${PROJECT}/databases/(default)/documents`;
const SCRIPT = new URL("./firestore-backup.mjs", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

async function put(path, fields) {
  const res = await fetch(`${DOCS}/${path}`, {
    method: "PATCH",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) throw new Error(`put ${path}: ${res.status}`);
}

const at = (daysAgo) => ({ timestampValue: new Date(Date.now() - daysAgo * 86400000).toISOString() });

function backup(mode) {
  const out = join(mkdtempSync(join(tmpdir(), "fsb-")), `${mode}.json`);
  execFileSync(process.execPath, [SCRIPT, mode, out], {
    env: { ...process.env, FIRESTORE_EMULATOR_HOST: HOST, BACKUP_PROJECT: PROJECT },
  });
  return JSON.parse(readFileSync(out, "utf8"));
}

before(async () => {
  await put("settings/restaurant", { isOpen: { booleanValue: true } });
  await put("menu_items/a", { name: { stringValue: "صنف" } });
  await put("orders/old", { status: { stringValue: "delivered" }, updatedAt: at(10) });
  await put("orders/new", { status: { stringValue: "pending" }, updatedAt: at(0) });
});

test("SEC-012: النسخة الكاملة تحوي كل المجموعات وكل المستندات", () => {
  const b = backup("full");
  assert.deepEqual(b.counts, { menu_items: 1, orders: 2, settings: 1 });
  assert.equal(b.mode, "full");
  const ids = b.collections.orders.map((d) => d.name.split("/").pop()).sort();
  assert.deepEqual(ids, ["new", "old"]);
  assert.equal(b.collections.settings[0].fields.isOpen.booleanValue, true);
});

test("SEC-012: النسخة اليومية تأخذ الطلبات الحديثة فقط وباقي المجموعات كاملة", () => {
  const b = backup("recent");
  assert.deepEqual(b.counts, { menu_items: 1, orders: 1, settings: 1 });
  assert.equal(b.collections.orders[0].name.split("/").pop(), "new");
});
