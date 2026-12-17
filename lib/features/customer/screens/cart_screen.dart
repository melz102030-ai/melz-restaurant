import 'dart:async';
import 'dart:convert';
import 'dart:js' as js;

import 'package:file_picker/file_picker.dart';
import '../../../core/theme/k_design.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:uuid/uuid.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/providers/auth_provider.dart';
import '../../../core/providers/cart_provider.dart';
import '../../../core/providers/combo_cart_provider.dart';
import '../../../core/models/combo_model.dart';
import '../../../core/providers/order_type_provider.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../core/providers/maintenance_provider.dart';
import '../../../core/providers/delivery_zone_provider.dart';
import '../../../core/models/order_model.dart';
import '../../../core/models/settings_model.dart';
import '../../../core/models/delivery_zone_model.dart';
import '../../../core/services/cloudinary_service.dart';
import '../../../core/models/menu_item_model.dart';
import '../../../core/models/user_model.dart';
import '../../../core/services/order_service.dart';
import '../../../core/services/online_payment.dart';
import '../../../core/services/delivery_zone_service.dart';
import '../../../shared/widgets/app_button.dart';
import '../../../shared/widgets/gradient_container.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../../auth/widgets/guest_checkout_sheet.dart';
import '../models/delivery_location_result.dart';
import 'delivery_location_picker_screen.dart' deferred as location_picker;
import '../providers/menu_provider.dart';

class CartScreen extends ConsumerStatefulWidget {
  const CartScreen({super.key});

  @override
  ConsumerState<CartScreen> createState() => _CartScreenState();
}

String _noPaymentMethodText(bool isDelivery) => isDelivery
    ? 'لا تتوفر طريقة دفع للتوصيل حالياً'
    : 'لا تتوفر طريقة دفع للاستلام من المطعم حالياً';

class _CartScreenState extends ConsumerState<CartScreen> {
  final _notesController = TextEditingController();
  bool _isPlacingOrder = false;
  // مفتاح منع التكرار (SEC-009): يبقى نفسه عند إعادة إرسال الطلب نفسه، ويتجدد إن تغيّر
  String? _orderKey;
  String? _orderKeyFor;
  OrderType _orderType = OrderType.pickup;
  // ما اختاره العميل بنفسه. المعتمد فعلاً هو _paymentMethodFor: اختياره إن بقي متاحاً،
  // وإلا أول طريقة متاحة، وnull إن لم تتوفر أي طريقة
  PaymentMethod? _chosenMethod;

  List<PaymentMethod> _methodsFor(RestaurantSettings settings, bool isDelivery) {
    final online = OnlinePayment.enabledFor(settings);
    return settings.paymentMethodsFor(
      isDelivery: isDelivery,
      online: online,
      applePay: online && OnlinePayment.applePaySupported,
    );
  }

  PaymentMethod? _paymentMethodFor(RestaurantSettings settings, bool isDelivery) {
    final methods = _methodsFor(settings, isDelivery);
    return methods.contains(_chosenMethod) ? _chosenMethod : methods.firstOrNull;
  }

  double? _deliveryLat;
  double? _deliveryLng;
  String? _deliveryAddressNote;
  // هل راجع العميل موقع التوصيل بنفسه هذه الجلسة؟ يبقى false عند التحميل التلقائي
  // للموقع الافتراضي المحفوظ، لعرض تأكيد قبل استخدامه دون مراجعة صريحة
  bool _locationReviewed = true;

