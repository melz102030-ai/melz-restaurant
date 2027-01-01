import 'dart:async';
import 'dart:js' as js;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:latlong2/latlong.dart' as ll;
import 'package:url_launcher/url_launcher.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/constants/map_config.dart';
import '../../../core/models/order_model.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../shared/utils/format_utils.dart';
import '../../../shared/widgets/app_button.dart';
import '../../../shared/widgets/gradient_container.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../providers/orders_provider.dart';
import '../utils/order_to_cart.dart';
import '../../../core/services/delivery_tracking_service.dart';
import '../../../core/services/order_service.dart';
import '../../game/play_banner.dart';

class OrderTrackingScreen extends ConsumerWidget {
  final String orderId;
  const OrderTrackingScreen({super.key, required this.orderId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final orderAsync = ref.watch(trackOrderProvider(orderId));

    return Scaffold(
      appBar: AppBar(
        title: const Text(AppStrings.trackOrder),
        leading: IconButton(
          icon: Icon(Icons.arrow_back_ios),
          onPressed: () => context.go('/home'),
        ),
      ),
      body: orderAsync.when(
        loading: () => const LoadingWidget(message: 'جاري تحميل الطلب...'),
        error: (e, _) => EmptyState(
          message: 'خطأ في تحميل الطلب',
          icon: Icons.error_outline,
          actionLabel: 'عودة',
          onAction: () => context.go('/home'),
        ),
        data: (order) => order == null
            ? EmptyState(
                message: 'الطلب غير موجود',
                icon: Icons.search_off,
                actionLabel: 'عودة',
                onAction: () => context.go('/home'),
              )
            : _OrderTrackingContent(order: order),
      ),
    );
  }
}

class _OrderTrackingContent extends ConsumerStatefulWidget {
  final OrderModel order;
  const _OrderTrackingContent({required this.order});

  @override
  ConsumerState<_OrderTrackingContent> createState() => _OrderTrackingContentState();
}

class _OrderTrackingContentState extends ConsumerState<_OrderTrackingContent> {
  Timer? _ticker;
  // يمنع فتح نافذتين فوق بعضهما لو جاء حدثان متقاربان
  bool _dialogOpen = false;

  bool get _isTerminal =>
      widget.order.status == OrderStatus.delivered ||
      widget.order.status == OrderStatus.cancelled;

  // الدفع الإلكتروني المعلّق: الشاشة تسأل الخادم كل 10 ثوانٍ، والخادم يسأل بوابة الدفع.
  // حين تتأكد الدفعة يتحدّث الطلب في القاعدة فتظهر مراحل التتبع وحدها
  Timer? _payPoll;
  bool _payChecking = false;

  bool get _awaitingPayment {
    final o = widget.order;
    final online = o.paymentMethod == PaymentMethod.mada || o.paymentMethod == PaymentMethod.applePay;
    return online && o.paymentStatus == PaymentStatus.pending && o.status != OrderStatus.cancelled;
  }

  void _syncPaymentPoll() {
    if (_awaitingPayment && widget.order.paymentCheck != 'not-paid') {
      _payPoll ??= Timer.periodic(const Duration(seconds: 10), (_) => _checkPayment());
    } else {
      _payPoll?.cancel();
      _payPoll = null;
    }
  }

  Future<void> _checkPayment() async {
    if (_payChecking || !mounted) return;
    _payChecking = true;
    try {
      await OrderService.returnFromCheckout(widget.order.id, null, null);
    } catch (_) {
      // المحاولة التالية بعد 10 ثوانٍ، والفحص الدوري في الخادم يكمل وحده
    } finally {
      _payChecking = false;
    }
    if (mounted) setState(() {});
  }

