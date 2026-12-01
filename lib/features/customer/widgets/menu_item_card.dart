import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/models/combo_model.dart';
import '../../../core/models/menu_item_model.dart';
import '../../../core/models/option_group_model.dart';
import '../../../core/providers/cart_provider.dart';
import '../../../core/services/cloudinary_service.dart';
import '../../../core/theme/k_design.dart';
import '../../../shared/widgets/menu_item_image.dart';
import '../providers/menu_provider.dart';
import '../screens/combo_detail_sheet.dart';

// إضافة سريعة (صنف بلا خيارات، أول قطعة) مع تغذية راجعة موحّدة — بنفس رسالة
// النجاح المستخدمة عند الإضافة عبر نافذة الخيارات، بدل الاعتماد فقط على
// تغيّر شارة الكمية الصغيرة كتأكيد وحيد
void _quickAdd(BuildContext context, CartNotifier notifier, MenuItemModel item) {
  notifier.addItem(item);
  ScaffoldMessenger.of(context)
    ..clearSnackBars()
    ..showSnackBar(SnackBar(
      content: Text('تمت إضافة ${item.name} للسلة'),
      backgroundColor: AppColors.success,
      duration: const Duration(seconds: 2),
    ));
}

// ── List card (used in CustomerHomeScreen) ────────────────────────────────────

class MenuItemListCard extends ConsumerWidget {
  final MenuItemModel item;
  const MenuItemListCard({super.key, required this.item});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // صنف عليه وجبة يُفتح لاختيارها، حتى لو لم تكن له خيارات أخرى
    final hasCombos = ref.watch(activeCombosProvider.select((combos) =>
        combos.valueOrNull?.any((c) => c.linkedItemIds.contains(item.id)) ?? false));
    final customizable = item.hasOptions || hasCombos;
    final cartNotifier = ref.watch(cartProvider.notifier);
    final totalQty = ref.watch(cartProvider.select(
      (c) => c
          .where((i) => i.item.id == item.id)
          .fold(0, (s, c) => s + c.shownQuantity),
    ));
    final available = item.isAvailable;
    final d = KDesign.of(context);
    // نمط الملصق بلا حلقة متوهجة: الشارة "جديد/الأكثر مبيعاً" على الصورة تكفي
    final glowColor = available && !d.bold ? _badgeGlowColor(item) : null;

