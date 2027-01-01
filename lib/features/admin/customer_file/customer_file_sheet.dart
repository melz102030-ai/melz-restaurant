import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart' hide TextDirection;
import 'package:url_launcher/url_launcher.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_permissions.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/models/order_model.dart';
import '../../../core/models/support_ticket_model.dart';
import '../../../core/models/user_model.dart';
import '../../../core/providers/auth_provider.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../widgets/order_delivery_info.dart' show staffStatusLabel;
import 'customer_file_providers.dart';
import 'customer_stats.dart';

/// ملف العميل لمن يملك صلاحية الطلبات
bool canOpenCustomerFile(UserModel? user) => user != null && user.hasPermission(Perm.orders);

/// يفتح ملف العميل: لوحة سفلية على الجوال، ونافذة جانبية على الشاشة العريضة
Future<void> showCustomerFile(
  BuildContext context, {
  required String customerId,
  required String name,
  required String phone,
}) {
  if (customerId.isEmpty) return Future.value();
  final file = _CustomerFile(customerId: customerId, name: name, phone: phone);
  if (MediaQuery.sizeOf(context).width >= 900) {
    return showGeneralDialog(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'إغلاق',
      barrierColor: Colors.black.withValues(alpha: 0.25),
      transitionDuration: const Duration(milliseconds: 180),
      pageBuilder: (ctx, _, __) => Align(
        // RTL: البداية يمين الشاشة
        alignment: AlignmentDirectional.centerStart,
        child: Material(
          color: AppColors.cardBackground,
          child: SizedBox(
            width: 460,
            height: double.infinity,
            child: SafeArea(child: file),
          ),
        ),
      ),
      transitionBuilder: (ctx, anim, _, child) => FadeTransition(opacity: anim, child: child),
    );
  }
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    backgroundColor: AppColors.cardBackground,
    builder: (_) => DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.85,
      maxChildSize: 0.95,
      builder: (_, controller) => _CustomerFile(
          customerId: customerId, name: name, phone: phone, controller: controller),
    ),
  );
}

final _money = NumberFormat('#,##0.00', 'en');
String _sar(double v) => '${_money.format(v)} ${AppStrings.sar}';
String _date(DateTime? d) => d == null ? '-' : DateFormat('dd/MM/yyyy', 'en').format(d);

class _CustomerFile extends ConsumerWidget {
  final String customerId;
  final String name;
  final String phone;
  final ScrollController? controller;
  const _CustomerFile(
      {required this.customerId, required this.name, required this.phone, this.controller});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final ordersAsync = ref.watch(customerOrdersLiveProvider(customerId));
    final tickets = ref.watch(customerTicketsProvider(customerId)).valueOrNull ?? const [];
    final canSupport = ref.watch(authProvider)?.hasPermission(Perm.support) ?? false;
    final shownName = name.trim().isEmpty || name.trim() == phone.trim() ? 'عميل' : name.trim();

