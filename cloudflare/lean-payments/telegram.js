// بوت تيليجرام للإدارة (بطلب المالك 2026-12-12): تنبيهات، وأجوبة من النظام.
// قراءة فقط: لا يلغي طلباً، ولا يسترجع مبلغاً، ولا يغيّر إعداداً من تيليجرام.
// لا يرسل اسم عميل ولا جواله، فالمجموعة خارج نظامنا. ولا يجيب إلا المجموعة المربوطة.
import { paymentList, isOnlineMethod, onlinePaymentsMode, safeEqual, secretKeyOk, toHalalas } from "./payments.js";
import { isRestaurantOpen } from "./pricing.js";
import { dayRange, riyadhDay } from "./reconcile.js";
import { hasAdminPermission } from "./staff.js";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const RIYADH = 3 * HOUR;

export const UNCONFIRMED_AFTER_MS = 5 * MINUTE;
export const REFUND_REMINDER_MS = 2 * HOUR;
export const OUTSIDE_REFUND_AFTER_MS = 3 * MINUTE;
const LINK_CODE_MS = 10 * MINUTE;
const LINK_ATTEMPTS = 5;
// سقف الرسائل في الدورة الواحدة. ما زاد يُرسل في التالية
const MAX_SENDS = 5;
// بعدها لا تُتابع الحالة، فلا تُقرأ بلا نهاية
const FOLLOW_FOR_MS = 14 * DAY;

// أصناف غير متوفرة ولم يُسجَّل رد العميل: الطلب موقوف في المطبخ
export const WAITING_AFTER_MS = 5 * MINUTE;
const WAITING_WINDOW_MS = 6 * HOUR;
const isWaiting = (o) => (o.unavailableItemIds ?? []).length > 0 && ["pending", "confirmed", "preparing", "ready"].includes(o.status);

// طلب تجاوز وقته المتوقع ولم يجهز (بطلب المالك 2026-12-19): رسالة عند انتهاء الوقت، وتذكير
// بعد 10 دقائق. خارج النافذة لا يُرسل، فلا تتكدس رسائل طلبات قديمة بعد تشغيل النوع
export const LATE_REMINDER_MS = 10 * MINUTE;
const LATE_WINDOW_MS = 10 * MINUTE;
// تقرير المبيعات يُرسل خلال نصف ساعة من نهاية العمل، وبعدها يفوت (D-038)
const DAILY_WINDOW_MS = 30 * MINUTE;
const PREP_STATUSES = ["pending", "confirmed", "preparing"];
// نهاية مهلة المطابقة الليلية: 4:20 فجراً بتوقيت الرياض
const NIGHTLY_END_MS = HOUR + 20 * MINUTE;
// نتيجة المطابقة السليمة تُرسل كل ليلة خلال ساعتين من نهاية المهلة، وبعدها تفوت (D-045)
const RECON_RESULT_WINDOW_MS = 2 * HOUR;

export const ALERTS = ["staff", "waiting", "unconfirmed", "mismatch", "refund", "support", "balance", "reconciliation", "reads", "late", "daily"];

const reply = (status, body) => ({ status, body });
const money = (v) => `${Number(v ?? 0).toFixed(2)} ر.س`;
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
const number = (o) => (o?.orderNumber ? `#${o.orderNumber}` : `#${String(o?.id ?? "").slice(-6)}`);
const reference = (id) => String(id ?? "").split("-").pop().slice(-12);
const METHODS = { cash: "نقداً", mada: "مدى", applePay: "Apple Pay", manualBankTransfer: "تحويل بنكي", card: "بطاقة" };
const STATUSES = {
  pending: "قيد الانتظار", confirmed: "قيد التحضير", preparing: "قيد التحضير", ready: "جاهز",
  outForDelivery: "في الطريق", delivered: "تم التسليم", cancelled: "ملغى",
};

// المستحق للعميل من دفعته الإلكترونية، كما في تبويب «استرجاع»
export function refundDue(o) {
  if (!isOnlineMethod(o.paymentMethod) || o.paymentStatus !== "paid") return 0;
  const kept = o.status === "cancelled" ? 0 : toHalalas(o.total ?? 0);
  return Math.max(0, toHalalas(o.paidAmount ?? o.total ?? 0) - kept - toHalalas(o.refundedAmount ?? 0) -
    toHalalas(o.manualRefundedAmount ?? 0)) / 100;
}

// ميسر تسترد مرة واحدة للدفعة، فالباقي بعدها يرجعه المطعم بنفسه (PAY-006)
const byHand = (o) => refundDue(o) > 0 && o.refundedAmount > 0;

// ─── رصيد رسائل التحقق ──────────────────────────────────────────────────────
// عند 20 ثم 15 ثم 10 ثم 5 ثم كل نقص نقطة. alerted: آخر حد نُبّه عليه
const STEPS = [0, 1, 2, 3, 4, 5, 10, 15, 20];

export function balanceStep(alerted, value) {
  const level = STEPS.find((s) => Math.max(0, Math.floor(value)) <= s) ?? null;
  if (level === null) return { alert: false, alerted: null };
  return { alert: alerted === null || alerted === undefined || level < alerted, alerted: level };
}

// كلما اقترب الرصيد من النفاد زاد تكرار السؤال
// أقل من الدقائق الكاملة بقليل: الجدولة تسبق موعدها أو تتأخر ثوانيَ
const balanceEvery = (value) => -20_000 + (value === null || value === undefined || value > 40 ? 30 : value > 20 ? 10 : 2) * MINUTE;

// ─── قراءات قاعدة البيانات ──────────────────────────────────────────────────
// الحد المجاني اليومي في Firestore، ويتجدد عند منتصف الليل بتوقيت المحيط الهادئ
export const READS_LIMIT = 50_000;
const READ_STEPS = [90, 75, 50];
const count = (n) => Math.round(n).toLocaleString("en-US");
const readsLine = (value) => `قراءات قاعدة البيانات اليوم: ${count(value)} من ${count(READS_LIMIT)} (${Math.round((value / READS_LIMIT) * 100)}%)`;

export function quotaDayStart(now) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles", hourCycle: "h23", hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(now);
  const part = (type) => Number(parts.find((p) => p.type === type).value);
  return new Date(now.getTime() - ((part("hour") * 60 + part("minute")) * 60 + part("second")) * 1000 - now.getUTCMilliseconds());
}

// ─── التنبيهات ──────────────────────────────────────────────────────────────

