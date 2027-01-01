import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/core/models/order_model.dart';
import 'package:melz_restaurant/features/admin/customer_file/customer_stats.dart';

OrderItem _item(String id, String name, int quantity) =>
    OrderItem(menuItemId: id, name: name, price: 10, quantity: quantity);

OrderModel _order(
  String id,
  DateTime at, {
  double total = 50,
  OrderStatus status = OrderStatus.delivered,
  List<OrderItem> items = const [],
  PaymentMethod method = PaymentMethod.cash,
  OrderType type = OrderType.pickup,
  String? address,
}) =>
    OrderModel(
      id: id,
      customerId: 'c1',
      customerName: 'سارة',
      customerPhone: '0500000000',
      items: items,
      subtotal: total,
      deliveryFee: 0,
      total: total,
      status: status,
      createdAt: at,
      updatedAt: at,
      paymentMethod: method,
      orderType: type,
      deliveryAddress: address,
    );

void main() {
  final d1 = DateTime(2026, 12, 1, 12);
  final d2 = DateTime(2026, 12, 5, 12);
  final d3 = DateTime(2026, 12, 9, 12);
  final d4 = DateTime(2026, 12, 20, 12);

  final orders = [
    _order('a', d1,
        total: 40,
        items: [_item('burger', 'برجر قديم', 2), _item('fries', 'بطاطس', 1)],
        type: OrderType.delivery,
        address: 'حي النرجس'),
    _order('b', d2, total: 60, status: OrderStatus.cancelled, items: [_item('cola', 'كولا', 9)]),
    _order('c', d3,
        total: 80,
        items: [_item('burger', 'برجر لحم', 1)],
        method: PaymentMethod.mada,
        type: OrderType.delivery,
        address: ' حي  النرجس '),
    _order('d', d4,
        total: 30,
        status: OrderStatus.preparing,
        items: [_item('fries', 'بطاطس', 3)],
        method: PaymentMethod.mada,
        type: OrderType.delivery,
        address: 'حي الملقا'),
  ];

  test('ملخص العميل: المسلَّم وحده في المدفوع، والملغاة خارج الأصناف والعناوين', () {
    final s = CustomerStats.from(orders);
    expect(s.orderCount, 4);
    expect(s.cancelledCount, 1);
    expect(s.deliveredCount, 2);
    expect(s.totalSpent, 120);
    expect(s.averageOrder, 60);
    expect(s.firstOrderAt, d1);
    expect(s.lastOrderAt, d4);
    // الاسم الأحدث للصنف، والكولا من طلب ملغى لا تُحسب
    expect(s.topItems, [(name: 'بطاطس', quantity: 4), (name: 'برجر لحم', quantity: 3)]);
    expect(s.paymentMethods.first, (method: PaymentMethod.mada, count: 2));
    expect(s.paymentMethods.last, (method: PaymentMethod.cash, count: 1));
    // العنوان نفسه بمسافات مختلفة لا يتكرر، والأحدث أولاً
    expect(s.addresses, ['حي الملقا', 'حي النرجس']);
  });

  test('بلا طلبات', () {
    final s = CustomerStats.from(const []);
    expect(s.orderCount, 0);
    expect(s.averageOrder, 0);
    expect(s.firstOrderAt, isNull);
    expect(s.topItems, isEmpty);
  });

  test('ترتيب الطلب: الملغى قبله لا يُحتسب، والطلب الجديد خارج السجل يُرتَّب', () {
    expect(orderRank(orders[0], orders), 1);
    expect(orderRank(orders[2], orders), 2);
    expect(orderRank(orders[3], orders), 3);
    final fresh = _order('e', DateTime(2026, 12, 25));
    expect(orderRank(fresh, orders), 4);
    expect(orderRankLabel(1), 'أول طلب');
    expect(orderRankLabel(4), 'الطلب 4');
  });
}
