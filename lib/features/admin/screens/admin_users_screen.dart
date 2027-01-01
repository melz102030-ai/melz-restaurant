import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:intl/intl.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_permissions.dart';
import '../../../core/models/order_model.dart';
import '../../../core/models/user_model.dart';
import '../../../core/providers/auth_provider.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../core/services/auth_service.dart';
import '../../../shared/utils/async_utils.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../customer_file/customer_file_sheet.dart';
import '../providers/admin_provider.dart';
import '../widgets/admin_nav_list.dart';

/// الأعضاء قسمان في «المزيد»: الموظفون بصلاحياتهم، والعملاء
enum AdminUsersSection { staff, customers }

class AdminUsersScreen extends ConsumerStatefulWidget {
  final AdminUsersSection section;
  const AdminUsersScreen({super.key, this.section = AdminUsersSection.staff});

  @override
  ConsumerState<AdminUsersScreen> createState() => _AdminUsersScreenState();
}

class _AdminUsersScreenState extends ConsumerState<AdminUsersScreen> {
  String _searchQuery = '';

  @override
  Widget build(BuildContext context) {
    final usersAsync = ref.watch(allUsersProvider);
    final currentUser = ref.watch(authProvider);

    // الطلبات التي مع كل مندوب الآن
    final activeCounts = <String, int>{};
    if ((usersAsync.valueOrNull ?? const []).any((u) => u.role == UserRole.driver)) {
      for (final o in ref.watch(allOrdersProvider(null)).valueOrNull ?? const <OrderModel>[]) {
        if (o.driverId == null) continue;
        if (o.status == OrderStatus.ready || o.status == OrderStatus.outForDelivery) {
          activeCounts[o.driverId!] = (activeCounts[o.driverId!] ?? 0) + 1;
        }
      }
    }

    final customers = widget.section == AdminUsersSection.customers;
    return Scaffold(
        appBar: AppBar(
          title: Text(customers ? 'العملاء' : 'الموظفون والصلاحيات'),
          leading: const AdminBackButton('/admin/more'),
          actions: [
            if (!customers)
              IconButton(
                onPressed: () => _showAddStaffDialog(context),
                icon: Icon(Icons.person_add),
                tooltip: 'إضافة موظف',
              ),
          ],
        ),
        body: Column(
          children: [
            Padding(
              padding: const EdgeInsets.all(16),
              child: TextField(
                style: TextStyle(color: AppColors.textPrimary),
                decoration: const InputDecoration(
                  hintText: 'بحث بالاسم أو الجوال...',
                  prefixIcon: Icon(Icons.search),
                ),
                onChanged: (v) => setState(() => _searchQuery = v.toLowerCase()),
              ),
            ),
            Expanded(
              child: usersAsync.when(
                data: (users) {
                  final filtered = _searchQuery.isEmpty
                      ? users
                      : users.where((u) =>
                          u.name.toLowerCase().contains(_searchQuery) ||
                          u.phone.contains(_searchQuery)).toList();

                  Widget list(List<UserRole> roles, {required bool headers}) {
                    final groups = [
                      for (final r in roles) (r, filtered.where((u) => u.role == r).toList()),
                    ].where((g) => g.$2.isNotEmpty);
                    if (groups.isEmpty) {
                      return const EmptyState(message: 'لا توجد نتائج', icon: Icons.person_off);
                    }
                    return ListView(
                      padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),
                      children: [
                        for (final (role, members) in groups) ...[
                          if (headers) _RoleHeader(role: role, count: members.length),
                          for (var i = 0; i < members.length; i++)
                            _UserTile(
                              user: members[i],
                              index: i,
                              isSelf: members[i].id == currentUser?.id,
                              actor: currentUser,
                              activeOrders: activeCounts[members[i].id] ?? 0,
                            ),
                        ],
                      ],
                    );
                  }

                  return customers
                      ? list(const [UserRole.customer], headers: false)
                      : list(const [UserRole.admin, UserRole.kitchen, UserRole.driver], headers: true);
                },
                loading: () => const LoadingWidget(),
                error: (e, _) => EmptyState(message: 'خطأ: $e', icon: Icons.error),
              ),
            ),
          ],
        ),
    );
  }

  void _showAddStaffDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (_) => _AddStaffDialog(
        actor: ref.read(authProvider),
        withDriver: ref.read(settingsProvider).deliveryEnabled,
      ),
    );
  }
}

