// محاكاة لقراءة Firestore وحفظه المشروط (batchGet وcommit) لعدّادات رمز التحقق في الاختبارات.
// تحفظ لكل مستند نسخة (updateTime)، وترفض الحفظ إن تغيّر المستند بعد قراءته كما يفعل Firestore.
// ليست ملف اختبار، تستوردها ملفات الاختبار.

const GUARD = "/otp_guard/";

export function fakeFirestore() {
  const docs = new Map(); // الاسم الكامل ← { fields, updateTime }
  let clock = 0;
  const state = { docs, failReads: false, failCommits: false, reads: 0, commits: 0 };

  // يُرجع الطلب للمهمة التالية، فتتداخل الطلبات المتزامنة كما في الواقع
  const tick = () => new Promise((r) => setImmediate(r));

  state.handle = async (url, init = {}) => {
    const u = String(url);
    const body = init.body ? JSON.parse(init.body) : {};
    if (u.endsWith(":batchGet") && (body.documents ?? []).every((n) => n.includes(GUARD))) {
      await tick();
      state.reads++;
      if (state.failReads) return new Response("unavailable", { status: 503 });
      return Response.json(body.documents.map((name) => {
        const d = docs.get(name);
        return d ? { found: { name, fields: d.fields, updateTime: d.updateTime } } : { missing: name };
      }));
    }
    const writes = body.writes ?? [];
    const target = (w) => w.update?.name ?? w.delete;
    if (u.endsWith(":commit") && writes.length && writes.every((w) => target(w).includes(GUARD))) {
      await tick();
      state.commits++;
      if (state.failCommits) return new Response("unavailable", { status: 503 });
      for (const w of writes) {
        const cur = docs.get(target(w));
        const pre = w.currentDocument ?? {};
        if (pre.exists === false && cur) return new Response("ALREADY_EXISTS", { status: 409 });
        if (pre.updateTime && cur?.updateTime !== pre.updateTime) {
          return new Response("FAILED_PRECONDITION", { status: 400 });
        }
      }
      for (const w of writes) {
        if (w.delete) docs.delete(w.delete);
        else docs.set(w.update.name, { fields: w.update.fields, updateTime: `t${++clock}` });
      }
      return Response.json({ writeResults: writes.map(() => ({})) });
    }
    return null;
  };

  // قيمة حقل عددي في مستند، للتحقق في الاختبارات
  state.number = (id, field) => {
    const entry = [...docs.entries()].find(([name]) => name.endsWith(`${GUARD}${id}`));
    const v = entry?.[1].fields?.[field];
    return v ? Number(v.doubleValue ?? v.integerValue) : undefined;
  };
  state.ids = () => [...docs.keys()].map((n) => n.split("/").pop());
  return state;
}
