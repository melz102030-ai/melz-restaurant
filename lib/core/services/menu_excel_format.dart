import 'dart:typed_data';

import 'package:excel/excel.dart';

import '../../shared/utils/format_utils.dart';
import '../models/category_model.dart';
import '../models/menu_item_model.dart';
import '../models/option_group_model.dart';

/// صيغة ملف القائمة في Excel: يقرؤها الاستيراد (excel_import_service.dart) ويكتبها
/// التصدير. أول أربعة أعمدة هي ما يقرؤه الاستيراد، وما بعدها للمراجعة ولا يقرؤه
const menuSheetName = 'القائمة';

const menuImportHeaders = ['الفئة *', 'اسم الصنف *', 'الوصف', 'السعر *'];

const menuExportExtraHeaders = [
  'متوفر',
  'الخصم %',
  'السعر بعد الخصم',
  'الأحجام أو الأصناف',
  'الخيارات والإضافات',
  'لا يُحتسب السعر الأساسي',
  'إخفاء السعر',
  'الأكثر مبيعاً',
  'جديد',
  'الوسوم',
  'السعرات',
  'مسببات الحساسية',
  'إظهار السعرات والحساسية',
  'يُطلب معه',
  'رابط الصورة',
  'خلفية الصورة الشفافة',
  'مقياس الصورة',
  'إزاحة الصورة أفقياً',
  'إزاحة الصورة عمودياً',
  'ترتيب الفئة',
  'ترتيب الصنف',
  'الفئة ظاهرة',
  'معرّف الصنف',
];

/// صف مقروء من الملف، قبل أي كتابة في القائمة
typedef MenuSheetRow = ({int row, String category, String name, String description, double price});

/// قراءة الملف كما يقرؤه الاستيراد: الصف الأول رؤوس، والصف الفارغ أو بلا فئة أو اسم يُتخطى،
/// والسعر غير الصحيح خطأ بالصف
({List<MenuSheetRow> rows, List<String> errors}) parseMenuSheet(Uint8List bytes) {
  final excel = Excel.decodeBytes(bytes);
  final sheet = excel.sheets.values.first;
  final rows = <MenuSheetRow>[];
  final errors = <String>[];

  for (int i = 1; i < sheet.maxRows; i++) {
    final row = sheet.row(i);
    if (row.every((c) => c?.value == null)) continue;

    String at(int c) => c < row.length ? row[c]?.value?.toString().trim() ?? '' : '';
    final catName = at(0);
    final itemName = at(1);
    final desc = at(2);
    final priceRaw = at(3);

    if (catName.isEmpty || itemName.isEmpty) continue;

    final price = parseAmount(priceRaw);
    if (price == null) {
      errors.add('صف ${i + 1}: سعر غير صحيح "$priceRaw"');
      continue;
    }
    rows.add((row: i, category: catName, name: itemName, description: desc, price: price));
  }
  return (rows: rows, errors: errors);
}

String _num(double v) => v == v.roundToDouble() ? v.toStringAsFixed(0) : v.toStringAsFixed(2);

String _optionText(ItemOption o) => [
      o.name,
      if (o.priceAdjustment != 0) _num(o.priceAdjustment),
      if (!o.isAvailable) 'موقوف',
    ].join(' ');

String _groupText(OptionGroup g) {
  final flags = [
    switch (g.kind) {
      OptionGroupKind.size => 'حجم',
      OptionGroupKind.units => 'أصناف',
      OptionGroupKind.normal => g.type == OptionGroupType.single ? 'اختيار واحد' : 'اختيار متعدد',
    },
    if (g.required) 'إجباري',
    if (g.allowQuantity) 'بالعدد',
    if (g.kitchenControl) 'يوقفه المطبخ',
  ];
  return '${g.name} (${flags.join('، ')}): ${g.options.map(_optionText).join('، ')}';
}

String _yes(bool v) => v ? 'نعم' : 'لا';

/// كل أصناف القائمة بالفئة ثم الترتيب، صف لكل صنف
Uint8List buildMenuExport(List<CategoryModel> categories, List<MenuItemModel> items) {
  final cats = [...categories]..sort((a, b) => a.sortOrder.compareTo(b.sortOrder));
  final catIndex = {for (var i = 0; i < cats.length; i++) cats[i].id: i};
  final catById = {for (final c in cats) c.id: c};
  final sorted = [...items]
    ..sort((a, b) {
      final ca = catIndex[a.categoryId] ?? cats.length;
      final cb = catIndex[b.categoryId] ?? cats.length;
      return ca != cb ? ca.compareTo(cb) : a.sortOrder.compareTo(b.sortOrder);
    });
  final nameById = {for (final i in items) i.id: i.name};

  final excel = Excel.createExcel();
  excel.rename(excel.getDefaultSheet() ?? 'Sheet1', menuSheetName);
  final sheet = excel[menuSheetName];
  sheet.isRTL = true;
  sheet.appendRow([for (final h in [...menuImportHeaders, ...menuExportExtraHeaders]) TextCellValue(h)]);

  for (final item in sorted) {
    final cat = catById[item.categoryId];
    final priceGroup = item.priceGroup;
    final otherGroups = item.optionGroups.where((g) => !identical(g, priceGroup));
    sheet.appendRow([
      TextCellValue(cat?.name ?? item.categoryName),
      TextCellValue(item.name),
      TextCellValue(item.description),
      DoubleCellValue(item.price),
      TextCellValue(_yes(item.isAvailable)),
      item.discountPercent == null ? TextCellValue('') : DoubleCellValue(item.discountPercent!),
      DoubleCellValue(item.finalPrice),
      TextCellValue(priceGroup == null ? '' : _groupText(priceGroup)),
      TextCellValue(otherGroups.map(_groupText).join('\n')),
      TextCellValue(_yes(item.excludeBasePrice)),
      TextCellValue(_yes(item.hidePrice)),
      TextCellValue(_yes(item.isBestSeller)),
      TextCellValue(_yes(item.isNew)),
      TextCellValue(item.tags.join('، ')),
      item.calories == null ? TextCellValue('') : IntCellValue(item.calories!),
      TextCellValue(item.allergens.map((a) => kAllergens[a] ?? a).join('، ')),
      TextCellValue(_yes(item.showNutritionInfo)),
      TextCellValue(item.suggestedItemIds.map((id) => nameById[id] ?? id).join('، ')),
      TextCellValue(item.imageUrl ?? ''),
      TextCellValue(_yes(item.useTransparentBg)),
      DoubleCellValue(item.imageScale),
      DoubleCellValue(item.imageOffsetX),
      DoubleCellValue(item.imageOffsetY),
      IntCellValue(cat?.sortOrder ?? 0),
      IntCellValue(item.sortOrder),
      TextCellValue(_yes(cat?.isActive ?? true)),
      TextCellValue(item.id),
    ]);
  }
  return Uint8List.fromList(excel.encode()!);
}