async function send(ctx, chatId, text, { keyboard, replyTo } = {}) {
  const title = ctx.env.FIREBASE_PROJECT_ID?.endsWith("-staging") ? "[تجريبي] " : "";
  return ctx.telegram("sendMessage", {
    chat_id: chatId,
    text: (title + text).slice(0, 4000),
    ...(keyboard && { reply_markup: keyboard }),
    // إن حُذفت الرسالة الأصلية يصل الرد رسالة مستقلة
    ...(replyTo && { reply_parameters: { message_id: replyTo, allow_sending_without_reply: true } }),
  });
}

// تنبيه فوري من خارج الدورة (كبلوغ سقف رسائل التحقق): رسالة واحدة لكل مفتاح، يُحجز قبل
// الإرسال ويُفك إن تعذّر. يُحفظ مغلقاً، فلا تتابعه الدورة ولا ترد عليه
export async function sendOnceAlert(ctx, key, kind, text) {
  const { store, now } = ctx;
  const config = await store.getTelegram();
  if (!config?.chatId || config.alerts?.[kind] === false) return false;
  if (!(await store.claimAlert(key, { kind, ref: key, amount: null, remindAt: null, createdAt: now, open: false }))) return false;
  const res = await send(ctx, config.chatId, text);
  if (!res.ok) {
    await store.releaseAlert(key);
    return false;
  }
  return true;
}

// يفتح تبويب «استرجاع» في الإدارة. بلا عنوان للإدارة لا زر
const refundsButton = (env) => (env.ADMIN_URL
  ? { inline_keyboard: [[{ text: "فتح الاسترجاع", url: `${env.ADMIN_URL}/#/admin/orders?tab=refunds` }]] }
  : undefined);

const DIFF_LABELS = {
  "payment-without-order": "دفعة بلا طلب",
  "paid-not-confirmed": "مدفوعة ولم تتأكد عندنا",
  "duplicate-payment": "دفعة مكررة",
  amount: "المبلغ مختلف",
  refund: "الاسترجاع مختلف",
  "order-without-payment": "طلب بلا دفعة",
};

function diffLines(doc) {
  const lines = (doc.diffs ?? []).slice(0, 8).map((d) =>
    `• ${DIFF_LABELS[d.type] ?? d.type}${d.orderNumber ? ` #${d.orderNumber}` : ""}: ` +
    [d.ours !== null && `عندنا ${money(d.ours)}`, d.moyasar !== null && `في ميسر ${money(d.moyasar)}`].filter(Boolean).join("، "));
  return lines.join("\n");
}

const shortHash = (text) => {
  let h = 5381;
  for (const c of String(text ?? "")) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
};

