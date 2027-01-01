import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/models/settings_model.dart';
import '../../../core/services/settings_service.dart';
import '../../customer/screens/delivery_location_picker_screen.dart';

/// يحفظ حقول شاشة واحدة فوق أحدث نسخة من الإعدادات، فلا تتغيّر حقول شاشة أخرى.
/// true عند النجاح
Future<bool> saveSettings(
  BuildContext context,
  RestaurantSettings Function(RestaurantSettings current) change,
) async {
  final messenger = ScaffoldMessenger.of(context);
  try {
    await SettingsService.updateSettings(change(await SettingsService.getSettings()));
    messenger.showSnackBar(
        const SnackBar(content: Text('تم الحفظ'), backgroundColor: AppColors.success));
    return true;
  } catch (e) {
    debugPrint('settings-save-failed: $e');
    messenger.showSnackBar(const SnackBar(
        content: Text('تعذّر الحفظ، حاول مجدداً'), backgroundColor: AppColors.error));
    return false;
  }
}

/// اختيار موقع المطعم على الخريطة وحفظه. من «معلومات المطعم» وصفحة التوصيل
Future<void> pickRestaurantLocation(BuildContext context, RestaurantSettings settings) async {
  // الملّاح الجذر: داخل لوحة الإدارة كانت الشاشة تُفتح محصورة تحت الشريط الجانبي
  final result = await Navigator.of(context, rootNavigator: true).push<DeliveryLocationResult>(
    MaterialPageRoute(
      builder: (_) => DeliveryLocationPickerScreen(
        initialLat: settings.restaurantLat,
        initialLng: settings.restaurantLng,
      ),
    ),
  );
  if (result == null || !context.mounted) return;
  await saveSettings(context,
      (current) => current.copyWith(restaurantLat: result.lat, restaurantLng: result.lng));
}

class SettingsSectionTitle extends StatelessWidget {
  final String title;
  final IconData icon;
  const SettingsSectionTitle({super.key, required this.title, required this.icon});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        children: [
          Icon(icon, color: AppColors.purple, size: 20),
          const SizedBox(width: 8),
          Text(
            title,
            style: TextStyle(
              color: AppColors.textPrimary,
              fontWeight: FontWeight.bold,
              fontSize: 16,
            ),
          ),
          const SizedBox(width: 8),
          Expanded(child: Divider(color: AppColors.surfaceLight)),
        ],
      ),
    );
  }
}

class SettingsField extends StatelessWidget {
  final TextEditingController controller;
  final String label;
  final String? hint;
  final String? suffix;
  final IconData? icon;
  final int maxLines;
  final TextInputType? keyboardType;

  const SettingsField({
    super.key,
    required this.controller,
    required this.label,
    this.hint,
    this.suffix,
    this.icon,
    this.maxLines = 1,
    this.keyboardType,
  });

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      maxLines: maxLines,
      keyboardType: keyboardType,
      style: TextStyle(color: AppColors.textPrimary),
      decoration: InputDecoration(
        labelText: label,
        hintText: hint,
        prefixIcon: icon != null ? Icon(icon) : null,
        suffix: suffix != null ? Text(suffix!) : null,
      ),
    );
  }
}

