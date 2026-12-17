import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/core/models/order_model.dart';
import 'package:melz_restaurant/core/models/settings_model.dart';

// السلة تعرض المتاح فقط، وأول المتاح هو المختار تلقائياً
void main() {
  List<PaymentMethod> methods(
    CashPaymentPolicy cash, {
    bool isDelivery = false,
    bool online = false,
    bool applePay = false,
    String? iban,
  }) =>
      RestaurantSettings(cashPaymentPolicy: cash, bankIban: iban)
          .paymentMethodsFor(isDelivery: isDelivery, online: online, applePay: applePay);

  test('النقد الموقوف لا يظهر', () {
    expect(methods(CashPaymentPolicy.disabled, online: true), [PaymentMethod.mada]);
  });

  test('المختار تلقائياً: Apple Pay لمن يدعمه جهازه، وإلا مدى، لا النقد (طلب المالك 2026-12-18)', () {
    expect(methods(CashPaymentPolicy.both, online: true, applePay: true, iban: 'SA00'),
        [PaymentMethod.applePay, PaymentMethod.mada, PaymentMethod.cash, PaymentMethod.manualBankTransfer]);
    expect(methods(CashPaymentPolicy.both, online: true, iban: 'SA00'),
        [PaymentMethod.mada, PaymentMethod.cash, PaymentMethod.manualBankTransfer]);
  });

  test('سياسة النقد تتبع نوع الطلب', () {
    expect(methods(CashPaymentPolicy.deliveryOnly, isDelivery: true), [PaymentMethod.cash]);
    expect(methods(CashPaymentPolicy.deliveryOnly), isEmpty);
    expect(methods(CashPaymentPolicy.pickupOnly), [PaymentMethod.cash]);
    expect(methods(CashPaymentPolicy.pickupOnly, isDelivery: true), isEmpty);
  });

  test('إيقاف الدفع الإلكتروني يبقي النقد والتحويل', () {
    expect(methods(CashPaymentPolicy.both, online: false, applePay: true, iban: 'SA00'),
        [PaymentMethod.cash, PaymentMethod.manualBankTransfer]);
  });

  test('لا طريقة متاحة: قائمة فارغة', () {
    expect(methods(CashPaymentPolicy.disabled), isEmpty);
  });
}
