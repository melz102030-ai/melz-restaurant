import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/models/hour_set_model.dart';
import '../../../core/models/settings_model.dart';
import '../../../core/models/work_shift_model.dart';
import '../../../core/services/settings_service.dart';
import '../../../shared/widgets/app_button.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../widgets/maintenance_card.dart';

Future<String?> _pickTimeString(BuildContext context, String initial) async {
  final parts = initial.split(':');
  final h = int.tryParse(parts.isNotEmpty ? parts[0] : '8') ?? 8;
  final m = int.tryParse(parts.length > 1 ? parts[1] : '0') ?? 0;
  final picked = await showTimePicker(
    context: context,
    initialTime: TimeOfDay(hour: h, minute: m),
    builder: (ctx, child) => Directionality(textDirection: TextDirection.rtl, child: child!),
  );
  if (picked == null) return null;
  return '${picked.hour.toString().padLeft(2, '0')}:${picked.minute.toString().padLeft(2, '0')}';
}

final _hourSetsProvider =
    StreamProvider.autoDispose<HourSets>((ref) => SettingsService.streamHourSets());

// جداول ساعات العمل للعرض فقط: التعديل من أيقونة القلم، والتبديل والتعيين من القائمة
class AdminWorkingHoursScreen extends ConsumerWidget {
  const AdminWorkingHoursScreen({super.key});

  Future<void> _save(BuildContext context, HourSets h, String done) async {
    try {
      await SettingsService.saveHourSets(h);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(done), backgroundColor: AppColors.success));
      }
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('خطأ: $e'), backgroundColor: AppColors.error));
      }
    }
  }

  Future<void> _edit(BuildContext context, HourSets all, HourSet? set) async {
    final base = set ??
        HourSet(
          id: DateTime.now().millisecondsSinceEpoch.toString(),
          name: '',
          hours: all.main.hours,
        );
    final edited = await Navigator.of(context).push<HourSet>(
      MaterialPageRoute(builder: (_) => _HourSetEditor(initial: base, isNew: set == null)),
    );
    if (edited == null || !context.mounted) return;
    final sets = [
      for (final s in all.sets) s.id == edited.id ? edited : s,
      if (set == null) edited,
    ];
    await _save(context, all.copyWith(sets: sets), 'تم الحفظ');
  }

  Future<void> _delete(BuildContext context, HourSets all, HourSet set) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('حذف "${set.name}"؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تراجع')),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('حذف')),
        ],
      ),
    );
    if (ok != true || !context.mounted) return;
    await _save(context, all.copyWith(sets: all.sets.where((s) => s.id != set.id).toList()),
        'تم الحذف');
  }

  // حتى نهاية يوم يختاره المدير، ثم يعود الجدول المفعَّل وحده من الخادم
  Future<void> _activateTemp(BuildContext context, HourSets all, HourSet set) async {
    final now = DateTime.now();
    final day = await showDatePicker(
      context: context,
      helpText: 'يعمل "${set.name}" حتى نهاية يوم',
      firstDate: DateTime(now.year, now.month, now.day),
      lastDate: now.add(const Duration(days: 365)),
    );
    if (day == null || !context.mounted) return;
    final until = HourSets.endOfBusinessDay(day, set.hours);
    await _save(context, all.copyWith(tempId: set.id, tempUntil: until),
        'يعمل "${set.name}" حتى ${day.day}/${day.month}');
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(_hourSetsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('ساعات العمل'), automaticallyImplyLeading: false),
      body: async.when(
        loading: () => const LoadingWidget(),
        error: (e, _) => Center(child: Text('خطأ: $e')),
        data: (all) => ListView(
          padding: const EdgeInsets.all(16),
          children: [
            const MaintenanceCard(),
            const SizedBox(height: 16),
            for (final set in [
              if (all.temp != null) all.temp!,
              if (all.temp?.id != all.activeId) all.active,
              ...all.sets.where((s) => s.id != all.activeId && s.id != all.temp?.id),
            ])
              _HourSetCard(
                set: set,
                isMain: set.id == all.mainId,
                isActive: set.id == all.activeId,
                tempUntil: set.id == all.temp?.id ? all.tempUntil : null,
                afterTemp: all.temp != null && set.id == all.activeId && set.id != all.temp!.id,
                onTemp: () => _activateTemp(context, all, set),
                onEndTemp: () => _save(context, all.copyWith(clearTemp: true), 'انتهى الجدول المؤقت'),
                onEdit: () => _edit(context, all, set),
                onActivate: () => _save(context, all.copyWith(activeId: set.id),
                    'صار "${set.name}" هو المفعَّل'),
                onMakeMain: () => _save(context, all.copyWith(mainId: set.id),
                    'صار "${set.name}" هو الرئيسي'),
                onDelete: () => _delete(context, all, set),
              ),
            if (all.activeId != all.mainId && all.temp == null)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: OutlinedButton.icon(
                  onPressed: () => _save(context, all.copyWith(activeId: all.mainId),
                      'عاد "${all.main.name}"'),
                  icon: const Icon(Icons.undo, size: 18),
                  label: Text('العودة إلى "${all.main.name}"'),
                ),
              ),
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: TextButton.icon(
                onPressed: () => _edit(context, all, null),
                icon: const Icon(Icons.add, size: 18),
                label: const Text('جدول جديد'),
              ),
            ),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }
}