// كل حالة برسالة واحدة: يُحجز مفتاحها قبل الإرسال، ويُفك إن تعذّر الإرسال ليُعاد
// الدورة العادية كل دقيقة وتقرأ الحديث فقط. والشاملة (slow) كل 10 دقائق وتقرأ ما فاتها
async function collect(ctx, on) {
  const { store, now, slow } = ctx;
  const found = [];
  const age = (d) => now.getTime() - new Date(d.createdAt).getTime();

  if (on("unconfirmed")) {
    for (const o of await store.listPendingOrders()) {
      if (o.paymentStatus !== "pending" || o.status === "cancelled" || !isOnlineMethod(o.paymentMethod)) continue;
      if (age(o) < UNCONFIRMED_AFTER_MS) continue;
      const why = {
        "not-paid": "ميسر: الدفعة لم تكتمل",
        mismatch: "ميسر: الدفعة لا تطابق الطلب",
        "moyasar-unavailable": "تعذّر الوصول لميسر",
      }[o.paymentCheck] ?? "راجع الدفعة في لوحة ميسر";
      found.push({ key: `unconfirmed_${o.id}`, kind: "unconfirmed", ref: o.id, text: `دفعة لم تتأكد\nالطلب ${number(o)} · ${money(o.total)} · ${METHODS[o.paymentMethod]}\n${why}` });
    }
  }
  if (on("late")) {
    for (const o of await store.listPreparingOrders()) {
      const minutes = Number(o.estimatedMinutes);
      const end = new Date(o.estimatedSetAt ?? NaN).getTime() + minutes * MINUTE;
      if (!PREP_STATUSES.includes(o.status) || !(minutes > 0) || !Number.isFinite(end)) continue;
      const lateMs = now.getTime() - end;
      const late = `متأخر ${Math.max(1, Math.round(lateMs / MINUTE))} د`;
      if (lateMs >= 0 && lateMs < LATE_WINDOW_MS) {
        const type = o.orderType === "delivery" ? "توصيل" : "استلام من الفرع";
        found.push({
          key: `late_${o.id}_${end}`, kind: "late", ref: o.id,
          text: `طلب ${number(o)} تجاوز وقته ولم يجهز\n${late} · ${type} · ${money(o.total)}`,
        });
      } else if (lateMs >= LATE_REMINDER_MS && lateMs < LATE_REMINDER_MS + LATE_WINDOW_MS) {
        found.push({
          key: `late2_${o.id}_${end}`, kind: "late", ref: o.id,
          text: `طلب ${number(o)} ما زال لم يجهز · ${late}`,
        });
      }
    }
  }
  if (on("waiting")) {
    for (const o of await store.listWaitingCustomer(new Date(now.getTime() - WAITING_WINDOW_MS))) {
      const since = new Date(o.unavailableAt).getTime();
      if (!isWaiting(o) || now.getTime() - since < WAITING_AFTER_MS) continue;
      found.push({
        key: `waiting_${o.id}_${since}`,
        kind: "waiting",
        ref: o.id,
        text: `العميل لم يرد على نقص أصناف\nالطلب ${number(o)} · ${money(o.total)}\nاتصلوا به، ورقمه في شاشة المطبخ`,
      });
    }
  }
  if (on("refund")) {
    const recent = await store.listOrdersUpdatedSince(new Date(now.getTime() - (slow ? 30 : 4) * MINUTE));
    const orders = new Map([...(slow ? await store.listCancelledPaid() : []), ...recent].map((o) => [o.id, o]));
    for (const o of orders.values()) {
      const due = refundDue(o);
      if (due <= 0) continue;
      found.push({
        key: `refund_${o.id}_${toHalalas(due)}${byHand(o) ? "_hand" : ""}`,
        kind: "refund",
        ref: o.id,
        amount: due,
        keyboard: refundsButton(ctx.env),
        remindAt: new Date(now.getTime() + REFUND_REMINDER_MS),
        text: `${byHand(o) ? "مبلغ ترجعونه للعميل بتحويل منكم، فميسر لا تسترده مرة ثانية" : "مبلغ يُسترجع للعميل"}\nالطلب ${number(o)}${o.status === "cancelled" ? " (ملغى)" : " (نقصت أصنافه)"} · ${money(due)}${o.status === "cancelled" && o.cancelledByName ? `\nألغاه: ${o.cancelledByName}` : ""}${byHand(o) ? "\nبعد التحويل أكّدوه من تبويب «استرجاع»" : ctx.env.ADMIN_URL ? "" : "\nمن الإدارة: الطلبات، ثم «استرجاع»"}`,
      });
    }
  }
  if (on("refund")) {
    for (const o of await store.listOrdersUpdatedSince(new Date(now.getTime() - (slow ? 30 : 4) * MINUTE))) {
      const refunded = toHalalas(o.refundedAmount ?? 0);
      const manual = toHalalas(o.manualRefundedAmount ?? 0);
      if (!isOnlineMethod(o.paymentMethod) || (refunded < 1 && manual < 1)) continue;
      const checkout = await store.getCheckout(o.checkoutId ?? o.id);
      // كل استرجاع من الإدارة باسم من نفّذه (D-032)
      const by = (field) => checkout?.[field] || "غير معروف";
      if (checkout?.adminRefundedHalalas > 0) {
        found.push({
          key: `adminrefund_${o.id}_${checkout.adminRefundedHalalas}`, kind: "audit", ref: o.id,
          text: `استرجاع من الإدارة\nالطلب ${number(o)} · ${money(checkout.adminRefundedHalalas / 100)}\nبواسطة: ${by("adminRefundedByName")}`,
        });
      }
      if (manual > 0) {
        found.push({
          key: `manualrefund_${o.id}_${manual}`, kind: "audit", ref: o.id,
          text: `إرجاع بتحويل من المطعم\nالطلب ${number(o)} · ${money(manual / 100)}\nأكّده: ${by("manualRefundedByName")}`,
        });
      }
    }
    // مبلغ استُرد من لوحة ميسر مباشرة لا من زر «استرجاع»، أياً كانت حالة الطلب (D-031): من يدخل
    // اللوحة لا يُخرج مالاً دون علم الإدارة. والطلب الذي عند المطبخ يُوقف تحضيره. يُقرأ من جلسة
    // الدفع، فيصل ولو حُذف الطلب (مراجعة 2026-12-18، البند 3). وزر الإدارة يُكمل كتابته خلال
    // دقيقتين، وقد يسبقه إشعار ميسر
    const since = new Date(now.getTime() - (slow ? 30 : 6) * MINUTE);
    for (const c of await store.listProviderRefundsSince(since)) {
      const refunded = c.providerRefundedHalalas ?? 0;
      if (now.getTime() - new Date(c.providerRefundedAt).getTime() < OUTSIDE_REFUND_AFTER_MS) continue;
      const outside = refunded - (c.adminRefundedHalalas ?? 0);
      if (outside < 1) continue;
      const o = await store.getOrder(c.id);
      const active = o && !["cancelled", "delivered"].includes(o.status);
      const where = o ? `الطلب ${number(o)} (${STATUSES[o.status] ?? o.status})` : "طلب محذوف";
      found.push({
        key: `refunded_${c.id}_${refunded}`,
        kind: active ? "refunded" : "refundedDone",
        ref: c.id,
        amount: outside / 100,
        text: `استرداد من لوحة ميسر، لا من زر «استرجاع»\n${where} · ${money(outside / 100)}\n${active ? "أوقفوا تحضيره أو ألغوه" : "إن لم تعرفوا من أجراه، راجعوا لوحة ميسر"}`,
      });
    }
  }
  if (on("support")) {
    // وقت التذكرة من جهاز العميل وقد يكون خاطئاً، فالدورة الشاملة تقرأ كل المفتوحة
    for (const t of await (slow ? store.listOpenTickets() : store.listTicketsSince(new Date(now.getTime() - 10 * MINUTE)))) {
      if (t.status !== "open") continue;
      found.push({ key: `support_${t.id}`, kind: "support", ref: t.id, text: `طلب دعم جديد\n${String(t.category ?? "").slice(0, 40)}` });
    }
  }
  if (on("daily")) {
    const day = workEnd(await store.getSettings(), now);
    const key = day && `daily_${day.end}`;
    if (day && now.getTime() - day.end < DAILY_WINDOW_MS && (await store.knownAlerts([key])).length === 0) {
      found.push({ key, kind: "daily", ref: key, text: salesText("مبيعات اليوم", await store.listOrdersCreated(new Date(day.start), now)) });
    }
  }
  if (slow && on("reconciliation")) {
    for (const r of await store.listOpenReconciliations()) {
      found.push({ key: `recon_${r.id}_${shortHash(r.diffKey)}`, kind: "reconciliation", ref: r.id, text: `فروقات في مطابقة ${r.id}: ${r.diffsCount}\n${diffLines(r)}` });
    }
    // مطابقة الليلة الماضية انتهت مهلتها ولم تكتمل (المراجعة المستقلة 2026-12-19، البند 3)
    if (onlinePaymentsMode(ctx.env) && secretKeyOk(ctx.env)) {
      const lastEnd = Math.floor((now.getTime() - NIGHTLY_END_MS) / DAY) * DAY + NIGHTLY_END_MS;
      const day = riyadhDay(new Date(lastEnd - DAY));
      const [r] = await store.getReconciliations([day]);
      if (r && (r.status === "failed" || r.status === "partial")) {
        found.push({
          key: `reconstuck_${day}`, kind: "reconciliation", ref: day,
          text: `مطابقة ${day} ${r.status === "failed" ? "لم تكتمل، فميسر لم ترد" : "فحص ناقص"}\nمن الإدارة: «مطابقة المدفوعات»، ثم شغّلوها لهذا اليوم`,
        });
      }
      // الصمت لا يعني السلامة: السليمة لها رسالة، والتي لم تعمل أصلاً لها تنبيه
      if (now.getTime() - lastEnd < RECON_RESULT_WINDOW_MS) {
        if (!r) {
          found.push({
            key: `reconstuck_${day}`, kind: "reconciliation", ref: day,
            text: `مطابقة ${day} لم تعمل\nمن الإدارة: «مطابقة المدفوعات»، ثم شغّلوها لهذا اليوم`,
          });
        } else if (r.status === "ok") {
          found.push({ key: `reconok_${day}`, kind: "reconciliationOk", ref: day, text: reconciledText(day, r) });
        }
      }
    }
  }
  return found;
}