  @override
  void initState() {
    super.initState();
    _syncPaymentPoll();
    if (_needsChoice(widget.order)) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _showUnavailableDialog(widget.order);
      });
    }
    if (widget.order.estimatedMinutes != null && !_isTerminal) {
      _ticker = Timer.periodic(const Duration(seconds: 1), (_) {
        if (mounted) setState(() {});
      });
    }
  }

  @override
  void didUpdateWidget(_OrderTrackingContent old) {
    super.didUpdateWidget(old);
    _syncPaymentPoll();

    // الاستلام من المطعم: «جاهز» تعني تعال خذه. التوصيل: «جاهز» تعني ينتظر المندوب، فلا
    // يُقال للعميل «استلم طلبك»، بل يُنبَّه حين يخرج الطلب إليه
    final isPickup = widget.order.orderType == OrderType.pickup;
    if (isPickup &&
        old.order.status != OrderStatus.ready &&
        widget.order.status == OrderStatus.ready) {
      _notifyOrder('طلبك جاهز!', 'يمكنك الآن استلام طلبك #${widget.order.orderNumberLabel}');
    }
    if (!isPickup &&
        old.order.status != OrderStatus.outForDelivery &&
        widget.order.status == OrderStatus.outForDelivery) {
      _notifyOrder('طلبك في الطريق إليك', 'طلبك #${widget.order.orderNumberLabel} مع المندوب الآن');
    }

    if (_needsChoice(widget.order) && !_needsChoice(old.order)) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _showUnavailableDialog(widget.order);
      });
    }
    // سجّل المطعم رده بالهاتف والنافذة مفتوحة
    if (_needsChoice(old.order) && !_needsChoice(widget.order)) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _dialogOpen) Navigator.of(context, rootNavigator: true).pop();
      });
    }

    if (_isTerminal) {
      _ticker?.cancel();
      _ticker = null;
      return;
    }

    if (old.order.estimatedMinutes == null &&
        widget.order.estimatedMinutes != null &&
        _ticker == null) {
      _ticker = Timer.periodic(const Duration(seconds: 1), (_) {
        if (mounted) setState(() {});
      });
    }
  }

  static bool _needsChoice(OrderModel o) =>
      o.unavailableItemIds.isNotEmpty &&
      o.status != OrderStatus.delivered &&
      o.status != OrderStatus.cancelled;

  // عند الفشل يبقى قرار العميل معلّقاً: نوضّح السبب ونعيد عرض النافذة
  Future<void> _resolveUnavailable(OrderModel order, Future<void> Function() action,
      {VoidCallback? onDone}) async {
    try {
      await action();
      if (mounted) onDone?.call();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(e is OrderRejectedException ? e.message : 'تعذّر تحديث طلبك، حاول مجدداً'),
        backgroundColor: AppColors.error,
      ));
      // من آخر نسخة للطلب: قد يكون المطعم سجّل رده أو غيّر الأصناف
      if (_needsChoice(widget.order)) _showUnavailableDialog(widget.order);
    }
  }

  void _showUnavailableDialog(OrderModel order) {
    if (_dialogOpen) return;
    _dialogOpen = true;
    final removedIds = order.unavailableItemIds.toSet();
    final removedNames = order.items
        .where((i) => removedIds.contains(i.menuItemId))
        .map((i) => i.name.replaceFirst('↳ ', ''))
        .toSet();
    // المدفوع إلكترونياً له نفس الخيارات، والمدير الذي حدّد الناقص يسترجع ما يلزم من ميسر
    final paidOnline = order.paymentMethod == PaymentMethod.mada ||
        order.paymentMethod == PaymentMethod.applePay;

    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: Row(
          children: [
            Icon(Icons.warning_amber_rounded, color: Colors.orange, size: 24),
            const SizedBox(width: 8),
            const Text('أصناف غير متوفرة'),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('المطبخ أفادنا بأن الأصناف التالية غير متوفرة حالياً:'),
            const SizedBox(height: 10),
            ...removedNames.map((name) => Padding(
                  padding: const EdgeInsets.only(bottom: 4),
                  child: Row(children: [
                    Icon(Icons.cancel, color: Colors.red, size: 16),
                    const SizedBox(width: 6),
                    Expanded(child: Text(name, style: const TextStyle(fontWeight: FontWeight.bold))),
                  ]),
                )),
            const SizedBox(height: 12),
            Text('كيف تحب نكمل؟', style: TextStyle(color: Colors.grey[700])),
            if (paidOnline)
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text('أي مبلغ زائد نعيده لبطاقتك',
                    style: TextStyle(color: Colors.grey[700], fontWeight: FontWeight.w600)),
              ),
          ],
        ),
        actionsOverflowDirection: VerticalDirection.down,
        actions: [
          if (order.hasItemsLeft)
            ElevatedButton(
              onPressed: () {
                Navigator.pop(ctx);
                _resolveUnavailable(
                  order,
                  () => OrderService.acknowledgeUnavailableItems(order),
                );
              },
              child: const Text('اعتمد الطلب بدونها'),
            ),
          OutlinedButton(
            onPressed: () {
              Navigator.pop(ctx);
              _chooseAlternatives(order);
            },
            child: const Text('اختر أصنافاً بديلة'),
          ),
          TextButton(
            onPressed: () {
              Navigator.pop(ctx);
              _resolveUnavailable(order, () => OrderService.cancelOrder(order.id));
            },
            child: const Text('إلغاء الطلب', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    ).whenComplete(() {
      if (mounted) setState(() => _dialogOpen = false);
    });
  }

  // يُلغى الطلب، ويعود باقيه إلى السلة بلا الأصناف الناقصة، ثم القائمة ليختار
  // بدلها ويرسله طلباً جديداً
  Future<void> _chooseAlternatives(OrderModel order) async {
    try {
      await OrderService.cancelOrder(order.id);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('تعذّر تحديث طلبك، حاول مجدداً'),
        backgroundColor: AppColors.error,
      ));
      if (_needsChoice(widget.order)) _showUnavailableDialog(widget.order);
      return;
    }
    await addOrderToCart(ref, order, skipIds: order.unavailableItemIds.toSet());
    if (!mounted) return;
    final paidOnline = order.paymentMethod == PaymentMethod.mada ||
        order.paymentMethod == PaymentMethod.applePay;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: Text(paidOnline
          ? 'أبقينا باقي طلبك في السلة، اختر البديل ثم ادفع. ونعيد مبلغ طلبك السابق لبطاقتك'
          : 'أبقينا باقي طلبك في السلة، اختر البديل ثم أرسل الطلب'),
      backgroundColor: AppColors.success,
      duration: const Duration(seconds: 5),
    ));
    context.go('/home');
  }

  void _notifyOrder(String title, String body) {
    try {
      js.context.callMethod('showOrderReadyNotification', [title, body]);
    } catch (_) {}
  }

  @override
  void dispose() {
    _ticker?.cancel();
    _payPoll?.cancel();
    super.dispose();
  }

  OrderModel get order => widget.order;

  @override
  Widget build(BuildContext context) {
    final isCancelled = widget.order.status == OrderStatus.cancelled;
    final isDelivered = order.status == OrderStatus.delivered;
    // استُرد المبلغ كاملاً والطلب لم يُلغَ بعد: لا يُحضَّر، فلا تظهر له مراحل ولا وقت
    final isRefunded = order.isRefundedOpen;
    final statusColor = isRefunded ? AppColors.textSecondary : order.status.color;
    final settings = ref.watch(settingsProvider);

    if (_awaitingPayment) {
      return _PaymentPendingView(order: order, phone: settings.restaurantPhone);
    }

    final steps = [
      OrderStatus.pending,
      OrderStatus.preparing,
      OrderStatus.ready,
      if (order.orderType == OrderType.delivery) OrderStatus.outForDelivery,
      OrderStatus.delivered,
    ];

    final currentStep = isCancelled ? -1 : order.status.step;
    final isPickupOrder = order.orderType == OrderType.pickup;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Quick actions: call restaurant / restaurant location — من إعدادات
          // الأدمن، بدل رقم/رابط ثابت بالكود لا يتبع أي تعديل لاحق
          // موقع المطعم يفيد من يأتي لاستلام طلبه فقط
          if (settings.restaurantPhone.isNotEmpty ||
              (isPickupOrder && settings.hasRestaurantLocation)) ...[
            Row(
              children: [
                if (settings.restaurantPhone.isNotEmpty)
                  Expanded(
                    child: _QuickActionButton(
                      icon: Icons.call,
                      label: 'اتصل بالمطعم',
                      onTap: () =>
                          launchUrl(Uri(scheme: 'tel', path: settings.restaurantPhone)),
                    ),
                  ),
                if (settings.restaurantPhone.isNotEmpty && isPickupOrder && settings.hasRestaurantLocation)
                  const SizedBox(width: 10),
                if (isPickupOrder && settings.hasRestaurantLocation)
                  Expanded(
                    child: _QuickActionButton(
                      icon: Icons.location_on_outlined,
                      label: 'الموقع على الخريطة',
                      onTap: () => launchUrl(
                        Uri.parse(
                            'https://www.google.com/maps/search/?api=1&query=${settings.restaurantLat},${settings.restaurantLng}'),
                        mode: LaunchMode.externalApplication,
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 16),
          ],

          if (!isDelivered && !isCancelled && !isRefunded) ...[
            PlayBanner(orderId: order.id),
            const SizedBox(height: 16),
          ],

          if (isDelivered) ...[
            _DeliveredThankYouCard(reviewUrl: settings.googleReviewUrl, orderId: order.id),
            const SizedBox(height: 16),
          ],

          if (order.status == OrderStatus.outForDelivery && order.driverName != null) ...[
            _DriverInfoCard(order: order),
            const SizedBox(height: 16),
          ],

          if (order.status == OrderStatus.outForDelivery &&
              order.hasLiveDriverLocation &&
              order.hasDeliveryLocation) ...[
            _DriverLiveMapCard(
              driver: ll.LatLng(order.driverLat!, order.driverLng!),
              dest: ll.LatLng(order.deliveryLat!, order.deliveryLng!),
            ),
            const SizedBox(height: 16),
          ],

          // مناديب شركة التوصيل: الموقع والوقت المتوقع من خادمنا، بلا اسم الشركة
          if (settings.driverSystemMode == 'company' &&
              order.orderType == OrderType.delivery &&
              (order.status == OrderStatus.preparing ||
                  order.status == OrderStatus.ready ||
                  order.status == OrderStatus.outForDelivery))
            _CompanyTrackingCard(
              key: ValueKey('track-${order.id}'),
              orderId: order.id,
              onAtCustomer: () => _notifyOrder('المندوب عند بابك', 'طلبك #${order.orderNumberLabel} وصل'),
            ),

          // Status card
          GlassMorphCard(
            borderColor: statusColor.withOpacity(0.5),
            child: Column(
              children: [
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: statusColor.withOpacity(0.1),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    isRefunded ? Icons.undo_rounded : _getStatusIcon(order.status, order.orderType),
                    color: statusColor,
                    size: 48,
                  ),
                ).animate().scale(duration: 500.ms, curve: Curves.elasticOut),
                const SizedBox(height: 12),
                Text(
                  isRefunded ? 'استُرد المبلغ' : order.status.label,
                  style: TextStyle(
                    color: statusColor,
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                  ),
                ).animate().fadeIn(),
                // العدّاد قبل الجاهزية فقط؛ بعدها يختفي
                if (!isRefunded && const [OrderStatus.pending, OrderStatus.confirmed, OrderStatus.preparing].contains(order.status) &&
                    order.estimatedMinutes != null && order.remainingTime != null) ...[
                  const SizedBox(height: 12),
                  Builder(builder: (_) {
                    final remaining = order.remainingTime!;
                    // بعد انتهاء الوقت لا يرى العميل تأخيراً ولا عداداً سالباً،
                    // بل عبارة لطيفة بأن طلبه على وشك أن يجهز
                    if (remaining.isNegative) {
                      return Container(
                        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                        decoration: BoxDecoration(
                          color: AppColors.purple.withOpacity(0.08),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: AppColors.purple.withOpacity(0.3)),
                        ),
                        child: Text(
                          order.orderType == OrderType.pickup ? 'لحظات ويجهز طلبك، اتجه للفرع' : 'طلبك على وشك أن يجهز، بقي القليل',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            color: AppColors.purple,
                            fontSize: 17,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      );
                    }
                    final isNear = remaining.inMinutes < 3;
                    final chipColor = isNear ? AppColors.warning : AppColors.success;
                    return Column(
                      children: [
                        Text(
                          'الوقت المتبقي',
                          style: TextStyle(
                            color: chipColor.withOpacity(0.8),
                            fontSize: 12,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
                          decoration: BoxDecoration(
                            color: chipColor.withOpacity(0.12),
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: chipColor.withOpacity(0.4)),
                          ),
                          child: Text(
                            formatCountdown(remaining),
                            style: TextStyle(
                              color: chipColor,
                              fontSize: 28,
                              fontWeight: FontWeight.bold,
                              fontFeatures: const [FontFeature.tabularFigures()],
                            ),
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'إجمالي وقت التحضير: ${order.estimatedMinutes} دقيقة',
                          style: TextStyle(
                            color: AppColors.textHint,
                            fontSize: 11,
                          ),
                        ),
                      ],
                    );
                  }),
                  // وقت التحضير لا معنى له بعد الجاهزية، لكل أنواع الطلبات
                ] else if (!isRefunded &&
                    order.estimatedTime != null &&
                    const [OrderStatus.pending, OrderStatus.confirmed, OrderStatus.preparing]
                        .contains(order.status)) ...[
                  const SizedBox(height: 4),
                  Text(
                    'الوقت المتوقع: ${order.estimatedTime}',
                    style: TextStyle(color: AppColors.textSecondary),
                  ),
                ],
                const SizedBox(height: 16),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
                  decoration: BoxDecoration(
                    color: AppColors.purple.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppColors.purple.withOpacity(0.35)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.tag, color: AppColors.purple, size: 18),
                      const SizedBox(width: 6),
                      Text(
                        'رقم طلبك: ${order.orderNumberLabel}',
                        style: TextStyle(
                          color: AppColors.purple,
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 24),

          // Progress stepper (only if not cancelled)
          if (!isCancelled && !isRefunded)
            GlassMorphCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'تتبع الطلب',
                    style: TextStyle(
                      color: AppColors.textPrimary,
                      fontWeight: FontWeight.bold,
                      fontSize: 16,
                    ),
                  ),
                  const SizedBox(height: 20),
                  ...steps.asMap().entries.map((e) {
                    final stepIndex = e.key;
                    final stepStatus = e.value;
                    // جاهز وتم التسليم حالتان مكتملتان لا عمل جارٍ فيهما، فتظهران بعلامة صح لا بمؤشر دوّار
                    final reachedFinal = currentStep == stepStatus.step &&
                        (stepStatus == OrderStatus.ready || stepStatus == OrderStatus.delivered);
                    final isDone = isDelivered || currentStep > stepStatus.step || reachedFinal;
                    final isCurrent = !isDone && currentStep == stepStatus.step;
                    final color = isDone || isCurrent ? AppColors.purple : AppColors.textHint;

                    return Column(
                      children: [
                        Row(
                          children: [
                            Container(
                              width: 32,
                              height: 32,
                              decoration: BoxDecoration(
                                color: isDone
                                    ? AppColors.success
                                    : isCurrent
                                        ? AppColors.purple
                                        : AppColors.surfaceLight,
                                shape: BoxShape.circle,
                                border: isCurrent
                                    ? Border.all(color: AppColors.purple, width: 2)
                                    : null,
                              ),
                              child: Center(
                                child: isDone
                                    ? Icon(Icons.check, color: Colors.white, size: 16)
                                    : isCurrent
                                        ? const SizedBox(
                                            width: 12,
                                            height: 12,
                                            child: CircularProgressIndicator(
                                              strokeWidth: 2,
                                              color: Colors.white,
                                            ),
                                          )
                                        : Text(
                                            '${stepIndex + 1}',
                                            style: TextStyle(
                                              color: AppColors.textHint,
                                              fontSize: 12,
                                            ),
                                          ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Text(
                              stepStatus.label,
                              style: TextStyle(
                                color: color,
                                fontWeight: isCurrent
                                    ? FontWeight.bold
                                    : FontWeight.normal,
                                fontSize: 15,
                              ),
                            ),
                          ],
                        ),
                        if (stepIndex < steps.length - 1)
                          Container(
                            margin: const EdgeInsets.only(right: 16, top: 2, bottom: 2),
                            height: 24,
                            width: 2,
                            color: isDone ? AppColors.success : AppColors.surfaceLight,
                          ),
                      ],
                    );
                  }),
                ],
              ),
            ),

          if (isCancelled)
            GlassMorphCard(
              borderColor: AppColors.error.withOpacity(0.5),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppColors.error.withOpacity(0.1),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(Icons.cancel, color: AppColors.error, size: 28),
                  ),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Text(
                      'تم إلغاء هذا الطلب',
                      style: TextStyle(color: AppColors.error, fontSize: 16),
                    ),
                  ),
                ],
              ),
            ),

          const SizedBox(height: 16),

          // Kitchen notes
          if (order.kitchenNotes != null && order.kitchenNotes!.isNotEmpty)
            GlassMorphCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(Icons.restaurant, color: AppColors.textSecondary, size: 18),
                      const SizedBox(width: 8),
                      Text(
                        'ملاحظة من المطبخ',
                        style: TextStyle(
                          color: AppColors.textSecondary,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    order.kitchenNotes!,
                    style: TextStyle(color: AppColors.textPrimary),
                  ),
                ],
              ),
            ),

          const SizedBox(height: 16),

          // Order Items
          GlassMorphCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'العناصر المطلوبة',
                  style: TextStyle(
                    color: AppColors.textPrimary,
                    fontWeight: FontWeight.bold,
                    fontSize: 16,
                  ),
                ),
                const SizedBox(height: 12),
                ...order.items.map(
                  (item) => Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Row(
                      children: [
                        if (!item.countsByUnits) ...[
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                            decoration: BoxDecoration(
                              color: AppColors.purple.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              '×${item.shownQuantity}',
                              style: TextStyle(color: AppColors.purple, fontWeight: FontWeight.bold),
                            ),
                          ),
                          const SizedBox(width: 12),
                        ],
                        Expanded(
                          child: Text(
                            item.rowTitle,
                            style: TextStyle(color: AppColors.textPrimary),
                          ),
                        ),
                        Text(
                          '${item.total.toStringAsFixed(2)} ${AppStrings.sar}',
                          style: TextStyle(color: AppColors.textSecondary),
                        ),
                      ],
                    ),
                  ),
                ),
                Divider(color: AppColors.surfaceLight),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(AppStrings.subtotal, style: TextStyle(color: AppColors.textSecondary)),
                    Text('${order.subtotal.toStringAsFixed(2)} ${AppStrings.sar}',
                        style: TextStyle(color: AppColors.textSecondary)),
                  ],
                ),
                const SizedBox(height: 4),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(AppStrings.deliveryFee, style: TextStyle(color: AppColors.textSecondary)),
                    Text('${order.deliveryFee.toStringAsFixed(2)} ${AppStrings.sar}',
                        style: TextStyle(color: AppColors.textSecondary)),
                  ],
                ),
                Divider(color: AppColors.surfaceLight),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      AppStrings.total,
                      style: TextStyle(
                        color: AppColors.textPrimary,
                        fontWeight: FontWeight.bold,
                        fontSize: 16,
                      ),
                    ),
                    Text(
                      '${order.total.toStringAsFixed(2)} ${AppStrings.sar}',
                      style: TextStyle(
                        color: AppColors.purple,
                        fontWeight: FontWeight.bold,
                        fontSize: 16,
                      ),
                    ),
                  ],
                ),
                // الدفع الإلكتروني: حالته كما أكدها الخادم من إشعار ميسر
                if (order.paymentMethod == PaymentMethod.mada ||
                    order.paymentMethod == PaymentMethod.applePay) ...[
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(order.paymentMethod.label, style: TextStyle(color: AppColors.textSecondary)),
                      Text(
                        order.paymentStatus == PaymentStatus.paid
                            ? order.refundDue > 0
                                ? 'سنعيد ${order.refundDue.toStringAsFixed(2)} ${AppStrings.sar} ${order.refundByHand ? 'لك' : 'لبطاقتك'}'
                                : order.returnedTotal > 0
                                    ? 'مدفوع · أُعيد ${order.returnedTotal.toStringAsFixed(2)} ${AppStrings.sar}'
                                    : 'مدفوع'
                            : order.paymentStatus == PaymentStatus.refunded
                                ? order.paymentStatus.label
                                : 'بانتظار تأكيد الدفع',
                        style: TextStyle(
                          color: order.paymentStatus == PaymentStatus.paid
                              ? AppColors.success
                              : AppColors.warning,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                  // وصول المبلغ المُعاد لحساب العميل يتبع بنكه، فلا نَعِد بمدة
                  if ((order.refundedAmount ?? 0) > 0)
                    Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: Text('يظهر المبلغ المُعاد في حسابك حسب مدة البنك',
                          style: TextStyle(color: AppColors.textSecondary, fontSize: 12)),
                    ),
                ],
              ],
            ),
          ),

          const SizedBox(height: 16),

          // Date
          GlassMorphCard(
            child: Row(
              children: [
                Icon(Icons.access_time, color: AppColors.textSecondary, size: 18),
                const SizedBox(width: 8),
                Text(
                  'وقت الطلب: ${DateFormat('dd/MM/yyyy - hh:mm a', 'ar').format(order.createdAt)}',
                  style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
                ),
              ],
            ),
          ),

          const SizedBox(height: 24),

          // Back to home
          AppButton(
            label: 'العودة للرئيسية',
            onPressed: () => context.go('/home'),
            isOutlined: true,
            icon: Icons.home_outlined,
            width: double.infinity,
          ),

          const SizedBox(height: 32),
        ],
      ),
    );
  }

  IconData _getStatusIcon(OrderStatus s, OrderType orderType) {
    switch (s) {
      case OrderStatus.pending:
        return Icons.hourglass_empty;
      case OrderStatus.confirmed:
        return Icons.thumb_up;
      case OrderStatus.preparing:
        return Icons.restaurant;
      case OrderStatus.ready:
        // طلب الاستلام لا يمر بمندوب توصيل أصلاً — أيقونة الدبّاب هنا مضلِّلة
        return orderType == OrderType.pickup ? Icons.storefront : Icons.delivery_dining;
      case OrderStatus.outForDelivery:
        return Icons.two_wheeler;
      case OrderStatus.delivered:
        return Icons.check_circle;
      case OrderStatus.cancelled:
        return Icons.cancel;
    }
  }
}