    final card = Container(
      decoration: d.bold
          ? d.box(
              color: !available
                  ? AppColors.surfaceLight
                  : totalQty > 0
                      ? Color.alphaBlend(d.accent.withValues(alpha: 0.12), AppColors.cardBackground)
                      : AppColors.cardBackground,
              shadow: available,
            )
          : BoxDecoration(
        color: available ? AppColors.cardBackground : AppColors.surfaceLight,
        borderRadius: BorderRadius.circular(20),
        border: totalQty > 0
            ? Border.all(color: AppColors.purple.withValues(alpha: 0.45), width: 1.4)
            : null,
        boxShadow: [
          BoxShadow(
            color: totalQty > 0
                ? AppColors.purple.withValues(alpha: 0.12)
                : Colors.black.withValues(alpha: 0.05),
            blurRadius: 14,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(d.bold ? KDesign.radius : 20),
        onTap: available && customizable
            ? () => _showOptionsSheet(context)
            : null,
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              // Image
              ClipRRect(
                borderRadius: BorderRadius.circular(d.bold ? 8 : 16),
                child: SizedBox(
                  width: 88,
                  height: 88,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      MenuItemImage(item: item, available: available, optimizeWidth: 300),
                      if (available && (item.isBestSeller || item.isNew))
                        Positioned(
                          top: 4,
                          left: 4,
                          child: _ItemBadges(item: item),
                        ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 12),

              // Info
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.name,
                      style: TextStyle(
                        color: available
                            ? AppColors.textPrimary
                            : AppColors.textHint,
                        fontWeight: FontWeight.bold,
                        fontSize: 15,
                      ),
                    ),
                    if (item.description.isNotEmpty) ...[
                      const SizedBox(height: 3),
                      Text(
                        item.description,
                        style: TextStyle(
                          color: AppColors.textHint,
                          fontSize: 12,
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                    const SizedBox(height: 8),
                    if (!available)
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: AppColors.error.withOpacity(0.12),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: const Text(
                          'نفدت الكمية',
                          style: TextStyle(
                            color: AppColors.error,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      )
                    else
                      Row(
                        children: [
                          if (item.hasDiscount) ...[
                            Text(
                              '${item.price.toStringAsFixed(0)} ${AppStrings.sar}',
                              style: TextStyle(
                                color: AppColors.textHint,
                                fontSize: 11,
                                decoration: TextDecoration.lineThrough,
                              ),
                            ),
                            const SizedBox(width: 6),
                          ],
                          if (d.bold)
                            _PriceSticker(text: '${item.finalPrice.toStringAsFixed(0)} ${AppStrings.sar}')
                          else
                          Text(
                            '${item.finalPrice.toStringAsFixed(0)} ${AppStrings.sar}',
                            style: TextStyle(
                              color: AppColors.purple,
                              fontWeight: FontWeight.w800,
                              fontSize: 16,
                            ),
                          ),
                          if (item.hasDiscount) ...[
                            const SizedBox(width: 6),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 5, vertical: 1),
                              decoration: BoxDecoration(
                                color: AppColors.red,
                                borderRadius: BorderRadius.circular(4),
                              ),
                              child: Text(
                                '-${item.discountPercent!.toInt()}%',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 10,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                          ],
                          if (item.hasOptions) ...[
                            const SizedBox(width: 6),
                            Text(
                              'قابل للتخصيص',
                              style: TextStyle(
                                  color: AppColors.textHint, fontSize: 10),
                            ),
                          ],
                        ],
                      ),
                  ],
                ),
              ),

              const SizedBox(width: 8),

              // Add control
              if (!available)
                const SizedBox.shrink()
              else if (!customizable)
                totalQty == 0
                    ? _AddBtn(onTap: () => _quickAdd(context, cartNotifier, item))
                    : _QtyRow(
                        qty: totalQty,
                        onAdd: () => cartNotifier.addItem(item),
                        onRemove: () {
                          final entry = ref.read(cartProvider).firstWhere(
                              (c) => c.item.id == item.id,
                              orElse: () =>
                                  CartItem(item: item, quantity: 0));
                          cartNotifier.removeItem(entry.cartKey);
                        },
                      )
              else
                Stack(
                  clipBehavior: Clip.none,
                  children: [
                    _AddBtn(
                      onTap: () => _showOptionsSheet(context),
                      icon: Icons.tune,
                    ),
                    if (totalQty > 0)
                      Positioned(
                        top: -5,
                        left: -5,
                        child: Container(
                          width: 18,
                          height: 18,
                          decoration: BoxDecoration(
                            color: AppColors.red,
                            shape: BoxShape.circle,
                          ),
                          child: Center(
                            child: Text(
                              '$totalQty',
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: 10,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
            ],
          ),
        ),
      ),
    );

    final mainCard = glowColor != null
        ? _GlowBorder(color: glowColor, borderRadius: 20, child: card)
        : card;

    return Container(
      // مساحة للظل الصلب المزاح في نمط الملصق
      margin: d.bold
          ? const EdgeInsets.only(top: 6, bottom: 6 + KDesign.shadowOffset, right: KDesign.shadowOffset)
          : const EdgeInsets.symmetric(vertical: 5),
      child: mainCard,
    );
  }

  void _showOptionsSheet(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _OptionsSheet(item: item),
    );
  }

  Widget _placeholder() => Container(
        color: AppColors.surfaceLight,
        child: Icon(Icons.restaurant, color: AppColors.textHint, size: 32),
      );
}

// ── Grid card (طريقة عرض الأصناف: شبكة) ────────────────────────────────────────

class MenuItemGridCard extends ConsumerWidget {
  final MenuItemModel item;
  const MenuItemGridCard({super.key, required this.item});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final totalQty = ref.watch(cartProvider.select(
      (c) => c
          .where((i) => i.item.id == item.id)
          .fold(0, (s, c) => s + c.shownQuantity),
    ));
    final available = item.isAvailable;
    final d = KDesign.of(context);
    final glowColor = available && !d.bold ? _badgeGlowColor(item) : null;
    final radius = d.bold ? KDesign.radius : 18.0;

    final card = Container(
      decoration: d.bold
          ? d.box(
              color: !available
                  ? AppColors.surfaceLight
                  : totalQty > 0
                      ? Color.alphaBlend(d.accent.withValues(alpha: 0.12), AppColors.cardBackground)
                      : AppColors.cardBackground,
              shadow: available,
            )
          : BoxDecoration(
        color: available ? AppColors.cardBackground : AppColors.surfaceLight,
        borderRadius: BorderRadius.circular(18),
        border: totalQty > 0
            ? Border.all(color: AppColors.purple.withValues(alpha: 0.45), width: 1.4)
            : null,
        boxShadow: [
          BoxShadow(
            color: totalQty > 0
                ? AppColors.purple.withValues(alpha: 0.12)
                : Colors.black.withValues(alpha: 0.05),
            blurRadius: 14,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(radius),
        // البطاقة المضغوطة لا تتّسع لأزرار كمية كاملة، فأي تفاعل (لمس البطاقة،
        // زر الإضافة، أو شارة الكمية) يفتح صفحة الصنف الكاملة لإتمام/تعديل
        // الاختيار — بدل نافذة سفلية أو إضافة صامتة بلا وسيلة تعديل لاحقة
        onTap: available ? () => _openItemDetail(context) : null,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            AspectRatio(
              aspectRatio: 1.0,
              child: ClipRRect(
                borderRadius: BorderRadius.vertical(
                    top: Radius.circular(d.bold ? radius - KDesign.stroke : radius)),
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    MenuItemImage(item: item, available: available, optimizeWidth: 400),
                    if (!available)
                      Positioned(
                        top: 6,
                        right: 6,
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                          decoration: BoxDecoration(
                            color: AppColors.error.withOpacity(0.9),
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: const Text(
                            'نفدت الكمية',
                            style: TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.w600),
                          ),
                        ),
                      ),
                    if (available && (item.isBestSeller || item.isNew))
                      Positioned(
                        top: 6,
                        left: 6,
                        child: _ItemBadges(item: item),
                      ),
                  ],
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(10, 8, 10, 10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item.name,
                    style: TextStyle(
                      color: available ? AppColors.textPrimary : AppColors.textHint,
                      fontWeight: FontWeight.bold,
                      fontSize: 13,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      Expanded(
                        child: !available
                            ? const SizedBox.shrink()
                            : d.bold
                                ? Align(
                                    alignment: AlignmentDirectional.centerStart,
                                    child: _PriceSticker(
                                      text: '${item.finalPrice.toStringAsFixed(0)} ${AppStrings.sar}',
                                      small: true,
                                    ),
                                  )
                                : Text(
                                    '${item.finalPrice.toStringAsFixed(0)} ${AppStrings.sar}',
                                    style: TextStyle(
                                      color: AppColors.purple,
                                      fontWeight: FontWeight.bold,
                                      fontSize: 13,
                                    ),
                                  ),
                      ),
                      if (available)
                        totalQty == 0
                            ? _MiniAddBtn(onTap: () => _openItemDetail(context))
                            : _MiniQtyBadge(
                                qty: totalQty,
                                onTap: () => _openItemDetail(context),
                              ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );

    final mainCard = glowColor != null
        ? _GlowBorder(color: glowColor, borderRadius: 18, child: card)
        : card;

    return mainCard;
  }

  void _openItemDetail(BuildContext context) {
    context.push('/item/${item.id}');
  }

  Widget _placeholder() => Container(
        color: AppColors.surfaceLight,
        child: Icon(Icons.restaurant, color: AppColors.textHint, size: 32),
      );
}

// السعر داخل ملصق برتقالي بإطار (نمط الملصق الجريء)
class _PriceSticker extends StatelessWidget {
  final String text;
  final bool small;
  const _PriceSticker({required this.text, this.small = false});

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    return Container(
      padding: EdgeInsets.symmetric(horizontal: small ? 6 : 8, vertical: small ? 1 : 2),
      decoration: BoxDecoration(
        color: d.accent,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: d.ink, width: 1.5),
      ),
      child: Text(
        text,
        style: TextStyle(color: d.ink, fontWeight: FontWeight.w900, fontSize: small ? 12.5 : 15),
      ),
    );
  }
}

// لون الإطار المتحرك حول البطاقة يطابق لون شارتها — الأحمر لـ"جديد" له الأولوية عند اجتماع الشارتين
Color? _badgeGlowColor(MenuItemModel item) {
  if (item.isNew) return AppColors.red;
  if (item.isBestSeller) return AppColors.manjawi;
  return null;
}

// إطار متحرك ولامع يلتف حول بطاقة "الأكثر مبيعاً"/"جديد" بلون شارتها
class _GlowBorder extends StatefulWidget {
  final Color color;
  final double borderRadius;
  final Widget child;
  const _GlowBorder({
    required this.color,
    required this.borderRadius,
    required this.child,
  });

  @override
  State<_GlowBorder> createState() => _GlowBorderState();
}

class _GlowBorderState extends State<_GlowBorder> with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: const Duration(seconds: 3))
      ..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      child: widget.child,
      builder: (context, child) {
        return Container(
          padding: const EdgeInsets.all(2.2),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(widget.borderRadius + 2.2),
            gradient: SweepGradient(
              transform: GradientRotation(_controller.value * 2 * math.pi),
              colors: [
                widget.color.withValues(alpha: 0.15),
                widget.color,
                widget.color.withValues(alpha: 0.2),
                widget.color,
                widget.color.withValues(alpha: 0.15),
              ],
              stops: const [0.0, 0.25, 0.5, 0.75, 1.0],
            ),
            boxShadow: [
              BoxShadow(color: widget.color.withValues(alpha: 0.35), blurRadius: 10),
            ],
          ),
          child: child,
        );
      },
    );
  }
}

// شارات "الأكثر مبيعاً"/"جديد" أعلى-يسار صورة الصنف — لا تتعارض مع شارة "نفدت الكمية" أعلى-اليمين
class _ItemBadges extends StatelessWidget {
  final MenuItemModel item;
  const _ItemBadges({required this.item});

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (item.isBestSeller) _badge('الأكثر مبيعاً', AppColors.manjawi, d),
        if (item.isBestSeller && item.isNew) const SizedBox(height: 4),
        if (item.isNew) _badge('جديد', AppColors.red, d),
      ],
    );
  }