const clock = (date) => {
  const t = new Date(new Date(date).getTime() + RIYADH);
  const h = t.getUTCHours();
  return `${h % 12 || 12}:${String(t.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "ص" : "م"}`;
};

const reconciledText = (day, r) => [
  `مطابقة ${day}: مطابق`,
  r.paymentsCount > 0 ? `الدفعات: ${r.paymentsCount} · ${money(r.paymentsPaid)}` : "لا دفعات إلكترونية",
  ...(r.paymentsReturned > 0 ? [`المسترجع: ${money(r.paymentsReturned)}`] : []),
].join("\n");

// كيف انتهت الحالة: نص الرد، أو null إن لم تنتهِ، أو "" لإغلاقها بلا رد
function outcome(a, doc) {
  // مطابقة لم تعمل بعد تبقى مفتوحة حتى تُشغَّل
  if (!doc) return a.kind === "reconciliation" && a.id.startsWith("reconstuck_") ? null : "";
  if (a.kind === "unconfirmed") {
    if (doc.paymentStatus === "paid") return `تأكد الدفع${doc.paidAt ? `، ${clock(doc.paidAt)}` : ""}`;
    if (doc.paymentStatus === "refunded") return "تأكد الدفع، ثم استُرجع المبلغ";
    return doc.status === "cancelled" ? "أُلغي الطلب" : null;
  }
  if (a.kind === "refund") {
    if (refundDue(doc) > 0) return null;
    if (!(doc.refundedAmount > 0)) return "لم يعد على الطلب مبلغ يُسترجع";
    const at = doc.manualRefundedAt ?? doc.refundedAt;
    return `تم الاسترجاع: ${money(a.amount)}${at ? `، ${clock(at)}` : ""}`;
  }
  if (a.kind === "waiting") {
    if (doc.status === "cancelled") return "أُلغي الطلب";
    return isWaiting(doc) ? null : "رد العميل، والطلب مستمر";
  }
  if (a.kind === "refundedDone" || a.kind === "audit") return "";
  if (a.kind === "refunded") return doc.status === "cancelled" ? "أُلغي الطلب" : doc.status === "delivered" ? "سُلّم الطلب" : null;
  if (a.kind === "support") return doc.status === "closed" ? "أُغلق طلب الدعم" : null;
  if (a.kind === "reconciliation") {
    if (doc.reviewedAt) return "تمت المراجعة";
    if (doc.status === "ok") return "أُعيدت المطابقة: مطابق";
    if (a.id.startsWith("reconstuck_")) return doc.status === "diff" ? "" : null;
    // فروقات أخرى لليوم نفسه لها تنبيه جديد
    return doc.status === "diff" && !a.id.endsWith(`_${shortHash(doc.diffKey)}`) ? "" : null;
  }
  return "";
}

// رد على رسالة التنبيه نفسها حين تنتهي حالتها، أياً كان من عالجها
async function followUp(ctx, on, deliver) {
  const { store, now, slow } = ctx;
  // حالة مفتوحة منذ أيام لا تُقرأ كل دقيقة
  const open = slow
    ? await store.listOpenAlerts()
    : (await store.listAlertsSince(new Date(now.getTime() - 2 * HOUR))).filter((a) => a.open === true);
  if (open.length === 0) return;
  const refs = (...kinds) => [...new Set(open.filter((a) => kinds.includes(a.kind)).map((a) => a.ref))];
  const byId = (list) => new Map(list.map((d) => [d.id, d]));
  const orders = byId(await store.getOrders(refs("waiting", "unconfirmed", "refund", "refunded")));
  const tickets = byId(await store.getTickets(refs("support")));
  const days = byId(await store.getReconciliations(refs("reconciliation")));

  // نقص الأصناف ثم الإلغاء: تنبيهان لطلب واحد، والرد على آخرهما بمبلغه
  const latest = new Map();
  for (const a of open.filter((x) => x.kind === "refund")) {
    const seen = latest.get(a.ref);
    if (!seen || new Date(a.createdAt) > new Date(seen.createdAt)) latest.set(a.ref, a);
  }
  for (const a of open) {
    const doc = (a.kind === "support" ? tickets : a.kind === "reconciliation" ? days : orders).get(a.ref);
    let text = outcome(a, doc);
    if (text === null && now.getTime() - new Date(a.createdAt).getTime() <= FOLLOW_FOR_MS) continue;
    if (!on(a.kind) || (a.kind === "refund" && latest.get(a.ref) !== a)) text = "";
    // استرجاع من الإدارة: رسالته باسم من نفّذه تكفي، فيُغلق تنبيه المبلغ بلا رد ثانٍ
    if (text && a.kind === "refund" && doc && (doc.manualRefundedAmount > 0 ||
      (await store.getCheckout(doc.checkoutId ?? doc.id))?.adminRefundedHalalas > 0)) text = "";
    if (text && orders.has(a.ref)) text = `الطلب ${number(doc)}: ${text}`;
    if (text && !(await deliver(text, { replyTo: a.messageId }))) continue;
    await store.updateAlert(a.id, { open: false });
  }
}

