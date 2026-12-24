import 'dart:convert';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;

import '../constants/app_config.dart';

/// دفعة من ميسر كما يرسلها الخادم لصفحة الدفعات (D-047). للعرض فقط
class Txn {
  final String id;
  final String status;
  final double? amount;
  final double? fee;
  final double? refunded;
  final DateTime? createdAt;
  final DateTime? updatedAt;
  final DateTime? refundedAt;
  final DateTime? voidedAt;
  final String? orderId;
  final int? orderNumber;
  final Map<String, dynamic> source;

  const Txn({
    required this.id,
    required this.status,
    this.amount,
    this.fee,
    this.refunded,
    this.createdAt,
    this.updatedAt,
    this.refundedAt,
    this.voidedAt,
    this.orderId,
    this.orderNumber,
    this.source = const {},
  });

  static double? _num(dynamic v) => v is num ? v.toDouble() : null;
  static DateTime? _time(dynamic v) => v is String ? DateTime.tryParse(v)?.toLocal() : null;

  factory Txn.fromJson(Map<String, dynamic> j) => Txn(
        id: j['id'] as String? ?? '',
        status: j['status'] as String? ?? '',
        amount: _num(j['amount']),
        fee: _num(j['fee']),
        refunded: _num(j['refunded']),
        createdAt: _time(j['createdAt']),
        updatedAt: _time(j['updatedAt']),
        refundedAt: _time(j['refundedAt']),
        voidedAt: _time(j['voidedAt']),
        orderId: j['orderId'] as String?,
        orderNumber: (j['orderNumber'] as num?)?.toInt(),
        source: (j['source'] as Map?)?.cast<String, dynamic>() ?? const {},
      );

  String? src(String key) => source[key] as String?;

  /// وصل المبلغ، ولو رجع بعدها
  bool get taken => const {'paid', 'captured', 'refunded'}.contains(status);
}

class TxnDay {
  final List<Txn> payments;
  final bool complete;
  const TxnDay(this.payments, this.complete);
}

class TransactionsService {
  static Future<TxnDay> day(String day) async {
    const failure = 'تعذّر تحميل الدفعات، حاول بعد قليل';
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) throw Exception(failure);
    final res = await http.post(
      Uri.parse('$kWorkerUrl/payments/day'),
      headers: {
        'Authorization': 'Bearer ${await user.getIdToken()}',
        'Content-Type': 'application/json',
      },
      body: jsonEncode({'day': day}),
    );
    Map<String, dynamic> data;
    try {
      data = jsonDecode(res.body) as Map<String, dynamic>;
    } on FormatException {
      throw Exception(failure);
    }
    if (res.statusCode != 200) throw Exception(data['message'] as String? ?? failure);
    final list = (data['payments'] as List? ?? const [])
        .map((e) => Txn.fromJson((e as Map).cast<String, dynamic>()))
        .toList();
    return TxnDay(list, data['complete'] == true);
  }
}
