import 'package:flutter/material.dart';
import '../config/tenant.dart';
import '../constants/app_colors.dart';

/// لغة تصميم موقع العميل. "soft" لميلز (الحالي)، و"modern" لكبابجي: حديث وأنيق،
/// مساحات واسعة، بلا إطارات، ظلال ناعمة جداً، خطوط فاصلة رفيعة، وصور كبيرة.
/// تُفعَّل لصفحات العميل فقط عبر [CustomerDesignScope]، فلا تصل للإدارة والمطبخ.
class KDesign extends ThemeExtension<KDesign> {
  final bool modern;
  const KDesign({required this.modern});

  static const soft = KDesign(modern: false);

  static KDesign of(BuildContext context) => Theme.of(context).extension<KDesign>() ?? soft;

  static const double stroke = 1;
  static const double radius = 18;
  static const double smallRadius = 12;
  static const double shadowOffset = 0;

  /// لون النص الأساسي
  Color get ink => AppColors.textPrimary;

  /// لمسة اللون الثانوي (برتقالي الشعار في كبابجي) للتفاصيل الصغيرة فقط
  Color get accent => AppColors.manjawi;

  /// خلفية هادئة للشرائح والحقول والعناصر غير المختارة
  Color get fill => Color.lerp(AppColors.background, ink, 0.05)!;

  /// خط فاصل رفيع
  Color get hairline => ink.withValues(alpha: 0.08);

  BorderSide get side => BorderSide(color: hairline, width: stroke);

  List<BoxShadow> shadow([double _ = 0]) => [
        BoxShadow(color: Colors.black.withValues(alpha: 0.06), blurRadius: 24, offset: const Offset(0, 8)),
      ];

  BoxDecoration box({Color? color, double radius = KDesign.radius, bool shadow = true}) => BoxDecoration(
        color: color ?? AppColors.cardBackground,
        borderRadius: BorderRadius.circular(radius),
        boxShadow: shadow ? this.shadow() : null,
      );

  @override
  KDesign copyWith({bool? modern}) => KDesign(modern: modern ?? this.modern);

  @override
  KDesign lerp(KDesign? other, double t) => t < 0.5 ? this : (other ?? this);
}

/// يطبّق لغة تصميم المطعم على صفحة عميل. في ميلز يعيد الصفحة كما هي.
class CustomerDesignScope extends StatelessWidget {
  final Widget child;
  const CustomerDesignScope({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    if (Tenant.design != 'modern') return child;
    return Theme(data: modernCustomerTheme(Theme.of(context)), child: child);
  }
}

ThemeData modernCustomerTheme(ThemeData base) {
  const d = KDesign(modern: true);
  final ink = d.ink;
  final small = BorderRadius.circular(KDesign.smallRadius + 2);
  final big = BorderRadius.circular(KDesign.radius + 6);
  OutlineInputBorder field([Color? color]) => OutlineInputBorder(
        borderRadius: small,
        borderSide: color == null ? BorderSide.none : BorderSide(color: color, width: 1.5),
      );

  return base.copyWith(
    extensions: [d],
    appBarTheme: base.appBarTheme.copyWith(
      backgroundColor: AppColors.background,
      scrolledUnderElevation: 0,
    ),
    cardTheme: base.cardTheme.copyWith(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(KDesign.radius)),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: (base.elevatedButtonTheme.style ?? const ButtonStyle()).copyWith(
        backgroundColor: WidgetStateProperty.resolveWith((s) =>
            s.contains(WidgetState.disabled) ? d.fill : AppColors.purple),
        foregroundColor: WidgetStateProperty.resolveWith((s) =>
            s.contains(WidgetState.disabled) ? AppColors.textHint : Colors.white),
        shape: WidgetStatePropertyAll(RoundedRectangleBorder(borderRadius: small)),
        padding: const WidgetStatePropertyAll(EdgeInsets.symmetric(horizontal: 24, vertical: 16)),
        elevation: const WidgetStatePropertyAll(0),
        textStyle: WidgetStatePropertyAll(
          (base.elevatedButtonTheme.style?.textStyle?.resolve({}) ?? const TextStyle())
              .copyWith(fontWeight: FontWeight.w700),
        ),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: (base.outlinedButtonTheme.style ?? const ButtonStyle()).copyWith(
        foregroundColor: WidgetStatePropertyAll(ink),
        side: WidgetStatePropertyAll(BorderSide(color: ink.withValues(alpha: 0.15))),
        shape: WidgetStatePropertyAll(RoundedRectangleBorder(borderRadius: small)),
      ),
    ),
    textButtonTheme: TextButtonThemeData(style: TextButton.styleFrom(foregroundColor: ink)),
    inputDecorationTheme: base.inputDecorationTheme.copyWith(
      fillColor: d.fill,
      border: field(),
      enabledBorder: field(),
      focusedBorder: field(ink.withValues(alpha: 0.3)),
      errorBorder: field(AppColors.error),
    ),
    chipTheme: base.chipTheme.copyWith(
      shape: const StadiumBorder(),
      side: BorderSide.none,
    ),
    dialogTheme: base.dialogTheme.copyWith(
      elevation: 0,
      shape: RoundedRectangleBorder(borderRadius: big),
    ),
    bottomSheetTheme: const BottomSheetThemeData(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
    ),
    snackBarTheme: base.snackBarTheme.copyWith(
      shape: RoundedRectangleBorder(borderRadius: small),
    ),
    dividerTheme: base.dividerTheme.copyWith(color: d.hairline),
  );
}
