import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/features/admin/widgets/order_delivery_info.dart';

void main() {
  test('المسافة بالطريق ورسوم الشركة للموظفين من deliveryRoute', () {
    String? label(Object? route) => OrderDeliveryRaw.fromMap({'deliveryRoute': route}).routeLabel;

    expect(label({'distanceKm': 13, 'fees': 18.11, 'totalFees': 18.11}), 'المسافة 13 كم · رسوم الشركة 18.11 ر.س');
    expect(label({'distanceKm': 13.27, 'totalFees': 20}), 'المسافة 13.3 كم · رسوم الشركة 20 ر.س');
    expect(label({'distanceKm': 9.5, 'fees': 15.5, 'totalFees': null}), 'المسافة 9.5 كم · رسوم الشركة 15.5 ر.س');
    expect(label({'distanceKm': 4}), 'المسافة 4 كم');
    expect(label(null), isNull);
    expect(label({'fees': 18}), isNull);
  });
}
