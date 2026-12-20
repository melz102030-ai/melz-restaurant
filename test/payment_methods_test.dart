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

  group('الحد الأدنى للدفع الإلكتروني (D-044)', () {
    const s = RestaurantSettings(minOrderAmount: 25);
    const all = [PaymentMethod.applePay, PaymentMethod.mada, PaymentMethod.cash, PaymentMethod.manualBankTransfer];
    PaymentMethod? pick(double total, {PaymentMethod? chosen, List<PaymentMethod> from = all}) =>
        s.pickPaymentMethod(from, chosen: chosen, itemsTotal: total);

    test('تحت الحد النقد تلقائياً، وعند الحد أو فوقه الإلكتروني', () {
      expect(pick(24.99), PaymentMethod.cash);
      expect(pick(25), PaymentMethod.applePay);
      expect(pick(24.999999999), PaymentMethod.applePay);
      expect(pick(40, from: [PaymentMethod.mada, PaymentMethod.cash]), PaymentMethod.mada);
    });

    test('اختيار العميل يبقى ما دام متاحاً لمبلغه', () {
      expect(pick(40, chosen: PaymentMethod.cash), PaymentMethod.cash);
      expect(pick(40, chosen: PaymentMethod.mada), PaymentMethod.mada);
      // نقصت سلته بعد اختيار مدى
      expect(pick(10, chosen: PaymentMethod.mada), PaymentMethod.cash);
    });

    test('النقد موقوف: التحويل، وإلا بقي الإلكتروني ظاهراً ويُرفض عند الطلب', () {
      expect(pick(10, from: [PaymentMethod.mada, PaymentMethod.manualBankTransfer]), PaymentMethod.manualBankTransfer);
      expect(pick(10, from: [PaymentMethod.mada]), PaymentMethod.mada);
      expect(s.isBelowMinimum(PaymentMethod.mada, 10), isTrue);
      expect(s.isBelowMinimum(PaymentMethod.cash, 10), isFalse);
      expect(pick(10, from: []), isNull);
    });

    test('نص الرسالة باسم الطريقة والمبلغ', () {
      expect(s.minimumText(PaymentMethod.mada), 'الحد الأدنى للدفع عبر مدى هو 25 ريال');
      expect(const RestaurantSettings(minOrderAmount: 22.5).minimumText(PaymentMethod.applePay),
          'الحد الأدنى للدفع عبر Apple Pay هو 22.5 ريال');
    });
  });
}
