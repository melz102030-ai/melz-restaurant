// ignore_for_file: implementation_imports
import 'dart:io';
import 'dart:typed_data';

import 'package:excel/excel.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/core/services/settlements_service.dart';
import 'package:melz_restaurant/features/admin/finance/transfers_report.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/src/pdf/font/arabic.dart' as arabic;
import 'package:pdf/widgets.dart' as pw;

SettlementItem _i(String id) => SettlementItem(paymentId: id, amount: 0, fee: 0, flagged: false);

SettlementDetail _detail(Settlement s, List<SettlementRow> rows, double net, {bool matches = true}) =>
    SettlementDetail(
      settlement: s,
      rows: rows,
      net: net,
      matches: matches,
      complete: true,
      difference: 0,
      csv: '',
    );

void main() {
  // 21:30 بتوقيت UTC يوم 1 = يوم 2 بتوقيت الرياض
  final s1 = Settlement(id: 'a', createdAt: DateTime.utc(2026, 12, 1, 21, 30), transferred: 180.5, reference: 'R1', count: 3);
  final s2 = Settlement(id: 'b', createdAt: DateTime.utc(2026, 12, 10, 9), transferred: 93.1);

  final d1 = _detail(s1, [
    SettlementRow('sales', 'مبيعات ناجحة', 200, [_i('p1'), _i('p2')]),
    SettlementRow('refunds', 'استرجاعات', -10, [_i('p3')]),
    SettlementRow('salesFees', 'رسوم', -5.5, const []),
    SettlementRow('refundFees', 'رسوم', -1, const []),
    SettlementRow('bankFee', 'رسوم التحويل البنكي', -3, const []),
  ], 180.5);
  final d2 = _detail(s2, [
    SettlementRow('sales', 'مبيعات ناجحة', 100, [_i('p4'), _i('p5')]),
    SettlementRow('salesFees', 'رسوم', -2.9, const []),
    SettlementRow('chargebacks', 'اعتراضات', -4, [_i('p6')]),
  ], 93.1, matches: false);

  TransfersReport report() => TransfersReport(
        from: DateTime(2026, 12, 1),
        to: DateTime(2026, 12, 31),
        rows: [TransferReportRow.from(s2, d2), TransferReportRow.from(s1, d1)],
      );

  test('سطر التحويل: المبيعات والاسترجاعات والرسوم مع رسوم البنك، والباقي «أخرى»', () {
    final r1 = TransferReportRow.from(s1, d1);
    expect(r1.date, DateTime(2026, 12, 2));
    expect(r1.operations, 3);
    expect(r1.sales, 200);
    expect(r1.refunds, -10);
    expect(r1.fees, -9.5);
    expect(r1.other, 0);
    expect(r1.transferred, 180.5);

    final r2 = TransferReportRow.from(s2, d2);
    // بلا عدد من ميسر: العمليات من أسطر المبيعات والاسترجاعات
    expect(r2.operations, 2);
    expect(r2.fees, -2.9);
    expect(r2.other, -4);
    expect(r2.matches, isFalse);
  });

  test('إجمالي التقرير والترتيب من الأقدم', () {
    final r = report();
    expect(r.rows.first.reference, 'R1');
    expect(r.transferred, 273.6);
    expect(r.operations, 5);
    expect(r.sales, 300);
    expect(r.refunds, -10);
    expect(r.fees, -12.4);
    expect(r.other, -4);
    expect(r.hasOther, isTrue);
    expect(r.allMatch, isFalse);
    expect(r.headers.length, r.totalsRow.length);
    expect(r.cells.every((c) => c.length == r.headers.length), isTrue);
  });

  test('ملف Excel يُقرأ بأرقامه', () {
    final bytes = buildTransfersExcel(report());
    final sheet = Excel.decodeBytes(bytes).tables['التحويلات']!;
    expect(sheet.rows[1].first?.value.toString(), 'التاريخ');
    expect(sheet.rows[2].first?.value.toString(), '2026/12/02');
    final last = sheet.rows.last;
    expect(last.first?.value.toString(), 'الإجمالي');
    expect((last.last?.value as DoubleCellValue).value, 273.6);
  });

  test('ملف PDF يُبنى بالخط العربي، وكل حروف التقرير بأشكالها موجودة في الخط', () async {
    final regular = File('assets/fonts/Tajawal-Regular.ttf').readAsBytesSync();
    final bold = File('assets/fonts/Tajawal-Bold.ttf').readAsBytesSync();
    final r = report();
    final texts = [
      'تقرير التحويلات',
      ...r.headers,
      for (final c in [...r.cells, r.totalsRow]) ...c.whereType<String>(),
      r.rangeText,
      '0123456789.,-/:',
    ];
    for (final bytes in [regular, bold]) {
      final glyphs = TtfParser(ByteData.sublistView(bytes)).charToGlyphIndexMap;
      for (final t in texts) {
        final shaped = arabic.convert(t);
        final missing = shaped.runes.where((c) => c != 0x20 && !glyphs.containsKey(c)).toList();
        expect(missing, isEmpty, reason: 'حروف بلا شكل في الخط: "$t"');
      }
    }

    final pdf = await buildTransfersPdf(
      r,
      (
        regular: pw.Font.ttf(ByteData.sublistView(regular)),
        bold: pw.Font.ttf(ByteData.sublistView(bold)),
      ),
      now: DateTime(2027, 1, 1),
    );
    expect(String.fromCharCodes(pdf.take(5)), '%PDF-');
    expect(pdf.length, greaterThan(2000));
  });
}
