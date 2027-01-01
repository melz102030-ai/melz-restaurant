import 'dart:js' as js;
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'core/constants/app_colors.dart';
import 'core/constants/app_permissions.dart';
import 'core/constants/app_strings.dart';
import 'core/models/order_model.dart';
import 'core/models/user_model.dart';
import 'features/customer/providers/orders_provider.dart';
import 'core/providers/auth_provider.dart';
import 'core/providers/app_theme_provider.dart';
import 'core/theme/app_theme.dart';
import 'core/theme/k_design.dart';
import 'features/auth/screens/staff_login_screen.dart';
import 'features/customer/screens/customer_home_screen.dart';
import 'features/customer/screens/order_type_screen.dart';
import 'features/customer/screens/cart_screen.dart';
import 'features/customer/screens/item_detail_screen.dart';
import 'features/customer/screens/order_tracking_screen.dart' deferred as tracking;
import 'features/customer/screens/order_history_screen.dart';
import 'features/customer/screens/payment_return_screen.dart';
import 'features/customer/screens/profile_screen.dart';
import 'features/customer/screens/support_screen.dart' deferred as support;
import 'features/customer/screens/support_ticket_screen.dart' deferred as support_ticket;
import 'features/admin/admin_screens.dart' deferred as admin;
import 'features/driver/screens/driver_screen.dart' deferred as driver;
import 'shared/utils/hosts.dart';
import 'shared/utils/kitchen_redirect.dart';
import 'features/game/runner_game_screen.dart' deferred as game;
import 'features/game/demo_order.dart';
import 'features/legal/screens/legal_screen.dart';

final _rootKey = GlobalKey<NavigatorState>();
final _adminKey = GlobalKey<NavigatorState>();

// يُعيد تشغيل تقييم redirect عند تغيّر حالة تسجيل الدخول فعلياً، بدل إعادة
// بناء GoRouter بالكامل من الصفر في كل build — إعادة البناء كانت تصفّر مكدّس
// التنقّل بالكامل وتعيد المستخدم إلى الصفحة الرئيسية لدوره عند أي تغيّر طفيف
// وغير متعلّق بالتنقّل (كإعادة بناء المزوّد أثناء عملية غير مرتبطة إطلاقاً)
class _AuthRefreshNotifier extends ChangeNotifier {
  _AuthRefreshNotifier(Ref ref) {
    ref.listen<UserModel?>(authProvider, (_, __) => notifyListeners());
  }
}

