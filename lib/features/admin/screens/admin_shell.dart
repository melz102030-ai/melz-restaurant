import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../../core/config/tenant.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_permissions.dart';
import '../../../core/models/user_model.dart';
import '../../../core/providers/auth_provider.dart';
import '../../../shared/utils/kitchen_redirect.dart';
import '../../../core/services/auth_service.dart';
import '../widgets/admin_nav_list.dart';
import '../widgets/new_version_banner.dart';
import '../widgets/payment_alert_banner.dart';
import 'admin_advanced_screen.dart';

const double _railCollapsedWidth = 64;
const double _railExpandedWidth = 220;
const _railExpandedPrefKey = 'admin_rail_expanded';

// ألوان القائمة الجانبية معكوسة عمداً عن ألوان الواجهة الحالية (وليست ثابتة
// حرفياً) — فهي تبقى دائماً "عكس" الواجهة حتى لو غيّر الأدمن لاحقاً ألوان
// المظهر بالكامل من شاشة "المظهر"، بدل الاعتماد على درجة داكنة ثابتة قد
// تتطابق يوماً مع لون خلفية اختاره الأدمن نفسه فتفقد اللوحة تميّزها
Color get _sidebarBg => AppColors.textPrimary;
Color get _sidebarFg => AppColors.background;
Color get _sidebarFgMuted => Color.lerp(_sidebarFg, _sidebarBg, 0.45)!;

class AdminShell extends ConsumerStatefulWidget {
  final Widget child;
  const AdminShell({super.key, required this.child});

  @override
  ConsumerState<AdminShell> createState() => _AdminShellState();
}

class _AdminShellState extends ConsumerState<AdminShell> {
  // مطوية (أيقونات فقط) افتراضياً — يمكن توسيعها من زر الطي/التوسيع، ويُتذكَّر
  // اختيار الأدمن عبر الجلسات بدل العودة للطي الافتراضي في كل مرة
  bool _expanded = false;
  bool _askingName = false;
  BuildContext? _nameDialog;