class _RoleHeader extends StatelessWidget {
  final UserRole role;
  final int count;
  const _RoleHeader({required this.role, required this.count});

  @override
  Widget build(BuildContext context) {
    final labels = {
      UserRole.admin: 'الإدارة',
      UserRole.kitchen: 'المطبخ',
      UserRole.driver: 'المناديب',
      UserRole.customer: 'العملاء',
    };
    final colors = {
      UserRole.admin: AppColors.purple,
      UserRole.kitchen: AppColors.manjawi,
      UserRole.driver: AppColors.info,
      UserRole.customer: AppColors.textSecondary,
    };

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: colors[role]!.withOpacity(0.1),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: colors[role]!.withOpacity(0.3)),
            ),
            child: Text(
              '${labels[role]} ($count)',
              style: TextStyle(color: colors[role], fontWeight: FontWeight.bold, fontSize: 13),
            ),
          ),
        ],
      ),
    );
  }
}

class _UserTile extends StatelessWidget {
  final UserModel user;
  final int index;
  final bool isSelf;
  final UserModel? actor;
  // طلبات المندوب الجارية
  final int activeOrders;
  const _UserTile({
    required this.user,
    required this.index,
    required this.isSelf,
    this.actor,
    this.activeOrders = 0,
  });

  @override
  Widget build(BuildContext context) {
    final roleColors = {
      UserRole.admin: AppColors.purple,
      UserRole.kitchen: AppColors.manjawi,
      UserRole.driver: AppColors.info,
      UserRole.customer: AppColors.textSecondary,
    };
    final roleLabels = {
      UserRole.admin: 'إدارة',
      UserRole.kitchen: 'مطبخ',
      UserRole.driver: 'مندوب',
      UserRole.customer: 'عميل',
    };
    final color = roleColors[user.role] ?? AppColors.textSecondary;
    final canEdit = actor != null && user.canBeEditedBy(actor!);
    // مدير النظام محمي من التعديل من الآخرين، لكنه يعدّل صلاحياته الخاصة
    final isLocked = user.isSuperAdmin && actor?.id != user.id;

    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: isLocked
              ? Colors.amber.withValues(alpha: 0.4)
              : color.withOpacity(0.2),
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: color.withOpacity(0.1),
              shape: BoxShape.circle,
            ),
            child: Center(
              child: isLocked
                  ? Icon(Icons.shield, color: Colors.amber, size: 22)
                  : Text(
                      user.name.isNotEmpty ? user.name[0].toUpperCase() : 'U',
                      style: TextStyle(color: color, fontWeight: FontWeight.bold, fontSize: 18),
                    ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(
                      child: user.role == UserRole.customer && canOpenCustomerFile(actor)
                          ? GestureDetector(
                              onTap: () => showCustomerFile(context,
                                  customerId: user.id, name: user.name, phone: user.phone),
                              child: MouseRegion(
                                cursor: SystemMouseCursors.click,
                                child: Text(
                                  user.name,
                                  style: TextStyle(
                                    color: AppColors.textPrimary,
                                    fontWeight: FontWeight.bold,
                                    decoration: TextDecoration.underline,
                                    decorationColor: AppColors.textHint,
                                  ),
                                ),
                              ),
                            )
                          : Text(
                              user.name,
                              style: TextStyle(
                                color: AppColors.textPrimary,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                    ),
                    if (user.isSuperAdmin) ...[
                      const SizedBox(width: 6),
                      _SmallBadge('مدير النظام', Colors.amber),
                    ] else if (user.systemRole == SystemRole.assistantAdmin) ...[
                      const SizedBox(width: 6),
                      _SmallBadge('مساعد المدير', AppColors.purpleLight),
                    ],
                  ],
                ),
                Text(
                  user.phone,
                  style: TextStyle(color: AppColors.textHint, fontSize: 12),
                ),
                if (user.role == UserRole.driver)
                  Text(
                    !user.isAvailable
                        ? 'غير متصل'
                        : activeOrders > 0
                            ? 'مشغول، $activeOrders طلب حالي'
                            : 'متاح الآن',
                    style: TextStyle(
                        color: !user.isAvailable
                            ? AppColors.textHint
                            : activeOrders > 0
                                ? AppColors.warning
                                : AppColors.success,
                        fontSize: 12,
                        fontWeight: FontWeight.w600),
                  )
                else
                  Text(
                    'منذ ${DateFormat('dd/MM/yyyy').format(user.createdAt)}',
                    style: TextStyle(color: AppColors.textHint, fontSize: 11),
                  ),
              ],
            ),
          ),
          // زر تغيير الدور — مقيَّد
          if (canEdit && !isLocked)
            PopupMenuButton<UserRole>(
              color: AppColors.surface,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: color.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      roleLabels[user.role] ?? '',
                      style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(width: 4),
                    Icon(Icons.arrow_drop_down, color: color, size: 16),
                  ],
                ),
              ),
              onSelected: (role) => _confirmRoleChange(context, role, roleLabels),
              itemBuilder: (_) => UserRole.values.map((r) {
                return PopupMenuItem<UserRole>(
                  value: r,
                  child: Text(roleLabels[r] ?? '',
                      style: TextStyle(color: AppColors.textPrimary)),
                );
              }).toList(),
            )
          else
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: color.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                roleLabels[user.role] ?? '',
                style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.w600),
              ),
            ),
          const SizedBox(width: 4),
          if (canEdit && !isLocked)
            PopupMenuButton<String>(
              color: AppColors.surface,
              icon: Icon(Icons.more_vert, color: AppColors.textHint, size: 20),
              onSelected: (action) {
                if (action == 'edit') _showEditNameDialog(context);
                if (action == 'availability') {
                  runOrShowError(
                      context, () => AuthService.setDriverAvailability(user.id, !user.isAvailable));
                }
                if (action == 'password') _showChangePasswordDialog(context);
                if (action == 'kitchen_toggle') _toggleKitchenAccess(context);
                if (action == 'permissions') _showPermissionsDialog(context);
                if (action == 'assistant_toggle') _toggleAssistantRole(context);
                if (action == 'delete') _confirmDelete(context);
              },
              itemBuilder: (_) => [
                const PopupMenuItem(value: 'edit', child: Text('تعديل الاسم')),
                if (user.role == UserRole.driver)
                  PopupMenuItem(
                    value: 'availability',
                    child: Text(user.isAvailable ? 'جعله غير متصل' : 'جعله متاحاً'),
                  ),
                if (user.role != UserRole.customer)
                  const PopupMenuItem(value: 'password', child: Text('تغيير كلمة المرور')),
                if (user.role == UserRole.admin || user.role == UserRole.driver)
                  PopupMenuItem(
                    value: 'kitchen_toggle',
                    child: Text(user.extraRoles.contains('kitchen')
                        ? 'إزالة وصول المطبخ'
                        : 'منح وصول المطبخ'),
                  ),
                // صلاحيات تفصيلية — للأدمن فقط
                if (user.role == UserRole.admin)
                  const PopupMenuItem(
                    value: 'permissions',
                    child: Row(children: [
                      Icon(Icons.lock_person_outlined, size: 16),
                      SizedBox(width: 6),
                      Text('تعديل الصلاحيات'),
                    ]),
                  ),
                // تعيين/إلغاء مساعد المدير — للمدير الأساسي فقط
                if (actor?.isSuperAdmin == true && user.role == UserRole.admin)
                  PopupMenuItem(
                    value: 'assistant_toggle',
                    child: Text(user.systemRole == SystemRole.assistantAdmin
                        ? 'إلغاء تعيين مساعد المدير'
                        : 'تعيين كمساعد مدير'),
                  ),
                PopupMenuItem(
                  value: 'delete',
                  enabled: !isSelf,
                  child: Text(
                    isSelf ? 'حذف (لا يمكن حذف حسابك)' : 'حذف',
                    style: TextStyle(
                        color: isSelf ? AppColors.textHint : AppColors.error),
                  ),
                ),
              ],
            )
          else
            const SizedBox(width: 20),
        ],
      ),
    ).animate(delay: Duration(milliseconds: index * 30)).fadeIn();
  }

  void _showEditNameDialog(BuildContext context) {
    final nameCtrl = TextEditingController(text: user.name);
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('تعديل الاسم'),
        content: TextField(
          controller: nameCtrl,
          autofocus: true,
          style: TextStyle(color: AppColors.textPrimary),
          decoration: const InputDecoration(labelText: 'الاسم'),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton(
            onPressed: () {
              final newName = nameCtrl.text.trim();
              if (!UserModel.isRealName(newName)) return;
              Navigator.pop(ctx);
              runOrShowError(context, () => AuthService.adminUpdateUserName(user.id, newName));
            },
            child: const Text('حفظ'),
          ),
        ],
      ),
    );
  }

  void _showChangePasswordDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (_) => _ChangePasswordDialog(user: user),
    );
  }

  void _toggleKitchenAccess(BuildContext context) {
    final hasAccess = user.extraRoles.contains('kitchen');
    final newRoles = hasAccess
        ? user.extraRoles.where((r) => r != 'kitchen').toList()
        : [...user.extraRoles, 'kitchen'];
    runOrShowError(context, () => AuthService.setExtraRoles(user.id, newRoles));
  }

  void _showPermissionsDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (_) => _PermissionsDialog(user: user),
    );
  }

  void _toggleAssistantRole(BuildContext context) {
    final isAssistant = user.systemRole == SystemRole.assistantAdmin;
    final newRole = isAssistant ? 'none' : 'assistantAdmin';
    final label = isAssistant ? 'إلغاء تعيين مساعد المدير' : 'تعيين كمساعد مدير';

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(label),
        content: Text(
          isAssistant
              ? 'هل تريد إلغاء صلاحيات مساعد المدير عن "${user.name}"؟ سيصبح أدمناً عادياً.'
              : 'هل تريد تعيين "${user.name}" كمساعد مدير؟ سيحصل على وصول كامل للوحة إدارة ما عدا منح أدوار النظام.',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              runOrShowError(context, () => AuthService.setSystemRole(user.id, newRole));
            },
            style: isAssistant
                ? ElevatedButton.styleFrom(backgroundColor: AppColors.error)
                : null,
            child: Text(label),
          ),
        ],
      ),
    );
  }

  // حذف المستخدم لا رجعة فيه — يفقد الوصول للدخول فوراً (راجع ملاحظة
  // AuthService.deleteUserProfile حول نطاق الحذف الفعلي)
  void _confirmDelete(BuildContext context) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('حذف المستخدم'),
        content: Text('هل تريد حذف "${user.name}"؟ سيفقد القدرة على تسجيل الدخول فوراً، ولا يمكن التراجع عن هذا.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              runOrShowError(context, () => AuthService.deleteUser(user.id));
            },
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.error),
            child: const Text('حذف'),
          ),
        ],
      ),
    );
  }

  // ضغطة واحدة على تصعيد/تخفيض صلاحية مستخدم (خاصة الأدمن) لا رجعة سهلة فيها
  // — تأكيد صريح قبل التنفيذ، بنفس نمط تأكيد الحذف في بقية لوحة الإدارة
  void _confirmRoleChange(
      BuildContext context, UserRole newRole, Map<UserRole, String> roleLabels) {
    if (newRole == user.role) return;

    // ترقية عميل (حساب مجهول بلا كلمة مرور) إلى موظف — يجب إعداد بيانات الدخول
    if (user.role == UserRole.customer && newRole != UserRole.customer) {
      showDialog(
        context: context,
        builder: (_) => _PromoteCustomerDialog(customer: user, targetRole: newRole, actor: actor),
      );
      return;
    }

    // الترقية لصلاحية "إدارة" كاملة أخطر عملية صلاحيات في التطبيق بأكمله —
    // تحتاج حاجزاً إضافياً (كتابة الاسم) بدل نفس تأكيد تغيير أي دور آخر
    if (newRole == UserRole.admin) {
      _confirmAdminPromotion(context);
      return;
    }
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('تغيير الصلاحية'),
        content: Text(
          'هل تريد تغيير صلاحية "${user.name}" من "${roleLabels[user.role]}" إلى "${roleLabels[newRole]}"؟',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              runOrShowError(context, () => AuthService.changeUserRole(user.id, newRole));
            },
            child: const Text('تأكيد'),
          ),
        ],
      ),
    );
  }

  void _confirmAdminPromotion(BuildContext context) {
    final confirmCtrl = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) {
          final matches = confirmCtrl.text.trim() == user.name;
          return AlertDialog(
      // يتمرر مع لوحة المفاتيح على الجوال، فلا تغطي الأزرار الحقول
      scrollable: true,
            title: const Text('منح صلاحية إدارة كاملة'),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'هذا يمنح "${user.name}" وصولاً كاملاً لكل بيانات المطعم وإعداداته.'
                  ' للتأكيد، اكتب اسمه بالضبط:',
                ),
                const SizedBox(height: 12),
                Text(user.name,
                    style: TextStyle(fontWeight: FontWeight.bold, color: AppColors.textPrimary)),
                const SizedBox(height: 8),
                TextField(
                  controller: confirmCtrl,
                  onChanged: (_) => setDialogState(() {}),
                  decoration: const InputDecoration(hintText: 'اكتب الاسم هنا'),
                ),
              ],
            ),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
              ElevatedButton(
                onPressed: matches
                    ? () {
                        Navigator.pop(ctx);
                        runOrShowError(
                            context, () => AuthService.changeUserRole(user.id, UserRole.admin));
                      }
                    : null,
                style: ElevatedButton.styleFrom(backgroundColor: AppColors.error),
                child: const Text('منح صلاحية إدارة'),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _SmallBadge extends StatelessWidget {
  final String label;
  final Color color;
  const _SmallBadge(this.label, this.color);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withValues(alpha: 0.4)),
      ),
      child: Text(label,
          style: TextStyle(color: color, fontSize: 9, fontWeight: FontWeight.w700)),
    );
  }
}

