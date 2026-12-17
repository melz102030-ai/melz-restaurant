import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/core/models/combo_model.dart';
import 'package:melz_restaurant/core/models/menu_item_model.dart';
import 'package:melz_restaurant/core/models/order_model.dart';
import 'package:melz_restaurant/core/providers/combo_cart_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

// PAY-016: الوجبة في السلة كانت تضيع بالعودة من صفحة الدفع إن لم تكتمل الدفعة
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  MenuItemModel item(String id, {bool available = true}) => MenuItemModel(
      id: id, name: id, description: '', categoryId: 'c', categoryName: 'ق', price: 10, isAvailable: available);
  ComboModel combo({double price = 30, List<String> options = const ['cola', 'juice']}) => ComboModel(
      id: 'c1', name: 'وجبة', price: price, items: const [ComboItemRef(itemId: 'burger')], optionItemIds: options);
  ComboCartEntry entry() => ComboCartEntry(combo: combo(), quantity: 2, subSelections: [
        ComboSubSelection(item: item('burger')),
        ComboSubSelection(item: item('cola')),
      ]);
  Future<void> settle() => Future<void>.delayed(const Duration(milliseconds: 50));
  // ignore: invalid_use_of_protected_member
  List<ComboCartEntry> of(ComboCartNotifier n) => n.state;

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await SharedPreferences.getInstance();
  });

  test('بعد إعادة فتح الموقع تعود الوجبة بكميتها وخيارها وما يُرسل للخادم', () async {
    ComboCartNotifier().add(entry());
    await settle();
    final back = ComboCartNotifier();
    await settle();
    expect(of(back).single.toOrderRequest(), entry().toOrderRequest());
    expect(of(back).single.total, 60);
    expect(of(back).single.cartKey, entry().cartKey);
  });

  test('التفريغ بعد الدفع لا تعكسه الاستعادة', () async {
    ComboCartNotifier().add(entry());
    await settle();
    final back = ComboCartNotifier()..clear();
    await settle();
    expect(of(back), isEmpty);
    final later = ComboCartNotifier();
    await settle();
    expect(of(later), isEmpty);
  });

  test('المحفوظة تُطابق القائمة الحية: السعر يُحدَّث، وما توقف يُحذف باسمه', () async {
    final menu = [item('burger'), item('cola'), item('juice')];
    final cart = ComboCartNotifier()..add(entry());
    var r = cart.syncWithMenu([combo()], menu);
    expect(r.removedNames, isEmpty);
    expect(r.pricesChanged, isFalse);
    r = cart.syncWithMenu([combo(price: 35)], menu);
    expect(r.pricesChanged, isTrue);
    expect(of(cart).single.total, 70);

    for (final (combos, items) in [
      (<ComboModel>[], menu),
      ([combo()], [item('burger', available: false), item('cola')]),
      ([combo()], [item('burger'), item('cola', available: false), item('juice')]),
      ([combo(options: const ['juice'])], menu),
    ]) {
      final c = ComboCartNotifier()..add(entry());
      expect(c.syncWithMenu(combos, items).removedNames, ['وجبة']);
      expect(of(c), isEmpty);
    }
  });

  test('المبلغ المسترجع يظهر للعميل ما دام طلبه مفتوحاً، وللدفع الإلكتروني فقط', () {
    OrderModel order(Map<String, dynamic> over) => OrderModel.fromMap(
        {'paymentMethod': 'mada', 'paymentStatus': 'refunded', 'status': 'pending', 'items': [], ...over}, 'o');
    expect(order({}).isRefundedOpen, isTrue);
    for (final over in [
      {'paymentStatus': 'paid'}, {'paymentMethod': 'cash'}, {'status': 'cancelled'}, {'status': 'delivered'},
    ]) {
      expect(order(over).isRefundedOpen, isFalse, reason: '$over');
    }
  });
}
