import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:melz_restaurant/features/admin/widgets/admin_ui.dart';

const _options = <AdminChoice<String>>[
  (value: 'company', label: 'شركة التوصيل', icon: Icons.local_shipping_outlined),
  (value: 'full', label: 'مناديبنا عبر التطبيق', icon: Icons.phonelink_setup_outlined),
  (value: 'whatsapp', label: 'مناديبنا عبر واتساب', icon: Icons.chat_outlined),
];

Widget _host(Widget child) => MaterialApp(
      home: Directionality(
        textDirection: TextDirection.rtl,
        child: Scaffold(body: Center(child: child)),
      ),
    );

void main() {
  testWidgets('صف الاختيار يعرض القيمة الحالية، ويفتح نافذة بالخيارات والمختار بعلامة', (tester) async {
    final picked = <String>[];
    await tester.pumpWidget(_host(AdminChoiceRow<String>(
      icon: Icons.groups_outlined,
      label: 'نظام المناديب',
      value: 'full',
      options: _options,
      onSelected: picked.add,
    )));

    expect(find.text('نظام المناديب'), findsOneWidget);
    expect(find.text('مناديبنا عبر التطبيق'), findsOneWidget);
    expect(find.text('شركة التوصيل'), findsNothing);
    expect(find.byIcon(Icons.chevron_left), findsOneWidget);

    await tester.tap(find.text('نظام المناديب'));
    await tester.pumpAndSettle();
    expect(find.byType(BottomSheet), findsOneWidget);
    expect(find.text('شركة التوصيل'), findsOneWidget);
    expect(find.text('مناديبنا عبر واتساب'), findsOneWidget);
    expect(find.byIcon(Icons.check_rounded), findsOneWidget);

    await tester.tap(find.text('شركة التوصيل'));
    await tester.pumpAndSettle();
    expect(picked, ['company']);
    expect(find.byType(BottomSheet), findsNothing);
  });

  testWidgets('إغلاق النافذة بلا اختيار لا يستدعي المعالج، والمعطّل لا يفتحها', (tester) async {
    final picked = <String>[];
    await tester.pumpWidget(_host(AdminChoiceRow<String>(
      icon: Icons.groups_outlined,
      label: 'نظام المناديب',
      value: 'company',
      options: _options,
      onSelected: picked.add,
    )));
    await tester.tap(find.text('نظام المناديب'));
    await tester.pumpAndSettle();
    await tester.tapAt(const Offset(5, 5));
    await tester.pumpAndSettle();
    expect(find.byType(BottomSheet), findsNothing);
    expect(picked, isEmpty);

    await tester.pumpWidget(_host(const AdminChoiceRow<String>(
      icon: Icons.groups_outlined,
      label: 'نظام المناديب',
      value: 'company',
      options: _options,
      onSelected: null,
    )));
    await tester.tap(find.text('نظام المناديب'));
    await tester.pumpAndSettle();
    expect(find.byType(BottomSheet), findsNothing);
  });

  testWidgets('اختيار الخيار المختار نفسه يمرّ بالمعالج كما كانت الحبة', (tester) async {
    final picked = <String>[];
    await tester.pumpWidget(_host(AdminChoiceRow<String>(
      icon: Icons.groups_outlined,
      label: 'نظام المناديب',
      value: 'whatsapp',
      options: _options,
      onSelected: picked.add,
    )));
    await tester.tap(find.text('نظام المناديب'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('مناديبنا عبر واتساب').last);
    await tester.pumpAndSettle();
    expect(picked, ['whatsapp']);
  });

  testWidgets('زر «حفظ» لا يظهر إلا عند التعديل', (tester) async {
    Future<void> pump(bool visible) => tester.pumpWidget(MaterialApp(
          home: Scaffold(
            floatingActionButton: AdminSaveButton(visible: visible, onPressed: () {}),
          ),
        ));
    await pump(false);
    await tester.pumpAndSettle();
    expect(tester.widget<AnimatedScale>(find.byType(AnimatedScale)).scale, 0);
    await pump(true);
    await tester.pumpAndSettle();
    expect(tester.widget<AnimatedScale>(find.byType(AnimatedScale)).scale, 1);
    expect(find.text('حفظ'), findsOneWidget);
  });
}