class _PermissionsDialog extends ConsumerStatefulWidget {
  final UserModel user;
  const _PermissionsDialog({required this.user});

  @override
  ConsumerState<_PermissionsDialog> createState() => _PermissionsDialogState();
}

class _PermissionsDialogState extends ConsumerState<_PermissionsDialog> {
  late Map<String, bool> _perms;
  bool _isSaving = false;

  // الصلاحيات الخطرة يمنحها المدير الأعلى فقط (وكذلك في قواعد Firestore)
  bool get _canGrantExplicit => ref.read(authProvider)?.isSuperAdmin == true;

  @override
  void initState() {
    super.initState();
    // إذا كانت الخريطة فارغة (أدمن قديم)، نبدأ بـ defaultAdmin
    // نضمن وجود جميع المفاتيح الحالية (defaultAdmin كقاعدة ثم نغطي بما هو محفوظ)
    _perms = {
      ...Perm.defaultAdmin,
      ...widget.user.permissions,
    };
    // شاشة المسح أزيلت، فتُسحب صلاحيتها القديمة عند أول حفظ من المدير الأعلى
    if (_canGrantExplicit) _perms[Perm.clearHistory] = false;
  }

  Future<void> _save() async {
    setState(() => _isSaving = true);
    try {
      await AuthService.setPermissions(widget.user.id, _perms);
      // تحديث state الذاكرة فوراً إذا كان المستخدم المحرَّر هو نفس المستخدم الحالي
      final currentUser = ref.read(authProvider);
      if (currentUser != null && currentUser.id == widget.user.id) {
        ref.read(authProvider.notifier).updatePermissions(_perms);
      }
      if (mounted) Navigator.pop(context);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.toString().replaceAll('Exception: ', ''))),
        );
      }
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Row(children: [
        Icon(Icons.lock_person_outlined, color: AppColors.purple, size: 20),
        const SizedBox(width: 8),
        Expanded(
          child: Text('صلاحيات ${widget.user.name}',
              maxLines: 2, style: const TextStyle(fontSize: 15)),
        ),
      ]),
      contentPadding: const EdgeInsets.fromLTRB(24, 16, 24, 0),
      content: SizedBox(
        width: 340,
        // ارتفاع ثابت حتى تكون القائمة قابلة للتمرير بشكل مستقل
        height: 420,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // القائمة قابلة للتمرير باستقلالية
            Expanded(
              child: ListView(
                shrinkWrap: true,
                children: Perm.all.map((key) {
                  return SwitchListTile(
                    dense: true,
                    contentPadding: EdgeInsets.zero,
                    title: Text(
                      Perm.labels[key] ?? key,
                      style: TextStyle(color: AppColors.textPrimary, fontSize: 13),
                    ),
                    value: _perms[key] ?? false,
                    activeColor: AppColors.purple,
                    onChanged: (v) => setState(() => _perms[key] = v),
                  );
                }).toList(),
              ),
            ),
            // أزرار خارج منطقة التمرير — دائماً مرئية
            const Divider(height: 1),
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: Row(
                children: [
                  TextButton(
                    onPressed: () => setState(() {
                      for (final k in Perm.all) {
                        _perms[k] = true;
                      }
                    }),
                    child: const Text('تفعيل الكل'),
                  ),
                  TextButton(
                    onPressed: () => setState(() {
                      for (final k in Perm.all) _perms[k] = false;
                    }),
                    child: Text('إلغاء الكل',
                        style: TextStyle(color: AppColors.textHint)),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
            onPressed: _isSaving ? null : () => Navigator.pop(context),
            child: const Text('إلغاء')),
        ElevatedButton(
          onPressed: _isSaving ? null : _save,
          child: _isSaving
              ? const SizedBox(
                  width: 20, height: 20,
                  child: CircularProgressIndicator(strokeWidth: 2))
              : const Text('حفظ'),
        ),
      ],
    );
  }
}

