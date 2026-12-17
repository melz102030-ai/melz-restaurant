import 'dart:html' as html;
import 'package:firebase_auth/firebase_auth.dart';
import '../../core/constants/app_config.dart';

/// شاشة المطبخ الثقيلة داخل حزمة فلاتر الكاملة أُزيلت نهائياً — استُبدلت
/// بنسخة kitchen-lite الخفيفة (صفحة ويب عادية منفصلة تماماً، راجع
/// web_kitchen_lite/) المخصَّصة لأجهزة الكاشير ضعيفة الإمكانيات، منشورة على
/// رابط قصير مقصود (/k/). أي دخول بدور "مطبخ" (تسجيل دخول حقيقي أو معاينة
/// سريعة) يُحوَّل لها مباشرة عبر تحميل صفحة جديدة بالكامل، لا عبر توجيه
/// داخلي ضمن تطبيق فلاتر.
///
/// إن كان للمطبخ عنوان مستقل (KITCHEN_URL) تُغلق الجلسة هنا أولاً، ويدخل المطبخ
/// على عنوانه، فلا تبقى جلسته على عنوان العميل أو الموظفين
void redirectToKitchenLite() {
  if (kKitchenUrl.isNotEmpty && html.window.location.origin != kKitchenUrl) {
    FirebaseAuth.instance
        .signOut()
        .whenComplete(() => html.window.location.href = '$kKitchenUrl/k/#/kitchen');
    return;
  }
  html.window.location.href = '/k/#/kitchen';
}

void reloadPage() {
  html.window.location.reload();
}
