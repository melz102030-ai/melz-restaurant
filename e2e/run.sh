#!/usr/bin/env bash
# يعمل داخل emulators:exec: يشغّل خادم الطلبات وخدمة الرسائل الوهمية والموقع، ثم الرحلة.
# كله محلي: لا رسائل حقيقية، ولا مفاتيح حقيقية، ولا اتصال بقاعدة البيانات الحية.
set -u

# مجلد الموقع المبني (يُغيَّر في التشغيل المحلي فقط)
WEB_DIR="${WEB_DIR:-build/web}"
# مفتاح وهمي يُولَّد الآن لتوقيع توكن دخول العميل، ولا يُحفظ
SA_JSON="$(node e2e/test-service-account.mjs)"
# تخزين الخادم المحلي (حد إرسال الرموز وغيره) يبدأ فارغاً في كل تشغيل
rm -rf "$RUNNER_TEMP/worker-state"

node e2e/fake-authentica.mjs 8788 &
(cd cloudflare/lean-payments && npx --yes wrangler@4.167.0 dev --port 8787 --ip 127.0.0.1 \
  --var FIREBASE_PROJECT_ID:demo-melz \
  --var FIRESTORE_EMULATOR_ORIGIN:http://127.0.0.1:8080 \
  --var AUTHENTICA_ORIGIN:http://127.0.0.1:8788 \
  --var AUTHENTICA_KEY:e2e \
  --var "FIREBASE_SERVICE_ACCOUNT_JSON:$SA_JSON" \
  --persist-to "$RUNNER_TEMP/worker-state" \
  > "$RUNNER_TEMP/worker.log" 2>&1) &
node e2e/serve.mjs "$WEB_DIR" 5000 &

for _ in $(seq 1 90); do
  if curl -s -o /dev/null http://127.0.0.1:8787/ && curl -s -o /dev/null http://127.0.0.1:5000/; then
    node e2e/order_flow.mjs
    status=$?
    if [ "$status" -ne 0 ]; then
      grep -iE "error|exception|failed" "$RUNNER_TEMP/worker.log" | tail -n 3 | sed 's/^/الخادم: /' >> "$E2E_ERRORS"
    fi
    exit "$status"
  fi
  sleep 2
done
echo "لم يعمل خادم الطلبات" >> "$E2E_ERRORS"
tail -n 5 "$RUNNER_TEMP/worker.log" >> "$E2E_ERRORS"
exit 1
