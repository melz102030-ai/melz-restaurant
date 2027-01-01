import 'package:flutter/material.dart';

import '../../core/constants/app_permissions.dart';
import '../../core/models/user_model.dart';
import 'widgets/admin_nav_list.dart';

/// قسم في صفحة «المزيد». sensitive: المال والنظام، بقفل صغير بجانب عنوانه
typedef AdminNavSection = ({String title, bool sensitive, List<AdminNavItem> items});

const adminMoreRoute = '/admin/more';

/// الشريط الجانبي: الشاشات اليومية، ثم «المزيد» لكل ما سواها
const List<AdminNavItem> adminPrimaryItems = [
  (icon: Icons.dashboard_outlined,       label: 'لوحة التحكم', route: '/admin',         perm: Perm.dashboard),
  (icon: Icons.receipt_long_outlined,    label: 'الطلبات',     route: '/admin/orders',  perm: Perm.orders),
  (icon: Icons.restaurant_menu_outlined, label: 'القائمة',     route: '/admin/menu',    perm: Perm.menu),
  (icon: Icons.support_agent_outlined,   label: 'الدعم الفني', route: '/admin/support', perm: Perm.support),
  (icon: Icons.bar_chart_outlined,       label: 'التقارير',    route: '/admin/reports', perm: Perm.reports),
];

/// صفحة التوصيل تجمع قسمين بصلاحيتين، وتكفي إحداهما لفتحها (كل قسم لصاحب صلاحيته)
const adminDeliveryRoute = '/admin/delivery';
const adminDeliveryPerms = [Perm.delivery, Perm.settings];

/// أقسام «المزيد» كلها بصلاحية كل شاشة كما كانت قبل إعادة الترتيب
List<AdminNavSection> adminMoreSections({required bool onlinePayments}) => [
      (
        title: 'التوصيل',
        sensitive: false,
        items: const [
          (icon: Icons.delivery_dining_outlined, label: 'التوصيل', route: adminDeliveryRoute, perm: null),
        ],
      ),
      (
        title: 'التسويق',
        sensitive: false,
        items: const [
          (icon: Icons.campaign_outlined,       label: 'العروض',           route: '/admin/offers',        perm: Perm.content),
          (icon: Icons.sports_esports_outlined, label: 'لعبة الانتظار',    route: '/admin/settings/game', perm: Perm.settings),
          (icon: Icons.auto_awesome_outlined,   label: 'صور شاشة البداية', route: '/admin/splash',        perm: Perm.content),
        ],
      ),
      (
        title: 'المطعم',
        sensitive: false,
        items: const [
          (icon: Icons.storefront_outlined, label: 'معلومات المطعم',   route: '/admin/settings/restaurant', perm: Perm.settings),
          (icon: Icons.schedule_outlined,   label: 'ساعات العمل',      route: '/admin/working-hours',       perm: Perm.workHours),
          (icon: Icons.palette_outlined,    label: 'المظهر',           route: '/admin/appearance',          perm: Perm.appearance),
          (icon: Icons.gavel_outlined,      label: 'السياسات والشروط', route: '/admin/legal',               perm: Perm.settings),
        ],
      ),
      (
        title: 'العملاء',
        sensitive: false,
        items: const [
          (icon: Icons.people_outline, label: 'العملاء', route: '/admin/customers', perm: Perm.users),
        ],
      ),
      (
        title: 'المال',
        sensitive: true,
        items: [
          if (onlinePayments)
            (icon: Icons.account_balance_wallet_outlined, label: 'المدفوعات', route: '/admin/finance', perm: Perm.orders),
          (icon: Icons.payments_outlined, label: 'طرق الدفع', route: '/admin/settings/orders', perm: Perm.settings),
        ],
      ),
      (
        title: 'النظام',
        sensitive: true,
        items: [
          (icon: Icons.admin_panel_settings_outlined, label: 'الموظفون والصلاحيات', route: '/admin/staff', perm: Perm.users),
          if (onlinePayments)
            (icon: Icons.send_outlined, label: 'تنبيهات تيليجرام', route: '/admin/telegram', perm: Perm.settings),
          (icon: Icons.build_outlined, label: 'صيانة وتحديث', route: '/admin/maintenance', perm: Perm.workHours),
        ],
      ),
    ];

bool _canOpen(AdminNavItem item, UserModel? user) {
  if (user == null) return false;
  if (item.route == adminDeliveryRoute) return adminDeliveryPerms.any(user.hasPermission);
  return item.perm == null || user.hasPermission(item.perm!);
}

/// الأقسام بما يسمح به للمستخدم، والقسم الفارغ لا يظهر
List<AdminNavSection> visibleMoreSections(UserModel? user, {required bool onlinePayments}) => [
      for (final s in adminMoreSections(onlinePayments: onlinePayments))
        if (s.items.where((i) => _canOpen(i, user)).toList() case final items when items.isNotEmpty)
          (title: s.title, sensitive: s.sensitive, items: items),
    ];
