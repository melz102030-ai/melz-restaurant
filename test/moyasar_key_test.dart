import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/core/config/tenant.dart';

void main() {
  test('المفتاح الحقيقي للموقع الرئيسي وحده، والتجريبي للنسخة التجريبية وحدها', () {
    const live = 'pk_live_x', test = 'pk_test_x';
    expect(Tenant.keyFitsProject(live, 'melz-restaurant'), isTrue);
    expect(Tenant.keyFitsProject(test, 'melz-staging'), isTrue);
    expect(Tenant.keyFitsProject(test, 'melz-restaurant'), isFalse);
    expect(Tenant.keyFitsProject(live, 'melz-staging'), isFalse);
    expect(Tenant.keyFitsProject('', 'melz-restaurant'), isFalse);
  });

  test('بلا مفتاح عند البناء لا يظهر الدفع الإلكتروني', () {
    expect(Tenant.onlinePaymentsAvailable, isFalse);
  });
}
