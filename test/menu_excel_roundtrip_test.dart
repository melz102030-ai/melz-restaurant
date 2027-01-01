import 'dart:typed_data';

import 'package:excel/excel.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/core/models/category_model.dart';
import 'package:melz_restaurant/core/models/menu_item_model.dart';
import 'package:melz_restaurant/core/models/option_group_model.dart';
import 'package:melz_restaurant/core/services/menu_excel_format.dart';

void main() {
  const cats = [
    CategoryModel(id: 'c2', name: 'مشروبات', sortOrder: 2, isActive: true),
    CategoryModel(id: 'c1', name: 'برجر', sortOrder: 1, isActive: true),
  ];
  const size = OptionGroup(
    id: 'g1',
    name: 'الحجم',
    type: OptionGroupType.single,
    required: true,
    kind: OptionGroupKind.size,
    options: [
      ItemOption(id: 'o1', name: 'سنجل', priceAdjustment: 18),
      ItemOption(id: 'o2', name: 'دبل', priceAdjustment: 25.5, isAvailable: false),
    ],
  );
  const extras = OptionGroup(
    id: 'g2',
    name: 'إضافات',
    type: OptionGroupType.multiple,
    required: false,
    allowQuantity: true,
    options: [ItemOption(id: 'o3', name: 'جبن', priceAdjustment: 2)],
  );
  const items = [
    MenuItemModel(
      id: 'i3',
      name: 'كولا',
      description: '',
      categoryId: 'c2',
      categoryName: 'مشروبات',
      price: 5,
      sortOrder: 0,
      isAvailable: false,
    ),
    MenuItemModel(
      id: 'i2',
      name: 'برجر دجاج',
      description: 'دجاج مقرمش، خس',
      categoryId: 'c1',
      categoryName: 'برجر',
      price: 22.75,
      sortOrder: 2,
      discountPercent: 10,
      tags: ['حار'],
      allergens: ['gluten'],
      calories: 540,
      suggestedItemIds: ['i3'],
      imageUrl: 'https://example.com/a.png',
    ),
    MenuItemModel(
      id: 'i1',
      name: 'برجر لحم',
      description: 'لحم بقري',
      categoryId: 'c1',
      categoryName: 'برجر',
      price: 0,
      sortOrder: 1,
      optionGroups: [size, extras],
    ),
  ];

  test('التصدير ثم قراءة الاستيراد يعطي الأصناف نفسها بترتيب الفئات والأصناف', () {
    final bytes = buildMenuExport(cats, items);
    final parsed = parseMenuSheet(bytes);
    expect(parsed.errors, isEmpty);
    expect(
      [for (final r in parsed.rows) (r.category, r.name, r.description, r.price)],
      [
        ('برجر', 'برجر لحم', 'لحم بقري', 0.0),
        ('برجر', 'برجر دجاج', 'دجاج مقرمش، خس', 22.75),
        ('مشروبات', 'كولا', '', 5.0),
      ],
    );
  });

  test('الأعمدة الإضافية بعد أعمدة الاستيراد، وفيها الخيارات والتوفر والمعرّف', () {
    final sheet = Excel.decodeBytes(buildMenuExport(cats, items)).tables[menuSheetName]!;
    final header = [for (final c in sheet.rows.first) c?.value.toString()];
    expect(header.take(4), menuImportHeaders);
    expect(header.length, menuImportHeaders.length + menuExportExtraHeaders.length);

    String cell(int row, String name) => sheet.rows[row][header.indexOf(name)]?.value?.toString() ?? '';
    expect(cell(1, 'الأحجام أو الأصناف'), 'الحجم (حجم، إجباري): سنجل 18، دبل 25.50 موقوف');
    expect(cell(1, 'الخيارات والإضافات'), 'إضافات (اختيار متعدد، بالعدد): جبن 2');
    expect(cell(2, 'يُطلب معه'), 'كولا');
    expect(double.parse(cell(2, 'الخصم %')), 10);
    expect(cell(2, 'رابط الصورة'), 'https://example.com/a.png');
    expect(cell(3, 'متوفر'), 'لا');
    expect(cell(3, 'معرّف الصنف'), 'i3');
  });

  test('صف بسعر غير صحيح خطأ برقمه، والصف بلا اسم يُتخطى', () {
    final excel = Excel.createExcel();
    final sheet = excel[excel.getDefaultSheet()!];
    sheet.appendRow([for (final h in menuImportHeaders) TextCellValue(h)]);
    sheet.appendRow([TextCellValue('برجر'), TextCellValue('زنجر'), TextCellValue(''), TextCellValue('٢٥')]);
    sheet.appendRow([TextCellValue('برجر'), TextCellValue(''), TextCellValue(''), TextCellValue('9')]);
    sheet.appendRow([TextCellValue('برجر'), TextCellValue('لحم'), TextCellValue(''), TextCellValue('abc')]);
    final parsed = parseMenuSheet(Uint8List.fromList(excel.encode()!));
    expect([for (final r in parsed.rows) (r.name, r.price)], [('زنجر', 25.0)]);
    expect(parsed.errors, ['صف 4: سعر غير صحيح "abc"']);
  });
}
