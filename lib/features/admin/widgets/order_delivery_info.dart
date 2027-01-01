import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/models/order_model.dart';

/// حقول التوصيل كما في مستند الطلب: حالة شركة التوصيل (delivery يكتبه الخادم وحده)
/// وأوقات المراحل، تُقرأ من المستند مباشرة بلا تعديل نموذج الطلب
class OrderDeliveryRaw {
  final Map<String, dynamic> delivery;
  /// المسافة بالطريق ورسوم شركة التوصيل عند إنشاء الطلب (deliveryRoute، يكتبه الخادم وحده)
  final Map<String, dynamic> route;
  final DateTime? createdAt;
  final DateTime? acceptedAt;
  final String? address;
  final String? paymentMethod;
  final String? status;
  final String? ownDriverName;
  final int? orderNumber;

  const OrderDeliveryRaw({
    required this.delivery,
    this.route = const {},
    this.createdAt,
    this.acceptedAt,
    this.address,
    this.paymentMethod,
    this.status,
    this.ownDriverName,
    this.orderNumber,
  });

  factory OrderDeliveryRaw.fromMap(Map<String, dynamic> m) {
    final d = m['delivery'];
    final r = m['deliveryRoute'];
    return OrderDeliveryRaw(
      delivery: d is Map ? Map<String, dynamic>.from(d) : const {},
      route: r is Map ? Map<String, dynamic>.from(r) : const {},
      createdAt: readTime(m['createdAt']),
      acceptedAt: readTime(m['estimatedSetAt']),
      address: m['deliveryAddress'] as String?,
      paymentMethod: m['paymentMethod'] as String?,
      status: m['status'] as String?,
      ownDriverName: m['driverName'] as String?,
      orderNumber: (m['orderNumber'] as num?)?.toInt(),
    );
  }

  static Stream<OrderDeliveryRaw?> watch(String orderId) => FirebaseFirestore.instance
      .collection('orders')
      .doc(orderId)
      .snapshots()
      .map((s) => s.exists ? OrderDeliveryRaw.fromMap(s.data()!) : null);

  String? get state => delivery['state'] as String?;
  bool get hasCompany => state != null;
  bool get companyActive => delivery['ref'] != null && delivery['active'] == true;

  /// علق عند الشركة: لم يُرسل، أو ألغته، أو يحتاج مراجعة لوحتهم
  bool get companyStuck =>
      (state == 'failed' || state == 'cancelled' || state == 'unknown') &&
      delivery['cancelRequested'] != true;

  String? get companyDriverName {
    final n = delivery['driverName'];
    return n is String && n.trim().isNotEmpty ? n.trim() : null;
  }

  String? get driverName => companyDriverName ?? ownDriverName;

  /// لم يقبله مندوب بعد 5 دقائق من الإرسال، كما في المطبخ
  bool get noDriverYet {
    if (!companyActive || ((delivery['rank'] as num?) ?? 0) >= 2) return false;
    final sent = readTime(delivery['sentAt']);
    return sent != null && DateTime.now().difference(sent) >= const Duration(minutes: 5);
  }

  String? get statusLabel {
    switch (state) {
      case null:
        return null;
      case 'failed':
        return 'فشل الإرسال';
      case 'unknown':
        return 'راجع لوحة شركة التوصيل';
      case 'waiting-payment':
        return paymentMethod == 'manualBankTransfer' ? 'بانتظار تأكيد التحويل' : 'بانتظار تأكيد الدفع';
    }
    if (noDriverYet) return 'لم يقبله مندوب بعد';
    final l = delivery['statusLabel'];
    return l is String && l.isNotEmpty ? l : 'أُرسل للمندوب';
  }

  Color get tone {
    if (state == 'failed' || state == 'unknown' || state == 'cancelled') return AppColors.error;
    if (state == 'waiting-payment' || noDriverYet) return AppColors.warning;
    if (state == 'pickedUp' || state == 'delivered') return AppColors.success;
    return AppColors.statusOutForDelivery;
  }

  /// «المسافة 13 كم · رسوم الشركة 18.11 ر.س» للموظفين وحدهم، أو null بلا مسافة محفوظة
  String? get routeLabel {
    final km = (route['distanceKm'] as num?)?.toDouble();
    if (km == null) return null;
    final fees = ((route['totalFees'] ?? route['fees']) as num?)?.toDouble();
    final parts = ['المسافة ${_short(km, 1)} كم'];
    if (fees != null) parts.add('رسوم الشركة ${_short(fees, 2)} ر.س');
    return parts.join(' · ');
  }