  // كل موظف باسم: لا يعمل في الإدارة قبل تسجيله، لأن أعماله تُسجَّل به (D-032). الاسم تكتبه
  // الإدارة وتعدّله، والموظف لا يكتبه ولا يعدّله (D-039). النافذة تُغلق وحدها عند إضافته
  void _requireName(UserModel? user) {
    if (user == null || !user.isStaff) return;
    if (user.hasRealName) {
      final open = _nameDialog;
      _nameDialog = null;
      if (open != null) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (open.mounted) Navigator.pop(open);
        });
      }
      return;
    }
    if (_askingName) return;
    _askingName = true;
    // من يسمّي الموظفين يسمّي نفسه، وغيره ينتظر الإدارة
    if (!user.hasPermission(Perm.users)) {
      WidgetsBinding.instance.addPostFrameCallback((_) async {
        if (!mounted) return;
        await showDialog<void>(
          context: context,
          barrierDismissible: false,
          builder: (ctx) {
            _nameDialog = ctx;
            return PopScope(
              canPop: false,
              child: AlertDialog(
                title: const Text('اسمك غير مسجل'),
                content: const Text('اطلب من المدير إضافته'),
                actions: [
                  TextButton(
                    onPressed: () async {
                      _nameDialog = null;
                      Navigator.pop(ctx);
                      await ref.read(authProvider.notifier).logout();
                      if (mounted) context.go('/staff-login');
                    },
                    child: const Text('تسجيل الخروج'),
                  ),
                ],
              ),
            );
          },
        );
        _nameDialog = null;
        _askingName = false;
      });
      return;
    }
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      if (!mounted) return;
      final ctrl = TextEditingController();
      String? error;
      await showDialog<void>(
        context: context,
        barrierDismissible: false,
        builder: (ctx) => StatefulBuilder(
          builder: (ctx, setState) => PopScope(
            canPop: false,
            child: AlertDialog(
              title: const Text('اكتب اسمك'),
              content: TextField(
                controller: ctrl,
                autofocus: true,
                decoration: InputDecoration(labelText: 'الاسم', errorText: error),
              ),
              actions: [
                ElevatedButton(
                  onPressed: () async {
                    final name = ctrl.text.trim().replaceAll(RegExp(r'\s+'), ' ');
                    if (!UserModel.isRealName(name)) {
                      setState(() => error = 'اكتب اسمك، لا رقمك');
                      return;
                    }
                    try {
                      await AuthService.updateUserName(user.id, name);
                      if (ctx.mounted) Navigator.pop(ctx);
                    } catch (_) {
                      setState(() => error = 'تعذّر الحفظ، حاول مجدداً');
                    }
                  },
                  child: const Text('حفظ'),
                ),
              ],
            ),
          ),
        ),
      );
      _askingName = false;
    });
  }

  @override
  void initState() {
    super.initState();
    _restoreExpanded();
  }

  Future<void> _restoreExpanded() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getBool(_railExpandedPrefKey);
    if (saved != null && mounted) setState(() => _expanded = saved);
  }

  void _setExpanded(bool value) {
    setState(() => _expanded = value);
    SharedPreferences.getInstance().then((p) => p.setBool(_railExpandedPrefKey, value));
  }

  // الشريط الجانبي خمس شاشات يومية و«المزيد»، والباقي في صفحة «المزيد» مجمّعاً بعناوين
  static const _moreRoute = '/admin/more';
  static const List<AdminNavItem> _primaryItems = [
    (icon: Icons.dashboard_outlined,       label: 'لوحة التحكم', route: '/admin',               perm: Perm.dashboard),
    (icon: Icons.receipt_long_outlined,    label: 'الطلبات',     route: '/admin/orders',        perm: Perm.orders),
    (icon: Icons.restaurant_menu_outlined, label: 'القائمة',     route: '/admin/menu',          perm: Perm.menu),
    (icon: Icons.schedule_outlined,        label: 'ساعات العمل', route: '/admin/working-hours', perm: Perm.workHours),
    (icon: Icons.bar_chart_outlined,       label: 'التقارير',    route: '/admin/reports',       perm: Perm.reports),
  ];

  static final List<AdminNavItem> _moreItems = [
    (icon: Icons.campaign_outlined,      label: 'العروض',           route: '/admin/offers',         perm: Perm.content),
    (icon: Icons.people_outline,         label: 'الأعضاء',          route: '/admin/users',          perm: Perm.users),
    if (Tenant.onlinePaymentsAvailable) ...[
      (icon: Icons.credit_card_outlined, label: 'الدفعات',          route: '/admin/transactions',   perm: Perm.orders),
      (icon: Icons.fact_check_outlined,  label: 'مطابقة المدفوعات', route: '/admin/reconciliation', perm: Perm.orders),
      (icon: Icons.account_balance_outlined, label: 'تحويلات ميسر', route: '/admin/settlements', perm: Perm.orders),
    ],
    (icon: Icons.support_agent_outlined, label: 'الدعم الفني',      route: '/admin/support',        perm: Perm.support),
    (icon: Icons.settings_outlined,      label: 'الإعدادات',        route: '/admin/settings',       perm: Perm.settings),
  ];

  /// «المزيد» للمستخدم الحالي بحسب صلاحياته، وآخره «إعدادات متقدمة» إن بقي له منها شيء
  static List<AdminNavItem> visibleMoreItems(UserModel? user) => [
        ...allowedNavItems(_moreItems, user),
        if (AdminAdvancedScreen.visibleItems(user).isNotEmpty)
          (icon: Icons.tune_outlined, label: 'إعدادات متقدمة', route: '/admin/advanced', perm: null),
      ];

  /// الشريط: الشاشات اليومية المسموحة، و«المزيد» إن بقي غيرها
  List<AdminNavItem> _visibleItems(UserModel? user) => [
        ...allowedNavItems(_primaryItems, user),
        if (visibleMoreItems(user).isNotEmpty)
          (icon: Icons.more_horiz, label: 'المزيد', route: _moreRoute, perm: null),
      ];

  // كل شاشة ليست من اليومية تُفتح من «المزيد»، فتُبرزه في الشريط
  String _selectedRouteForLocation(String loc) {
    for (final item in _primaryItems) {
      if (loc == item.route || (item.route != '/admin' && loc.startsWith('${item.route}/'))) {
        return item.route;
      }
    }
    return _moreRoute;
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider);
    _requireName(user);
    final loc = GoRouterState.of(context).uri.path;
    final selectedRoute = _selectedRouteForLocation(loc);

    final visibleItems = _visibleItems(user);

    return Scaffold(
      body: Stack(
        children: [
          Positioned(
            top: 0,
            bottom: 0,
            left: _railCollapsedWidth,
            right: 0,
            child: Column(
              children: [
                const NewVersionBanner(),
                const PaymentAlertBanner(),
                Expanded(child: widget.child),
              ],
            ),
          ),

          Positioned(
            top: 0,
            bottom: 0,
            left: 0,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              curve: Curves.easeOutCubic,
              width: _expanded ? _railExpandedWidth : _railCollapsedWidth,
              child: Material(
                color: _sidebarBg,
                elevation: _expanded ? 6 : 0,
                shadowColor: Colors.black.withOpacity(0.35),
                child: Column(
                  children: [
                    const SizedBox(height: 6),
                    IconButton(
                      icon: Icon(_expanded ? Icons.menu_open : Icons.menu,
                          color: AppColors.purpleLight, size: 22),
                      tooltip: _expanded ? 'طي القائمة' : 'توسيع القائمة',
                      onPressed: () => _setExpanded(!_expanded),
                    ),
                    if (_expanded) ...[
                      const SizedBox(height: 4),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        child: Column(
                          children: [
                            Text(
                              user?.name ?? 'الإدارة',
                              style: TextStyle(color: _sidebarFg, fontSize: 13,
                                  fontWeight: FontWeight.w600),
                              overflow: TextOverflow.ellipsis,
                              textAlign: TextAlign.center,
                            ),
                            if (user != null && user.isSuperAdmin)
                              _SystemRoleBadge('مدير النظام', Colors.amber),
                            if (user != null && !user.isSuperAdmin &&
                                user.systemRole == SystemRole.assistantAdmin)
                              _SystemRoleBadge('مساعد المدير', AppColors.purpleLight),
                          ],
                        ),
                      ),
                    ],
                    const SizedBox(height: 8),
                    Expanded(
                      child: SingleChildScrollView(
                        child: Column(
                          children: [
                            for (final item in visibleItems)
                              _NavRow(
                                item: item,
                                expanded: _expanded,
                                selected: item.route == selectedRoute,
                                onTap: () => context.go(item.route),
                              ),
                          ],
                        ),
                      ),
                    ),
                    if (user?.hasKitchenAccess == true)
                      IconButton(
                        icon: Icon(Icons.soup_kitchen_outlined,
                            color: AppColors.manjawi, size: 20),
                        tooltip: 'فتح واجهة المطبخ',
                        onPressed: redirectToKitchenLite,
                      ),
                    Padding(
                      padding: const EdgeInsets.only(bottom: 16, top: 8),
                      child: IconButton(
                        icon: Icon(Icons.logout, color: AppColors.error, size: 20),
                        tooltip: 'تسجيل الخروج',
                        onPressed: () async {
                          await ref.read(authProvider.notifier).logout();
                          if (context.mounted) context.go('/staff-login');
                        },
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// صفحة «المزيد»: بقية شاشات الإدارة بحسب صلاحيات المستخدم
class AdminMoreScreen extends ConsumerWidget {
  const AdminMoreScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('المزيد'), automaticallyImplyLeading: false),
      body: AdminNavList(items: _AdminShellState.visibleMoreItems(ref.watch(authProvider))),
    );
  }
}

class _SystemRoleBadge extends StatelessWidget {
  final String label;
  final Color color;
  const _SystemRoleBadge(this.label, this.color);

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(top: 4),
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.18),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withValues(alpha: 0.5)),
      ),
      child: Text(
        label,
        style: TextStyle(color: color, fontSize: 10, fontWeight: FontWeight.w700),
      ),
    );
  }
}

class _NavRow extends StatelessWidget {
  final AdminNavItem item;
  final bool expanded;
  final bool selected;
  final VoidCallback onTap;

  const _NavRow({
    required this.item,
    required this.expanded,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final color = selected ? AppColors.purpleLight : _sidebarFgMuted;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(10),
          onTap: onTap,
          child: Container(
            height: 44,
            padding: EdgeInsets.symmetric(horizontal: expanded ? 12 : 0),
            alignment: expanded ? Alignment.centerRight : Alignment.center,
            decoration: BoxDecoration(
              color: selected ? AppColors.purpleLight.withOpacity(0.18) : null,
              borderRadius: BorderRadius.circular(10),
            ),
            child: expanded
                ? Row(
                    children: [
                      Icon(item.icon, color: color, size: 22),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          item.label,
                          style: TextStyle(
                            color: selected ? _sidebarFg : _sidebarFgMuted,
                            fontWeight: selected ? FontWeight.w700 : FontWeight.normal,
                            fontSize: 13.5,
                          ),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  )
                : Tooltip(
                    message: item.label,
                    child: Icon(item.icon, color: color, size: 22),
                  ),
          ),
        ),
      ),
    );
  }
}