// بدل مراحل التتبع ما دامت الدفعة لم تتأكد: لا يرى العميل "قيد التحضير" لطلب
// قد لا يُدفع. بعد 5 دقائق (kPaymentAlertAfter، نفس موعد تنبيه الإدارة) يُطمأن
// بأن طلبه محفوظ مع زر الاتصال، ولو ردّت البوابة بالرفض يرى ذلك صراحة
class _PaymentPendingView extends StatelessWidget {
  final OrderModel order;
  final String phone;
  const _PaymentPendingView({required this.order, required this.phone});

  @override
  Widget build(BuildContext context) {
    final notPaid = order.paymentCheck == 'not-paid';
    final late = DateTime.now().difference(order.createdAt) >= kPaymentAlertAfter;

    final Widget visual;
    final String title;
    if (notPaid) {
      visual = Icon(Icons.error_outline, color: AppColors.error, size: 56);
      title = 'لم تكتمل الدفعة';
    } else if (late) {
      visual = Icon(Icons.inventory_2_outlined, color: AppColors.purple, size: 56);
      title = 'طلبك محفوظ، وسنتواصل معك';
    } else {
      visual = SizedBox(
        width: 48,
        height: 48,
        child: CircularProgressIndicator(strokeWidth: 3, color: AppColors.purple),
      );
      title = 'نتحقق من دفعتك';
    }

    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            visual,
            const SizedBox(height: 20),
            Text(
              title,
              textAlign: TextAlign.center,
              style: TextStyle(
                color: AppColors.textPrimary,
                fontSize: 20,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'طلب #${order.orderNumberLabel}',
              style: TextStyle(color: AppColors.textSecondary, fontSize: 14),
            ),
            if (notPaid) ...[
              const SizedBox(height: 28),
              AppButton(
                label: 'العودة للقائمة',
                icon: Icons.restaurant_menu,
                onPressed: () => context.go('/home'),
              ),
            ] else if (late && phone.isNotEmpty) ...[
              const SizedBox(height: 28),
              AppButton(
                label: 'اتصل بالمطعم',
                icon: Icons.call,
                onPressed: () => launchUrl(Uri(scheme: 'tel', path: phone)),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _QuickActionButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _QuickActionButton({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 10),
        decoration: BoxDecoration(
          color: AppColors.cardBackground,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.black.withOpacity(0.06)),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: AppColors.purple, size: 18),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                label,
                style: TextStyle(
                  color: AppColors.textPrimary,
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DriverInfoCard extends StatelessWidget {
  final OrderModel order;
  const _DriverInfoCard({required this.order});

  @override
  Widget build(BuildContext context) {
    return GlassMorphCard(
      borderColor: AppColors.statusOutForDelivery.withOpacity(0.5),
      child: Row(
        children: [
          Container(
            width: 46,
            height: 46,
            decoration: BoxDecoration(
              color: AppColors.statusOutForDelivery.withOpacity(0.12),
              shape: BoxShape.circle,
            ),
            child: Icon(Icons.two_wheeler,
                color: AppColors.statusOutForDelivery, size: 24),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'مندوب التوصيل',
                  style: TextStyle(color: AppColors.textHint, fontSize: 11),
                ),
                Text(
                  order.driverName!,
                  style: TextStyle(
                    color: AppColors.textPrimary,
                    fontWeight: FontWeight.bold,
                    fontSize: 15,
                  ),
                ),
              ],
            ),
          ),
          if (order.driverPhone != null && order.driverPhone!.isNotEmpty)
            IconButton(
              onPressed: () =>
                  launchUrl(Uri(scheme: 'tel', path: order.driverPhone)),
              icon: Icon(Icons.call, color: AppColors.success),
              tooltip: 'اتصل بالمندوب',
            ),
        ],
      ),
    );
  }
}

// خريطة حية تُظهر موقع المندوب المباشر ووجهة التوصيل
class _DriverLiveMapCard extends StatelessWidget {
  final ll.LatLng driver;
  final ll.LatLng dest;
  final String? eta;
  const _DriverLiveMapCard({required this.driver, required this.dest, this.eta});

  @override
  Widget build(BuildContext context) {
    final bounds = LatLngBounds.fromPoints([driver, dest]);

    return GlassMorphCard(
      borderColor: AppColors.statusOutForDelivery.withOpacity(0.5),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Icon(Icons.map_outlined, color: AppColors.statusOutForDelivery, size: 18),
              const SizedBox(width: 6),
              Text(
                'موقع المندوب المباشر',
                style: TextStyle(
                    color: AppColors.textPrimary, fontWeight: FontWeight.bold, fontSize: 14),
              ),
              if (eta != null) ...[
                const Spacer(),
                Text(
                  eta!,
                  style: TextStyle(
                      color: AppColors.statusOutForDelivery, fontWeight: FontWeight.bold, fontSize: 13),
                ),
              ],
            ],
          ),
          const SizedBox(height: 10),
          ClipRRect(
            borderRadius: BorderRadius.circular(14),
            child: SizedBox(
              height: 200,
              child: FlutterMap(
                options: MapOptions(
                  initialCameraFit: CameraFit.bounds(
                    bounds: bounds,
                    padding: const EdgeInsets.all(40),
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
                  MarkerLayer(markers: [
                    Marker(
                      point: driver,
                      width: 42,
                      height: 42,
                      child: Container(
                        decoration: BoxDecoration(
                          color: AppColors.statusOutForDelivery,
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 2),
                          boxShadow: [
                            BoxShadow(color: Colors.black.withOpacity(0.3), blurRadius: 6),
                          ],
                        ),
                        child: const Icon(Icons.two_wheeler, color: Colors.white, size: 22),
                      ),
                    ),
                    Marker(
                      point: dest,
                      width: 38,
                      height: 38,
                      child: Icon(
                        Icons.location_pin,
                        color: AppColors.purple,
                        size: 38,
                        shadows: [Shadow(color: Colors.black.withOpacity(0.3), blurRadius: 4)],
                      ),
                    ),
                  ]),
                ],
              ),
            ),
          ),
        ],
      ),
    ).animate().fadeIn();
  }
}

