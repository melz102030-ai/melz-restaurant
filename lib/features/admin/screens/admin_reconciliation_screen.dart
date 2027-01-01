import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart' hide TextDirection;

import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/models/reconciliation.dart';
import '../../../core/services/order_service.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../providers/admin_provider.dart';
import '../widgets/tab_actions_bar.dart';

/// مطابقة الطلبات الإلكترونية بدفعات ميسر، يوماً بيوم. تكشف الفرق ولا تغيّر شيئاً
class AdminReconciliationScreen extends ConsumerStatefulWidget {
  const AdminReconciliationScreen({super.key});

  @override
  ConsumerState<AdminReconciliationScreen> createState() => _AdminReconciliationScreenState();
}

class _AdminReconciliationScreenState extends ConsumerState<AdminReconciliationScreen> {
  // اليوم الجاري العمل عليه، فلا تُضغط مطابقتان معاً
  String? _busyDay;

  Future<void> _call(String day, Future<void> Function() action) async {
    if (_busyDay != null) return;
    setState(() => _busyDay = day);
    final messenger = ScaffoldMessenger.of(context);
    try {
      await action();
    } on OrderRejectedException catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(e.message), backgroundColor: AppColors.error));
    } catch (e) {
      debugPrint('reconciliation-failed: $e');
      messenger.showSnackBar(const SnackBar(
          content: Text('تعذّرت المطابقة، حاول بعد قليل'), backgroundColor: AppColors.error));
    } finally {
      if (mounted) setState(() => _busyDay = null);
    }
  }

  void _run(String day) => _call(day, () => OrderService.reconcileDay(day));

  Future<void> _pickDay() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: now,
      firstDate: now.subtract(const Duration(days: 60)),
      lastDate: now,
    );
    if (picked != null && mounted) _run(DateFormat('yyyy-MM-dd', 'en').format(picked));
  }

  @override
  Widget build(BuildContext context) {
    final today = riyadhDay(DateTime.now());
    // تبويب «المطابقة» في صفحة المدفوعات (admin_finance_screen.dart)
    return Column(children: [
      TabActionsBar(
        actions: [
          IconButton(
            tooltip: 'يوم آخر',
            onPressed: _busyDay == null ? _pickDay : null,
            icon: const Icon(Icons.calendar_month_outlined),
          ),
          Padding(
            padding: const EdgeInsetsDirectional.only(end: 12),
            child: FilledButton(
              onPressed: _busyDay == null ? () => _run(today) : null,
              style: FilledButton.styleFrom(visualDensity: VisualDensity.compact),
              child: _busyDay == today
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Text('طابق الآن'),
            ),
          ),
        ],
      ),
      Expanded(
        child: ref.watch(reconciliationsProvider).when(
            loading: () => const LoadingWidget(),
            error: (_, __) =>
                const EmptyState(message: 'تعذّر تحميل المطابقات', icon: Icons.error_outline),
            data: (days) => days.isEmpty
                ? const EmptyState(message: 'لا مطابقات بعد', icon: Icons.fact_check_outlined)
                : ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: days.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 12),
                    itemBuilder: (_, i) => ReconciliationCard(
                      data: days[i],
                      isToday: days[i].day == today,
                      busy: _busyDay == days[i].day,
                      onRun: () => _run(days[i].day),
                      onReview: () =>
                          _call(days[i].day, () => OrderService.reviewReconciliation(days[i].day)),
                    ),
                  ),
            ),
      ),
    ]);
  }
}

String _money(double v) => '${v.toStringAsFixed(2)} ${AppStrings.sar}';

class ReconciliationCard extends StatelessWidget {
  final Reconciliation data;
  final bool isToday;
  final bool busy;
  final VoidCallback onRun;
  final VoidCallback onReview;

  const ReconciliationCard({
    super.key,
    required this.data,
    required this.isToday,
    required this.busy,
    required this.onRun,
    required this.onReview,
  });

