import 'work_shift_model.dart';

// جدول ساعات عمل باسم (مثل: الدوام الأساسي، رمضان). أحدها رئيسي، وأحدها مفعَّل:
// المفعَّل يُنسخ إلى workingHours التي يقرأها الخادم والمطبخ وصفحة العميل
class HourSet {
  final String id;
  final String name;
  final Map<String, List<WorkShift>> hours;

  const HourSet({required this.id, required this.name, required this.hours});

  HourSet copyWith({String? name, Map<String, List<WorkShift>>? hours}) =>
      HourSet(id: id, name: name ?? this.name, hours: hours ?? this.hours);

  Map<String, dynamic> toMap() => {'id': id, 'name': name, 'hours': hoursToMap(hours)};

  factory HourSet.fromMap(Map<String, dynamic> m) => HourSet(
        id: (m['id'] ?? '').toString(),
        name: (m['name'] ?? '').toString(),
        hours: hoursFromMap(m['hours']),
      );

  static Map<String, List<WorkShift>> hoursFromMap(dynamic raw) {
    final out = {for (final d in kWeekDays) d.$1: <WorkShift>[]};
    if (raw is! Map) return out;
    for (final d in kWeekDays) {
      final list = raw[d.$1];
      if (list is List) {
        out[d.$1] = list
            .whereType<Map>()
            .map((s) => WorkShift.fromMap(Map<String, dynamic>.from(s)))
            .toList();
      }
    }
    return out;
  }

  static Map<String, dynamic> hoursToMap(Map<String, List<WorkShift>> hours) => {
        for (final d in kWeekDays) d.$1: (hours[d.$1] ?? const []).map((s) => s.toMap()).toList(),
      };
}

class HourSets {
  final List<HourSet> sets;
  final String mainId;
  final String activeId;

  const HourSets({required this.sets, required this.mainId, required this.activeId});

  HourSet get main => sets.firstWhere((s) => s.id == mainId, orElse: () => sets.first);
  HourSet get active => sets.firstWhere((s) => s.id == activeId, orElse: () => main);

  // من مستند الإعدادات كما هو. قبل أول حفظ لا توجد جداول، فيصير الجدول الحالي
  // هو الرئيسي المفعَّل
  factory HourSets.fromSettingsMap(Map<String, dynamic> m) {
    final raw = m['hourSets'];
    final sets = raw is List
        ? raw
            .whereType<Map>()
            .map((s) => HourSet.fromMap(Map<String, dynamic>.from(s)))
            .where((s) => s.id.isNotEmpty)
            .toList()
        : <HourSet>[];
    if (sets.isEmpty) {
      final wh = m['workingHours'];
      final hasDetailed = wh is Map && wh.isNotEmpty;
      final hours = hasDetailed
          ? HourSet.hoursFromMap(wh)
          : {
              for (final d in kWeekDays)
                d.$1: [
                  WorkShift(
                    open: (m['openTime'] ?? '08:00').toString(),
                    close: (m['closeTime'] ?? '22:00').toString(),
                  ),
                ],
            };
      return HourSets(
        sets: [HourSet(id: 'main', name: 'الدوام الأساسي', hours: hours)],
        mainId: 'main',
        activeId: 'main',
      );
    }
    String pick(String? id) =>
        sets.any((s) => s.id == id) ? id! : sets.first.id;
    final mainId = pick(m['mainHourSetId'] as String?);
    final activeId = sets.any((s) => s.id == m['activeHourSetId'])
        ? m['activeHourSetId'] as String
        : mainId;
    return HourSets(sets: sets, mainId: mainId, activeId: activeId);
  }

  HourSets copyWith({List<HourSet>? sets, String? mainId, String? activeId}) => HourSets(
        sets: sets ?? this.sets,
        mainId: mainId ?? this.mainId,
        activeId: activeId ?? this.activeId,
      );
}