  Widget _badge(String text, Color color, KDesign d) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
        decoration: BoxDecoration(
          color: color,
          borderRadius: BorderRadius.circular(d.bold ? 4 : 6),
          border: d.bold ? Border.all(color: d.ink, width: 1.5) : null,
        ),
        child: Text(
          text,
          style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.bold),
        ),
      );
}

class _MiniAddBtn extends StatelessWidget {
  final VoidCallback onTap;
  const _MiniAddBtn({required this.onTap});

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    return Tooltip(
        message: 'إضافة للسلة',
        child: GestureDetector(
          onTap: onTap,
          child: Container(
            width: 34,
            height: 34,
            alignment: Alignment.center,
            decoration: d.bold
                ? BoxDecoration(
                    color: d.accent,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: d.ink, width: KDesign.stroke),
                    boxShadow: d.hardShadow(2),
                  )
                : BoxDecoration(
              color: AppColors.cardBackground,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: AppColors.purple, width: 1.6),
            ),
            child: Icon(Icons.add, color: d.bold ? d.ink : AppColors.purple, size: 17),
          ),
        ),
      );
  }
}

class _MiniQtyBadge extends StatelessWidget {
  final int qty;
  final VoidCallback onTap;
  const _MiniQtyBadge({required this.qty, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    return Tooltip(
        message: 'تعديل الكمية',
        child: GestureDetector(
          onTap: onTap,
          child: Container(
            constraints: const BoxConstraints(minWidth: 34, minHeight: 34),
            alignment: Alignment.center,
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: d.bold ? d.ink : AppColors.purple,
              borderRadius: BorderRadius.circular(d.bold ? 8 : 10),
            ),
            child: Text(
              '×$qty',
              style: TextStyle(
                  color: d.bold ? d.accent : Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
            ),
          ),
        ),
      );
  }
}

// ── Small reusable controls ───────────────────────────────────────────────────

class _AddBtn extends StatelessWidget {
  final VoidCallback onTap;
  final IconData icon;
  const _AddBtn({required this.onTap, this.icon = Icons.add});

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    return GestureDetector(
        onTap: onTap,
        child: Container(
          width: 40,
          height: 40,
          decoration: d.bold
              ? BoxDecoration(
                  color: d.accent,
                  borderRadius: BorderRadius.circular(KDesign.smallRadius),
                  border: Border.all(color: d.ink, width: KDesign.stroke),
                  boxShadow: d.hardShadow(2),
                )
              : BoxDecoration(
            color: AppColors.cardBackground,
            borderRadius: BorderRadius.circular(13),
            border: Border.all(color: AppColors.purple, width: 1.8),
          ),
          child: Icon(icon, color: d.bold ? d.ink : AppColors.purple, size: 21),
        ),
      );
  }
}

