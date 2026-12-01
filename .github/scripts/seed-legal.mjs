// يضع النص الأولي لسياسة الخصوصية والشروط في Firestore إن لم يكن موجوداً،
// ولا يلمس أي نص عدّله الأدمن بعد ذلك من لوحة التحكم.
import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";

// المطعم من TENANT (ميلز افتراضياً): مشروعه واسمه ومدينته من tenants/<المطعم>/tenant.json
const tenant = JSON.parse(readFileSync(`tenants/${process.env.TENANT || "melz"}/tenant.json`, "utf8"));
const PROJECT = tenant.FIREBASE_PROJECT_ID;
const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const brand = (text) => text.split("ميلز").join(tenant.BRAND_NAME_AR).split("جدة").join(tenant.CITY);

const fail = (msg) => {
  console.log(`::error::${String(msg).replace(/\r?\n/g, " ").slice(0, 1500)}`);
  process.exit(1);
};

async function accessToken(sa) {
  const b64 = (v) => Buffer.from(v).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/datastore",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 600,
    })
  )}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(sa.private_key, "base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
  });
  if (!res.ok) fail(`auth: ${await res.text()}`);
  return (await res.json()).access_token;
}

const PAGES = {
  privacy_policy: {
    title: "سياسة الخصوصية",
    sections: [
      ["المقدمة", "تلتزم ميلز بحماية خصوصيتك وفق نظام حماية البيانات الشخصية في المملكة العربية السعودية (PDPL). توضّح هذه السياسة كيفية جمع بياناتك الشخصية واستخدامها وحمايتها عند استخدام موقعنا."],
      ["المعلومات التي نجمعها", "• رقم الجوال: للتحقق من هويتك والتواصل معك بشأن طلبك.\n• سجل الطلبات: لعرض طلباتك السابقة وتسهيل إعادتها.\n• بيانات الجهاز: نوع المتصفح ونظام التشغيل لتحسين أداء الموقع."],
      ["كيف نستخدم بياناتك", "• معالجة طلباتك وتأكيدها وإبلاغك بحالتها.\n• التواصل معك عند الحاجة بشأن طلبك.\n• تحسين تجربة الاستخدام وجودة خدمتنا.\n• الامتثال للمتطلبات القانونية والتنظيمية."],
      ["مشاركة البيانات", "لا نبيع بياناتك الشخصية ولا نشاركها مع أطراف خارجية إلا في الحالات التالية:\n• مزود خدمة الدفع لإتمام معاملات مدى وApple Pay بأمان.\n• مزود خدمة رسائل التحقق (OTP) لإثبات ملكية رقم الجوال.\n• الجهات الحكومية حين يقتضي ذلك القانون السعودي."],
      ["حفظ البيانات وأمانها", "• نحتفظ ببياناتك طالما حسابك نشط أو لما تقتضيه المتطلبات القانونية.\n• تُطبَّق تدابير تقنية لحماية بياناتك من الوصول غير المصرّح به.\n• تتم معالجة بيانات الدفع عبر بوابات معتمدة بمعايير PCI DSS."],
      ["حقوقك وفق نظام PDPL", "يحق لك في أي وقت:\n• الاطلاع على بياناتك الشخصية المحفوظة لدينا.\n• طلب تصحيح أي بيانات غير دقيقة.\n• طلب حذف بياناتك مع مراعاة المتطلبات القانونية.\n• الاعتراض على معالجة بياناتك في حالات معينة."],
      ["ملفات الجلسة", "يستخدم الموقع ملفات جلسة ضرورية للتشغيل فقط، ولا يستخدم أي ملفات تتبع لأغراض إعلانية."],
      ["التواصل والدعم", "لممارسة أي من حقوقك أو للاستفسار عن خصوصيتك، تواصل معنا مباشرة عبر قسم الدعم في موقع ميلز."],
      ["التحديثات", "قد نُحدّث هذه السياسة من وقت لآخر وفق متطلبات الأنظمة. سنُبلّغك بأي تغييرات جوهرية عبر الموقع."],
    ],
  },
  terms_conditions: {
    title: "الشروط والأحكام",
    sections: [
      ["المقدمة", "مرحباً بك في موقع ميلز لطلب الوجبات في جدة. باستخدامك للموقع، فإنك تقرّ بقراءة هذه الشروط والموافقة عليها. إن كنت لا توافق على أي منها، يرجى عدم استخدام الموقع."],
      ["الحساب والبيانات", "• أنت مسؤول عن صحة رقم جوالك المُدخَل وعن الحفاظ على خصوصيته.\n• في حال الاشتباه بأي استخدام غير مصرّح به لبياناتك، يرجى التواصل معنا فوراً عبر الدعم.\n• نحتفظ بحق تعليق أي حساب يُستخدم بصورة مخالفة لهذه الشروط."],
      ["الطلبات", "• تُعدّ الطلبات مؤكدة بعد إتمام الدفع واستلام رسالة التأكيد.\n• أوقات التحضير المعروضة تقديرية وقد تتغير وفق ضغط العمل.\n• نحتفظ بالحق في رفض أي طلب لأسباب تشغيلية مع استرجاع المبلغ كاملاً.\n• خدمة ميلز تعمل على نظام الاستلام من المطعم فقط."],
      ["الأسعار والدفع", "• جميع الأسعار بالريال السعودي وتشمل ضريبة القيمة المضافة.\n• نقبل الدفع عبر مدى وApple Pay فقط.\n• لا تُخزَّن بيانات بطاقتك على خوادمنا، وتتم معالجتها عبر بوابة دفع معتمدة.\n• الأسعار قابلة للتغيير في أي وقت وتُطبَّق على الطلبات الجديدة فقط."],
      ["الإلغاء والاسترجاع", "• يمكن إلغاء الطلب قبل بدء التحضير من خلال التواصل معنا عبر الدعم.\n• الطلبات التي بدأ تحضيرها لا يمكن إلغاؤها.\n• في حال وجود خلل في الطلب أو خطأ من جانبنا، يُسترجع المبلغ المقابل للجزء المتأثر فقط.\n• يُعالج الاسترجاع خلال 5-7 أيام عمل بحسب طريقة الدفع المستخدمة."],
      ["سلوك المستخدم", "تلتزم بعدم استخدام الموقع لأغراض غير مشروعة أو بأي طريقة تضرّ بالموقع أو مستخدميه أو سمعة ميلز."],
      ["الملكية الفكرية", "جميع محتويات الموقع من نصوص وصور وشعارات هي ملك حصري لميلز ومحمية بموجب قوانين الملكية الفكرية في المملكة العربية السعودية."],
      ["تحديد المسؤولية", "لا يتحمل الموقع مسؤولية أي تأخير ناجم عن ظروف خارجة عن إرادتنا. مسؤوليتنا القصوى تقتصر على قيمة الجزء المتأثر من الطلب."],
      ["القانون المُطبَّق", "تخضع هذه الشروط لأنظمة المملكة العربية السعودية، وأي نزاع يُرفع أمام الجهات القضائية المختصة في جدة."],
      ["التعديلات", "نحتفظ بالحق في تعديل هذه الشروط في أي وقت. الاستمرار في استخدام الموقع بعد نشر التعديلات يُعدّ قبولاً لها."],
    ],
  },
};

const toFields = ({ title, sections }) => ({
  title: { stringValue: title },
  updatedAt: { timestampValue: new Date().toISOString() },
  sections: {
    arrayValue: {
      values: sections.map(([heading, body]) => ({
        mapValue: { fields: { heading: { stringValue: brand(heading) }, body: { stringValue: brand(body) } } },
      })),
    },
  },
});

const token = await accessToken(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON));

for (const [id, page] of Object.entries(PAGES)) {
  const res = await fetch(`${DOCS}/legal/${id}?currentDocument.exists=false`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: toFields(page) }),
  });
  if (res.ok) {
    console.log(`::notice::legal/${id} created`);
  } else if (res.status === 400 || res.status === 409 || res.status === 412) {
    console.log(`::notice::legal/${id} already exists, left unchanged`);
  } else {
    fail(`legal/${id}: ${res.status} ${await res.text()}`);
  }
}