    return ordersAsync.when(
      loading: () => const LoadingWidget(),
      error: (e, _) => const EmptyState(message: 'تعذّر تحميل الملف', icon: Icons.cloud_off_outlined),
      data: (orders) {
        final s = CustomerStats.from(orders);
        return ListView(
          controller: controller,
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(shownName,
                      style: TextStyle(
                          color: AppColors.textPrimary, fontSize: 18, fontWeight: FontWeight.w800)),
                ),
                if (controller == null)
                  IconButton(
                    tooltip: 'إغلاق',
                    icon: Icon(Icons.close, color: AppColors.textHint),
                    onPressed: () => Navigator.pop(context),
                  ),
              ],
            ),
            if (phone.trim().isNotEmpty)
              InkWell(
                borderRadius: BorderRadius.circular(8),
                onTap: () => launchUrl(Uri(scheme: 'tel', path: phone.trim())),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 4),
                  child: Row(children: [
                    const Icon(Icons.call, color: AppColors.success, size: 16),
                    const SizedBox(width: 6),
                    Text(phone.trim(),
                        textDirection: TextDirection.ltr,
                        style: TextStyle(color: AppColors.textSecondary, fontSize: 14)),
                  ]),
                ),
              ),
            const SizedBox(height: 14),
            _StatsGrid(stats: [
              ('الطلبات', '${s.orderCount}'),
              ('المدفوع', _sar(s.totalSpent)),
              ('متوسط الطلب', _sar(s.averageOrder)),
              ('الملغاة', '${s.cancelledCount}'),
              ('أول طلب', _date(s.firstOrderAt)),
              ('آخر طلب', _date(s.lastOrderAt)),
            ]),
            if (s.topItems.isNotEmpty) ...[
              const _Title('الأكثر طلباً'),
              for (final t in s.topItems)
                _Line(t.name, '×${t.quantity}'),
            ],
            if (s.paymentMethods.isNotEmpty) ...[
              const _Title('طرق الدفع'),
              Wrap(spacing: 6, runSpacing: 6, children: [
                for (final p in s.paymentMethods) _Chip('${p.method.label} · ${p.count}'),
              ]),
            ],
            if (s.addresses.isNotEmpty) ...[
              const _Title('عناوين التوصيل'),
              for (final a in s.addresses)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 3),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Icon(Icons.location_on_outlined, size: 15, color: AppColors.textHint),
                    const SizedBox(width: 6),
                    Expanded(
                        child: Text(a,
                            style: TextStyle(color: AppColors.textSecondary, fontSize: 13))),
                  ]),
                ),
            ],
            _Title('تذاكر الدعم (${tickets.length})'),
            if (tickets.isEmpty)
              Text('لا توجد', style: TextStyle(color: AppColors.textHint, fontSize: 13))
            else
              for (final t in tickets)
                _TicketRow(ticket: t, canOpen: canSupport),
            _Title('الطلبات (${orders.length})'),
            if (orders.isEmpty)
              Text('لا توجد', style: TextStyle(color: AppColors.textHint, fontSize: 13))
            else
              for (final o in orders) _OrderRow(order: o),
          ],
        );
      },
    );
  }
}

class _StatsGrid extends StatelessWidget {
  final List<(String, String)> stats;
  const _StatsGrid({required this.stats});

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        for (final (label, value) in stats)
          Container(
            width: 128,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: AppColors.purple.withValues(alpha: 0.05),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: TextStyle(color: AppColors.textHint, fontSize: 11.5)),
                const SizedBox(height: 3),
                Text(value,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                        color: AppColors.textPrimary, fontSize: 14, fontWeight: FontWeight.w700)),
              ],
            ),
          ),
      ],
    );
  }
}

class _Title extends StatelessWidget {
  final String text;
  const _Title(this.text);

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 20, bottom: 8),
        child: Text(text,
            style: TextStyle(
                color: AppColors.textPrimary, fontSize: 14.5, fontWeight: FontWeight.w700)),
      );
}

class _Line extends StatelessWidget {
  final String label;
  final String value;
  const _Line(this.label, this.value);

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(children: [
          Expanded(
              child: Text(label, style: TextStyle(color: AppColors.textSecondary, fontSize: 13))),
          Text(value,
              style: TextStyle(
                  color: AppColors.purple, fontSize: 13, fontWeight: FontWeight.w700)),
        ]),
      );
}

class _Chip extends StatelessWidget {
  final String text;
  const _Chip(this.text);

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(
          color: AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(20),
        ),
        child: Text(text, style: TextStyle(color: AppColors.textSecondary, fontSize: 12)),
      );
}

class _TicketRow extends StatelessWidget {
  final SupportTicketModel ticket;
  final bool canOpen;
  const _TicketRow({required this.ticket, required this.canOpen});

  @override
  Widget build(BuildContext context) {
    final open = ticket.status == SupportTicketStatus.open;
    return InkWell(
      borderRadius: BorderRadius.circular(8),
      onTap: canOpen
          ? () {
              final router = GoRouter.of(context);
              Navigator.pop(context);
              router.push('/admin/support/${ticket.id}');
            }
          : null,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Row(children: [
          Icon(Icons.support_agent_outlined, size: 16, color: AppColors.textHint),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              [
                ticket.category,
                if (ticket.orderNumber != null) '#${ticket.orderNumber.toString().padLeft(4, '0')}',
                _date(ticket.createdAt),
              ].join(' · '),
              style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
            ),
          ),
          Text(ticket.status.label,
              style: TextStyle(
                  color: open ? AppColors.warning : AppColors.textHint,
                  fontSize: 12,
                  fontWeight: FontWeight.w600)),
          if (canOpen) Icon(Icons.chevron_left, size: 18, color: AppColors.textHint),
        ]),
      ),
    );
  }
}

