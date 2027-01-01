import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/config/tenant.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/models/order_model.dart';
import '../../../core/models/settings_model.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../core/services/cloudinary_service.dart';
import '../../../core/services/order_service.dart';
import '../../../core/services/receipt_print_service.dart';
import '../../../shared/utils/async_utils.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../customer_file/customer_file_sheet.dart';
import '../providers/admin_provider.dart';
import '../widgets/needs_action_section.dart' show ordersCountLabel;
import '../widgets/order_delivery_info.dart';

class AdminOrdersScreen extends ConsumerStatefulWidget {
  // يفتح تبويب «استرجاع» مباشرة (من «يحتاج إجراءك» في الرئيسية)
  final bool openRefunds;
  // يفتح تبويب «نشطة» وتفاصيل هذا الطلب (من «الطلبات النشطة» في الرئيسية)
  final String? openOrderId;
  const AdminOrdersScreen({super.key, this.openRefunds = false, this.openOrderId});

  @override
  ConsumerState<AdminOrdersScreen> createState() => _AdminOrdersScreenState();
}

// تصفيات قليلة تتسع للشاشة كاملة بلا تمرير
enum _OrdersFilter { all, active, delivered, cancelled }

extension on _OrdersFilter {
  String get label => switch (this) {
        _OrdersFilter.all => 'الكل',
        _OrdersFilter.active => 'نشطة',
        _OrdersFilter.delivered => 'مكتملة',
        _OrdersFilter.cancelled => 'ملغاة',
      };

  bool matches(OrderModel o) => switch (this) {
        _OrdersFilter.all => true,
        _OrdersFilter.active =>
          o.status != OrderStatus.delivered && o.status != OrderStatus.cancelled,
        _OrdersFilter.delivered => o.status == OrderStatus.delivered,
        _OrdersFilter.cancelled => o.status == OrderStatus.cancelled,
      };
}

// تصفية الأيام بيوم العمل (طلب الساعة 1 ليلاً تابع لوردية الأمس)، كما في التقارير
enum _Day { all, today, yesterday, week, custom }

enum _Pay { all, cash, mada, applePay, transfer }

extension on _Pay {
  String get label => switch (this) {
        _Pay.all => 'كل الطرق',
        _Pay.cash => 'نقداً',
        _Pay.mada => 'مدى',
        _Pay.applePay => 'Apple Pay',
        _Pay.transfer => 'تحويل',
      };

  bool matches(OrderModel o) => switch (this) {
        _Pay.all => true,
        _Pay.cash => o.paymentMethod == PaymentMethod.cash,
        _Pay.mada => o.paymentMethod == PaymentMethod.mada,
        _Pay.applePay => o.paymentMethod == PaymentMethod.applePay,
        _Pay.transfer => o.paymentMethod == PaymentMethod.manualBankTransfer,
      };
}

// طريقة الدفع مختصرة بلونها على كل طلب
(String, Color) _payBadge(PaymentMethod m) => switch (m) {
      PaymentMethod.cash => ('نقداً', AppColors.success),
      PaymentMethod.mada => ('مدى', AppColors.purple),
      PaymentMethod.applePay => ('Apple Pay', AppColors.purple),
      PaymentMethod.card => ('بطاقة', AppColors.purple),
      PaymentMethod.manualBankTransfer => ('تحويل', AppColors.info),
    };

String _digits(String s) => s.replaceAllMapped(
    RegExp('[٠-٩]'), (m) => '${m[0]!.codeUnitAt(0) - 0x0660}');

class _OrdersQuery {
  final String text;
  final _Pay pay;
  final (DateTime, DateTime)? range;
  const _OrdersQuery({this.text = '', this.pay = _Pay.all, this.range});

  bool matches(OrderModel o) {
    if (!pay.matches(o)) return false;
    final q = _digits(text.trim());
    if (q.isEmpty) return true;
    return o.orderNumberLabel.contains(q) ||
        _digits(o.customerPhone).contains(q) ||
        o.customerName.contains(q);
  }
}

// الطلب الذي بقي للعميل منه مبلغ يُرجع: دفع إلكتروني، أو تحويل بنكي مؤكد لطلب ملغى
bool _needsRefund(OrderModel o) =>
    o.refundDue > 0 ||
    (o.paymentMethod == PaymentMethod.manualBankTransfer &&
        o.paymentStatus == PaymentStatus.paid &&
        o.status == OrderStatus.cancelled);

