// إعداد المطعم الحالي. يُحدَّد عند البناء من tenants/<المطعم>/tenant.json عبر
// --dart-define-from-file، والقيم الافتراضية هنا هي ميلز.
abstract class Tenant {
  static const String id = String.fromEnvironment('TENANT', defaultValue: 'melz');

  static const String brandName = String.fromEnvironment('BRAND_NAME', defaultValue: 'Meals');

  static const String firebaseApiKey =
      String.fromEnvironment('FIREBASE_API_KEY', defaultValue: 'AIzaSyC6DBWYEkTNv7QE0P7MAbtJSlSc6YiJnw0');
  static const String firebaseAppId =
      String.fromEnvironment('FIREBASE_APP_ID', defaultValue: '1:576056016616:web:54675719dc0de0da22535d');
  static const String firebaseSenderId =
      String.fromEnvironment('FIREBASE_SENDER_ID', defaultValue: '576056016616');
  static const String firebaseProjectId =
      String.fromEnvironment('FIREBASE_PROJECT_ID', defaultValue: 'melz-restaurant');
  static const String firebaseAuthDomain =
      String.fromEnvironment('FIREBASE_AUTH_DOMAIN', defaultValue: 'melz-restaurant.firebaseapp.com');
  static const String firebaseStorageBucket =
      String.fromEnvironment('FIREBASE_STORAGE_BUCKET', defaultValue: 'melz-restaurant.firebasestorage.app');

  static const String imageWorkerUrl =
      String.fromEnvironment('IMAGE_WORKER_URL', defaultValue: 'https://melz-delete-image.melz102030.workers.dev');

  // لغة تصميم موقع العميل: soft (ميلز) أو modern (حديث أنيق، راجع k_design.dart)
  static const String design = String.fromEnvironment('DESIGN', defaultValue: 'soft');

  // المفتاح العام لميسر، مقيّد بإنشاء الدفعات، ويُمرَّر عند البناء من مخزن GitHub. فارغ: لا يظهر
  // الدفع الإلكتروني. التجريبي لمشروع -staging وحده والحقيقي لغيره، فلا يختلط الوضعان.
  static const String moyasarPublishableKey = String.fromEnvironment('MOYASAR_PUBLISHABLE_KEY');
  static bool get onlinePaymentsAvailable => keyFitsProject(moyasarPublishableKey, firebaseProjectId);

  static bool keyFitsProject(String key, String projectId) =>
      key.startsWith(projectId.endsWith('-staging') ? 'pk_test_' : 'pk_live_');

  // ميزات خاصة بمطعم دون الآخر، مفصولة بفواصل في FEATURES
  static const String _features = String.fromEnvironment('FEATURES');
  static bool has(String feature) => _features.split(',').map((f) => f.trim()).contains(feature);
}