// تتبع مندوب شركة التوصيل: يسأل خادمنا كل 15 ثانية ما دام الطلب في التحضير أو الطريق.
// قبل الاستلام ساعة الوصول المتوقعة، وبعده الخريطة ودقائق الوصول. أي خطأ يخفي البطاقة
class _CompanyTrackingCard extends StatefulWidget {
  final String orderId;
  final VoidCallback? onAtCustomer;
  const _CompanyTrackingCard({super.key, required this.orderId, this.onAtCustomer});

  @override
  State<_CompanyTrackingCard> createState() => _CompanyTrackingCardState();
}

class _CompanyTrackingCardState extends State<_CompanyTrackingCard> {
  DeliveryTracking _t = DeliveryTracking.inactive;
  Timer? _poll;
  // «المندوب عند بابك» مرة واحدة لكل طلب في الجلسة، ولو أعيد بناء البطاقة
  static final Set<String> _atDoorNotified = {};

  @override
  void initState() {
    super.initState();
    _load();
    _poll = Timer.periodic(const Duration(seconds: 15), (_) => _load());
  }

  @override
  void dispose() {
    _poll?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    final t = await DeliveryTrackingService.fetch(widget.orderId);
    if (!mounted) return;
    setState(() => _t = t);
    if (t.atCustomer && _atDoorNotified.add(widget.orderId)) widget.onAtCustomer?.call();
  }