class _AdminOrdersScreenState extends ConsumerState<AdminOrdersScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final _searchCtrl = TextEditingController();
  _Day _day = _Day.all;
  DateTimeRange? _customDays;
  _Pay _pay = _Pay.all;

  bool get _onRefunds => _tabController.index == _OrdersFilter.values.length;

  // بداية يوم العمل لتاريخ بالتقويم
  DateTime _dayStart(RestaurantSettings s, DateTime date) =>
      DateTime.utc(date.year, date.month, date.day)
          .add(Duration(minutes: s.businessDayStartMinutes))
          .subtract(const Duration(hours: 3));

  (DateTime, DateTime)? _range(RestaurantSettings s) {
    const day = Duration(days: 1);
    final today = s.currentBusinessDayStart;
    return switch (_day) {
      _Day.all => null,
      _Day.today => (today, today.add(day)),
      _Day.yesterday => (today.subtract(day), today),
      _Day.week => (today.subtract(const Duration(days: 6)), today.add(day)),
      _Day.custom => _customDays == null
          ? null
          : (_dayStart(s, _customDays!.start), _dayStart(s, _customDays!.end).add(day)),
    };
  }

  Future<void> _pickDays() async {
    final now = DateTime.now();
    final picked = await showDateRangePicker(
      context: context,
      firstDate: DateTime(2025),
      lastDate: now,
      initialDateRange: _customDays,
      helpText: 'اختر الأيام',
      saveText: 'تم',
    );
    if (picked == null || !mounted) return;
    setState(() {
      _customDays = picked;
      _day = _Day.custom;
    });
  }

  String get _customLabel {
    final r = _customDays;
    if (r == null) return 'تاريخ';
    final f = DateFormat('d/M');
    return DateUtils.isSameDay(r.start, r.end) ? f.format(r.start) : '${f.format(r.start)} - ${f.format(r.end)}';
  }

  @override
  void initState() {
    super.initState();
    _tabController = TabController(
      length: _OrdersFilter.values.length + 1,
      vsync: this,
      initialIndex: widget.openRefunds
          ? _OrdersFilter.values.length
          : widget.openOrderId != null
              ? _OrdersFilter.active.index
              : 0,
    );
    _tabController.addListener(() {
      if (!_tabController.indexIsChanging) setState(() {});
    });
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final refundsCount = ref.watch(pendingRefundsProvider).valueOrNull?.length ?? 0;
    final query = _OrdersQuery(
        text: _searchCtrl.text, pay: _pay, range: _range(ref.watch(settingsProvider)));
    final pays = [
      _Pay.all,
      _Pay.cash,
      if (Tenant.onlinePaymentsAvailable) ...[_Pay.mada, _Pay.applePay],
      _Pay.transfer,
    ];
    return Scaffold(
      appBar: AppBar(
        title: const Text('الطلبات'),
        automaticallyImplyLeading: false,
        bottom: TabBar(
          controller: _tabController,
          labelPadding: EdgeInsets.zero,
          labelStyle: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700),
          unselectedLabelStyle: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w500),
          tabs: [
            ..._OrdersFilter.values.map((f) => Tab(text: f.label)),
            Tab(
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text('استرجاع'),
                  if (refundsCount > 0) ...[
                    const SizedBox(width: 4),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                      decoration: BoxDecoration(
                        color: AppColors.error,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text('$refundsCount',
                          style: const TextStyle(
                              color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700)),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
      body: Column(
        children: [
          if (!_onRefunds)
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 10, 12, 0),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _searchCtrl,
                      onChanged: (_) => setState(() {}),
                      style: TextStyle(color: AppColors.textPrimary, fontSize: 14),
                      decoration: InputDecoration(
                        hintText: 'بحث',
                        isDense: true,
                        prefixIcon: const Icon(Icons.search, size: 20),
                        suffixIcon: _searchCtrl.text.isEmpty
                            ? null
                            : IconButton(
                                tooltip: 'مسح',
                                icon: const Icon(Icons.close, size: 18),
                                onPressed: () => setState(_searchCtrl.clear),
                              ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  _FilterMenu<_Day>(
                    icon: Icons.calendar_today_outlined,
                    label: switch (_day) {
                      _Day.all => 'الأيام',
                      _Day.today => 'اليوم',
                      _Day.yesterday => 'أمس',
                      _Day.week => '7 أيام',
                      _Day.custom => _customLabel,
                    },
                    active: _day != _Day.all,
                    selected: _day,
                    options: const [
                      (_Day.all, 'كل الأيام'),
                      (_Day.today, 'اليوم'),
                      (_Day.yesterday, 'أمس'),
                      (_Day.week, '7 أيام'),
                      (_Day.custom, 'تاريخ محدد'),
                    ],
                    onSelected: (d) => d == _Day.custom ? _pickDays() : setState(() => _day = d),
                  ),
                  const SizedBox(width: 6),
                  _FilterMenu<_Pay>(
                    icon: Icons.payments_outlined,
                    label: _pay == _Pay.all ? 'الدفع' : _pay.label,
                    active: _pay != _Pay.all,
                    selected: _pay,
                    options: [for (final p in pays) (p, p.label)],
                    onSelected: (p) => setState(() => _pay = p),
                  ),
                ],
              ),
            ),
          Expanded(
            child: TabBarView(
              controller: _tabController,
              children: [
                ..._OrdersFilter.values.map((f) => _OrdersList(
                    filter: f,
                    query: query,
                    openOrderId: f == _OrdersFilter.active ? widget.openOrderId : null)),
                const _PendingRefundsList(),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// الطلبات التي بقي للعميل منها مبلغ، وفي كل واحد زر الاسترجاع. يخرج الطلب منها
// وحده بعد الاسترجاع
class _PendingRefundsList extends ConsumerWidget {
  const _PendingRefundsList();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return ref.watch(pendingRefundsProvider).when(
          data: (orders) => orders.isEmpty
              ? const EmptyState(message: 'لا استرجاعات معلّقة', icon: Icons.check_circle_outline)
              : ListView.builder(
                  padding: const EdgeInsets.fromLTRB(12, 12, 12, 24),
                  itemCount: orders.length,
                  itemBuilder: (_, i) => _AdminOrderCard(order: orders[i], index: i),
                ),
          loading: () => const LoadingWidget(),
          error: (e, _) => EmptyState(message: 'خطأ: $e', icon: Icons.error),
        );
  }
}

// زر صغير بجانب البحث يفتح خياراته، ويتلوّن إن اختير غير الافتراضي
class _FilterMenu<T> extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool active;
  final T selected;
  final List<(T, String)> options;
  final ValueChanged<T> onSelected;
  const _FilterMenu({
    required this.icon,
    required this.label,
    required this.active,
    required this.selected,
    required this.options,
    required this.onSelected,
  });

  @override
  Widget build(BuildContext context) {
    final fg = active ? AppColors.purple : AppColors.textSecondary;
    return PopupMenuButton<T>(
      tooltip: '',
      position: PopupMenuPosition.under,
      onSelected: onSelected,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      itemBuilder: (_) => [
        for (final (value, text) in options)
          PopupMenuItem<T>(
            value: value,
            height: 44,
            child: Row(
              children: [
                Expanded(child: Text(text)),
                if (value == selected) Icon(Icons.check, size: 18, color: AppColors.purple),
              ],
            ),
          ),
      ],
      child: Container(
        height: 44,
        padding: const EdgeInsets.symmetric(horizontal: 10),
        decoration: BoxDecoration(
          color: active ? AppColors.purple.withValues(alpha: 0.12) : AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 16, color: fg),
            const SizedBox(width: 5),
            Text(label,
                style: TextStyle(color: fg, fontSize: 13, fontWeight: active ? FontWeight.w700 : FontWeight.w500)),
          ],
        ),
      ),
    );
  }
}

class _OrdersList extends ConsumerWidget {
  final _OrdersFilter filter;
  final _OrdersQuery query;
  final String? openOrderId;
  const _OrdersList({required this.filter, required this.query, this.openOrderId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final range = query.range;
    final ordersAsync =
        range == null ? ref.watch(allOrdersProvider(null)) : ref.watch(ordersInRangeProvider(range));
    final limit = ref.watch(recentOrdersLimitProvider);
    final mayHaveOlder =
        range == null && (ref.watch(recentOrdersProvider).valueOrNull?.length ?? 0) >= limit;

    void loadOlder() =>
        ref.read(recentOrdersLimitProvider.notifier).state = limit + adminOrdersPageSize;

    return ordersAsync.when(
      data: (all) {
        final orders = all.where((o) => filter.matches(o) && query.matches(o)).toList();
        // المبلغ بلا الملغاة، إلا في تبويب الملغاة
        final counted = filter == _OrdersFilter.cancelled
            ? orders
            : orders.where((o) => o.status != OrderStatus.cancelled);
        final total = counted.fold(0.0, (sum, o) => sum + o.total);
        final summary = Padding(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
          child: Text(
            '${ordersCountLabel(orders.length)} · ${total.toStringAsFixed(2)} ${AppStrings.sar}',
            style: TextStyle(color: AppColors.textSecondary, fontSize: 13, fontWeight: FontWeight.w600),
          ),
        );
        if (orders.isEmpty) {
          return Column(
            children: [
              if (mayHaveOlder && query.text.isNotEmpty)
                const Padding(
                  padding: EdgeInsets.only(top: 12),
                  child: Text('البحث في آخر الطلبات فقط. اختر الأيام أو اعرض الأقدم'),
                ),
              const Expanded(
                child: EmptyState(
                  message: 'لا توجد طلبات',
                  icon: Icons.receipt_long_outlined,
                ),
              ),
              if (mayHaveOlder) _LoadOlderButton(onPressed: loadOlder),
            ],
          );
        }
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            summary,
            Expanded(
              child: ListView.builder(
                padding: const EdgeInsets.fromLTRB(12, 8, 12, 24),
                itemCount: orders.length + (mayHaveOlder ? 1 : 0),
                itemBuilder: (_, i) => i < orders.length
                    ? _AdminOrderCard(
                        key: ValueKey(orders[i].id),
                        order: orders[i],
                        index: i,
                        expanded: orders[i].id == openOrderId)
                    : _LoadOlderButton(onPressed: loadOlder),
              ),
            ),
          ],
        );
      },
      loading: () => const LoadingWidget(),
      error: (e, _) => EmptyState(message: 'خطأ: $e', icon: Icons.error),
    );
  }
}

class _LoadOlderButton extends StatelessWidget {
  final VoidCallback onPressed;
  const _LoadOlderButton({required this.onPressed});

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.all(12),
        child: Center(
          child: TextButton.icon(
            onPressed: onPressed,
            icon: const Icon(Icons.history, size: 18),
            label: const Text('عرض طلبات أقدم'),
          ),
        ),
      );
}

// سطر مختصر لكل طلب: الرقم والوقت والمبلغ والحالة. التفاصيل والأزرار عند الضغط.
// الطلب الذي يحتاج استرجاعاً يُميَّز بالأحمر حتى يُنفَّذ
class _AdminOrderCard extends StatefulWidget {
  final OrderModel order;
  final int index;
  final bool expanded;
  const _AdminOrderCard(
      {super.key, required this.order, required this.index, this.expanded = false});

  @override
  State<_AdminOrderCard> createState() => _AdminOrderCardState();
}

class _AdminOrderCardState extends State<_AdminOrderCard> {
  late bool _expanded = widget.expanded;

  String _timeLabel(DateTime t) {
    final now = DateTime.now();
    final sameDay = t.year == now.year && t.month == now.month && t.day == now.day;
    return sameDay
        ? DateFormat('hh:mm a').format(t)
        : DateFormat('dd/MM · hh:mm a').format(t);
  }

  @override
  Widget build(BuildContext context) {
    final order = widget.order;
    final refund = _needsRefund(order);
    final color = refund ? AppColors.error : order.status.color;
    final isActive =
        order.status != OrderStatus.delivered && order.status != OrderStatus.cancelled;
    final hasName = order.customerName.trim().isNotEmpty &&
        order.customerName.trim() != order.customerPhone.trim();
    final line = AppColors.textPrimary.withValues(alpha: 0.07);

    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      decoration: BoxDecoration(
        color: refund ? AppColors.error.withValues(alpha: 0.05) : AppColors.cardBackground,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: refund ? AppColors.error.withValues(alpha: 0.45) : line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          InkWell(
            borderRadius: BorderRadius.circular(12),
            onTap: () => setState(() => _expanded = !_expanded),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
              child: Row(
                children: [
                  Container(
                    width: 4,
                    height: 34,
                    decoration: BoxDecoration(
                      color: color,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Text(
                              '#${order.orderNumberLabel}',
                              style: TextStyle(
                                color: AppColors.textPrimary,
                                fontWeight: FontWeight.w700,
                                fontSize: 14,
                              ),
                            ),
                            if (hasName)
                              Flexible(
                                // الاسم يفتح ملف العميل، والرقم يفتح الطلب
                                child: GestureDetector(
                                  onTap: () => showCustomerFile(context,
                                      customerId: order.customerId,
                                      name: order.customerName,
                                      phone: order.customerPhone),
                                  child: MouseRegion(
                                    cursor: SystemMouseCursors.click,
                                    child: Text(
                                      ' · ${order.customerName}',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        color: AppColors.textPrimary,
                                        fontWeight: FontWeight.w700,
                                        fontSize: 14,
                                        decoration: TextDecoration.underline,
                                        decorationColor: AppColors.textHint,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            const SizedBox(width: 6),
                            OrderRankBadge(order: order),
                          ],
                        ),
                        const SizedBox(height: 2),
                        Text.rich(
                          TextSpan(
                            text: '${_timeLabel(order.createdAt)} · ${order.orderType.label} · ',
                            children: [
                              TextSpan(
                                text: _payBadge(order.paymentMethod).$1,
                                style: TextStyle(
                                    color: _payBadge(order.paymentMethod).$2, fontWeight: FontWeight.w700),
                              ),
                            ],
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(color: AppColors.textHint, fontSize: 11.5),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        '${order.total.toStringAsFixed(2)} ${AppStrings.sar}',
                        style: TextStyle(
                          color: AppColors.textPrimary,
                          fontWeight: FontWeight.w700,
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                        decoration: BoxDecoration(
                          color: refund ? AppColors.error : color.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          refund ? 'يحتاج استرجاع' : staffStatusLabel(order.status),
                          style: TextStyle(
                            color: refund ? Colors.white : color,
                            fontSize: 10.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          if (_expanded)
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 0, 14, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Divider(height: 1, color: line),
                  const SizedBox(height: 8),
                  InkWell(
                    onTap: () => launchUrl(Uri(scheme: 'tel', path: order.customerPhone)),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Row(
                        children: [
                          Icon(Icons.call, color: AppColors.success, size: 15),
                          const SizedBox(width: 6),
                          Text(order.customerPhone,
                              style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
                          const Spacer(),
                          Text(DateFormat('dd/MM/yyyy').format(order.createdAt),
                              style: TextStyle(color: AppColors.textHint, fontSize: 11.5)),
                        ],
                      ),
                    ),
                  ),
                  if (order.orderType == OrderType.delivery &&
                      (order.deliveryAddress ?? '').trim().isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Icon(Icons.location_on_outlined, color: AppColors.textHint, size: 15),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(order.deliveryAddress!.trim(),
                                style: TextStyle(color: AppColors.textSecondary, fontSize: 12.5)),
                          ),
                        ],
                      ),
                    ),
                  ...order.items.map(
                    (item) => Padding(
                      padding: const EdgeInsets.symmetric(vertical: 3),
                      child: Row(
                        children: [
                          if (!item.countsByUnits) ...[
                            Text(
                              '×${item.shownQuantity}',
                              style: TextStyle(
                                color: AppColors.purple,
                                fontWeight: FontWeight.bold,
                                fontSize: 13,
                              ),
                            ),
                            const SizedBox(width: 10),
                          ],
                          Expanded(
                            child: Text(
                              item.rowTitle,
                              style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
                            ),
                          ),
                          Text(
                            '${item.total.toStringAsFixed(2)} ${AppStrings.sar}',
                            style: TextStyle(color: AppColors.textHint, fontSize: 12.5),
                          ),
                        ],
                      ),
                    ),
                  ),
                  if (order.notes != null && order.notes!.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Icon(Icons.note, color: AppColors.textHint, size: 15),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            order.notes!,
                            style: TextStyle(color: AppColors.textSecondary, fontSize: 12.5),
                          ),
                        ),
                      ],
                    ),
                  ],
                  // من ألغى الطلب ومتى، قبل أي استرجاع (المراجعة المستقلة 2026-12-19، البند 1)
                  if (order.status == OrderStatus.cancelled && order.cancelledByName != null) ...[
                    Divider(height: 16, color: line),
                    Text(
                      'ألغاه: ${order.cancelledByName!.isEmpty ? 'غير معروف' : order.cancelledByName}'
                      '${order.cancelledAt != null ? ' · ${_timeLabel(order.cancelledAt!)}' : ''}',
                      style: TextStyle(color: AppColors.error, fontSize: 13, fontWeight: FontWeight.w600),
                    ),
                  ],
                  if (order.paymentMethod == PaymentMethod.manualBankTransfer) ...[
                    Divider(height: 16, color: line),
                    _PaymentReceiptRow(order: order),
                  ],
                  if (order.paymentMethod == PaymentMethod.mada ||
                      order.paymentMethod == PaymentMethod.applePay) ...[
                    Divider(height: 16, color: line),
                    _OnlinePaymentRow(order: order),
                  ],
                  // حالة شركة التوصيل وأوقات المراحل من مستند الطلب مباشرة
                  StreamBuilder<OrderDeliveryRaw?>(
                    stream: OrderDeliveryRaw.watch(order.id),
                    builder: (context, snap) {
                      final raw = snap.data;
                      final showDelivery = raw != null && order.orderType == OrderType.delivery;
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          if (showDelivery && raw.hasCompany) ...[
                            Divider(height: 16, color: line),
                            DeliveryStatusChip(raw: raw),
                          ],
                          // المسافة بالطريق ورسوم شركة التوصيل، للموظفين وحدهم
                          if (showDelivery && raw.routeLabel != null) ...[
                            if (raw.hasCompany) const SizedBox(height: 6) else Divider(height: 16, color: line),
                            DeliveryRouteLine(raw: raw),
                          ],
                          if (raw != null && raw.timeline.length > 1) ...[
                            const SizedBox(height: 8),
                            DeliveryTimeline(raw: raw),
                          ],
                          if (isActive) ...[
                            const SizedBox(height: 10),
                            _StatusActionButtons(order: order, raw: raw),
                          ],
                        ],
                      );
                    },
                  ),
                ],
              ),
            ),
        ],
      ),
    ).animate(delay: Duration(milliseconds: (widget.index * 30).clamp(0, 300))).fadeIn();
  }
}

// صف مراجعة التحويل البنكي اليدوي — يظهر فقط لطلبات هذه الطريقة تحديداً
// الدفع الإلكتروني (ميسر): حالته من الخادم وحده، والاسترجاع بزر RefundButton عبر الخادم
class _OnlinePaymentRow extends StatelessWidget {
  final OrderModel order;
  const _OnlinePaymentRow({required this.order});

  @override
  Widget build(BuildContext context) {
    final status = order.paymentStatus;
    final paid = status == PaymentStatus.paid;
    final refundedSoFar = order.returnedTotal;
    final due = order.refundDue;
    final label = paid
        ? 'مدفوع'
        : status == PaymentStatus.refunded
            ? status.label
            : order.paymentIssue != null
                ? 'دفعة غير مطابقة'
                : 'بانتظار تأكيد الدفع';
    final color = paid
        ? AppColors.success
        : order.paymentIssue != null
            ? AppColors.error
            : AppColors.warning;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Icon(Icons.credit_card, color: AppColors.textHint, size: 16),
            const SizedBox(width: 8),
            Text('${order.paymentMethod.label} · ',
                style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
            Text(label, style: TextStyle(color: color, fontWeight: FontWeight.w600, fontSize: 13)),
          ],
        ),
        // آخر جزء من رقم الدفعة هو "رقم المرجع" في قائمة مدفوعات ميسر
        if (order.paymentId != null)
          Padding(
            padding: const EdgeInsets.only(top: 2),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text('مرجع ميسر: ',
                    style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
                SelectableText(order.paymentId!.split('-').last,
                    style: TextStyle(
                        color: AppColors.textPrimary, fontWeight: FontWeight.w700, fontSize: 13)),
                IconButton(
                  tooltip: 'نسخ',
                  visualDensity: VisualDensity.compact,
                  iconSize: 16,
                  icon: Icon(Icons.copy_rounded, color: AppColors.textSecondary),
                  onPressed: () {
                    Clipboard.setData(ClipboardData(text: order.paymentId!.split('-').last));
                    ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('نُسخ مرجع ميسر')));
                  },
                ),
              ],
            ),
          ),
        if (due > 0)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: RefundButton(order: order),
          ),
        if (paid && refundedSoFar > 0)
          Padding(
            padding: const EdgeInsets.only(top: 6),
            child: Text('استُرجع ${refundedSoFar.toStringAsFixed(2)} ${AppStrings.sar}',
                style: TextStyle(color: AppColors.success, fontSize: 12.5, fontWeight: FontWeight.w600)),
          ),
      ],
    );
  }
}