// مثل إضافة موظف: الرقم فقط، والموظف يدخل أول مرة برمز التحقق ويضع كلمة مروره (D-035)
class _PromoteCustomerDialog extends StatefulWidget {
  final UserModel customer;
  final UserRole targetRole;
  final UserModel? actor;
  const _PromoteCustomerDialog({required this.customer, required this.targetRole, this.actor});

  @override
  State<_PromoteCustomerDialog> createState() => _PromoteCustomerDialogState();
}

class _PromoteCustomerDialogState extends State<_PromoteCustomerDialog> {
  late final TextEditingController _phoneCtrl;
  late final TextEditingController _nameCtrl;
  bool _isSaving = false;
  String? _error;

  static const _roleLabels = {
    UserRole.admin: 'إدارة',
    UserRole.kitchen: 'مطبخ',
    UserRole.driver: 'مندوب',
  };

  @override
  void initState() {
    super.initState();
    _phoneCtrl = TextEditingController(text: widget.customer.phone);
    // اسم العميل الافتراضي رقمه، والموظف لا يسمّي نفسه (D-039)، فالاسم يُكتب هنا
    _nameCtrl = TextEditingController(text: widget.customer.hasRealName ? widget.customer.name : '');
  }

  @override
  void dispose() {
    _phoneCtrl.dispose();
    _nameCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final name = _nameCtrl.text.trim().replaceAll(RegExp(r'\s+'), ' ');
    final phone = _phoneCtrl.text.trim();
    if (!UserModel.isRealName(name)) {
      setState(() => _error = 'أدخل اسم الموظف');
      return;
    }
    if (!RegExp(r'^[+\d]{9,16}$').hasMatch(phone)) {
      setState(() => _error = 'أدخل رقم الجوال');
      return;
    }

    setState(() { _isSaving = true; _error = null; });
    try {
      // نُنشئ حساب موظف جديداً بالجوال+كلمة المرور ونحذف مستند الفايرستور القديم
      await AuthService.promoteCustomerToStaff(
        oldUserId: widget.customer.id,
        phone: phone,
        name: name,
        password: AuthService.randomPassword(),
        newRole: widget.targetRole,
        permissions: widget.targetRole == UserRole.admin
            ? AuthService.newAdminPermissions(widget.actor)
            : const {},
      );
      if (!mounted) return;
      final messenger = ScaffoldMessenger.of(context);
      Navigator.pop(context);
      messenger.showSnackBar(const SnackBar(
        content: Text('تمت الترقية. يدخل الموظف أول مرة من «أول دخول» برمز التحقق'),
        backgroundColor: AppColors.success,
      ));
    } catch (e) {
      if (mounted) {
        setState(() => _error = e.toString().replaceAll('Exception: ', ''));
      }
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final roleLabel = _roleLabels[widget.targetRole] ?? widget.targetRole.name;
    return AlertDialog(
      // يتمرر مع لوحة المفاتيح على الجوال، فلا تغطي الأزرار الحقول
      scrollable: true,
      title: Row(children: [
        Icon(Icons.manage_accounts, color: AppColors.purple, size: 20),
        const SizedBox(width: 8),
        Expanded(child: Text('ترقية "${widget.customer.name}" إلى $roleLabel',
            maxLines: 2, style: const TextStyle(fontSize: 15))),
      ]),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          TextField(
            controller: _nameCtrl,
            autofocus: true,
            style: TextStyle(color: AppColors.textPrimary),
            decoration: const InputDecoration(labelText: 'الاسم'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _phoneCtrl,
            keyboardType: TextInputType.phone,
            style: TextStyle(color: AppColors.textPrimary),
            decoration: const InputDecoration(
                labelText: 'رقم الجوال', hintText: '05XXXXXXXX'),
          ),
          if (_error != null) ...[
            const SizedBox(height: 10),
            Text(_error!, style: TextStyle(color: AppColors.error, fontSize: 13)),
          ],
        ],
      ),
      actions: [
        TextButton(
            onPressed: _isSaving ? null : () => Navigator.pop(context),
            child: const Text('إلغاء')),
        ElevatedButton(
          onPressed: _isSaving ? null : _save,
          child: _isSaving
              ? const SizedBox(
                  width: 20, height: 20,
                  child: CircularProgressIndicator(strokeWidth: 2))
              : Text('ترقية إلى $roleLabel'),
        ),
      ],
    );
  }
}