  static String _minutes(int n) {
    if (n == 1) return 'دقيقة';
    if (n == 2) return 'دقيقتين';
    if (n <= 10) return '$n دقائق';
    return '$n دقيقة';
  }

  String? get _eta {
    final m = _t.etaMinutes;
    if (_t.atCustomer) return 'المندوب عند بابك';
    if (m == null) return null;
    if (_t.onTheWay) return 'يصلك خلال ${_minutes(m)}';
    final at = DateTime.now().add(Duration(minutes: m));
    return 'الوصول المتوقع ${DateFormat('h:mm a', 'ar').format(at)}';
  }

  @override
  Widget build(BuildContext context) {
    if (!_t.active) return const SizedBox.shrink();
    final eta = _eta;
    if (_t.onTheWay && _t.hasMap) {
      return Padding(
        padding: const EdgeInsets.only(bottom: 16),
        child: _DriverLiveMapCard(
          driver: ll.LatLng(_t.driverLat!, _t.driverLng!),
          dest: ll.LatLng(_t.destLat!, _t.destLng!),
          eta: eta,
        ),
      );
    }
    if (eta == null && _t.driverName == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: GlassMorphCard(
        borderColor: AppColors.statusOutForDelivery.withOpacity(0.5),
        child: Row(
          children: [
            Icon(Icons.two_wheeler, color: AppColors.statusOutForDelivery, size: 22),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (eta != null)
                    Text(
                      eta,
                      style: TextStyle(
                          color: AppColors.textPrimary, fontWeight: FontWeight.bold, fontSize: 15),
                    ),
                  if (_t.driverName != null)
                    Text(
                      'المندوب ${_t.driverName}',
                      style: TextStyle(color: AppColors.textHint, fontSize: 12),
                    ),
                ],
              ),
            ),
          ],
        ),
      ).animate().fadeIn(),
    );
  }
}

