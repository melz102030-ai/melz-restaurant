import 'dart:html' as html;
import 'dart:ui_web' as ui_web;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_colors.dart';
import '../../core/models/order_model.dart';
import '../../core/providers/settings_provider.dart';
import '../customer/providers/menu_provider.dart';
import '../customer/providers/orders_provider.dart';
import 'heart_dodge_game_screen.dart' show OrderStatusStrip;

/// لعبة مندوب التوصيل ثلاثية الأبعاد أثناء انتظار الطلب.
/// اللعبة سكربت مستقل في web/games/runner يُركَّب داخل الصفحة مباشرة (إعداد الأمان
/// يمنع الإطارات)، ويأخذ من العنصر اسم المطعم (يُكتب على صندوق التوصيل) وصور
/// أصناف المنيو (تُجمع في الطريق).
/// حالة الطلب تبقى ظاهرة أعلى الشاشة كما في اللعبة السابقة.
class RunnerGameScreen extends ConsumerStatefulWidget {
  final String orderId;
  const RunnerGameScreen({super.key, required this.orderId});

  @override
  ConsumerState<RunnerGameScreen> createState() => _RunnerGameScreenState();
}

class _RunnerGameScreenState extends ConsumerState<RunnerGameScreen> {
  static int _seq = 0;
  static Future<void>? _scripts;
  String? _viewType;

  // تحميل three.js ثم اللعبة مرة واحدة فقط، وعند أول فتح للعبة لا قبله
  static Future<void> _loadScripts() => _scripts ??= () async {
        for (final src in ['games/runner/three.min.js', 'games/runner/runner.js']) {
          final el = html.ScriptElement()..src = src;
          final done = el.onLoad.first;
          html.document.head!.append(el);
          await done;
        }
      }();

  // يُنشأ الإطار مرة واحدة بعد توفر المنيو، حتى لا تُعاد اللعبة مع كل تحديث للطلب
  void _ensureView(String brand, List<String> images) {
    if (_viewType != null) return;
    final viewType = 'runner-game-${_seq++}';
    ui_web.platformViewRegistry.registerViewFactory(viewType, (int _) {
      final el = html.DivElement()
        ..style.width = '100%'
        ..style.height = '100%'
        ..style.position = 'relative'
        ..style.background = '#1a1030';
      el.dataset['melzRunner'] = brand;
      el.dataset['images'] = images.join('|');
      return el;
    });
    _viewType = viewType;
    _loadScripts().then((_) => html.window.dispatchEvent(html.CustomEvent('melz-runner-mount')));
  }

  @override
  void dispose() {
    html.window.dispatchEvent(html.CustomEvent('melz-runner-stop'));
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final orderAsync = ref.watch(trackOrderProvider(widget.orderId));
    final settings = ref.watch(settingsProvider);
    final menu = ref.watch(menuItemsStreamProvider(null));

    ref.listen<AsyncValue<OrderModel?>>(trackOrderProvider(widget.orderId), (prev, next) {
      final prevStatus = prev?.valueOrNull?.status;
      final nextStatus = next.valueOrNull?.status;
      if (nextStatus == OrderStatus.ready && prevStatus != OrderStatus.ready) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('طلبك جاهز للاستلام!'),
          backgroundColor: AppColors.success,
        ));
      }
    });

    if (!menu.isLoading) {
      final images = (menu.valueOrNull ?? const [])
          .map((i) => i.imageUrl ?? '')
          .where((u) => u.startsWith('https://'))
          .take(8)
          .toList();
      // الاسم بلا ما بين القوسين، مثل «ميلز (تجريبي)»
      final brand = settings.restaurantName.replaceAll(RegExp(r'\s*\(.*?\)\s*'), '').trim();
      _ensureView(brand, images);
    }

    return Scaffold(
      backgroundColor: AppColors.purpleDark,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        foregroundColor: Colors.white,
        title: const Text('وصّل الطلبات'),
      ),
      body: SafeArea(
        child: Column(
          children: [
            OrderStatusStrip(order: orderAsync.valueOrNull),
            const SizedBox(height: 10),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(22),
                  child: _viewType == null
                      ? const Center(child: CircularProgressIndicator(color: Colors.white))
                      : HtmlElementView(viewType: _viewType!),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