final _routerProvider = Provider<GoRouter>((ref) {
  final refreshNotifier = _AuthRefreshNotifier(ref);
  ref.onDispose(refreshNotifier.dispose);
  var firstLocation = true;

  return GoRouter(
    navigatorKey: _rootKey,
    initialLocation: _getInitialRoute(ref.read(authProvider)),
    refreshListenable: refreshNotifier,
    redirect: (context, state) {
      final user = ref.read(authProvider);
      final loc = state.matchedLocation;
      final isFirst = firstLocation;
      firstLocation = false;
      final isStaffAuthRoute = loc == '/staff-login';
      final isAdminRoute = loc.startsWith('/admin');
      final isDriverRoute = loc.startsWith('/driver');
      // لا يوجد نظام تسجيل دخول للعملاء إطلاقاً — كل مسارات العميل متاحة
      // دائماً سواء زائراً أو بجلسة ضيف (تُنشأ تلقائياً فقط لحظة إرسال أول
      // طلب)؛ مفيدة أيضاً لأي موظف (أدمن/مندوب) يفتح رابط تتبع أو ملفه الشخصي
      final isSharedCustomerRoute = loc.startsWith('/home') ||
          loc.startsWith('/cart') ||
          loc.startsWith('/item') ||
          loc.startsWith('/track') ||
          loc.startsWith('/profile') ||
          loc.startsWith('/orders') ||
          loc.startsWith('/support') ||
          loc.startsWith('/game') ||
          loc == '/play' ||
          loc.startsWith('/legal') ||
          loc.startsWith('/payment-return') ||
          loc == '/order-type';

      // عناوين مستقلة (hosts.dart): مسارات الموظفين على عنوانهم، وعنوانهم لا يعرض
      // صفحات العميل إلا لموظف مسجّل (رابط تتبع مثلاً)
      if (hostsSeparated) {
        final staffArea = isStaffAuthRoute || isAdminRoute || isDriverRoute;
        if (!isStaffHost && staffArea) {
          goToStaffHost(state.uri.toString());
          return null;
        }
        if (isStaffHost && !staffArea && (user == null || user.role == UserRole.customer)) {
          return '/staff-login';
        }
        // والموظف المسجّل لا يرى صفحات العميل على عنوان الإدارة، عدا تتبع طلب برابطه
        if (isStaffHost && !staffArea && !loc.startsWith('/track')) {
          return user!.role == UserRole.driver ? '/driver' : '/admin';
        }
      }

      // فتح المنيو أو تحديثه يبدأ باختيار الاستلام أو التوصيل. السلة والتتبع والدفع تفتح
      // كما هي، واختيار العميل محفوظ لها (order_type_provider.dart)
      if (isFirst && loc == '/home' && (user == null || user.role == UserRole.customer)) {
        return '/order-type';
      }

      if (user == null) {
        if (isStaffAuthRoute || isSharedCustomerRoute) return null;
        if (isAdminRoute || isDriverRoute) return '/staff-login';
        return '/order-type';
      }

      // شاشة اختيار نوع الطلب للعملاء فقط — الأدمن والمندوب يُوجَّهان لصفحتهم
      if (loc == '/order-type' && user.role != UserRole.customer) {
        return _getHomeRoute(user.role);
      }

      // دور "مطبخ" لا مكان له داخل تطبيق فلاتر إطلاقاً — تحويل فوري خارجي
      // لنسخة kitchen-lite الخفيفة بغض النظر عن المسار الحالي
      if (user.role == UserRole.kitchen) {
        redirectToKitchenLite();
        return null;
      }

      // جلسة الضيف (دور "عميل" تُنشأ تلقائياً عند أول طلب) لا تمنع فتح شاشة
      // دخول الموظفين — كانت تُحوِّل رابط الإدارة /a/ لواجهة العميل في أي
      // متصفح سبق أن أُرسل منه طلب
      if (isStaffAuthRoute) {
        return user.role == UserRole.customer ? null : _getHomeRoute(user.role);
      }

      // Role-based redirect — كل دور يُحصر ضمن قسمه الخاص، إلا المسارات
      // المشتركة أعلاه
      if (user.role == UserRole.admin && !isAdminRoute && !isSharedCustomerRoute) {
        return '/admin';
      }
      // المدير المحدود لا يفتح بالرابط شاشة ليست من صلاحياته
      if (user.role == UserRole.admin && isAdminRoute) {
        final required = _permissionsForAdminRoute(loc);
        if (required != null && !required.any(user.hasPermission)) {
          for (final route in _adminRoutePermissions.entries) {
            if (user.hasPermission(route.value)) return route.key;
          }
          return '/home';
        }
      }
      if (user.role == UserRole.driver && !isDriverRoute && !isSharedCustomerRoute) {
        return '/driver';
      }

      return null;
    },
    routes: [
      // Auth
      GoRoute(
        path: '/staff-login',
        builder: (_, __) => const StaffLoginScreen(),
      ),

      // Customer
      // صفحات العميل داخل CustomerDesignScope: لغة تصميم المطعم (راجع k_design.dart)
      GoRoute(
        path: '/order-type',
        builder: (_, __) => const CustomerDesignScope(child: OrderTypeScreen()),
      ),
      GoRoute(
        path: '/home',
        builder: (_, __) => const CustomerDesignScope(child: CustomerHomeScreen()),
      ),
      GoRoute(
        path: '/cart',
        builder: (_, __) => const CustomerDesignScope(child: CartScreen()),
      ),
      GoRoute(
        path: '/item/:itemId',
        builder: (_, state) => CustomerDesignScope(
            child: ItemDetailScreen(itemId: state.pathParameters['itemId']!)),
      ),
      GoRoute(
        path: '/track/:orderId',
        // /track/demo: طلب وهمي في ذاكرة المتصفح لمعاينة التتبع واللعبة (demo_order.dart)
        builder: (_, state) => demoOrderScope(
          state.pathParameters['orderId']!,
          CustomerDesignScope(
            child: _DeferredPage(
              id: 'tracking',
              load: tracking.loadLibrary,
              builder: () => tracking.OrderTrackingScreen(orderId: state.pathParameters['orderId']!),
            ),
          ),
        ),
      ),
      GoRoute(
        path: '/orders',
        builder: (_, __) => const CustomerDesignScope(child: OrderHistoryScreen()),
      ),
      // العودة من صفحة دفع ميسر (web/pay.html)
      GoRoute(
        path: '/payment-return/:checkoutId',
        builder: (_, state) => CustomerDesignScope(
          child: PaymentReturnScreen(
            checkoutId: state.pathParameters['checkoutId']!,
            status: state.uri.queryParameters['status'],
            paymentId: state.uri.queryParameters['id'],
          ),
        ),
      ),
      GoRoute(
        path: '/profile',
        builder: (_, __) => const CustomerDesignScope(child: ProfileScreen()),
      ),
      GoRoute(
        path: '/support',
        builder: (_, __) => CustomerDesignScope(
          child: _DeferredPage(
            id: 'support',
            load: support.loadLibrary,
            builder: () => support.SupportScreen(),
          ),
        ),
      ),
      GoRoute(
        path: '/support/:ticketId',
        builder: (_, state) => CustomerDesignScope(
          child: _DeferredPage(
            id: 'support_ticket',
            load: support_ticket.loadLibrary,
            builder: () => support_ticket.SupportTicketScreen(ticketId: state.pathParameters['ticketId']!),
          ),
        ),
      ),
      // تجربة الأدمن للعبة الانتظار بملء الشاشة، خارج إطار الإدارة. الصلاحية من «/admin/settings»
      GoRoute(
        path: '/admin/settings/game',
        builder: (_, __) => _DeferredPage(
          id: 'game',
          load: game.loadLibrary,
          builder: () => game.RunnerGameScreen.demo(),
        ),
      ),
      // رابط مباشر للعبة لأي زائر، بلا طلب ولا تسجيل دخول
      GoRoute(
        path: '/play',
        builder: (_, __) => _DeferredPage(
          id: 'game',
          load: game.loadLibrary,
          builder: () => game.RunnerGameScreen.free(),
        ),
      ),
      GoRoute(
        path: '/game/:orderId',
        builder: (_, state) => demoOrderScope(
          state.pathParameters['orderId']!,
          _DeferredPage(
            id: 'game',
            load: game.loadLibrary,
            builder: () => game.RunnerGameScreen(orderId: state.pathParameters['orderId']!),
          ),
        ),
      ),
      GoRoute(
        path: '/legal/:docId',
        builder: (_, state) => CustomerDesignScope(child: LegalScreen(docId: state.pathParameters['docId']!)),
      ),

      // Admin - Shell route with sidebar
      ShellRoute(
        navigatorKey: _adminKey,
        builder: (_, __, child) => _adminPage(() => admin.AdminShell(child: child)),
        routes: [
          GoRoute(
            path: '/admin',
            builder: (_, __) => _adminPage(() => admin.AdminDashboard()),
          ),
          GoRoute(
            path: '/admin/more',
            builder: (_, __) => _adminPage(() => admin.AdminMoreScreen()),
          ),
          // «الإعدادات» و«إعدادات متقدمة» صارتا أقساماً في «المزيد»
          GoRoute(path: '/admin/advanced', redirect: (_, __) => '/admin/more'),
          GoRoute(
            path: '/admin/menu',
            builder: (_, __) => _adminPage(() => admin.MenuManagementScreen()),
          ),
          GoRoute(
            path: '/admin/orders',
            builder: (_, state) =>
                _adminPage(() => admin.AdminOrdersScreen(
                    // من الرئيسية، أو من زر تنبيه تيليجرام
                    openRefunds: state.extra == 'refunds' ||
                        state.uri.queryParameters['tab'] == 'refunds',
                    // طلب نشط ضُغط في الرئيسية يُفتح بتفاصيله
                    openOrderId: state.uri.queryParameters['order'])),
          ),
          GoRoute(
            path: '/admin/reports',
            builder: (_, __) => _adminPage(() => admin.AdminReportsScreen()),
          ),
          // المدفوعات: العمليات والمطابقة والتحويلات تبويبات في صفحة واحدة
          GoRoute(
            path: '/admin/finance',
            builder: (_, state) => _adminPage(() => admin.AdminFinanceScreen(
                initialTab: admin.financeTabFrom(state.uri.queryParameters['tab']))),
          ),
          GoRoute(
            path: '/admin/finance/report',
            builder: (_, __) => _adminPage(() => admin.AdminTransfersReportScreen()),
          ),
          // روابطها القديمة (ومنها تنبيهات تيليجرام وروابط الرئيسية)
          GoRoute(path: '/admin/transactions', redirect: (_, __) => '/admin/finance?tab=operations'),
          GoRoute(path: '/admin/reconciliation', redirect: (_, __) => '/admin/finance?tab=reconciliation'),
          GoRoute(path: '/admin/settlements', redirect: (_, __) => '/admin/finance?tab=transfers'),
          GoRoute(
            path: '/admin/telegram',
            builder: (_, __) => _adminPage(() => admin.AdminTelegramScreen()),
          ),
          // الأعضاء قسمان: الموظفون بصلاحياتهم، والعملاء
          GoRoute(
            path: '/admin/staff',
            builder: (_, __) => _adminPage(() => admin.AdminUsersScreen()),
          ),
          GoRoute(
            path: '/admin/customers',
            builder: (_, __) =>
                _adminPage(() => admin.AdminUsersScreen(section: admin.AdminUsersSection.customers)),
          ),
          GoRoute(path: '/admin/users', redirect: (_, __) => '/admin/staff'),
          GoRoute(path: '/admin/settings', redirect: (_, __) => '/admin/more'),
          GoRoute(
            path: '/admin/settings/restaurant',
            builder: (_, __) => _adminPage(() => admin.AdminRestaurantInfoScreen()),
          ),
          GoRoute(
            path: '/admin/settings/orders',
            builder: (_, __) => _adminPage(() => admin.AdminOrderSettingsScreen()),
          ),
          // التوصيل صفحة واحدة: نظام المناديب، وربط الشركة، والمناطق والرسوم
          GoRoute(
            path: '/admin/delivery',
            builder: (_, __) => _adminPage(() => admin.AdminDeliveryZonesScreen()),
          ),
          GoRoute(path: '/admin/settings/delivery', redirect: (_, __) => '/admin/delivery'),
          GoRoute(path: '/admin/delivery-zones', redirect: (_, __) => '/admin/delivery'),
          GoRoute(
            path: '/admin/working-hours',
            builder: (_, __) => _adminPage(() => admin.AdminWorkingHoursScreen()),
          ),
          GoRoute(
            path: '/admin/appearance',
            builder: (_, __) => _adminPage(() => admin.AdminAppearanceScreen()),
          ),
          GoRoute(
            path: '/admin/offers',
            builder: (_, __) => _adminPage(() => admin.AdminOffersScreen()),
          ),
          // روابط قديمة محفوظة عند بعض الموظفين
          GoRoute(path: '/admin/popup-ads', redirect: (_, __) => '/admin/offers'),
          GoRoute(path: '/admin/banners', redirect: (_, __) => '/admin/offers'),
          GoRoute(path: '/admin/drivers', redirect: (_, __) => '/admin/staff'),
          GoRoute(
            path: '/admin/splash',
            builder: (_, __) => _adminPage(() => admin.AdminSplashScreen()),
          ),
          GoRoute(
            path: '/admin/maintenance',
            builder: (_, __) => _adminPage(() => admin.AdminMaintenanceScreen()),
          ),
          // الاستيراد من شاشة القائمة، فيبقى «القائمة» مختاراً في الشريط
          GoRoute(
            path: '/admin/menu/import',
            builder: (_, __) => _adminPage(() => admin.AdminMenuImportScreen()),
          ),
          GoRoute(path: '/admin/import', redirect: (_, __) => '/admin/menu/import'),
          GoRoute(
            path: '/admin/support',
            builder: (_, __) => _adminPage(() => admin.AdminSupportScreen()),
          ),
          GoRoute(
            path: '/admin/support/:ticketId',
            builder: (_, state) =>
                _adminPage(() => admin.AdminSupportTicketScreen(ticketId: state.pathParameters['ticketId']!)),
          ),
          GoRoute(
            path: '/admin/legal',
            builder: (_, __) => _adminPage(() => admin.AdminLegalScreen()),
          ),
        ],
      ),

      // Driver
      GoRoute(
        path: '/driver',
        builder: (_, __) => _DeferredPage(id: 'driver', load: driver.loadLibrary, builder: () => driver.DriverScreen()),
      ),
    ],
    errorBuilder: (context, state) => Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.error_outline, size: 64, color: AppColors.error),
            const SizedBox(height: 16),
            Text('صفحة غير موجودة: ${state.error}'),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () => context.go('/home'),
              child: const Text('العودة'),
            ),
          ],
        ),
      ),
    ),
  );
});

