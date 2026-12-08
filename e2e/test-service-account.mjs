// حساب خدمة وهمي لاختبارات الرحلة: مفتاح RSA يُولَّد عند كل تشغيل ولا يُحفظ في أي ملف.
// يحتاجه الخادم المحلي ليوقّع توكن دخول العميل، ومحاكي Firebase لا يتحقق من التوقيع.
// لا علاقة له بأي مشروع حقيقي.
import { generateKeyPairSync } from "node:crypto";

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
process.stdout.write(
  JSON.stringify({
    client_email: "e2e@demo-melz.iam.gserviceaccount.com",
    private_key: privateKey.export({ type: "pkcs8", format: "pem" }),
  })
);
