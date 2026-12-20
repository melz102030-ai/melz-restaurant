import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/constants/app_permissions.dart';
import '../../../core/models/user_model.dart';
import '../../../core/providers/auth_provider.dart';
import '../widgets/admin_nav_list.dart';
import '../widgets/maintenance_card.dart';

/// ما يُضبط مرة ونادراً ما يُفتح بعدها
class AdminAdvancedScreen extends ConsumerWidget {
  const AdminAdvancedScreen({super.key});

  static const List<AdminNavItem> _items = [
    (icon: Icons.palette_outlined, label: 'المظهر', route: '/admin/appearance', perm: Perm.appearance),
    (icon: Icons.auto_awesome_outlined, label: 'صور شاشة البداية', route: '/admin/splash', perm: Perm.content),
    (icon: Icons.delivery_dining_outlined, label: 'التوصيل', route: '/admin/delivery-zones', perm: Perm.delivery),
    (icon: Icons.gavel_outlined, label: 'السياسات والشروط', route: '/admin/legal', perm: Perm.settings),
    (icon: Icons.build_outlined, label: 'صيانة وتحديث', route: '/admin/maintenance', perm: Perm.workHours),
    (icon: Icons.upload_file_outlined, label: 'استيراد الأصناف من Excel', route: '/admin/import', perm: Perm.menu),
  ];

  static List<AdminNavItem> visibleItems(UserModel? user) => allowedNavItems(_items, user);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('إعدادات متقدمة'),
        leading: const AdminBackButton('/admin/more'),
      ),
      body: AdminNavList(items: visibleItems(ref.watch(authProvider))),
    );
  }
}

class AdminMaintenanceScreen extends StatelessWidget {
  const AdminMaintenanceScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('صيانة وتحديث'),
        leading: const AdminBackButton('/admin/advanced'),
      ),
      body: ListView(padding: const EdgeInsets.all(16), children: const [MaintenanceCard()]),
    );
  }
}
