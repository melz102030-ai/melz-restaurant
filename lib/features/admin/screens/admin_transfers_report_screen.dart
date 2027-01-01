import 'package:flutter/material.dart';
import 'package:intl/intl.dart' hide TextDirection;
import 'package:printing/printing.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/services/settlements_service.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../finance/transfers_report.dart';
import '../finance/web_file.dart';
import '../widgets/admin_nav_list.dart';

/// تقرير التحويلات البنكية لفترة يختارها المدير: يُعرض، ويُحفظ PDF أو Excel، ويُطبع
class AdminTransfersReportScreen extends StatefulWidget {
  const AdminTransfersReportScreen({super.key});

  @override
  State<AdminTransfersReportScreen> createState() => _AdminTransfersReportScreenState();
}

// صفحات قائمة التحويلات التي تُقرأ بحثاً عن بداية الفترة، حداً للاتصالات
const _maxListPages = 30;

class _AdminTransfersReportScreenState extends State<AdminTransfersReportScreen> {
  late DateTimeRange _range = () {
    final now = DateTime.now();
    return DateTimeRange(start: DateTime(now.year, now.month, 1), end: DateTime(now.year, now.month, now.day));
  }();
  TransfersReport? _report;
  bool _loading = false;
  String? _progress;
  String? _error;
  bool _busyFile = false;

  Future<void> _pickRange() async {
    final now = DateTime.now();
    final picked = await showDateRangePicker(
      context: context,
      firstDate: DateTime(2026, 1, 1),
      lastDate: DateTime(now.year, now.month, now.day),
      initialDateRange: _range,
      helpText: 'اختر الفترة',
      saveText: 'تم',
    );
    if (picked == null || !mounted) return;
    setState(() {
      _range = picked;
      _report = null;
    });
    _load();
  }

  Future<void> _load() async {
    if (_loading) return;
    final from = DateTime(_range.start.year, _range.start.month, _range.start.day);
    final to = DateTime(_range.end.year, _range.end.month, _range.end.day);
    setState(() {
      _loading = true;
      _error = null;
      _progress = null;
    });
    try {
      final inRange = <Settlement>[];
      int? page = 1;
      for (var i = 0; page != null && i < _maxListPages; i++) {
        final res = await SettlementsService.list(page);
        DateTime? oldest;
        for (final s in res.settlements) {
          final day = riyadhDate(s.createdAt);
          if (day == null) continue;
          if (oldest == null || day.isBefore(oldest)) oldest = day;
          if (!day.isBefore(from) && !day.isAfter(to) && inRange.every((e) => e.id != s.id)) {
            inRange.add(s);
          }
        }
        // القائمة من الأحدث، فما قبل بداية الفترة يعني أن الباقي أقدم منها
        if (oldest != null && oldest.isBefore(from)) break;
        page = res.nextPage;
      }
      final rows = <TransferReportRow>[];
      for (var i = 0; i < inRange.length; i++) {
        if (mounted) setState(() => _progress = '${i + 1} / ${inRange.length}');
        final detail = await SettlementsService.show(inRange[i].id);
        rows.add(TransferReportRow.from(inRange[i], detail));
      }
      if (!mounted) return;
      setState(() => _report = TransfersReport(from: from, to: to, rows: rows));
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) {
        setState(() {
          _loading = false;
          _progress = null;
        });
      }
    }
  }

  Future<void> _file(Future<void> Function(TransfersReport r) action) async {
    final r = _report;
    if (r == null || _busyFile) return;
    setState(() => _busyFile = true);
    final messenger = ScaffoldMessenger.of(context);
    try {
      await action(r);
    } catch (e) {
      debugPrint('transfers-report-file: $e');
      messenger.showSnackBar(const SnackBar(
          content: Text('تعذّر تجهيز الملف، حاول مجدداً'), backgroundColor: AppColors.error));
    } finally {
      if (mounted) setState(() => _busyFile = false);
    }
  }

  Future<void> _savePdf(TransfersReport r) async {
    final bytes = await buildTransfersPdf(r, await loadPdfFonts());
    downloadFile(bytes, '${r.fileName}.pdf', pdfMime);
  }

  Future<void> _saveExcel(TransfersReport r) async =>
      downloadFile(buildTransfersExcel(r), '${r.fileName}.xlsx', xlsxMime);

  Future<void> _print(TransfersReport r) async {
    final bytes = await buildTransfersPdf(r, await loadPdfFonts());
    await Printing.layoutPdf(onLayout: (_) async => bytes, name: r.fileName);
  }

  @override
  Widget build(BuildContext context) {
    final f = DateFormat('yyyy/MM/dd', 'en');
    final r = _report;
    return Scaffold(
      appBar: AppBar(
        title: const Text('تقرير التحويلات'),
        leading: const AdminBackButton('/admin/finance?tab=transfers'),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(12, 12, 12, 32),
        children: [
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: _loading ? null : _pickRange,
                  icon: const Icon(Icons.date_range_outlined, size: 18),
                  label: Text('${f.format(_range.start)} - ${f.format(_range.end)}',
                      textDirection: TextDirection.ltr),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.purple,
                    side: BorderSide(color: AppColors.purple.withValues(alpha: 0.25)),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              FilledButton(
                onPressed: _loading ? null : _load,
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.purple,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                child: const Text('عرض'),
              ),
            ],
          ),
          const SizedBox(height: 12),
          if (_loading)
            Padding(
              padding: const EdgeInsets.only(top: 40),
              child: Column(children: [
                const LoadingWidget(),
                if (_progress != null)
                  Text(_progress!,
                      textDirection: TextDirection.ltr,
                      style: TextStyle(color: AppColors.textHint, fontSize: 12)),
              ]),
            )
          else if (_error != null)
            Padding(
              padding: const EdgeInsets.only(top: 40),
              child: EmptyState(message: _error!, icon: Icons.cloud_off_outlined),
            )
          else if (r != null && r.rows.isEmpty)
            const Padding(
              padding: EdgeInsets.only(top: 40),
              child: EmptyState(message: 'لا تحويلات في هذه الفترة', icon: Icons.account_balance_outlined),
            )
          else if (r != null) ...[
            _TotalsCard(report: r),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                _FileButton(
                    icon: Icons.picture_as_pdf_outlined,
                    label: 'حفظ PDF',
                    onPressed: _busyFile ? null : () => _file(_savePdf)),
                _FileButton(
                    icon: Icons.table_chart_outlined,
                    label: 'حفظ Excel',
                    onPressed: _busyFile ? null : () => _file(_saveExcel)),
                _FileButton(
                    icon: Icons.print_outlined,
                    label: 'طباعة',
                    onPressed: _busyFile ? null : () => _file(_print)),
              ],
            ),
            const SizedBox(height: 12),
            for (final row in r.rows.reversed) _RowCard(row: row, withOther: r.hasOther),
          ],
        ],
      ),
    );
  }
}

