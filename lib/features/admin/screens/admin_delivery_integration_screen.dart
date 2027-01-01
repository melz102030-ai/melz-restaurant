import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../core/services/delivery_integration_service.dart';
import '../widgets/admin_ui.dart';

/// حالة ربط التوصيل مع شركة المناديب (D-050) من الخادم، لصاحب صلاحية الإعدادات.
/// تبديل نظام المناديب يشغّل الربط أو يوقفه، فتُقرأ الحالة من جديد عند تغيّره
final deliveryIntegrationStatusProvider = FutureProvider.autoDispose<Map<String, dynamic>>((ref) {
  ref.watch(settingsProvider.select((s) => s.driverSystemMode));
  return DeliveryIntegrationService.call({'action': 'status'});
});

/// متصل: الربط مشغَّل، ومفتاح الربط ومفتاح الإشعارات مضافان في الخادم
bool deliveryIntegrationConnected(Map<String, dynamic> s) =>
    s['enabled'] == true && s['configured'] == true && s['webhookReady'] == true;

/// سطر الحالة تحت «نظام المناديب» حين تكون شركة التوصيل. يفتح تفاصيل الربط
class DeliveryIntegrationStatusLine extends ConsumerWidget {
  const DeliveryIntegrationStatusLine({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final status = ref.watch(deliveryIntegrationStatusProvider);
    return InkWell(
      borderRadius: BorderRadius.circular(8),
      onTap: () => showDeliveryIntegrationDetails(context),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 2),
        child: status.when(
          loading: () => const SizedBox(
              width: 12, height: 12, child: CircularProgressIndicator(strokeWidth: 1.5)),
          error: (_, __) => Text('تعذّر التحقق من الربط',
              style: TextStyle(color: AppColors.textHint, fontSize: 12.5)),
          data: (s) => deliveryIntegrationConnected(s)
              ? const AdminStatusDot(ok: true, text: 'متصل')
              : const AdminStatusDot(ok: false, text: 'غير متصل'),
        ),
      ),
    );
  }
}

/// صف «تفاصيل الربط» داخل نافذة نظام المناديب
Widget deliveryIntegrationDetailsRow(BuildContext sheetContext) {
  return Padding(
    padding: const EdgeInsets.only(top: 6),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Divider(height: 1, color: AppColors.surfaceLight),
        const SizedBox(height: 6),
        Material(
          color: Colors.transparent,
          borderRadius: BorderRadius.circular(14),
          clipBehavior: Clip.antiAlias,
          child: AdminRow(
            icon: Icons.link_rounded,
            label: 'تفاصيل الربط',
            chevron: true,
            onTap: () {
              final navigator = Navigator.of(sheetContext);
              navigator.pop();
              showDeliveryIntegrationDetails(navigator.context);
            },
          ),
        ),
      ],
    ),
  );
}

/// تفاصيل ربط شركة التوصيل: البيئة وحالة المفاتيح
Future<void> showDeliveryIntegrationDetails(BuildContext context) {
  return showModalBottomSheet<void>(
    context: context,
    useRootNavigator: true,
    showDragHandle: true,
    backgroundColor: AppColors.cardBackground,
    elevation: 0,
    shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
    builder: (_) => const SafeArea(child: _IntegrationDetails()),
  );
}

class _IntegrationDetails extends ConsumerWidget {
  const _IntegrationDetails();

  Widget _line(IconData icon, String text, bool ok) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(children: [
          Icon(icon, size: 20, color: ok ? AppColors.success : AppColors.textHint),
          const SizedBox(width: 12),
          Expanded(
              child: Text(text, style: TextStyle(color: AppColors.textPrimary, fontSize: 14))),
        ]),
      );

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final status = ref.watch(deliveryIntegrationStatusProvider);
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
      child: status.when(
        loading: () => const Padding(
          padding: EdgeInsets.symmetric(vertical: 24),
          child: Center(
              child: SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2))),
        ),
        error: (e, _) => Padding(
          padding: const EdgeInsets.symmetric(vertical: 24),
          child: Center(
            child: Text(e is DeliveryIntegrationException ? e.message : 'تعذّر تحميل الإعداد',
                style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
          ),
        ),
        data: (s) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(children: [
              Expanded(
                child: Text(
                  s['staging'] == true ? 'الشروق إكسبرس (بيئة التجربة)' : 'الشروق إكسبرس',
                  style: TextStyle(
                      color: AppColors.textPrimary, fontWeight: FontWeight.w700, fontSize: 16),
                ),
              ),
              deliveryIntegrationConnected(s)
                  ? const AdminStatusDot(ok: true, text: 'متصل')
                  : const AdminStatusDot(ok: false, text: 'غير متصل'),
            ]),
            const SizedBox(height: 12),
            _line(Icons.power_settings_new_rounded,
                s['enabled'] == true ? 'الربط مشغَّل' : 'الربط متوقف', s['enabled'] == true),
            _line(Icons.key_outlined,
                s['configured'] == true ? 'مفتاح الربط مضاف في الخادم' : 'مفتاح الربط غير مضاف في الخادم',
                s['configured'] == true),
            _line(Icons.notifications_active_outlined,
                s['webhookReady'] == true ? 'مفتاح الإشعارات مضاف' : 'مفتاح الإشعارات غير مضاف',
                s['webhookReady'] == true),
          ],
        ),
      ),
    );
  }
}
