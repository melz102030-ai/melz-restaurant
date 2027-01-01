import 'dart:typed_data';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter_colorpicker/flutter_colorpicker.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/theme/app_fonts.dart';
import '../../../core/models/app_theme_settings.dart';
import '../../../core/providers/app_theme_provider.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../core/services/app_theme_service.dart';
import '../../../core/services/cloudinary_service.dart';
import '../../../core/services/settings_service.dart';
import '../widgets/admin_nav_list.dart';
import '../widgets/admin_ui.dart';

class AdminAppearanceScreen extends ConsumerStatefulWidget {
  const AdminAppearanceScreen({super.key});

  @override
  ConsumerState<AdminAppearanceScreen> createState() => _AdminAppearanceScreenState();
}

class _AdminAppearanceScreenState extends ConsumerState<AdminAppearanceScreen> {
  AppThemeSettings? _draft;
  bool _isSaving = false;

  Uint8List? _logoBytes;
  Uint8List? _coverBytes;

  Uint8List? _gameHeartBytes;
  Uint8List? _gameObstacleBytes;

  AppThemeSettings _draftOrCurrent(AppThemeSettings current) => _draft ?? current;

  Future<void> _pickBrandImage(bool isLogo) async {
    final result = await FilePicker.platform.pickFiles(type: FileType.image, withData: true);
    if (result != null && result.files.single.bytes != null) {
      setState(() {
        if (isLogo) {
          _logoBytes = result.files.single.bytes;
        } else {
          _coverBytes = result.files.single.bytes;
        }
      });
    }
  }

  bool get _hasImages =>
      _logoBytes != null ||
      _coverBytes != null ||
      _gameHeartBytes != null ||
      _gameObstacleBytes != null;

  void _discard() => setState(() {
        _draft = null;
        _logoBytes = _coverBytes = _gameHeartBytes = _gameObstacleBytes = null;
      });

  // الشعار والغلاف وصور اللعبة في وثيقة إعدادات المطعم، والألوان والخط في وثيقة أخرى
  Future<void> _saveImages() async {
    final current = await SettingsService.getSettings();
    Future<String?> upload(Uint8List? bytes, String name) async =>
        bytes == null ? null : CloudinaryService.uploadImage(bytes, name);
    final logo = await upload(_logoBytes, 'logo.jpg');
    final cover = await upload(_coverBytes, 'cover.jpg');
    final heart = await upload(_gameHeartBytes, 'game_heart.png');
    final obstacle = await upload(_gameObstacleBytes, 'game_obstacle.png');
    await SettingsService.updateSettings(current.copyWith(
      logoUrl: logo,
      coverUrl: cover,
      gameHeartImageUrl: heart,
      gameObstacleImageUrl: obstacle,
    ));
    // الصور القديمة تُحذف بعد نجاح الاستبدال، وبلا انتظار حتى لا تتأخر رسالة النجاح
    for (final (fresh, old) in [
      (logo, current.logoUrl),
      (cover, current.coverUrl),
      (heart, current.gameHeartImageUrl),
      (obstacle, current.gameObstacleImageUrl),
    ]) {
      if (fresh != null && old != null && old != fresh) CloudinaryService.deleteImage(old);
    }
  }

  Future<void> _pickGameImage(bool isHeart) async {
    final result = await FilePicker.platform.pickFiles(type: FileType.image, withData: true);
    if (result != null && result.files.single.bytes != null) {
      setState(() {
        if (isHeart) {
          _gameHeartBytes = result.files.single.bytes;
        } else {
          _gameObstacleBytes = result.files.single.bytes;
        }
      });
    }
  }

  void _update(AppThemeSettings current, AppThemeSettings Function(AppThemeSettings) fn) {
    setState(() => _draft = fn(_draftOrCurrent(current)));
  }

