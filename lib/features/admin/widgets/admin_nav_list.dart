import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/models/user_model.dart';

/// perm == null → يُعرَض دائماً بصرف النظر عن الصلاحيات
typedef AdminNavItem = ({IconData icon, String label, String route, String? perm});

List<AdminNavItem> allowedNavItems(List<AdminNavItem> items, UserModel? user) => items
    .where((i) => i.perm == null || (user != null && user.hasPermission(i.perm!)))
    .toList();

/// قائمة شاشات في بطاقة واحدة: «المزيد» و«الإعدادات» و«إعدادات متقدمة»
class AdminNavList extends StatelessWidget {
  final List<AdminNavItem> items;
  const AdminNavList({super.key, required this.items});

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Material(
          color: AppColors.cardBackground,
          clipBehavior: Clip.antiAlias,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
            side: BorderSide(color: AppColors.surfaceLight),
          ),
          child: Column(
            children: [
              for (var i = 0; i < items.length; i++) ...[
                if (i > 0) Divider(height: 1, indent: 56, color: AppColors.surfaceLight),
                ListTile(
                  leading: Icon(items[i].icon, color: AppColors.purple),
                  title: Text(items[i].label,
                      style: TextStyle(color: AppColors.textPrimary, fontSize: 14.5)),
                  trailing: Icon(Icons.chevron_left, color: AppColors.textHint),
                  onTap: () => context.go(items[i].route),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }
}

/// رجوع للقائمة التي فُتحت منها الشاشة، ولو فُتحت برابطها مباشرة
class AdminBackButton extends StatelessWidget {
  final String route;
  const AdminBackButton(this.route, {super.key});

  @override
  Widget build(BuildContext context) => BackButton(onPressed: () => context.go(route));
}
