import 'package:cloud_firestore/cloud_firestore.dart';

DateTime? _date(Object? v) => v is Timestamp ? v.toDate() : null;
double? _num(Object? v) => (v as num?)?.toDouble();

/// فرق واحد بين طلب ودفعته في ميسر. ours وmoyasar بالريال، وnull حيث لا وجود للطرف
class ReconciliationDiff {
  final String type;
  final int? orderNumber;
  final String? paymentId;
  final double? ours;
  final double? moyasar;

  const ReconciliationDiff({
    required this.type,
    this.orderNumber,
    this.paymentId,
    this.ours,
    this.moyasar,
  });

  factory ReconciliationDiff.fromMap(Map<String, dynamic> m) => ReconciliationDiff(
        type: m['type'] as String? ?? '',
        orderNumber: (m['orderNumber'] as num?)?.toInt(),
        paymentId: m['paymentId'] as String?,
        ours: _num(m['ours']),
        moyasar: _num(m['moyasar']),
      );

  /// رقم المرجع كما يظهر في لوحة ميسر
  String? get reference => paymentId?.split('-').last;

  String get label => switch (type) {
        'payment-without-order' => 'دفعة بلا طلب',
        'paid-not-confirmed' => 'مدفوع في ميسر ولم يتأكد عندنا',
        'duplicate-payment' => 'دفعة ثانية للطلب نفسه',
        'amount' => 'المبلغ المدفوع مختلف',
        'refund' => 'المبلغ المسترجع مختلف',
        'order-without-payment' => 'طلب مدفوع بلا دفعة في ميسر',
        _ => 'فرق',
      };
}

enum ReconciliationStatus { ok, diff, partial, failed }

/// نتيجة مطابقة يوم، يكتبها الخادم وحده (cloudflare/lean-payments/reconcile.js)
class Reconciliation {
  final String day;
  final ReconciliationStatus status;
  final DateTime? ranAt;
  final DateTime? reviewedAt;
  final int ordersCount;
  final int paymentsCount;
  final double ordersPaid;
  final double ordersReturned;
  final double paymentsPaid;
  final double paymentsReturned;
  final int diffsCount;
  final List<ReconciliationDiff> diffs;

  const Reconciliation({
    required this.day,
    required this.status,
    this.ranAt,
    this.reviewedAt,
    this.ordersCount = 0,
    this.paymentsCount = 0,
    this.ordersPaid = 0,
    this.ordersReturned = 0,
    this.paymentsPaid = 0,
    this.paymentsReturned = 0,
    this.diffsCount = 0,
    this.diffs = const [],
  });

  factory Reconciliation.fromMap(Map<String, dynamic> m) => Reconciliation(
        day: m['day'] as String? ?? '',
        status: ReconciliationStatus.values.firstWhere(
          (s) => s.name == m['status'],
          orElse: () => ReconciliationStatus.failed,
        ),
        ranAt: _date(m['ranAt']),
        reviewedAt: _date(m['reviewedAt']),
        ordersCount: (m['ordersCount'] as num?)?.toInt() ?? 0,
        paymentsCount: (m['paymentsCount'] as num?)?.toInt() ?? 0,
        ordersPaid: _num(m['ordersPaid']) ?? 0,
        ordersReturned: _num(m['ordersReturned']) ?? 0,
        paymentsPaid: _num(m['paymentsPaid']) ?? 0,
        paymentsReturned: _num(m['paymentsReturned']) ?? 0,
        diffsCount: (m['diffsCount'] as num?)?.toInt() ?? 0,
        diffs: ((m['diffs'] as List?) ?? const [])
            .map((d) => ReconciliationDiff.fromMap(Map<String, dynamic>.from(d as Map)))
            .toList(),
      );

  bool get needsReview => status == ReconciliationStatus.diff && reviewedAt == null;
}

/// اليوم بتوقيت الرياض كما يحسبه الخادم، أياً كان توقيت الجهاز
String riyadhDay(DateTime now) =>
    now.toUtc().add(const Duration(hours: 3)).toIso8601String().substring(0, 10);
