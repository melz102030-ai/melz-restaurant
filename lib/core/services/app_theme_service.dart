import 'dart:async';
import 'dart:convert';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/app_theme_settings.dart';

class AppThemeService {
  static final FirebaseFirestore _db = FirebaseFirestore.instance;
  static const String _docPath = 'settings/theme';
  // المظهر "الافتراضي" الذي يحدّده الأدمن بنفسه (منفصل عن المظهر الحالي المطبَّق)
  static const String _defaultDocPath = 'settings/themeDefault';
  static const String _cacheKey = 'app_theme_cache';

  static Stream<AppThemeSettings> streamTheme() {
    return _db.doc(_docPath).snapshots().map((snap) {
      if (!snap.exists || snap.data() == null) {
        return const AppThemeSettings();
      }
      final theme = AppThemeSettings.fromMap(snap.data()!);
      _saveCache(theme);
      return theme;
    });
  }

  // مظهر المطعم قبل أول إطار: المحفوظ من آخر زيارة، وإلا ننتظره من Firestore
  // (أول زيارة فقط، وشاشة التحميل ظاهرة). الألوان الافتراضية في الكود لمطعم واحد،
  // فكانت تظهر لحظة الفتح في المطعم الآخر قبل وصول ألوانه.
  static Future<AppThemeSettings> loadInitialTheme() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final cached = prefs.getString(_cacheKey);
      if (cached != null) {
        return AppThemeSettings.fromMap(Map<String, dynamic>.from(jsonDecode(cached) as Map));
      }
    } catch (_) {}
    try {
      final theme = await getTheme().timeout(const Duration(seconds: 4));
      _saveCache(theme);
      return theme;
    } catch (_) {
      return const AppThemeSettings();
    }
  }

  static void _saveCache(AppThemeSettings theme) {
    SharedPreferences.getInstance()
        .then((p) => p.setString(_cacheKey, jsonEncode(theme.toMap())))
        .catchError((_) => false);
  }

  static Future<AppThemeSettings> getTheme() async {
    final snap = await _db.doc(_docPath).get();
    if (!snap.exists || snap.data() == null) {
      return const AppThemeSettings();
    }
    return AppThemeSettings.fromMap(snap.data()!);
  }

  // يستبدل المظهر الحالي بالكامل (بدل الدمج) حتى تُمسح الحقول غير المرسلة إلى قيمها الجديدة بدقة
  static Future<void> updateTheme(AppThemeSettings settings) async {
    await _db.doc(_docPath).set(settings.toMap());
  }

  static Future<AppThemeSettings?> getDefaultTheme() async {
    final snap = await _db.doc(_defaultDocPath).get();
    if (!snap.exists || snap.data() == null) return null;
    return AppThemeSettings.fromMap(snap.data()!);
  }

  // تعيين مظهر كإفتراضي: يحل محل أي إفتراضي سابق بالكامل
  static Future<void> setDefaultTheme(AppThemeSettings settings) async {
    await _db.doc(_defaultDocPath).set(settings.toMap());
  }
}