/// سطر الطلب، ويتسع بالضغط لتفاصيله
class _OrderRow extends StatefulWidget {
  final OrderModel order;
  const _OrderRow({required this.order});

  @override
  State<_OrderRow> createState() => _OrderRowState();
}

class _OrderRowState extends State<_OrderRow> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    final o = widget.order;
    final color = o.status.color;
    final active = o.status != OrderStatus.delivered && o.status != OrderStatus.cancelled;
    return Container(
      margin: const EdgeInsets.only(bottom: 6),
      decoration: BoxDecoration(
        color: AppColors.surfaceLight.withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          InkWell(
            borderRadius: BorderRadius.circular(10),
            onTap: () => setState(() => _open = !_open),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
              child: Row(children: [
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('#${o.orderNumberLabel}',
                        style: TextStyle(
                            color: AppColors.textPrimary, fontSize: 13.5, fontWeight: FontWeight.w700)),
                    Text(
                      '${DateFormat('dd/MM/yyyy · hh:mm a').format(o.createdAt)} · ${o.paymentMethod.label}',
                      style: TextStyle(color: AppColors.textHint, fontSize: 11.5),
                    ),
                  ]),
                ),
                Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                  Text(_sar(o.total),
                      style: TextStyle(
                          color: AppColors.textPrimary, fontSize: 13, fontWeight: FontWeight.w700)),
                  Text(staffStatusLabel(o.status),
                      style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.w700)),
                ]),
              ]),
            ),
          ),
          if (_open)
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Divider(height: 1, color: AppColors.textPrimary.withValues(alpha: 0.07)),
                  const SizedBox(height: 6),
                  for (final item in o.items)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 2),
                      child: Row(children: [
                        Expanded(
                          child: Text(item.compactLine,
                              style: TextStyle(color: AppColors.textSecondary, fontSize: 12.5)),
                        ),
                        Text(_sar(item.total),
                            style: TextStyle(color: AppColors.textHint, fontSize: 12)),
                      ]),
                    ),
                  if (o.deliveryFee > 0) _Line('التوصيل', _sar(o.deliveryFee)),
                  Text(o.orderType.label,
                      style: TextStyle(color: AppColors.textHint, fontSize: 12)),
                  if ((o.deliveryAddress ?? '').trim().isNotEmpty)
                    Text(o.deliveryAddress!.trim(),
                        style: TextStyle(color: AppColors.textHint, fontSize: 12)),
                  if ((o.notes ?? '').isNotEmpty)
                    Text(o.notes!, style: TextStyle(color: AppColors.textHint, fontSize: 12)),
                  if (active)
                    Align(
                      alignment: AlignmentDirectional.centerEnd,
                      child: TextButton(
                        onPressed: () {
                          final router = GoRouter.of(context);
                          Navigator.pop(context);
                          router.go('/admin/orders?order=${o.id}');
                        },
                        child: const Text('فتح في الطلبات'),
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

/// شارة ترتيب الطلب بين طلبات عميله، من سجل يُقرأ مرة في الجلسة
class OrderRankBadge extends ConsumerWidget {
  final OrderModel order;
  const OrderRankBadge({super.key, required this.order});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (order.customerId.isEmpty) return const SizedBox.shrink();
    final history = ref.watch(customerHistoryProvider(order.customerId)).valueOrNull;
    if (history == null) return const SizedBox.shrink();
    final rank = orderRank(order, history);
    final first = rank == 1;
    final color = first ? AppColors.success : AppColors.textHint;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
      decoration: BoxDecoration(
        color: color.withValues(alpha: first ? 0.12 : 0.1),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(orderRankLabel(rank),
          style: TextStyle(color: color, fontSize: 10.5, fontWeight: FontWeight.w700)),
    );
  }
}
