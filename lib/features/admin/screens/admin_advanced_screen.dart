import 'package:flutter/material.dart';

import '../widgets/admin_nav_list.dart';
import '../widgets/admin_ui.dart';
import '../widgets/maintenance_card.dart';

/// صيانة وتحديث، في قسم «النظام» من «المزيد»
class AdminMaintenanceScreen extends StatelessWidget {
  const AdminMaintenanceScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('صيانة وتحديث'),
        leading: const AdminBackButton('/admin/more'),
      ),
      body: ListView(padding: kAdminPagePadding, children: const [MaintenanceCard()]),
    );
  }
}