// بترتيب القائمة الجانبية: أول شاشة مسموحة هي وجهة المدير عند منعه من شاشة أخرى
const Map<String, String> _adminRoutePermissions = {
  '/admin/orders': Perm.orders,
  '/admin/working-hours': Perm.workHours,
  '/admin/maintenance': Perm.workHours,
  '/admin/menu': Perm.menu,
  '/admin/import': Perm.menu,
  '/admin/offers': Perm.content,
  '/admin/splash': Perm.content,
  '/admin/appearance': Perm.appearance,
  '/admin/users': Perm.users,
  '/admin/staff': Perm.users,
  '/admin/customers': Perm.users,
  '/admin/delivery-zones': Perm.delivery,
  '/admin/reports': Perm.reports,
  '/admin/reconciliation': Perm.orders,
  '/admin/transactions': Perm.orders,
  '/admin/settlements': Perm.orders,
  '/admin/finance': Perm.orders,
  '/admin/telegram': Perm.settings,
  '/admin/support': Perm.support,
  '/admin/settings': Perm.settings,
  '/admin/legal': Perm.settings,
  '/admin': Perm.dashboard,
};

// صفحات تكفي لفتحها صلاحية من عدة، وكل قسم فيها يظهر لصاحب صلاحيته
const Map<String, List<String>> _adminRouteAnyPermissions = {
  '/admin/delivery': [Perm.delivery, Perm.settings],
};

