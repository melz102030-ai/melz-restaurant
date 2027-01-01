import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/models/order_model.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../core/services/settings_service.dart';
import '../../../shared/widgets/gradient_container.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../providers/admin_provider.dart';
import '../widgets/needs_action_section.dart';
import '../widgets/order_delivery_info.dart' show staffStatusLabel;

class AdminDashboard extends ConsumerWidget {
  const AdminDashboard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // بطاقات لوحة التحكم تعرض أرقام اليوم تحديداً — ملخص سريع لبداية يوم
    // العمل — لا أرقاماً تراكمية منذ أول يوم تشغيل كما كانت سابقاً (كانت
    // تُقرأ خطأً كملخص يومي رغم كونها إجمالياً منذ البداية)
    final todayStart = ref.watch(settingsProvider).currentBusinessDayStart;
    // to: null (بلا سقف علوي) بدل DateTime.now() — تمرير "الآن" بدقة الميكروثانية
    // كمفتاح لمزوّد FutureProvider.family كان يُنشئ نسخة جديدة تماماً من
    // المزوّد في كل إعادة بناء (أي تغيّر طفيف بالطلبات)، فيُعاد التحميل من
    // الصفر باستمرار ولا يستقر على نتيجة أبداً — بلا سقف، المفتاح يعتمد فقط
    // على بداية اليوم (ثابتة طوال اليوم)، ولا طلبات مستقبلية موجودة أصلاً
    // لتُستبعد بسقف علوي حقيقي
    final statsAsync =
        ref.watch(adminOrderStatsProvider((from: todayStart, to: null)));
    final settings = ref.watch(settingsProvider);
    final activeOrdersAsync = ref.watch(allOrdersProvider(null));

    return Scaffold(
      appBar: AppBar(
        title: const Text(AppStrings.dashboard),
        automaticallyImplyLeading: false,
        actions: [
          // Toggle open/closed
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: (settings.isOpen && !settings.maintenanceMode && !settings.isBusy ? AppColors.success : AppColors.error).withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  settings.maintenanceMode
                      ? 'وضع الصيانة'
                      : settings.kitchenOffline
                          ? 'المطبخ غير متصل'
                          : settings.isBusy
                              ? 'مشغول حتى ${settings.openTimeLabel}'
                              : settings.isOpen ? AppStrings.isOpen : AppStrings.isClosed,
                  style: TextStyle(
                    color: settings.isOpen && !settings.maintenanceMode && !settings.isBusy ? AppColors.success : AppColors.error,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              const SizedBox(width: 4),
              Switch(
                value: settings.isOpen,
                onChanged: (v) => SettingsService.toggleRestaurantOpen(v).catchError((Object e) {
                  if (context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
                      content: Text(e.toString().replaceAll('Exception: ', '')),
                      backgroundColor: AppColors.error,
                    ));
                  }
                }),
              ),
              const SizedBox(width: 8),
            ],
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(adminOrderStatsProvider);
        },
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'اليوم',
                style: TextStyle(
                  color: AppColors.textSecondary,
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 10),

              statsAsync.when(
                data: (stats) => _TodayPanel(
                  totalOrders: stats['totalOrders'] as int,
                  revenue: stats['totalRevenue'] as double,
                  completed: stats['completedOrders'] as int,
                  cancelled: stats['cancelledOrders'] as int,
                ),
                loading: () => const LoadingWidget(),
                error: (_, __) => const SizedBox.shrink(),
              ),

              const SizedBox(height: 24),

              const NeedsActionSection(),