// حبة (pill) موحّدة للتحكم بالكمية — بنفس تصميم شاشة السلة، بدل زرّين دائريين منفصلين
class _QtyRow extends StatelessWidget {
  final int qty;
  final VoidCallback onAdd;
  final VoidCallback onRemove;
  const _QtyRow({required this.qty, required this.onAdd, required this.onRemove});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 2),
        alignment: Alignment.center,
        decoration: KDesign.of(context).bold
            ? BoxDecoration(
                color: AppColors.cardBackground,
                borderRadius: BorderRadius.circular(KDesign.smallRadius),
                border: Border.all(color: KDesign.of(context).ink, width: KDesign.stroke),
              )
            : BoxDecoration(
          color: AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(20),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            _PillIconButton(icon: Icons.remove, label: 'إنقاص الكمية', onTap: onRemove),
            SizedBox(
              width: 24,
              child: Text(
                '$qty',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: AppColors.textPrimary,
                  fontWeight: FontWeight.bold,
                  fontSize: 14,
                ),
              ),
            ),
            _PillIconButton(icon: Icons.add, label: 'زيادة الكمية', onTap: onAdd),
          ],
        ),
      );
}

class _PillIconButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;
  const _PillIconButton({required this.icon, required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: label,
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Container(
          width: 38,
          height: 38,
          alignment: Alignment.center,
          child: Icon(icon, color: AppColors.textPrimary, size: 16),
        ),
      ),
    );
  }
}

// عدّاد مصغّر داخل صف الخيار (للمجموعات التي تسمح بزيادة العدد) — أصغر من
// _QtyRow حتى لا يكبّر ارتفاع صف الخيار
class _OptionQtyStepper extends StatelessWidget {
  final int qty;
  final VoidCallback onAdd;
  final VoidCallback onRemove;
  const _OptionQtyStepper({required this.qty, required this.onAdd, required this.onRemove});

  Widget _btn(IconData icon, String label, VoidCallback onTap) => Tooltip(
        message: label,
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: onTap,
          child: SizedBox(
            width: 28,
            height: 28,
            child: Icon(icon, color: AppColors.purple, size: 16),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) => Container(
        decoration: BoxDecoration(
          color: AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(14),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            _btn(Icons.remove, 'إنقاص', onRemove),
            SizedBox(
              width: 20,
              child: Text(
                '$qty',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: AppColors.textPrimary,
                  fontWeight: FontWeight.bold,
                  fontSize: 13,
                ),
              ),
            ),
            _btn(Icons.add, 'زيادة', onAdd),
          ],
        ),
      );
}

// ── Options bottom sheet ──────────────────────────────────────────────────────

class _OptionsSheet extends StatelessWidget {
  final MenuItemModel item;
  const _OptionsSheet({required this.item});

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    return Container(
      constraints:
          BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.88),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.vertical(top: Radius.circular(d.bold ? 16 : 24)),
        border: d.bold ? Border(top: d.side, left: d.side, right: d.side) : null,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Handle
          Container(
            margin: const EdgeInsets.only(top: 10),
            width: 36,
            height: 4,
            decoration: BoxDecoration(
              color: d.bold ? d.ink : AppColors.surfaceLight,
              borderRadius: BorderRadius.circular(2),
            ),
          ),

          // Header
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        item.name,
                        style: TextStyle(
                          color: AppColors.textPrimary,
                          fontSize: d.bold ? 20 : 18,
                          fontWeight: d.bold ? FontWeight.w900 : FontWeight.bold,
                        ),
                      ),
                      if (d.bold) ...[
                        const SizedBox(height: 6),
                        _PriceSticker(text: '${item.finalPrice.toStringAsFixed(0)} ${AppStrings.sar}'),
                      ] else
                      Text(
                        '${item.finalPrice.toStringAsFixed(0)} ${AppStrings.sar}',
                        style: TextStyle(
                          color: AppColors.purple,
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: Icon(Icons.close, color: AppColors.textHint),
                ),
              ],
            ),
          ),

          Divider(color: AppColors.surfaceLight, height: 16),

          Flexible(child: ItemOptionsView(item: item)),
        ],
      ),
    );
  }
}