/// الصلاحيات التي تكفي إحداها لفتح الشاشة، أو null لشاشة بلا شرط
List<String>? _permissionsForAdminRoute(String location) {
  // «المزيد» تعرض لكل مستخدم ما تسمح به صلاحياته فقط
  if (location == '/admin/more' || location == '/admin/advanced') return null;
  for (final route in _adminRouteAnyPermissions.entries) {
    if (location == route.key || location.startsWith('${route.key}/')) return route.value;
  }
  for (final route in _adminRoutePermissions.entries) {
    if (location == route.key || location.startsWith('${route.key}/')) return [route.value];
  }
  return null;
}

Widget _adminPage(Widget Function() builder) =>
    _DeferredPage(id: 'admin', load: admin.loadLibrary, builder: builder);

// يحمّل حزمة منفصلة عند أول فتح لها ثم يعرض الشاشة مباشرة في المرات التالية.
// فشل التحميل يعني غالباً انقطاع اتصال، أو أن الصفحة مفتوحة من قبل تحديث جديد،
// وإعادة تحميل الصفحة تعالج الحالتين.
class _DeferredPage extends StatefulWidget {
  final String id;
  final Future<void> Function() load;
  final Widget Function() builder;

  const _DeferredPage({required this.id, required this.load, required this.builder});

