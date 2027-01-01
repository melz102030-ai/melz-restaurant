import 'package:flutter/material.dart';

import '../../core/constants/app_permissions.dart';
import '../../core/models/user_model.dart';
import 'widgets/admin_nav_item.dart';

/// بطاقة في صفحة «المزيد». sensitive: المال والنظام، بقفل صغير بجانب عنوانها
typedef AdminNavSection = ({
  String id,
  String title,
  IconData icon,
  bool sensitive,
  List<AdminNavItem> items,
});

const adminMoreRoute = '/admin/more';

/// صفحة بطاقة واحدة من «المزيد»: نفس المسار بمعرّف البطاقة
String adminMoreSectionRoute(String id) => '$adminMoreRoute?s=$id';

/// الشريط الجانبي: الشاشات اليومية، ثم «المزيد» لكل ما سواها
const List<AdminNavItem> adminPrimaryItems = [
  (icon: Icons.dashboard_outlined,       label: 'لوحة التحكم', route: '/admin',         perm: Perm.dashboard),
  (icon: Icons.receipt_long_outlined,    label: 'الطلبات',     route: '/admin/orders',  perm: Perm.orders),
  (icon: Icons.restaurant_menu_outlined, label: 'القائمة',     route: '/admin/menu',    perm: Perm.menu),
  (icon: Icons.support_agent_outlined,   label: 'الدعم الفني', route: '/admin/support', perm: Perm.support),
  (icon: Icons.bar_chart_outlined,       label: 'التقارير',    route: '/admin/reports', perm: Perm.reports),
];

/// صفحة التوصيل تجمع أقساماً بصلاحيتين، وتكفي إحداهما لفتحها (كل قسم لصاحب صلاحيته)
const adminDeliveryRoute = '/admin/delivery';
const adminDeliveryPerms = [Perm.delivery, Perm.settings];

/// بطاقات «المزيد» الخمس، وكل شاشة بصلاحيتها كما كانت قبل إعادة الترتيب
List<AdminNavSection> adminMoreSections({required bool onlinePayments}) => [
      (
        id: 'delivery',
        title: 'التوصيل',
        icon: Icons.delivery_dining_outlined,
        sensitive: false,
        // أقسام صفحة التوصيل الواحدة، فالبطاقة تفتح الصفحة مباشرة
        items: const [
          (icon: Icons.delivery_dining_outlined, label: 'نظام المناديب',   route: adminDeliveryRoute, perm: Perm.delivery),
          (icon: Icons.local_shipping_outlined,  label: 'ربط الشركة',      route: adminDeliveryRoute, perm: Perm.settings),
          (icon: Icons.map_outlined,             label: 'المناطق والرسوم', route: adminDeliveryRoute, perm: Perm.delivery),
        ],
      ),
      (
        id: 'customers',
        title: 'العملاء والتسويق',
        icon: Icons.campaign_outlined,
        sensitive: false,
        items: const [
          (icon: Icons.people_outline,          label: 'العملاء',          route: '/admin/customers',     perm: Perm.users),
          (icon: Icons.local_offer_outlined,    label: 'العروض',           route: '/admin/offers',        perm: Perm.content),
          (icon: Icons.sports_esports_outlined, label: 'لعبة الانتظار',    route: '/admin/settings/game', perm: Perm.settings),
          (icon: Icons.auto_awesome_outlined,   label: 'صور شاشة البداية', route: '/admin/splash',        perm: Perm.content),
        ],
      ),
      (
        id: 'restaurant',
        title: 'المطعم',
        icon: Icons.storefront_outlined,
        sensitive: false,
        items: const [
          (icon: Icons.storefront_outlined, label: 'معلومات المطعم',   route: '/admin/settings/restaurant', perm: Perm.settings),
          (icon: Icons.schedule_outlined,   label: 'ساعات العمل',      route: '/admin/working-hours',       perm: Perm.workHours),
          (icon: Icons.palette_outlined,    label: 'المظهر',           route: '/admin/appearance',          perm: Perm.appearance),
          (icon: Icons.gavel_outlined,      label: 'السياسات والشروط', route: '/admin/legal',               perm: Perm.settings),
        ],
      ),
      (
        id: 'money',
        title: 'المال',
        icon: Icons.account_balance_wallet_outlined,
        sensitive: true,
        items: [
          if (onlinePayments)
            (icon: Icons.account_balance_wallet_outlined, label: 'المدفوعات', route: '/admin/finance', perm: Perm.orders),
          (icon: Icons.payments_outlined, label: 'طرق الدفع', route: '/admin/settings/orders', perm: Perm.settings),
        ],
      ),
      (
        id: 'system',
        title: 'النظام',
        icon: Icons.admin_panel_settings_outlined,
        sensitive: true,
        items: [
          (icon: Icons.admin_panel_settings_outlined, label: 'الموظفون والصلاحيات', route: '/admin/staff', perm: Perm.users),
          if (onlinePayments)
            (icon: Icons.send_outlined, label: 'تنبيهات تيليجرام', route: '/admin/telegram', perm: Perm.settings),
          (icon: Icons.build_outlined, label: 'صيانة وتحديث', route: '/admin/maintenance', perm: Perm.workHours),
        ],
      ),
    ];

bool _canOpen(AdminNavItem item, UserModel? user) =>
    user != null && (item.perm == null || user.hasPermission(item.perm!));

/// البطاقات بما يسمح به للمستخدم، والبطاقة الفارغة لا تظهر
List<AdminNavSection> visibleMoreSections(UserModel? user, {required bool onlinePayments}) => [
      for (final s in adminMoreSections(onlinePayments: onlinePayments))
        if (s.items.where((i) => _canOpen(i, user)).toList() case final items when items.isNotEmpty)
          (id: s.id, title: s.title, icon: s.icon, sensitive: s.sensitive, items: items),
    ];

/// سطر محتوى البطاقة: ما يراه المستخدم منها فقط
String moreSectionContents(AdminNavSection s) => s.items.map((i) => i.label).join('، ');

/// وجهة البطاقة: الشاشة نفسها إن كانت كل عناصرها شاشة واحدة، وإلا صفحة البطاقة
String moreSectionTarget(AdminNavSection s) {
  final routes = {for (final i in s.items) i.route};
  return routes.length == 1 ? routes.first : adminMoreSectionRoute(s.id);
}

/// رجوع شاشة من «المزيد» لصفحة بطاقتها إن كانت لها صفحة، وإلا لـ«المزيد»
String moreBackRoute(String path, UserModel? user, {required bool onlinePayments}) {
  for (final s in visibleMoreSections(user, onlinePayments: onlinePayments)) {
    if (s.items.any((i) => i.route == path) && moreSectionTarget(s) != path) {
      return adminMoreSectionRoute(s.id);
    }
  }
  return adminMoreRoute;
}