export async function runAlerts(ctx) {
  const { store, now } = ctx;
  const config = await store.getTelegram();
  if (!config?.chatId) return 0;
  const on = (kind) => config.alerts?.[kind] !== false;
  let sent = 0;
  let failure = null;
  const deliver = async (text, options) => {
    if (failure || sent >= MAX_SENDS) return false;
    const res = await send(ctx, config.chatId, text, options);
    if (!res.ok) {
      failure = String(res.error).slice(0, 120);
      return false;
    }
    sent++;
    return res.result ?? true;
  };

  await followUp(ctx, on, deliver);

  const found = await collect(ctx, on);
  const known = new Set(found.length ? await store.knownAlerts(found.map((f) => f.key)) : []);
  for (const f of found.filter((x) => !known.has(x.key))) {
    if (failure || sent >= MAX_SENDS) break;
    if (!(await store.claimAlert(f.key, {
      kind: f.kind, ref: f.ref, amount: f.amount ?? null, remindAt: f.remindAt ?? null, createdAt: now,
    }))) continue;
    const message = await deliver(f.text, { keyboard: f.keyboard });
    if (!message) await store.releaseAlert(f.key);
    else await store.updateAlert(f.key, { open: true, messageId: message.message_id ?? null });
  }

  // دفعات رفضها الخادم لأنها لا تطابق جلستها، أو تكررت لجلسة مدفوعة
  // رسالة لكل دفعة مرة واحدة (PAY-008). وما وصل أثناء الإرسال يبقى منبَّهاً عليه للدورة التالية
  const unalerted = (c, done) => {
    const all = [
      ...paymentList(c.duplicatePaymentIds, c.duplicatePaymentId).map((id) => [id, true]),
      ...paymentList(c.mismatchPaymentIds, c.mismatchPaymentId).map((id) => [id, false]),
    ];
    // جلسة أقدم بلا رقم دفعة محفوظ: رسالة واحدة بلا مرجع
    return (all.length ? all : [["unknown", false]]).filter(([id]) => !done.has(id));
  };
  for (const c of await store.listCheckoutsToAlert()) {
    const done = new Set(c.alertedPaymentIds ?? []);
    let complete = true;
    for (const [id, duplicate] of unalerted(c, done)) {
      const text = `${duplicate ? "دفعة مكررة لطلب سبق دفعه" : "دفعة لا تطابق الطلب"}\nمبلغ الطلب ${money(c.total)} · مرجع ميسر ${reference(id)}`;
      if (on("mismatch") && !(await deliver(text))) {
        complete = false;
        break;
      }
      done.add(id);
    }
    await store.updateCheckout(c.id, { alertedPaymentIds: [...done], ...(complete && { needsAlert: false }) });
    if (!complete) continue;
    const fresh = await store.getCheckout(c.id);
    if (fresh && unalerted(fresh, done).length > 0) await store.updateCheckout(c.id, { needsAlert: true });
  }

  // تغييرات الموظفين باسم من فعلها (D-033). إيقاف الأصناف المتتالي من الشخص نفسه رسالة واحدة.
  // القديم أو ما أُطفئ نوعه يُعلَّم بلا رسالة، فلا يتراكم
  const events = (await store.listStaffEvents()).sort((a, b) => new Date(a.at) - new Date(b.at));
  const messages = [];
  for (const e of events) {
    if (!on("staff") || now.getTime() - new Date(e.at).getTime() > 6 * HOUR) {
      await store.markStaffEvent(e.id);
      continue;
    }
    const same = e.type === "items" && messages.find((m) => m.type === "items" && m.by === e.by);
    if (same) {
      same.names.push(...e.names);
      same.ids.push(e.id);
    } else {
      messages.push({ type: e.type, by: e.by, byName: e.byName, text: e.text, names: [...(e.names ?? [])], ids: [e.id] });
    }
  }
  for (const m of messages) {
    const what = m.type === "items" ? `أُوقف من المنيو: ${[...new Set(m.names)].join("، ")}` : m.text;
    const by = m.type === "system" ? "" : `\nبواسطة: ${m.byName || "غير معروف"}`;
    if (!(await deliver(what + by))) break;
    for (const id of m.ids) await store.markStaffEvent(id);
  }

  // نقص الأصناف ثم الإلغاء يترك للطلب تذكيرين: يُرسل واحد
  const reminded = new Set();
  for (const a of ctx.slow ? await store.listDueReminders(now) : []) {
    const order = on("refund") && a.ref && !reminded.has(a.ref) ? await store.getOrder(a.ref) : null;
    const due = order ? refundDue(order) : 0;
    if (due > 0 && !(await deliver(`تذكير: لم يُسترجع المبلغ بعد\nالطلب ${number(order)} · ${money(due)}`, { keyboard: refundsButton(ctx.env), replyTo: a.messageId }))) continue;
    reminded.add(a.ref);
    await store.updateAlert(a.id, { remindAt: null });
  }

  const last = config.balance ?? {};
  if (on("balance") && now.getTime() - new Date(last.checkedAt ?? 0).getTime() >= balanceEvery(last.value)) {
    const value = await ctx.balance();
    if (value !== null) {
      const step = balanceStep(last.alerted, value);
      const done = !step.alert || (await deliver(`رصيد رسائل التحقق: ${value} نقطة${value < 1 ? "\nلن يستطيع العملاء الدخول حتى يُشحن الرصيد" : ""}`));
      await store.saveTelegram({ balance: { value, alerted: done ? step.alerted : last.alerted ?? null, checkedAt: now } });
    }
  }

  // تنبيه واحد لكل حد في اليوم
  if (ctx.slow && on("reads")) {
    const value = await ctx.reads();
    if (typeof value === "number") {
      const day = quotaDayStart(now).toISOString().slice(0, 10);
      const before = config.reads?.day === day ? config.reads.alerted ?? 0 : 0;
      const level = READ_STEPS.find((p) => value >= (READS_LIMIT * p) / 100) ?? 0;
      if (level > before && (await deliver(readsLine(value)))) await store.saveTelegram({ reads: { day, alerted: level } });
    }
  }

  if (failure !== (config.lastError ?? null) && (failure || sent > 0)) await store.saveTelegram({ lastError: failure });
  return sent;
}

// ─── الأسئلة ────────────────────────────────────────────────────────────────

