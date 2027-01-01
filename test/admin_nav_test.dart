import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/core/constants/app_permissions.dart';
import 'package:melz_restaurant/core/models/user_model.dart';
import 'package:melz_restaurant/features/admin/admin_nav.dart';
import 'package:melz_restaurant/features/admin/widgets/admin_nav_list.dart';

UserModel _admin(List<String> perms) => UserModel(
      id: 'u',
      phone: '0511111111',
      name: 'موظف',
      role: UserRole.admin,
      createdAt: DateTime(2026),
      permissions: {for (final p in Perm.all) p: perms.contains(p)},
    );

Map<String, List<String>> _labels(UserModel user, {bool online = true}) => {
      for (final s in visibleMoreSections(user, onlinePayments: online))
        s.title: [for (final i in s.items) i.label],
    };

void main() {
  test('الشريط الجانبي: خمس شاشات يومية بترتيبها', () {
    expect([for (final i in adminPrimaryItems) i.label],
        ['لوحة التحكم', 'الطلبات', 'القائمة', 'الدعم الفني', 'التقارير']);
    final user = _admin([Perm.orders, Perm.support]);
    expect([for (final i in allowedNavItems(adminPrimaryItems, user)) i.label], ['الطلبات', 'الدعم الفني']);
  });

  test('«المزيد» كاملة بالأقسام والترتيب لمن يملك كل الصلاحيات', () {
    final all = _labels(_admin(Perm.all));
    expect(all.keys, ['التوصيل', 'التسويق', 'المطعم', 'العملاء', 'المال', 'النظام']);
    expect(all['التسويق'], ['العروض', 'لعبة الانتظار', 'صور شاشة البداية']);
    expect(all['المطعم'], ['معلومات المطعم', 'ساعات العمل', 'المظهر', 'السياسات والشروط']);
    expect(all['المال'], ['المدفوعات', 'طرق الدفع']);
    expect(all['النظام'], ['الموظفون والصلاحيات', 'تنبيهات تيليجرام', 'صيانة وتحديث']);
  });

  test('كل شاشة بصلاحيتها كما كانت، والقسم الفارغ لا يظهر', () {
    expect(_labels(_admin([Perm.orders])), {
      'المال': ['المدفوعات'],
    });
    expect(_labels(_admin([Perm.content])), {
      'التسويق': ['العروض', 'صور شاشة البداية'],
    });
    expect(_labels(_admin([Perm.workHours])), {
      'المطعم': ['ساعات العمل'],
      'النظام': ['صيانة وتحديث'],
    });
    expect(_labels(_admin([Perm.users])), {
      'العملاء': ['العملاء'],
      'النظام': ['الموظفون والصلاحيات'],
    });
    expect(_labels(_admin([Perm.dashboard])), isEmpty);
  });

  test('التوصيل يظهر لصلاحية التوصيل أو الإعدادات', () {
    expect(_labels(_admin([Perm.delivery])), {
      'التوصيل': ['التوصيل'],
    });
    expect(_labels(_admin([Perm.settings]))['التوصيل'], ['التوصيل']);
  });

  test('بلا دفع إلكتروني: لا المدفوعات ولا تنبيهات تيليجرام', () {
    final all = _labels(_admin(Perm.all), online: false);
    expect(all['المال'], ['طرق الدفع']);
    expect(all['النظام'], ['الموظفون والصلاحيات', 'صيانة وتحديث']);
    expect(_labels(_admin([Perm.orders]), online: false), isEmpty);
  });
}