  static String _short(double v, int digits) {
    final s = v.toStringAsFixed(digits);
    return s.contains('.') ? s.replaceFirst(RegExp(r'\.?0+$'), '') : s;
  }

  /// المراحل بأول وقت لكل منها، بترتيب وقوعها
  List<(String, DateTime)> get timeline {
    final t = delivery['times'] is Map ? Map<String, dynamic>.from(delivery['times'] as Map) : const {};
    final entries = <(String, DateTime?)>[
      ('الطلب', createdAt),
      ('القبول', acceptedAt),
      ('الإرسال', readTime(t['sent'])),
      ('قبول المندوب', readTime(t['accepted'])),
      ('المندوب في المطعم', readTime(t['atRestaurant'])),
      ('الجاهزية', readTime(t['ready'])),
      ('الاستلام', readTime(t['pickedUp'])),
      ('عند العميل', readTime(t['atCustomer'])),
      ('التسليم', readTime(t['delivered'])),
      ('الإلغاء', readTime(t['cancelled'])),
    ];
    final out = [
      for (final e in entries)
        if (e.$2 != null) (e.$1, e.$2!),
    ];
    out.sort((a, b) => a.$2.compareTo(b.$2));
    return out;
  }
}

/// تسمية الحالة في شاشات الموظفين. العميل يرى «في الطريق إليك»
String staffStatusLabel(OrderStatus s) => s == OrderStatus.outForDelivery ? 'خرج للتوصيل' : s.label;

/// الحالة كما في المستند (اسمها) بتسمية الموظفين
String staffStatusFromName(String name) {
  final s = OrderStatus.values.where((v) => v.name == name).firstOrNull;
  return s == null ? name : staffStatusLabel(s);
}

/// الوقت من Firestore (Timestamp)، أو نصاً كما يكتبه الخادم
DateTime? readTime(dynamic v) {
  if (v is Timestamp) return v.toDate();
  if (v is DateTime) return v;
  if (v is String) return DateTime.tryParse(v);
  return null;
}

/// الساعة بتوقيت الرياض، h:mm
String riyadhClock(DateTime t) {
  final r = t.toUtc().add(const Duration(hours: 3));
  final h = r.hour % 12 == 0 ? 12 : r.hour % 12;
  return '$h:${r.minute.toString().padLeft(2, '0')}';
}

class DeliveryStatusChip extends StatelessWidget {
  final OrderDeliveryRaw raw;
  const DeliveryStatusChip({super.key, required this.raw});

  @override
  Widget build(BuildContext context) {
    final label = raw.statusLabel;
    if (label == null) return const SizedBox.shrink();
    final c = raw.tone;
    final driver = raw.companyDriverName;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: c.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        children: [
          Container(width: 7, height: 7, decoration: BoxDecoration(color: c, shape: BoxShape.circle)),
          const SizedBox(width: 7),
          Expanded(
            child: Text(label, style: TextStyle(color: c, fontSize: 12, fontWeight: FontWeight.w700)),
          ),
          if (driver != null && raw.state != 'failed')
            Text(driver, style: TextStyle(color: AppColors.textSecondary, fontSize: 12)),
        ],
      ),
    );
  }
}

class DeliveryRouteLine extends StatelessWidget {
  final OrderDeliveryRaw raw;
  const DeliveryRouteLine({super.key, required this.raw});

  @override
  Widget build(BuildContext context) {
    final label = raw.routeLabel;
    if (label == null) return const SizedBox.shrink();
    return Text(label, style: TextStyle(color: AppColors.textSecondary, fontSize: 12, fontWeight: FontWeight.w600));
  }
}

class DeliveryTimeline extends StatelessWidget {
  final OrderDeliveryRaw raw;
  const DeliveryTimeline({super.key, required this.raw});

  @override
  Widget build(BuildContext context) {
    final items = raw.timeline;
    if (items.isEmpty) return const SizedBox.shrink();
    return Wrap(
      spacing: 12,
      runSpacing: 4,
      children: [
        for (final e in items)
          Text.rich(
            TextSpan(
              text: '${e.$1} ',
              children: [
                TextSpan(
                  text: riyadhClock(e.$2),
                  style: TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.w700),
                ),
              ],
            ),
            style: TextStyle(color: AppColors.textHint, fontSize: 11.5),
          ),
      ],
    );
  }
}
