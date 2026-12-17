import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/providers/cart_provider.dart';
import '../../../core/providers/combo_cart_provider.dart';
import '../../../core/services/online_payment.dart';
import '../../../core/services/order_service.dart';
import '../../../shared/widgets/app_button.dart';

// العودة من صفحة دفع ميسر (web/pay.html). حالة العودة من المتصفح لا يوثق بها: الخادم
// يقرر، ويسأل ميسر نفسها عن رقم الدفعة (D-023)، وإلا فإشعار ميسر.
class PaymentReturnScreen extends ConsumerStatefulWidget {
  final String checkoutId;
  final String? status;
  final String? paymentId;

  const PaymentReturnScreen({super.key, required this.checkoutId, this.status, this.paymentId});

  @override
  ConsumerState<PaymentReturnScreen> createState() => _PaymentReturnScreenState();
}

class _PaymentReturnScreenState extends ConsumerState<PaymentReturnScreen> {
  bool _loading = true;
  String? _error;
  bool _notCompleted = false;

  @override
  void initState() {
    super.initState();
    _check();
  }

  Future<void> _check() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      // بعد إعادة تحميل الصفحة تُستعاد جلسة الدخول بعد لحظة
      await FirebaseAuth.instance.authStateChanges().first;
      final result =
          await OrderService.returnFromCheckout(widget.checkoutId, widget.status, widget.paymentId);
      if (!mounted) return;
      final orderId = result.orderId;
      if (orderId != null) {
        ref.read(cartProvider.notifier).clear();
        ref.read(comboCartProvider.notifier).clear();
        ref.read(cartOrderNoteProvider.notifier).state = '';
        OnlinePayment.takeNote();
        context.go('/track/$orderId');
        return;
      }
      setState(() {
        _loading = false;
        _notCompleted = true;
      });
    } on OrderRejectedException catch (e) {
      if (mounted) {
        setState(() {
          _loading = false;
          _error = e.message;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _loading = false;
          _error = 'تعذّر التحقق من الدفع، تحقق من الاتصال وحاول مجدداً';
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(28),
            child: _loading
                ? Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      CircularProgressIndicator(strokeWidth: 3, color: AppColors.purple),
                      const SizedBox(height: 20),
                      Text(
                        'نتحقق من دفعتك',
                        style: TextStyle(
                          color: AppColors.textPrimary,
                          fontSize: 17,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  )
                : Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        _notCompleted ? Icons.credit_card_off_outlined : Icons.wifi_off_rounded,
                        size: 48,
                        color: AppColors.textSecondary,
                      ),
                      const SizedBox(height: 16),
                      Text(
                        _notCompleted ? 'لم يكتمل الدفع' : _error!,
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: AppColors.textPrimary,
                          fontSize: 17,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 24),
                      AppButton(
                        label: _notCompleted ? 'العودة للسلة' : 'إعادة المحاولة',
                        onPressed: _notCompleted ? () => context.go('/cart') : _check,
                      ),
                    ],
                  ),
          ),
        ),
      ),
    );
  }
}
