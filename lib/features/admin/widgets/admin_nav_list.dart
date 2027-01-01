import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/config/tenant.dart';
import '../../../core/providers/auth_provider.dart';
import '../admin_nav.dart';
import 'admin_nav_item.dart';
import 'admin_ui.dart';

export 'admin_nav_item.dart';

/// بطاقة واحدة فيها شاشات القسم صفوفاً
class AdminNavCard extends StatelessWidget {
  final List<AdminNavItem> items;
  const AdminNavCard({super.key, required this.items});

  @override
  Widget build(BuildContext context) {
    return AdminCard.rows(children: [
      for (final item in items)
        AdminRow(
          icon: item.icon,
          label: item.label,
          chevron: true,
          onTap: () => context.go(item.route),
        ),
    ]);
  }
}

/// رجوع للقائمة التي فُتحت منها الشاشة، ولو فُتحت برابطها مباشرة. الرجوع لـ«المزيد» يعود
/// لصفحة البطاقة التي فيها الشاشة
class AdminBackButton extends ConsumerWidget {
  final String route;
  const AdminBackButton(this.route, {super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    var target = route;
    if (route == adminMoreRoute) {
      target = moreBackRoute(GoRouterState.of(context).uri.path, ref.watch(authProvider),
          onlinePayments: Tenant.onlinePaymentsAvailable);
    }
    return BackButton(onPressed: () => context.go(target));
  }
}
