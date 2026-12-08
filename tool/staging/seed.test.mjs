// أداة تهيئة المشروع التجريبي: لا تكتب أبداً على مشروع إنتاج، ولا تمسح بيانات موجودة.
// كل اتصال محاكى، فلا اتصال بأي خدمة حقيقية.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { seed, assertStagingProject, STAFF, seedDocs } from "./seed.mjs";

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const pem = privateKey.export({ type: "pkcs8", format: "pem" });
const sa = (project_id) => ({ project_id, client_email: "seed@test", private_key: pem });

function fakeFetch({ settingsStatus }) {
  const calls = [];
  const impl = async (url, init = {}) => {
    const u = String(url);
    calls.push({ url: u, method: init.method || "GET" });
    if (u.endsWith("/settings/restaurant") && !init.method) return new Response("{}", { status: settingsStatus });
    if (u.includes("identitytoolkit")) {
      return new Response(JSON.stringify({ localId: `uid${calls.length}` }), { status: 200 });
    }
    return new Response("{}", { status: 200 });
  };
  return { impl, calls };
}

globalThis.fetch = async (url) => {
  if (String(url) === "https://oauth2.googleapis.com/token") {
    return new Response(JSON.stringify({ access_token: "t" }), { status: 200 });
  }
  throw new Error(`اتصال غير متوقع: ${url}`);
};

test("يرفض أي مشروع لا ينتهي بـ -staging", async () => {
  for (const p of ["melz-restaurant", "kababjik", "melz-staging-old", "", undefined]) {
    assert.throws(() => assertStagingProject(p));
  }
  assert.doesNotThrow(() => assertStagingProject("melz-staging"));
  const { impl, calls } = fakeFetch({ settingsStatus: 404 });
  await assert.rejects(seed({ sa: sa("melz-restaurant"), fetchImpl: impl, log: () => {} }));
  assert.equal(calls.length, 0);
});

test("لا يكتب شيئاً إن كانت الإعدادات موجودة", async () => {
  const { impl, calls } = fakeFetch({ settingsStatus: 200 });
  const r = await seed({ sa: sa("melz-staging"), fetchImpl: impl, log: () => {} });
  assert.equal(r.seeded, false);
  assert.deepEqual(calls.map((c) => c.method), ["GET"]);
});

test("مشروع فارغ: يكتب الإعدادات والأصناف وحسابي الموظفين على المشروع التجريبي فقط", async () => {
  const { impl, calls } = fakeFetch({ settingsStatus: 404 });
  const r = await seed({ sa: sa("melz-staging"), fetchImpl: impl, log: () => {} });
  assert.equal(r.seeded, true);
  const writes = calls.filter((c) => c.method !== "GET");
  assert.equal(writes.length, Object.keys(seedDocs()).length + STAFF.length * 2);
  assert.ok(calls.every((c) => c.url.includes("/projects/melz-staging/")));
});