final _money = NumberFormat('#,##0.00', 'en');

class _Amount extends StatelessWidget {
  final double value;
  final double size;
  final FontWeight weight;
  const _Amount(this.value, {this.size = 13, this.weight = FontWeight.w600});

  @override
  Widget build(BuildContext context) => Text(_money.format(value),
      textDirection: TextDirection.ltr,
      style: TextStyle(color: AppColors.textPrimary, fontSize: size, fontWeight: weight));
}

class _Pair extends StatelessWidget {
  final String label;
  final Widget value;
  const _Pair(this.label, this.value);

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 2),
        child: Row(children: [
          Expanded(child: Text(label, style: TextStyle(color: AppColors.textSecondary, fontSize: 12.5))),
          value,
        ]),
      );
}

class _TotalsCard extends StatelessWidget {
  final TransfersReport report;
  const _TotalsCard({required this.report});

  @override
  Widget build(BuildContext context) {
    final r = report;
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
      decoration: BoxDecoration(
        color: AppColors.purple.withValues(alpha: 0.05),
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Expanded(
                child: Text('${r.rows.length} ${r.rows.length == 1 ? 'تحويل' : 'تحويلات'}',
                    style: TextStyle(
                        color: AppColors.textSecondary, fontSize: 13, fontWeight: FontWeight.w600)),
              ),
              _Amount(r.transferred, size: 22, weight: FontWeight.w800),
              const SizedBox(width: 6),
              Text(AppStrings.sar, style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
            ],
          ),
          const SizedBox(height: 8),
          _Pair('العمليات', Text('${r.operations}', style: TextStyle(color: AppColors.textPrimary, fontSize: 13))),
          _Pair('المبيعات', _Amount(r.sales)),
          _Pair('الاسترجاعات', _Amount(r.refunds)),
          _Pair('الرسوم', _Amount(r.fees)),
          if (r.hasOther) _Pair('أخرى', _Amount(r.other)),
        ],
      ),
    );
  }
}

class _RowCard extends StatelessWidget {
  final TransferReportRow row;
  final bool withOther;
  const _RowCard({required this.row, required this.withOther});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.black.withValues(alpha: 0.06)),
      ),
      child: Column(
        children: [
          Row(children: [
            Expanded(
              child: Text(
                [
                  TransfersReport.dateText(row.date),
                  if (row.reference != null) 'المرجع ${row.reference}',
                ].join(' · '),
                style: TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.w700, fontSize: 13.5),
              ),
            ),
            if (!row.matches) ...[
              const Tooltip(
                message: 'لا يطابق المحوَّل',
                child: Icon(Icons.error_outline, size: 16, color: AppColors.warning),
              ),
              const SizedBox(width: 6),
            ],
            _Amount(row.transferred, size: 14, weight: FontWeight.w800),
          ]),
          const SizedBox(height: 6),
          _Pair('العمليات', Text('${row.operations}', style: TextStyle(color: AppColors.textPrimary, fontSize: 13))),
          _Pair('المبيعات', _Amount(row.sales)),
          _Pair('الاسترجاعات', _Amount(row.refunds)),
          _Pair('الرسوم', _Amount(row.fees)),
          if (withOther && row.other != 0) _Pair('أخرى', _Amount(row.other)),
        ],
      ),
    );
  }
}

class _FileButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback? onPressed;
  const _FileButton({required this.icon, required this.label, required this.onPressed});

  @override
  Widget build(BuildContext context) => OutlinedButton.icon(
        onPressed: onPressed,
        icon: Icon(icon, size: 18),
        label: Text(label),
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.purple,
          side: BorderSide(color: AppColors.purple.withValues(alpha: 0.25)),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        ),
      );
}
