import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:latlong2/latlong.dart' as ll;
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_permissions.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/constants/map_config.dart';
import '../../../core/models/delivery_zone_model.dart';
import '../../../core/providers/auth_provider.dart';
import '../../../core/providers/delivery_zone_provider.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../core/services/delivery_integration_service.dart';
import '../../../core/services/delivery_zone_service.dart';
import '../../../core/services/settings_service.dart';
import '../../../shared/utils/async_utils.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../../../shared/utils/format_utils.dart';
import '../widgets/admin_nav_list.dart';
import '../widgets/admin_ui.dart';
import 'admin_delivery_integration_screen.dart';
import '../widgets/settings_form.dart';

/// خيارات نظام المناديب. القيم المحفوظة كما هي (company / full / whatsapp)، والأسماء للعرض فقط
const List<AdminChoice<String>> driverSystemChoices = [
  (value: 'company', label: 'شركة التوصيل', icon: Icons.local_shipping_outlined),
  (value: 'full', label: 'مناديبنا عبر التطبيق', icon: Icons.phonelink_setup_outlined),
  (value: 'whatsapp', label: 'مناديبنا عبر واتساب', icon: Icons.chat_outlined),
];

class AdminDeliveryZonesScreen extends ConsumerStatefulWidget {
  const AdminDeliveryZonesScreen({super.key});

  @override
  ConsumerState<AdminDeliveryZonesScreen> createState() => _AdminDeliveryZonesScreenState();
}

class _AdminDeliveryZonesScreenState extends ConsumerState<AdminDeliveryZonesScreen> {
  late final _feeCtrl = TextEditingController(text: ref.read(settingsProvider).deliveryFee.toString());
  bool _feeDirty = false;
  bool _saving = false;

  @override
  void dispose() {
    _feeCtrl.dispose();
    super.dispose();
  }

  // كل تعديل هنا يجلب أحدث نسخة من الإعدادات قبل الكتابة مباشرة، بدل الاعتماد
  // على النسخة المُشاهَدة في build() التي قد تكون تجاوزها الزمن
  Future<void> _updateDeliveryEnabled(bool v) async {
    final current = await SettingsService.getSettings();
    await SettingsService.updateSettings(current.copyWith(deliveryEnabled: v));
  }

  Future<void> _updateUseDeliveryZones(bool v) async {
    final current = await SettingsService.getSettings();
    await SettingsService.updateSettings(current.copyWith(useDeliveryZones: v));
  }