  static final Set<String> _loaded = {};

  @override
  State<_DeferredPage> createState() => _DeferredPageState();
}

class _DeferredPageState extends State<_DeferredPage> {
  Future<void>? _loading;

  @override
  void initState() {
    super.initState();
    if (!_DeferredPage._loaded.contains(widget.id)) {
      _loading = widget.load().then((_) => _DeferredPage._loaded.add(widget.id));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_DeferredPage._loaded.contains(widget.id)) return widget.builder();
    return FutureBuilder<void>(
      future: _loading,
      builder: (context, snapshot) {
        if (snapshot.hasError) {
          return Scaffold(
            body: Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text('تعذّر تحميل الصفحة'),
                  const SizedBox(height: 12),
                  ElevatedButton(
                    onPressed: reloadPage,
                    child: const Text('إعادة تحميل'),
                  ),
                ],
              ),
            ),
          );
        }
        if (snapshot.connectionState != ConnectionState.done) {
          return const Scaffold(body: Center(child: CircularProgressIndicator()));
        }
        return widget.builder();
      },
    );
  }
}

String _getInitialRoute(UserModel? user) {
  // الرابط الجذر "/" يُظهر دائماً واجهة العميل — الأدمن يُوجَّه لـ /admin
  // فقط بعد تسجيل الدخول عبر /staff-login، لا عند فتح الموقع مباشرة
  if (user?.role == UserRole.kitchen) {
    redirectToKitchenLite();
  }
  // عنوان الموظفين يبدأ من دخولهم
  if (isStaffHost && (user == null || user.role == UserRole.customer)) return '/staff-login';
  // العملاء وغير المسجّلين يبدؤون من شاشة اختيار نوع الطلب
  // بقية الأدوار يُوجَّهون بعدها من redirect إلى صفحتهم الخاصة
  if (user == null || user.role == UserRole.customer) return '/order-type';
  return '/home';
}

