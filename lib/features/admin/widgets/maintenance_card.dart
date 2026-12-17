import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../core/services/authentica_service.dart';
import '../../../core/services/settings_service.dart';
import '../../../shared/widgets/gradient_container.dart';

final _testersProvider = StreamProvider.autoDispose<Map<String, String>>(
    (ref) => SettingsService.streamTesters());

/// وضع «صيانة وتحديث»: يوقف طلبات العملاء، وتبقى أرقام التجربة تطلب. يُطبَّق فوراً بلا حفظ
class MaintenanceCard extends ConsumerStatefulWidget {
  const MaintenanceCard({super.key});

  @override
  ConsumerState<MaintenanceCard> createState() => _MaintenanceCardState();
}

class _MaintenanceCardState extends ConsumerState<MaintenanceCard> {
  final _phone = TextEditingController();
  bool _busy = false;

  @override
  void dispose() {
    _phone.dispose();
    super.dispose();
  }

  Future<void> _run(Future<void> Function() action) async {
    setState(() => _busy = true);
    try {
      await action();
    } catch (_) {
      _error('تعذّر الحفظ، حاول مجدداً');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _error(String text) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(text), backgroundColor: AppColors.error));
  }

  Future<void> _toggle(bool on) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(on ? 'تفعيل وضع الصيانة' : 'إيقاف وضع الصيانة'),
        content: Text(on
            ? 'لن يستطيع العملاء الطلب حتى توقفه. أرقام التجربة تطلب ولو كان المطعم مغلقاً'
            : 'يعود الطلب للعملاء حسب ساعات العمل'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تراجع')),
          ElevatedButton(
              onPressed: () => Navigator.pop(ctx, true), child: Text(on ? 'تفعيل' : 'إيقاف')),
        ],
      ),
    );
    if (confirmed == true) await _run(() => SettingsService.setMaintenance(on));
  }

  Future<void> _add() async {
    final phone = AuthenticaService.normalizePhone(_phone.text.trim());
    if (!RegExp(r'^\+\d{9,15}$').hasMatch(phone)) {
      _error('رقم جوال غير صحيح');
      return;
    }
    await _run(() async {
      await SettingsService.addTester(phone);
      _phone.clear();
    });
  }

  @override
  Widget build(BuildContext context) {
    final on = ref.watch(settingsProvider.select((s) => s.maintenanceMode));
    final testers = ref.watch(_testersProvider).valueOrNull ?? const <String, String>{};
    return GlassMorphCard(
      borderColor: on ? AppColors.error.withOpacity(0.5) : null,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.build_outlined,
                  color: on ? AppColors.error : AppColors.textSecondary, size: 20),
              const SizedBox(width: 12),
              Expanded(
                child: Text('صيانة وتحديث',
                    style: TextStyle(
                        color: AppColors.textPrimary, fontWeight: FontWeight.bold, fontSize: 14)),
              ),
              Switch(value: on, onChanged: _busy ? null : _toggle),
            ],
          ),
          const SizedBox(height: 8),
          Text('أرقام التجربة', style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
          if (testers.isNotEmpty) ...[
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final t in testers.entries)
                  InputChip(
                    label: Text(t.value, textDirection: TextDirection.ltr),
                    onDeleted: _busy ? null : () => _run(() => SettingsService.removeTester(t.key)),
                  ),
              ],
            ),
          ],
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _phone,
                  keyboardType: TextInputType.phone,
                  onSubmitted: (_) => _busy ? null : _add(),
                  decoration: const InputDecoration(labelText: 'رقم الجوال', isDense: true),
                ),
              ),
              const SizedBox(width: 10),
              TextButton(onPressed: _busy ? null : _add, child: const Text('إضافة')),
            ],
          ),
        ],
      ),
    );
  }
}