  @override
  void initState() {
    super.initState();
    // يبدأ بنفس طريقة الاستلام التي اختارها العميل من الشاشة الرئيسية
    _orderType = ref.read(orderTypeProvider);

    // القائمة قد تكون محمّلة قبل فتح السلة، ولا يُطلق ref.listen على القيمة الحالية
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final menu = ref.read(menuItemsStreamProvider(null)).valueOrNull;
      if (menu != null) _syncCartWithMenu(menu);
    });

    // استعادة نص الملاحظة المحفوظ من الـ provider
    _notesController.text = ref.read(cartOrderNoteProvider);
    if (_notesController.text.isEmpty) {
      // عاد من صفحة الدفع بلا طلب
      final note = OnlinePayment.takeNote();
      if (note.isNotEmpty) {
        _notesController.text = note;
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) ref.read(cartOrderNoteProvider.notifier).state = _notesController.text;
        });
      }
    }
    _notesController.addListener(() {
      ref.read(cartOrderNoteProvider.notifier).state = _notesController.text;
    });

    // تحميل موقع التوصيل الافتراضي المحفوظ للعميل تلقائياً إن وُجد
    final user = ref.read(authProvider);
    if (user != null && user.hasSavedLocation) {
      _deliveryLat = user.savedLat;
      _deliveryLng = user.savedLng;
      _deliveryAddressNote = user.savedAddress;
      _locationReviewed = false;
      _skipConfirmIfRecentlyConfirmed(user.savedLat!, user.savedLng!);
    }
  }

  // إن أكّد العميل هذا العنوان بالذات خلال آخر 24 ساعة، لا داعٍ لإزعاجه بنفس
  // سؤال التأكيد مرة أخرى في كل طلب جديد — يبقى التأكيد الأول كافياً مؤقتاً
  Future<void> _skipConfirmIfRecentlyConfirmed(double lat, double lng) async {
    final prefs = await SharedPreferences.getInstance();
    final savedKey = prefs.getString('confirmed_location_key');
    final savedAt = prefs.getInt('confirmed_location_at');
    if (savedKey == null || savedAt == null) return;
    final elapsed = DateTime.now().millisecondsSinceEpoch - savedAt;
    if (elapsed > const Duration(hours: 24).inMilliseconds) return;
    if (savedKey == _locationCacheKey(lat, lng) && mounted) {
      setState(() => _locationReviewed = true);
    }
  }

  Future<void> _rememberLocationConfirmed(double lat, double lng) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('confirmed_location_key', _locationCacheKey(lat, lng));
    await prefs.setInt('confirmed_location_at', DateTime.now().millisecondsSinceEpoch);
  }

  String _locationCacheKey(double lat, double lng) =>
      '${lat.toStringAsFixed(4)},${lng.toStringAsFixed(4)}';

  @override
  void dispose() {
    _notesController.dispose();
    super.dispose();
  }

  // الخريطة تُحمَّل عند أول فتح فقط، لأن كثيراً من العملاء لا يختارون التوصيل
  bool _openingLocationPicker = false;

  Future<void> _pickDeliveryLocation() async {
    if (_openingLocationPicker) return;
    _openingLocationPicker = true;
    try {
      await location_picker.loadLibrary();
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: const Text('تعذّر فتح الخريطة، تحقق من الاتصال وحاول مجدداً'),
          backgroundColor: AppColors.error,
        ));
      }
      return;
    } finally {
      _openingLocationPicker = false;
    }
    if (!mounted) return;
    final result = await Navigator.of(context, rootNavigator: true)
        .push<DeliveryLocationResult>(
      MaterialPageRoute(
        builder: (_) => location_picker.DeliveryLocationPickerScreen(
          initialLat: _deliveryLat,
          initialLng: _deliveryLng,
          initialNote: _deliveryAddressNote,
        ),
      ),
    );
    if (result != null && mounted) {
      setState(() {
        _deliveryLat = result.lat;
        _deliveryLng = result.lng;
        _deliveryAddressNote = result.addressNote;
        _locationReviewed = true;
      });
    }
  }

  // عند استخدام الموقع الافتراضي المحفوظ دون مراجعة صريحة من العميل هذه الجلسة،
  // نطلب تأكيداً قبل إرسال الطلب — لتفادي التوصيل لعنوان قديم دون انتباه العميل
  Future<bool> _confirmSavedLocationIfNeeded() async {
    if (_locationReviewed) return true;
    final choice = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('تأكيد موقع التوصيل'),
        content: Text(
          _deliveryAddressNote != null && _deliveryAddressNote!.isNotEmpty
              ? 'سيتم التوصيل إلى عنوانك المحفوظ:\n${_deliveryAddressNote!}\n\nهل هذا صحيح؟'
              : 'سيتم التوصيل إلى موقعك المحفوظ سابقاً. هل هذا صحيح؟',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('تغيير الموقع'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('نعم، متابعة'),
          ),
        ],
      ),
    );
    if (choice == true) {
      setState(() => _locationReviewed = true);
      if (_deliveryLat != null && _deliveryLng != null) {
        _rememberLocationConfirmed(_deliveryLat!, _deliveryLng!);
      }
      return true;
    }
    if (choice == false) await _pickDeliveryLocation();
    return false;
  }

  // تحذير إذا كان الموقع الحالي (GPS) بعيداً بشكل ملحوظ عن موقع التوصيل المحدد
  Future<bool> _confirmDistanceIfFar() async {
    const farThresholdKm = 2.0;
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        return true; // تعذّر التحقق — لا نمنع إتمام الطلب
      }
      final pos = await Geolocator.getCurrentPosition(desiredAccuracy: LocationAccuracy.medium)
          .timeout(const Duration(seconds: 6));
      final distanceKm =
          Geolocator.distanceBetween(pos.latitude, pos.longitude, _deliveryLat!, _deliveryLng!) /
              1000;
      if (distanceKm < farThresholdKm) return true;
      if (!mounted) return true;

      final proceed = await showDialog<bool>(
        context: context,
        builder: (_) => AlertDialog(
          title: Row(
            children: [
              Icon(Icons.warning_amber_rounded, color: AppColors.warning),
              const SizedBox(width: 8),
              const Expanded(child: Text('موقع التوصيل بعيد عن موقعك الحالي')),
            ],
          ),
          content: Text(
            'موقع التوصيل المحدد يبعد عن موقعك الحالي حوالي ${distanceKm.toStringAsFixed(1)} كم.\n'
            'هل تريد المتابعة أم تعديل الموقع؟',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('تعديل الموقع'),
            ),
            ElevatedButton(
              onPressed: () => Navigator.pop(context, true),
              style: ElevatedButton.styleFrom(backgroundColor: AppColors.warning),
              child: const Text('متابعة رغم ذلك'),
            ),
          ],
        ),
      );
      if (proceed == false) await _pickDeliveryLocation();
      return proceed == true;
    } catch (_) {
      return true; // تعذّر تحديد الموقع الحالي — لا نمنع إتمام الطلب
    }
  }

  // يحدد رسوم التوصيل: حسب النطاق (المسافة) إن كان مُفعّلاً عند الإدارة، وإلا الرسم الثابت
  ({double fee, String? zoneId, String? zoneName, bool outsideServiceArea})
      _resolveDeliveryPricing(RestaurantSettings settings, List<DeliveryZone> zones) {
    if (!settings.useDeliveryZones || !settings.hasRestaurantLocation || zones.isEmpty) {
      return (fee: settings.deliveryFee, zoneId: null, zoneName: null, outsideServiceArea: false);
    }
    if (_deliveryLat == null || _deliveryLng == null) {
      return (fee: settings.deliveryFee, zoneId: null, zoneName: null, outsideServiceArea: false);
    }
    final distance = DeliveryZoneService.distanceKm(
      settings.restaurantLat!,
      settings.restaurantLng!,
      _deliveryLat!,
      _deliveryLng!,
    );
    final zone = DeliveryZoneService.resolveZone(zones, distance);
    if (zone == null) {
      return (fee: 0, zoneId: null, zoneName: null, outsideServiceArea: true);
    }
    return (fee: zone.fee, zoneId: zone.id, zoneName: zone.name, outsideServiceArea: false);
  }

  // دفع ثم أغلق الصفحة فبقيت سلته: الخادم يرفض الجلسة برمز repeat-paid-order، فيُسأل العميل.
  // null: اختار تتبع طلبه، أو أغلق السؤال (PAY-008)
  Future<({String checkoutId, int amountHalalas, String project})?> _createCheckout(
      Map<String, dynamic> request) async {
    try {
      return await OrderService.createCheckout(request);
    } on OrderRejectedException catch (e) {
      if (!mounted) rethrow;
      // بدأ الدفع ولم يصل جواب البنك بعد: قد تكون خُصمت، فلا يُدفع مرة ثانية إلا بقراره (PAY-014)
      if (e.code == 'payment-in-progress') {
        final payAgain = await showDialog<bool>(
          context: context,
          builder: (ctx) => AlertDialog(
            title: const Text('لديك دفعة قيد التأكيد'),
            content: const Text('إن وافقت عليها في تطبيق البنك فانتظر دقيقة ثم تحقق. وإن لم تكملها فادفع من جديد'),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('دفع من جديد')),
              ElevatedButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تحقق الآن')),
            ],
          ),
        );
        if (!mounted || payAgain == null) return null;
        return _createCheckout(payAgain ? {...request, 'confirmWaiting': true} : request);
      }
      final orderId = e.data['orderId'];
      if (e.code != 'repeat-paid-order' || orderId is! String) rethrow;
      final again = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('لديك طلب مدفوع بنفس الأصناف'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('طلب جديد')),
            ElevatedButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('تتبّع طلبي')),
          ],
        ),
      );
      if (!mounted || again == null) return null;
      if (!again) {
        ref.read(cartProvider.notifier).clear();
        ref.read(comboCartProvider.notifier).clear();
        ref.read(cartOrderNoteProvider.notifier).state = '';
        _notesController.clear();
        context.go('/track/$orderId');
        return null;
      }
      return _createCheckout({...request, 'confirmRepeat': true});
    }
  }

  Future<void> _placeOrder() async {
    if (_isPlacingOrder) return;

    final cart = ref.read(cartProvider);
    final comboCart = ref.read(comboCartProvider);
    if (cart.isEmpty && comboCart.isEmpty) return;

    // يُضبط فوراً عند أول ضغطة، قبل أي عملية غير متزامنة (بما فيها حواري
    // تأكيد الموقع/المسافة التي قد تنتظر عدة ثوانٍ لتحديد الموقع الجغرافي) —
    // سابقاً كان يُضبط بعدها، فيبقى الزر قابلاً للضغط خلال هذه الفترة، وأي
    // ضغطة ثانية أثناءها كانت تمرّ من الحارس أعلاه وتُنشئ طلباً مكرَّراً فعلياً
    setState(() => _isPlacingOrder = true);
    try {
      final settings = ref.read(settingsProvider);
      final cartTotal = ref.read(cartTotalProvider) + ref.read(comboCartTotalProvider);

      if (!settings.openFor(tester: ref.read(isMaintenanceTesterProvider))) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(settings.maintenanceMode
              ? 'الموقع تحت الصيانة والتحديث'
              : 'المطعم مغلق حالياً، لا يمكن إرسال الطلب'),
          backgroundColor: AppColors.error,
        ));
        return;
      }

      if (cartTotal < settings.minOrderAmount) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(
            'الحد الأدنى للطلب ${settings.minOrderAmount.toStringAsFixed(0)} ${AppStrings.sar}'),
          backgroundColor: AppColors.warning,
        ));
        return;
      }

      final isDelivery =
          settings.deliveryEnabled && _orderType == OrderType.delivery;

      if (isDelivery && (_deliveryLat == null || _deliveryLng == null)) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('الرجاء تحديد موقع التوصيل على الخريطة أولاً'),
          backgroundColor: AppColors.warning,
        ));
        return;
      }

      final zones = ref.read(deliveryZonesProvider).valueOrNull ?? const <DeliveryZone>[];
      final pricing = _resolveDeliveryPricing(settings, zones);

      if (isDelivery && pricing.outsideServiceArea) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('عذراً، موقعك خارج نطاق التوصيل المتاح'),
          backgroundColor: AppColors.error,
        ));
        return;
      }

      final paymentMethod = _paymentMethodFor(settings, isDelivery);
      if (paymentMethod == null) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(_noPaymentMethodText(isDelivery)),
          backgroundColor: AppColors.error,
        ));
        return;
      }

      if (isDelivery) {
        final locationOk = await _confirmSavedLocationIfNeeded();
        if (!locationOk || !mounted) return;
        final distanceOk = await _confirmDistanceIfFar();
        if (!distanceOk || !mounted) return;
      }

      var user = ref.read(authProvider);
      if (user == null) {
        final loggedIn = await showCustomerLoginSheet(context);
        if (loggedIn == null || !mounted) return;
        await ref.read(authProvider.notifier).login(loggedIn);
        user = ref.read(authProvider);
        if (user == null) return;
      }

      final deliveryFee = isDelivery ? pricing.fee : 0.0;

      final notes = _notesController.text.trim();
      final request = <String, dynamic>{
        'items': ref.read(cartProvider).map((c) => c.toOrderRequest()).toList(),
        'combos': ref.read(comboCartProvider).map((e) => e.toOrderRequest()).toList(),
        'orderType': (isDelivery ? OrderType.delivery : OrderType.pickup).name,
        if (isDelivery) ...{
          'deliveryLat': _deliveryLat,
          'deliveryLng': _deliveryLng,
          'deliveryAddress': _deliveryAddressNote,
        },
        if (notes.isNotEmpty) 'notes': notes,
        'paymentMethod': paymentMethod.name,
        // الخادم يرفض الطلب إن اختلف إجماليه عمّا رآه العميل على الشاشة
        'expectedTotal': cartTotal + deliveryFee,
      };

      // مدى وApple Pay: لا طلب قبل الدفع. السلة تبقى حتى يعود العميل من صفحة الدفع بطلب
      if (OnlinePayment.isOnline(paymentMethod)) {
        final checkout = await _createCheckout(request);
        if (checkout == null || !mounted) return;
        OnlinePayment.open(
          checkoutId: checkout.checkoutId,
          amountHalalas: checkout.amountHalalas,
          method: paymentMethod,
          project: checkout.project,
          customerPhone: user.phone,
          orderNote: _notesController.text,
        );
        return;
      }

      final requestJson = jsonEncode(request);
      if (_orderKeyFor != requestJson) {
        _orderKey = const Uuid().v4();
        _orderKeyFor = requestJson;
      }
      final placed = await OrderService.submitOrder({...request, 'idempotencyKey': _orderKey});
      _orderKey = null;
      _orderKeyFor = null;
      final orderId = placed.orderId;
      ref.read(cartProvider.notifier).clear();
      ref.read(comboCartProvider.notifier).clear();
      ref.read(cartOrderNoteProvider.notifier).state = '';
      _notesController.clear();
      if (!mounted) return;
      try {
        js.context.callMethod('requestNotifyPermission', []);
      } catch (_) {}

      // الطلب موجود فعلاً بحالة paymentStatus.pending — نعرض بيانات التحويل
      // البنكي الآن ونتيح إرفاق الإيصال، ونتابع لشاشة التتبع بعدها دائماً
      // (سواء أرفق الإيصال الآن أو لاحقاً) — التحقق الفعلي يدوي من الأدمن
      if (paymentMethod == PaymentMethod.manualBankTransfer && mounted) {
        await _showBankTransferSheet(orderId, placed.total);
        if (!mounted) return;
      }

      context.go('/track/$orderId');
    } on OrderRejectedException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(e.message),
          backgroundColor: AppColors.error,
        ));
      }
    } catch (e, st) {
      // خطأ غير متوقع في المتصفح (لا رفض من الخادم): سببه في Console للتشخيص
      debugPrint('place-order-failed: $e\n$st');
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text('فشل إرسال الطلب، حاول مجدداً'),
          backgroundColor: AppColors.error,
        ));
      }
    } finally {
      if (mounted) setState(() => _isPlacingOrder = false);
    }
  }

  // يعرض بيانات التحويل البنكي وخيار إرفاق الإيصال مباشرة بعد إنشاء الطلب
  Future<void> _showBankTransferSheet(String orderId, double total) async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _BankTransferSheet(orderId: orderId, total: total),
    );
  }

  void _syncCartWithMenu(List<MenuItemModel> menu) {
    // قائمة فارغة قد تعني عدم الاتصال بعد، ولا تبرر تفريغ سلة العميل
    if (menu.isEmpty) return;
    final result = ref.read(cartProvider.notifier).syncWithMenu(menu);
    final combos = ref.read(activeCombosProvider).valueOrNull;
    final comboResult = combos == null || combos.isEmpty
        ? null
        : ref.read(comboCartProvider.notifier).syncWithMenu(combos, menu);
    if (!mounted) return;
    final removedNames = [...result.removedNames, ...?comboResult?.removedNames];
    final messages = <String>[
      if (removedNames.isNotEmpty)
        'حذفنا من سلتك ما لم يعد متوفراً: ${removedNames.join('، ')}',
      if (result.pricesChanged || comboResult?.pricesChanged == true) 'تم تحديث أسعار سلتك حسب القائمة الحالية',
    ];
    if (messages.isEmpty) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: Text(messages.join('\n')),
      backgroundColor: AppColors.warning,
      duration: const Duration(seconds: 6),
    ));
  }

  @override
  Widget build(BuildContext context) {
    ref.listen<AsyncValue<List<MenuItemModel>>>(menuItemsStreamProvider(null), (_, next) {
      final menu = next.valueOrNull;
      if (menu != null) _syncCartWithMenu(menu);
    });
    ref.listen<AsyncValue<List<ComboModel>>>(activeCombosProvider, (_, next) {
      final menu = ref.read(menuItemsStreamProvider(null)).valueOrNull;
      if (next.hasValue && menu != null) _syncCartWithMenu(menu);
    });
    final cart = ref.watch(cartProvider);
    final comboCart = ref.watch(comboCartProvider);
    final contact = ref.watch(authProvider);
    final cartItemsTotal = ref.watch(cartTotalProvider);
    final comboTotal = ref.watch(comboCartTotalProvider);
    final cartTotal = cartItemsTotal + comboTotal;
    final settings = ref.watch(settingsProvider);
    final zones = ref.watch(deliveryZonesProvider).valueOrNull ?? const <DeliveryZone>[];
    final isDelivery =
        settings.deliveryEnabled && _orderType == OrderType.delivery;
    final pricing = _resolveDeliveryPricing(settings, zones);
    final deliveryFee = isDelivery ? pricing.fee : 0.0;
    final total = cartTotal + deliveryFee;
    final locationMissing = isDelivery && (_deliveryLat == null || _deliveryLng == null);
    final outsideServiceArea = isDelivery && pricing.outsideServiceArea;
    // عند التسعير بحسب النطاق، لا نعرض رسوم التوصيل ولا الإجمالي قبل تحديد
    // الموقع — الرسم الفعلي يعتمد على المسافة ولا يجوز تخمينه مسبقاً
    final pricePendingLocation = isDelivery && settings.useDeliveryZones && locationMissing;
    final methods = _methodsFor(settings, isDelivery);
    final paymentMethod = _paymentMethodFor(settings, isDelivery);
    final isOpen = settings.openFor(tester: ref.watch(isMaintenanceTesterProvider));

    return Scaffold(
      appBar: AppBar(
        title: const Text(AppStrings.myCart),
        leading: IconButton(
          icon: Icon(Icons.arrow_back_ios),
          onPressed: () => context.pop(),
        ),
        actions: [
          if (cart.isNotEmpty || comboCart.isNotEmpty)
            TextButton.icon(
              onPressed: () {
                showDialog(
                  context: context,
                  builder: (_) => AlertDialog(
                    title: const Text('تفريغ السلة'),
                    content: const Text('هل تريد إزالة جميع العناصر؟'),
                    actions: [
                      TextButton(
                        onPressed: () => Navigator.pop(context),
                        child: const Text(AppStrings.cancel),
                      ),
                      TextButton(
                        onPressed: () {
                          ref.read(cartProvider.notifier).clear();
                          ref.read(comboCartProvider.notifier).clear();
                          ref.read(cartOrderNoteProvider.notifier).state = '';
                          _notesController.clear();
                          Navigator.pop(context);
                        },
                        child: const Text(AppStrings.delete,
                            style: TextStyle(color: AppColors.error)),
                      ),
                    ],
                  ),
                );
              },
              icon: Icon(Icons.delete_outline, color: AppColors.error),
              label: const Text(
                'تفريغ',
                style: TextStyle(color: AppColors.error),
              ),
            ),
        ],
      ),
      body: cart.isEmpty && comboCart.isEmpty
          ? const EmptyState(
              message: 'سلتك فارغة\nتصفح قائمتنا وأضف ما يعجبك!',
              icon: Icons.shopping_cart_outlined,
            )
          : Column(
              children: [
                Expanded(
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      // Cart items
                      ...cart.asMap().entries.map((e) {
                        final cartItem = e.value;
                        return _CartItemTile(
                          cartItem: cartItem,
                          index: e.key,
                        );
                      }),

                      // Combo cart items
                      if (comboCart.isNotEmpty) ...[
                        const SizedBox(height: 8),
                        ...comboCart.map((entry) => _ComboCartTile(entry: entry)),
                      ],

                      if (contact != null && contact.role == UserRole.customer) ...[
                        const SizedBox(height: 8),
                        _ContactCard(
                          name: contact.name,
                          phone: contact.phone,
                        ),
                      ],

                      const SizedBox(height: 16),

                      // Notes
                      GlassMorphCard(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Icon(Icons.note_alt_outlined,
                                    color: AppColors.textSecondary, size: 20),
                                const SizedBox(width: 8),
                                Text(
                                  AppStrings.notes,
                                  style: TextStyle(
                                    color: AppColors.textSecondary,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 12),
                            TextField(
                              controller: _notesController,
                              maxLines: 3,
                              style: TextStyle(color: AppColors.textPrimary),
                              decoration: const InputDecoration(
                                hintText: AppStrings.notesHint,
                                border: OutlineInputBorder(),
                              ),
                            ),
                          ],
                        ),
                      ),

                      if (settings.deliveryEnabled) ...[
                        const SizedBox(height: 16),
                        _OrderTypeToggle(
                          orderType: _orderType,
                          onChanged: (t) {
                            setState(() => _orderType = t);
                            ref.read(orderTypeProvider.notifier).state = t;
                          },
                        ),
                      ],

                      if (isDelivery) ...[
                        const SizedBox(height: 16),
                        _DeliveryLocationCard(
                          hasLocation: !locationMissing,
                          addressNote: _deliveryAddressNote,
                          outsideServiceArea: outsideServiceArea,
                          onTap: _pickDeliveryLocation,
                        ),
                      ],

                      const SizedBox(height: 16),

                      // Price summary
                      GlassMorphCard(
                        child: Column(
                          children: [
                            _PriceRow(AppStrings.subtotal,
                                '${cartTotal.toStringAsFixed(2)} ${AppStrings.sar}'),
                            const SizedBox(height: 8),
                            _PriceRow(
                                isDelivery
                                    ? (pricing.zoneName != null
                                        ? '${AppStrings.deliveryFee} (${pricing.zoneName})'
                                        : AppStrings.deliveryFee)
                                    : 'الاستلام من المطعم',
                                !isDelivery
                                    ? 'مجاناً'
                                    : pricePendingLocation
                                        ? 'بعد تحديد الموقع'
                                        : outsideServiceArea
                                            ? 'خارج النطاق'
                                            : '${deliveryFee.toStringAsFixed(2)} ${AppStrings.sar}',
                                valueColor: pricePendingLocation ? AppColors.textHint : null),
                            Divider(color: AppColors.surfaceLight),
                            _PriceRow(
                              AppStrings.total,
                              pricePendingLocation
                                  ? 'بعد تحديد الموقع'
                                  : '${total.toStringAsFixed(2)} ${AppStrings.sar}',
                              isBold: true,
                              valueColor: pricePendingLocation ? AppColors.textHint : AppColors.purple,
                            ),
                            if (cartTotal < settings.minOrderAmount) ...[
                              const SizedBox(height: 8),
                              Container(
                                padding: const EdgeInsets.all(8),
                                decoration: BoxDecoration(
                                  color: AppColors.warning.withOpacity(0.1),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  'الحد الأدنى للطلب ${settings.minOrderAmount.toStringAsFixed(0)} ${AppStrings.sar}',
                                  style: TextStyle(
                                    color: AppColors.warning,
                                    fontSize: 13,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                      const SizedBox(height: 100),
                    ],
                  ),
                ),
              ],
            ),
      bottomNavigationBar: (cart.isEmpty && comboCart.isEmpty)
          ? Padding(
              padding: const EdgeInsets.all(16),
              child: AppButton(
                label: 'تصفح القائمة',
                onPressed: () => context.go('/home'),
                icon: Icons.restaurant_menu,
                width: double.infinity,
              ),
            )
          : Container(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
              decoration: BoxDecoration(
                color: AppColors.surface,
                boxShadow: [
                  BoxShadow(
                    color: Colors.black26,
                    blurRadius: 10,
                    offset: Offset(0, -4),
                  ),
                ],
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (paymentMethod != null) Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: _PaymentMethodToggle(
                      method: paymentMethod,
                      onChanged: (m) => setState(() => _chosenMethod = m),
                      methods: methods,
                      cashLabel: (!settings.deliveryEnabled &&
                              !(settings.bankTransferEnabled && settings.hasBankTransferInfo))
                          ? 'الاستلام والدفع من المطعم'
                          : 'نقداً',
                    ),
                  ),
                  if (!isOpen)
                    Container(
                      width: double.infinity,
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.symmetric(
                          horizontal: 14, vertical: 10),
                      decoration: BoxDecoration(
                        color: AppColors.error.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                            color: AppColors.error.withOpacity(0.3)),
                      ),
                      child: Row(
                        children: [
                          Icon(settings.maintenanceMode ? Icons.build_outlined : Icons.access_time,
                              color: AppColors.error, size: 18),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              settings.maintenanceMode
                                  ? 'الموقع تحت الصيانة والتحديث'
                                  : !settings.isOpen
                                  ? 'المطعم مغلق حالياً من قِبل الإدارة'
                                  : 'المطعم مغلق · يفتح ${settings.openTimeLabel}',
                              style: TextStyle(
                                  color: AppColors.error, fontSize: 13),
                            ),
                          ),
                        ],
                      ),
                    )
                  else if (paymentMethod == null)
                    Container(
                      width: double.infinity,
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.symmetric(
                          horizontal: 14, vertical: 10),
                      decoration: BoxDecoration(
                        color: AppColors.error.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                            color: AppColors.error.withOpacity(0.3)),
                      ),
                      child: Row(
                        children: [
                          Icon(Icons.money_off,
                              color: AppColors.error, size: 18),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              _noPaymentMethodText(isDelivery),
                              style: TextStyle(
                                  color: AppColors.error, fontSize: 13),
                            ),
                          ),
                        ],
                      ),
                    ),
                  AppButton(
                    label:
                        '${AppStrings.checkout} - ${total.toStringAsFixed(2)} ${AppStrings.sar}',
                    onPressed: (isOpen && paymentMethod != null)
                        ? _placeOrder
                        : null,
                    isLoading: _isPlacingOrder,
                    icon: Icons.check_circle,
                    width: double.infinity,
                    color: (isOpen && paymentMethod != null)
                        ? AppColors.purple
                        : AppColors.textHint,
                  ),
                ],
              ),
            ),
    );
  }
}