// الاسترجاع من الإدارة: الخادم يحسب المبلغ وينفذه في ميسر، والنتيجة تُكتب في الطلب
// (refundedAmount) فيختفي الزر ويخرج الطلب من تبويب «استرجاع»
class RefundButton extends StatefulWidget {
  final OrderModel order;
  const RefundButton({super.key, required this.order});

  @override
  State<RefundButton> createState() => _RefundButtonState();
}

class _RefundButtonState extends State<RefundButton> {
  bool _busy = false;

  Future<void> _refund() async {
    final order = widget.order;
    final byHand = order.refundByHand;
    final due = order.refundDue;
    final amount = '${due.toStringAsFixed(2)} ${AppStrings.sar}';
    final ok = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(byHand ? 'هل أرجعت المبلغ للعميل؟' : 'استرجاع المبلغ'),
        content: Text(byHand
            ? 'تؤكد أن $amount وصلت إلى "${order.customerName}" بتحويل منكم. لا يمكن التراجع عن هذا.'
            : 'يرجع $amount لبطاقة "${order.customerName}". لا يمكن التراجع عن هذا.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('تراجع')),
          ElevatedButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: Text(byHand ? 'نعم، أُرجع $amount' : 'استرجاع $amount'),
          ),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    setState(() => _busy = true);
    final messenger = ScaffoldMessenger.of(context);
    try {
      if (byHand) {
        await OrderService.confirmManualRefund(order.id, due);
        messenger.showSnackBar(SnackBar(content: Text('سُجّل إرجاع $amount للعميل')));
        return;
      }
      final refunded = await OrderService.refundOrder(order.id);
      messenger.showSnackBar(SnackBar(
          content: Text('استُرجع ${refunded.toStringAsFixed(2)} ${AppStrings.sar} للعميل')));
    } on OrderRejectedException catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(e.message), backgroundColor: AppColors.error));
    } catch (e) {
      debugPrint('refund-failed: $e');
      messenger.showSnackBar(SnackBar(
          content: const Text('تعذّر الاسترجاع، حدّث الصفحة وتأكد من حالته قبل إعادة المحاولة'),
          backgroundColor: AppColors.error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final byHand = widget.order.refundByHand;
    final due = '${widget.order.refundDue.toStringAsFixed(2)} ${AppStrings.sar}';
    return Row(
      children: [
        Expanded(
          child: Text(byHand ? 'أرجعوا للعميل بتحويل منكم: $due' : 'مستحق للعميل: $due',
              style: TextStyle(color: AppColors.error, fontSize: 12.5, fontWeight: FontWeight.w600)),
        ),
        FilledButton.tonal(
          onPressed: _busy ? null : _refund,
          style: FilledButton.styleFrom(
            visualDensity: VisualDensity.compact,
            foregroundColor: AppColors.error,
            backgroundColor: AppColors.error.withValues(alpha: 0.1),
          ),
          child: _busy
              ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
              : Text(byHand ? 'تم الإرجاع' : 'استرجاع'),
        ),
      ],
    );
  }
}

class _PaymentReceiptRow extends StatelessWidget {
  final OrderModel order;
  const _PaymentReceiptRow({required this.order});

  void _confirmPayment(BuildContext context, {required bool paid}) {
    final amount = '${order.total.toStringAsFixed(2)} ${AppStrings.sar}';
    showDialog(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(paid ? 'تأكيد استلام المبلغ' : 'إلغاء تأكيد الاستلام'),
        content: Text(paid
            ? 'هل وصل مبلغ $amount من "${order.customerName}" إلى الحساب؟'
            : 'سيعود طلب "${order.customerName}" إلى انتظار مراجعة التحويل.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('تراجع')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(dialogContext);
              runOrShowError(
                context,
                () => OrderService.updatePaymentStatus(
                  order.id,
                  paid ? PaymentStatus.paid : PaymentStatus.pending,
                ),
              );
            },
            child: Text(paid ? 'تأكيد' : 'إلغاء التأكيد'),
          ),
        ],
      ),
    );
  }

  void _confirmRefund(BuildContext context) {
    final amount = '${order.total.toStringAsFixed(2)} ${AppStrings.sar}';
    showDialog(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('تسجيل استرجاع المبلغ'),
        content: Text('هل أعدت مبلغ $amount إلى "${order.customerName}"؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('تراجع')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(dialogContext);
              runOrShowError(
                context,
                () => OrderService.updatePaymentStatus(order.id, PaymentStatus.refunded),
              );
            },
            child: const Text('تم الاسترجاع'),
          ),
        ],
      ),
    );
  }

  // الرابط يُطلب من الخادم أولاً، ثم يُفتح بضغطة في النافذة لأن المتصفح قد يمنع فتح
  // صفحة جديدة بعد الانتظار
  Future<void> _openReceipt(BuildContext context) async {
    final stored = order.paymentReceiptUrl!;
    final isOldLink =
        stored.startsWith('https://res.cloudinary.com/${CloudinaryService.cloudName}/');
    try {
      final url = isOldLink ? stored : await CloudinaryService.receiptUrl(order.id);
      if (!context.mounted) return;
      await showDialog<void>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: const Text('إيصال التحويل'),
          content: Text(isOldLink ? 'إيصال قديم' : 'الرابط صالح لمدة ١٠ دقائق'),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext),
              child: const Text('إغلاق'),
            ),
            FilledButton(
              onPressed: () {
                Navigator.pop(dialogContext);
                launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
              },
              child: const Text('فتح الإيصال'),
            ),
          ],
        ),
      );
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(e.toString().replaceAll('Exception: ', '')),
          backgroundColor: AppColors.error,
        ));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final paid = order.paymentStatus == PaymentStatus.paid;
    final refunded = order.paymentStatus == PaymentStatus.refunded;
    final refundDue = paid && order.status == OrderStatus.cancelled;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Icon(Icons.account_balance, color: AppColors.textHint, size: 16),
            const SizedBox(width: 8),
            Text('تحويل بنكي · ', style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
            Text(
              order.paymentStatus.label,
              style: TextStyle(
                color: order.paymentStatus == PaymentStatus.paid
                    ? AppColors.success
                    : order.paymentStatus == PaymentStatus.failed
                        ? AppColors.error
                        : AppColors.warning,
                fontWeight: FontWeight.w600,
                fontSize: 13,
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        if (order.paymentReceiptUrl != null)
          OutlinedButton.icon(
            onPressed: () => _openReceipt(context),
            icon: const Icon(Icons.receipt_long, size: 18),
            label: const Text('عرض إيصال التحويل'),
          )
        else
          Text('لم يُرفق العميل إيصالاً بعد',
              style: TextStyle(color: AppColors.textHint, fontSize: 12.5)),
        const SizedBox(height: 8),
        if (refundDue)
          OutlinedButton.icon(
            onPressed: () => _confirmRefund(context),
            style: OutlinedButton.styleFrom(foregroundColor: AppColors.warning),
            icon: const Icon(Icons.currency_exchange, size: 18),
            label: const Text('الطلب ملغى: سجّل استرجاع المبلغ'),
          )
        else if (refunded)
          const SizedBox.shrink()
        else if (paid)
          TextButton.icon(
            onPressed: () => _confirmPayment(context, paid: false),
            icon: const Icon(Icons.undo, size: 18),
            label: const Text('إلغاء تأكيد الاستلام'),
          )
        else
          OutlinedButton.icon(
            onPressed: () => _confirmPayment(context, paid: true),
            style: OutlinedButton.styleFrom(foregroundColor: AppColors.success),
            icon: const Icon(Icons.check_circle_outline, size: 18),
            label: const Text('تأكيد استلام المبلغ'),
          ),
      ],
    );
  }
}

