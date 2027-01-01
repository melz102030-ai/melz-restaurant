import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';

/// عناصر موحّدة لصفحات الإدارة: بطاقة بيضاء ناعمة، عنوان قسم، صف مفتاح، صف اختيار بنافذة،
/// وزر «حفظ» لا يظهر إلا عند وجود تعديل غير محفوظ

const double kAdminRadius = 16;
const double kAdminCardGap = 12;
const EdgeInsets kAdminPagePadding = EdgeInsets.fromLTRB(16, 12, 16, 96);

/// بطاقة بيضاء بلا إطار ولا ظل، فوق خلفية الصفحة
class AdminCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  const AdminCard({super.key, required this.child, this.padding = EdgeInsets.zero});

  /// بطاقة صفوف متتالية بفاصل خفيف بينها
  factory AdminCard.rows({Key? key, required List<Widget> children}) => AdminCard(
        key: key,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (var i = 0; i < children.length; i++) ...[
              if (i > 0) const AdminRowDivider(),
              children[i],
            ],
          ],
        ),
      );

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.cardBackground,
      clipBehavior: Clip.antiAlias,
      borderRadius: BorderRadius.circular(kAdminRadius),
      child: Padding(padding: padding, child: child),
    );
  }
}

class AdminRowDivider extends StatelessWidget {
  const AdminRowDivider({super.key});

  @override
  Widget build(BuildContext context) =>
      Divider(height: 1, thickness: 1, indent: 56, color: AppColors.surfaceLight);
}

/// عنوان قسم صغير فوق بطاقته، والحساس بقفل صغير
class AdminSectionHeader extends StatelessWidget {
  final String title;
  final bool locked;
  final Widget? trailing;
  const AdminSectionHeader(this.title, {super.key, this.locked = false, this.trailing});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsetsDirectional.fromSTEB(6, 18, 6, 8),
      child: Row(
        children: [
          Text(title,
              style: TextStyle(
                  color: AppColors.textSecondary, fontSize: 13, fontWeight: FontWeight.w700)),
          if (locked) ...[
            const SizedBox(width: 6),
            Icon(Icons.lock_outline, size: 14, color: AppColors.textHint),
          ],
          const Spacer(),
          if (trailing != null) trailing!,
        ],
      ),
    );
  }
}

/// صف إعداد: أيقونة، عنوان، وقيمة أو عنصر في آخره
class AdminRow extends StatelessWidget {
  final IconData? icon;
  final String label;
  final String? value;
  final Color? valueColor;
  final Widget? trailing;
  final Widget? below;
  final VoidCallback? onTap;
  final bool chevron;
  const AdminRow({
    super.key,
    this.icon,
    required this.label,
    this.value,
    this.valueColor,
    this.trailing,
    this.below,
    this.onTap,
    this.chevron = false,
  });

  @override
  Widget build(BuildContext context) {
    final enabled = onTap != null || trailing != null;
    return InkWell(
      onTap: onTap,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 56),
        child: Padding(
          padding: const EdgeInsetsDirectional.fromSTEB(16, 8, 12, 8),
          child: Row(
            children: [
              if (icon != null) ...[
                Icon(icon, size: 22, color: enabled ? AppColors.purple : AppColors.textHint),
                const SizedBox(width: 18),
              ],
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(label,
                        style: TextStyle(
                            color: AppColors.textPrimary,
                            fontSize: 14.5,
                            fontWeight: FontWeight.w600)),
                    if (below != null) ...[const SizedBox(height: 4), below!],
                  ],
                ),
              ),
              if (value != null) ...[
                const SizedBox(width: 8),
                Flexible(
                  child: Text(value!,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(color: valueColor ?? AppColors.textSecondary, fontSize: 13.5)),
                ),
              ],
              if (trailing != null) ...[const SizedBox(width: 8), trailing!],
              if (chevron) ...[
                const SizedBox(width: 4),
                Icon(Icons.chevron_left, color: AppColors.textHint),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// صف مفتاح تشغيل وإيقاف
class AdminSwitchRow extends StatelessWidget {
  final IconData? icon;
  final String label;
  final bool value;
  final ValueChanged<bool>? onChanged;
  final Widget? below;
  const AdminSwitchRow({
    super.key,
    this.icon,
    required this.label,
    required this.value,
    required this.onChanged,
    this.below,
  });

  @override
  Widget build(BuildContext context) {
    return AdminRow(
      icon: icon,
      label: label,
      below: below,
      onTap: onChanged == null ? null : () => onChanged!(!value),
      trailing: Switch(value: value, onChanged: onChanged),
    );
  }
}

/// مفتاح الصفحة الرئيسي وحده في بطاقة أعلاها
class AdminMasterSwitch extends StatelessWidget {
  final String label;
  final IconData? icon;
  final bool value;
  final ValueChanged<bool>? onChanged;
  const AdminMasterSwitch({
    super.key,
    required this.label,
    this.icon,
    required this.value,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) => AdminCard(
        child: AdminSwitchRow(icon: icon, label: label, value: value, onChanged: onChanged),
      );
}

/// خيار واحد في صف الاختيار
typedef AdminChoice<T> = ({T value, String label, IconData icon});

/// نافذة سفلية ناعمة بالخيارات صفوفاً، والمختار بعلامة وتظليل خفيف. null عند الإغلاق
Future<T?> showAdminChoiceSheet<T>(
  BuildContext context, {
  required String title,
  required List<AdminChoice<T>> options,
  required T? selected,
  Widget Function(BuildContext sheetContext)? footer,
}) {
  return showModalBottomSheet<T>(
    context: context,
    useRootNavigator: true,
    isScrollControlled: true,
    showDragHandle: true,
    backgroundColor: AppColors.cardBackground,
    elevation: 0,
    shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
    builder: (sheetContext) => SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(12, 0, 12, 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsetsDirectional.fromSTEB(8, 0, 8, 10),
              child: Text(title,
                  style: TextStyle(
                      color: AppColors.textPrimary, fontSize: 16, fontWeight: FontWeight.w700)),
            ),
            for (final o in options) ...[
              _ChoiceOption(
                option: o,
                selected: o.value == selected,
                onTap: () => Navigator.of(sheetContext).pop(o.value),
              ),
              const SizedBox(height: 4),
            ],
            if (footer != null) footer(sheetContext),
          ],
        ),
      ),
    ),
  );
}

