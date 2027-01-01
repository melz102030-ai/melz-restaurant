// ignore_for_file: avoid_web_libraries_in_flutter
import 'dart:html' as html;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart' hide TextDirection;

import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/services/settlements_service.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../widgets/tab_actions_bar.dart';

/// تحويلات ميسر البنكية: من أين جاء مبلغ كل تحويل. للعرض فقط، والحساب في الخادم
final _detailProvider = FutureProvider.autoDispose.family<SettlementDetail, String>(
  (ref, id) => SettlementsService.show(id),
);

const _months = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

final _amount = NumberFormat('#,##0.00', 'en');
String _money(double? v) => v == null ? '-' : _amount.format(v);

// اليوم بتوقيت الرياض، كما في لوحة ميسر
DateTime? _riyadh(DateTime? t) => t?.toUtc().add(const Duration(hours: 3));
String _title(Settlement s) {
  final d = _riyadh(s.createdAt);
  return d == null ? 'تحويل' : 'تحويل ${d.day} ${_months[d.month - 1]} ${d.year}';
}

class AdminSettlementsScreen extends StatefulWidget {
  const AdminSettlementsScreen({super.key});

  @override
  State<AdminSettlementsScreen> createState() => _AdminSettlementsScreenState();
}

class _AdminSettlementsScreenState extends State<AdminSettlementsScreen> {
  final List<Settlement> _items = [];
  int? _next = 1;
  bool _loading = false;
  String? _error;
  late Future<PendingBalance> _pending;

  @override
  void initState() {
    super.initState();
    _pending = SettlementsService.pending();
    _load();
  }

  Future<void> _refresh() async {
    setState(() => _pending = SettlementsService.pending());
    await _load(reset: true);
  }

  Future<void> _load({bool reset = false}) async {
    if (_loading) return;
    if (reset) {
      _items.clear();
      _next = 1;
    }
    final page = _next;
    if (page == null) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await SettlementsService.list(page);
      if (!mounted) return;
      setState(() {
        _items.addAll(res.settlements.where((s) => _items.every((e) => e.id != s.id)));
        _next = res.nextPage;
      });
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    const gap = EdgeInsets.only(top: 48);
    final body = RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 24),
          children: [
            _PendingCard(future: _pending),
            const SizedBox(height: 12),
            if (_items.isEmpty && _loading)
              const Padding(padding: gap, child: LoadingWidget())
            else if (_items.isEmpty && _error != null)
              Padding(padding: gap, child: EmptyState(message: _error!, icon: Icons.cloud_off_outlined))
            else if (_items.isEmpty)
              const Padding(
                padding: gap,
                child: EmptyState(message: 'لا تحويلات بعد', icon: Icons.account_balance_outlined),
              ),
            for (final s in _items) _SettlementTile(settlement: s),
            if (_items.isNotEmpty && _next != null)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Center(
                  child: _loading
                      ? const SizedBox(
                          width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2))
                      : TextButton(onPressed: _load, child: const Text('المزيد')),
                ),
              ),
            if (_items.isNotEmpty && _error != null)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text(_error!,
                    textAlign: TextAlign.center,
                    style: const TextStyle(color: AppColors.error, fontSize: 12)),
              ),
          ],
        ),
      );
    // تبويب «التحويلات» في صفحة المدفوعات (admin_finance_screen.dart)
    return Column(children: [
      TabActionsBar(
        actions: [
          TextButton.icon(
            onPressed: () => context.go('/admin/finance/report'),
            icon: const Icon(Icons.summarize_outlined, size: 18),
            label: const Text('تقرير'),
          ),
          IconButton(
            tooltip: 'تحديث',
            icon: const Icon(Icons.refresh),
            onPressed: _loading ? null : _refresh,
          ),
        ],
      ),
      Expanded(child: body),
    ]);
  }
}

class _SettlementTile extends StatelessWidget {
  final Settlement settlement;
  const _SettlementTile({required this.settlement});