// محتوى اختيار الخيارات + عداد الكمية + زر الإضافة — مشترك بين النافذة
// السفلية المختصرة (_OptionsSheet) وصفحة تفاصيل الصنف الكاملة
// (ItemDetailScreen)، لتفادي تكرار منطق الحالة والتسعير بينهما
class ItemOptionsView extends ConsumerStatefulWidget {
  final MenuItemModel item;
  // true لصفحة كاملة (تملأ الارتفاع المتاح)، false لنافذة سفلية (تتقلّص حسب المحتوى)
  final bool asPage;
  // محتوى يُعرض فوق قائمة الخيارات ويتمرّر معها (صورة الصنف وتفاصيله في
  // الصفحة الكاملة) بدل أن يبقى ثابتاً بمعزل عن التمرير ويسرق مساحة دائمة
  final Widget? header;
  const ItemOptionsView({super.key, required this.item, this.asPage = false, this.header});

  @override
  ConsumerState<ItemOptionsView> createState() => _ItemOptionsViewState();
}

class _ItemOptionsViewState extends ConsumerState<ItemOptionsView> {
  final Map<String, Set<String>> _selections = {};
  // عدد كل خيار مختار في المجموعات التي تسمح بزيادة العدد (allowQuantity)،
  // بمفتاح "groupId/optionId" — غيابه يعني 1
  final Map<String, int> _optionQty = {};
  final Map<String, GlobalKey> _groupKeys = {};
  final _noteCtrl = TextEditingController();
  int _qty = 1;
  // الوجبة المختارة على هذا الصنف (بطاطس ومشروب...)، تُضاف معه كأنها من خياراته
  CartCombo? _combo;
  // مجموعة إجبارية ناقصة يُشار إليها بالأحمر بعد محاولة إضافة فاشلة — تُمسح
  // تلقائياً بمجرد أي اختيار جديد من المستخدم
  String? _invalidGroupId;

  @override
  void initState() {
    super.initState();
    for (final group in widget.item.optionGroups) {
      _groupKeys[group.id] = GlobalKey();
      _selections[group.id] = _defaultSelectionFor(group);
    }
  }

  @override
  void dispose() {
    _noteCtrl.dispose();
    super.dispose();
  }

  Set<String> _defaultSelectionFor(OptionGroup group) {
    if (group.type == OptionGroupType.single && group.required && group.availableOptions.isNotEmpty) {
      return {group.availableOptions.first.id};
    }
    return {};
  }

  // ─── منطق الخيارات الذكية ────────────────────────────────────────────────────
  // سادة/ساده → تحديد كل "بدون*" تلقائياً + إلغاء "كل شيء/كل شي"
  // إلغاء أي "بدون*" → إلغاء "سادة/ساده" تلقائياً
  // كل شيء/كل شي ↔ سادة/ساده لا يجتمعان
  void _applySmartLogic(OptionGroup group, Set<String> sel, String tappedId) {
    if (group.type != OptionGroupType.multiple) return;

    bool isSada(String n) {
      final t = n.trim();
      return t == 'سادة' || t == 'ساده';
    }
    bool isBadoun(String n) => n.trimLeft().startsWith('بدون');
    bool isKullShay(String n) {
      final t = n.trim();
      return t == 'كل شيء' || t == 'كل شي';
    }

    final tappedOpt = group.availableOptions.firstWhere((o) => o.id == tappedId, orElse: () => group.availableOptions.first);
    final nowSelected = sel.contains(tappedId);

    if (nowSelected && isSada(tappedOpt.name)) {
      for (final o in group.availableOptions) {
        if (isBadoun(o.name)) sel.add(o.id);
        if (isKullShay(o.name)) sel.remove(o.id);
      }
    } else if (!nowSelected && isSada(tappedOpt.name)) {
      for (final o in group.availableOptions) {
        if (isBadoun(o.name)) sel.remove(o.id);
      }
    } else if (!nowSelected && isBadoun(tappedOpt.name)) {
      for (final o in group.availableOptions) {
        if (isSada(o.name)) sel.remove(o.id);
      }
    } else if (nowSelected && isKullShay(tappedOpt.name)) {
      for (final o in group.availableOptions) {
        if (isSada(o.name) || isBadoun(o.name)) sel.remove(o.id);
      }
    } else if (nowSelected && isBadoun(tappedOpt.name)) {
      // اختيار "كل شيء" لا يجتمع مع "بدون*" — أزل "كل شيء" إن كان محدداً
      for (final o in group.availableOptions) {
        if (isKullShay(o.name)) sel.remove(o.id);
      }
    }
  }

  int _qtyOf(OptionGroup group, String optId) =>
      group.allowQuantity ? (_optionQty['${group.id}/$optId'] ?? 1) : 1;

  void _setOptionQty(OptionGroup group, String optId, int qty) {
    setState(() {
      if (qty <= 0) {
        // الإنقاص تحت 1 يُلغي اختيار الخيار نفسه
        final s = Set<String>.from(_selections[group.id] ?? {});
        s.remove(optId);
        _applySmartLogic(group, s, optId);
        _selections[group.id] = s;
        _optionQty.remove('${group.id}/$optId');
      } else {
        _optionQty['${group.id}/$optId'] = qty;
      }
    });
  }

  double get _extraTotal {
    double extra = 0;
    for (final group in widget.item.optionGroups) {
      final selected = _selections[group.id] ?? {};
      for (final opt in group.options) {
        if (selected.contains(opt.id)) extra += opt.priceAdjustment * _qtyOf(group, opt.id);
      }
    }
    return extra;
  }

  double get _unitPrice =>
      widget.item.chargedBasePrice + _extraTotal + (_combo?.price ?? 0);