class _ChoiceOption<T> extends StatelessWidget {
  final AdminChoice<T> option;
  final bool selected;
  final VoidCallback onTap;
  const _ChoiceOption({required this.option, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? AppColors.purple.withValues(alpha: 0.08) : Colors.transparent,
      borderRadius: BorderRadius.circular(14),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
          child: Row(
            children: [
              Icon(option.icon, size: 22, color: selected ? AppColors.purple : AppColors.textSecondary),
              const SizedBox(width: 16),
              Expanded(
                child: Text(option.label,
                    style: TextStyle(
                        color: selected ? AppColors.purple : AppColors.textPrimary,
                        fontSize: 14.5,
                        fontWeight: selected ? FontWeight.w700 : FontWeight.w500)),
              ),
              if (selected) Icon(Icons.check_rounded, size: 22, color: AppColors.purple),
            ],
          ),
        ),
      ),
    );
  }
}

/// صف اختيار واحد: أيقونة، عنوان، القيمة الحالية وسهم. يفتح نافذة الخيارات، والاختيار يمرّ
/// بنفس المعالج كما كان
class AdminChoiceRow<T> extends StatelessWidget {
  final IconData icon;
  final String label;
  final T? value;
  final List<AdminChoice<T>> options;
  final ValueChanged<T>? onSelected;
  final String? sheetTitle;
  final Widget? below;
  final Widget Function(BuildContext sheetContext)? sheetFooter;

  /// داخل نافذة أو نموذج بلا بطاقة: خلفية الحقل الخفيفة
  final bool filled;
  const AdminChoiceRow({
    super.key,
    required this.icon,
    required this.label,
    required this.value,
    required this.options,
    required this.onSelected,
    this.sheetTitle,
    this.below,
    this.sheetFooter,
    this.filled = false,
  });

  String? get _valueLabel {
    for (final o in options) {
      if (o.value == value) return o.label;
    }
    return null;
  }

  Future<void> _open(BuildContext context) async {
    final picked = await showAdminChoiceSheet<T>(
      context,
      title: sheetTitle ?? label,
      options: options,
      selected: value,
      footer: sheetFooter,
    );
    if (picked != null) onSelected?.call(picked);
  }

  @override
  Widget build(BuildContext context) {
    final row = AdminRow(
      icon: icon,
      label: label,
      value: _valueLabel,
      below: below,
      chevron: true,
      onTap: onSelected == null ? null : () => _open(context),
    );
    if (!filled) return row;
    return Material(
      color: AppColors.inputField,
      borderRadius: BorderRadius.circular(12),
      clipBehavior: Clip.antiAlias,
      child: row,
    );
  }
}

/// زر «حفظ» عائم يظهر فقط عند وجود تعديل غير محفوظ. يوضع في floatingActionButton
class AdminSaveButton extends StatelessWidget {
  final bool visible;
  final bool busy;
  final VoidCallback onPressed;
  const AdminSaveButton({
    super.key,
    required this.visible,
    required this.onPressed,
    this.busy = false,
  });

  @override
  Widget build(BuildContext context) {
    return AnimatedScale(
      scale: visible ? 1 : 0,
      duration: const Duration(milliseconds: 180),
      curve: Curves.easeOutCubic,
      child: IgnorePointer(
        ignoring: !visible,
        child: FloatingActionButton.extended(
          heroTag: null,
          elevation: 1,
          highlightElevation: 2,
          backgroundColor: AppColors.purple,
          foregroundColor: Colors.white,
          onPressed: busy ? null : onPressed,
          icon: busy
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
              : const Icon(Icons.check_rounded),
          label: const Text('حفظ', style: TextStyle(fontWeight: FontWeight.w700)),
        ),
      ),
    );
  }
}

/// نقطة حالة ملونة بنص قصير
class AdminStatusDot extends StatelessWidget {
  final bool ok;
  final String text;
  const AdminStatusDot({super.key, required this.ok, required this.text});

  @override
  Widget build(BuildContext context) {
    final color = ok ? AppColors.success : AppColors.error;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 8, height: 8, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
        const SizedBox(width: 6),
        Text(text, style: TextStyle(color: color, fontSize: 12.5, fontWeight: FontWeight.w600)),
      ],
    );
  }
}
