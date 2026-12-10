// قيم وقت البناء. وضع الاختبار (E2E) يتصل بالمحاكي المحلي فقط، ولا يدخل نسخة العملاء
// لأنه لا يتفعل إلا بتمرير --dart-define=E2E=true في بناء الاختبار.
const bool kE2E = bool.fromEnvironment('E2E');

const String kWorkerUrl = String.fromEnvironment(
  'WORKER_URL',
  defaultValue: 'https://melz-lean-payments.melz102030.workers.dev',
);

// عناوين الواجهات المستقلة: العميل، والموظفون (الإدارة والمناديب)، والمطبخ. لكل
// عنوان جلسة دخول وتطبيق تثبيت مستقل. فارغة = كل الواجهات على عنوان واحد كما كان.
// راجع tool/write_hosts.mjs ولib/shared/utils/hosts.dart
const String kSiteUrl = String.fromEnvironment('SITE_URL');
const String kStaffUrl = String.fromEnvironment('STAFF_URL');
const String kKitchenUrl = String.fromEnvironment('KITCHEN_URL');
