import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/services/delivery_integration_service.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../widgets/admin_nav_list.dart';

/// تشغيل ربط التوصيل مع شركة المناديب وإيقافه (D-050). مطفأ افتراضياً، وإيقافه فوري
class AdminDeliveryIntegrationScreen extends StatefulWidget {
  const AdminDeliveryIntegrationScreen({super.key});

  @override
  State<AdminDeliveryIntegrationScreen> createState() => _AdminDeliveryIntegrationScreenState();
}

class _AdminDeliveryIntegrationScreenState extends State<AdminDeliveryIntegrationScreen> {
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
    final s = _state;
    return Scaffold(
      appBar: AppBar(
        title: const Text('ربط التوصيل'),
        leading: const AdminBackButton('/admin/settings'),
      ),
      body: s == null
          ? (_failed
              ? const EmptyState(message: 'تعذّر تحميل الإعداد', icon: Icons.error_outline)
              : const LoadingWidget())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Container(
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
                ),
              ],
            ),
    );
  }
}
