// نسخة وهمية محلية من خدمة الرسائل Authentica لاختبارات الرحلة فقط: لا ترسل أي رسالة،
// وتقبل الرمز الثابت E2E_OTP وحده. يوجّه الخادم المحلي إليها بالمتغير AUTHENTICA_ORIGIN.
import { createServer } from "node:http";
import { E2E_OTP } from "./seed.mjs";

const port = Number(process.argv[2] ?? 8788);

createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    let data = {};
    try {
      data = JSON.parse(body || "{}");
    } catch {}
    const reply = (status, obj) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(obj));
    };
    if (req.method === "POST" && req.url === "/api/v2/send-otp") return reply(200, { success: true });
    if (req.method === "POST" && req.url === "/api/v2/verify-otp") {
      return reply(200, { status: String(data.otp ?? "").trim() === E2E_OTP });
    }
    reply(404, { error: "not-found" });
  });
}).listen(port, "127.0.0.1");
