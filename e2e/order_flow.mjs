// رحلة طلب نقدي كاملة على المحاكي: العميل يدخل برقم جواله ورمز التحقق ويطلب صوصات، والخادم
// يحسب، والمطبخ يجهّز ويطبع، والإدارة ترى الإغلاق اليومي. لا يتصل بأي خدمة حقيقية.
// التحويل البنكي والمناديب غير مفعّلين حالياً، فلا تُختبر رحلتاهما حتى يُفعّلا.
import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
import { chromium } from "playwright";
import { ADMIN, E2E_OTP, KITCHEN, readDoc, seed } from "./seed.mjs";

const BASE = "http://127.0.0.1:5000";
const CASH_PHONE = "0512345678";
const ERRORS = process.env.E2E_ERRORS;

let step = "البداية";
let activePage = null;
const consoleErrors = [];

const report = (line) => {
  const clean = String(line).replace(/\s+/g, " ").slice(0, 1500);
  console.log(clean);
  if (ERRORS) appendFileSync(ERRORS, `${clean}\n`);
};

function watch(page) {
  page.on("pageerror", (e) => consoleErrors.push(String(e).slice(0, 300)));
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text().slice(0, 300));
  });
}

// عناصر شاشة Flutter كما تظهر لأدوات الوصول، مع موضع كل عنصر
const semantics = (page) =>
  page.locator("flt-semantics").evaluateAll((nodes) =>
    nodes
      .map((n) => {
        const r = n.getBoundingClientRect();
        const own = [...n.childNodes]
          .filter((c) => c.nodeType === 3 || (c.nodeType === 1 && !c.tagName.startsWith("FLT-SEMANTICS")))
          .map((c) => c.textContent)
          .join(" ");
        return {
          text: (n.getAttribute("aria-label") || own || "").trim(),
          x: r.x + r.width / 2,
          y: r.y + r.height / 2,
          area: r.width * r.height,
        };
      })
      .filter((n) => n.text && n.area > 0)
  );

async function waitForLabel(page, pattern, timeout = 60000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const hit = (await semantics(page)).filter((n) => pattern.test(n.text)).sort((a, b) => a.area - b.area)[0];
    if (hit) return hit;
    await page.waitForTimeout(250);
  }
  throw new Error(`لم يظهر: ${pattern}`);
}

async function press(page, x, y) {
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(300);
  await page.mouse.up();
  await page.waitForTimeout(350);
}

// حقول الإدخال عناصر input داخل شجرة أدوات الوصول، وليست نصوصاً فيها
async function textFields(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("flt-semantics input, flt-semantics textarea")].map(
      (n) => n.getAttribute("aria-label") || ""
    )
  );
}

async function typeInto(page, pattern, text) {
  const end = Date.now() + 30000;
  let index = -1;
  while (index < 0 && Date.now() < end) {
    index = (await textFields(page)).findIndex((label) => pattern.test(label));
    if (index < 0) await page.waitForTimeout(250);
  }
  assert.ok(index >= 0, `لا يوجد حقل: ${pattern}`);
  await page.evaluate((i) => {
    const field = document.querySelectorAll("flt-semantics input, flt-semantics textarea")[i];
    field.focus();
    field.click();
  }, index);
  await page.waitForTimeout(250);
  await page.keyboard.insertText(text);
  await page.waitForTimeout(200);
}

async function waitForDoc(path, predicate, timeout = 20000) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    last = await readDoc(path);
    if (predicate(last)) return last;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`لم يتحدث ${path}: ${JSON.stringify(last).slice(0, 400)}`);
}

