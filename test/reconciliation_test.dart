import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/core/models/reconciliation.dart';

void main() {
  test('نتيجة الخادم تُقرأ كاملة، والفرق غير المراجَع ينتظر الإدارة', () {
    final r = Reconciliation.fromMap({
      'day': '2026-12-12',
      'status': 'diff',
      'ordersCount': 2.0,
      'ordersPaid': 70,
      'diffsCount': 1.0,
      'diffs': [
        {'type': 'amount', 'orderNumber': 1453, 'paymentId': 'a-b-2640d97f7542', 'ours': 35, 'moyasar': 30.5},
      ],
    });
    expect(r.needsReview, isTrue);
    expect(r.ordersCount, 2);
    expect(r.diffs.single.reference, '2640d97f7542');
    expect(r.diffs.single.moyasar, 30.5);
  });

  test('حالة غير معروفة لا تُعرض مطابقة', () {
    expect(Reconciliation.fromMap({'day': 'x', 'status': 'new'}).status, ReconciliationStatus.failed);
  });

  test('اليوم بتوقيت الرياض', () {
    expect(riyadhDay(DateTime.utc(2026, 12, 12, 21, 30)), '2026-12-13');
    expect(riyadhDay(DateTime.utc(2026, 12, 12, 20, 30)), '2026-12-12');
  });
}
