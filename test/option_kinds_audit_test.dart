// فحص 2026-12-30 المستقل لنوع مجموعة الخيارات: النفاد، والسعر الأدنى، والعرض المختصر
import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/core/models/menu_item_model.dart';
import 'package:melz_restaurant/core/models/option_group_model.dart';
import 'package:melz_restaurant/core/models/order_model.dart';

OptionGroup _size({bool allOff = false}) => OptionGroup(
      id: 'sz',
      name: 'حجم البرجر',
      type: OptionGroupType.single,
      required: true,
      kind: OptionGroupKind.size,
      options: [
        ItemOption(id: 's', name: 'سنجل', priceAdjustment: 7, isAvailable: !allOff),
        ItemOption(id: 'd', name: 'دبل', priceAdjustment: 12, isAvailable: !allOff),
      ],
    );

const _type = OptionGroup(
  id: 'type',
  name: 'النوع',
  type: OptionGroupType.single,
  required: true,
  options: [ItemOption(id: 'c', name: 'برجر دجاج')],
);

const _extras = OptionGroup(
  id: 'add',
  name: 'الإضافات',
  type: OptionGroupType.multiple,
  required: false,
  allowQuantity: true,
  options: [ItemOption(id: 'cheese', name: 'جبنة', priceAdjustment: 2)],
);

MenuItemModel _item({
  List<OptionGroup> groups = const [],
  double price = 7,
  bool exclude = true,
}) =>
    MenuItemModel(
      id: 'b',
      name: 'برجر',
      description: '',
      categoryId: 'c',
      categoryName: 'c',
      price: price,
      excludeBasePrice: exclude,
      optionGroups: groups,
    );

void main() {
  test('توقف كل الأحجام: الصنف نافد لا «من 0»', () {
    expect(_item(groups: [_size()]).orderable, isTrue);
    final off = _item(groups: [_size(allOff: true)]);
    expect(off.orderable, isFalse);
    expect(off.isAvailable, isTrue);
  });

  test('السعر الأدنى: حذف مجموعة الحجم من برجر سعره منها يجعله صفراً', () {
    expect(_item(groups: [_size(), _extras]).minimumUnitPrice, 7);
    expect(_item(groups: [_extras]).minimumUnitPrice, 0);
    // صنف عادي بسعر أساسي صفر ومجموعة إجبارية بأسعار كاملة (رجوع من «حجم» إلى «عادية»)
    final reverted = _item(
      exclude: false,
      price: 0,
      groups: [
        OptionGroup(
          id: 'sz',
          name: 'حجم',
          type: OptionGroupType.single,
          required: true,
          options: const [ItemOption(id: 's', name: 'سنجل', priceAdjustment: 10)],
        ),
      ],
    );
    expect(reverted.minimumUnitPrice, 10);
    expect(_item(exclude: false, price: 16).minimumUnitPrice, 16);
  });

  test('الاختيار الواحد بلا رقم في السلة، والمتعدد بعدد', () {
    final item = _item(groups: [_type, _size(), _extras]);
    expect(item.showsOptionCount(_type), isFalse);
    expect(item.showsOptionCount(_size()), isFalse);
    expect(item.showsOptionCount(_extras), isTrue);
  });

  test('العرض المختصر: الحجم بين قوسين، والأصناف بلا عدد مجمّع، والقديم كما كان', () {
    const sized = OrderItem(
      menuItemId: 'b',
      name: 'برجر لحم',
      price: 7,
      quantity: 2,
      selectedOptions: [
        OrderItemOption(groupName: 'حجم', selectedNames: ['سنجل'], extra: 14, isSingle: true, kind: 'size'),
        OrderItemOption(groupName: 'خيارات', selectedNames: ['×2 بدون خس'], extra: 0),
      ],
    );
    expect(sized.rowTitle, 'برجر لحم (سنجل)');
    expect(sized.compactLine, 'برجر لحم (سنجل) ×2');
    expect(sized.countsByUnits, isFalse);

    const units = OrderItem(
      menuItemId: 's',
      name: 'صوصات',
      price: 3,
      quantity: 1,
      displayQuantity: 3,
      selectedOptions: [
        OrderItemOption(groupName: 'الصوص', selectedNames: ['×2 صوص ثوم', '×1 صوص حراق'], extra: 3, kind: 'units'),
      ],
    );
    expect(units.countsByUnits, isTrue);
    expect(units.rowTitle, 'صوصات (×2 صوص ثوم، ×1 صوص حراق)');
    expect(units.compactLine, 'صوصات (×2 صوص ثوم، ×1 صوص حراق)');

    const old = OrderItem(menuItemId: 'x', name: 'صوصات', price: 8, quantity: 1, displayQuantity: 8);
    expect(old.rowTitle, 'صوصات');
    expect(old.compactLine, 'صوصات ×8');
  });
}
