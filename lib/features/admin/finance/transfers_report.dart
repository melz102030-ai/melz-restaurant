import 'dart:typed_data';

import 'package:excel/excel.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:intl/intl.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;

import '../../../core/services/settlements_service.dart';

/// اليوم بتوقيت الرياض كما في لوحة التحويلات
DateTime? riyadhDate(DateTime? t) {
  if (t == null) return null;
  final r = t.toUtc().add(const Duration(hours: 3));
  return DateTime(r.year, r.month, r.day);
}

// بنود الرسوم في تفصيل التحويل من الخادم (settlements.js). كلها بالسالب
const _feeKeys = {'salesFees', 'refundFees', 'failedFees', 'otherFees', 'bankFee'};

/// سطر تحويل واحد في التقرير. الاسترجاعات والرسوم بالسالب كما في تفصيل التحويل
class TransferReportRow {
  final DateTime? date;
  final String? reference;
  final double transferred;
  final int operations;
  final double sales;
  final double refunds;
  final double fees;

  /// ما بقي من صافي التحويل خارج المبيعات والاسترجاعات والرسوم (اعتراضات وتسويات)
  final double other;
  final bool matches;

  const TransferReportRow({
    required this.date,
    required this.reference,
    required this.transferred,
    required this.operations,
    required this.sales,
    required this.refunds,
    required this.fees,
    required this.other,
    required this.matches,
  });

  factory TransferReportRow.from(Settlement s, SettlementDetail d) {
    double sum(bool Function(String key) test) =>
        d.rows.where((r) => test(r.key)).fold(0.0, (a, r) => a + r.total);
    final sales = sum((k) => k == 'sales');
    final refunds = sum((k) => k == 'refunds');
    final fees = sum(_feeKeys.contains);
    final ids = <String>{
      for (final r in d.rows)
        if (r.key == 'sales' || r.key == 'refunds')
          for (final i in r.items) i.paymentId ?? '${i.orderNumber}-${i.atText}',
    };
    return TransferReportRow(
      date: riyadhDate(d.settlement.createdAt ?? s.createdAt),
      reference: d.settlement.reference ?? s.reference,
      transferred: d.settlement.transferred ?? s.transferred ?? d.net,
      operations: s.count ?? d.settlement.count ?? ids.length,
      sales: _round(sales),
      refunds: _round(refunds),
      fees: _round(fees),
      other: _round(d.net - sales - refunds - fees),
      matches: d.matches,
    );
  }
}

double _round(double v) {
  final r = (v * 100).roundToDouble() / 100;
  return r == 0 ? 0 : r;
}

class TransfersReport {
  final DateTime from;
  final DateTime to;

  /// الأقدم أولاً
  final List<TransferReportRow> rows;

  TransfersReport({required this.from, required this.to, required List<TransferReportRow> rows})
      : rows = [...rows]..sort((a, b) => (a.date ?? DateTime(0)).compareTo(b.date ?? DateTime(0)));

  double _sum(double Function(TransferReportRow r) f) => _round(rows.fold(0.0, (a, r) => a + f(r)));

  double get transferred => _sum((r) => r.transferred);
  int get operations => rows.fold(0, (a, r) => a + r.operations);
  double get sales => _sum((r) => r.sales);
  double get refunds => _sum((r) => r.refunds);
  double get fees => _sum((r) => r.fees);
  double get other => _sum((r) => r.other);
  bool get hasOther => rows.any((r) => r.other != 0);
  bool get allMatch => rows.every((r) => r.matches);

  String get rangeText => '${dateText(from)} - ${dateText(to)}';

  String get fileName => 'تقرير_التحويلات_${_ymd(from, '-')}_${_ymd(to, '-')}';

  static String dateText(DateTime? d) => d == null ? '-' : _ymd(d, '/');

  /// رؤوس الأعمدة بترتيبها المنطقي (الأول يمين الصفحة)
  List<String> get headers => [
        'التاريخ',
        'المرجع',
        'العمليات',
        'المبيعات',
        'الاسترجاعات',
        'الرسوم',
        if (hasOther) 'أخرى',
        'المحوَّل',
      ];

  List<List<Object>> get cells => [
        for (final r in rows)
          [
            dateText(r.date),
            r.reference ?? '-',
            r.operations,
            r.sales,
            r.refunds,
            r.fees,
            if (hasOther) r.other,
            r.transferred,
          ],
      ];

  List<Object> get totalsRow => [
        'الإجمالي',
        '${rows.length}',
        operations,
        sales,
        refunds,
        fees,
        if (hasOther) other,
        transferred,
      ];
}

String _two(int n) => n.toString().padLeft(2, '0');
String _ymd(DateTime d, String sep) => '${d.year}$sep${_two(d.month)}$sep${_two(d.day)}';