// الأيام المتتالية بنفس الساعات تُجمع في سطر واحد
List<(String days, String hours)> _summaryRows(Map<String, List<WorkShift>> hours) {
  String fmt(List<WorkShift> shifts) => shifts.isEmpty
      ? 'عطلة'
      : shifts
          .map((s) =>
              '${RestaurantSettings.fmtHHMM(s.open)} - ${RestaurantSettings.fmtHHMM(s.close)}')
          .join('  ·  ');
  final rows = <(String, String)>[];
  var i = 0;
  while (i < kWeekDays.length) {
    final h = fmt(hours[kWeekDays[i].$1] ?? const []);
    var j = i;
    while (j + 1 < kWeekDays.length && fmt(hours[kWeekDays[j + 1].$1] ?? const []) == h) {
      j++;
    }
    final days = i == 0 && j == kWeekDays.length - 1
        ? 'كل الأيام'
        : i == j
            ? kWeekDays[i].$2
            : '${kWeekDays[i].$2} - ${kWeekDays[j].$2}';
    rows.add((days, h));
    i = j + 1;
  }
  return rows;
}

// آخر يوم يعمل فيه المؤقت بتوقيت الرياض (الموعد صباح اليوم التالي)
String _untilLabel(DateTime until) {
  final d = until.toUtc().add(const Duration(hours: 3)).subtract(const Duration(days: 1));
  return '${d.day}/${d.month}';
}

class _HourSetCard extends StatelessWidget {
  final HourSet set;
  final bool isMain;
  final bool isActive;
  final DateTime? tempUntil;
  final bool afterTemp;
  final VoidCallback onTemp;
  final VoidCallback onEndTemp;
  final VoidCallback onEdit;
  final VoidCallback onActivate;
  final VoidCallback onMakeMain;
  final VoidCallback onDelete;

  const _HourSetCard({
    required this.set,
    required this.isMain,
    required this.isActive,
    required this.tempUntil,
    required this.afterTemp,
    required this.onTemp,
    required this.onEndTemp,
    required this.onEdit,
    required this.onActivate,
    required this.onMakeMain,
    required this.onDelete,
  });

