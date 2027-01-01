import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/core/constants/app_permissions.dart';
import 'package:melz_restaurant/core/models/user_model.dart';
import 'package:melz_restaurant/features/admin/admin_nav.dart';
import 'package:melz_restaurant/features/admin/widgets/admin_more_cards.dart';
import 'package:melz_restaurant/features/admin/widgets/admin_nav_item.dart';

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

AdminNavSection _section(UserModel user, String title, {bool online = true}) =>
    visibleMoreSections(user, onlinePayments: online).firstWhere((s) => s.title == title);

void main() {
  test('الشريط الجانبي: خمس شاشات يومية بترتيبها', () {
    expect([for (final i in adminPrimaryItems) i.label],
        ['لوحة التحكم', 'الطلبات', 'القائمة', 'الدعم الفني', 'التقارير']);
    final user = _admin([Perm.orders, Perm.support]);
    expect([for (final i in allowedNavItems(adminPrimaryItems, user)) i.label], ['الطلبات', 'الدعم الفني']);
  });

  test('«المزيد» خمس بطاقات بمحتواها وترتيبها لمن يملك كل الصلاحيات', () {
    final all = _labels(_admin(Perm.all));
    expect(all.keys, ['التوصيل', 'العملاء والتسويق', 'المطعم', 'المال', 'النظام']);
    expect(all['التوصيل'], ['نظام المناديب', 'ربط الشركة', 'المناطق والرسوم']);
    expect(all['العملاء والتسويق'], ['العملاء', 'العروض', 'لعبة الانتظار', 'صور شاشة البداية']);
    expect(all['المطعم'], ['معلومات المطعم', 'ساعات العمل', 'المظهر', 'السياسات والشروط']);
    expect(all['المال'], ['المدفوعات', 'طرق الدفع']);
    expect(all['النظام'], ['الموظفون والصلاحيات', 'تنبيهات تيليجرام', 'صيانة وتحديث']);
    final sensitive = {
      for (final s in visibleMoreSections(_admin(Perm.all), onlinePayments: true)) s.title: s.sensitive,
    };
    expect(sensitive, {
      'التوصيل': false,
      'العملاء والتسويق': false,
      'المطعم': false,
      'المال': true,
      'النظام': true,
    });
  });

  test('كل شاشة بصلاحيتها كما كانت، والبطاقة الفارغة لا تظهر', () {
    expect(_labels(_admin([Perm.orders])), {
      'المال': ['المدفوعات'],
    });
    expect(_labels(_admin([Perm.content])), {
      'العملاء والتسويق': ['العروض', 'صور شاشة البداية'],
    });
    expect(_labels(_admin([Perm.workHours])), {
      'المطعم': ['ساعات العمل'],
      'النظام': ['صيانة وتحديث'],
    });
    expect(_labels(_admin([Perm.users])), {
      'العملاء والتسويق': ['العملاء'],
      'النظام': ['الموظفون والصلاحيات'],
    });
    expect(_labels(_admin([Perm.dashboard])), isEmpty);
  });

  test('التوصيل: كل قسم بصلاحيته، والبطاقة تفتح صفحة التوصيل مباشرة', () {
    expect(_labels(_admin([Perm.delivery]))['التوصيل'], ['نظام المناديب', 'المناطق والرسوم']);
    expect(_labels(_admin([Perm.settings]))['التوصيل'], ['ربط الشركة']);
    expect(moreSectionTarget(_section(_admin(Perm.all), 'التوصيل')), adminDeliveryRoute);
    expect(moreSectionTarget(_section(_admin([Perm.settings]), 'التوصيل')), adminDeliveryRoute);
  });

  test('البطاقة بشاشة واحدة تفتحها مباشرة، وغيرها تفتح صفحتها', () {
    expect(moreSectionTarget(_section(_admin([Perm.orders]), 'المال')), '/admin/finance');
    expect(moreSectionTarget(_section(_admin(Perm.all), 'المال')), '/admin/more?s=money');
    expect(moreSectionTarget(_section(_admin([Perm.users]), 'العملاء والتسويق')), '/admin/customers');
    expect(moreSectionTarget(_section(_admin(Perm.all), 'المطعم')), '/admin/more?s=restaurant');
  });

  test('الرجوع من شاشة لصفحة بطاقتها، أو لـ«المزيد» إن فُتحت مباشرة', () {
    expect(moreBackRoute('/admin/working-hours', _admin(Perm.all), onlinePayments: true),
        '/admin/more?s=restaurant');
    expect(moreBackRoute('/admin/working-hours', _admin([Perm.workHours]), onlinePayments: true),
        '/admin/more');
    expect(moreBackRoute(adminDeliveryRoute, _admin(Perm.all), onlinePayments: true), '/admin/more');
  });

  test('سطر المحتوى بما يراه المستخدم فقط', () {
    expect(moreSectionContents(_section(_admin(Perm.all), 'النظام')),
        'الموظفون والصلاحيات، تنبيهات تيليجرام، صيانة وتحديث');
    expect(moreSectionContents(_section(_admin([Perm.content]), 'العملاء والتسويق')),
        'العروض، صور شاشة البداية');
  });

  test('بلا دفع إلكتروني: لا المدفوعات ولا تنبيهات تيليجرام', () {
    final all = _labels(_admin(Perm.all), online: false);
    expect(all['المال'], ['طرق الدفع']);
    expect(all['النظام'], ['الموظفون والصلاحيات', 'صيانة وتحديث']);
    expect(_labels(_admin([Perm.orders]), online: false), isEmpty);
  });

  testWidgets('بطاقات «المزيد» تظهر بصلاحيات المستخدم وبسطر محتواها', (tester) async {
    Future<void> pump(UserModel user) => tester.pumpWidget(MaterialApp(
          home: Directionality(
            textDirection: TextDirection.rtl,
            child: Scaffold(
              body: AdminMoreCards(sections: visibleMoreSections(user, onlinePayments: true)),
            ),
          ),
        ));

    await pump(_admin([Perm.content, Perm.workHours]));
    expect(find.text('العملاء والتسويق'), findsOneWidget);
    expect(find.text('العروض، صور شاشة البداية'), findsOneWidget);
    expect(find.text('المطعم'), findsOneWidget);
    expect(find.text('ساعات العمل'), findsOneWidget);
    expect(find.text('النظام'), findsOneWidget);
    expect(find.text('التوصيل'), findsNothing);
    expect(find.text('المال'), findsNothing);

    await pump(_admin(Perm.all));
    for (final t in ['التوصيل', 'العملاء والتسويق', 'المطعم', 'المال', 'النظام']) {
      expect(find.text(t), findsOneWidget);
    }
    expect(find.byIcon(Icons.lock_outline), findsNWidgets(2));
  });
}
