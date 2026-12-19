import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/core/models/hour_set_model.dart';
import 'package:melz_restaurant/core/models/settings_model.dart';
import 'package:melz_restaurant/core/models/work_shift_model.dart';

Map<String, List<WorkShift>> _all(String open, String close) =>
    {for (final d in kWeekDays) d.$1: [WorkShift(open: open, close: close)]};

void main() {
  test('المؤقت ينتهي صباح اليوم التالي بعد آخر وردية ليلية بتوقيت الرياض', () {
    final until = HourSets.endOfBusinessDay(DateTime(2026, 12, 25), _all('16:00', '03:30'));
    // 26/12 الساعة 03:30 بتوقيت الرياض = 00:30 بالتوقيت العالمي
    expect(until, DateTime.utc(2026, 12, 26, 0, 30));
    final noNight = HourSets.endOfBusinessDay(DateTime(2026, 12, 25), _all('08:00', '22:00'));
    expect(noNight, DateTime.utc(2026, 12, 25, 21));
  });

  test('الجدول المؤقت يطغى حتى موعده، ثم يعود الجدول المفعَّل', () {
    final main = _all('16:00', '03:30');
    final temp = _all('20:00', '04:00');
    final running = RestaurantSettings(
      workingHours: main,
      tempWorkingHours: temp,
      tempHoursUntil: DateTime.now().add(const Duration(hours: 1)),
    );
    expect(running.activeHours, same(temp));
    final ended = RestaurantSettings(
      workingHours: main,
      tempWorkingHours: temp,
      tempHoursUntil: DateTime.now().subtract(const Duration(minutes: 1)),
    );
    expect(ended.activeHours, same(main));
    expect(RestaurantSettings(workingHours: main).activeHours, same(main));
  });

  test('بلا جداول محفوظة يصير الجدول الحالي هو الرئيسي المفعَّل', () {
    final h = HourSets.fromSettingsMap({
      'workingHours': {
        'sun': [
          {'open': '16:00', 'close': '03:30'}
        ]
      },
    });
    expect(h.sets.length, 1);
    expect(h.main.name, 'الدوام الأساسي');
    expect(h.active.id, h.main.id);
    expect(h.main.hours['sun']!.first.close, '03:30');
    expect(h.temp, isNull);
  });
}