class _CartItemTile extends ConsumerWidget {
  final CartItem cartItem;
  final int index;

  const _CartItemTile({required this.cartItem, required this.index});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cart = ref.read(cartProvider.notifier);
    final d = KDesign.of(context);

    return Container(
      margin: d.modern
          ? const EdgeInsets.only(bottom: 12 + KDesign.shadowOffset, right: KDesign.shadowOffset)
          : const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: d.modern
          ? d.box()
          : BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.black.withOpacity(0.06)),
      ),
      child: Row(
        children: [
          // Image
          ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: cartItem.item.imageUrl != null
                ? Image.network(
                    CloudinaryService.optimized(cartItem.item.imageUrl, width: 150),
                    width: 64,
                    height: 64,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => _placeholder(),
                  )
                : _placeholder(),
          ),
          const SizedBox(width: 12),

          // Name and price
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  cartItem.item.name,
                  style: TextStyle(
                    color: AppColors.textPrimary,
                    fontWeight: FontWeight.w600,
                    fontSize: 14,
                  ),
                ),
                if (cartItem.item.excludeBasePrice) ...[
                  const SizedBox(height: 4),
                  ...cartItem.optionLines.map(
                    (line) => Padding(
                      padding: const EdgeInsets.only(bottom: 2),
                      child: Text(
                        line,
                        style: TextStyle(
                          color: AppColors.textPrimary,
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ),
                ] else ...[
                  // كل خيار في سطر مستقل بخط واضح، والوجبة بعنوانها ثم محتواها
                  for (final name in cartItem.selectedOptions.expand((g) => g.selectedNames))
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Text(
                        '• $name',
                        style: TextStyle(
                          color: AppColors.textPrimary,
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  if (cartItem.combo != null) ...[
                    Padding(
                      padding: const EdgeInsets.only(top: 6),
                      child: Text(
                        cartItem.combo!.summary,
                        style: TextStyle(
                          color: AppColors.purple,
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ],
                if (cartItem.note != null && cartItem.note!.isNotEmpty) ...[
                  const SizedBox(height: 3),
                  Row(
                    children: [
                      Icon(Icons.edit_note_outlined,
                          size: 13, color: AppColors.purple.withOpacity(0.7)),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          cartItem.note!,
                          style: TextStyle(
                              color: AppColors.purple.withOpacity(0.8),
                              fontSize: 11,
                              fontStyle: FontStyle.italic),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                ],
                const SizedBox(height: 4),
                Text(
                  // بلا عدّاد كمية: السعر المعروض هو إجمالي الصنف، لا سعر الوحدة
                  '${(cartItem.item.excludeBasePrice ? cartItem.total : cartItem.unitPrice).toStringAsFixed(2)} ${AppStrings.sar}',
                  style: TextStyle(color: AppColors.purple, fontSize: 13),
                ),
              ],
            ),
          ),

          // Quantity controls
          Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              // صنف لا يُحتسب سعره: الكمية تُحدَّد من عدد كل خيار في صفحة الصنف،
              // فلا عدّاد له هنا، ويظهر بدله مجموع عدد خياراته (٥ كوكتيل + ٣ كاتشب = ٨)
              if (cartItem.item.excludeBasePrice)
                Text(
                  'الكمية: ${cartItem.totalOptionsQuantity}',
                  style: TextStyle(
                    color: AppColors.textPrimary,
                    fontSize: 13,
                    fontWeight: FontWeight.bold,
                  ),
                )
              else
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 2),
                decoration: BoxDecoration(
                  color: AppColors.surfaceLight,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _QtyButton(
                      icon: Icons.remove,
                      label: 'إنقاص الكمية',
                      onTap: () {
                        final wasLastOne = cartItem.quantity == 1;
                        final removed = cartItem;
                        cart.removeItem(cartItem.cartKey);
                        if (wasLastOne) {
                          ScaffoldMessenger.of(context)
                            ..clearSnackBars()
                            ..showSnackBar(SnackBar(
                              content: Text('تم حذف ${removed.item.name}'),
                              action: SnackBarAction(
                                label: 'تراجع',
                                textColor: Colors.white,
                                onPressed: () =>
                                    cart.addItem(removed.item, removed.selectedOptions, removed.note, removed.combo),
                              ),
                              duration: const Duration(seconds: 4),
                              // له زر تراجع، ومع ذلك يختفي بعد المدة
                              persist: false,
                            ));
                        }
                      },
                    ),
                    SizedBox(
                      width: 22,
                      child: Text(
                        '${cartItem.quantity}',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: AppColors.textPrimary,
                          fontSize: 14,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                    _QtyButton(
                      icon: Icons.add,
                      label: 'زيادة الكمية',
                      onTap: () => cart.addItem(cartItem.item, cartItem.selectedOptions, cartItem.note, cartItem.combo),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 6),
              // Delete
              Tooltip(
                message: 'حذف الصنف من السلة',
                child: InkWell(
                  borderRadius: BorderRadius.circular(20),
                  onTap: () {
                    final removed = cartItem;
                    cart.deleteItem(cartItem.cartKey);
                    ScaffoldMessenger.of(context)
                      ..clearSnackBars()
                      ..showSnackBar(SnackBar(
                        content: Text('تم حذف ${removed.item.name}'),
                        action: SnackBarAction(
                          label: 'تراجع',
                          textColor: Colors.white,
                          onPressed: () {
                            for (var i = 0; i < removed.quantity; i++) {
                              cart.addItem(removed.item, removed.selectedOptions, removed.note, removed.combo);
                            }
                          },
                        ),
                        duration: const Duration(seconds: 4),
                              // له زر تراجع، ومع ذلك يختفي بعد المدة
                              persist: false,
                      ));
                  },
                  child: Container(
                    width: 32,
                    height: 32,
                    alignment: Alignment.center,
                    child: Icon(Icons.delete_outline,
                        color: AppColors.textHint, size: 17),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    ).animate(delay: Duration(milliseconds: index * 50)).fadeIn().slideX(begin: 0.1);
  }

  Widget _placeholder() {
    return Container(
      width: 64,
      height: 64,
      decoration: BoxDecoration(color: AppColors.surfaceLight),
      child: Icon(Icons.restaurant, color: AppColors.textHint, size: 28),
    );
  }
}

class _QtyButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _QtyButton({required this.icon, required this.label, required this.onTap});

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

// رقم تواصل العميل المستخدم في الطلب، حتى يراه ويعدّله قبل الإرسال
class _ContactCard extends StatelessWidget {
  final String name;
  final String phone;
  const _ContactCard({required this.name, required this.phone});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 10, 14, 10),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.surfaceLight),
      ),
      child: Row(
        children: [
          Icon(Icons.phone_outlined, color: AppColors.purple, size: 20),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('رقم التواصل',
                    style: TextStyle(color: AppColors.textSecondary, fontSize: 12)),
                Text(phone,
                    textDirection: TextDirection.ltr,
                    style: TextStyle(
                        color: AppColors.textPrimary,
                        fontWeight: FontWeight.w600,
                        fontSize: 14)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _DeliveryLocationCard extends StatelessWidget {
  final bool hasLocation;
  final String? addressNote;
  final bool outsideServiceArea;
  final VoidCallback onTap;

  const _DeliveryLocationCard({
    required this.hasLocation,
    required this.addressNote,
    required this.outsideServiceArea,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final color = outsideServiceArea
        ? AppColors.error
        : hasLocation
            ? AppColors.success
            : AppColors.warning;

    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: color.withOpacity(0.08),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: color.withOpacity(0.35)),
        ),
        child: Row(
          children: [
            Icon(
              outsideServiceArea
                  ? Icons.location_off
                  : hasLocation
                      ? Icons.location_on
                      : Icons.add_location_alt_outlined,
              color: color,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    outsideServiceArea
                        ? 'موقعك خارج نطاق التوصيل'
                        : hasLocation
                            ? 'تم تحديد موقع التوصيل'
                            : 'حدّد موقع التوصيل',
                    style: TextStyle(
                      color: color,
                      fontWeight: FontWeight.bold,
                      fontSize: 14,
                    ),
                  ),
                  if (hasLocation && addressNote != null && addressNote!.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Text(
                        addressNote!,
                        style: TextStyle(color: AppColors.textSecondary, fontSize: 12),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    )
                  else if (!hasLocation)
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Text(
                        'عبر GPS أو التحديد اليدوي على الخريطة',
                        style: TextStyle(color: AppColors.textSecondary, fontSize: 12),
                      ),
                    ),
                ],
              ),
            ),
            Text(
              hasLocation ? 'تغيير' : 'تحديد',
              style: TextStyle(color: color, fontWeight: FontWeight.bold, fontSize: 13),
            ),
          ],
        ),
      ),
    );
  }
}

class _OrderTypeToggle extends StatelessWidget {
  final OrderType orderType;
  final ValueChanged<OrderType> onChanged;

  const _OrderTypeToggle({required this.orderType, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: AppColors.surfaceLight,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          Expanded(
            child: _ToggleOption(
              label: 'استلام من المطعم',
              icon: Icons.storefront,
              isSelected: orderType == OrderType.pickup,
              onTap: () => onChanged(OrderType.pickup),
            ),
          ),
          Expanded(
            child: _ToggleOption(
              label: 'توصيل',
              icon: Icons.delivery_dining,
              isSelected: orderType == OrderType.delivery,
              onTap: () => onChanged(OrderType.delivery),
            ),
          ),
        ],
      ),
    );
  }
}

// نافذة التحويل البنكي اليدوي — تظهر فور إنشاء الطلب، تعرض بيانات الحساب
// بشكل أنيق مع نسخ بضغطة، وتتيح إرفاق إيصال التحويل (صورة أو PDF) ليراجعه
// الأدمن يدوياً. العميل يقدر يتخطاها ويرفق الإيصال لاحقاً.
class _BankTransferSheet extends ConsumerStatefulWidget {
  final String orderId;
  final double total;
  const _BankTransferSheet({required this.orderId, required this.total});

  @override
  ConsumerState<_BankTransferSheet> createState() => _BankTransferSheetState();
}

class _BankTransferSheetState extends ConsumerState<_BankTransferSheet> {
  PlatformFile? _pickedFile;
  bool _uploading = false;

  Future<void> _pickReceipt() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['jpg', 'jpeg', 'png', 'pdf'],
      withData: true,
    );
    if (result != null && result.files.single.bytes != null) {
      setState(() => _pickedFile = result.files.single);
    }
  }

  Future<void> _sendReceipt() async {
    if (_pickedFile == null) return;
    setState(() => _uploading = true);
    try {
      final receipt = await CloudinaryService.uploadReceipt(
        _pickedFile!.bytes!,
        _pickedFile!.name,
        widget.orderId,
      );
      await OrderService.attachPaymentReceipt(widget.orderId, receipt);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('تم إرسال الإيصال، سيراجعه المطعم قريباً'),
          backgroundColor: AppColors.success,
        ));
        Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text('تعذّر إرسال الإيصال: $e'),
          backgroundColor: AppColors.error,
        ));
      }
    } finally {
      if (mounted) setState(() => _uploading = false);
    }
  }

  void _copyIban(String iban) {
    Clipboard.setData(ClipboardData(text: iban));
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: const Text('تم نسخ رقم الآيبان'),
      backgroundColor: AppColors.purple,
      duration: const Duration(seconds: 2),
    ));
  }

  @override
  Widget build(BuildContext context) {
    final settings = ref.watch(settingsProvider);
    final iban = settings.bankIban ?? '';

    return ClipRRect(
      borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
      child: Container(
        padding: EdgeInsets.fromLTRB(
            20, 10, 20, MediaQuery.of(context).viewInsets.bottom + 20),
        constraints:
            BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.88),
        color: AppColors.surface,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 36,
                  height: 4,
                  margin: const EdgeInsets.only(bottom: 16),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceLight,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              Row(
                children: [
                  Icon(Icons.account_balance, color: AppColors.purple, size: 22),
                  const SizedBox(width: 8),
                  Text('التحويل البنكي',
                      style: TextStyle(
                          color: AppColors.textPrimary,
                          fontWeight: FontWeight.bold,
                          fontSize: 17)),
                  const Spacer(),
                  IconButton(
                    onPressed: () => Navigator.pop(context),
                    icon: Icon(Icons.close, color: AppColors.textHint),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                'حوّل المبلغ إلى الحساب أدناه، ثم أرفق صورة أو ملف PDF للإيصال',
                style: TextStyle(color: AppColors.textHint, fontSize: 12.5),
              ),
              const SizedBox(height: 18),

              // المبلغ المطلوب
              Container(
                padding: const EdgeInsets.symmetric(vertical: 14),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  gradient: AppColors.heroGradient,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Column(
                  children: [
                    Text('المبلغ المطلوب تحويله',
                        style: TextStyle(color: Colors.white.withOpacity(0.85), fontSize: 12)),
                    const SizedBox(height: 4),
                    Text('${widget.total.toStringAsFixed(2)} ${AppStrings.sar}',
                        style: const TextStyle(
                            color: Colors.white, fontWeight: FontWeight.bold, fontSize: 24)),
                  ],
                ),
              ).animate().fadeIn(duration: 350.ms).slideY(begin: 0.08, curve: Curves.easeOut),

              const SizedBox(height: 14),

              // بطاقة الآيبان — نسخ بضغطة
              if (iban.isNotEmpty)
                InkWell(
                  onTap: () => _copyIban(iban),
                  borderRadius: BorderRadius.circular(16),
                  child: Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppColors.cardBackground,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppColors.purple.withOpacity(0.25)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (settings.bankAccountHolderName != null)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 6),
                            child: Text(settings.bankAccountHolderName!,
                                style: TextStyle(
                                    color: AppColors.textPrimary, fontWeight: FontWeight.w600)),
                          ),
                        if (settings.bankName != null)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 10),
                            child: Text(settings.bankName!,
                                style: TextStyle(color: AppColors.textHint, fontSize: 12)),
                          ),
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                iban,
                                style: TextStyle(
                                  color: AppColors.purple,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 15,
                                  letterSpacing: 0.5,
                                ),
                                textDirection: TextDirection.ltr,
                              ),
                            ),
                            Icon(Icons.copy_rounded, color: AppColors.purple, size: 18),
                          ],
                        ),
                      ],
                    ),
                  ),
                ).animate().fadeIn(delay: 120.ms, duration: 350.ms).slideY(begin: 0.08, curve: Curves.easeOut)
              else
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppColors.error.withOpacity(0.08),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(
                    'بيانات الحساب البنكي غير مُعدَّة بعد من المطعم، تواصل معنا مباشرة لإتمام التحويل',
                    style: TextStyle(color: AppColors.error, fontSize: 12.5),
                  ),
                ),

              const SizedBox(height: 20),
              Divider(color: AppColors.surfaceLight),
              const SizedBox(height: 10),

              Text('إرفاق إيصال التحويل',
                  style: TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.w600)),
              const SizedBox(height: 10),

              InkWell(
                onTap: _uploading ? null : _pickReceipt,
                borderRadius: BorderRadius.circular(12),
                child: Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceLight,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: _pickedFile != null
                          ? AppColors.purple.withOpacity(0.5)
                          : Colors.transparent,
                    ),
                  ),
                  child: Row(
                    children: [
                      Icon(
                        _pickedFile != null ? Icons.insert_drive_file : Icons.attach_file,
                        color: AppColors.purple,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          _pickedFile?.name ?? 'اختر صورة أو ملف PDF للإيصال',
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            color: _pickedFile != null
                                ? AppColors.textPrimary
                                : AppColors.textHint,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 16),
              AppButton(
                label: 'إرسال الإيصال',
                icon: Icons.send_rounded,
                width: double.infinity,
                isLoading: _uploading,
                onPressed: _pickedFile != null && !_uploading ? _sendReceipt : null,
              ),
              const SizedBox(height: 8),
              TextButton(
                onPressed: _uploading ? null : () => Navigator.pop(context),
                child: const Text('سأرسله لاحقاً'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PaymentMethodToggle extends StatelessWidget {
  final PaymentMethod method;
  final ValueChanged<PaymentMethod> onChanged;
  final List<PaymentMethod> methods;
  final String cashLabel;

  const _PaymentMethodToggle({
    required this.method,
    required this.onChanged,
    required this.methods,
    this.cashLabel = 'نقداً',
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: AppColors.surfaceLight,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          if (methods.contains(PaymentMethod.cash))
            Expanded(
              child: _ToggleOption(
                label: cashLabel,
                icon: Icons.payments_outlined,
                isSelected: method == PaymentMethod.cash,
                onTap: () => onChanged(PaymentMethod.cash),
              ),
            ),
          if (methods.contains(PaymentMethod.manualBankTransfer))
            Expanded(
              child: _ToggleOption(
                label: methods.any(OnlinePayment.isOnline) ? 'تحويل' : 'تحويل بنكي',
                icon: Icons.account_balance_outlined,
                isSelected: method == PaymentMethod.manualBankTransfer,
                onTap: () => onChanged(PaymentMethod.manualBankTransfer),
              ),
            ),
          if (methods.contains(PaymentMethod.mada))
            Expanded(
              child: _ToggleOption(
                label: 'مدى',
                icon: Icons.credit_card_outlined,
                isSelected: method == PaymentMethod.mada,
                onTap: () => onChanged(PaymentMethod.mada),
              ),
            ),
          if (methods.contains(PaymentMethod.applePay))
            Expanded(
              child: _ToggleOption(
                label: 'Apple Pay',
                icon: Icons.apple,
                isSelected: method == PaymentMethod.applePay,
                onTap: () => onChanged(PaymentMethod.applePay),
              ),
            ),
        ],
      ),
    );
  }
}

class _ToggleOption extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool isSelected;
  final VoidCallback onTap;

  const _ToggleOption({
    required this.label,
    required this.icon,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(
          color: isSelected ? AppColors.purple : Colors.transparent,
          borderRadius: BorderRadius.circular(10),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon,
                size: 16,
                color: isSelected ? Colors.white : AppColors.textSecondary),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: isSelected ? Colors.white : AppColors.textSecondary,
                  fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                  fontSize: 13,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PriceRow extends StatelessWidget {
  final String label;
  final String value;
  final bool isBold;
  final Color? valueColor;

  const _PriceRow(this.label, this.value, {this.isBold = false, this.valueColor});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: TextStyle(
            color: isBold ? AppColors.textPrimary : AppColors.textSecondary,
            fontWeight: isBold ? FontWeight.bold : FontWeight.normal,
            fontSize: isBold ? 16 : 14,
          ),
        ),
        Text(
          value,
          style: TextStyle(
            color: valueColor ?? (isBold ? AppColors.textPrimary : AppColors.textSecondary),
            fontWeight: isBold ? FontWeight.bold : FontWeight.normal,
            fontSize: isBold ? 16 : 14,
          ),
        ),
      ],
    );
  }
}

