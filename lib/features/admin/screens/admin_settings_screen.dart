import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/config/tenant.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_permissions.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/models/settings_model.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../core/services/settings_service.dart';
import '../../../shared/utils/format_utils.dart';
import '../../../shared/widgets/admin_action_widgets.dart';
import '../../../shared/widgets/app_button.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../../customer/screens/delivery_location_picker_screen.dart';
import '../widgets/admin_nav_list.dart';
import '../widgets/settings_form.dart';

class AdminSettingsScreen extends StatelessWidget {
  const AdminSettingsScreen({super.key});

  static final List<AdminNavItem> _items = [
    (icon: Icons.storefront_outlined, label: 'معلومات المطعم', route: '/admin/settings/restaurant', perm: Perm.settings),
    (icon: Icons.payments_outlined, label: 'طرق الدفع', route: '/admin/settings/orders', perm: Perm.settings),
    if (Tenant.onlinePaymentsAvailable)
      (icon: Icons.send_outlined, label: 'تنبيهات تيليجرام', route: '/admin/telegram', perm: Perm.settings),
    (icon: Icons.delivery_dining_outlined, label: 'ربط التوصيل', route: '/admin/settings/delivery', perm: Perm.settings),
    (icon: Icons.sports_esports_outlined, label: 'لعبة الانتظار', route: '/admin/settings/game', perm: Perm.settings),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text(AppStrings.settings),
        leading: const AdminBackButton('/admin/more'),
      ),
      body: AdminNavList(items: _items),
    );
  }
}

// ─── معلومات المطعم ─────────────────────────────────────────────────────────

class AdminRestaurantInfoScreen extends ConsumerStatefulWidget {
  const AdminRestaurantInfoScreen({super.key});

  @override
  ConsumerState<AdminRestaurantInfoScreen> createState() => _AdminRestaurantInfoScreenState();
}

class _AdminRestaurantInfoScreenState extends ConsumerState<AdminRestaurantInfoScreen> {
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _reviewUrlCtrl = TextEditingController();
  bool _isLoaded = false;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final settings = await SettingsService.getSettings();
    if (!mounted) return;
    setState(() {
      _nameCtrl.text = settings.restaurantName;
      _phoneCtrl.text = settings.restaurantPhone;
      _reviewUrlCtrl.text = settings.googleReviewUrl ?? '';
      _isLoaded = true;
    });
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _reviewUrlCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    setState(() => _isSaving = true);
    await saveSettings(
      context,
      (current) => current.copyWith(
        restaurantName: _nameCtrl.text.trim(),
        restaurantPhone: _phoneCtrl.text.trim(),
        // الحقل الفارغ يمسح القيمة المحفوظة (انظر copyWith)
        googleReviewUrl: _reviewUrlCtrl.text.trim(),
      ),
    );
    if (mounted) setState(() => _isSaving = false);
  }

  Future<void> _pickLocation(RestaurantSettings settings) async {
    // الملّاح الجذر: داخل لوحة الإدارة كانت الشاشة تُفتح محصورة تحت الشريط الجانبي
    final result = await Navigator.of(context, rootNavigator: true).push<DeliveryLocationResult>(
      MaterialPageRoute(
        builder: (_) => DeliveryLocationPickerScreen(
          initialLat: settings.restaurantLat,
          initialLng: settings.restaurantLng,
        ),
      ),
    );
    if (result == null || !mounted) return;
    await saveSettings(context,
        (current) => current.copyWith(restaurantLat: result.lat, restaurantLng: result.lng));
  }

  @override
  Widget build(BuildContext context) {
    final settings = ref.watch(settingsProvider);
    return Scaffold(
      appBar: AppBar(
        title: const Text('معلومات المطعم'),
        leading: const AdminBackButton('/admin/settings'),
      ),
      body: !_isLoaded
          ? const LoadingWidget()
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                SettingsField(controller: _nameCtrl, label: 'اسم المطعم', icon: Icons.store),
                const SizedBox(height: 12),
                SettingsField(
                  controller: _phoneCtrl,
                  label: 'رقم هاتف المطعم',
                  icon: Icons.call,
                  hint: '05XXXXXXXX',
                  keyboardType: TextInputType.phone,
                ),
                const SizedBox(height: 12),
                SettingsField(
                  controller: _reviewUrlCtrl,
                  label: 'رابط تقييم جوجل',
                  icon: Icons.star_outline,
                  hint: 'https://g.page/r/.../review',
                ),
                const SizedBox(height: 20),
                AppButton(
                  label: AppStrings.save,
                  onPressed: _save,
                  isLoading: _isSaving,
                  icon: Icons.save,
                  width: double.infinity,
                ),
                const SizedBox(height: 24),
                Material(
                  color: AppColors.cardBackground,
                  clipBehavior: Clip.antiAlias,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                    side: BorderSide(color: AppColors.surfaceLight),
                  ),
                  child: ListTile(
                    leading: Icon(Icons.location_on_outlined, color: AppColors.purple),
                    title: Text('موقع المطعم',
                        style: TextStyle(color: AppColors.textPrimary, fontSize: 14.5)),
                    subtitle: Text(
                      settings.hasRestaurantLocation
                          ? '${settings.restaurantLat!.toStringAsFixed(5)}, ${settings.restaurantLng!.toStringAsFixed(5)}'
                          : 'غير محدد',
                      style: TextStyle(
                          color: settings.hasRestaurantLocation
                              ? AppColors.textSecondary
                              : AppColors.warning,
                          fontSize: 12.5),
                    ),
                    trailing: Icon(Icons.chevron_left, color: AppColors.textHint),
                    onTap: () => _pickLocation(settings),
                  ),
                ),
              ],
            ),
    );
  }
}

