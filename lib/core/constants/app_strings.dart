import '../config/tenant.dart';

class AppStrings {
  // App Info
  static const String appName = Tenant.brandName;
  static const String appTagline = 'أشهى المأكولات بين يديك';

  // Auth
  static const String login = 'تسجيل الدخول';
  static const String logout = 'تسجيل الخروج';
  static const String phoneNumber = 'رقم الجوال';
  static const String enterPhone = 'أدخل رقم جوالك';
  static const String sendOtp = 'إرسال رمز التحقق';
  static const String verifyOtp = 'التحقق من الرمز';
  static const String enterOtp = 'أدخل رمز التحقق';
  static const String otpSentWhatsapp = 'تم إرسال رمز التحقق عبر واتساب';
  static const String resendOtp = 'إعادة الإرسال';
  static const String openWhatsapp = 'فتح واتساب';
  static const String otpExpires = 'ينتهي الرمز خلال';

  // Navigation
  static const String home = 'الرئيسية';
  static const String menu = 'القائمة';
  static const String cart = 'السلة';
  static const String orders = 'طلباتي';
  static const String profile = 'حسابي';

  // Menu
  static const String allCategories = 'الكل';
  static const String addToCart = 'أضف للسلة';
  static const String search = 'بحث في القائمة...';
  static const String noItemsFound = 'لا توجد عناصر';

  // Cart
  static const String myCart = 'سلة التسوق';
  static const String emptyCart = 'السلة فارغة';
  static const String total = 'الإجمالي';
  static const String subtotal = 'المجموع';
  static const String deliveryFee = 'رسوم التوصيل';
  static const String checkout = 'إتمام الطلب';
  static const String notes = 'ملاحظات للمطعم';
  static const String notesHint = '';

  // Order Status
  static const String orderPlaced = 'تم استلام الطلب';
  static const String orderPending = 'قيد الانتظار';
  static const String orderConfirmed = 'تم التأكيد';
  static const String orderPreparing = 'قيد التحضير';
  static const String orderReady = 'جاهز للتسليم';
  static const String orderDelivered = 'تم التسليم';
  static const String orderCancelled = 'ملغى';
  static const String trackOrder = 'تتبع الطلب';
  static const String orderDetails = 'تفاصيل الطلب';

  // Admin
  static const String dashboard = 'لوحة التحكم';
  static const String menuManagement = 'إدارة القائمة';
  static const String reportsAnalytics = 'التقارير والتحليلات';
  static const String settings = 'الإعدادات';
  static const String users = 'المستخدمون';
  static const String addItem = 'إضافة عنصر';
  static const String editItem = 'تعديل عنصر';
  static const String deleteItem = 'حذف عنصر';
  static const String addCategory = 'إضافة فئة';
  static const String totalOrders = 'إجمالي الطلبات';
  static const String totalRevenue = 'إجمالي الإيرادات';
  static const String todayOrders = 'طلبات اليوم';
  static const String activeOrders = 'الطلبات النشطة';

  // Kitchen
  static const String kitchenDisplay = 'شاشة المطبخ';
  static const String newOrders = 'طلبات جديدة';
  static const String inProgress = 'قيد التنفيذ';
  static const String completed = 'مكتملة';
  static const String confirm = 'تأكيد';
  static const String startPreparing = 'بدء التحضير';
  static const String markReady = 'جاهز';
  static const String markDelivered = 'تم التسليم';

  // Settings
  static const String restaurantName = 'اسم المطعم';
  static const String openingHours = 'ساعات العمل';
  static const String isOpen = 'المطعم مفتوح';
  static const String isClosed = 'المطعم مغلق';
  static const String minOrderAmount = 'الحد الأدنى للطلب';
  static const String currency = 'ريال';

  // Common
  static const String save = 'حفظ';
  static const String cancel = 'إلغاء';
  static const String delete = 'حذف';
  static const String edit = 'تعديل';
  static const String add = 'إضافة';
  static const String yes = 'نعم';
  static const String no = 'لا';
  static const String loading = 'جاري التحميل...';
  static const String retry = 'إعادة المحاولة';
  static const String error = 'حدث خطأ';
  static const String success = 'تمت العملية بنجاح';
  static const String confirmDelete = 'هل أنت متأكد من الحذف؟';
  static const String sar = 'ر.س';
  static const String pieces = 'قطعة';
  static const String minutes = 'دقيقة';
}
