// ignore_for_file: avoid_web_libraries_in_flutter
import 'dart:typed_data';
import 'dart:html' as html;
import 'package:excel/excel.dart';
import '../models/category_model.dart';
import '../models/menu_item_model.dart';
import 'menu_excel_format.dart';
import 'menu_service.dart';

class ExcelImportService {
  static void downloadTemplate() {
    final excel = Excel.createExcel();
    excel.delete('Sheet1');
    final sheet = excel[menuSheetName];

    sheet.appendRow([for (final h in menuImportHeaders) TextCellValue(h)]);
    sheet.appendRow([
      TextCellValue('برجر'),
      TextCellValue('برجر زنجر'),
      TextCellValue('دجاج زنجر مقرمش'),
      DoubleCellValue(25.0),
    ]);
    sheet.appendRow([
      TextCellValue('برجر'),
      TextCellValue('برجر لحم'),
      TextCellValue(''),
      DoubleCellValue(30.0),
    ]);
    sheet.appendRow([
      TextCellValue('ساندوتش'),
      TextCellValue('ساندوتش دجاج مشوي'),
      TextCellValue('دجاج مشوي بالتوابل'),
      DoubleCellValue(20.0),
    ]);

    _download(Uint8List.fromList(excel.encode()!), 'قالب_القائمة.xlsx');
  }

  /// كل الأصناف بصيغة الاستيراد نفسها (menu_excel_format.dart)
  static void downloadMenu(List<CategoryModel> categories, List<MenuItemModel> items) {
    final now = DateTime.now();
    final day = '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
    _download(buildMenuExport(categories, items), 'القائمة_$day.xlsx');
  }

  static void _download(Uint8List bytes, String name) {
    final blob = html.Blob(
      [bytes],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    final url = html.Url.createObjectUrlFromBlob(blob);
    html.AnchorElement(href: url)
      ..setAttribute('download', name)
      ..click();
    html.Url.revokeObjectUrl(url);
  }

  static Future<ImportResult> importFromBytes(Uint8List bytes) async {
    final parsed = parseMenuSheet(bytes);

    final existingCats = await MenuService.streamCategories().first;
    final catMap = <String, String>{};
    int catSortOrder = existingCats.length;
    for (final cat in existingCats) {
      catMap[cat.name.trim()] = cat.id;
    }

    int itemsAdded = 0;
    int catsAdded = 0;
    final errors = [...parsed.errors];

    for (final r in parsed.rows) {
      final catName = r.category;
      if (!catMap.containsKey(catName)) {
        final newId = await MenuService.addCategory(CategoryModel(
          id: '',
          name: catName,
          icon: null,
          sortOrder: catSortOrder++,
          isActive: true,
        ));
        catMap[catName] = newId;
        catsAdded++;
      }

      await MenuService.addMenuItem(MenuItemModel(
        id: '',
        name: r.name,
        description: r.description,
        categoryId: catMap[catName]!,
        categoryName: catName,
        price: r.price,
        isAvailable: true,
        sortOrder: r.row,
      ));
      itemsAdded++;
    }

    return ImportResult(itemsAdded: itemsAdded, catsAdded: catsAdded, errors: errors);
  }
}

class ImportResult {
  final int itemsAdded;
  final int catsAdded;
  final List<String> errors;
  const ImportResult({required this.itemsAdded, required this.catsAdded, required this.errors});
}