const minutesOf = (hhmm) => {
  const m = /^\s*(\d{1,2})\s*:\s*(\d{1,2})\s*$/.exec(String(hhmm ?? ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : -1;
};

// يوم العمل كما في التقارير: يبدأ عند آخر إغلاق بعد منتصف الليل (settings_model.dart)
export function businessDayStart(settings, at) {
  const hours = settings?.workingHours;
  const detailed = hours && typeof hours === "object" && Object.keys(hours).length > 0;
  const shifts = detailed
    ? Object.values(hours).flat().map((s) => [s?.open, s?.close])
    : [[settings?.openTime, settings?.closeTime]];
  let start = 0;
  for (const [open, close] of shifts) {
    const o = minutesOf(open);
    const c = minutesOf(close);
    if (o >= 0 && c >= 0 && c < o && c > start) start = c;
  }
  const shifted = new Date(at.getTime() + RIYADH - start * MINUTE);
  const midnight = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate());
  return new Date(midnight + start * MINUTE - RIYADH);
}

// آخر نهاية عمل قبل at: نهاية آخر فترة في يوم عملها، لا الاستراحة بين فترتين.
// تُرجع بداية يوم العمل ونهاية عمله، أو null إن لم ينتهِ عمل في الأيام الأخيرة (D-038)
export function workEnd(settings, at) {
  const hours = settings?.workingHours;
  const detailed = hours && typeof hours === "object" && Object.keys(hours).length > 0;
  const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const today = Math.floor((at.getTime() + RIYADH) / DAY) * DAY;
  const lastEnd = new Map();
  // من الغد أيضاً: فترة تبدأ بعد منتصف الليل قد تكون من يوم العمل الحالي
  for (let back = 3; back >= -1; back--) {
    const midnight = today - back * DAY;
    const name = days[new Date(midnight).getUTCDay()];
    const shifts = detailed
      ? (Array.isArray(hours[name]) ? hours[name] : [])
      : [{ open: settings?.openTime, close: settings?.closeTime }];
    for (const s of shifts) {
      const o = minutesOf(s?.open);
      const c = minutesOf(s?.close);
      if (o < 0 || c < 0) continue;
      const end = midnight + (c <= o ? DAY : 0) + c * MINUTE - RIYADH;
      const start = businessDayStart(settings, new Date(end - 1)).getTime();
      if (end > (lastEnd.get(start) ?? 0)) lastEnd.set(start, end);
    }
  }
  let found = null;
  for (const [start, end] of lastEnd) {
    if (end <= at.getTime() && (!found || end > found.end)) found = { start, end };
  }
  return found;
}

// أرقام تقرير الإغلاق نفسها (closing_report.dart)
export function salesText(title, orders) {
  const live = orders.filter((o) => o.status !== "cancelled");
  const delivered = live.filter((o) => o.status === "delivered");
  const open = live.filter((o) => o.status !== "delivered");
  const cancelled = orders.length - live.length;
  const cash = delivered.filter((o) => o.paymentMethod === "cash");
  const online = live.filter((o) => ["mada", "applePay", "card"].includes(o.paymentMethod) && o.paymentStatus === "paid");
  const transfer = live.filter((o) => o.paymentMethod === "manualBankTransfer" && o.paymentStatus === "paid");
  const total = (list) => money(sum(list, (o) => Number(o.total ?? 0)));
  return [
    title,
    `المُسلَّمة: ${delivered.length} · ${total(delivered)}`,
    cash.length && `نقداً: ${cash.length} · ${total(cash)}`,
    online.length && `إلكتروني: ${online.length} · ${total(online)}`,
    transfer.length && `تحويل مؤكد: ${transfer.length} · ${total(transfer)}`,
    open.length && `لم تكتمل بعد: ${open.length} · ${total(open)}`,
    cancelled && `الملغاة: ${cancelled}`,
  ].filter(Boolean).join("\n");
}

async function sales(ctx, text) {
  const { store, now } = ctx;
  const day = /\d{4}-\d{2}-\d{2}/.exec(text)?.[0];
  const start = businessDayStart(await store.getSettings(), now);
  if (day) {
    const range = dayRange(day);
    if (!range) return "التاريخ غير صحيح. مثال: 2026-12-10";
    const from = new Date(range.start.getTime() + (start.getTime() + RIYADH) % DAY);
    return salesText(`مبيعات ${day}`, await store.listOrdersCreated(from, new Date(from.getTime() + DAY)));
  }
  if (/امس/.test(text)) {
    return salesText("مبيعات أمس", await store.listOrdersCreated(new Date(start.getTime() - DAY), start));
  }
  if (/اسبوع|7/.test(text)) {
    return salesText("مبيعات آخر 7 أيام", await store.listOrdersCreated(new Date(start.getTime() - 6 * DAY), now));
  }
  return salesText("مبيعات اليوم", await store.listOrdersCreated(start, now));
}

async function currentOrders({ store, now }) {
  const orders = (await store.listOrdersCreated(new Date(now.getTime() - DAY), now))
    .filter((o) => !["delivered", "cancelled"].includes(o.status));
  if (orders.length === 0) return "لا طلبات جارية";
  const lines = orders.slice(0, 20).map((o) =>
    `${number(o)} · ${STATUSES[o.status] ?? o.status} · ${money(o.total)} · ${METHODS[o.paymentMethod] ?? ""}`);
  return [`الطلبات الجارية: ${orders.length}`, ...lines].join("\n");
}

async function topItems({ store, now }) {
  const start = businessDayStart(await store.getSettings(), now);
  const counts = new Map();
  for (const o of await store.listOrdersCreated(start, now)) {
    if (o.status === "cancelled") continue;
    for (const i of o.items ?? []) {
      counts.set(i.name, (counts.get(i.name) ?? 0) + Number(i.displayQuantity ?? i.quantity ?? 0));
    }
  }
  if (counts.size === 0) return "لا طلبات اليوم بعد";
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 10);
  return ["الأكثر طلباً اليوم", ...top.map(([name, n], i) => `${i + 1}. ${name}: ${n}`)].join("\n");
}

async function pendingPayments({ store, now }) {
  const orders = (await store.listPendingOrders())
    .filter((o) => o.paymentStatus === "pending" && o.status !== "cancelled" && isOnlineMethod(o.paymentMethod));
  if (orders.length === 0) return "لا دفعات بانتظار التأكيد";
  const lines = orders.slice(0, 20).map((o) =>
    `${number(o)} · ${money(o.total)} · منذ ${Math.max(0, Math.round((now.getTime() - new Date(o.createdAt).getTime()) / MINUTE))} دقيقة`);
  return [`بانتظار التأكيد: ${orders.length}`, ...lines].join("\n");
}

async function refunds({ store }) {
  const orders = (await store.listPaidOnline()).filter((o) => refundDue(o) > 0);
  if (orders.length === 0) return "لا مبالغ للاسترجاع";
  const lines = orders.slice(0, 20).map((o) => `${number(o)} · ${money(refundDue(o))}${byHand(o) ? " · بتحويل منكم" : ""}`);
  return [`للاسترجاع: ${orders.length} · ${money(sum(orders, refundDue))}`, ...lines].join("\n");
}

async function support({ store }) {
  const open = (await store.listOpenTickets()).filter((t) => t.status === "open");
  if (open.length === 0) return "لا طلبات دعم مفتوحة";
  const waiting = open.filter((t) => t.messages?.at(-1)?.senderRole === "customer").length;
  return `طلبات الدعم المفتوحة: ${open.length}\nبانتظار ردكم: ${waiting}`;
}

async function restaurant({ env, store, now }) {
  const s = await store.getSettings();
  const online = secretKeyOk(env) && s.onlinePaymentEnabled === true;
  return [
    s.maintenanceMode === true ? "الموقع في وضع الصيانة، والعملاء لا يطلبون" : isRestaurantOpen(s, now.getTime()) ? "المطعم مفتوح الآن" : "المطعم مغلق الآن",
    `التوصيل: ${s.deliveryEnabled === false ? "متوقف" : "يعمل"}`,
    `الدفع الإلكتروني: ${online ? "يعمل" : "متوقف"}`,
  ].join("\n");
}