  @override
  Widget build(BuildContext context) {
    final count = settlement.count;
    final meta = [
      if (count != null) '$count ${count == 1 ? 'عملية' : 'عمليات'}',
      if (settlement.reference != null) 'المرجع ${settlement.reference}',
    ].join(' · ');
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      child: Material(
        color: AppColors.cardBackground,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(color: Colors.black.withValues(alpha: 0.06)),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: () => showModalBottomSheet(
            context: context,
            isScrollControlled: true,
            showDragHandle: true,
            backgroundColor: AppColors.cardBackground,
            builder: (_) => _SettlementSheet(settlement: settlement),
          ),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                Icon(Icons.account_balance_outlined, color: AppColors.textSecondary, size: 22),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(_title(settlement),
                          style: TextStyle(
                              color: AppColors.textPrimary, fontWeight: FontWeight.w700, fontSize: 14)),
                      if (meta.isNotEmpty) ...[
                        const SizedBox(height: 2),
                        Text(meta,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(color: AppColors.textHint, fontSize: 11.5)),
                      ],
                      if (settlement.rangeText != null) ...[
                        const SizedBox(height: 2),
                        Text(settlement.rangeText!,
                            style: TextStyle(color: AppColors.textSecondary, fontSize: 11.5)),
                      ],
                    ],
                  ),
                ),
                Text('${_money(settlement.transferred)} ${AppStrings.sar}',
                    style: TextStyle(
                        color: AppColors.textPrimary, fontWeight: FontWeight.w700, fontSize: 14)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _SettlementSheet extends ConsumerWidget {
  final Settlement settlement;
  const _SettlementSheet({required this.settlement});

  void _export(SettlementDetail d) {
    final day = _riyadh(d.settlement.createdAt ?? settlement.createdAt);
    final name = day == null
        ? 'تحويل_ميسر.csv'
        : 'تحويل_ميسر_${DateFormat('yyyy-MM-dd', 'en').format(day)}.csv';
    // الملف يبدأ من الخادم بعلامة الترميز، فيقرأ Excel العربية
    final blob = html.Blob([d.csv], 'text/csv;charset=utf-8');
    final url = html.Url.createObjectUrlFromBlob(blob);
    html.AnchorElement(href: url)
      ..setAttribute('download', name)
      ..click();
    html.Url.revokeObjectUrl(url);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(_detailProvider(settlement.id));
    return DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.85,
      maxChildSize: 0.95,
      builder: (_, controller) => async.when(
        loading: () => const LoadingWidget(),
        error: (e, _) => EmptyState(
          message: e.toString().replaceFirst('Exception: ', ''),
          icon: Icons.cloud_off_outlined,
        ),
        data: (d) => ListView(
          controller: controller,
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 32),
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(_title(settlement),
                      style: TextStyle(
                          color: AppColors.textPrimary, fontSize: 18, fontWeight: FontWeight.w800)),
                ),
                Text('وصل البنك  ', style: TextStyle(color: AppColors.textHint, fontSize: 13)),
                _Amount(d.settlement.transferred, size: 18, weight: FontWeight.w800),
              ],
            ),
            if (settlement.reference != null)
              Padding(
                padding: const EdgeInsets.only(top: 2),
                child: SelectableText('المرجع ${settlement.reference}',
                    style: TextStyle(color: AppColors.textHint, fontSize: 12)),
              ),
            if ((d.settlement.rangeText ?? settlement.rangeText) != null)
              Padding(
                padding: const EdgeInsets.only(top: 2),
                child: Text((d.settlement.rangeText ?? settlement.rangeText)!,
                    style: TextStyle(color: AppColors.textSecondary, fontSize: 12.5)),
              ),
            const SizedBox(height: 14),
            for (final r in d.rows) _BreakdownRow(row: r),
            Divider(height: 24, color: Colors.black.withValues(alpha: 0.08)),
            Row(
              children: [
                Expanded(
                  child: Text('الصافي',
                      style: TextStyle(
                          color: AppColors.textPrimary, fontWeight: FontWeight.w800, fontSize: 15)),
                ),
                _Amount(d.net, size: 15, weight: FontWeight.w800),
                const SizedBox(width: 24),
              ],
            ),
            const SizedBox(height: 10),
            _Verdict(
              matches: d.matches,
              complete: d.complete,
              difference: d.difference,
              ok: 'يطابق المحوَّل',
              off: 'لا يطابق المحوَّل، الفرق',
              incomplete: 'لم تُحمَّل كل العمليات، حاول مجدداً',
              offColor: AppColors.error,
            ),
            const SizedBox(height: 20),
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: OutlinedButton.icon(
                onPressed: d.csv.isEmpty ? null : () => _export(d),
                icon: const Icon(Icons.download_outlined, size: 18),
                label: const Text('تصدير CSV'),
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppColors.purple,
                  side: BorderSide(color: AppColors.purple.withValues(alpha: 0.25)),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// مبلغ بأرقامه اللاتينية، والسالب بإشارته في مكانها
class _Amount extends StatelessWidget {
  final double? value;
  final double size;
  final FontWeight weight;
  final Color? color;
  const _Amount(this.value, {this.size = 14, this.weight = FontWeight.w700, this.color});

  @override
  Widget build(BuildContext context) => Text(_money(value),
      textDirection: TextDirection.ltr,
      style: TextStyle(color: color ?? AppColors.textPrimary, fontSize: size, fontWeight: weight));
}

class _Verdict extends StatelessWidget {
  final bool matches;
  final bool complete;
  final double? difference;
  final String ok;
  final String off;
  final String incomplete;
  final Color offColor;
  const _Verdict({
    required this.matches,
    required this.complete,
    required this.difference,
    required this.ok,
    required this.off,
    required this.incomplete,
    required this.offColor,
  });

  @override
  Widget build(BuildContext context) {
    final (icon, color, label) = matches
        ? (Icons.check_circle, AppColors.success, ok)
        : !complete
            ? (Icons.info_outline, AppColors.warning, incomplete)
            : (Icons.error_outline, offColor, off);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        children: [
          Icon(icon, color: color, size: 18),
          const SizedBox(width: 8),
          Expanded(
            child: Text(label,
                style: TextStyle(color: color, fontWeight: FontWeight.w700, fontSize: 13)),
          ),
          if (!matches && complete && difference != null) _Amount(difference, size: 13, color: color),
        ],
      ),
    );
  }
}

