import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../core/services/delivery_integration_service.dart';

/// تشغيل ربط التوصيل مع شركة المناديب وإيقافه (D-050). مطفأ افتراضياً، وإيقافه فوري.
/// قسم «ربط الشركة» في صفحة التوصيل (admin_delivery_zones_screen.dart)
class DeliveryIntegrationSection extends ConsumerStatefulWidget {
  const DeliveryIntegrationSection({super.key});

  @override
  ConsumerState<DeliveryIntegrationSection> createState() => _DeliveryIntegrationSectionState();
}

class _DeliveryIntegrationSectionState extends ConsumerState<DeliveryIntegrationSection> {
  Map<String, dynamic>? _state;
  bool _busy = false;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _call({'action': 'status'});
  }

  Future<void> _call(Map<String, dynamic> body) async {
    if (_busy) return;
    setState(() => _busy = true);
    final messenger = ScaffoldMessenger.of(context);
    try {
      final res = await DeliveryIntegrationService.call(body);
      if (!mounted) return;
      setState(() {
        _state = res;
        _failed = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _failed = _state == null);
      messenger.showSnackBar(SnackBar(
          content: Text(e is DeliveryIntegrationException ? e.message : 'تعذّر الاتصال، حاول بعد قليل'),
          backgroundColor: AppColors.error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Widget _row(IconData icon, String text, bool ok) => Padding(
        padding: const EdgeInsets.only(top: 10),
        child: Row(children: [
          Icon(icon, size: 18, color: ok ? AppColors.success : AppColors.textSecondary),
          const SizedBox(width: 8),
          Expanded(child: Text(text, style: TextStyle(color: AppColors.textSecondary, fontSize: 13))),
        ]),
      );

  @override
  Widget build(BuildContext context) {
    // تبديل نظام المناديب في القسم الأول يشغّل الربط أو يوقفه، فتُقرأ حالته من جديد
    ref.listen(settingsProvider.select((s) => s.driverSystemMode), (prev, next) {
      if (prev != next) _call({'action': 'status'});
    });
    final s = _state;
    if (s == null) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 16),
        child: Center(
          child: _failed
              ? Text('تعذّر تحميل الإعداد', style: TextStyle(color: AppColors.textSecondary, fontSize: 13))
              : const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2)),
        ),
      );
    }
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.black.withValues(alpha: 0.06)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(children: [
            Expanded(
              child: Text(
                s['staging'] == true ? 'الشروق إكسبرس (بيئة التجربة)' : 'الشروق إكسبرس',
                style: TextStyle(
                    color: AppColors.textPrimary, fontWeight: FontWeight.w700, fontSize: 15),
              ),
            ),
            Switch(
              value: s['enabled'] == true,
              onChanged: _busy || (s['configured'] != true && s['enabled'] != true)
                  ? null
                  : (v) => _call({'action': 'set', 'enabled': v}),
            ),
          ]),
          _row(Icons.key_outlined,
              s['configured'] == true ? 'مفتاح الربط مضاف في الخادم' : 'مفتاح الربط غير مضاف في الخادم',
              s['configured'] == true),
          _row(Icons.notifications_active_outlined,
              s['webhookReady'] == true ? 'مفتاح الإشعارات مضاف' : 'مفتاح الإشعارات غير مضاف',
              s['webhookReady'] == true),
        ],
      ),
    );
  }
}
