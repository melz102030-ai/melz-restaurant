import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/config/tenant.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_permissions.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/models/order_model.dart';
import '../../../core/models/reconciliation.dart';
import '../../../core/providers/auth_provider.dart';
import '../providers/admin_provider.dart';

String ordersCountLabel(int n) => switch (n) {
      1 => 'طلب واحد',
      2 => 'طلبان',
      >= 3 && <= 10 => '$n طلبات',
      _ => '$n طلباً',
    };

/// ما ينتظر قراراً من الإدارة، أعلى الرئيسية: استرجاعات، ودفعات لم تتأكد، وتحويلات
/// لم تُراجع. كل بند يفتح مكانه، ويختفي القسم إن لم يوجد شيء
class NeedsActionSection extends ConsumerStatefulWidget {
  const NeedsActionSection({super.key});

  @override
  ConsumerState<NeedsActionSection> createState() => _NeedsActionSectionState();
}

class _NeedsActionSectionState extends ConsumerState<NeedsActionSection> {
  Timer? _tick;

  @override
  void initState() {
    super.initState();
    // الدفعة المعلّقة تدخل القسم بمرور 5 دقائق، لا بتغيّر بياناتها
    _tick = Timer.periodic(const Duration(seconds: 20), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider);
    if (user == null || !user.hasPermission(Perm.orders)) return const SizedBox.shrink();

    const none = <OrderModel>[];
    final now = DateTime.now();
    final allRefunds = ref.watch(pendingRefundsProvider).valueOrNull ?? none;
    final refunds = allRefunds.where((o) => !o.refundByHand).toList();
    final byHand = allRefunds.where((o) => o.refundByHand).toList();
    final unconfirmed = (ref.watch(awaitingPaymentProvider).valueOrNull ?? none)
        .where((o) => now.difference(o.createdAt) >= kPaymentAlertAfter)
        .toList();
    final transfers = (ref.watch(recentOrdersProvider).valueOrNull ?? none)
        .where((o) => o.awaitsTransferReview)
        .toList();
    // بلا دفع إلكتروني لا مطابقات، فلا يُفتح اتصال لها
    final mismatched = Tenant.onlinePaymentsAvailable
        ? (ref.watch(reconciliationsProvider).valueOrNull ?? const <Reconciliation>[])
            .where((r) => r.needsReview)
            .toList()
        : const <Reconciliation>[];
    if (allRefunds.isEmpty && unconfirmed.isEmpty && transfers.isEmpty && mismatched.isEmpty) {
      return const SizedBox.shrink();
    }

    String dueLabel(List<OrderModel> list) =>
        '${ordersCountLabel(list.length)} · ${list.fold(0.0, (sum, o) => sum + o.refundDue).toStringAsFixed(2)} ${AppStrings.sar}';
    final rows = [
      if (refunds.isNotEmpty)
        _ActionRow(
          icon: Icons.currency_exchange,
          color: AppColors.error,
          title: 'مبالغ تُسترجع للعملاء',
          detail: dueLabel(refunds),
          onTap: () => context.go('/admin/orders', extra: 'refunds'),
        ),
      if (byHand.isNotEmpty)
        _ActionRow(
          icon: Icons.account_balance_outlined,
          color: AppColors.error,
          title: 'مبالغ ترجعونها للعملاء بتحويل',
          detail: dueLabel(byHand),
          onTap: () => context.go('/admin/orders', extra: 'refunds'),
        ),
      if (unconfirmed.isNotEmpty)
        _ActionRow(
          icon: Icons.hourglass_bottom_rounded,
          color: AppColors.error,
          title: 'دفعات لم تتأكد',
          detail: ordersCountLabel(unconfirmed.length),
          onTap: () => context.go('/admin/orders'),
        ),
      if (mismatched.isNotEmpty)
        _ActionRow(
          icon: Icons.fact_check_outlined,
          color: AppColors.error,
          title: 'فروقات مع ميسر',
          detail: mismatched.map((r) => r.day).take(3).join(' · '),
          onTap: () => context.go('/admin/reconciliation'),
        ),
      if (transfers.isNotEmpty)
        _ActionRow(
          icon: Icons.receipt_long_outlined,
          color: AppColors.warning,
          title: 'تحويلات تنتظر المراجعة',
          detail: ordersCountLabel(transfers.length),
          onTap: () => context.go('/admin/orders'),
        ),
    ];

    return Padding(
      padding: const EdgeInsets.only(bottom: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'يحتاج إجراءك',
            style: TextStyle(
              color: AppColors.textPrimary,
              fontWeight: FontWeight.bold,
              fontSize: 18,
            ),
          ),
          const SizedBox(height: 12),
          Material(
            color: AppColors.cardBackground,
            clipBehavior: Clip.antiAlias,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(20),
              side: BorderSide(color: Colors.black.withValues(alpha: 0.06)),
            ),
            child: Column(
              children: [
                for (var i = 0; i < rows.length; i++) ...[
                  if (i > 0)
                    Divider(height: 1, indent: 68, color: Colors.black.withValues(alpha: 0.06)),
                  rows[i],
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ActionRow extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String title;
  final String detail;
  final VoidCallback onTap;

  const _ActionRow({
    required this.icon,
    required this.color,
    required this.title,
    required this.detail,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, color: color, size: 20),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: TextStyle(
                      color: AppColors.textPrimary,
                      fontWeight: FontWeight.w600,
                      fontSize: 15,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(detail, style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
                ],
              ),
            ),
            Icon(Icons.arrow_forward_ios, color: AppColors.textHint, size: 14),
          ],
        ),
      ),
    );
  }
}