// سطر الصنف كما في الفاتورة: الحجم بين قوسين بجانب الاسم، والأصناف (الصوصات) بلا
// عدد مجمّع وكل خيار بعدده. الطلب القديم بلا نوع يبقى كما كان
export function itemSummary(i) {
  const opts = Array.isArray(i.selectedOptions) ? i.selectedOptions : [];
  const units = opts.filter((o) => o?.kind === "units").flatMap((o) => o.selectedNames ?? []);
  if (units.length) return `• ${i.name} (${units.join("، ")})`;
  const sizes = opts.filter((o) => o?.kind === "size").flatMap((o) => o.selectedNames ?? []);
  const label = sizes.length ? `${i.name} (${sizes.join("، ")})` : i.name;
  return `• ${i.displayQuantity ?? i.quantity} × ${label}`;
}

async function oneOrder({ store }, n) {
  const o = await store.getOrderByNumber(n);
  if (!o) return `لا يوجد طلب برقم ${n}`;
  const due = refundDue(o);
  const paid = { pending: "لم يُدفع بعد", paid: "مدفوع", refunded: "مسترجع", failed: "فشل الدفع" }[o.paymentStatus] ?? "";
  return [
    `الطلب ${number(o)} · ${STATUSES[o.status] ?? o.status}`,
    `${o.orderType === "delivery" ? "توصيل" : "استلام"} · ${money(o.total)} · ${METHODS[o.paymentMethod] ?? ""} · ${paid}`,
    ...(o.items ?? []).slice(0, 25).map(itemSummary),
    o.refundedAmount > 0 && `استُرجع ${money(o.refundedAmount)}`,
    o.manualRefundedAmount > 0 && `حُوّل للعميل ${money(o.manualRefundedAmount)}`,
    due > 0 && `يُسترجع للعميل ${money(due)}${byHand(o) ? " بتحويل منكم" : ""}`,
    o.paymentId && `مرجع ميسر ${reference(o.paymentId)}`,
  ].filter(Boolean).join("\n");
}

const balanceText = async (ctx) => {
  const value = await ctx.balance();
  if (value !== null) return `رصيد رسائل التحقق: ${value} نقطة`;
  return ctx.env.FIREBASE_PROJECT_ID?.endsWith("-staging")
    ? "النسخة التجريبية برمز ثابت بلا رسائل، فلا رصيد لها"
    : "تعذّرت قراءة رصيد الرسائل";
};

const readsText = async (ctx) => {
  const value = await ctx.reads();
  if (typeof value === "number") return readsLine(value);
  return {
    denied: "تعذّرت قراءة العدد: حساب الخادم بلا صلاحية Monitoring Viewer، أو لم تسرِ بعد",
    disabled: "تعذّرت قراءة العدد: خدمة Cloud Monitoring API غير مفعّلة في Google",
  }[value] ?? "تعذّرت قراءة العدد من Google، حاول بعد قليل";
};

// words: ما يكتبه السائل بعد توحيد الحروف (plain)
const TOPICS = [
  { id: "sales", label: "مبيعات اليوم", words: /مبيع|بعنا|دخل|ايراد/, run: sales },
  { id: "yesterday", label: "مبيعات أمس", run: (ctx) => sales(ctx, "امس") },
  { id: "week", label: "آخر 7 أيام", run: (ctx) => sales(ctx, "اسبوع") },
  { id: "top", label: "الأكثر طلباً", words: /اكثر|افضل|الاصناف/, run: topItems },
  { id: "pending", label: "دفعات لم تتأكد", words: /تتاكد|معلق|تاكيد/, run: pendingPayments },
  { id: "refunds", label: "مبالغ للاسترجاع", words: /استرجاع|استرداد|ترجيع/, run: refunds },
  { id: "balance", label: "رصيد الرسائل", words: /رصيد|نقاط|رسايل|رسائل/, run: balanceText },
  { id: "reads", label: "قراءات القاعدة", words: /قراءات|قاعده البيانات/, run: readsText },
  { id: "support", label: "الدعم", words: /دعم|تذاكر|شكاو/, run: support },
  { id: "status", label: "حالة المطعم", words: /مفتوح|مغلق|حاله المطعم/, run: restaurant },
  { id: "orders", label: "الطلبات الجارية", words: /طلبات|جاريه/, run: currentOrders },
];

export const COMMANDS = [
  { command: "menu", description: "كل الأسئلة" },
  { command: "sales", description: "مبيعات اليوم، أو بتاريخ: /sales 2026-12-10" },
  { command: "orders", description: "الطلبات الجارية" },
  { command: "order", description: "تفاصيل طلب برقمه: /order 1453" },
  { command: "refunds", description: "مبالغ للاسترجاع" },
  { command: "balance", description: "رصيد رسائل التحقق" },
];

const MENU = {
  inline_keyboard: TOPICS.reduce((rows, t, i) => {
    if (i % 2 === 0) rows.push([]);
    rows.at(-1).push({ text: t.label, callback_data: t.id });
    return rows;
  }, []),
};

// توحيد الهمزات والتاء المربوطة والأرقام العربية
export const plain = (text) => String(text ?? "")
  .replace(/[ً-ْ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
  .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).trim();

export async function answer(ctx, text) {
  const t = plain(text);
  const command = /^\/([a-z]+)\s*(.*)$/i.exec(t);
  const body = command ? command[2] : t;
  const orderNumber = /(?:^|\D)(\d{3,9})(?!\d)/.exec(body.replace(/\d{4}-\d{2}-\d{2}/g, ""))?.[1];
  if (command) {
    const name = command[1].toLowerCase();
    if (name === "order") return orderNumber ? oneOrder(ctx, Number(orderNumber)) : "اكتب رقم الطلب: /order 1453";
    const topic = TOPICS.find((x) => x.id === name);
    return topic ? topic.run(ctx, body) : null;
  }
  const topic = TOPICS.find((x) => x.words?.test(t));
  if (orderNumber && (!topic || topic.id === "orders")) return oneOrder(ctx, Number(orderNumber));
  return topic ? topic.run(ctx, t) : null;
}

// ─── الربط والرسائل الواردة ─────────────────────────────────────────────────

const hex = async (text) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))]
    .map((b) => b.toString(16).padStart(2, "0")).join("");

// سر الإشعارات مشتق من رمز البوت، فلا سر ثانياً يُضبط
export const webhookSecret = (env) => hex(`melz-telegram-webhook:${env.TELEGRAM_BOT_TOKEN}`);

export async function validWebhook(env, header) {
  return Boolean(env.TELEGRAM_BOT_TOKEN) && typeof header === "string" && safeEqual(header, await webhookSecret(env));
}

