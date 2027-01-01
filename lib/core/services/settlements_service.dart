import 'dart:convert';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;

import '../constants/app_config.dart';

double? _num(dynamic v) => v is num ? v.toDouble() : null;

/// تحويل بنكي من ميسر كما يرسله الخادم. للعرض فقط
class Settlement {
  final String id;
  final DateTime? createdAt;
  final double? transferred;
  final String? reference;
  final int? count;

  /// «يشمل الطلبات من ... إلى ...» بتوقيت الرياض، من الخادم
  final String? rangeText;

  const Settlement({
    required this.id,
    this.createdAt,
    this.transferred,
    this.reference,
    this.count,
    this.rangeText,
  });

  factory Settlement.fromJson(Map<String, dynamic> j) => Settlement(
        id: j['id'] as String? ?? '',
        createdAt: j['createdAt'] is String ? DateTime.tryParse(j['createdAt'] as String) : null,
        transferred: _num(j['transferred']),
        reference: j['reference'] as String?,
        count: (j['count'] as num?)?.toInt(),
        rangeText: (j['range'] as Map?)?['text'] as String?,
      );
}

class SettlementPage {
  final List<Settlement> settlements;
  final int? nextPage;
  const SettlementPage(this.settlements, this.nextPage);
}

/// عملية واحدة داخل بند: طلبنا أو رقم عملية ميسر إن لم يقابلها طلب
class SettlementItem {
  final int? orderNumber;
  final String? paymentId;

  /// تاريخ العملية ووقتها بتوقيت الرياض، من الخادم
  final String? atText;
  final double amount;
  final double fee;
  final bool flagged;

  const SettlementItem({
    this.orderNumber,
    this.paymentId,
    this.atText,
    required this.amount,
    required this.fee,
    required this.flagged,
  });

  factory SettlementItem.fromJson(Map<String, dynamic> j) => SettlementItem(
        orderNumber: (j['orderNumber'] as num?)?.toInt(),
        paymentId: j['paymentId'] as String?,
        atText: j['atText'] as String?,
        amount: _num(j['amount']) ?? 0,
        fee: _num(j['fee']) ?? 0,
        flagged: j['flagged'] == true,
      );
}

class SettlementRow {
  final String key;
  final String label;
  final double total;
  final List<SettlementItem> items;
  const SettlementRow(this.key, this.label, this.total, this.items);

  factory SettlementRow.fromJson(Map<String, dynamic> j) => SettlementRow(
        j['key'] as String? ?? '',
        j['label'] as String? ?? '',
        _num(j['total']) ?? 0,
        (j['items'] as List? ?? const [])
            .map((e) => SettlementItem.fromJson((e as Map).cast<String, dynamic>()))
            .toList(),
      );
}

/// تفصيل التحويل محسوباً في الخادم
class SettlementDetail {
  final Settlement settlement;
  final List<SettlementRow> rows;
  final double net;
  final bool matches;
  final bool complete;
  final double? difference;
  final String csv;

  const SettlementDetail({
    required this.settlement,
    required this.rows,
    required this.net,
    required this.matches,
    required this.complete,
    required this.difference,
    required this.csv,
  });
}

/// جزء من رصيد ميسر: قيد المعالجة، أو بانتظار التحويل القادم، أو قيد التحويل
class BalancePart {
  final String label;
  final double amount;
  const BalancePart(this.label, this.amount);
}

/// ما في ميسر ولم يدخل أي تحويل بعد، محسوباً في الخادم
class PendingBalance {
  final double? total;
  final List<BalancePart> parts;
  final List<SettlementRow> rows;
  final double net;
  final bool matches;
  final bool complete;
  final double? difference;

  const PendingBalance({
    required this.total,
    required this.parts,
    required this.rows,
    required this.net,
    required this.matches,
    required this.complete,
    required this.difference,
  });
}

class SettlementsService {
  static const _failure = 'تعذّر تحميل التحويلات، حاول بعد قليل';

  static Future<Map<String, dynamic>> _call(Map<String, dynamic> body) async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) throw Exception(_failure);
    final res = await http.post(
      Uri.parse('$kWorkerUrl/payments/settlements'),
      headers: {
        'Authorization': 'Bearer ${await user.getIdToken()}',
        'Content-Type': 'application/json',
      },
      body: jsonEncode(body),
    );
    Map<String, dynamic> data;
    try {
      data = jsonDecode(res.body) as Map<String, dynamic>;
    } on FormatException {
      throw Exception(_failure);
    }
    if (res.statusCode != 200) throw Exception(data['message'] as String? ?? _failure);
    return data;
  }

  static Future<SettlementPage> list(int page) async {
    final data = await _call({'action': 'list', 'page': page});
    final list = (data['settlements'] as List? ?? const [])
        .map((e) => Settlement.fromJson((e as Map).cast<String, dynamic>()))
        .toList();
    return SettlementPage(list, (data['nextPage'] as num?)?.toInt());
  }

  static Future<PendingBalance> pending() async {
    final data = await _call({'action': 'pending'});
    return PendingBalance(
      total: _num(data['total']),
      parts: (data['parts'] as List? ?? const [])
          .map((e) => (e as Map).cast<String, dynamic>())
          .map((e) => BalancePart(e['label'] as String? ?? '', _num(e['amount']) ?? 0))
          .toList(),
      rows: (data['rows'] as List? ?? const [])
          .map((e) => SettlementRow.fromJson((e as Map).cast<String, dynamic>()))
          .toList(),
      net: _num(data['net']) ?? 0,
      matches: data['matches'] == true,
      complete: data['complete'] == true,
      difference: _num(data['difference']),
    );
  }

  static Future<SettlementDetail> show(String id) async {
    final data = await _call({'action': 'show', 'id': id});
    return SettlementDetail(
      settlement: Settlement.fromJson((data['settlement'] as Map? ?? const {}).cast<String, dynamic>()),
      rows: (data['rows'] as List? ?? const [])
          .map((e) => SettlementRow.fromJson((e as Map).cast<String, dynamic>()))
          .toList(),
      net: _num(data['net']) ?? 0,
      matches: data['matches'] == true,
      complete: data['complete'] == true,
      difference: _num(data['difference']),
      csv: data['csv'] as String? ?? '',
    );
  }
}
