import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/models/user_model.dart';

/// perm == null → يُعرَض دائماً بصرف النظر عن الصلاحيات
typedef AdminNavItem = ({IconData icon, String label, String route, String? perm});

List<AdminNavItem> allowedNavItems(List<AdminNavItem> items, UserModel? user) => items
    .where((i) => i.perm == null || (user != null && user.hasPermission(i.perm!)))
    .toList();

/// صفحة «المزيد»: كل قسم بعنوانه وبطاقته، والحساس بقفل صغير
class AdminNavSections extends StatelessWidget {
  final List<({String title, bool sensitive, List<AdminNavItem> items})> sections;
  const AdminNavSections({super.key, required this.sections});

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      children: [
        for (final s in sections) ...[
          Padding(
            padding: const EdgeInsetsDirectional.fromSTEB(6, 14, 6, 8),
            child: Row(
              children: [
                Text(s.title,
                    style: TextStyle(
                        color: AppColors.textSecondary, fontSize: 13, fontWeight: FontWeight.w700)),
                if (s.sensitive) ...[
                  const SizedBox(width: 6),
                  Icon(Icons.lock_outline, size: 14, color: AppColors.textHint),
                ],
              ],
            ),
          ),
          AdminNavCard(items: s.items),
        ],
      ],
    );
  }
}

/// بطاقة واحدة فيها شاشات القسم
class AdminNavCard extends StatelessWidget {
  final List<AdminNavItem> items;
  const AdminNavCard({super.key, required this.items});

  @override
  Widget build(BuildContext context) {
    return Material(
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