class _ChangePasswordDialog extends StatefulWidget {
  final UserModel user;
  const _ChangePasswordDialog({required this.user});

  @override
  State<_ChangePasswordDialog> createState() => _ChangePasswordDialogState();
}

class _ChangePasswordDialogState extends State<_ChangePasswordDialog> {
  final _currentCtrl = TextEditingController();
  final _newCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();
  bool _obscureCurrent = true;
  bool _obscureNew = true;
  bool _obscureConfirm = true;
  bool _isSaving = false;
  String? _error;

  @override
  void dispose() {
    _currentCtrl.dispose();
    _newCtrl.dispose();
    _confirmCtrl.dispose();
    super.dispose();
  }

  // صاحب الحساب يؤكد كلمته الحالية، أما المدير فيعيّن كلمة جديدة لموظف قد يكون نسيها
  bool get _isSelf => widget.user.id == AuthService.currentUserId;

  Future<void> _save() async {
    final current = _currentCtrl.text.trim();
    final newPw = _newCtrl.text.trim();
    final confirm = _confirmCtrl.text.trim();

    if ((_isSelf && current.isEmpty) || newPw.isEmpty || confirm.isEmpty) {
      setState(() => _error = 'جميع الحقول مطلوبة');
      return;
    }
    if (newPw != confirm) {
      setState(() => _error = 'كلمة المرور الجديدة غير متطابقة');
      return;
    }
    if (newPw.length < 6) {
      setState(() => _error = 'كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }

    setState(() { _isSaving = true; _error = null; });
    try {
      if (_isSelf) {
        await AuthService.changeStaffPassword(widget.user.phone, current, newPw);
      } else {
        await AuthService.resetStaffPassword(widget.user.id, newPw);
      }
      if (mounted) {
        final messenger = ScaffoldMessenger.of(context);
        Navigator.pop(context);
        messenger.showSnackBar(SnackBar(
          content: Text(_isSelf
              ? 'تم تغيير كلمة المرور'
              : 'تم تغيير كلمة مرور ${widget.user.name}، وعليه الدخول بالكلمة الجديدة'),
          backgroundColor: AppColors.success,
        ));
      }
    } catch (e) {
      if (mounted) {
        setState(() => _error = e.toString().replaceAll('Exception: ', ''));
      }
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      // يتمرر مع لوحة المفاتيح على الجوال، فلا تغطي الأزرار الحقول
      scrollable: true,
      title: Row(children: [
        Icon(Icons.lock_outline, color: AppColors.purple, size: 20),
        const SizedBox(width: 8),
        Expanded(child: Text('تغيير كلمة مرور ${widget.user.name}',
            maxLines: 2, style: const TextStyle(fontSize: 16))),
      ]),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (_isSelf) ...[
            _PasswordField(
              controller: _currentCtrl,
              label: 'كلمة المرور الحالية',
              obscure: _obscureCurrent,
              onToggle: () => setState(() => _obscureCurrent = !_obscureCurrent),
              autofocus: true,
            ),
            const SizedBox(height: 12),
          ],
          _PasswordField(
            controller: _newCtrl,
            label: 'كلمة المرور الجديدة',
            obscure: _obscureNew,
            onToggle: () => setState(() => _obscureNew = !_obscureNew),
            autofocus: !_isSelf,
          ),
          const SizedBox(height: 12),
          _PasswordField(
            controller: _confirmCtrl,
            label: 'تأكيد كلمة المرور الجديدة',
            obscure: _obscureConfirm,
            onToggle: () => setState(() => _obscureConfirm = !_obscureConfirm),
          ),
          if (_error != null) ...[
            const SizedBox(height: 12),
            Text(_error!, style: TextStyle(color: AppColors.error, fontSize: 13)),
          ],
        ],
      ),
      actions: [
        TextButton(onPressed: _isSaving ? null : () => Navigator.pop(context),
            child: const Text('إلغاء')),
        ElevatedButton(
          onPressed: _isSaving ? null : _save,
          child: _isSaving
              ? const SizedBox(width: 20, height: 20,
                  child: CircularProgressIndicator(strokeWidth: 2))
              : const Text('حفظ'),
        ),
      ],
    );
  }
}