// يضغط العنصر نفسه بدل إحداثياته، للأزرار التي لا تصلها الضغطة بالإحداثيات
async function tapElement(page, pattern) {
  await waitForLabel(page, pattern);
  const clicked = await page.evaluate((source) => {
    const re = new RegExp(source);
    const label = (n) => {
      const own = [...n.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join(" ");
      return (n.getAttribute("aria-label") || own || "").trim();
    };
    const area = (n) => {
      const r = n.getBoundingClientRect();
      return r.width * r.height;
    };
    const hit = [...document.querySelectorAll("flt-semantics")]
      .filter((n) => re.test(label(n)) && area(n) > 0)
      .sort((a, b) => area(a) - area(b))[0];
    hit?.click();
    return Boolean(hit);
  }, pattern.source);
  assert.ok(clicked, `لا يوجد زر: ${pattern}`);
  await page.waitForTimeout(350);
}

// زر الزيادة صغير ومكانه في شجرة أدوات الوصول قد يقع خارج حدود الشاشة، فيُضغط العنصر
// نفسه: الأقرب إلى الصف المطلوب، وعدد مرات الضغط يُتحقق منه في زر الإضافة
async function tapPlusInRow(page, rowPattern) {
  const row = await waitForLabel(page, rowPattern);
  const clicked = await page.evaluate((rowY) => {
    const plus = [...document.querySelectorAll("flt-semantics")].filter((n) => {
      const own = [...n.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join(" ");
      return (n.getAttribute("aria-label") || own || "").trim() === "زيادة";
    });
    const distance = (n) => Math.abs(n.getBoundingClientRect().y - rowY);
    const nearest = plus.sort((a, b) => distance(a) - distance(b))[0];
    nearest?.click();
    return plus.length;
  }, row.y);
  assert.ok(clicked > 0, "لا يوجد زر زيادة");
  await page.waitForTimeout(350);
}

// نافذة "الاستلام من المطعم فقط" تظهر بعد تحميل الإعدادات، وقد تتأخر على جهاز بطيء فتأتي
// بعد ظهور القائمة، فتمنع الضغط على الصنف أو تبتلع الضغطة. لذلك: تُغلق متى ظهرت، ويُعاد
// الضغط على الصنف حتى تظهر خياراته. والضغط يتناوب بين العنصر نفسه والإحداثيات، لأن الضغط
// بالإحداثيات لم يفتح الصنف في متصفح CI
async function openItemPastNotice(page, itemPattern, insidePattern, timeout = 90000) {
  const end = Date.now() + timeout;
  let lastTap = 0;
  let attempts = 0;
  let underPoint = "";
  while (Date.now() < end) {
    const texts = (await semantics(page)).map((n) => n.text);
    if (texts.some((t) => insidePattern.test(t))) return;
    if (texts.some((t) => /حسناً، فهمت/.test(t))) {
      await tapElement(page, /حسناً، فهمت/);
      await page.waitForTimeout(800);
      continue;
    }
    if (Date.now() - lastTap > 4000 && texts.some((t) => itemPattern.test(t))) {
      if (attempts % 2 === 0) {
        await tapElement(page, itemPattern);
      } else {
        const hit = await waitForLabel(page, itemPattern);
        underPoint = await page.evaluate(([x, y]) => {
          const el = document.elementFromPoint(x, y);
          return el ? `${el.tagName} ${(el.getAttribute("aria-label") || "").slice(0, 40)}` : "لا شيء";
        }, [hit.x, hit.y]);
        await press(page, hit.x, hit.y);
      }
      attempts++;
      lastTap = Date.now();
    }
    await page.waitForTimeout(250);
  }
  throw new Error(`لم يظهر: ${insidePattern} (محاولات الضغط: ${attempts}، تحت نقطة الضغط: ${underPoint})`);
}

// يدخل رمز التحقق الثابت في خانات الرمز الأربع (آخر أربعة حقول في الشاشة). على جهاز بطيء
// قد تضيع بعض الأرقام قبل أن تنتقل الخانة، فتُعاد تعبئة الفارغ منها ويُضغط "تحقق" حتى تُغلق النافذة
async function enterOtp(page) {
  await waitForLabel(page, /^تحقق$/);
  const end = Date.now() + 60000;
  while (Date.now() < end) {
    const open = (await semantics(page)).some((n) => /^تحقق$/.test(n.text));
    if (!open) return;
    const values = await page.evaluate(() =>
      [...document.querySelectorAll("flt-semantics input")].slice(-4).map((f) => f.value)
    );
    assert.ok(values.length === 4, "لا توجد خانات رمز التحقق");
    for (let i = 0; i < 4; i++) {
      if (values[i]) continue;
      await page.evaluate((index) => {
        const fields = document.querySelectorAll("flt-semantics input");
        const field = fields[fields.length - 4 + index];
        field.focus();
        field.click();
      }, i);
      await page.waitForTimeout(400);
      await page.keyboard.insertText(E2E_OTP[i]);
      await page.waitForTimeout(400);
    }
    await page.waitForTimeout(1500);
    await page.evaluate(() => {
      const own = (n) => [...n.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join(" ");
      const button = [...document.querySelectorAll("flt-semantics")].find(
        (n) => (n.getAttribute("aria-label") || own(n) || "").trim() === "تحقق"
      );
      button?.click();
    });
    await page.waitForTimeout(1500);
  }
  throw new Error("لم يُقبل رمز التحقق");
}

// العميل يطلب ٥ كوكتيل و٣ كاتشب (٨ ر.س) من الموقع، ويدخل برقم جواله ورمز التحقق
async function customerPlacesOrder(browser, phone) {
  step = "العميل: فتح صنف الصوصات";
  const context = await browser.newContext({ viewport: { width: 430, height: 1400 }, locale: "ar" });
  const page = await context.newPage();
  activePage = page;
  watch(page);
  await page.goto(`${BASE}/#/home`);
  await tapElement(page, /استلام من الفرع/);
  await openItemPastNotice(page, /صوصات/, /صوص كوكتيل/);

  step = "العميل: اختيار ٥ كوكتيل و٣ كاتشب";
  await tapElement(page, /صوص كوكتيل/);
  for (let i = 0; i < 4; i++) await tapPlusInRow(page, /صوص كوكتيل/);
  await tapElement(page, /صوص كاتشب/);
  for (let i = 0; i < 2; i++) await tapPlusInRow(page, /صوص كاتشب/);

  step = "العميل: زر الإضافة بالسعر الصحيح وبلا عدّاد كمية عام";
  const labels = (await semantics(page)).map((n) => n.text);
  assert.ok(!labels.includes("زيادة الكمية"), "صنف غير محتسب السعر لا يعرض عداد كمية عام");
  await tapElement(page, /أضف للسلة[\s\S]*8/);

  step = "العميل: السلة";
  await page.waitForTimeout(800);
  await page.evaluate(() => { window.location.hash = "#/cart"; });
  await waitForLabel(page, /×5 صوص كوكتيل/);
  await waitForLabel(page, /×3 صوص كاتشب/);
  // صنف من نوع "أصناف": لا كمية مجمّعة في السلة، والعدد في أسطر الصوصات فقط
  await waitForLabel(page, /8\.00 ر\.س/);
  const cartLabels = (await semantics(page)).map((n) => n.text).join(" ");
  assert.ok(!/الكمية: 8/.test(cartLabels), "السلة تعرض كمية مجمّعة للصوصات");

  step = "العميل: الدخول برقم الجوال ورمز التحقق";
  await tapElement(page, /إتمام الطلب.*8\.00/);
  await waitForLabel(page, /رقم جوالك/);
  await typeInto(page, /رقم الجوال/, phone);
  await tapElement(page, /^متابعة$/);
  await enterOtp(page);

  step = "العميل: الانتقال لتتبع الطلب";
  await page.waitForFunction(() => window.location.hash.startsWith("#/track/"), null, { timeout: 20000 });
  const orderId = (await page.evaluate(() => window.location.hash)).split("/").pop();

  step = "الخادم: الطلب المحفوظ";
  const order = await readDoc(`orders/${orderId}`);
  assert.equal(order.total, 8);
  assert.equal(order.subtotal, 8);
  assert.equal(order.status, "pending");
  assert.equal(order.paymentMethod, "cash");
  assert.equal(order.paymentStatus, "pending");
  assert.equal(order.customerPhone, phone);
  assert.equal(order.items.length, 1);
  assert.equal(order.items[0].quantity, 1);
  assert.equal(order.items[0].displayQuantity, 8);
  assert.deepEqual(order.items[0].selectedOptions[0].selectedNames, ["×5 صوص كوكتيل", "×3 صوص كاتشب"]);
  assert.ok(order.orderNumber >= 1000, "رقم الطلب من الخادم");
  return { orderId, orderNumber: order.orderNumber, context };
}

// شاشة المطبخ: الدخول، ويُلتقط ما يُرسل للطابعة بدل الطباعة
async function kitchenLogin(browser) {
  step = "المطبخ: الدخول";
  const context = await browser.newContext({ viewport: { width: 500, height: 1200 }, locale: "ar" });
  await context.addInitScript(() => { window.__E2E__ = { workerUrl: "http://127.0.0.1:8787" }; });
  const page = await context.newPage();
  activePage = page;
  watch(page);

  const printed = [];
  await page.route("http://127.0.0.1:9898/**", async (route) => {
    printed.push(route.request().postData() ?? "");
    await route.fulfill({
      status: 200,
      headers: { "Access-Control-Allow-Origin": "*", "Content-Type": "text/plain; charset=utf-8" },
      body: "تمت الطباعة بنجاح",
    });
  });

  await page.goto(`${BASE}/k/`);
  await page.fill("#phoneInput", KITCHEN.phone);
  await page.fill("#passwordInput", KITCHEN.password);
  await page.click("#loginBtn");
  await page.waitForSelector("#appView", { state: "visible", timeout: 30000 });
  const audio = page.locator("#audioActivation .aa-btn");
  await page.waitForTimeout(900);
  if (await audio.isVisible()) await audio.click();
  return { context, page, printed };
}

const kitchenCard = (page, orderId) => page.locator(`#ordersRoot .order-card[data-id="${orderId}"]`);

// المطبخ يؤكد الطلب بوقت ١٥ دقيقة (ويُطبع)، ثم يفتحه لأنه ينطوي بعد التأكيد
async function kitchenConfirm(page, orderId) {
  const card = kitchenCard(page, orderId);
  await card.waitFor({ timeout: 30000 });
  await card.getByRole("button", { name: "تأكيد", exact: true }).click();
  await page.getByRole("button", { name: "15 د", exact: true }).click();
  await waitForDoc(`orders/${orderId}`, (o) => o.status === "preparing");
  // ينتظر حتى تعرض الشاشة الحالة الجديدة، ثم يفتح الطلب إن بقي مطوياً
  await card.getByRole("button", { name: "تأكيد", exact: true }).waitFor({ state: "detached", timeout: 15000 });
  const ready = card.getByRole("button", { name: "جاهز", exact: true });
  for (let i = 0; i < 3 && !(await ready.isVisible()); i++) {
    await card.locator(".order-top").click();
    await page.waitForTimeout(700);
  }
}

async function kitchenPreparesOrder(browser, orderId, phone) {
  const { context, page, printed } = await kitchenLogin(browser);

  step = "المطبخ: بطاقة الطلب";
  const card = kitchenCard(page, orderId);
  await card.waitFor({ timeout: 30000 });
  const text = await card.innerText();
  for (const expected of [phone, "صوصات", "×5 صوص كوكتيل", "×3 صوص كاتشب"]) {
    assert.ok(text.includes(expected), `بطاقة المطبخ لا تعرض ${expected}`);
  }
  // صنف من نوع "أصناف": عنوان بلا عدد، والعدد في أسطر الخيارات فقط
  assert.ok(!text.includes("×8"), "بطاقة المطبخ تعرض عدداً مجمّعاً للصوصات");

  step = "المطبخ: التأكيد والطباعة";
  await kitchenConfirm(page, orderId);
  const end = Date.now() + 10000;
  while (!printed.length && Date.now() < end) await page.waitForTimeout(100);
  assert.equal(printed.length, 1, "الطباعة مرة واحدة عند التأكيد");
  for (const expected of ["صوصات", "8.00", "×5 صوص كوكتيل", "×3 صوص كاتشب"]) {
    assert.ok(printed[0].includes(expected), `الفاتورة لا تحتوي ${expected}: ${printed[0].slice(0, 300)}`);
  }
  assert.ok(!printed[0].includes("×8"), `الفاتورة تعرض عدداً مجمّعاً للصوصات: ${printed[0].slice(0, 300)}`);
  const confirmed = await readDoc(`orders/${orderId}`);
  assert.equal(confirmed.estimatedMinutes, 15);

  step = "المطبخ: التجهيز والتسليم";
  await card.getByRole("button", { name: "جاهز", exact: true }).click();
  await waitForDoc(`orders/${orderId}`, (o) => o.status === "ready");
  await card.getByRole("button", { name: "تم التسليم", exact: true }).click();
  await waitForDoc(`orders/${orderId}`, (o) => o.status === "delivered");
  await context.close();
}

async function staffLogin(browser, { phone, password }, landing) {
  const context = await browser.newContext({ viewport: { width: 1200, height: 1500 }, locale: "ar" });
  const page = await context.newPage();
  activePage = page;
  watch(page);
  await page.goto(`${BASE}/#/staff-login`);
  await typeInto(page, /رقم الجوال/, phone);
  await typeInto(page, /كلمة المرور/, password);
  await tapElement(page, /^دخول$/);
  await page.waitForFunction((p) => window.location.hash.startsWith(p), landing, { timeout: 30000 });
  return { context, page };
}

// الإدارة ترى النقد في تقرير إغلاق اليوم
async function adminSeesClosingReport(browser) {
  step = "الإدارة: الدخول من شاشة الموظفين";
  const { context, page } = await staffLogin(browser, ADMIN, "#/admin");

  step = "الإدارة: تقرير إغلاق اليوم";
  await page.evaluate(() => { window.location.hash = "#/admin/reports"; });
  const drawer = await waitForLabel(page, /النقد المفترض في الدرج/);
  const rows = await semantics(page);
  const sameRow = rows.filter((n) => Math.abs(n.y - drawer.y) < 12).map((n) => n.text).join(" ");
  assert.ok(/8\.00/.test(sameRow), `النقد في الدرج غير صحيح: ${sameRow}`);
  await context.close();
}

async function main() {
  await seed();
  // محلياً يمكن استخدام متصفح الجهاز (E2E_BROWSER_CHANNEL=msedge)، وفي CI متصفح Playwright
  const channel = process.env.E2E_BROWSER_CHANNEL;
  const browser = await chromium.launch(channel ? { channel } : {});
  try {
    const { orderId, context } = await customerPlacesOrder(browser, CASH_PHONE);
    await kitchenPreparesOrder(browser, orderId, CASH_PHONE);

    step = "العميل: يرى اكتمال طلبه في التتبع";
    const tracking = context.pages()[0];
    activePage = tracking;
    await tracking.bringToFront();
    await waitForLabel(tracking, /تم التسليم/, 20000);
    await context.close();

    await adminSeesClosingReport(browser);
    console.log("نجحت رحلة الطلب كاملة");
  } catch (e) {
    // تُقرأ الشاشة هنا قبل إغلاق المتصفح
    await reportFailure(e);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

async function reportFailure(e) {
  report(`فشل عند: ${step}`);
  report(e.message);
  if (activePage && !activePage.isClosed()) {
    try {
      report(`الرابط: ${activePage.url()}`);
      const shown = (await semantics(activePage)).map((n) => n.text).join(" / ");
      report(`الظاهر: ${shown || (await activePage.locator("body").innerText()).slice(0, 800)}`);
      report(`الحقول: ${(await textFields(activePage)).join(" / ")}`);
    } catch (readError) {
      report(`تعذرت قراءة الشاشة: ${readError.message}`);
    }
  }
  for (const err of consoleErrors.slice(-4)) report(`خطأ المتصفح: ${err}`);
}

main().catch((e) => {
  report(`فشل قبل بدء الرحلة: ${e.message}`);
  process.exitCode = 1;
});