  Future<void> _save(AppThemeSettings settings) async {
    setState(() => _isSaving = true);
    try {
      if (_hasImages) await _saveImages();
      if (_draft != null) await AppThemeService.updateTheme(settings);
      if (mounted) {
        _discard();
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('تم الحفظ'),
          backgroundColor: AppColors.success,
        ));
      }
    } catch (e) {
      debugPrint('appearance-save-failed: $e');
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
            content: Text('تعذّر الحفظ، حاول مجدداً'), backgroundColor: AppColors.error));
      }
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  // يحفظ المظهر الحالي كإفتراضي (يستبدل أي إفتراضي محفوظ سابقاً) ويطبّقه أيضاً كمظهر حالي
  Future<void> _setAsDefault(AppThemeSettings settings) async {
    setState(() => _isSaving = true);
    try {
      await AppThemeService.setDefaultTheme(settings);
      await AppThemeService.updateTheme(settings);
      if (mounted) {
        setState(() => _draft = null);
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('تم تعيين هذا المظهر كإفتراضي بدلاً من الإفتراضي السابق'),
          backgroundColor: AppColors.success,
        ));
      }
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  // يرجع للمظهر الذي عيّنه الأدمن كإفتراضي (أو المظهر الأصلي للتطبيق إن لم يُعيَّن أي إفتراضي بعد)
  Future<void> _restoreDefault() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('استعادة المظهر الافتراضي'),
        content: const Text('سيتم استبدال المظهر الحالي بالكامل بالمظهر الافتراضي المحفوظ. هل تريد المتابعة؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('إلغاء')),
          ElevatedButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('استعادة')),
        ],
      ),
    );
    if (confirmed != true) return;

    setState(() => _isSaving = true);
    try {
      final defaultTheme = await AppThemeService.getDefaultTheme() ?? const AppThemeSettings();
      await AppThemeService.updateTheme(defaultTheme);
      if (mounted) {
        setState(() => _draft = null);
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('تم استعادة المظهر الافتراضي'),
          backgroundColor: AppColors.success,
        ));
      }
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  Future<void> _pickColor(BuildContext context, Color initial, ValueChanged<Color> onPicked) async {
    Color temp = initial;
    await showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('اختر لوناً'),
        content: SingleChildScrollView(
          child: ColorPicker(
            pickerColor: initial,
            onColorChanged: (c) => temp = c,
            enableAlpha: false,
            labelTypes: const [ColorLabelType.hex],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
          ElevatedButton(
            onPressed: () {
              onPicked(temp);
              Navigator.pop(ctx);
            },
            child: const Text('اختيار'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final current = ref.watch(appThemeProvider);
    final settings = _draftOrCurrent(current);
    final hasChanges = _draft != null || _hasImages;
    final restaurantSettings = ref.watch(settingsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('المظهر'),
        leading: const AdminBackButton('/admin/more'),
        actions: [
          if (hasChanges)
            TextButton(onPressed: _isSaving ? null : _discard, child: const Text('تراجع')),
          PopupMenuButton<VoidCallback>(
            enabled: !_isSaving,
            color: AppColors.surface,
            onSelected: (action) => action(),
            itemBuilder: (_) => [
              PopupMenuItem(
                  value: () => _setAsDefault(settings), child: const Text('تعيين الحالي كافتراضي')),
              PopupMenuItem(value: _restoreDefault, child: const Text('استعادة المظهر الافتراضي')),
            ],
          ),
        ],
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: AdminSaveButton(
        visible: hasChanges,
        busy: _isSaving,
        onPressed: () => _save(settings),
      ),
      body: ListView(
        padding: kAdminPagePadding,
        children: [
          // معاينة حية
          _PreviewCard(settings: settings),

          const AdminSectionHeader('الشكل'),
          AdminCard.rows(children: [
            AdminChoiceRow<String>(
              icon: Icons.font_download_outlined,
              label: 'الخط',
              value: settings.fontFamily,
              options: [
                for (final f in AppThemeSettings.availableFonts)
                  (value: f, label: f, icon: Icons.text_fields_rounded),
              ],
              onSelected: (f) => _update(current, (s) => s.copyWith(fontFamily: f)),
            ),
            AdminChoiceRow<CardStyle>(
              icon: Icons.rounded_corner_rounded,
              label: 'شكل البطاقات',
              value: settings.cardStyle,
              options: const [
                (value: CardStyle.rounded, label: 'حواف دائرية', icon: Icons.crop_square),
                (value: CardStyle.sharp, label: 'حواف حادة', icon: Icons.crop_din),
              ],
              onSelected: (v) => _update(current, (s) => s.copyWith(cardStyle: v)),
            ),
            AdminChoiceRow<MenuDisplayStyle>(
              icon: Icons.view_agenda_outlined,
              label: 'عرض الأصناف',
              value: settings.menuDisplayStyle,
              options: const [
                (value: MenuDisplayStyle.list, label: 'قائمة', icon: Icons.view_list),
                (value: MenuDisplayStyle.grid, label: 'شبكة', icon: Icons.grid_view),
                (value: MenuDisplayStyle.horizontal, label: 'كروت أفقية', icon: Icons.view_carousel_outlined),
              ],
              onSelected: (v) => _update(current, (s) => s.copyWith(menuDisplayStyle: v)),
            ),
          ]),

          const AdminSectionHeader('الألوان'),
          AdminCard.rows(children: [
            _ColorRow(
              label: 'اللون الأساسي',
              color: Color(settings.primaryColor),
              onTap: () => _pickColor(context, Color(settings.primaryColor),
                  (c) => _update(current, (s) => s.copyWith(primaryColor: c.toARGB32()))),
            ),
            _ColorRow(
              label: 'اللون الثانوي',
              color: Color(settings.secondaryColor),
              onTap: () => _pickColor(context, Color(settings.secondaryColor),
                  (c) => _update(current, (s) => s.copyWith(secondaryColor: c.toARGB32()))),
            ),
            _ColorRow(
              label: 'لون خلفية التطبيق',
              color: Color(settings.backgroundColor),
              onTap: () => _pickColor(context, Color(settings.backgroundColor),
                  (c) => _update(current, (s) => s.copyWith(backgroundColor: c.toARGB32()))),
            ),
            _ColorRow(
              label: 'لون البطاقات والواجهات العلوية',
              color: Color(settings.cardColor),
              onTap: () => _pickColor(context, Color(settings.cardColor),
                  (c) => _update(current, (s) => s.copyWith(cardColor: c.toARGB32()))),
            ),
            _ColorRow(
              label: 'لون النصوص',
              color: Color(settings.textColor),
              onTap: () => _pickColor(context, Color(settings.textColor),
                  (c) => _update(current, (s) => s.copyWith(textColor: c.toARGB32()))),
            ),
            _ColorRow(
              label: 'لون مربعات الكتابة',
              color: Color(settings.inputFieldColor),
              onTap: () => _pickColor(context, Color(settings.inputFieldColor),
                  (c) => _update(current, (s) => s.copyWith(inputFieldColor: c.toARGB32()))),
            ),
            _ColorRow(
              label: 'خلفية الصور الشفافة',
              color: Color(settings.transparentItemBgColor),
              onTap: () => _pickColor(context, Color(settings.transparentItemBgColor),
                  (c) => _update(current, (s) => s.copyWith(transparentItemBgColor: c.toARGB32()))),
            ),
          ]),

          const AdminSectionHeader('الشعار والغلاف'),
          AdminCard(
            padding: const EdgeInsets.all(16),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: _ImagePicker(
                    label: 'شعار المطعم',
                    bytes: _logoBytes,
                    networkUrl: restaurantSettings.logoUrl,
                    onPick: () => _pickBrandImage(true),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _ImagePicker(
                    label: 'صورة الغلاف',
                    bytes: _coverBytes,
                    networkUrl: restaurantSettings.coverUrl,
                    onPick: () => _pickBrandImage(false),
                    aspectRatio: 2,
                  ),
                ),
              ],
            ),
          ),

          const AdminSectionHeader('أيقونات لعبة الانتظار'),
          AdminCard(
            padding: const EdgeInsets.all(16),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: _ImagePicker(
                    label: 'اللاعب (القلب)',
                    bytes: _gameHeartBytes,
                    networkUrl: restaurantSettings.gameHeartImageUrl,
                    onPick: () => _pickGameImage(true),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _ImagePicker(
                    label: 'العقبة',
                    bytes: _gameObstacleBytes,
                    networkUrl: restaurantSettings.gameObstacleImageUrl,
                    onPick: () => _pickGameImage(false),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ColorRow extends StatelessWidget {
  final String label;
  final Color color;
  final VoidCallback onTap;
  const _ColorRow({required this.label, required this.color, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsetsDirectional.fromSTEB(16, 12, 12, 12),
        child: Row(
          children: [
            Container(
              width: 24,
              height: 24,
              decoration: BoxDecoration(
                color: color,
                shape: BoxShape.circle,
                border: Border.all(color: Colors.black.withValues(alpha: 0.08)),
              ),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Text(label,
                  style: TextStyle(
                      color: AppColors.textPrimary, fontSize: 14.5, fontWeight: FontWeight.w600)),
            ),
            Text(
              '#${color.toARGB32().toRadixString(16).substring(2).toUpperCase()}',
              style: TextStyle(color: AppColors.textHint, fontSize: 12),
            ),
            const SizedBox(width: 4),
            Icon(Icons.chevron_left, color: AppColors.textHint),
          ],
        ),
      ),
    );
  }
}

class _PreviewCard extends StatelessWidget {
  final AppThemeSettings settings;
  const _PreviewCard({required this.settings});

  @override
  Widget build(BuildContext context) {
    final primary = Color(settings.primaryColor);
    final secondary = Color(settings.secondaryColor);
    final background = Color(settings.backgroundColor);
    final card = Color(settings.cardColor);
    final text = Color(settings.textColor);
    final radius = settings.cardStyle == CardStyle.rounded ? 16.0 : 4.0;
    TextStyle font(double size, FontWeight w) =>
        appFont(settings.fontFamily, fontSize: size, fontWeight: w);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(kAdminRadius),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('معاينة حية', style: font(13, FontWeight.w600).copyWith(color: text.withOpacity(0.6))),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: card,
              borderRadius: BorderRadius.circular(radius),
              boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.08), blurRadius: 8)],
            ),
            child: Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(colors: [primary, secondary]),
                    borderRadius: BorderRadius.circular(radius > 8 ? 10 : 4),
                  ),
                  child: const Icon(Icons.restaurant, color: Colors.white, size: 22),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('اسم الصنف', style: font(15, FontWeight.bold).copyWith(color: text)),
                      Text('12 ر.س', style: font(13, FontWeight.w600).copyWith(color: primary)),
                    ],
                  ),
                ),
                Container(
                  width: 34,
                  height: 34,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(colors: [primary, secondary]),
                    borderRadius: BorderRadius.circular(radius > 8 ? 10 : 4),
                  ),
                  child: const Icon(Icons.add, color: Colors.white, size: 18),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ── منتقي شعار/غلاف المطعم ────────────────────────────────────────────────────

class _ImagePicker extends StatelessWidget {
  final String label;
  final Uint8List? bytes;
  final String? networkUrl;
  final VoidCallback onPick;
  final double aspectRatio;

  const _ImagePicker({
    required this.label,
    this.bytes,
    this.networkUrl,
    required this.onPick,
    this.aspectRatio = 1,
  });

  @override
  Widget build(BuildContext context) {
    final hasImage = bytes != null || networkUrl != null;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(color: AppColors.textSecondary, fontSize: 12)),
        const SizedBox(height: 6),
        GestureDetector(
          onTap: onPick,
          child: AspectRatio(
            aspectRatio: aspectRatio,
            child: Container(
              decoration: BoxDecoration(
                color: AppColors.surfaceLight,
                borderRadius: BorderRadius.circular(12),
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: bytes != null
                    ? Image.memory(bytes!, fit: BoxFit.cover)
                    : networkUrl != null
                        ? Image.network(
                            networkUrl!,
                            fit: BoxFit.cover,
                            errorBuilder: (_, __, ___) => _placeholder(),
                          )
                        : _placeholder(),
              ),
            ),
          ),
        ),
        if (hasImage)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(
              bytes != null ? 'لم تُحفظ بعد' : 'محفوظة',
              style: TextStyle(
                color: bytes != null ? AppColors.warning : AppColors.success,
                fontSize: 10,
              ),
            ),
          ),
      ],
    );
  }

  Widget _placeholder() => Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.add_photo_alternate, color: AppColors.textHint, size: 32),
          const SizedBox(height: 4),
          Text('رفع صورة', style: TextStyle(color: AppColors.textHint, fontSize: 12)),
        ],
      );
}