class _BreakdownRow extends StatefulWidget {
  final SettlementRow row;
  const _BreakdownRow({required this.row});

  @override
  State<_BreakdownRow> createState() => _BreakdownRowState();
}

class _BreakdownRowState extends State<_BreakdownRow> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    final r = widget.row;
    final flagged = r.items.any((i) => i.flagged);
    final canOpen = r.items.isNotEmpty;
    return Column(
      children: [
        InkWell(
          borderRadius: BorderRadius.circular(8),
          onTap: canOpen ? () => setState(() => _open = !_open) : null,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 9),
            child: Row(
              children: [
                Expanded(
                  child: Text(r.label,
                      style: TextStyle(
                          color: AppColors.textPrimary, fontSize: 14, fontWeight: FontWeight.w600)),
                ),
                if (flagged) ...[
                  const Icon(Icons.error_outline, size: 16, color: AppColors.warning),
                  const SizedBox(width: 6),
                ],
                _Amount(r.total,
                    color: r.total < 0 ? AppColors.textSecondary : AppColors.textPrimary),
                SizedBox(
                  width: 24,
                  child: canOpen
                      ? Icon(_open ? Icons.expand_less : Icons.expand_more,
                          size: 18, color: AppColors.textHint)
                      : null,
                ),
              ],
            ),
          ),
        ),
        if (_open)
          Container(
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: Colors.black.withValues(alpha: 0.03),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Column(children: [for (final i in r.items) _ItemLine(item: i)]),
          ),
      ],
    );
  }
}

class _ItemLine extends StatelessWidget {
  final SettlementItem item;
  const _ItemLine({required this.item});

  @override
  Widget build(BuildContext context) {
    final id = item.paymentId;
    final hasOrder = item.orderNumber != null;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          if (item.flagged) ...[
            const Tooltip(
              message: 'لا يقابلها طلب مدفوع عندنا',
              child: Icon(Icons.error_outline, size: 15, color: AppColors.warning),
            ),
            const SizedBox(width: 6),
          ],
          Expanded(
            child: GestureDetector(
              onLongPress: id == null
                  ? null
                  : () {
                      Clipboard.setData(ClipboardData(text: id));
                      ScaffoldMessenger.of(context)
                          .showSnackBar(const SnackBar(content: Text('تم النسخ')));
                    },
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(hasOrder ? '#${item.orderNumber}' : (id ?? '-'),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      textDirection: TextDirection.ltr,
                      style: TextStyle(
                          color: item.flagged ? AppColors.warning : AppColors.textPrimary,
                          fontSize: hasOrder ? 13 : 11.5,
                          fontWeight: FontWeight.w600)),
                  if (item.atText != null)
                    Text(item.atText!, style: TextStyle(color: AppColors.textHint, fontSize: 11)),
                ],
              ),
            ),
          ),
          const SizedBox(width: 8),
          _Amount(item.amount, size: 12.5, weight: FontWeight.w500),
          if (item.fee != 0) ...[
            const SizedBox(width: 10),
            Text('رسوم ', style: TextStyle(color: AppColors.textHint, fontSize: 11.5)),
            _Amount(item.fee, size: 11.5, weight: FontWeight.w500, color: AppColors.textHint),
          ],
        ],
      ),
    );
  }
}