final _money = NumberFormat('#,##0.00', 'en');
String _cellText(Object v) => v is double ? _money.format(v) : '$v';

/// ملف Excel: صف الرؤوس، ثم تحويل في كل صف، ثم الإجمالي
Uint8List buildTransfersExcel(TransfersReport r) {
  final excel = Excel.createExcel();
  const name = 'التحويلات';
  excel.rename(excel.getDefaultSheet() ?? 'Sheet1', name);
  final sheet = excel[name];
  sheet.isRTL = true;
  CellValue cell(Object v) => switch (v) {
        final double d => DoubleCellValue(d),
        final int i => IntCellValue(i),
        _ => TextCellValue('$v'),
      };
  sheet.appendRow([TextCellValue('تقرير التحويلات'), TextCellValue(r.rangeText)]);
  sheet.appendRow([for (final h in r.headers) TextCellValue(h)]);
  for (final row in r.cells) {
    sheet.appendRow([for (final v in row) cell(v)]);
  }
  sheet.appendRow([for (final v in r.totalsRow) cell(v)]);
  return Uint8List.fromList(excel.encode()!);
}

typedef PdfFonts = ({pw.Font regular, pw.Font bold});

/// خط عربي مضمَّن في التطبيق (Tajawal، رخصة OFL في assets/fonts)
Future<PdfFonts> loadPdfFonts() async => (
      regular: pw.Font.ttf(await rootBundle.load('assets/fonts/Tajawal-Regular.ttf')),
      bold: pw.Font.ttf(await rootBundle.load('assets/fonts/Tajawal-Bold.ttf')),
    );

/// ملف PDF من اليمين لليسار. الأعمدة تُعكس يدوياً لأن جدول pdf يرسم من اليسار
Future<Uint8List> buildTransfersPdf(TransfersReport r, PdfFonts fonts, {DateTime? now}) {
  final doc = pw.Document(
    theme: pw.ThemeData.withFont(base: fonts.regular, bold: fonts.bold),
  );
  const line = PdfColor.fromInt(0xFFE8E0D0);
  const soft = PdfColor.fromInt(0xFFF8F4EC);
  const ink = PdfColor.fromInt(0xFF1A0030);
  const hint = PdfColor.fromInt(0xFF5B4A75);

  pw.Widget cell(Object v, {bool bold = false, bool header = false}) => pw.Padding(
        padding: const pw.EdgeInsets.symmetric(horizontal: 6, vertical: 5),
        child: pw.Text(
          _cellText(v),
          textDirection: v is String ? pw.TextDirection.rtl : pw.TextDirection.ltr,
          textAlign: pw.TextAlign.center,
          style: pw.TextStyle(
            fontSize: header ? 9.5 : 9,
            fontWeight: bold || header ? pw.FontWeight.bold : pw.FontWeight.normal,
            color: header ? hint : ink,
          ),
        ),
      );

  pw.TableRow row(List<Object> values, {bool bold = false, bool header = false, PdfColor? color}) =>
      pw.TableRow(
        decoration: color == null ? null : pw.BoxDecoration(color: color),
        children: [for (final v in values.reversed) cell(v, bold: bold, header: header)],
      );

  doc.addPage(
    pw.MultiPage(
      pageFormat: PdfPageFormat.a4.landscape,
      textDirection: pw.TextDirection.rtl,
      margin: const pw.EdgeInsets.all(28),
      build: (_) => [
        pw.Row(
          crossAxisAlignment: pw.CrossAxisAlignment.end,
          children: [
            pw.Expanded(
              child: pw.Text('تقرير التحويلات',
                  style: pw.TextStyle(fontSize: 18, fontWeight: pw.FontWeight.bold, color: ink)),
            ),
            pw.Text(r.rangeText,
                textDirection: pw.TextDirection.ltr,
                style: const pw.TextStyle(fontSize: 11, color: hint)),
          ],
        ),
        pw.SizedBox(height: 14),
        pw.Table(
          border: const pw.TableBorder(
            horizontalInside: pw.BorderSide(color: line, width: 0.5),
            bottom: pw.BorderSide(color: line, width: 0.5),
          ),
          children: [
            row(r.headers, header: true, color: soft),
            for (final c in r.cells) row(c),
            row(r.totalsRow, bold: true, color: soft),
          ],
        ),
        pw.SizedBox(height: 10),
        pw.Text(
          () {
            final t = now ?? DateTime.now();
            return '${_ymd(t, '/')} ${_two(t.hour)}:${_two(t.minute)}';
          }(),
          textDirection: pw.TextDirection.ltr,
          style: const pw.TextStyle(fontSize: 8, color: hint),
        ),
      ],
    ),
  );
  return doc.save();
}
