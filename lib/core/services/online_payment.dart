import 'dart:convert';
import 'dart:html' as html;
import 'dart:js' as js;

import '../config/tenant.dart';
import '../constants/app_config.dart';
import '../models/order_model.dart';
import '../models/settings_model.dart';

// الدفع الإلكتروني عبر ميسر (المرحلة 2، النسخة التجريبية فقط). نموذج ميسر يعمل في صفحة
// ثابتة مستقلة (web/pay.html) على النطاق نفسه، فتتسلم بيانات الجلسة من sessionStorage.
// المبلغ هنا للعرض في النموذج فقط: الخادم يطابق مبلغ الدفعة بالجلسة، فتغييره لا يُنشئ طلباً.
abstract class OnlinePayment {
  static const _storageKey = 'melz_checkout';
  static const _noteKey = 'melz_order_note';

  // ملاحظة الطلب في الذاكرة فقط، فتضيع بالخروج لصفحة الدفع. تُحفظ لهذه الرحلة، وتُقرأ مرة واحدة
  static String takeNote() => html.window.sessionStorage.remove(_noteKey) ?? '';

  static bool isOnline(PaymentMethod m) => m == PaymentMethod.mada || m == PaymentMethod.applePay;

  static bool enabledFor(RestaurantSettings settings) =>
      Tenant.onlinePaymentsAvailable && settings.onlinePaymentEnabled;

  // Apple Pay على أجهزة Apple فقط (Safari)
  static bool get applePaySupported {
    try {
      final session = js.context['ApplePaySession'];
      return session is js.JsFunction && session.callMethod('canMakePayments', []) == true;
    } catch (_) {
      return false;
    }
  }

  static void open({
    required String checkoutId,
    required int amountHalalas,
    required PaymentMethod method,
    required String project,
    required String customerPhone,
    String orderNote = '',
  }) {
    final payload = jsonEncode({
      'checkoutId': checkoutId,
      'amount': amountHalalas,
      'method': method.name,
      'project': project,
      'key': Tenant.moyasarPublishableKey,
      'label': Tenant.brandName,
      // وصف الدفعة في لوحة ميسر، ليُعرف العميل عند الاسترجاع
      'phone': customerPhone,
      // صفحة الدفع تسأل الخادم هل صار للجلسة طلب، قبل عرض النموذج (PAY-008)
      'api': kWorkerUrl,
    });
    // dart:html لا dart:js: تحويل كائنات المتصفح في dart:js تغيّر بين إصدارات Flutter
    // فتعطّل callMethod هنا بعد تحديث (place-order-failed: kx is not a function)
    html.window.sessionStorage[_storageKey] = payload;
    html.window.sessionStorage[_noteKey] = orderNote;
    html.window.location.href = '/pay.html';
  }
}