String _getHomeRoute(UserRole role) {
  switch (role) {
    case UserRole.admin:
      return '/admin';
    case UserRole.kitchen:
      return '/home'; // يُعاد توجيهه فعلياً عبر redirectToKitchenLite أعلاه
    case UserRole.driver:
      return '/driver';
    case UserRole.customer:
      return '/home';
  }
}

// إذا أبلغ المطبخ بنفاد أصناف من طلب العميل، يصله التنبيه أينما كان في التطبيق:
// تُفتح صفحة تتبع الطلب (وفيها نافذة القرار)، ويصله إشعار المتصفح إن سمح به
class _UnavailableItemsWatcher extends ConsumerStatefulWidget {
  final GoRouter router;
  final Widget child;
  const _UnavailableItemsWatcher({required this.router, required this.child});

  @override
  ConsumerState<_UnavailableItemsWatcher> createState() => _UnavailableItemsWatcherState();
}

class _UnavailableItemsWatcherState extends ConsumerState<_UnavailableItemsWatcher> {
  // الطلبات التي فُتحت لها الصفحة، حتى لا تُفتح مع كل تحديث للطلب
  final Set<String> _handled = {};

  void _check(List<OrderModel> orders) {
    if (ref.read(authProvider)?.role != UserRole.customer) return;
    for (final order in orders) {
      final waiting = order.unavailableItemIds.isNotEmpty &&
          order.status != OrderStatus.delivered &&
          order.status != OrderStatus.cancelled;
      if (!waiting) {
        _handled.remove(order.id);
        continue;
      }
      if (!_handled.add(order.id)) continue;
      final path = '/track/${order.id}';
      if (widget.router.routerDelegate.currentConfiguration.uri.path != path) {
        widget.router.go(path);
      }
      try {
        js.context.callMethod('showOrderReadyNotification', [
          'أصناف غير متوفرة في طلبك',
          'افتح طلبك #${order.orderNumberLabel} لتختار كيف نكمل',
        ]);
      } catch (_) {}
    }
  }

  @override
  Widget build(BuildContext context) {
    ref.listen<AsyncValue<List<OrderModel>>>(customerOrdersStreamProvider, (_, next) {
      final orders = next.valueOrNull;
      if (orders != null) _check(orders);
    });
    return widget.child;
  }
}

class MelzApp extends ConsumerWidget {
  const MelzApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final themeSettings = ref.watch(appThemeProvider);
    final router = ref.watch(_routerProvider);

    // يحدّث القيم الساكنة في AppColors من إعدادات الأدمن قبل أي رسم للواجهة
    AppColors.applyTheme(themeSettings);

    return MaterialApp.router(
      // مفتاح مرتبط بإعدادات المظهر فقط (وليس بالمصادقة أو التنقّل) — أي تغيير
      // من لوحة الأدمن يعيد بناء الشجرة البصرية فوراً حتى تنعكس الألوان/الخط
      // على كل الواجهات دفعة واحدة، لكن كائن GoRouter نفسه (routerConfig)
      // يبقى نفس الكائن المستقر عبر _routerProvider فلا يُفقَد مكدّس التنقّل
      key: ValueKey(themeSettings.toMap().toString()),
      title: AppStrings.appName,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.buildTheme(themeSettings),
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      routerConfig: router,
      builder: (context, child) {
        return Directionality(
          textDirection: TextDirection.rtl,
          child: _UnavailableItemsWatcher(router: router, child: child!),
        );
      },
    );
  }
}
