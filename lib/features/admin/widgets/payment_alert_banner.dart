import 'dart:async';
import 'dart:js' as js;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_permissions.dart';
import '../../../core/models/order_model.dart';
import '../../../core/providers/auth_provider.dart';
import '../providers/admin_provider.dart';

// تنبيه الإدارة (D-023، الطبقة الثالثة): طلب مدفوع إلكترونياً بقي "بانتظار تأكيد الدفع"
// 5 دقائق، بعد أن سأل الخادم ميسر عنه كل دقيقة ولم يثبت الدفع. يظهر أعلى كل شاشات
// الإدارة لمن له صلاحية الطلبات، ويختفي وحده حين يتأكد الدفع أو يُلغى الطلب
class PaymentAlertBanner extends ConsumerStatefulWidget {
  const PaymentAlertBanner({super.key});

  @override
  ConsumerState<PaymentAlertBanner> createState() => _PaymentAlertBannerState();
}

class _PaymentAlertBannerState extends ConsumerState<PaymentAlertBanner> {
  Timer? _tick;
  // الطلبات التي صدر لها صوت، حتى لا يتكرر مع كل تحديث
  final Set<String> _alerted = {};

  @override
  void initState() {
    super.initState();
    // الطلب يدخل التنبيه بمرور الوقت لا بتغيّر بياناته، فيُعاد الحساب دورياً
    _tick = Timer.periodic(const Duration(seconds: 20), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  static String _reason(String? check) => switch (check) {
        'not-paid' => 'ميسر: الدفعة لم تكتمل، تواصل مع العميل',
        'mismatch' => 'ميسر: الدفعة لا تطابق الطلب',
        'moyasar-unavailable' => 'تعذّر الوصول لميسر، تحقق من لوحتها',
        _ => 'تحقق من الدفعة في لوحة ميسر',
      };

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider);
    if (user == null || !user.hasPermission(Perm.orders)) return const SizedBox.shrink();

    final now = DateTime.now();
    final late = (ref.watch(awaitingPaymentProvider).valueOrNull ?? const <OrderModel>[])
        .where((o) => now.difference(o.createdAt) >= kPaymentAlertAfter)
        .toList();
    if (late.isEmpty) return const SizedBox.shrink();

    final fresh = late.where((o) => !_alerted.contains(o.id)).toList();
    if (fresh.isNotEmpty) {
      _alerted.addAll(fresh.map((o) => o.id));
      WidgetsBinding.instance.addPostFrameCallback((_) {
        try {
          js.context.callMethod('playPaymentAlert', []);
        } catch (_) {}
      });
    }

    final first = late.first;
    final minutes = now.difference(first.createdAt).inMinutes;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: () => context.go('/admin/orders'),
        child: Container(
          width: double.infinity,
          margin: const EdgeInsets.fromLTRB(12, 10, 12, 0),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(
            color: AppColors.error,
            borderRadius: BorderRadius.circular(14),
          ),
          child: Row(
            children: [
              const Icon(Icons.error_outline, color: Colors.white, size: 22),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'طلب #${first.orderNumberLabel} بانتظار تأكيد الدفع منذ $minutes دقيقة',
                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 14),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      _reason(first.paymentCheck),
                      style: TextStyle(color: Colors.white.withValues(alpha: 0.9), fontSize: 12.5),
                    ),
                  ],
                ),
              ),
              if (late.length > 1)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.2),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text('+${late.length - 1}',
                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 12)),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