  @override
  Widget build(BuildContext context) {
    final failed = data.status == ReconciliationStatus.failed;
    final (label, color) = switch (data.status) {
      ReconciliationStatus.ok => ('مطابق', AppColors.success),
      ReconciliationStatus.diff when data.reviewedAt != null => (
          'تمت المراجعة',
          AppColors.textSecondary
        ),
      ReconciliationStatus.diff => (
          data.diffsCount == 1 ? 'فرق واحد' : 'الفروقات: ${data.diffsCount}',
          AppColors.error
        ),
      ReconciliationStatus.partial => ('فحص ناقص', AppColors.warning),
      ReconciliationStatus.failed => ('لم تكتمل', AppColors.warning),
    };
    final hint = TextStyle(color: AppColors.textSecondary, fontSize: 12.5);

    return Container(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.black.withValues(alpha: 0.06)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Text(
                isToday ? 'اليوم' : data.day,
                style: TextStyle(
                    color: AppColors.textPrimary, fontWeight: FontWeight.w700, fontSize: 15),
              ),
              const SizedBox(width: 10),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(label,
                    style: TextStyle(color: color, fontWeight: FontWeight.w700, fontSize: 12)),
              ),
              const Spacer(),
              if (data.ranAt != null)
                Text(DateFormat('h:mm a', 'ar').format(data.ranAt!), style: hint),
              IconButton(
                tooltip: 'إعادة المطابقة',
                onPressed: busy ? null : onRun,
                icon: busy
                    ? const SizedBox(
                        width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                    : Icon(Icons.refresh, size: 20, color: AppColors.textSecondary),
              ),
            ],
          ),
          if (failed)
            Text('تعذّر الوصول لميسر', style: hint)
          else ...[
            const SizedBox(height: 4),
            _TotalsRow(
                title: 'طلباتنا',
                count: data.ordersCount,
                paid: data.ordersPaid,
                returned: data.ordersReturned),
            const SizedBox(height: 6),
            _TotalsRow(
                title: 'ميسر',
                count: data.paymentsCount,
                paid: data.paymentsPaid,
                returned: data.paymentsReturned),
          ],
          if (data.diffs.isNotEmpty) ...[
            const SizedBox(height: 12),
            for (final d in data.diffs) _DiffRow(diff: d),
            if (data.diffsCount > data.diffs.length)
              Text('يظهر أول ${data.diffs.length} من ${data.diffsCount}', style: hint),
          ],
          if (data.needsReview)
            Align(
              alignment: AlignmentDirectional.centerEnd,
              child: TextButton(onPressed: busy ? null : onReview, child: const Text('تمت المراجعة')),
            ),
        ],
      ),
    );
  }
}

class _TotalsRow extends StatelessWidget {
  final String title;
  final int count;
  final double paid;
  final double returned;

  const _TotalsRow({
    required this.title,
    required this.count,
    required this.paid,
    required this.returned,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        SizedBox(
          width: 64,
          child: Text(title, style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
        ),
        Expanded(
          child: Wrap(
            spacing: 14,
            children: [
              Text('$count', style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
              Text(_money(paid),
                  style: TextStyle(
                      color: AppColors.textPrimary, fontSize: 13, fontWeight: FontWeight.w600)),
              if (returned > 0)
                Text('مسترجع ${_money(returned)}',
                    style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
            ],
          ),
        ),
      ],
    );
  }
}

class _DiffRow extends StatelessWidget {
  final ReconciliationDiff diff;
  const _DiffRow({required this.diff});

  @override
  Widget build(BuildContext context) {
    final small = TextStyle(color: AppColors.textSecondary, fontSize: 12.5);
    final number = diff.orderNumber;
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: AppColors.error.withValues(alpha: 0.05),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            number == null ? diff.label : '${diff.label} · طلب #$number',
            style: TextStyle(
                color: AppColors.textPrimary, fontWeight: FontWeight.w600, fontSize: 13.5),
          ),
          const SizedBox(height: 4),
          Wrap(
            spacing: 14,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              if (diff.ours != null) Text('عندنا ${_money(diff.ours!)}', style: small),
              if (diff.moyasar != null) Text('في ميسر ${_money(diff.moyasar!)}', style: small),
              if (diff.reference != null)
                InkWell(
                  onTap: () {
                    Clipboard.setData(ClipboardData(text: diff.reference!));
                    ScaffoldMessenger.of(context)
                        .showSnackBar(const SnackBar(content: Text('نُسخ مرجع ميسر')));
                  },
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(diff.reference!, textDirection: TextDirection.ltr, style: small),
                      const SizedBox(width: 4),
                      Icon(Icons.copy_rounded, size: 13, color: AppColors.textSecondary),
                    ],
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
