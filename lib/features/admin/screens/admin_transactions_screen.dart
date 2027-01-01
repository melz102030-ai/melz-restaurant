import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart' hide TextDirection;

import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/models/reconciliation.dart' show riyadhDay;
import '../../../core/services/transactions_service.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../widgets/tab_actions_bar.dart';

/// دفعات ميسر يوماً بيوم بتفاصيلها، للعرض فقط (D-047). اليوم بتوقيت الرياض كما في لوحة ميسر
final _txnDayProvider = FutureProvider.autoDispose.family<TxnDay, String>(
  (ref, day) => TransactionsService.day(day),
);

String _status(String s) => switch (s) {
      'paid' || 'captured' => 'مدفوعة',
      'failed' => 'فاشلة',
      'refunded' => 'مسترجعة',
      'voided' => 'ملغاة',
      'authorized' => 'مفوّضة',
      'initiated' => 'لم تكتمل',
      _ => s,
    };

Color _statusColor(String s) => switch (s) {
      'paid' || 'captured' => AppColors.success,
      'failed' => AppColors.error,
      'refunded' || 'voided' => AppColors.warning,
      _ => AppColors.textHint,
    };

String? _method(String? type) => switch (type) {
      'applepay' => 'Apple Pay',
      'creditcard' => 'بطاقة',
      'stcpay' => 'STC Pay',
      'samsungpay' => 'Samsung Pay',
      _ => type,
    };

String? _network(String? company) => switch (company) {
      'mada' => 'مدى',
      'visa' => 'Visa',
      'master' => 'Mastercard',
      'amex' => 'American Express',
      _ => company,
    };

String? _cardType(String? t) => switch (t) {
      'debit' => 'مدين',
      'credit' => 'ائتمان',
      'prepaid' => 'مسبقة الدفع',
      _ => t,
    };

String? _country(String? c) => switch (c) {
      'SA' => 'السعودية',
      _ => c,
    };

// رموز الاستجابة الشائعة من البنوك (ISO 8583)
const _codes = {
  '00': 'تمت الموافقة',
  '01': 'راجع جهة الإصدار',
  '03': 'التاجر غير مقبول',
  '04': 'البطاقة محجوزة',
  '05': 'رفضتها جهة الإصدار',
  '12': 'عملية غير صالحة',
  '13': 'مبلغ غير صالح',
  '14': 'رقم البطاقة غير صالح',
  '30': 'خطأ في البيانات',
  '41': 'بطاقة مفقودة',
  '43': 'بطاقة مسروقة',
  '51': 'الرصيد غير كافٍ',
  '54': 'البطاقة منتهية',
  '55': 'رمز سري خاطئ',
  '57': 'البطاقة لا تسمح بهذه العملية',
  '58': 'العملية غير مسموحة لهذا التاجر',
  '61': 'تجاوز حد المبلغ',
  '62': 'بطاقة مقيّدة',
  '65': 'تجاوز عدد العمليات المسموح',
  '75': 'تجاوز محاولات الرمز السري',
  '91': 'جهة الإصدار لا ترد',
  '96': 'خطأ في نظام البنك',
};

String _money(double? v) => v == null ? '-' : '${v.toStringAsFixed(2)} ${AppStrings.sar}';
String _time(DateTime? t) => t == null ? '-' : DateFormat('d/M · hh:mm a').format(t);
String _last4(String? number) {
  final digits = (number ?? '').replaceAll(RegExp(r'\D'), '');
  return digits.length >= 4 ? digits.substring(digits.length - 4) : '';
}

class AdminTransactionsScreen extends ConsumerStatefulWidget {
  const AdminTransactionsScreen({super.key});

  @override
  ConsumerState<AdminTransactionsScreen> createState() => _AdminTransactionsScreenState();
}

class _AdminTransactionsScreenState extends ConsumerState<AdminTransactionsScreen> {
  late String _day = riyadhDay(DateTime.now());

  String get _dayLabel {
    final now = DateTime.now();
    if (_day == riyadhDay(now)) return 'اليوم';
    if (_day == riyadhDay(now.subtract(const Duration(days: 1)))) return 'أمس';
    final d = DateTime.parse(_day);
    return DateFormat('d/M').format(d);
  }

  Future<void> _chooseDay(String choice) async {
    final now = DateTime.now();
    if (choice == 'today') return setState(() => _day = riyadhDay(now));
    if (choice == 'yesterday') {
      return setState(() => _day = riyadhDay(now.subtract(const Duration(days: 1))));
    }
    final picked = await showDatePicker(
      context: context,
      initialDate: DateTime.parse(_day),
      firstDate: DateTime(2026, 12, 1),
      lastDate: now,
    );
    if (picked != null && mounted) {
      setState(() => _day = DateFormat('yyyy-MM-dd', 'en').format(picked));
    }
  }