class _PasswordField extends StatelessWidget {
  final TextEditingController controller;
  final String label;
  final bool obscure;
  final VoidCallback onToggle;
  final bool autofocus;
  const _PasswordField({
    required this.controller,
    required this.label,
    required this.obscure,
    required this.onToggle,
    this.autofocus = false,
  });

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      obscureText: obscure,
      autofocus: autofocus,
      style: TextStyle(color: AppColors.textPrimary),
      decoration: InputDecoration(
        labelText: label,
        suffixIcon: IconButton(
          icon: Icon(obscure ? Icons.visibility : Icons.visibility_off),
          onPressed: onToggle,
        ),
      ),
    );
  }
}

// الموظف يُضاف باسمه ورقم جواله: يدخل أول مرة برمز التحقق ويضع كلمة مروره. الاسم تكتبه
// الإدارة وتعدّله وحدها، والموظف لا يكتبه ولا يعدّله
class _AddStaffDialog extends StatefulWidget {
  final UserModel? actor;
  final bool withDriver;
  const _AddStaffDialog({this.actor, this.withDriver = false});

  @override
  State<_AddStaffDialog> createState() => _AddStaffDialogState();
}

class _AddStaffDialogState extends State<_AddStaffDialog> {
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  UserRole _selectedRole = UserRole.kitchen;
  bool _isSaving = false;
  String? _error;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final name = _nameCtrl.text.trim().replaceAll(RegExp(r'\s+'), ' ');
    final phone = _phoneCtrl.text.trim();
    if (!UserModel.isRealName(name)) {
      setState(() => _error = 'أدخل اسم الموظف');
      return;
    }
    if (!RegExp(r'^[+\d]{9,16}$').hasMatch(phone)) {
      setState(() => _error = 'أدخل رقم الجوال');
      return;
    }
    setState(() {
      _isSaving = true;
      _error = null;
    });
    try {
      await AuthService.createStaffUser(phone, name, _selectedRole, AuthService.randomPassword(),
          permissions: _selectedRole == UserRole.admin
              ? AuthService.newAdminPermissions(widget.actor)
              : const {});
      if (!mounted) return;
      final messenger = ScaffoldMessenger.of(context);
      Navigator.pop(context);
      messenger.showSnackBar(const SnackBar(
        content: Text('تمت الإضافة. يدخل الموظف أول مرة من «أول دخول» برمز التحقق'),
        backgroundColor: AppColors.success,
      ));
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceAll('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      // يتمرر مع لوحة المفاتيح على الجوال، فلا تغطي الأزرار الحقول
      scrollable: true,
      title: const Text('إضافة موظف'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          TextField(
            controller: _nameCtrl,
            autofocus: true,
            style: TextStyle(color: AppColors.textPrimary),
            decoration: const InputDecoration(labelText: 'الاسم'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _phoneCtrl,
            keyboardType: TextInputType.phone,
            style: TextStyle(color: AppColors.textPrimary),
            decoration: const InputDecoration(labelText: 'رقم الجوال', hintText: '05XXXXXXXX'),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<UserRole>(
            value: _selectedRole,
            dropdownColor: AppColors.surface,
            style: TextStyle(color: AppColors.textPrimary),
            decoration: const InputDecoration(labelText: 'الصلاحية'),
            items: [
              const DropdownMenuItem(value: UserRole.admin, child: Text('إدارة')),
              const DropdownMenuItem(value: UserRole.kitchen, child: Text('مطبخ')),
              if (widget.withDriver)
                const DropdownMenuItem(value: UserRole.driver, child: Text('مندوب')),
            ],
            onChanged: (v) {
              if (v != null) setState(() => _selectedRole = v);
            },
          ),
          if (_error != null) ...[
            const SizedBox(height: 12),
            Text(_error!, style: TextStyle(color: AppColors.error, fontSize: 13)),
          ],
        ],
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('إلغاء')),
        ElevatedButton(
          onPressed: _isSaving ? null : _save,
          child: const Text('إضافة'),
        ),
      ],
    );
  }
}
