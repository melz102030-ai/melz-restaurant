import 'dart:convert';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;

import '../constants/app_config.dart';

/// تتبع مندوب شركة التوصيل للعميل (D-050). الخادم يسأل الشركة ويرجع الموقع والوقت المتوقع
/// فقط، بلا اسم الشركة ولا رابطها ولا رقم المندوب
class DeliveryTracking {
  final bool active;
  final bool onTheWay;
  /// المندوب عند باب العميل (حالتهم 8)
  final bool atCustomer;
  final String? driverName;
  final double? driverLat;
  final double? driverLng;
  final double? destLat;
  final double? destLng;
  final int? etaMinutes;

  const DeliveryTracking({
    required this.active,
    this.onTheWay = false,
    this.atCustomer = false,
    this.driverName,
    this.driverLat,
    this.driverLng,
    this.destLat,
    this.destLng,
    this.etaMinutes,
  });

  static const inactive = DeliveryTracking(active: false);

  bool get hasMap => driverLat != null && driverLng != null && destLat != null && destLng != null;

  factory DeliveryTracking.fromMap(Map<String, dynamic> m) {
    if (m['active'] != true) return inactive;
    final driver = m['driver'] is Map ? m['driver'] as Map : const {};
    final dest = m['destination'] is Map ? m['destination'] as Map : const {};
    return DeliveryTracking(
      active: true,
      onTheWay: m['stage'] == 'onTheWay' || m['stage'] == 'atCustomer',
      atCustomer: m['stage'] == 'atCustomer',
      driverName: m['driverName'] as String?,
      driverLat: (driver['lat'] as num?)?.toDouble(),
      driverLng: (driver['lng'] as num?)?.toDouble(),
      destLat: (dest['lat'] as num?)?.toDouble(),
      destLng: (dest['lng'] as num?)?.toDouble(),
      etaMinutes: (m['etaMinutes'] as num?)?.toInt(),
    );
  }
}

class DeliveryTrackingService {
  const DeliveryTrackingService._();

  /// أي خطأ يرجع «غير نشط»، فتختفي البطاقة بدل رسالة خطأ للعميل
  static Future<DeliveryTracking> fetch(String orderId) async {
    try {
      final user = FirebaseAuth.instance.currentUser;
      if (user == null) return DeliveryTracking.inactive;
      final idToken = await user.getIdToken();
      final res = await http.post(
        Uri.parse('$kWorkerUrl/delivery/track'),
        headers: {'Authorization': 'Bearer $idToken', 'Content-Type': 'application/json'},
        body: jsonEncode({'orderId': orderId}),
      );
      if (res.statusCode != 200) return DeliveryTracking.inactive;
      return DeliveryTracking.fromMap(jsonDecode(res.body) as Map<String, dynamic>);
    } catch (_) {
      return DeliveryTracking.inactive;
    }
  }
}
