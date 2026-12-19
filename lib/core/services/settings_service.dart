import 'dart:convert';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;
import '../constants/app_config.dart';
import '../models/hour_set_model.dart';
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

  // حالة المطعم (مفتوح، مشغول، صيانة) يكتبها الخادم وحده، فلا تُرسل هنا حتى لا تعيد
  // نسخة قديمة منها قيمة غيّرها غيرك
  static Future<void> updateSettings(RestaurantSettings settings) async {
    final data = settings.toMap()
      ..remove('isOpen')
      ..remove('maintenanceMode')
      ..remove('busyUntil')
      ..remove('kitchenOffline');
    await _db.doc(_docPath).set(data, SetOptions(merge: true));
  }

  // ─── جداول ساعات العمل ──────────────────────────────────────────────────────
  static Stream<HourSets> streamHourSets() => _db.doc(_docPath).snapshots().map(
      (snap) => HourSets.fromSettingsMap(snap.data() ?? const <String, dynamic>{}));

  // الجدول المفعَّل يُكتب في workingHours التي يقرأها الخادم والمطبخ. allowOrders يعود
  // مفعَّلاً دائماً لأن مفتاحه أُزيل من الإدارة
  static Future<void> saveHourSets(HourSets h) => _db.doc(_docPath).update({
        'hourSets': h.sets.map((s) => s.toMap()).toList(),
        'mainHourSetId': h.mainId,
        'activeHourSetId': h.activeId,
        'workingHours': HourSet.hoursToMap(h.active.hours),
        'allowOrders': true,
        'tempHourSetId': h.temp?.id,
        'tempWorkingHours': h.temp == null ? <String, dynamic>{} : HourSet.hoursToMap(h.temp!.hours),
        'tempHoursUntil': h.temp == null ? null : Timestamp.fromDate(h.tempUntil!),
      });

  // ─── وضع «صيانة وتحديث» ─────────────────────────────────────────────────────
  static const String _testers = 'maintenance_testers';

  // عبر الخادم، فيُسجَّل باسم من فعله ويصل في البوت (D-033)
  static Future<void> setMaintenance(bool on) => _staffPost('/staff/maintenance', {'on': on});

  static Future<void> _staffPost(String path, Map<String, dynamic> body) async {
    final token = await FirebaseAuth.instance.currentUser?.getIdToken();
    if (token == null) throw Exception('سجّل الدخول من جديد');
    final res = await http.post(
      Uri.parse('$kWorkerUrl$path'),
      headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'},
      body: jsonEncode(body),
    );
    if (res.statusCode != 200) {
      String? message;
      try {
        message = (jsonDecode(res.body) as Map<String, dynamic>)['message'] as String?;
      } catch (_) {}
      throw Exception(message ?? 'تعذّر الحفظ، حاول مجدداً');
    }
  }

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

  static Future<void> toggleRestaurantOpen(bool isOpen) =>
      _staffPost('/staff/restaurant-status', {'state': isOpen ? 'open' : 'closed'});
}