async function link(ctx, config, chat, code) {
  const { store, now } = ctx;
  if (!config?.linkHash || new Date(config.linkExpires) < now) return "الرمز منتهٍ. أنشئ رمزاً جديداً من الإدارة";
  if (!(await safeEqual(await hex(code.toUpperCase()), config.linkHash))) {
    const attempts = (config.linkAttempts ?? 0) + 1;
    await store.saveTelegram(attempts >= LINK_ATTEMPTS ? { linkHash: null, linkAttempts: 0 } : { linkAttempts: attempts });
    return "الرمز غير صحيح";
  }
  await store.saveTelegram({
    chatId: String(chat.id),
    chatTitle: String(chat.title ?? chat.first_name ?? "").slice(0, 80),
    linkedAt: now,
    linkHash: null,
    linkAttempts: 0,
    lastError: null,
  });
  return null;
}

export async function handleUpdate(update, ctx) {
  const { store, telegram } = ctx;
  const callback = update?.callback_query;
  const message = update?.message ?? callback?.message;
  const chat = message?.chat;
  if (!chat?.id) return "ignored";
  const chatId = String(chat.id);
  const config = await store.getTelegram();
  const linked = Boolean(config?.chatId) && config.chatId === chatId;

  // المجموعة صارت «خارقة» فتغيّر رقمها
  if (message.migrate_to_chat_id) {
    if (linked) await store.saveTelegram({ chatId: String(message.migrate_to_chat_id) });
    return "migrated";
  }

  if (callback) {
    if (!linked) return "ignored";
    await telegram("answerCallbackQuery", { callback_query_id: callback.id });
    const topic = TOPICS.find((t) => t.id === callback.data);
    if (!topic) return "ignored";
    await respond(ctx, chatId, () => topic.run(ctx, ""));
    return "answered";
  }

  const raw = typeof message.text === "string" ? message.text.trim() : "";
  if (!raw) return "ignored";
  const bot = config?.botUsername ? new RegExp(`@${config.botUsername}\\b`, "gi") : null;
  const text = (bot ? raw.replace(bot, " ") : raw).replace(/\s+/g, " ").trim();

  const code = /^\/link ([A-Za-z0-9]{8})$/.exec(text)?.[1];
  if (code) {
    const problem = await link(ctx, config, chat, code);
    await send(ctx, chatId, problem ?? "تم الربط. هنا تصل التنبيهات، وتسأل النظام متى شئت", problem ? {} : { keyboard: MENU });
    return problem ? "link-refused" : "linked";
  }
  if (!linked) return "ignored";

  // في المجموعة يجيب من خاطبه فقط: أمر، أو إشارة إليه، أو رد على رسالته
  const addressed = chat.type === "private" || text.startsWith("/") || text !== raw.replace(/\s+/g, " ") ||
    (message.reply_to_message?.from?.is_bot === true && message.reply_to_message.from.username === config.botUsername);
  if (!addressed) return "ignored";
  await respond(ctx, chatId, () => answer(ctx, text));
  return "answered";
}

async function respond(ctx, chatId, run) {
  let text;
  try {
    text = await run();
  } catch (e) {
    console.error("telegram-answer-failed", String(e).slice(0, 200));
    text = "تعذّر الجواب، حاول بعد قليل";
  }
  await send(ctx, chatId, text ?? "اختر ما تريد معرفته، أو اكتب رقم الطلب", { keyboard: MENU });
}

// ─── صفحة الإدارة ───────────────────────────────────────────────────────────

const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join("");

const view = (env, config) => ({
  configured: Boolean(env.TELEGRAM_BOT_TOKEN),
  linked: Boolean(config?.chatId),
  chatTitle: config?.chatTitle ?? null,
  botUsername: config?.botUsername ?? null,
  sendFailed: Boolean(config?.lastError),
  alerts: Object.fromEntries(ALERTS.map((k) => [k, config?.alerts?.[k] !== false])),
});

export async function processTelegramSettings({ profile, body, webhookUrl }, ctx) {
  const { env, store, telegram, now } = ctx;
  if (!hasAdminPermission(profile, "settings")) {
    return reply(403, { error: "forbidden", message: "تنبيهات تيليجرام للمدير بصلاحية الإعدادات" });
  }
  let config = await store.getTelegram();
  const save = async (fields) => {
    await store.saveTelegram(fields);
    config = { ...config, ...fields };
  };
  const action = body?.action;
  if (action === "status") return reply(200, view(env, config));
  if (!env.TELEGRAM_BOT_TOKEN) return reply(503, { error: "not-configured", message: "رمز البوت غير مضاف بعد" });

  if (action === "link") {
    const me = await telegram("getMe", {});
    if (!me.ok) return reply(502, { error: "telegram-failed", message: "تيليجرام لم يقبل رمز البوت" });
    const hook = await telegram("setWebhook", {
      url: webhookUrl,
      secret_token: await webhookSecret(env),
      allowed_updates: ["message", "callback_query"],
      drop_pending_updates: true,
    });
    if (!hook.ok) return reply(502, { error: "telegram-failed", message: "تعذّر ربط البوت، حاول بعد قليل" });
    await telegram("setMyCommands", { commands: COMMANDS });
    const code = newCode();
    await save({
      botUsername: String(me.result?.username ?? ""),
      linkHash: await hex(code),
      linkExpires: new Date(now.getTime() + LINK_CODE_MS),
      linkAttempts: 0,
    });
    return reply(200, { ...view(env, config), code });
  }
  if (action === "set") {
    if (!ALERTS.includes(body.alert) || typeof body.on !== "boolean") return reply(400, { error: "invalid-alert" });
    await save({ alerts: { ...view(env, config).alerts, [body.alert]: body.on } });
    return reply(200, view(env, config));
  }
  if (action === "test") {
    if (!config?.chatId) return reply(409, { error: "not-linked", message: "اربط المجموعة أولاً" });
    const res = await send(ctx, config.chatId, "رسالة تجربة من الإدارة", { keyboard: MENU });
    await save({ lastError: res.ok ? null : String(res.error).slice(0, 120) });
    if (!res.ok) return reply(502, { error: "telegram-failed", message: "لم تصل الرسالة. تأكد أن البوت ما زال في المجموعة" });
    return reply(200, view(env, config));
  }
  if (action === "unlink") {
    await save({ chatId: null, chatTitle: null, linkHash: null, lastError: null });
    return reply(200, view(env, config));
  }
  return reply(400, { error: "invalid-action" });
}
