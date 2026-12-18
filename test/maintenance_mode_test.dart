import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/core/models/settings_model.dart';
import 'package:melz_restaurant/core/services/settings_service.dart';

void main() {
  RestaurantSettings settings({bool on = true, bool open = true}) => RestaurantSettings.fromMap(
      {'maintenanceMode': on, 'isOpen': open, 'openTime': '', 'closeTime': ''});

  test('في الصيانة يطلب رقم التجربة وحده، ولو كان المطعم مغلقاً', () {
    expect(settings().openFor(tester: false), isFalse);
    expect(settings(open: false).openFor(tester: true), isTrue);
    expect(settings(on: false).openFor(tester: false), isTrue);
    expect(settings(on: false, open: false).openFor(tester: true), isFalse);
  });

  test('حفظ الإعدادات من شاشة أخرى لا يغيّر وضع الصيانة', () {
    expect(settings().copyWith(isOpen: false).maintenanceMode, isTrue);
    expect(settings().toMap().containsKey('maintenanceMode'), isFalse);
  });

  test('معرّف رقم التجربة هو معرّف حساب العميل في الخادم', () {
    expect(SettingsService.testerId('+966500000112'), 'c_966500000112');
  });

  test("مشغول من المطبخ: مغلق للعملاء حتى انتهاء المدة، ثم يعود وحده", () {
    final soon = RestaurantSettings.fromMap({"busyUntil": DateTime.now().add(const Duration(minutes: 30)), "openTime": "", "closeTime": ""});
    expect(soon.isBusy, isTrue);
    expect(soon.effectivelyOpen, isFalse);
    final past = RestaurantSettings.fromMap({"busyUntil": DateTime.now().subtract(const Duration(minutes: 1)), "openTime": "", "closeTime": ""});
    expect(past.isBusy, isFalse);
    expect(past.effectivelyOpen, isTrue);
    expect(soon.toMap().containsKey("busyUntil"), isFalse);
  });

  test("انقطاع اتصال المطبخ: مشغول للعملاء بلا وقت عودة", () {
    final s = RestaurantSettings.fromMap({"kitchenOffline": true, "openTime": "", "closeTime": ""});
    expect(s.isBusy, isTrue);
    expect(s.effectivelyOpen, isFalse);
    expect(s.toMap().containsKey("kitchenOffline"), isFalse);
  });
}
