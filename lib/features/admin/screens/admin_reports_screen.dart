import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:fl_chart/fl_chart.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/models/closing_report.dart';
import '../../../shared/widgets/gradient_container.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../providers/admin_provider.dart';
import '../../../core/providers/settings_provider.dart';

enum _ReportRange { today, week, month, allTime }

class AdminReportsScreen extends ConsumerStatefulWidget {
  const AdminReportsScreen({super.key});

  @override
  ConsumerState<AdminReportsScreen> createState() => _AdminReportsScreenState();
}

class _AdminReportsScreenState extends ConsumerState<AdminReportsScreen> {
  _ReportRange _range = _ReportRange.week;

  // "to" دائماً null (بلا سقف علوي) عمداً، بدل DateTime.now() — استخدام وقت
  // اللحظة الحالية كجزء من مفتاح مزوّد FutureProvider.family كان يُنشئ نسخة
  // جديدة من المزوّد مع كل إعادة بناء (حتى بفارق ميكروثانية واحدة)، فتبقى
  // الصفحة عالقة على "جارٍ التحميل" للأبد لأن النتيجة السابقة تُستبدَل قبل
  // ظهورها. بلا سقف علوي، المفتاح يعتمد فقط على "from" (تاريخ فقط، ثابت
  // طوال اليوم)، وهذا يكافئ "حتى الآن" تماماً لأنه لا طلبات مستقبلية أصلاً
  ({DateTime? from, DateTime? to}) get _dateRange {
    final todayStart = ref.watch(settingsProvider).currentBusinessDayStart;
    switch (_range) {
      case _ReportRange.today:
        return (from: todayStart, to: null);
      case _ReportRange.week:
        return (from: todayStart.subtract(const Duration(days: 7)), to: null);
      case _ReportRange.month:
        return (from: todayStart.subtract(const Duration(days: 30)), to: null);
      case _ReportRange.allTime:
        return (from: null, to: null);
    }
  }


  String _labelFor(_ReportRange r) {
    switch (r) {
      case _ReportRange.today:
        return 'اليوم';
      case _ReportRange.week:
        return 'آخر 7 أيام';
      case _ReportRange.month:
        return 'آخر 30 يوماً';
      case _ReportRange.allTime:
        return 'كل الوقت';
    }
  }

