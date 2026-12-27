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
///
/// [demo]: تجربة الأدمن من الإعدادات بطلب توصيل وهمي لا يُكتب في قاعدة البيانات، يتقدم
/// خطوة كل دقيقة (انتظار، تحضير، جاهز، توصيل) ويبقى على التوصيل فلا يصل للتسليم.
///
/// [free]: رابط مباشر للعبة (/play) لأي زائر بلا تسجيل دخول ولا طلب. لا شريط حالة،
/// ولا يقرأ إلا البيانات العامة (المنيو والبنرات والإعدادات)، ولا يكتب شيئاً.
class RunnerGameScreen extends ConsumerStatefulWidget {
  final String orderId;
  final bool demo;
  final bool free;
  const RunnerGameScreen({super.key, required this.orderId})
      : demo = false,
        free = false;
  const RunnerGameScreen.demo({super.key})
      : orderId = '',
        demo = true,
        free = false;
  const RunnerGameScreen.free({super.key})
      : orderId = '',
        demo = false,
        free = true;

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
  Timer? _demoTimer;
  int _demoStep = 0;
  static const _demoSteps = [
    OrderStatus.pending,
    OrderStatus.preparing,
    OrderStatus.ready,
    OrderStatus.outForDelivery,
  ];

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
        context.go(widget.demo
            ? '/admin/settings'
            : widget.free
                ? '/home'
                : '/track/${widget.orderId}');
      }
    });
    if (widget.demo) {
      _demoTimer = Timer.periodic(const Duration(minutes: 1), (t) {
        if (!mounted) return;
        setState(() => _demoStep++);
        if (_demoStep >= _demoSteps.length - 1) t.cancel();
      });
    }
  }

  @override
  void dispose() {
    _backSub?.cancel();
    _demoTimer?.cancel();
    html.window.dispatchEvent(html.CustomEvent('melz-runner-stop'));
    super.dispose();
  }

  // يُنشأ العنصر مرة واحدة بعد توفر المنيو، حتى لا تُعاد اللعبة مع كل تحديث للطلب
  void _ensureView(String brand, String logo, List<String> images, List<String> banners) {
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
    el.dataset['banners'] = banners.join('|');
    _el = el;
    ui_web.platformViewRegistry.registerViewFactory(viewType, (int _) => el);
    _viewType = viewType;
    _loadScripts().then((_) => html.window.dispatchEvent(html.CustomEvent('melz-runner-mount')));
  }

  // مراحل الطلب كما في شريط التتبع: الاستلام بلا مرحلة توصيل
  void _syncStatus(OrderStatus status, OrderType type) {
    final el = _el;
    if (el == null) return;
    String steps;
    int step;
    if (status == OrderStatus.cancelled) {
      steps = 'تم إلغاء الطلب';
      step = -1;
    } else {
      final list = <(OrderStatus, String)>[
        (OrderStatus.pending, 'انتظار'),
        (OrderStatus.preparing, 'تحضير'),
        (OrderStatus.ready, 'جاهز'),
        if (type == OrderType.delivery) (OrderStatus.outForDelivery, 'توصيل'),
        (OrderStatus.delivered, 'تسليم'),
      ];
      steps = list.map((e) => e.$2).join('|');
      step = list.indexWhere((e) => e.$1.step == status.step);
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
    final order = widget.demo || widget.free ? null : ref.watch(trackOrderProvider(widget.orderId)).valueOrNull;
    final settings = ref.watch(settingsProvider);
    final menu = ref.watch(menuItemsStreamProvider(null));
    // البنرات المفعّلة في الرئيسية تصير لوحات إعلانية في الشارع
    final bannersAsync = ref.watch(activeBannersStreamProvider);

    if (!menu.isLoading && !bannersAsync.isLoading) {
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
      final banners = (bannersAsync.valueOrNull ?? const [])
          .map((b) => b.imageUrl)
          .where((u) => u.startsWith('https://'))
          .take(6)
          .map((u) => u.contains('res.cloudinary.com') && u.contains('/upload/')
              ? u.replaceFirst('/upload/', '/upload/w_768,c_limit,f_jpg,q_80/')
              : u)
          .toList();
      _ensureView(brand, logo, images, banners);
    }
    if (widget.demo) {
      _syncStatus(_demoSteps[_demoStep], OrderType.delivery);
    } else if (order != null) {
      _syncStatus(order.status, order.orderType);
    }

    return Scaffold(
      backgroundColor: const Color(0xFF1A1030),
      body: _viewType == null
          ? const Center(child: CircularProgressIndicator(color: Colors.white))
          : HtmlElementView(viewType: _viewType!),
    );
  }
}