class _DeliveredThankYouCard extends StatelessWidget {
  final String? reviewUrl;
  final String orderId;
  const _DeliveredThankYouCard({this.reviewUrl, required this.orderId});

  @override
  Widget build(BuildContext context) {
    return GlassMorphCard(
      borderColor: AppColors.success.withOpacity(0.5),
      child: Column(
        children: [
          Icon(Icons.favorite, color: AppColors.success, size: 40)
              .animate()
              .scale(duration: 500.ms, curve: Curves.elasticOut),
          const SizedBox(height: 10),
          Text(
            'شكراً لطلبك من ${AppStrings.appName}!',
            style: TextStyle(
              color: AppColors.textPrimary,
              fontWeight: FontWeight.bold,
              fontSize: 17,
            ),
            textAlign: TextAlign.center,
          ),
          if (reviewUrl != null && reviewUrl!.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(
              'يسعدنا لو شاركتنا رأيك، فتقييمك يعني لنا الكثير ويساعد الآخرين',
              style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            AppButton(
              label: 'قيّمنا على خرائط جوجل',
              icon: Icons.star_rate_rounded,
              width: double.infinity,
              onPressed: () => launchUrl(
                Uri.parse(reviewUrl!),
                mode: LaunchMode.externalApplication,
              ),
            ),
          ],
          // رابط هادئ للدعم والطلب مرتبط، بلا نوع محدد مسبقاً
          const SizedBox(height: 8),
          TextButton(
            onPressed: () => context.push('/support?order=$orderId'),
            style: TextButton.styleFrom(
              foregroundColor: AppColors.textHint,
              textStyle: const TextStyle(fontSize: 12.5),
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              minimumSize: Size.zero,
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
            child: const Text('الدعم'),
          ),
        ],
      ),
    );
  }
}
