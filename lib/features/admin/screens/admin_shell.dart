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
import '../widgets/payment_alert_banner.dart';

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

/// perm == null → يُعرَض دائماً بصرف النظر عن الصلاحيات
typedef _NavItem = ({IconData icon, String label, String route, String? perm});
typedef _NavSection = ({String? title, List<_NavItem> items});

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
  static final List<_NavItem> _primaryItems = [
    (icon: Icons.dashboard_outlined,       label: 'لوحة التحكم', route: '/admin',               perm: Perm.dashboard),
    (icon: Icons.receipt_long_outlined,    label: 'الطلبات',     route: '/admin/orders',        perm: Perm.orders),
    (icon: Icons.restaurant_menu_outlined, label: 'القائمة',     route: '/admin/menu',          perm: Perm.menu),
    (icon: Icons.schedule_outlined,        label: 'ساعات العمل', route: '/admin/working-hours', perm: Perm.workHours),
    (icon: Icons.bar_chart_outlined,       label: 'التقارير',    route: '/admin/reports',       perm: Perm.reports),
  ];

  static final List<_NavSection> _moreSections = [
    (title: 'المحتوى', items: [
      (icon: Icons.view_carousel_outlined, label: 'البانرات',              route: '/admin/banners',    perm: Perm.content),
      (icon: Icons.campaign_outlined,      label: 'الإعلانات المنبثقة',    route: '/admin/popup-ads', perm: Perm.content),
      (icon: Icons.auto_awesome_outlined,  label: 'كولاج شاشة البداية',   route: '/admin/splash',    perm: Perm.content),
      (icon: Icons.palette_outlined,       label: 'المظهر',               route: '/admin/appearance', perm: Perm.appearance),
    ]),
    (title: 'الفريق والتوصيل', items: [
      (icon: Icons.people_outline,           label: 'الأعضاء',       route: '/admin/users',          perm: Perm.users),
      (icon: Icons.delivery_dining_outlined, label: 'المناديب',      route: '/admin/drivers',        perm: Perm.users),
      (icon: Icons.map_outlined,             label: 'مناطق التوصيل', route: '/admin/delivery-zones', perm: Perm.delivery),
    ]),
    (title: 'المدفوعات', items: [
      if (Tenant.onlinePaymentsAvailable)
        (icon: Icons.fact_check_outlined, label: 'مطابقة المدفوعات', route: '/admin/reconciliation', perm: Perm.orders),
      if (Tenant.onlinePaymentsAvailable)
        (icon: Icons.send_outlined,       label: 'تنبيهات تيليجرام', route: '/admin/telegram',       perm: Perm.settings),
    ]),
    (title: 'النظام', items: [
      (icon: Icons.settings_outlined,      label: 'الإعدادات',        route: '/admin/settings',      perm: Perm.settings),
      (icon: Icons.gavel_outlined,         label: 'السياسات والشروط', route: '/admin/legal',         perm: Perm.settings),
      (icon: Icons.support_agent_outlined, label: 'الدعم الفني',      route: '/admin/support',       perm: Perm.support),
      (icon: Icons.delete_sweep_outlined,  label: 'مسح سجل الطلبات',  route: '/admin/clear-history', perm: Perm.clearHistory),
    ]),
  ];

  static bool _allowed(_NavItem item, UserModel? user) =>
      item.perm == null || (user != null && user.hasPermission(item.perm!));

  /// أقسام «المزيد» المرئية للمستخدم الحالي بعد تصفية الصلاحيات
  static List<_NavSection> visibleMoreSections(UserModel? user) => _moreSections
      .map((s) => (title: s.title, items: s.items.where((i) => _allowed(i, user)).toList()))
      .where((s) => s.items.isNotEmpty)
      .toList();

  static List<_NavItem> get _flatItems =>
      [..._primaryItems, ..._moreSections.expand((s) => s.items)];

  /// الشريط: الشاشات اليومية المسموحة، و«المزيد» إن بقي غيرها
  List<_NavSection> _visibleSections(UserModel? user) {
    final items = _primaryItems.where((i) => _allowed(i, user)).toList();
    if (visibleMoreSections(user).isNotEmpty) {
      items.add((icon: Icons.more_horiz, label: 'المزيد', route: _moreRoute, perm: null));
    }
    return [(title: null, items: items)];
  }

  String _selectedRouteForLocation(String loc) {
    // شاشة من «المزيد» تُبرز «المزيد» في الشريط
    final inMore = _moreSections.expand((s) => s.items)
        .any((i) => loc == i.route || loc.startsWith('${i.route}/'));
    if (loc == _moreRoute || inMore) return _moreRoute;
    final exact = _flatItems.where((item) => loc == item.route);
    if (exact.isNotEmpty) return exact.first.route;
    // أفضل تطابق جزئي (لأي مسارات فرعية) — أطول مسار مطابق يفوز
    String best = _flatItems.first.route;
    var bestLength = -1;
    for (final item in _flatItems) {
      if (loc.startsWith(item.route) && item.route.length > bestLength) {
        best = item.route;
        bestLength = item.route.length;
      }
    }
    return best;
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider);
    _requireName(user);
    final loc = GoRouterState.of(context).uri.path;
    final selectedRoute = _selectedRouteForLocation(loc);

    final visibleSections = _visibleSections(user);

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
                            for (final section in visibleSections)
                              _NavSectionWidget(
                                section: section,
                                expanded: _expanded,
                                selectedRoute: selectedRoute,
                                onSelect: (route) => context.go(route),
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

class _NavSectionWidget extends StatelessWidget {
  final _NavSection section;
  final bool expanded;
  final String selectedRoute;
  final ValueChanged<String> onSelect;

  const _NavSectionWidget({
    required this.section,
    required this.expanded,
    required this.selectedRoute,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        if (section.title != null)
          expanded
              ? Padding(
                  padding: const EdgeInsets.fromLTRB(16, 14, 16, 4),
                  child: Align(
                    alignment: Alignment.centerRight,
                    child: Text(
                      section.title!,
                      style: TextStyle(
                        color: _sidebarFgMuted,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                )
              : Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 18),
                  child: Divider(color: _sidebarFg.withValues(alpha: 0.14), height: 1),
                ),
        for (final item in section.items)
          _NavRow(
            item: item,
            expanded: expanded,
            selected: item.route == selectedRoute,
            onTap: () => onSelect(item.route),
          ),
      ],
    );
  }
}

/// صفحة «المزيد»: بقية شاشات الإدارة مجمّعة بعناوين، بحسب صلاحيات المستخدم
class AdminMoreScreen extends ConsumerWidget {
  const AdminMoreScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final sections = _AdminShellState.visibleMoreSections(ref.watch(authProvider));
    return Scaffold(
      appBar: AppBar(title: const Text('المزيد'), automaticallyImplyLeading: false),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          for (final section in sections) ...[
            Padding(
              padding: const EdgeInsets.fromLTRB(4, 8, 4, 8),
              child: Text(section.title ?? '',
                  style: TextStyle(color: AppColors.textSecondary, fontSize: 13, fontWeight: FontWeight.w700)),
            ),
            Container(
              decoration: BoxDecoration(
                color: AppColors.cardBackground,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AppColors.surfaceLight),
              ),
              child: Column(
                children: [
                  for (var i = 0; i < section.items.length; i++) ...[
                    if (i > 0) Divider(height: 1, indent: 56, color: AppColors.surfaceLight),
                    ListTile(
                      leading: Icon(section.items[i].icon, color: AppColors.purple),
                      title: Text(section.items[i].label,
                          style: TextStyle(color: AppColors.textPrimary, fontSize: 14.5)),
                      trailing: Icon(Icons.chevron_left, color: AppColors.textHint),
                      onTap: () => context.go(section.items[i].route),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 8),
          ],
        ],
      ),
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
  final _NavItem item;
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