  @override
  Widget build(BuildContext context) {
    final async = ref.watch(_txnDayProvider(_day));
    // تبويب «العمليات» في صفحة المدفوعات (admin_finance_screen.dart)
    return Column(children: [
      TabActionsBar(
        actions: [
          PopupMenuButton<String>(
            tooltip: '',
            position: PopupMenuPosition.under,
            onSelected: _chooseDay,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            itemBuilder: (_) => const [
              PopupMenuItem(value: 'today', child: Text('اليوم')),
              PopupMenuItem(value: 'yesterday', child: Text('أمس')),
              PopupMenuItem(value: 'pick', child: Text('تاريخ محدد')),
            ],
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Row(
                children: [
                  Icon(Icons.calendar_today_outlined, size: 16, color: AppColors.purple),
                  const SizedBox(width: 6),
                  Text(_dayLabel,
                      style: TextStyle(color: AppColors.purple, fontWeight: FontWeight.w700)),
                ],
              ),
            ),
          ),
          IconButton(
            tooltip: 'تحديث',
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.invalidate(_txnDayProvider(_day)),
          ),
        ],
      ),
      Expanded(
        child: async.when(
        loading: () => const LoadingWidget(),
        error: (e, _) => EmptyState(
          message: e.toString().replaceFirst('Exception: ', ''),
          icon: Icons.cloud_off_outlined,
        ),
        data: (day) => day.payments.isEmpty
            ? const EmptyState(message: 'لا دفعات في هذا اليوم', icon: Icons.credit_card_off_outlined)
            : RefreshIndicator(
                onRefresh: () => ref.refresh(_txnDayProvider(_day).future),
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(12, 12, 12, 24),
                  children: [
                    _Summary(day: day),
                    const SizedBox(height: 12),
                    for (final t in day.payments) _TxnRow(txn: t),
                  ],
                ),
              ),
        ),
      ),
    ]);
  }
}

class _Summary extends StatelessWidget {
  final TxnDay day;
  const _Summary({required this.day});