  // نظام واحد للمناديب (قرار المالك): مناديب الشركة يشغّلها الخادم مع مفتاح الربط، والعودة
  // منها لمناديبنا توقف الربط معها. فلا يعمل النظامان في آن واحد
  Future<void> _updateDriverSystem(BuildContext context, String mode) async {
    final current = await SettingsService.getSettings();
    if (current.driverSystemMode == mode) return;
    // الطلبات المفتوحة تبقى مع نظامها: تأكيد بعددها قبل التبديل من الشركة أو إليها
    if (mode == 'company' || current.driverSystemMode == 'company') {
      ({int open, int withCompany}) counts;
      try {
        counts = await DeliveryIntegrationService.openDeliveryCounts();
      } catch (_) {
        counts = (open: 0, withCompany: 0);
      }
      final String? text = mode == 'company'
          ? (counts.open > 0
              ? 'طلبات التوصيل المفتوحة الآن: ${counts.open}. تبقى مع النظام الحالي، والجديدة تذهب لشركة التوصيل.'
              : null)
          : (counts.withCompany > 0
              ? 'طلبات ما زالت مع شركة التوصيل: ${counts.withCompany}. تكمل معها، وتابعها من لوحتهم.'
              : null);
      if (text != null) {
        if (!context.mounted) return;
        final ok = await showDialog<bool>(
          context: context,
          builder: (dialogContext) => AlertDialog(
            title: Text(mode == 'company' ? 'التحويل لشركة التوصيل' : 'إيقاف شركة التوصيل'),
            content: Text(text),
            actions: [
              TextButton(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('تراجع')),
              ElevatedButton(onPressed: () => Navigator.pop(dialogContext, true), child: const Text('تأكيد')),
            ],
          ),
        );
        if (ok != true) return;
      }
    }
    try {
      if (mode == 'company') {
        await DeliveryIntegrationService.call({'action': 'set', 'enabled': true});
      } else if (current.driverSystemMode == 'company') {
        await DeliveryIntegrationService.call({'action': 'set', 'enabled': false, 'mode': mode});
      } else {
        await SettingsService.updateSettings(current.copyWith(driverSystemMode: mode));
      }
    } on DeliveryIntegrationException catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  Future<void> _updateFlatFee(double fee) async {
    final current = await SettingsService.getSettings();
    await SettingsService.updateSettings(current.copyWith(deliveryFee: fee));
  }

  // «حفظ» الصفحة: الحقل الوحيد الذي لا يُحفظ فوراً هو رسم التوصيل الثابت
  Future<void> _save() async {
    final fee = parseAmount(_feeCtrl.text);
    if (fee == null || fee < 0) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('أدخل رسم توصيل صحيح (رقم موجب)'),
        backgroundColor: AppColors.error,
      ));
      return;
    }
    setState(() => _saving = true);
    try {
      await _updateFlatFee(fee);
      if (mounted) setState(() => _feeDirty = false);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
            content: Text('تعذّر الحفظ، حاول مجدداً'), backgroundColor: AppColors.error));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final settings = ref.watch(settingsProvider);
    final zonesAsync = ref.watch(deliveryZonesProvider);
    final zones = zonesAsync.valueOrNull ?? const <DeliveryZone>[];
    // الرسم المحفوظ يظهر في الحقل ما لم يكن فيه تعديل لم يُحفظ
    ref.listen(settingsProvider.select((s) => s.deliveryFee), (_, next) {
      if (!_feeDirty) _feeCtrl.text = next.toString();
    });

    // صفحة التوصيل كلها: نظام المناديب والمناطق لصلاحية التوصيل، وربط الشركة لصلاحية الإعدادات
    final user = ref.watch(authProvider);
    final canZones = user?.hasPermission(Perm.delivery) ?? false;
    final canCompany = user?.hasPermission(Perm.settings) ?? false;
    final on = canZones && settings.deliveryEnabled;
    final company = settings.driverSystemMode == 'company';
    final byDistance = settings.useDeliveryZones;
    // الرسم الثابت يبقى للجميع حين لا تُسعَّر بالمسافة، أو بلا نطاقات بعد
    final showFlatFee = !byDistance || zones.isEmpty;

    return Scaffold(
      appBar: AppBar(
        title: const Text('التوصيل'),
        leading: const AdminBackButton('/admin/more'),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: AdminSaveButton(
        visible: on && showFlatFee && _feeDirty,
        busy: _saving,
        onPressed: _save,
      ),
      body: ListView(
        padding: kAdminPagePadding,
        children: [
          if (canZones)
            AdminMasterSwitch(
              label: 'التوصيل',
              icon: Icons.delivery_dining_outlined,
              value: settings.deliveryEnabled,
              onChanged: _updateDeliveryEnabled,
            ),
          // بقية إعدادات التوصيل لا أثر لها وهو متوقف
          if (on) ...[
            const SizedBox(height: kAdminCardGap),
            AdminCard(
              child: AdminChoiceRow<String>(
                icon: Icons.groups_outlined,
                label: 'نظام المناديب',
                value: settings.driverSystemMode,
                options: driverSystemChoices,
                onSelected: (mode) => _updateDriverSystem(context, mode),
                below: company && canCompany ? const DeliveryIntegrationStatusLine() : null,
                sheetFooter: canCompany ? deliveryIntegrationDetailsRow : null,
              ),
            ),
          ],
          // صاحب صلاحية الإعدادات وحدها يرى حالة الربط وتفاصيله
          if (canCompany && !canZones)
            AdminCard(
              child: AdminRow(
                icon: Icons.local_shipping_outlined,
                label: 'شركة التوصيل',
                below: const DeliveryIntegrationStatusLine(),
                chevron: true,
                onTap: () => showDeliveryIntegrationDetails(context),
              ),
            ),
          if (on) ...[
            const SizedBox(height: kAdminCardGap),
            AdminCard.rows(children: [
              AdminRow(
                icon: Icons.location_on_outlined,
                label: 'موقع المطعم',
                value: settings.hasRestaurantLocation ? 'محدد' : 'غير محدد',
                valueColor: settings.hasRestaurantLocation ? null : AppColors.error,
                chevron: true,
                onTap: () => pickRestaurantLocation(context, settings),
              ),
              AdminChoiceRow<bool>(
                icon: Icons.sell_outlined,
                label: 'طريقة الرسوم',
                value: byDistance,
                options: const [
                  (value: false, label: 'ثابتة', icon: Icons.payments_outlined),
                  (value: true, label: 'حسب المسافة', icon: Icons.social_distance_outlined),
                ],
                onSelected: settings.hasRestaurantLocation ? _updateUseDeliveryZones : null,
              ),
              if (showFlatFee)
                Padding(
                  padding: const EdgeInsetsDirectional.fromSTEB(16, 10, 16, 14),
                  child: Row(
                    children: [
                      Icon(Icons.payments_outlined, size: 22, color: AppColors.purple),
                      const SizedBox(width: 18),
                      Expanded(
                        child: Text('رسم التوصيل',
                            style: TextStyle(
                                color: AppColors.textPrimary,
                                fontSize: 14.5,
                                fontWeight: FontWeight.w600)),
                      ),
                      SizedBox(
                        width: 120,
                        child: TextField(
                          controller: _feeCtrl,
                          textAlign: TextAlign.center,
                          keyboardType: const TextInputType.numberWithOptions(decimal: true),
                          style: TextStyle(color: AppColors.textPrimary),
                          onChanged: (_) => setState(() => _feeDirty = true),
                          decoration: InputDecoration(
                            isDense: true,
                            suffix: Text(AppStrings.sar),
                            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              // التسعير بالمسافة: الخريطة والنطاقات في نفس البطاقة
              if (byDistance) ...[
                if (settings.hasRestaurantLocation)
                  Padding(
                    padding: const EdgeInsets.all(12),
                    child: _ZonesMap(
                      centerLat: settings.restaurantLat!,
                      centerLng: settings.restaurantLng!,
                      zones: zones,
                    ),
                  ),
                ...zonesAsync.when(
                  loading: () => const [Padding(padding: EdgeInsets.all(24), child: LoadingWidget())],
                  error: (e, _) => [
                    Padding(
                      padding: const EdgeInsets.all(24),
                      child: Text('خطأ: $e', style: TextStyle(color: AppColors.error)),
                    ),
                  ],
                  data: (zones) => [
                    if (zones.isEmpty)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        child: Center(
                          child: Text('لا توجد نطاقات بعد',
                              style: TextStyle(color: AppColors.textHint, fontSize: 13)),
                        ),
                      ),
                    for (final e in zones.asMap().entries) _ZoneTile(zone: e.value, index: e.key),
                  ],
                ),
                AdminRow(
                  icon: Icons.add_location_alt_outlined,
                  label: 'إضافة نطاق',
                  onTap: () => showDialog(context: context, builder: (_) => const _ZoneDialog()),
                ),
              ],
            ]),
          ],
        ],
      ),
    );
  }
}

// خريطة عرض (لا تفاعل تحرير) تُظهر موقع المطعم ودوائر نطاقات المسافة حوله
class _ZonesMap extends StatelessWidget {
  final double centerLat;
  final double centerLng;
  final List<DeliveryZone> zones;
  const _ZonesMap({
    required this.centerLat,
    required this.centerLng,
    required this.zones,
  });

  @override
  Widget build(BuildContext context) {
    final center = ll.LatLng(centerLat, centerLng);
    final maxKm = zones.isEmpty
        ? 3.0
        : zones.map((z) => z.maxDistanceKm).reduce((a, b) => a > b ? a : b);

    // إطار يشمل أكبر دائرة نطاق (تقريب: درجة عرض ≈ 111 كم)
    final latDelta = maxKm / 111.0;
    final lngDelta = maxKm / (111.0 * math.cos(centerLat * math.pi / 180.0));
    final bounds = LatLngBounds(
      ll.LatLng(centerLat - latDelta, centerLng - lngDelta),
      ll.LatLng(centerLat + latDelta, centerLng + lngDelta),
    );

    // من الأكبر للأصغر كي تبقى حواف الدوائر الداخلية ظاهرة فوق الأكبر
    final sorted = [...zones]
      ..sort((a, b) => b.maxDistanceKm.compareTo(a.maxDistanceKm));

    return ClipRRect(
      borderRadius: BorderRadius.circular(12),
      child: SizedBox(
        height: 220,
        child: FlutterMap(
          options: MapOptions(
            initialCameraFit: CameraFit.bounds(
              bounds: bounds,
              padding: const EdgeInsets.all(24),
            ),
          ),
          children: [
            TileLayer(
              urlTemplate: MapConfig.tileUrl,
              userAgentPackageName: MapConfig.userAgentPackageName,
            ),
            const RichAttributionWidget(
              attributions: [
                TextSourceAttribution('OpenStreetMap contributors'),
              ],
            ),
            if (sorted.isNotEmpty)
              CircleLayer(
                circles: [
                  for (final z in sorted)
                    CircleMarker(
                      point: center,
                      radius: z.maxDistanceKm * 1000,
                      useRadiusInMeter: true,
                      color: AppColors.purple.withOpacity(0.06),
                      borderColor: AppColors.purple.withOpacity(0.55),
                      borderStrokeWidth: 1.5,
                    ),
                ],
              ),
            MarkerLayer(
              markers: [
                Marker(
                  point: center,
                  width: 40,
                  height: 40,
                  child: Container(
                    decoration: BoxDecoration(
                      color: AppColors.purple,
                      shape: BoxShape.circle,
                      border: Border.all(color: Colors.white, width: 2),
                      boxShadow: [
                        BoxShadow(color: Colors.black.withOpacity(0.3), blurRadius: 6),
                      ],
                    ),
                    child: const Icon(Icons.storefront, color: Colors.white, size: 20),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _ZoneTile extends StatelessWidget {
  final DeliveryZone zone;
  final int index;
  const _ZoneTile({required this.zone, required this.index});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsetsDirectional.fromSTEB(16, 6, 8, 6),
      child: Row(
        children: [
          Icon(Icons.social_distance_outlined, color: AppColors.purple, size: 22),
          const SizedBox(width: 18),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(zone.name,
                    style: TextStyle(
                        color: AppColors.textPrimary, fontSize: 14.5, fontWeight: FontWeight.w600)),
                Text(
                  'حتى ${zone.maxDistanceKm.toStringAsFixed(1)} كم · ${zone.fee.toStringAsFixed(2)} ${AppStrings.sar}',
                  style: TextStyle(color: AppColors.textHint, fontSize: 12.5),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: () => showDialog(context: context, builder: (_) => _ZoneDialog(zone: zone)),
            icon: Icon(Icons.edit_outlined, color: AppColors.textSecondary, size: 20),
            tooltip: 'تعديل',
          ),
          IconButton(
            onPressed: () => showDialog(
              context: context,
              builder: (ctx) => AlertDialog(
                title: const Text('حذف النطاق'),
                content: Text('هل تريد حذف "${zone.name}"؟'),
                actions: [
                  TextButton(onPressed: () => Navigator.pop(ctx), child: const Text(AppStrings.cancel)),
                  TextButton(
                    onPressed: () {
                      Navigator.pop(ctx);
                      runOrShowError(context, () => DeliveryZoneService.deleteZone(zone.id),
                          successMessage: 'تم حذف النطاق');
                    },
                    child: const Text(AppStrings.delete, style: TextStyle(color: AppColors.error)),
                  ),
                ],
              ),
            ),
            icon: Icon(Icons.delete_outline, color: AppColors.error, size: 20),
            tooltip: 'حذف',
          ),
        ],
      ),
    ).animate(delay: Duration(milliseconds: index * 40)).fadeIn();
  }
}

class _ZoneDialog extends StatefulWidget {
  final DeliveryZone? zone;
  const _ZoneDialog({this.zone});

  @override
  State<_ZoneDialog> createState() => _ZoneDialogState();
}

class _ZoneDialogState extends State<_ZoneDialog> {
  late final _nameCtrl = TextEditingController(text: widget.zone?.name ?? '');
  late final _distanceCtrl =
      TextEditingController(text: widget.zone?.maxDistanceKm.toString() ?? '');
  late final _feeCtrl = TextEditingController(text: widget.zone?.fee.toString() ?? '');
  bool _isSaving = false;
  String? _error;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _distanceCtrl.dispose();
    _feeCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final name = _nameCtrl.text.trim();
    final distance = parseAmount(_distanceCtrl.text);
    final fee = parseAmount(_feeCtrl.text);
    if (name.isEmpty) {
      setState(() => _error = 'أدخل اسم النطاق');
      return;
    }
    if (distance == null || distance <= 0) {
      setState(() => _error = 'أدخل مسافة صحيحة (رقم أكبر من صفر)');
      return;
    }
    if (fee == null || fee < 0) {
      setState(() => _error = 'أدخل رسم توصيل صحيح (رقم موجب)');
      return;
    }

    setState(() {
      _isSaving = true;
      _error = null;
    });
    try {
      if (widget.zone == null) {
        await DeliveryZoneService.addZone(
          DeliveryZone(id: '', name: name, maxDistanceKm: distance, fee: fee),
        );
      } else {
        await DeliveryZoneService.updateZone(
          widget.zone!.copyWith(name: name, maxDistanceKm: distance, fee: fee),
        );
      }
      if (mounted) Navigator.pop(context);
    } catch (e) {
      if (mounted) setState(() => _error = 'تعذّر الحفظ، تحقّق من اتصالك وحاول مرة أخرى');
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text(widget.zone == null ? 'إضافة نطاق' : 'تعديل النطاق'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          TextField(
            controller: _nameCtrl,
            autofocus: true,
            style: TextStyle(color: AppColors.textPrimary),
            decoration: const InputDecoration(labelText: 'اسم النطاق', hintText: 'مثال: قريب'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _distanceCtrl,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            style: TextStyle(color: AppColors.textPrimary),
            decoration: const InputDecoration(labelText: 'حتى مسافة (كم)', hintText: 'مثال: 5'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _feeCtrl,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            style: TextStyle(color: AppColors.textPrimary),
            decoration: const InputDecoration(labelText: 'رسم التوصيل', hintText: 'مثال: 10'),
          ),
          if (_error != null) ...[
            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: AppColors.error.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(_error!, style: TextStyle(color: AppColors.error, fontSize: 12.5)),
            ),
          ],
        ],
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text(AppStrings.cancel)),
        ElevatedButton(
          onPressed: _isSaving ? null : _save,
          child: Text(widget.zone == null ? 'إضافة' : 'حفظ'),
        ),
      ],
    );
  }
}
