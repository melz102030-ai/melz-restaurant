import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/services/order_service.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../widgets/admin_nav_list.dart';

/// ربط مجموعة تيليجرام للإدارة، واختيار التنبيهات التي تصلها
class AdminTelegramScreen extends StatefulWidget {
  const AdminTelegramScreen({super.key});

  @override
  State<AdminTelegramScreen> createState() => _AdminTelegramScreenState();
}

const _alertLabels = {
  'staff': 'حالة المطعم وإيقاف الأصناف',
  'waiting': 'عميل لم يرد على أصناف غير متوفرة',
  'late': 'طلب تجاوز وقته ولم يجهز',
  'daily': 'تقرير المبيعات عند نهاية العمل',
  'unconfirmed': 'دفعة لم تتأكد بعد 5 دقائق',
  'mismatch': 'دفعة لا تطابق الطلب',
  'refund': 'مبلغ يُسترجع للعميل',
  'support': 'طلب دعم جديد',
  'balance': 'قرب انتهاء رصيد الرسائل',
  'reconciliation': 'نتيجة المطابقة اليومية',
  'reads': 'اقتراب حد قراءات قاعدة البيانات',
};

class _AdminTelegramScreenState extends State<AdminTelegramScreen> {
  Map<String, dynamic>? _state;
  String? _code;
  bool _busy = false;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _call({'action': 'status'});
  }

  Future<void> _call(Map<String, dynamic> body, {String? done}) async {
    if (_busy) return;
    setState(() => _busy = true);
    final messenger = ScaffoldMessenger.of(context);
    try {
      final res = await OrderService.telegramSettings(body);
      if (!mounted) return;
      setState(() {
        _state = res;
        _failed = false;
        _code = res['linked'] == true && body['action'] != 'link'
            ? null
            : res['code'] as String? ?? _code;
      });
      if (done != null) messenger.showSnackBar(SnackBar(content: Text(done)));
    } catch (e) {
      debugPrint('telegram-settings-failed: $e');
      if (!mounted) return;
      setState(() => _failed = _state == null);
      messenger.showSnackBar(SnackBar(
          content: Text(e is OrderRejectedException ? e.message : 'تعذّر الاتصال، حاول بعد قليل'),
          backgroundColor: AppColors.error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _unlink() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('فك ربط المجموعة؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('تراجع')),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: Text('فك الربط', style: TextStyle(color: AppColors.error)),
          ),
        ],
      ),
    );
    if (ok == true && mounted) _call({'action': 'unlink'});
  }

  @override
  Widget build(BuildContext context) {
    final state = _state;
    return Scaffold(
      appBar: AppBar(
        title: const Text('تنبيهات تيليجرام'),
        leading: const AdminBackButton('/admin/settings'),
        actions: [
          IconButton(
            tooltip: 'تحديث',
            onPressed: _busy ? null : () => _call({'action': 'status'}),
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: state == null
          ? (_failed
              ? const EmptyState(message: 'تعذّر تحميل الإعداد', icon: Icons.error_outline)
              : const LoadingWidget())
          : state['configured'] != true
              ? const EmptyState(message: 'رمز البوت غير مضاف في الخادم', icon: Icons.key_off_outlined)
              : TelegramSettingsView(
                  state: state,
                  code: _code,
                  busy: _busy,
                  onLink: () => _call({'action': 'link'}),
                  onUnlink: _unlink,
                  onTest: () => _call({'action': 'test'}, done: 'أُرسلت'),
                  onToggle: (alert, on) => _call({'action': 'set', 'alert': alert, 'on': on}),
                ),
    );
  }
}

class TelegramSettingsView extends StatelessWidget {
  final Map<String, dynamic> state;
  final String? code;
  final bool busy;
  final VoidCallback onLink;
  final VoidCallback onUnlink;
  final VoidCallback onTest;
  final void Function(String alert, bool on) onToggle;

  const TelegramSettingsView({
    super.key,
    required this.state,
    required this.code,
    required this.busy,
    required this.onLink,
    required this.onUnlink,
    required this.onTest,
    required this.onToggle,
  });

  Widget _card(List<Widget> children, {EdgeInsets? padding}) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: padding ?? const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: AppColors.cardBackground,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: Colors.black.withValues(alpha: 0.06)),
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
      );

  @override
  Widget build(BuildContext context) {
    final linked = state['linked'] == true;
    final failed = state['sendFailed'] == true;
    final title = state['chatTitle'] as String? ?? '';
    final bot = state['botUsername'] as String? ?? '';
    final alerts = Map<String, dynamic>.from(state['alerts'] as Map? ?? const {});
    final command = code == null ? null : '/link${bot.isEmpty ? '' : '@$bot'} $code';

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _card([
          Row(
            children: [
              Icon(linked && !failed ? Icons.check_circle_outline : Icons.link_off,
                  color: failed
                      ? AppColors.error
                      : linked
                          ? AppColors.success
                          : AppColors.textSecondary),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  !linked
                      ? 'لا مجموعة مربوطة'
                      : failed
                          ? 'الرسائل لا تصل إلى «$title»'
                          : 'مربوط بـ «$title»',
                  style: TextStyle(
                      color: AppColors.textPrimary, fontWeight: FontWeight.w700, fontSize: 15),
                ),
              ),
            ],
          ),
          if (command != null) ...[
            const SizedBox(height: 14),
            Text('أرسل هذا في المجموعة خلال 10 دقائق:',
                style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
            const SizedBox(height: 8),
            Material(
              color: AppColors.purple.withValues(alpha: 0.07),
              borderRadius: BorderRadius.circular(12),
              child: InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: () {
                  Clipboard.setData(ClipboardData(text: command));
                  ScaffoldMessenger.of(context)
                      .showSnackBar(const SnackBar(content: Text('نُسخ')));
                },
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(command,
                            textDirection: TextDirection.ltr,
                            textAlign: TextAlign.center,
                            style: TextStyle(
                                color: AppColors.textPrimary,
                                fontWeight: FontWeight.w700,
                                fontSize: 15)),
                      ),
                      Icon(Icons.copy_rounded, size: 18, color: AppColors.textSecondary),
                    ],
                  ),
                ),
              ),
            ),
          ],
          const SizedBox(height: 14),
          Wrap(
            spacing: 10,
            runSpacing: 8,
            children: [
              if (linked)
                FilledButton(onPressed: busy ? null : onTest, child: const Text('رسالة تجربة')),
              if (linked)
                OutlinedButton(onPressed: busy ? null : onLink, child: const Text('ربط مجموعة أخرى'))
              else
                FilledButton(onPressed: busy ? null : onLink, child: const Text('ربط مجموعة')),
              if (linked)
                TextButton(
                  onPressed: busy ? null : onUnlink,
                  child: Text('فك الربط', style: TextStyle(color: AppColors.error)),
                ),
            ],
          ),
        ]),
        _card(
          [
            for (final MapEntry(:key, :value) in _alertLabels.entries)
              SwitchListTile(
                title: Text(value, style: const TextStyle(fontSize: 14)),
                value: alerts[key] != false,
                onChanged: busy ? null : (on) => onToggle(key, on),
              ),
          ],
          padding: const EdgeInsets.symmetric(vertical: 6),
        ),
      ],
    );
  }
}