  // يفتح الوجبة: أول ضغطة لاختيارها، والضغطة التالية لتعديل ما بداخلها أو إلغائها
  Future<void> _openCombo(ComboModel combo) async {
    final current = _combo?.comboId == combo.id ? _combo : null;
    final pick = await pickComboForItem(
      context,
      combo,
      selected: current != null,
      optionItemId: current?.optionItemId,
    );
    if (pick == null || !mounted) return;
    if (pick.removed) {
      setState(() => _combo = null);
      return;
    }
    final items = ref.read(menuItemsStreamProvider(null)).valueOrNull ?? const <MenuItemModel>[];
    String? nameOf(String id) => items.where((i) => i.id == id).firstOrNull?.name;
    setState(() => _combo = CartCombo(
          comboId: combo.id,
          name: combo.name,
          price: combo.price,
          optionItemId: pick.optionItemId,
          contents: [
            if (pick.optionItemId != null) nameOf(pick.optionItemId!) ?? '',
          ].where((n) => n.isNotEmpty).toList(),
        ));
  }

  Widget _buildCombos(List<ComboModel> combos) {
    return Padding(
      padding: const EdgeInsets.only(top: 4, bottom: 12),
      child: Wrap(
        spacing: 8,
        runSpacing: 8,
        children: combos.map((combo) {
          final selected = _combo?.comboId == combo.id;
          final fg = selected ? Colors.white : AppColors.purple;
          return GestureDetector(
            onTap: () => _openCombo(combo),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 150),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
              decoration: BoxDecoration(
                color: selected ? AppColors.purple : AppColors.purple.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(22),
                border: Border.all(
                    color: selected ? AppColors.purple : AppColors.purple.withValues(alpha: 0.4)),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(selected ? Icons.check_circle : Icons.add_circle_outline,
                      color: fg, size: 17),
                  const SizedBox(width: 6),
                  Flexible(
                    child: Text(
                      selected ? _combo!.summary : combo.name,
                      style: TextStyle(color: fg, fontSize: 13, fontWeight: FontWeight.w600),
                    ),
                  ),
                  if (selected && _qty > 1) ...[
                    const SizedBox(width: 4),
                    Text(
                      '×$_qty',
                      style: TextStyle(color: fg.withValues(alpha: 0.85), fontSize: 12, fontWeight: FontWeight.bold),
                    ),
                  ],
                  const SizedBox(width: 6),
                  Text(
                    '+${combo.price.toStringAsFixed(0)} ${AppStrings.sar}',
                    style: TextStyle(color: fg.withValues(alpha: 0.85), fontSize: 12),
                  ),
                ],
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
  double get _totalPrice => _unitPrice * _qty;

  void _addToCart() {
    final selectedGroups = <SelectedOptionGroup>[];
    for (final group in widget.item.optionGroups) {
      final selectedIds = _selections[group.id] ?? {};
      if (selectedIds.isEmpty) continue;
      final selectedOpts =
          group.options.where((o) => selectedIds.contains(o.id)).toList();
      // العدد يُضمَّن في المعرّف (لتمييز "×2 جبن" عن "جبن" كعنصرين مختلفين
      // في السلة) وفي الاسم (ليظهر للمطبخ والفاتورة دون تعديل نموذج الطلب)
      selectedGroups.add(SelectedOptionGroup(
        groupId: group.id,
        groupName: group.name,
        selectedIds: selectedOpts.map((o) {
          final q = _qtyOf(group, o.id);
          return q > 1 ? '${o.id}*$q' : o.id;
        }).toList(),
        selectedNames: selectedOpts.map((o) {
          final q = _qtyOf(group, o.id);
          return group.allowQuantity || widget.item.excludeBasePrice
              ? '×$q ${o.name}'
              : o.name;
        }).toList(),
        totalExtra: selectedOpts.fold(
            0.0, (s, o) => s + o.priceAdjustment * _qtyOf(group, o.id)),
      ));
    }

    final notifier = ref.read(cartProvider.notifier);
    final note = _noteCtrl.text.trim().isEmpty ? null : _noteCtrl.text.trim();
    for (int i = 0; i < _qty; i++) {
      notifier.addItem(widget.item, selectedGroups, note, _combo);
    }

    final messenger = ScaffoldMessenger.of(context);
    final name = widget.item.name;
    final qty = _qty;
    Navigator.pop(context);

    messenger.showSnackBar(SnackBar(
      content: Text('تمت إضافة $qty $name للسلة'),
      backgroundColor: AppColors.success,
      duration: const Duration(seconds: 2),
    ));
  }

  // يحاول الإضافة؛ إن كانت مجموعة إجبارية ناقصة يُمرَّر إليها ويُبرزها
  // بالأحمر مؤقتاً بدل تعطيل الزر بنص طويل — الزر نفسه يبقى بمظهر واحد ثابت دائماً
  void _attemptAddToCart() {
    for (final group in widget.item.optionGroups) {
      if (group.required && (_selections[group.id]?.isEmpty ?? true)) {
        setState(() => _invalidGroupId = group.id);
        final ctx = _groupKeys[group.id]?.currentContext;
        if (ctx != null) {
          Scrollable.ensureVisible(
            ctx,
            duration: const Duration(milliseconds: 350),
            curve: Curves.easeInOut,
            alignment: 0.1,
          );
        }
        return;
      }
    }
    _addToCart();
  }

  Widget _buildSuggestedItems() {
    final itemsAsync = ref.watch(adminMenuItemsProvider);
    return itemsAsync.maybeWhen(
      data: (items) {
        final byId = {for (final it in items) it.id: it};
        final suggested = widget.item.suggestedItemIds
            .map((id) => byId[id])
            .whereType<MenuItemModel>()
            .toList();
        if (suggested.isEmpty) return const SizedBox.shrink();
        return Padding(
          padding: const EdgeInsets.only(top: 6, bottom: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('غالباً ما يُطلب معه',
                  style: TextStyle(
                      color: AppColors.textPrimary, fontSize: 15, fontWeight: FontWeight.bold)),
              const SizedBox(height: 10),
              // نفس حجم بطاقات القائمة الأساسية (MenuItemGridCard بعرض 140
              // وارتفاع 190) المستخدَم أيضاً في قسم "الأكثر مبيعاً" بالصفحة
              // الرئيسية، بدل بطاقة مصغّرة مخصَّصة بحجم مختلف عن بقية التطبيق
              SizedBox(
                height: 216,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: suggested.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 10),
                  itemBuilder: (_, i) =>
                      SizedBox(width: 140, child: MenuItemGridCard(item: suggested[i])),
                ),
              ),
            ],
          ),
        );
      },
      orElse: () => const SizedBox.shrink(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    final combos = ref.watch(activeCombosProvider).valueOrNull
            ?.where((c) => c.linkedItemIds.contains(widget.item.id))
            .toList() ??
        const <ComboModel>[];
    // الوجبة المختارة قد تتوقف والصفحة مفتوحة، فيُلغى اختيارها
    if (_combo != null && !combos.any((c) => c.id == _combo!.comboId)) _combo = null;

    final optionsList = ListView(
      padding: const EdgeInsets.symmetric(horizontal: 20),
      shrinkWrap: !widget.asPage,
      children: [
        // يُلغي حشوة القائمة الأفقية لهذا العنصر تحديداً حتى تمتد صورة
        // الصنف بعرض الشاشة الكامل رغم أن كل عناصر القائمة الأخرى محشوّة
        if (widget.header != null)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: -20),
            child: widget.header,
          ),
        if (combos.isNotEmpty) _buildCombos(combos),
        ...widget.item.optionGroups.map((group) {
        final isInvalid = _invalidGroupId == group.id;
        return AnimatedContainer(
          key: _groupKeys[group.id],
          duration: const Duration(milliseconds: 200),
          margin: const EdgeInsets.only(bottom: 4),
          padding: isInvalid ? const EdgeInsets.all(10) : EdgeInsets.zero,
          decoration: BoxDecoration(
            color: isInvalid ? AppColors.error.withValues(alpha: 0.06) : null,
            borderRadius: BorderRadius.circular(10),
            border: isInvalid ? Border.all(color: AppColors.error, width: 1.3) : null,
          ),
          child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    group.name,
                    style: TextStyle(
                      color: isInvalid ? AppColors.error : AppColors.textPrimary,
                      fontSize: 15,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                  decoration: BoxDecoration(
                    color: isInvalid
                        ? AppColors.error.withValues(alpha: 0.15)
                        : group.required
                            ? AppColors.manjawi.withValues(alpha: 0.15)
                            : AppColors.surfaceLight,
                    borderRadius: BorderRadius.circular(5),
                  ),
                  child: Text(
                    isInvalid ? 'مطلوب اختياره' : (group.required ? 'إجباري' : 'اختياري'),
                    style: TextStyle(
                      color: isInvalid
                          ? AppColors.error
                          : (group.required ? AppColors.manjawi : AppColors.textHint),
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            ...group.availableOptions.map((opt) {
              final selected = _selections[group.id]?.contains(opt.id) ?? false;
              return GestureDetector(
                onTap: () => setState(() {
                  if (group.type == OptionGroupType.single) {
                    _selections[group.id] = selected ? {} : {opt.id};
                  } else {
                    final s = Set<String>.from(_selections[group.id] ?? {});
                    selected ? s.remove(opt.id) : s.add(opt.id);
                    _applySmartLogic(group, s, opt.id);
                    _selections[group.id] = s;
                  }
                  // أي خيار لم يعد مختاراً يعود عدده لـ 1 عند اختياره مجدداً
                  final nowSelected = _selections[group.id] ?? const <String>{};
                  _optionQty.removeWhere((k, _) =>
                      k.startsWith('${group.id}/') &&
                      !nowSelected.contains(k.substring(group.id.length + 1)));
                  if (_invalidGroupId == group.id) _invalidGroupId = null;
                }),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 150),
                  margin: const EdgeInsets.only(bottom: 6),
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
                  decoration: d.bold
                      ? BoxDecoration(
                          color: selected
                              ? Color.alphaBlend(d.accent.withValues(alpha: 0.22), AppColors.cardBackground)
                              : AppColors.cardBackground,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: selected ? d.ink : d.ink.withValues(alpha: 0.25),
                            width: KDesign.stroke,
                          ),
                        )
                      : BoxDecoration(
                    color: selected
                        ? AppColors.purple.withValues(alpha: 0.1)
                        : AppColors.cardBackground,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(
                      color: selected ? AppColors.purple : AppColors.surfaceLight,
                      width: selected ? 1.5 : 1,
                    ),
                  ),
                  child: Row(
                    children: [
                      Icon(
                        group.type == OptionGroupType.single
                            ? (selected
                                ? Icons.radio_button_checked
                                : Icons.radio_button_unchecked)
                            : (selected
                                ? Icons.check_box
                                : Icons.check_box_outline_blank),
                        color: selected
                            ? (d.bold ? d.ink : AppColors.purple)
                            : AppColors.textHint,
                        size: 18,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          opt.name,
                          style: TextStyle(
                            color: selected
                                ? AppColors.textPrimary
                                : AppColors.textSecondary,
                            fontWeight: selected ? FontWeight.w600 : FontWeight.normal,
                            fontSize: 14,
                          ),
                        ),
                      ),
                      if (opt.priceAdjustment != 0 || group.showFree)
                        Text(
                          opt.priceAdjustment == 0
                              ? 'مجاناً'
                              : '${opt.priceAdjustment > 0 ? '+' : ''}${opt.priceAdjustment.toStringAsFixed(0)} ${AppStrings.sar}',
                          style: TextStyle(
                            color: opt.priceAdjustment >= 0
                                ? AppColors.success
                                : AppColors.textHint,
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      if (group.allowQuantity && selected) ...[
                        const SizedBox(width: 8),
                        _OptionQtyStepper(
                          qty: _qtyOf(group, opt.id),
                          onRemove: () =>
                              _setOptionQty(group, opt.id, _qtyOf(group, opt.id) - 1),
                          onAdd: () =>
                              _setOptionQty(group, opt.id, _qtyOf(group, opt.id) + 1),
                        ),
                      ],
                    ],
                  ),
                ),
              );
            }),
            const SizedBox(height: 8),
          ],
          ),
        );
        }),
        // ── حقل الملاحظة ──────────────────────────────────────────────────────
        Padding(
          padding: const EdgeInsets.only(top: 8, bottom: 4),
          child: TextField(
            controller: _noteCtrl,
            maxLines: 2,
            maxLength: 120,
            textDirection: TextDirection.rtl,
            decoration: d.bold
                ? InputDecoration(
                    hintText: 'ملاحظة خاصة (اختياري)...',
                    prefixIcon: Icon(Icons.edit_note_outlined, color: AppColors.textHint, size: 20),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    counterStyle: TextStyle(color: AppColors.textHint, fontSize: 11),
                  )
                : InputDecoration(
              hintText: 'ملاحظة خاصة (اختياري)...',
              prefixIcon: Icon(Icons.edit_note_outlined,
                  color: AppColors.textHint, size: 20),
              filled: true,
              fillColor: AppColors.inputField,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: BorderSide(color: AppColors.inputFieldBorder),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: BorderSide(color: AppColors.inputFieldBorder),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide:
                    BorderSide(color: AppColors.purple, width: 1.5),
              ),
              contentPadding:
                  const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              counterStyle:
                  TextStyle(color: AppColors.textHint, fontSize: 11),
            ),
          ),
        ),
        if (widget.item.suggestedItemIds.isNotEmpty) _buildSuggestedItems(),
      ],
    );

    // صف واحد بنفس الارتفاع لكليهما: عدّاد الكمية (يمين، عرض ثابت) وزر
    // الإضافة (يسار، أعرض) — بدل عمود بزر منفصل يتغيّر نصه ولونه حسب
    // اكتمال الاختيارات؛ الزر الآن ثابت المظهر دائماً، والتحقق يتم عبر
    // _attemptAddToCart (تمرير + إبراز أحمر للمجموعة الناقصة بدل تعطيله)
    final footer = Container(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
      decoration: d.bold
          ? BoxDecoration(color: AppColors.surface, border: Border(top: d.side))
          : BoxDecoration(
        color: AppColors.surface,
        boxShadow: [
          BoxShadow(color: Colors.black26, blurRadius: 10, offset: Offset(0, -3))
        ],
      ),
      child: IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // صنف لا يُحتسب سعره: الكمية هي عدد كل خيار أعلاه، فلا عدّاد عام له
            if (!widget.item.excludeBasePrice) ...[
              _QtyRow(
                qty: _qty,
                onRemove: () {
                  if (_qty > 1) setState(() => _qty--);
                },
                onAdd: () => setState(() => _qty++),
              ),
              const SizedBox(width: 12),
            ],
            Expanded(
              child: ElevatedButton(
                onPressed: _attemptAddToCart,
                // في نمط الملصق يأخذ الزر شكله من السمة (برتقالي بإطار)
                style: d.bold ? null : ElevatedButton.styleFrom(
                  backgroundColor: AppColors.purple,
                ),
                child: Text(
                  'أضف للسلة — ${_totalPrice.toStringAsFixed(0)} ${AppStrings.sar}',
                  style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ),
          ],
        ),
      ),
    );

    return Column(
      mainAxisSize: widget.asPage ? MainAxisSize.max : MainAxisSize.min,
      children: [
        widget.asPage ? Expanded(child: optionsList) : Flexible(child: optionsList),
        footer,
      ],
    );
  }
}

// ── زر التركيبة (يظهر تحت كرت الصنف المرتبط به) ────────────────────────────

class _ComboChip extends StatelessWidget {
  final ComboModel combo;
  const _ComboChip({required this.combo});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => showComboSheet(context, combo),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: AppColors.purple.withOpacity(0.08),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: AppColors.purple.withOpacity(0.35)),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.local_offer_outlined, color: AppColors.purple, size: 14),
            const SizedBox(width: 5),
            Text(
              combo.name,
              style: TextStyle(
                color: AppColors.purple,
                fontSize: 12,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(width: 5),
            Text(
              '· ${combo.price.toStringAsFixed(0)} ${AppStrings.sar}',
              style: TextStyle(
                color: AppColors.purple.withOpacity(0.7),
                fontSize: 11,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
