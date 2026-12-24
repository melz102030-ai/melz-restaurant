/// إعداد بلاطات الخريطة الموحّد لكل الشاشات (العميل، المندوب، لوحة التحكم).
///
/// نستخدم بلاطات OpenStreetMap الرسمية: مجانية بلا مفتاح ولا حساب ولا فوترة،
/// وأسماء الأماكن فيها بالعربية داخل السعودية. (CARTO صار يطلب مفتاحاً مدفوعاً
/// ويُرجع صورة "API KEY REQUIRED".)
///
/// شروط الاستخدام: إظهار الإسناد، وترويسة تعرّف التطبيق، واستهلاك معتدل.
class MapConfig {
  const MapConfig._();

  /// قالب رابط البلاطات، يستهلكه TileLayer في flutter_map مباشرة.
  static const String tileUrl =
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  /// اسم الحزمة المطلوب من flutter_map لترويسة User-Agent عند جلب البلاطات.
  static const String userAgentPackageName = 'com.melz.restaurant';

  /// نص الإسناد الواجب عرضه فوق كل خريطة (شرط رخصة OpenStreetMap).
  static const String attribution = '© OpenStreetMap';
}