  @override
  Widget build(BuildContext context) {
    final statsAsync = ref.watch(adminOrderStatsProvider(_dateRange));
    final dailyAsync = ref.watch(dailyStatsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text(AppStrings.reportsAnalytics),
        automaticallyImplyLeading: false,
        actions: [
          IconButton(
            onPressed: () {
              ref.invalidate(adminOrderStatsProvider);
              ref.invalidate(dailyStatsProvider);
              ref.invalidate(closingReportProvider);
            },
            icon: Icon(Icons.refresh),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(adminOrderStatsProvider);
          ref.invalidate(dailyStatsProvider);
          ref.invalidate(closingReportProvider);
        },
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const _ClosingReportCard(),
              const SizedBox(height: 16),
              _RangeSelector(
                labels: [for (final r in _ReportRange.values) _labelFor(r)],
                selected: _range.index,
                onSelect: (i) => setState(() => _range = _ReportRange.values[i]),
              ),
              const SizedBox(height: 10),
              statsAsync.when(
                data: (stats) => _SummaryPanel(
                  total: stats['totalOrders'] as int,
                  completed: stats['completedOrders'] as int,
                  cancelled: stats['cancelledOrders'] as int,
                  revenue: stats['totalRevenue'] as double,
                  sales: stats['salesTotal'] as double,
                  deliveryFees: stats['deliveryFees'] as double,
                ),
                loading: () => const LoadingWidget(),
                error: (_, __) => const SizedBox.shrink(),
              ),

              const SizedBox(height: 24),

              // Revenue chart
              dailyAsync.when(
                data: (data) => Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'الإيرادات اليومية',
                      style: TextStyle(
                        color: AppColors.textPrimary,
                        fontWeight: FontWeight.bold,
                        fontSize: 15,
                      ),
                    ),
                    const SizedBox(height: 12),
                    GlassMorphCard(
                      child: SizedBox(
                        height: 170,
                        child: LineChart(
                          LineChartData(
                            minY: 0,
                            gridData: FlGridData(
                              show: true,
                              getDrawingHorizontalLine: (_) => FlLine(
                                color: AppColors.surfaceLight,
                                strokeWidth: 1,
                              ),
                              drawVerticalLine: false,
                            ),
                            titlesData: FlTitlesData(
                              show: true,
                              bottomTitles: AxisTitles(
                                sideTitles: SideTitles(
                                  showTitles: true,
                                  interval: 1,
                                  getTitlesWidget: (v, _) {
                                    final idx = v.toInt();
                                    if (idx < 0 || idx >= data.length) {
                                      return const SizedBox();
                                    }
                                    final date = data[idx]['date'] as String;
                                    final parts = date.split('-');
                                    return Text(
                                      '${parts[2]}/${parts[1]}',
                                      style: TextStyle(
                                        color: AppColors.textHint,
                                        fontSize: 9,
                                      ),
                                    );
                                  },
                                ),
                              ),
                              leftTitles: const AxisTitles(
                                sideTitles: SideTitles(showTitles: false),
                              ),
                              topTitles: const AxisTitles(
                                sideTitles: SideTitles(showTitles: false),
                              ),
                              rightTitles: const AxisTitles(
                                sideTitles: SideTitles(showTitles: false),
                              ),
                            ),
                            borderData: FlBorderData(show: false),
                            lineBarsData: [
                              LineChartBarData(
                                spots: data.asMap().entries.map((e) {
                                  return FlSpot(
                                    e.key.toDouble(),
                                    (e.value['revenue'] as double),
                                  );
                                }).toList(),
                                isCurved: true,
                                gradient: AppColors.primaryGradient,
                                barWidth: 3,
                                isStrokeCapRound: true,
                                dotData: const FlDotData(show: true),
                                belowBarData: BarAreaData(
                                  show: true,
                                  gradient: LinearGradient(
                                    colors: [
                                      AppColors.purple.withOpacity(0.3),
                                      AppColors.purple.withOpacity(0.0),
                                    ],
                                    begin: Alignment.topCenter,
                                    end: Alignment.bottomCenter,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),

                    const SizedBox(height: 20),

                    Text(
                      'عدد الطلبات اليومي',
                      style: TextStyle(
                        color: AppColors.textPrimary,
                        fontWeight: FontWeight.bold,
                        fontSize: 15,
                      ),
                    ),
                    const SizedBox(height: 12),
                    GlassMorphCard(
                      child: SizedBox(
                        height: 150,
                        child: BarChart(
                          BarChartData(
                            alignment: BarChartAlignment.spaceAround,
                            barTouchData: BarTouchData(
                              touchTooltipData: BarTouchTooltipData(
                                getTooltipColor: (_) => AppColors.surface,
                                getTooltipItem: (group, _, rod, __) {
                                  return BarTooltipItem(
                                    '${rod.toY.toInt()} طلب',
                                    TextStyle(color: AppColors.manjawi),
                                  );
                                },
                              ),
                            ),
                            titlesData: FlTitlesData(
                              show: true,
                              bottomTitles: AxisTitles(
                                sideTitles: SideTitles(
                                  showTitles: true,
                                  getTitlesWidget: (v, _) {
                                    final idx = v.toInt();
                                    if (idx < 0 || idx >= data.length) return const SizedBox();
                                    final date = data[idx]['date'] as String;
                                    final parts = date.split('-');
                                    return Text(
                                      '${parts[2]}/${parts[1]}',
                                      style: TextStyle(
                                        color: AppColors.textHint,
                                        fontSize: 9,
                                      ),
                                    );
                                  },
                                ),
                              ),
                              leftTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                              topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                              rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                            ),
                            gridData: const FlGridData(show: false),
                            borderData: FlBorderData(show: false),
                            barGroups: data.asMap().entries.map((e) {
                              return BarChartGroupData(
                                x: e.key,
                                barRods: [
                                  BarChartRodData(
                                    toY: (e.value['orders'] as int).toDouble(),
                                    gradient: LinearGradient(
                                      colors: [AppColors.manjawiDark, AppColors.manjawiLight],
                                      begin: Alignment.bottomCenter,
                                      end: Alignment.topCenter,
                                    ),
                                    width: 20,
                                    borderRadius: const BorderRadius.vertical(
                                      top: Radius.circular(6),
                                    ),
                                  ),
                                ],
                              );
                            }).toList(),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
                loading: () => const LoadingWidget(),
                error: (_, __) => const SizedBox.shrink(),
              ),

              const SizedBox(height: 24),

              // Top items
              statsAsync.when(
                data: (stats) {
                  final topItems = stats['topItems'] as List;
                  if (topItems.isEmpty) return const SizedBox.shrink();
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'الأكثر مبيعاً',
                        style: TextStyle(
                          color: AppColors.textPrimary,
                          fontWeight: FontWeight.bold,
                          fontSize: 15,
                        ),
                      ),
                      const SizedBox(height: 12),
                      GlassMorphCard(
                        child: Column(
                          children: topItems.asMap().entries.map((e) {
                            final rank = e.key + 1;
                            final item = e.value as Map;
                            final count = item['count'] as int;
                            final maxCount = (topItems.first as Map)['count'] as int;

                            return Padding(
                              padding: const EdgeInsets.symmetric(vertical: 8),
                              child: Row(
                                children: [
                                  Text(
                                    '#$rank',
                                    style: TextStyle(
                                      color: rank == 1
                                          ? const Color(0xFFFFD700)
                                          : AppColors.textHint,
                                      fontWeight: FontWeight.bold,
                                      fontSize: 13,
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          item['name'] as String,
                                          style: TextStyle(
                                            color: AppColors.textPrimary,
                                            fontSize: 13,
                                          ),
                                        ),
                                        const SizedBox(height: 4),
                                        ClipRRect(
                                          borderRadius: BorderRadius.circular(4),
                                          child: LinearProgressIndicator(
                                            value: maxCount == 0 ? 0 : count / maxCount,
                                            backgroundColor: AppColors.surfaceLight,
                                            valueColor: AlwaysStoppedAnimation(
                                              rank == 1
                                                  ? const Color(0xFFFFD700)
                                                  : AppColors.purple,
                                            ),
                                            minHeight: 6,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Text(
                                    '$count',
                                    style: TextStyle(
                                      color: AppColors.purple,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ],
                              ),
                            );
                          }).toList(),
                        ),
                      ),
                    ],
                  );
                },
                loading: () => const SizedBox.shrink(),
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

// تقرير إغلاق يوم العمل حسب طريقة الدفع، مع التنقل بين الأيام السابقة
class _ClosingReportCard extends ConsumerStatefulWidget {
  const _ClosingReportCard();

  @override
  ConsumerState<_ClosingReportCard> createState() => _ClosingReportCardState();
}

class _ClosingReportCardState extends ConsumerState<_ClosingReportCard> {
  int _daysAgo = 0;

  @override
  Widget build(BuildContext context) {
    final settings = ref.watch(settingsProvider);
    final dayStart = settings.currentBusinessDayStart.subtract(Duration(days: _daysAgo));
    final reportAsync = ref.watch(closingReportProvider(dayStart));

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.surfaceLight),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Icon(Icons.point_of_sale, color: AppColors.purple, size: 20),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'إغلاق اليوم',
                  style: TextStyle(
                      color: AppColors.textPrimary, fontWeight: FontWeight.bold, fontSize: 16),
                ),
              ),
              IconButton(
                tooltip: 'اليوم السابق',
                onPressed: () => setState(() => _daysAgo++),
                icon: const Icon(Icons.chevron_right),
              ),
              Text(
                _daysAgo == 0 ? 'اليوم' : settings.businessDayKeyOf(dayStart),
                style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
              ),
              IconButton(
                tooltip: 'اليوم التالي',
                onPressed: _daysAgo == 0 ? null : () => setState(() => _daysAgo--),
                icon: const Icon(Icons.chevron_left),
              ),
            ],
          ),
          const SizedBox(height: 6),
          reportAsync.when(
            data: _content,
            loading: () => const Padding(
              padding: EdgeInsets.all(20),
              child: Center(child: CircularProgressIndicator()),
            ),
            error: (e, _) => Text('تعذّر تحميل التقرير: $e',
                style: TextStyle(color: AppColors.error, fontSize: 13)),
          ),
        ],
      ),
    );
  }

  Widget _content(ClosingReport r) {
    if (r.totalOrders == 0) {
      return Padding(
        padding: const EdgeInsets.all(16),
        child: Center(
          child: Text('لا توجد طلبات في هذا اليوم',
              style: TextStyle(color: AppColors.textHint, fontSize: 13)),
        ),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _ClosingRow(
          label: 'النقد المفترض في الدرج',
          count: r.cashCount,
          amount: r.cashTotal,
          emphasized: true,
        ),
        _ClosingRow(
          label: 'تحويلات بنكية مؤكدة',
          count: r.transferConfirmedCount,
          amount: r.transferConfirmedTotal,
        ),
        if (r.transferPendingCount > 0)
          _ClosingRow(
            label: 'تحويلات تنتظر المراجعة',
            count: r.transferPendingCount,
            amount: r.transferPendingTotal,
            color: AppColors.warning,
          ),
        if (r.electronicCount > 0)
          _ClosingRow(
            label: 'مدفوع إلكترونياً',
            count: r.electronicCount,
            amount: r.electronicTotal,
          ),
        Divider(color: AppColors.surfaceLight),
        _ClosingRow(label: 'طلبات مكتملة', count: r.deliveredCount, amount: r.deliveredTotal),
        _ClosingRow(
          label: 'طلبات ملغاة',
          count: r.cancelledCount,
          amount: r.cancelledTotal,
          color: r.cancelledCount > 0 ? AppColors.error : null,
        ),
        if (r.refundDueCount > 0)
          _ClosingRow(
            label: 'مبالغ يجب استرجاعها',
            count: r.refundDueCount,
            amount: r.refundDueTotal,
            color: AppColors.warning,
          ),
        if (r.refundedCount > 0)
          _ClosingRow(
            label: 'مبالغ مسترجعة',
            count: r.refundedCount,
            amount: r.refundedTotal,
          ),
        if (r.openCount > 0) ...[
          _ClosingRow(
            label: 'طلبات لم تكتمل بعد',
            count: r.openCount,
            amount: r.openTotal,
            color: AppColors.warning,
          ),
        ],
      ],
    );
  }
}

class _ClosingRow extends StatelessWidget {
  final String label;
  final int count;
  final double amount;
  final bool emphasized;
  final Color? color;

  const _ClosingRow({
    required this.label,
    required this.count,
    required this.amount,
    this.emphasized = false,
    this.color,
  });

  @override
  Widget build(BuildContext context) {
    final textColor = color ?? AppColors.textPrimary;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        children: [
          Expanded(
            child: Text(
              label,
              style: TextStyle(
                color: textColor,
                fontSize: emphasized ? 15 : 14,
                fontWeight: emphasized ? FontWeight.bold : FontWeight.normal,
              ),
            ),
          ),
          Text('$count طلب', style: TextStyle(color: AppColors.textHint, fontSize: 12)),
          const SizedBox(width: 12),
          Text(
            '${amount.toStringAsFixed(2)} ${AppStrings.sar}',
            style: TextStyle(
              color: textColor,
              fontSize: emphasized ? 15 : 14,
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }
}

// اختيار الفترة: شريط واحد هادئ، والمختار بخلفية بيضاء ونص بنفسجي
class _RangeSelector extends StatelessWidget {
  final List<String> labels;
  final int selected;
  final ValueChanged<int> onSelect;
  const _RangeSelector({required this.labels, required this.selected, required this.onSelect});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: AppColors.textPrimary.withValues(alpha: 0.05),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        children: [
          for (var i = 0; i < labels.length; i++)
            Expanded(
              child: GestureDetector(
                onTap: () => onSelect(i),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 150),
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  decoration: BoxDecoration(
                    color: i == selected ? AppColors.cardBackground : Colors.transparent,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    labels[i],
                    style: TextStyle(
                      color: i == selected ? AppColors.purple : AppColors.textSecondary,
                      fontSize: 12.5,
                      fontWeight: i == selected ? FontWeight.w700 : FontWeight.w500,
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

// ملخص الفترة في لوحة واحدة: الأرقام الأربعة، وتحتها تفصيل الإيرادات بسطر صغير
class _SummaryPanel extends StatelessWidget {
  final int total;
  final int completed;
  final int cancelled;
  final double revenue;
  final double sales;
  final double deliveryFees;

  const _SummaryPanel({
    required this.total,
    required this.completed,
    required this.cancelled,
    required this.revenue,
    required this.sales,
    required this.deliveryFees,
  });

  @override
  Widget build(BuildContext context) {
    final line = AppColors.textPrimary.withValues(alpha: 0.07);
    final rate = total == 0 ? 0 : (completed * 100 / total).round();
    Widget divider() =>
        VerticalDivider(width: 1, thickness: 1, indent: 10, endIndent: 10, color: line);
    Widget metric(String label, String value, {String? unit, Color? dot}) => Padding(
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
                      child: Text(value,
                          style: TextStyle(
                              color: AppColors.textPrimary,
                              fontSize: 17,
                              fontWeight: FontWeight.w700,
                              fontFeatures: const [FontFeature.tabularFigures()])),
                    ),
                  ),
                  if (unit != null) ...[
                    const SizedBox(width: 3),
                    Text(unit, style: TextStyle(color: AppColors.textHint, fontSize: 10.5)),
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
                        decoration: BoxDecoration(color: dot, shape: BoxShape.circle)),
                    const SizedBox(width: 4),
                  ],
                  Text(label, style: TextStyle(color: AppColors.textSecondary, fontSize: 11)),
                ],
              ),
            ],
          ),
        );
    return Container(
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: line),
      ),
      child: Column(
        children: [
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(flex: 3, child: metric('الطلبات', '$total')),
                divider(),
                Expanded(
                    flex: 4,
                    child: metric('الإيرادات', revenue.toStringAsFixed(0), unit: AppStrings.sar)),
                divider(),
                Expanded(
                    flex: 3,
                    child: metric('مكتملة $rate%', '$completed', dot: AppColors.success)),
                divider(),
                Expanded(flex: 3, child: metric('ملغاة', '$cancelled', dot: AppColors.error)),
              ],
            ),
          ),
          Divider(height: 1, thickness: 1, color: line),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text('الأصناف ${sales.toStringAsFixed(2)}',
                    style: TextStyle(color: AppColors.textSecondary, fontSize: 11.5)),
                Text('  ·  ', style: TextStyle(color: AppColors.textHint, fontSize: 11.5)),
                Text('التوصيل ${deliveryFees.toStringAsFixed(2)} ${AppStrings.sar}',
                    style: TextStyle(color: AppColors.textSecondary, fontSize: 11.5)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