  @override
  Widget build(BuildContext context) {
    final taken = day.payments.where((t) => t.taken).toList();
    double sum(Iterable<Txn> list, double? Function(Txn) f) =>
        list.fold(0.0, (s, t) => s + (f(t) ?? 0));
    final failed = day.payments.where((t) => t.status == 'failed').length;
    final stats = [
      ('الناجحة', '${taken.length}', _money(sum(taken, (t) => t.amount))),
      ('الرسوم', '', _money(sum(taken, (t) => t.fee))),
      ('المسترجع', '', _money(sum(taken, (t) => t.refunded))),
      ('الفاشلة', '$failed', ''),
    ];
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.black.withValues(alpha: 0.06)),
      ),
      child: Column(
        children: [
          IntrinsicHeight(
            child: Row(
              children: [
                for (final (i, s) in stats.indexed) ...[
                  if (i > 0) VerticalDivider(width: 1, color: Colors.black.withValues(alpha: 0.06)),
                  Expanded(
                    child: Column(
                      children: [
                        Text(s.$2.isEmpty ? s.$3.replaceAll(' ${AppStrings.sar}', '') : s.$2,
                            style: TextStyle(
                                color: AppColors.textPrimary, fontWeight: FontWeight.w700, fontSize: 16)),
                        const SizedBox(height: 2),
                        Text(s.$1, style: TextStyle(color: AppColors.textHint, fontSize: 12)),
                        if (s.$2.isNotEmpty && s.$3.isNotEmpty)
                          Text(s.$3, style: TextStyle(color: AppColors.textSecondary, fontSize: 11)),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
          if (!day.complete)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text('لم تُحمَّل كل دفعات اليوم، اضغط تحديث',
                  style: TextStyle(color: AppColors.warning, fontSize: 12)),
            ),
        ],
      ),
    );
  }
}

class _TxnRow extends StatelessWidget {
  final Txn txn;
  const _TxnRow({required this.txn});

  @override
  Widget build(BuildContext context) {
    final color = _statusColor(txn.status);
    final last4 = _last4(txn.src('number'));
    final method = [
      _method(txn.src('type')),
      _network(txn.src('company')),
      if (last4.isNotEmpty) '•••• $last4',
    ].whereType<String>().join(' · ');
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
            builder: (_) => _TxnDetails(txn: txn),
          ),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
            child: Row(
              children: [
                Icon(txn.src('type') == 'applepay' ? Icons.apple : Icons.credit_card,
                    color: AppColors.textSecondary, size: 22),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        txn.orderNumber != null
                            ? '${_money(txn.amount)} · #${txn.orderNumber}'
                            : _money(txn.amount),
                        style: TextStyle(
                            color: AppColors.textPrimary, fontWeight: FontWeight.w700, fontSize: 14),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${txn.createdAt == null ? '' : DateFormat('hh:mm a').format(txn.createdAt!)} · $method',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(color: AppColors.textHint, fontSize: 11.5),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Text(_status(txn.status),
                      style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.w700)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _TxnDetails extends StatelessWidget {
  final Txn txn;
  const _TxnDetails({required this.txn});

  @override
  Widget build(BuildContext context) {
    final code = txn.src('responseCode');
    final color = _statusColor(txn.status);
    final net = txn.taken && txn.amount != null
        ? txn.amount! - (txn.fee ?? 0) - (txn.refunded ?? 0)
        : null;
    final sections = <(String, List<(String, String?, bool)>)>[
      ('النتيجة', [
        ('الرسالة', txn.src('message'), false),
        ('رمز الاستجابة', code == null ? null : [code, _codes[code]].whereType<String>().join(' · '), false),
      ]),
      ('المبلغ', [
        ('المبلغ', _money(txn.amount), false),
        ('رسوم ميسر', txn.fee == null ? null : _money(txn.fee), false),
        ('المسترجع', (txn.refunded ?? 0) > 0 ? _money(txn.refunded) : null, false),
        ('الصافي', net == null ? null : _money(net), false),
      ]),
      ('البطاقة', [
        ('المصدر', _method(txn.src('type')), false),
        ('الشبكة', _network(txn.src('company')), false),
        ('رقم البطاقة', txn.src('number'), false),
        ('جهة الإصدار', txn.src('issuerName'), false),
        ('بلد الإصدار', _country(txn.src('issuerCountry')), false),
        ('نوع البطاقة', _cardType(txn.src('issuerCardType')), false),
      ]),
      ('المراجع', [
        ('الطلب', txn.orderNumber == null ? null : '#${txn.orderNumber}', false),
        ('مرجع المعاملة', txn.src('referenceNumber'), true),
        ('رمز التفويض', txn.src('authorizationCode'), true),
        ('مرجع البوابة', txn.src('gatewayId'), true),
        ('رقم الدفعة', txn.id, true),
      ]),
      ('الأوقات', [
        ('أُنشئت', _time(txn.createdAt), false),
        ('آخر تحديث', _time(txn.updatedAt), false),
        ('الاسترجاع', txn.refundedAt == null ? null : _time(txn.refundedAt), false),
        ('الإلغاء', txn.voidedAt == null ? null : _time(txn.voidedAt), false),
      ]),
    ];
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
              Text(_money(txn.amount),
                  style: TextStyle(color: AppColors.textPrimary, fontSize: 24, fontWeight: FontWeight.w800)),
              const SizedBox(width: 10),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(_status(txn.status),
                    style: TextStyle(color: color, fontSize: 13, fontWeight: FontWeight.w700)),
              ),
            ],
          ),
          for (final (title, rows) in sections)
            if (rows.any((r) => r.$2 != null && r.$2 != '-')) ...[
              const SizedBox(height: 18),
              Text(title,
                  style: TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.w700, fontSize: 15)),
              const SizedBox(height: 4),
              for (final (label, value, copy) in rows)
                if (value != null && value != '-')
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Row(
                      children: [
                        Text(label, style: TextStyle(color: AppColors.textHint, fontSize: 13)),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(value,
                              // بعيداً عن العنوان، والأرقام والمراجع بترتيبها اللاتيني
                              textAlign: TextAlign.left,
                              textDirection: RegExp(r'[a-zA-Z0-9#]').hasMatch(value[0])
                                  ? TextDirection.ltr
                                  : null,
                              style: TextStyle(
                                  color: AppColors.textPrimary, fontSize: 13.5, fontWeight: FontWeight.w600)),
                        ),
                        if (copy)
                          IconButton(
                            tooltip: 'نسخ',
                            visualDensity: VisualDensity.compact,
                            icon: Icon(Icons.copy, size: 16, color: AppColors.textHint),
                            onPressed: () {
                              Clipboard.setData(ClipboardData(text: value));
                              ScaffoldMessenger.of(context)
                                  .showSnackBar(const SnackBar(content: Text('تم النسخ')));
                            },
                          ),
                      ],
                    ),
                  ),
            ],
        ],
      ),
    );
  }
}
