import 'dart:convert';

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
}

class DeliveryIntegrationException implements Exception {
  final String message;
  const DeliveryIntegrationException(this.message);
  @override
  String toString() => message;
}
