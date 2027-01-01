import 'dart:convert';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;

import '../constants/app_config.dart';

/// مفتاح ربط التوصيل مع شركة المناديب (D-050). الإعداد في الخادم وحده، فلا يقرؤه العميل
class DeliveryIntegrationService {
  const DeliveryIntegrationService._();

  static const _failure = 'تعذّر الاتصال، حاول بعد قليل';

  static Future<Map<String, dynamic>> call(Map<String, dynamic> body) async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) throw const DeliveryIntegrationException(_failure);
    final idToken = await user.getIdToken();
    final res = await http.post(
      Uri.parse('$kWorkerUrl/delivery/settings'),
      headers: {'Authorization': 'Bearer $idToken', 'Content-Type': 'application/json'},
      body: jsonEncode(body),
    );
    final Map<String, dynamic> data;
    try {
      data = jsonDecode(res.body) as Map<String, dynamic>;
    } on FormatException {
      throw const DeliveryIntegrationException(_failure);
    }
    if (res.statusCode != 200) {
      throw DeliveryIntegrationException(data['message'] as String? ?? _failure);
    }
    return data;
  }

  /// طلبات التوصيل المفتوحة الآن، وكم منها مع شركة التوصيل، لتأكيد تغيير نظام المناديب
  static Future<({int open, int withCompany})> openDeliveryCounts() async {
    final snap = await FirebaseFirestore.instance
        .collection('orders')
        .where('status', whereIn: const ['pending', 'confirmed', 'preparing', 'ready', 'outForDelivery'])
        .get();
    var open = 0, withCompany = 0;
    for (final d in snap.docs) {
      final m = d.data();
      if (m['orderType'] != 'delivery') continue;
      open++;
      final del = m['delivery'];
      if (del is Map && del['active'] == true) withCompany++;
    }
    return (open: open, withCompany: withCompany);
  }
}

class DeliveryIntegrationException implements Exception {
  final String message;
  const DeliveryIntegrationException(this.message);
  @override
  String toString() => message;
}