  Widget _badge(String text, Color color) => Container(
        margin: const EdgeInsetsDirectional.only(start: 6),
        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.12),
          borderRadius: BorderRadius.circular(6),
        ),
        child: Text(text,
            style: TextStyle(color: color, fontSize: 10.5, fontWeight: FontWeight.w700)),
      );

  @override
  Widget build(BuildContext context) {
    final line = AppColors.textPrimary.withValues(alpha: 0.07);
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.fromLTRB(14, 6, 4, 12),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
            color: (tempUntil != null || (isActive && !afterTemp))
                ? AppColors.success.withValues(alpha: 0.45)
                : line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Flexible(
                child: Text(set.name,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                        color: AppColors.textPrimary, fontWeight: FontWeight.w700, fontSize: 15)),
              ),
              if (tempUntil != null)
                _badge('مؤقت حتى ${_untilLabel(tempUntil!)}', AppColors.success)
              else if (afterTemp)
                _badge('يعود بعد المؤقت', AppColors.textSecondary)
              else if (isActive)
                _badge('مفعَّل', AppColors.success),
              if (isMain) _badge('الرئيسي', AppColors.purple),
              const Spacer(),
              IconButton(
                tooltip: 'تعديل',
                onPressed: onEdit,
                icon: Icon(Icons.edit_outlined, size: 19, color: AppColors.textSecondary),
              ),
              if (tempUntil != null || !isActive || !isMain)
                PopupMenuButton<String>(
                  icon: Icon(Icons.more_vert, size: 20, color: AppColors.textSecondary),
                  onSelected: (v) => switch (v) {
                    'activate' => onActivate(),
                    'temp' => onTemp(),
                    'endTemp' => onEndTemp(),
                    'main' => onMakeMain(),
                    _ => onDelete(),
                  },
                  itemBuilder: (_) => [
                    if (tempUntil != null)
                      const PopupMenuItem(value: 'endTemp', child: Text('إنهاء المؤقت الآن')),
                    if (!isActive && tempUntil == null)
                      const PopupMenuItem(value: 'activate', child: Text('تفعيل')),
                    if (!isActive)
                      PopupMenuItem(
                          value: 'temp',
                          child: Text(tempUntil == null ? 'تفعيل مؤقت حتى تاريخ' : 'تغيير تاريخ الانتهاء')),
                    if (!isMain)
                      const PopupMenuItem(value: 'main', child: Text('تعيين كرئيسي')),
                    if (!isMain && !isActive && tempUntil == null)
                      const PopupMenuItem(value: 'delete', child: Text('حذف')),
                  ],
                ),
            ],
          ),
          for (final (days, hours) in _summaryRows(set.hours))
            Padding(
              padding: const EdgeInsets.only(top: 4, left: 10),
              child: Row(
                children: [
                  Expanded(
                    child: Text(days,
                        style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
                  ),
                  Text(hours,
                      style: TextStyle(
                        color: hours == 'عطلة' ? AppColors.error : AppColors.textPrimary,
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                      )),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _HourSetEditor extends StatefulWidget {
  final HourSet initial;
  final bool isNew;
  const _HourSetEditor({required this.initial, required this.isNew});

  @override
  State<_HourSetEditor> createState() => _HourSetEditorState();
}

class _HourSetEditorState extends State<_HourSetEditor> {
  late final TextEditingController _name = TextEditingController(text: widget.initial.name);
  late final Map<String, List<WorkShift>> _hours = {
    for (final d in kWeekDays) d.$1: List<WorkShift>.from(widget.initial.hours[d.$1] ?? const []),
  };
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _addShift(String dayKey) async {
    final open = await _pickTimeString(context, '08:00');
    if (open == null || !mounted) return;
    final close = await _pickTimeString(context, '22:00');
    if (close == null || !mounted) return;
    setState(() => _hours[dayKey] = [..._hours[dayKey]!, WorkShift(open: open, close: close)]);
  }

  Future<void> _editShiftTime(String dayKey, int index, bool isOpen) async {
    final current = _hours[dayKey]![index];
    final picked = await _pickTimeString(context, isOpen ? current.open : current.close);
    if (picked == null || !mounted) return;
    setState(() {
      final list = List<WorkShift>.from(_hours[dayKey]!);
      list[index] = isOpen ? current.copyWith(open: picked) : current.copyWith(close: picked);
      _hours[dayKey] = list;
    });
  }

  void _removeShift(String dayKey, int index) {
    setState(() => _hours[dayKey] = List<WorkShift>.from(_hours[dayKey]!)..removeAt(index));
  }

  void _copyToAll(String sourceDayKey) {
    final source = List<WorkShift>.from(_hours[sourceDayKey]!);
    setState(() {
      for (final d in kWeekDays) {
        _hours[d.$1] = source.map((s) => WorkShift(open: s.open, close: s.close)).toList();
      }
    });
  }

  void _done() {
    final name = _name.text.trim();
    if (name.isEmpty) {
      setState(() => _error = 'اكتب اسم الجدول');
      return;
    }
    Navigator.pop(context, widget.initial.copyWith(name: name, hours: _hours));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.isNew ? 'جدول جديد' : widget.initial.name)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(
            controller: _name,
            onChanged: (_) => _error == null ? null : setState(() => _error = null),
            decoration: InputDecoration(labelText: 'اسم الجدول', errorText: _error),
          ),
          const SizedBox(height: 16),
          for (final d in kWeekDays)
            _DayCard(
              dayKey: d.$1,
              label: d.$2,
              shifts: _hours[d.$1]!,
              onAddShift: () => _addShift(d.$1),
              onRemoveShift: (i) => _removeShift(d.$1, i),
              onEditShiftTime: (i, isOpen) => _editShiftTime(d.$1, i, isOpen),
              onCopyToAll: () => _copyToAll(d.$1),
            ),
          const SizedBox(height: 16),
          AppButton(
            label: 'حفظ',
            icon: Icons.save,
            width: double.infinity,
            onPressed: _done,
          ),
          const SizedBox(height: 32),
        ],
      ),
    );
  }
}

