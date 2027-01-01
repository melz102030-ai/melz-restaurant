import 'dart:convert';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;

import '../constants/app_config.dart';

/// هل يصل التوصيل لهذا الموقع بالمسافة الفعلية بالطريق (وضع شركة التوصيل). الخادم يسأل
/// ويرد مغطى أو لا فقط. أي خطأ أو بطء يعني «مغطى»، والفحص الحاسم عند إرسال الطلب
class DeliveryCoverageService {
  const DeliveryCoverageService._();

  static Future<bool> covered(double lat, double lng) async {
    try {
      final user = FirebaseAuth.instance.currentUser;
      if (user == null) return true;
      final idToken = await user.getIdToken();
      final res = await http
          .post(
            Uri.parse('$kWorkerUrl/delivery/coverage'),
            headers: {'Authorization': 'Bearer $idToken', 'Content-Type': 'application/json'},
            body: jsonEncode({'lat': lat, 'lng': lng}),
          )
          .timeout(const Duration(seconds: 8));
      if (res.statusCode != 200) return true;
      final body = jsonDecode(res.body);
      return !(body is Map && body['covered'] == false);
    } catch (_) {
      return true;
    }
  }
}