class _ComboCartTile extends ConsumerWidget {
  final ComboCartEntry entry;
  const _ComboCartTile({required this.entry});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final notifier = ref.read(comboCartProvider.notifier);
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.purple.withOpacity(0.2)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 52,
            height: 52,
            decoration: BoxDecoration(
              color: AppColors.purple.withOpacity(0.1),
              borderRadius: BorderRadius.circular(10),
            ),
            child: entry.combo.imageUrl != null
                ? ClipRRect(
                    borderRadius: BorderRadius.circular(10),
                    child: Image.network(entry.combo.imageUrl!, fit: BoxFit.cover))
                : Icon(Icons.layers_outlined, color: AppColors.purple, size: 26),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(entry.combo.name,
                    style: TextStyle(
                        fontWeight: FontWeight.bold,
                        color: AppColors.textPrimary,
                        fontSize: 14)),
                const SizedBox(height: 4),
                ...entry.subSelections.map((s) => Text(
                      '• ${s.summary}',
                      style: TextStyle(color: AppColors.textSecondary, fontSize: 12),
                    )),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Text(
                      '${entry.total.toStringAsFixed(2)} ر.س',
                      style: TextStyle(
                          color: AppColors.purple,
                          fontWeight: FontWeight.bold,
                          fontSize: 14),
                    ),
                    const Spacer(),
                    // أزرار الكمية
                    Container(
                      decoration: BoxDecoration(
                        color: AppColors.surface,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: AppColors.divider),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          InkWell(
                            borderRadius: BorderRadius.circular(20),
                            onTap: () => notifier.remove(entry.cartKey),
                            child: SizedBox(
                              width: 34,
                              height: 34,
                              child: Icon(
                                entry.quantity == 1
                                    ? Icons.delete_outline
                                    : Icons.remove,
                                color: entry.quantity == 1
                                    ? AppColors.error
                                    : AppColors.textPrimary,
                                size: 16,
                              ),
                            ),
                          ),
                          Text('${entry.quantity}',
                              style: TextStyle(
                                  color: AppColors.textPrimary,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 14)),
                          InkWell(
                            borderRadius: BorderRadius.circular(20),
                            onTap: () => notifier.add(ComboCartEntry(
                                  combo: entry.combo,
                                  subSelections: entry.subSelections,
                                )),
                            child: SizedBox(
                              width: 34,
                              height: 34,
                              child: Icon(Icons.add, color: AppColors.textPrimary, size: 16),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