// ─── طرق الدفع ───────────────────────────────────────────────────────────────

class AdminOrderSettingsScreen extends ConsumerStatefulWidget {
  const AdminOrderSettingsScreen({super.key});

  @override
  ConsumerState<AdminOrderSettingsScreen> createState() => _AdminOrderSettingsScreenState();
}

class _AdminOrderSettingsScreenState extends ConsumerState<AdminOrderSettingsScreen> {
  final _minOrderCtrl = TextEditingController();
  final _bankIbanCtrl = TextEditingController();
  final _bankHolderCtrl = TextEditingController();
  final _bankNameCtrl = TextEditingController();
  CashPaymentPolicy _cashPolicy = CashPaymentPolicy.both;
  bool _bankTransferEnabled = true;
  bool _onlinePaymentEnabled = false;
  bool _isLoaded = false;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final settings = await SettingsService.getSettings();
    if (!mounted) return;
    setState(() {
      _minOrderCtrl.text = settings.minOrderAmount.toString();
      _cashPolicy = settings.cashPaymentPolicy;
      _bankTransferEnabled = settings.bankTransferEnabled;
      _onlinePaymentEnabled = settings.onlinePaymentEnabled;
      _bankIbanCtrl.text = settings.bankIban ?? '';
      _bankHolderCtrl.text = settings.bankAccountHolderName ?? '';
      _bankNameCtrl.text = settings.bankName ?? '';
      _isLoaded = true;
    });
  }

  @override
  void dispose() {
    _minOrderCtrl.dispose();
    _bankIbanCtrl.dispose();
    _bankHolderCtrl.dispose();
    _bankNameCtrl.dispose();
    super.dispose();
  }

  void _invalid(String text) => ScaffoldMessenger.of(context)
      .showSnackBar(SnackBar(content: Text(text), backgroundColor: AppColors.error));

  Future<void> _save() async {
    final minOrder = parseAmount(_minOrderCtrl.text);
    if (minOrder == null || minOrder < 0) {
      return _invalid('الحد الأدنى للدفع الإلكتروني رقم غير صحيح');
    }

    setState(() => _isSaving = true);
    await saveSettings(
      context,
      (current) => current.copyWith(
        minOrderAmount: minOrder,
        cashPaymentPolicy: _cashPolicy,
        bankTransferEnabled: _bankTransferEnabled,
        onlinePaymentEnabled: _onlinePaymentEnabled,
        bankIban: _bankIbanCtrl.text.trim().toUpperCase().replaceAll(' ', ''),
        bankAccountHolderName: _bankHolderCtrl.text.trim(),
        bankName: _bankNameCtrl.text.trim(),
      ),
    );
    if (mounted) setState(() => _isSaving = false);
  }

  Widget _switchRow(String label, bool value, ValueChanged<bool> onChanged) => Row(
        children: [
          Expanded(
            child: Text(label,
                style: TextStyle(
                    color: AppColors.textPrimary, fontWeight: FontWeight.w600, fontSize: 13.5)),
          ),
          Switch(value: value, onChanged: onChanged),
        ],
      );

  @override
  Widget build(BuildContext context) {
    final deliveryEnabled = ref.watch(settingsProvider.select((s) => s.deliveryEnabled));
    return Scaffold(
      appBar: AppBar(
        title: const Text('طرق الدفع'),
        leading: const AdminBackButton('/admin/settings'),
      ),
      body: !_isLoaded
          ? const LoadingWidget()
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                SettingsField(
                  controller: _minOrderCtrl,
                  label: 'الحد الأدنى للدفع الإلكتروني',
                  hint: '30',
                  suffix: AppStrings.sar,
                  keyboardType: TextInputType.number,
                ),
                const SizedBox(height: 16),
                // بلا توصيل يكفي مفتاح واحد للنقد، وأنواعه الأربعة حين يُفعَّل التوصيل
                if (!deliveryEnabled)
                  _switchRow(
                    'النقد',
                    _cashPolicy.allowsPickup,
                    (v) => setState(() =>
                        _cashPolicy = v ? CashPaymentPolicy.both : CashPaymentPolicy.disabled),
                  )
                else ...[
                  Text('النقد',
                      style: TextStyle(
                          color: AppColors.textPrimary,
                          fontWeight: FontWeight.w600,
                          fontSize: 13.5)),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final (policy, icon) in const [
                        (CashPaymentPolicy.both, Icons.check_circle_outline),
                        (CashPaymentPolicy.deliveryOnly, Icons.delivery_dining_outlined),
                        (CashPaymentPolicy.pickupOnly, Icons.storefront_outlined),
                        (CashPaymentPolicy.disabled, Icons.money_off),
                      ])
                        TypeChip(
                          label: policy.label,
                          icon: icon,
                          selected: _cashPolicy == policy,
                          onTap: () => setState(() => _cashPolicy = policy),
                        ),
                    ],
                  ),
                  const SizedBox(height: 10),
                ],
                if (Tenant.onlinePaymentsAvailable)
                  _switchRow('مدى وApple Pay', _onlinePaymentEnabled,
                      (v) => setState(() => _onlinePaymentEnabled = v)),
                _switchRow('التحويل البنكي اليدوي', _bankTransferEnabled,
                    (v) => setState(() => _bankTransferEnabled = v)),
                if (_bankTransferEnabled) ...[
                  const SizedBox(height: 8),
                  SettingsField(
                    controller: _bankIbanCtrl,
                    label: 'رقم الآيبان (IBAN)',
                    icon: Icons.account_balance_outlined,
                    hint: 'SA0000000000000000000000',
                  ),
                  const SizedBox(height: 12),
                  SettingsField(
                    controller: _bankHolderCtrl,
                    label: 'اسم صاحب الحساب',
                    icon: Icons.badge_outlined,
                  ),
                  const SizedBox(height: 12),
                  SettingsField(
                    controller: _bankNameCtrl,
                    label: 'اسم البنك (اختياري)',
                    icon: Icons.business_outlined,
                    hint: 'مصرف الراجحي',
                  ),
                ],
                const SizedBox(height: 28),
                AppButton(
                  label: AppStrings.save,
                  onPressed: _save,
                  isLoading: _isSaving,
                  icon: Icons.save,
                  width: double.infinity,
                ),
                const SizedBox(height: 24),
              ],
            ),
    );
  }
}
