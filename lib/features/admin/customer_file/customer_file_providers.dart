import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/models/order_model.dart';
import '../../../core/models/support_ticket_model.dart';
import '../../../core/services/order_service.dart';
import '../../../core/services/support_service.dart';

/// سجل طلبات العميل مرة واحدة في الجلسة لشارة «أول طلب / الطلب N» على بطاقات الطلبات،
/// فلا تُقرأ طلباته مع كل بناء للبطاقة. استعلام بحقل واحد، والترتيب هنا
final customerHistoryProvider =
    FutureProvider.family<List<OrderModel>, String>((ref, customerId) async {
  final snap = await FirebaseFirestore.instance
      .collection('orders')
      .where('customerId', isEqualTo: customerId)
      .get();
  return snap.docs.map((d) => OrderModel.fromMap(d.data(), d.id)).toList()
    ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
});

/// طلبات العميل محدّثة ما دام ملفه مفتوحاً
final customerOrdersLiveProvider =
    StreamProvider.autoDispose.family<List<OrderModel>, String>(
  (ref, customerId) => OrderService.streamCustomerOrders(customerId),
);

final customerTicketsProvider =
    StreamProvider.autoDispose.family<List<SupportTicketModel>, String>(
  (ref, customerId) => SupportService.streamMyTickets(customerId),
);