/// المال الموجود في ميسر ولم يدخل أي تحويل بعد
class _PendingCard extends StatelessWidget {
  final Future<PendingBalance> future;
  const _PendingCard({required this.future});

  static const _title = 'لم يُحوَّل بعد';

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<PendingBalance>(
      future: future,
      builder: (context, snap) {
        final p = snap.data;
        final waiting = snap.connectionState != ConnectionState.done;
        return Material(
          color: AppColors.purple.withValues(alpha: 0.05),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          child: InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: p == null
                ? null
                : () => showModalBottomSheet(
                      context: context,
                      isScrollControlled: true,
                      showDragHandle: true,
                      backgroundColor: AppColors.cardBackground,
                      builder: (_) => _PendingSheet(pending: p),
                    ),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(_title,
                            style: TextStyle(
                                color: AppColors.textSecondary,
                                fontSize: 13,
                                fontWeight: FontWeight.w600)),
                      ),
                      if (p != null)
                        Icon(Icons.chevron_left, size: 20, color: AppColors.textHint),
                    ],
                  ),
                  const SizedBox(height: 4),
                  if (waiting)
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 8),
                      child: SizedBox(
                          width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2)),
                    )
                  else if (p == null)
                    Text(snap.error.toString().replaceFirst('Exception: ', ''),
                        style: const TextStyle(color: AppColors.error, fontSize: 12))
                  else ...[
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.baseline,
                      textBaseline: TextBaseline.alphabetic,
                      children: [
                        _Amount(p.total, size: 24, weight: FontWeight.w800),
                        const SizedBox(width: 6),
                        Text(AppStrings.sar,
                            style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
                      ],
                    ),
                    if (p.parts.isNotEmpty) const SizedBox(height: 6),
                    for (final part in p.parts)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(part.label,
                                  style: TextStyle(color: AppColors.textSecondary, fontSize: 12.5)),
                            ),
                            _Amount(part.amount,
                                size: 12.5, weight: FontWeight.w600, color: AppColors.textSecondary),
                          ],
                        ),
                      ),
                  ],
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _PendingSheet extends StatelessWidget {
  final PendingBalance pending;
  const _PendingSheet({required this.pending});

  @override
  Widget build(BuildContext context) {
    final p = pending;
    return DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.85,
      maxChildSize: 0.95,
      builder: (_, controller) => ListView(
        controller: controller,
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 32),
        children: [
          Row(
            children: [
              Expanded(
                child: Text(_PendingCard._title,
                    style: TextStyle(
                        color: AppColors.textPrimary, fontSize: 18, fontWeight: FontWeight.w800)),
              ),
              Text('رصيد ميسر  ', style: TextStyle(color: AppColors.textHint, fontSize: 13)),
              _Amount(p.total, size: 18, weight: FontWeight.w800),
            ],
          ),
          const SizedBox(height: 14),
          for (final r in p.rows) _BreakdownRow(row: r),
          Divider(height: 24, color: Colors.black.withValues(alpha: 0.08)),
          Row(
            children: [
              Expanded(
                child: Text('الصافي المتوقع',
                    style: TextStyle(
                        color: AppColors.textPrimary, fontWeight: FontWeight.w800, fontSize: 15)),
              ),
              _Amount(p.net, size: 15, weight: FontWeight.w800),
              const SizedBox(width: 24),
            ],
          ),
          const SizedBox(height: 10),
          // الرسوم تقديرية حتى يُحوَّل المبلغ، فالفرق تقدير لا خطأ
          _Verdict(
            matches: p.matches,
            complete: p.complete,
            difference: p.difference,
            ok: 'يطابق رصيد ميسر',
            off: 'فرق تقديري عن رصيد ميسر',
            incomplete: 'لم تُحمَّل كل العمليات',
            offColor: AppColors.warning,
          ),
        ],
      ),
    );
  }
}
