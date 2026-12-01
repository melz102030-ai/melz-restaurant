import 'package:flutter/material.dart';
import '../config/tenant.dart';
import '../constants/app_colors.dart';

/// لغة تصميم موقع العميل. "soft" لميلز (الحالي)، و"bold" لكبابجي: ملصق جريء
/// بإطارات داكنة سميكة، وظلال صلبة مزاحة بلا تمويه، وألوان مسطحة بلا تدرجات.
/// تُفعَّل لصفحات العميل فقط عبر [CustomerDesignScope]، فلا تصل للإدارة والمطبخ.
class KDesign extends ThemeExtension<KDesign> {
  final bool bold;
  const KDesign({required this.bold});

  static const soft = KDesign(bold: false);

  static KDesign of(BuildContext context) => Theme.of(context).extension<KDesign>() ?? soft;

  static const double stroke = 2;
  static const double radius = 12;
  static const double smallRadius = 10;
  static const double shadowOffset = 3;

  /// لون الإطارات والظلال: لون النص من إعدادات المظهر
  Color get ink => AppColors.textPrimary;

  /// لون التعبئة البارز: اللون الثانوي من إعدادات المظهر (برتقالي الشعار في كبابجي)
  Color get accent => AppColors.manjawi;

  BorderSide get side => BorderSide(color: ink, width: stroke);

  List<BoxShadow> hardShadow([double offset = shadowOffset]) =>
      [BoxShadow(color: ink, offset: Offset(offset, offset), blurRadius: 0)];

  BoxDecoration box({Color? color, double radius = KDesign.radius, bool shadow = true}) => BoxDecoration(
        color: color ?? AppColors.cardBackground,
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(color: ink, width: stroke),
        boxShadow: shadow ? hardShadow() : null,
      );

  @override
  KDesign copyWith({bool? bold}) => KDesign(bold: bold ?? this.bold);

  @override
  KDesign lerp(KDesign? other, double t) => t < 0.5 ? this : (other ?? this);
}

/// يطبّق لغة تصميم المطعم على صفحة عميل. في ميلز يعيد الصفحة كما هي.
class CustomerDesignScope extends StatelessWidget {
  final Widget child;
  const CustomerDesignScope({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    if (Tenant.design != 'bold') return child;
    return Theme(data: boldCustomerTheme(Theme.of(context)), child: child);
  }
}

ThemeData boldCustomerTheme(ThemeData base) {
  const d = KDesign(bold: true);
  final ink = d.ink;
  final side = d.side;
  final small = BorderRadius.circular(KDesign.smallRadius);
  final big = BorderRadius.circular(KDesign.radius);
  OutlineInputBorder field(Color color) =>
      OutlineInputBorder(borderRadius: small, borderSide: BorderSide(color: color, width: KDesign.stroke));

  return base.copyWith(
    extensions: [d],
    appBarTheme: base.appBarTheme.copyWith(
      backgroundColor: AppColors.background,
      shape: Border(bottom: side),
    ),
    cardTheme: base.cardTheme.copyWith(
      shape: RoundedRectangleBorder(borderRadius: big, side: side),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: (base.elevatedButtonTheme.style ?? const ButtonStyle()).copyWith(
        backgroundColor: WidgetStateProperty.resolveWith((s) =>
            s.contains(WidgetState.disabled) ? AppColors.surfaceLight : d.accent),
        foregroundColor: WidgetStateProperty.resolveWith((s) =>
            s.contains(WidgetState.disabled) ? AppColors.textHint : ink),
        side: WidgetStatePropertyAll(side),
        shape: WidgetStatePropertyAll(RoundedRectangleBorder(borderRadius: small)),
        elevation: const WidgetStatePropertyAll(0),
        textStyle: WidgetStatePropertyAll(
          (base.elevatedButtonTheme.style?.textStyle?.resolve({}) ?? const TextStyle())
              .copyWith(fontWeight: FontWeight.w800),
        ),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: (base.outlinedButtonTheme.style ?? const ButtonStyle()).copyWith(
        foregroundColor: WidgetStatePropertyAll(ink),
        backgroundColor: WidgetStatePropertyAll(AppColors.cardBackground),
        side: WidgetStatePropertyAll(side),
        shape: WidgetStatePropertyAll(RoundedRectangleBorder(borderRadius: small)),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(foregroundColor: ink),
    ),
    inputDecorationTheme: base.inputDecorationTheme.copyWith(
      fillColor: AppColors.cardBackground,
      border: field(ink),
      enabledBorder: field(ink),
      focusedBorder: field(d.accent),
      errorBorder: field(AppColors.error),
    ),
    chipTheme: base.chipTheme.copyWith(
      shape: RoundedRectangleBorder(borderRadius: small, side: side),
    ),
    dialogTheme: base.dialogTheme.copyWith(
      elevation: 0,
      shape: RoundedRectangleBorder(borderRadius: big, side: side),
    ),
    snackBarTheme: base.snackBarTheme.copyWith(
      shape: RoundedRectangleBorder(borderRadius: small, side: side),
    ),
    dividerTheme: base.dividerTheme.copyWith(color: ink.withValues(alpha: 0.12)),
  );
}
