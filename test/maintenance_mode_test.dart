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
}
