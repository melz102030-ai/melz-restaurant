import 'dart:async';
import 'dart:html' as html;
import 'dart:ui_web' as ui_web;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/models/order_model.dart';
import '../../core/providers/settings_provider.dart';
import '../customer/providers/menu_provider.dart';
import '../customer/providers/orders_provider.dart';

/// لعبة مندوب التوصيل ثلاثية الأبعاد أثناء انتظار الطلب، بملء الشاشة.
/// اللعبة سكربت مستقل في web/games/runner يُركَّب داخل الصفحة مباشرة (إعداد الأمان
/// يمنع الإطارات). يأخذ من العنصر: اسم المطعم وشعاره (على صندوق التوصيل)، وصور
/// أصناف المنيو (تُجمع في الطريق)، ومراحل الطلب الحالية (تظهر داخل اللعبة).
/// زر الرجوع داخل اللعبة يطلق الحدث melz-runner-back.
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
  html.DivElement? _el;
  String _status = '';
  StreamSubscription<html.Event>? _backSub;

  // تحميل three.js ثم اللعبة مرة واحدة فقط، وعند أول فتح للعبة لا قبله
  static Future<void> _loadScripts() => _scripts ??= () async {
        for (final src in ['games/runner/three.min.js', 'games/runner/runner.js']) {
          final el = html.ScriptElement()..src = src;
          final done = el.onLoad.first;
          html.document.head!.append(el);
          await done;
        }
      }();

  @override
  void initState() {
    super.initState();
    _backSub = html.window.on['melz-runner-back'].listen((_) {
      if (!mounted) return;
      if (context.canPop()) {
        context.pop();
      } else {
        context.go('/track/${widget.orderId}');
      }
    });
  }

  @override
  void dispose() {
    _backSub?.cancel();
    html.window.dispatchEvent(html.CustomEvent('melz-runner-stop'));
    super.dispose();
  }

  // يُنشأ العنصر مرة واحدة بعد توفر المنيو، حتى لا تُعاد اللعبة مع كل تحديث للطلب
  void _ensureView(String brand, String logo, List<String> images) {
    if (_viewType != null) return;
    final viewType = 'runner-game-${_seq++}';
    final el = html.DivElement()
      ..style.width = '100%'
      ..style.height = '100%'
      ..style.position = 'relative'
      ..style.background = '#1a1030';
    el.dataset['melzRunner'] = brand;
    el.dataset['logo'] = logo;
    el.dataset['images'] = images.join('|');
    _el = el;
    ui_web.platformViewRegistry.registerViewFactory(viewType, (int _) => el);
    _viewType = viewType;
    _loadScripts().then((_) => html.window.dispatchEvent(html.CustomEvent('melz-runner-mount')));
  }

  // مراحل الطلب كما في شريط التتبع: الاستلام بلا مرحلة توصيل
  void _syncStatus(OrderModel? order) {
    final el = _el;
    if (el == null || order == null) return;
    String steps;
    int step;
    if (order.status == OrderStatus.cancelled) {
      steps = 'تم إلغاء الطلب';
      step = -1;
    } else {
      final list = <(OrderStatus, String)>[
        (OrderStatus.pending, 'انتظار'),
        (OrderStatus.preparing, 'تحضير'),
        (OrderStatus.ready, 'جاهز'),
        if (order.orderType == OrderType.delivery) (OrderStatus.outForDelivery, 'توصيل'),
        (OrderStatus.delivered, 'تسليم'),
      ];
      steps = list.map((e) => e.$2).join('|');
      step = list.indexWhere((e) => e.$1.step == order.status.step);
    }
    final key = '$steps#$step';
    if (key == _status) return;
    _status = key;
    el.dataset['steps'] = steps;
    el.dataset['step'] = '$step';
    html.window.dispatchEvent(html.CustomEvent('melz-runner-status'));
  }

  @override
  Widget build(BuildContext context) {
    final order = ref.watch(trackOrderProvider(widget.orderId)).valueOrNull;
    final settings = ref.watch(settingsProvider);
    final menu = ref.watch(menuItemsStreamProvider(null));

    if (!menu.isLoading) {
      final images = (menu.valueOrNull ?? const [])
          .map((i) => i.imageUrl ?? '')
          .where((u) => u.startsWith('https://'))
          .take(8)
          // صور Cloudinary مصغّرة: الحجم الكامل يؤخر بداية اللعبة
          .map((u) => u.contains('res.cloudinary.com') && u.contains('/upload/')
              ? u.replaceFirst('/upload/', '/upload/w_256,h_256,c_pad,b_transparent,f_png/')
              : u)
          .toList();
      // الاسم بلا ما بين القوسين، مثل «ميلز (تجريبي)»
      final brand = settings.restaurantName.replaceAll(RegExp(r'\s*\(.*?\)\s*'), '').trim();
      final logoUrl = settings.logoUrl ?? '';
      final logo = !logoUrl.startsWith('https://')
          ? 'icons/Icon-512.png'
          : logoUrl.contains('res.cloudinary.com') && logoUrl.contains('/upload/')
              ? logoUrl.replaceFirst('/upload/', '/upload/w_256,f_png/')
              : logoUrl;
      _ensureView(brand, logo, images);
    }
    _syncStatus(order);

    return Scaffold(
      backgroundColor: const Color(0xFF1A1030),
      body: _viewType == null
          ? const Center(child: CircularProgressIndicator(color: Colors.white))
          : HtmlElementView(viewType: _viewType!),
    );
  }
}