class _DayCard extends StatelessWidget {
  final String dayKey;
  final String label;
  final List<WorkShift> shifts;
  final VoidCallback onAddShift;
  final ValueChanged<int> onRemoveShift;
  final void Function(int index, bool isOpen) onEditShiftTime;
  final VoidCallback onCopyToAll;

  const _DayCard({
    required this.dayKey,
    required this.label,
    required this.shifts,
    required this.onAddShift,
    required this.onRemoveShift,
    required this.onEditShiftTime,
    required this.onCopyToAll,
  });

  @override
  Widget build(BuildContext context) {
    final isClosed = shifts.isEmpty;
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.black.withValues(alpha: 0.06)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            textDirection: TextDirection.rtl,
            children: [
              Expanded(
                child: Row(
                  textDirection: TextDirection.rtl,
                  children: [
                    Text(label,
                        style: TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.bold)),
                    const SizedBox(width: 8),
                    if (isClosed)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppColors.error.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(5),
                        ),
                        child: Text('عطلة',
                            style: TextStyle(color: AppColors.error, fontSize: 11, fontWeight: FontWeight.w600)),
                      ),
                  ],
                ),
              ),
              IconButton(
                onPressed: isClosed ? null : onCopyToAll,
                icon: Icon(Icons.copy_all, size: 18, color: AppColors.textSecondary),
                tooltip: 'نسخ لجميع الأيام',
              ),
              TextButton.icon(
                onPressed: onAddShift,
                icon: Icon(Icons.add, size: 16),
                label: const Text('شفت'),
              ),
            ],
          ),
          if (!isClosed)
            ...shifts.asMap().entries.map((e) => Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Row(
                    textDirection: TextDirection.rtl,
                    children: [
                      Expanded(
                        child: _TimeChip(
                          prefix: 'من',
                          label: RestaurantSettings.fmtHHMM(e.value.open),
                          onTap: () => onEditShiftTime(e.key, true),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _TimeChip(
                          prefix: 'إلى',
                          label: RestaurantSettings.fmtHHMM(e.value.close),
                          onTap: () => onEditShiftTime(e.key, false),
                        ),
                      ),
                      IconButton(
                        onPressed: () => onRemoveShift(e.key),
                        icon: Icon(Icons.close, size: 18, color: AppColors.error),
                        tooltip: 'حذف الشفت',
                      ),
                    ],
                  ),
                )),
        ],
      ),
    );
  }
}

class _TimeChip extends StatelessWidget {
  final String prefix;
  final String label;
  final VoidCallback onTap;
  const _TimeChip({required this.prefix, required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(10),
        ),
        child: Row(
          textDirection: TextDirection.rtl,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.access_time, size: 14, color: AppColors.purple),
            const SizedBox(width: 6),
            Text('$prefix ',
                style: TextStyle(color: AppColors.textHint, fontWeight: FontWeight.w500, fontSize: 12)),
            Text(label,
                style: TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.w600, fontSize: 13)),
          ],
        ),
      ),
    );
  }
}