class _StatusActionButtons extends ConsumerWidget {
  final OrderModel order;
  final OrderDeliveryRaw? raw;
  const _StatusActionButtons({required this.order, this.raw});

  void _advance(BuildContext context, OrderStatus to) {
    runOrShowError(
      context,
      () => OrderService.advanceOrderStatus(order.id, from: order.status, to: to),
    );
  }

  // مع الشركة يسلّمه مندوبها ويصلنا تأكيده: الزر احتياط بعد تأكيد
  void _confirmDelivered(BuildContext context) {
    showDialog(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('تأكيد التسليم'),
        content: const Text('المندوب لم يؤكد التسليم بعد، تأكيد التسليم؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('تراجع')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(dialogContext);
              _advance(context, OrderStatus.delivered);
            },
            child: const Text('تأكيد التسليم'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final company = ref.watch(settingsProvider).driverSystemMode == 'company';
    final loading = raw == null && company && order.orderType == OrderType.delivery;
    final companyJob = company && order.orderType == OrderType.delivery && (raw?.hasCompany ?? false);
    // طلب الشركة الجاهز يسلّمه مندوبها: الزر بعد الاستلام، أو إن علق عندها
    final canDeliver = order.status == OrderStatus.outForDelivery ||
        (order.status == OrderStatus.ready && !loading && (!companyJob || raw!.companyStuck));
    final confirmFirst = companyJob && order.status == OrderStatus.outForDelivery;
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        // قبول الطلب من المطبخ فقط، لأنه يحدد وقت التحضير ويطبع على طابعته
        if (order.status == OrderStatus.confirmed)
          _ActionButton(
            label: 'بدء التحضير',
            icon: Icons.restaurant,
            color: AppColors.statusPreparing,
            onTap: () => _advance(context, OrderStatus.preparing),
          ),
        if (order.status == OrderStatus.preparing)
          _ActionButton(
            label: 'جاهز',
            icon: Icons.check_circle,
            color: AppColors.statusReady,
            onTap: () => _advance(context, OrderStatus.ready),
          ),
        if (canDeliver)
          _ActionButton(
            label: 'تم التسليم',
            icon: Icons.done_all,
            color: AppColors.statusDelivered,
            onTap: () => confirmFirst ? _confirmDelivered(context) : _advance(context, OrderStatus.delivered),
          ),
        _ActionButton(
          label: 'إعادة طباعة',
          icon: Icons.print_outlined,
          color: AppColors.purple,
          onTap: () => ReceiptPrintService.printOrder(order, ref.read(settingsProvider)),
        ),
        _ActionButton(
          label: 'إلغاء',
          icon: Icons.cancel,
          color: AppColors.error,
          onTap: () => _confirmCancel(context),
        ),
      ],
    );
  }

  // إلغاء طلب عميل لا رجعة فيه (قد يكون طلباً مدفوعاً فعلياً) — يحتاج تأكيداً
  // صريحاً كأي حذف آخر في لوحة الإدارة، بدل تنفيذه بضغطة واحدة مباشرة
  void _confirmCancel(BuildContext context) {
    showDialog(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('إلغاء الطلب'),
        content: Text('هل تريد إلغاء طلب "${order.customerName}"؟ لا يمكن التراجع عن هذا.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('تراجع')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(dialogContext);
              _advance(context, OrderStatus.cancelled);
            },
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.error),
            child: const Text('إلغاء الطلب'),
          ),
        ],
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  final String label;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;

  const _ActionButton({
    required this.label,
    required this.icon,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return ElevatedButton.icon(
      onPressed: onTap,
      icon: Icon(icon, size: 16),
      label: Text(label, style: TextStyle(fontSize: 12)),
      style: ElevatedButton.styleFrom(
        backgroundColor: color,
        foregroundColor: Colors.white,
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        minimumSize: Size.zero,
        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      ),
    );
  }
}
