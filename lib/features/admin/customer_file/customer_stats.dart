import '../../../core/models/order_model.dart';

/// صنف من أكثر ما طلبه العميل: اسمه الأحدث وعدد مرات طلبه
typedef TopItem = ({String name, int quantity});

/// ملخص ملف العميل من طلباته. دوال بحتة بلا قراءة من قاعدة البيانات
class CustomerStats {
  final int orderCount;
  final int deliveredCount;
  final int cancelledCount;
  final DateTime? firstOrderAt;
  final DateTime? lastOrderAt;

  /// مجموع الطلبات المسلَّمة وحدها
  final double totalSpent;
  final List<TopItem> topItems;

  /// طرق الدفع بعدد الطلبات، الأكثر أولاً
  final List<({PaymentMethod method, int count})> paymentMethods;

  /// عناوين التوصيل بلا تكرار، الأحدث أولاً
  final List<String> addresses;

  const CustomerStats({
    required this.orderCount,
    required this.deliveredCount,
    required this.cancelledCount,
    required this.firstOrderAt,
    required this.lastOrderAt,
    required this.totalSpent,
    required this.topItems,
    required this.paymentMethods,
    required this.addresses,
  });

  double get averageOrder => deliveredCount == 0 ? 0 : totalSpent / deliveredCount;

  factory CustomerStats.from(List<OrderModel> orders, {int topCount = 5}) {
    final sorted = [...orders]..sort((a, b) => b.createdAt.compareTo(a.createdAt));
    var delivered = 0;
    var cancelled = 0;
    var spent = 0.0;
    final itemQty = <String, int>{};
    final itemName = <String, String>{};
    final pays = <PaymentMethod, int>{};
    final addresses = <String>[];
    final seenAddresses = <String>{};

    for (final o in sorted) {
      if (o.status == OrderStatus.cancelled) {
        cancelled++;
        continue;
      }
      pays[o.paymentMethod] = (pays[o.paymentMethod] ?? 0) + 1;
      final address = (o.deliveryAddress ?? '').trim().replaceAll(RegExp(r'\s+'), ' ');
      if (o.orderType == OrderType.delivery && address.isNotEmpty && seenAddresses.add(address)) {
        addresses.add(address);
      }
      if (o.status == OrderStatus.delivered) {
        delivered++;
        spent += o.total;
      }
      for (final item in o.items) {
        final key = item.menuItemId.isNotEmpty ? item.menuItemId : item.name.trim();
        if (key.isEmpty) continue;
        itemQty[key] = (itemQty[key] ?? 0) + item.quantity;
        // الطلبات مرتبة من الأحدث، فأول اسم هو الاسم الحالي للصنف
        itemName.putIfAbsent(key, () => item.name.trim());
      }
    }

    final top = itemQty.entries.toList()
      ..sort((a, b) => b.value != a.value
          ? b.value.compareTo(a.value)
          : itemName[a.key]!.compareTo(itemName[b.key]!));
    final payList = pays.entries.toList()..sort((a, b) => b.value.compareTo(a.value));

    return CustomerStats(
      orderCount: sorted.length,
      deliveredCount: delivered,
      cancelledCount: cancelled,
      firstOrderAt: sorted.isEmpty ? null : sorted.last.createdAt,
      lastOrderAt: sorted.isEmpty ? null : sorted.first.createdAt,
      totalSpent: spent,
      topItems: [
        for (final e in top.take(topCount)) (name: itemName[e.key]!, quantity: e.value),
      ],
      paymentMethods: [for (final e in payList) (method: e.key, count: e.value)],
      addresses: addresses,
    );
  }
}

/// ترتيب الطلب بين طلبات عميله: 1 لأول طلب. الملغاة قبله لا تُحتسب، والطلب نفسه
/// يُحسب وإن لم يكن في السجل بعد (طلب جديد بعد تحميل السجل)
int orderRank(OrderModel order, List<OrderModel> history) {
  var before = 0;
  for (final o in history) {
    if (o.id == order.id || o.status == OrderStatus.cancelled) continue;
    if (o.createdAt.isBefore(order.createdAt)) before++;
  }
  return before + 1;
}

String orderRankLabel(int rank) => rank <= 1 ? 'أول طلب' : 'الطلب $rank';
