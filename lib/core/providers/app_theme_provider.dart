import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/app_theme_settings.dart';
import '../services/app_theme_service.dart';

final appThemeStreamProvider = StreamProvider<AppThemeSettings>((ref) {
  return AppThemeService.streamTheme();
});

// مظهر المطعم المحمَّل قبل بدء التطبيق (يُمرَّر من main) حتى يصل البث من Firestore
final initialAppThemeProvider = Provider<AppThemeSettings>((ref) => const AppThemeSettings());

final appThemeProvider = Provider<AppThemeSettings>((ref) {
  return ref.watch(appThemeStreamProvider).maybeWhen(
        data: (t) => t,
        orElse: () => ref.watch(initialAppThemeProvider),
      );
});
