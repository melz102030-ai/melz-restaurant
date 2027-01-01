import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/config/tenant.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/models/settings_model.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../core/services/settings_service.dart';
import '../../../shared/utils/format_utils.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../widgets/admin_nav_list.dart';
import '../widgets/admin_ui.dart';
import '../widgets/settings_form.dart';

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
  List<String> _saved = const [];
  bool _isLoaded = false;
  bool _isSaving = false;

  List<TextEditingController> get _fields => [_nameCtrl, _phoneCtrl, _reviewUrlCtrl];
  bool get _dirty => _isLoaded && !_sameAs(_saved);
  bool _sameAs(List<String> values) {
    for (var i = 0; i < _fields.length; i++) {
      if (_fields[i].text != values[i]) return false;
    }
    return true;
  }

  @override
  void initState() {
    super.initState();
    for (final c in _fields) {
      c.addListener(_onEdit);
    }
    _load();
  }

  void _onEdit() => setState(() {});

  Future<void> _load() async {
    final settings = await SettingsService.getSettings();
    if (!mounted) return;
    setState(() {
      _nameCtrl.text = settings.restaurantName;
      _phoneCtrl.text = settings.restaurantPhone;
      _reviewUrlCtrl.text = settings.googleReviewUrl ?? '';
      _saved = [for (final c in _fields) c.text];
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
    final values = [for (final c in _fields) c.text];
    final ok = await saveSettings(
      context,
      (current) => current.copyWith(
        restaurantName: _nameCtrl.text.trim(),
        restaurantPhone: _phoneCtrl.text.trim(),
        // الحقل الفارغ يمسح القيمة المحفوظة (انظر copyWith)
        googleReviewUrl: _reviewUrlCtrl.text.trim(),
      ),
    );
    if (mounted) {
      setState(() {
        if (ok) _saved = values;
        _isSaving = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final settings = ref.watch(settingsProvider);
    return Scaffold(
      appBar: AppBar(
        title: const Text('معلومات المطعم'),
        leading: const AdminBackButton('/admin/more'),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: AdminSaveButton(visible: _dirty, busy: _isSaving, onPressed: _save),
      body: !_isLoaded
          ? const LoadingWidget()
          : ListView(
              padding: kAdminPagePadding,
              children: [
                AdminCard(
                  padding: const EdgeInsets.all(16),
                  child: Column(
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
                    ],
                  ),
                ),
                const SizedBox(height: kAdminCardGap),
                AdminCard(
                  child: AdminRow(
                    icon: Icons.location_on_outlined,
                    label: 'موقع المطعم',
                    value: settings.hasRestaurantLocation ? 'محدد' : 'غير محدد',
                    valueColor: settings.hasRestaurantLocation ? null : AppColors.error,
                    chevron: true,
                    onTap: () => pickRestaurantLocation(context, settings),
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
  Object? _saved;

  // لقطة بكل ما في الشاشة، فيظهر «حفظ» عند أي اختلاف عن المحفوظ
  List<Object> get _snapshot => [
        _minOrderCtrl.text,
        _bankIbanCtrl.text,
        _bankHolderCtrl.text,
        _bankNameCtrl.text,
        _cashPolicy,
        _bankTransferEnabled,
        _onlinePaymentEnabled,
      ];
  bool get _dirty => _isLoaded && !_listEquals(_snapshot, _saved as List<Object>?);
  static bool _listEquals(List<Object> a, List<Object>? b) {
    if (b == null || a.length != b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (a[i] != b[i]) return false;
    }
    return true;
  }

  @override
  void initState() {
    super.initState();
    for (final c in [_minOrderCtrl, _bankIbanCtrl, _bankHolderCtrl, _bankNameCtrl]) {
      c.addListener(_onEdit);
    }
    _load();
  }

  void _onEdit() => setState(() {});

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
      _saved = _snapshot;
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
    final snapshot = _snapshot;
    final ok = await saveSettings(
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
    if (mounted) {
      setState(() {
        if (ok) _saved = snapshot;
        _isSaving = false;
      });
    }
  }

  static const _cashIcons = {
    CashPaymentPolicy.both: Icons.check_circle_outline,
    CashPaymentPolicy.deliveryOnly: Icons.delivery_dining_outlined,
    CashPaymentPolicy.pickupOnly: Icons.storefront_outlined,
    CashPaymentPolicy.disabled: Icons.money_off,
  };

  @override
  Widget build(BuildContext context) {
    final deliveryEnabled = ref.watch(settingsProvider.select((s) => s.deliveryEnabled));
    return Scaffold(
      appBar: AppBar(
        title: const Text('طرق الدفع'),
        leading: const AdminBackButton('/admin/more'),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: AdminSaveButton(visible: _dirty, busy: _isSaving, onPressed: _save),
      body: !_isLoaded
          ? const LoadingWidget()
          : ListView(
              padding: kAdminPagePadding,
              children: [
                AdminCard.rows(children: [
                  // بلا توصيل يكفي مفتاح واحد للنقد، وأنواعه الأربعة حين يُفعَّل التوصيل
                  if (!deliveryEnabled)
                    AdminSwitchRow(
                      icon: Icons.payments_outlined,
                      label: 'النقد',
                      value: _cashPolicy.allowsPickup,
                      onChanged: (v) => setState(() =>
                          _cashPolicy = v ? CashPaymentPolicy.both : CashPaymentPolicy.disabled),
                    )
                  else
                    AdminChoiceRow<CashPaymentPolicy>(
                      icon: Icons.payments_outlined,
                      label: 'النقد',
                      value: _cashPolicy,
                      options: [
                        for (final p in _cashIcons.keys) (value: p, label: p.label, icon: _cashIcons[p]!),
                      ],
                      onSelected: (p) => setState(() => _cashPolicy = p),
                    ),
                  if (Tenant.onlinePaymentsAvailable)
                    AdminSwitchRow(
                      icon: Icons.credit_card_outlined,
                      label: 'مدى وApple Pay',
                      value: _onlinePaymentEnabled,
                      onChanged: (v) => setState(() => _onlinePaymentEnabled = v),
                    ),
                  AdminSwitchRow(
                    icon: Icons.account_balance_outlined,
                    label: 'التحويل البنكي اليدوي',
                    value: _bankTransferEnabled,
                    onChanged: (v) => setState(() => _bankTransferEnabled = v),
                  ),
                ]),
                if (_bankTransferEnabled) ...[
                  const AdminSectionHeader('الحساب البنكي'),
                  AdminCard(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      children: [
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
                    ),
                  ),
                ],
                const AdminSectionHeader('الدفع الإلكتروني'),
                AdminCard(
                  padding: const EdgeInsets.all(16),
                  child: SettingsField(
                    controller: _minOrderCtrl,
                    label: 'الحد الأدنى للدفع الإلكتروني',
                    hint: '30',
                    suffix: AppStrings.sar,
                    keyboardType: TextInputType.number,
                  ),
                ),
              ],
            ),
    );
  }
}
