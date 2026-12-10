import 'dart:html' as html;
import '../../core/constants/app_config.dart';

// العميل على عنوانه، والإدارة والمناديب على عنوان الموظفين، والمطبخ على عنوانه، حين
// تُضبط العناوين في إعداد المطعم (SITE_URL وSTAFF_URL وKITCHEN_URL). كل عنوان يحفظ
// جلسة دخول خاصة به، فلا يختلط دخول العميل بدخول الموظف على نفس الجهاز
bool get hostsSeparated => kSiteUrl.isNotEmpty && kStaffUrl.isNotEmpty;

String get _origin => html.window.location.origin;

bool get isStaffHost => hostsSeparated && _origin == kStaffUrl;

bool get isCustomerHost =>
    !hostsSeparated || (_origin != kStaffUrl && _origin != kKitchenUrl);

// تحميل صفحة جديدة على العنوان الآخر بنفس المسار (الروابط القديمة تبقى تعمل)
void goToStaffHost(String location) => html.window.location.replace('$kStaffUrl/#$location');
