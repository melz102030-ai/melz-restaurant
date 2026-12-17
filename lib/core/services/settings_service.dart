import 'package:cloud_firestore/cloud_firestore.dart';
import '../models/settings_model.dart';

class SettingsService {
  static final FirebaseFirestore _db = FirebaseFirestore.instance;
  static const String _docPath = 'settings/restaurant';

  static Stream<RestaurantSettings> streamSettings() {
    return _db.doc(_docPath).snapshots().map((snap) {
      if (!snap.exists || snap.data() == null) {
        return const RestaurantSettings();
      }
      return RestaurantSettings.fromMap(snap.data()!);
    });
  }

  static Future<RestaurantSettings> getSettings() async {
    final snap = await _db.doc(_docPath).get();
    if (!snap.exists || snap.data() == null) {
      return const RestaurantSettings();
    }
    return RestaurantSettings.fromMap(snap.data()!);
  }

  static Future<void> updateSettings(RestaurantSettings settings) async {
    await _db.doc(_docPath).set(settings.toMap(), SetOptions(merge: true));
  }

  // ─── وضع «صيانة وتحديث» ─────────────────────────────────────────────────────
  static const String _testers = 'maintenance_testers';

  static Future<void> setMaintenance(bool on) =>
      _db.doc(_docPath).set({'maintenanceMode': on}, SetOptions(merge: true));

  // معرّف حساب العميل من رقمه الموثَّق، كما ينشئه الخادم (handleCustomerLoginOtp)
  static String testerId(String e164) => 'c_${e164.replaceFirst('+', '')}';

  static Stream<Map<String, String>> streamTesters() =>
      _db.collection(_testers).snapshots().map((snap) => {
            for (final d in snap.docs) d.id: (d.data()['phone'] ?? d.id).toString(),
          });

  static Future<void> addTester(String e164) =>
      _db.collection(_testers).doc(testerId(e164)).set({'phone': e164});

  static Future<void> removeTester(String id) => _db.collection(_testers).doc(id).delete();

  static Stream<bool> streamIsTester(String uid) =>
      _db.collection(_testers).doc(uid).snapshots().map((d) => d.exists);

  static Future<void> toggleRestaurantOpen(bool isOpen) async {
    await _db.doc(_docPath).set({'isOpen': isOpen}, SetOptions(merge: true));
  }
}