              // Active orders
              Row(
                children: [
                  Text(
                    'الطلبات النشطة',
                    style: TextStyle(
                      color: AppColors.textPrimary,
                      fontWeight: FontWeight.bold,
                      fontSize: 18,
                    ),
                  ),
                  const Spacer(),
                  TextButton(
                    onPressed: () => context.go('/admin/orders'),
                    child: const Text('عرض الكل'),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              activeOrdersAsync.when(
                data: (orders) {
                  final active = orders.where((o) =>
                    o.status != OrderStatus.delivered &&
                    o.status != OrderStatus.cancelled
                  ).take(5).toList();

                  if (active.isEmpty) {
                    return GlassMorphCard(
                      child: Center(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Text(
                            'لا توجد طلبات نشطة حالياً',
                            style: TextStyle(color: AppColors.textHint),
                          ),
                        ),
                      ),
                    );
                  }
                  return Material(
                    color: AppColors.cardBackground,
                    clipBehavior: Clip.antiAlias,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                      side: BorderSide(color: AppColors.textPrimary.withValues(alpha: 0.07)),
                    ),
                    child: Column(
                      children: [
                        for (var i = 0; i < active.length; i++) ...[
                          if (i > 0)
                            Divider(height: 1, color: AppColors.textPrimary.withValues(alpha: 0.07)),
                          _ActiveOrderRow(order: active[i]),
                        ],
                      ],
                    ),
                  );
                },
                loading: () => const LoadingWidget(),
                error: (_, __) => const SizedBox.shrink(),
              ),

              const SizedBox(height: 32),
            ],
          ),
        ),
      ),
    );
  }
}

// أرقام اليوم في شريط واحد مختصر بخطوط فاصلة رفيعة
class _TodayPanel extends StatelessWidget {
  final int totalOrders;
  final double revenue;
  final int completed;
  final int cancelled;

  const _TodayPanel({
    required this.totalOrders,
    required this.revenue,
    required this.completed,
    required this.cancelled,
  });

  @override
  Widget build(BuildContext context) {
    final line = AppColors.textPrimary.withValues(alpha: 0.07);
    final number = NumberFormat('#,##0', 'en');
    Widget divider() => VerticalDivider(width: 1, thickness: 1, indent: 10, endIndent: 10, color: line);
    return Container(
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: line),
      ),
      child: IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(flex: 3, child: _Metric(label: 'الطلبات', value: number.format(totalOrders))),
            divider(),
            Expanded(
              flex: 4,
              child: _Metric(
                label: 'الإيرادات',
                value: number.format(revenue.round()),
                unit: AppStrings.sar,
              ),
            ),
            divider(),
            Expanded(flex: 3, child: _Metric(label: 'مكتملة', value: number.format(completed), dot: AppColors.success)),
            divider(),
            Expanded(flex: 3, child: _Metric(label: 'ملغاة', value: number.format(cancelled), dot: AppColors.error)),
          ],
        ),
      ),
    );
  }
}

class _Metric extends StatelessWidget {
  final String label;
  final String value;
  final String? unit;
  final Color? dot;

  const _Metric({required this.label, required this.value, this.unit, this.dot});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 10),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Flexible(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    value,
                    style: TextStyle(
                      color: AppColors.textPrimary,
                      fontSize: 17,
                      fontWeight: FontWeight.w700,
                      height: 1.1,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                ),
              ),
              if (unit != null) ...[
                const SizedBox(width: 3),
                Text(unit!, style: TextStyle(color: AppColors.textHint, fontSize: 10.5)),
              ],
            ],
          ),
          const SizedBox(height: 3),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (dot != null) ...[
                Container(
                  width: 6,
                  height: 6,
                  decoration: BoxDecoration(color: dot, shape: BoxShape.circle),
                ),
                const SizedBox(width: 4),
              ],
              Text(label, style: TextStyle(color: AppColors.textSecondary, fontSize: 11)),
            ],
          ),
        ],
      ),
    );
  }
}

// سطر لكل طلب نشط، يفتح الطلب بتفاصيله
class _ActiveOrderRow extends StatelessWidget {
  final OrderModel order;
  const _ActiveOrderRow({required this.order});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: () => context.go('/admin/orders?order=${order.id}'),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
        child: Row(
          children: [
            Text('#${order.orderNumberLabel}',
                style: TextStyle(
                    color: AppColors.textPrimary, fontWeight: FontWeight.w700, fontSize: 13.5)),
            const SizedBox(width: 10),
            Expanded(
              child: Text(order.customerName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
            ),
            const SizedBox(width: 8),
            Text('${order.total.toStringAsFixed(2)} ${AppStrings.sar}',
                style: TextStyle(color: AppColors.textPrimary, fontSize: 12.5)),
            const SizedBox(width: 10),
            Text(staffStatusLabel(order.status),
                style: TextStyle(
                    color: order.status.color, fontSize: 11.5, fontWeight: FontWeight.w700)),
          ],
        ),
      ),
    );
  }
}
