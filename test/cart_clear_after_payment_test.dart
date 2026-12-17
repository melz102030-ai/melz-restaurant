import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/core/models/menu_item_model.dart';
import 'package:melz_restaurant/core/providers/cart_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

// العائد من صفحة الدفع يفتح الموقع من جديد: clear() يأتي قبل انتهاء استعادة السلة المحفوظة
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  const item = MenuItemModel(id: 'm1', name: 'شاورما', description: '', categoryId: 'c', categoryName: 'ساندويتش', price: 35);
  Future<void> settle() => Future<void>.delayed(const Duration(milliseconds: 50));

  Future<String> savedCart() async {
    SharedPreferences.setMockInitialValues({});
    CartNotifier().addItem(item);
    await settle();
    return (await SharedPreferences.getInstance()).getString('saved_cart_v1')!;
  }

  test('التفريغ بعد الدفع لا تعكسه الاستعادة، لا في الشاشة ولا في الجهاز', () async {
    final saved = await savedCart();
    expect(jsonDecode(saved), hasLength(1));
    SharedPreferences.setMockInitialValues({'saved_cart_v1': saved});
    // كما في التطبيق: التخزين مفتوح قبل السلة (الثيم والدخول يقرآنه عند البدء). بدونه لا يظهر الخطأ
    await SharedPreferences.getInstance();

    final cart = CartNotifier()..clear();
    await settle();
    // ignore: invalid_use_of_protected_member
    expect(cart.state, isEmpty);
    expect((await SharedPreferences.getInstance()).getString('saved_cart_v1'), isNull);
  });

  test('بلا تفريغ (دفعة فاشلة) تُستعاد السلة كما هي', () async {
    SharedPreferences.setMockInitialValues({'saved_cart_v1': await savedCart()});
    final cart = CartNotifier();
    await settle();
    // ignore: invalid_use_of_protected_member
    expect(cart.state.single.item.id, 'm1');
  });
}
