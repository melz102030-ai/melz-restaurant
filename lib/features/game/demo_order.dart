import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/models/order_model.dart';
import '../customer/providers/orders_provider.dart';

/// طلب وهمي لمعاينة صفحة التتبع واللعبة برابط مباشر (/track/demo) لأي زائر.
/// يعيش في ذاكرة المتصفح فقط: لا يُقرأ من قاعدة البيانات ولا يُكتب فيها، والدفع
/// كاش وبلا أصناف ناقصة فلا تظهر في الصفحة أي خطوة تكتب شيئاً.
/// يتقدم خطوة كل دقيقة (انتظار، تحضير، جاهز، توصيل) ويقف على التوصيل.
const kDemoOrderId = 'demo';

DateTime? _start;

OrderModel _demoOrder(DateTime start) {
  final mins = DateTime.now().difference(start).inMinutes;
  const steps = [
    OrderStatus.pending,
    OrderStatus.preparing,
    OrderStatus.ready,
    OrderStatus.outForDelivery,
  ];
  return OrderModel(
    id: kDemoOrderId,
    orderNumber: 1234,
    customerId: '',
    customerName: 'زائر',
    customerPhone: '',
    items: const [
      OrderItem(menuItemId: 'demo-1', name: 'وجبة برجر', price: 32, quantity: 1),
      OrderItem(menuItemId: 'demo-2', name: 'بطاطس', price: 9, quantity: 2),
    ],
    subtotal: 50,
    deliveryFee: 10,
    total: 60,
    status: steps[mins.clamp(0, steps.length - 1)],
    createdAt: start,
    updatedAt: start.add(Duration(minutes: mins.clamp(0, steps.length - 1))),
    estimatedMinutes: 15,
    estimatedSetAt: start,
    orderType: OrderType.delivery,
    paymentMethod: PaymentMethod.cash,
  );
}

Stream<OrderModel?> _demoStream() async* {
  final now = DateTime.now();
  // كل فتح جديد بعد 10 دقائق يبدأ المعاينة من أولها
  if (_start == null || now.difference(_start!).inMinutes >= 10) _start = now;
  final start = _start!;
  yield _demoOrder(start);
  yield* Stream.periodic(const Duration(seconds: 5), (_) => _demoOrder(start));
}

/// يغلّف صفحة التتبع أو اللعبة بالطلب الوهمي إن كان المعرّف «demo»، وإلا يعيدها كما هي.
Widget demoOrderScope(String orderId, Widget child) {
  if (orderId != kDemoOrderId) return child;
  return ProviderScope(
    overrides: [trackOrderProvider.overrideWith((ref, id) => _demoStream())],
    child: child,
  );
}
