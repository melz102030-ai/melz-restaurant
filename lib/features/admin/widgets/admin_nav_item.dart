import 'package:flutter/widgets.dart';

import '../../../core/models/user_model.dart';

/// perm == null → يُعرَض دائماً بصرف النظر عن الصلاحيات
typedef AdminNavItem = ({IconData icon, String label, String route, String? perm});

List<AdminNavItem> allowedNavItems(List<AdminNavItem> items, UserModel? user) => items
    .where((i) => i.perm == null || (user != null && user.hasPermission(i.perm!)))
    .toList();
