import 'dart:async';
import 'dart:convert';
import 'dart:html' as html;
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';

/// بنر اللعبة في صفحة التتبع بجو «مدينة الغروب»: سماء غروب، وعماير تتحرك
/// بطبقتين، وشارع خطوطه تجري، والدباب يمشي في الوسط. رقم العميل القياسي
/// يُقرأ من جواله (اللعبة تحفظه باسم runner_best).
class PlayBanner extends StatefulWidget {
  final String orderId;
  const PlayBanner({super.key, required this.orderId});

  @override
  State<PlayBanner> createState() => _PlayBannerState();
}

class _PlayBannerState extends State<PlayBanner> with SingleTickerProviderStateMixin {
  late final AnimationController _c =
      AnimationController(vsync: this, duration: const Duration(seconds: 36))..repeat();
  int _best = 0;
  Timer? _poll;

  @override
  void initState() {
    super.initState();
    _readBest();
    _poll = Timer.periodic(const Duration(seconds: 1), (_) => _readBest());
  }

  // الصفحة تبقى تحت اللعبة أثناء اللعب فلا تُفتح من جديد عند الرجوع، لذا تُقرأ كل ثانية
  void _readBest() {
    var best = 0;
    try {
      final v = html.window.localStorage['runner_best'];
      if (v != null) best = (jsonDecode(v) as num).round();
    } catch (_) {}
    if (best != _best && mounted) setState(() => _best = best);
  }

  @override
  void dispose() {
    _poll?.cancel();
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => context.push('/game/${widget.orderId}'),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(20),
        child: SizedBox(
          height: 150,
          child: AnimatedBuilder(
            animation: _c,
            builder: (context, _) {
              final t = _c.value * 36; // ثوانٍ
              final pulse = 1 + 0.06 * math.max(0, math.sin(t * math.pi / 0.9));
              return Stack(children: [
                Positioned.fill(child: CustomPaint(painter: _CityPainter(t))),
                PositionedDirectional(
                  top: 14,
                  start: 16,
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('العب وانت تنتظر',
                        style: GoogleFonts.lalezar(fontSize: 26, color: Colors.white, height: 1.1, shadows: const [
                          Shadow(color: Color(0x592A0A3C), blurRadius: 10, offset: Offset(0, 2)),
                        ])),
                    if (_best > 0) ...[
                      const SizedBox(height: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                        decoration: BoxDecoration(
                            color: Colors.white.withOpacity(0.14), borderRadius: BorderRadius.circular(99)),
                        child: Text.rich(
                          TextSpan(children: [
                            const TextSpan(text: 'أفضل نتيجة '),
                            TextSpan(text: _fmt(_best), style: const TextStyle(color: Color(0xFFFFD76A))),
                          ]),
                          style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w800),
                        ),
                      ),
                    ],
                  ]),
                ),
                PositionedDirectional(
                  top: 16,
                  end: 16,
                  child: Transform.scale(
                    scale: pulse,
                    child: Container(
                      padding: const EdgeInsetsDirectional.fromSTEB(16, 9, 12, 9),
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            colors: [Color(0xFFFFD76A), Color(0xFFFFB020)]),
                        borderRadius: BorderRadius.circular(99),
                      ),
                      child: const Row(mainAxisSize: MainAxisSize.min, children: [
                        Text('العب',
                            style: TextStyle(color: Color(0xFF2A1300), fontWeight: FontWeight.w800, fontSize: 14)),
                        SizedBox(width: 4),
                        Icon(Icons.play_arrow_rounded, color: Color(0xFF2A1300), size: 18, textDirection: TextDirection.ltr),
                      ]),
                    ),
                  ),
                ),
              ]);
            },
          ),
        ),
      ),
    );
  }

  static String _fmt(int v) => v.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');
}

class _CityPainter extends CustomPainter {
  final double t;
  _CityPainter(this.t);

  static const _far = [
    [0, 40, 26], [30, 22, 22], [58, 50, 30], [94, 30, 20], [120, 46, 34], [160, 16, 24], [190, 38, 30],
  ];
  static const _near = [
    [0, 30, 40], [46, 60, 34], [88, 14, 30], [126, 48, 44], [178, 26, 36], [222, 56, 30], [258, 36, 42],
  ];

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width, h = size.height, road = 34.0, ground = h - road;
    canvas.drawRect(
      Offset.zero & size,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFF2B1A5A), Color(0xFFD0567A), Color(0xFFFFB36B)],
          stops: [0, 0.58, 1],
        ).createShader(Offset.zero & size),
    );
    // الشمس خلف العماير
    canvas.drawCircle(Offset(w * 0.5, ground - 18), 34,
        Paint()..color = const Color(0xFFFFD99A).withOpacity(0.55));

    // العماير تتحرك يساراً (الدباب متجه يميناً)، البعيدة أبطأ
    void layer(List<List<int>> rects, double tile, double tileH, double speed, Color col, bool windows) {
      final off = (t * speed) % tile;
      final top = ground - tileH;
      final p = Paint()..color = col;
      final wp = Paint()..color = const Color(0xFFFFD27A);
      for (double x0 = -off; x0 < w; x0 += tile) {
        for (var ri = 0; ri < rects.length; ri++) {
          final r = rects[ri];
          final x = x0 + r[0], y = top + r[1], rw = r[2].toDouble();
          canvas.drawRect(Rect.fromLTWH(x, y, rw, ground - y), p);
          if (windows) {
            // النوافذ المضيئة ثابتة لكل عمارة (برقم صفها وعمودها)، لا تتغير وهي تتحرك
            var row = 0;
            for (double wy = y + 10; wy < ground - 10; wy += 16, row++) {
              var col = 0;
              for (double wx = x + 6; wx < x + rw - 10; wx += 14, col++) {
                if ((ri * 7 + row * 3 + col * 5) % 5 < 2) canvas.drawRect(Rect.fromLTWH(wx, wy, 6, 7), wp);
              }
            }
          }
        }
      }
    }

    layer(_far, 240, 90, 240 * 4 / 36, const Color(0xFF7A4B9C).withOpacity(0.6), false);
    layer(_near, 300, 110, 75, const Color(0xFF3D1F63), true);

    // الشارع وخطوطه
    canvas.drawRect(Rect.fromLTWH(0, ground, w, road), Paint()..color = const Color(0xFF2C2540));
    final dash = Paint()..color = const Color(0xFFF5F0E0);
    final doff = (t * 120) % 48;
    for (double x = -doff; x < w; x += 48) {
      canvas.drawRect(Rect.fromLTWH(x, ground + 15, 24, 4), dash);
    }

    // الدباب في الوسط
    final bob = math.sin(t * math.pi * 2 / 1.2) * 0.6;
    canvas.save();
    canvas.translate(w / 2 - 39, h - 18 - 52 + bob);
    _bike(canvas, t);
    canvas.restore();
  }

  void _bike(Canvas c, double t) {
    Paint p(int v) => Paint()..color = Color(v);
    final body = Path()
      ..moveTo(8, 30)
      ..lineTo(48, 30)
      ..lineTo(58, 20)
      ..lineTo(64, 20)
      ..lineTo(58, 34)
      ..lineTo(10, 34)
      ..close();
    c.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(4, 8, 24, 20), const Radius.circular(3)), p(0xFFFFB020));
    c.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(8, 12, 16, 12), const Radius.circular(2)), p(0xFF5A2AA8));
    // قلب ميلز على الصندوق
    final heart = Path()
      ..moveTo(16, 22.6)
      ..cubicTo(10.2, 19, 10.8, 13.6, 13.7, 13.6)
      ..cubicTo(15, 13.6, 15.8, 14.6, 16, 15.6)
      ..cubicTo(16.2, 14.6, 17, 13.6, 18.3, 13.6)
      ..cubicTo(21.2, 13.6, 21.8, 19, 16, 22.6)
      ..close();
    c.drawPath(heart, p(0xFFFF5A8A));
    c.drawPath(body, p(0xFF8A4DFF));
    c.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(30, 16, 12, 15), const Radius.circular(5)), p(0xFF3D2470));
    c.drawLine(const Offset(44, 20), const Offset(56, 22),
        p(0xFF3D2470)
          ..strokeWidth = 4
          ..strokeCap = StrokeCap.round);
    c.drawCircle(const Offset(40, 10), 7, p(0xFFFFFFFF));
    c.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(41, 8, 6, 3), const Radius.circular(1.5)), p(0xFF22223A));
    c.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(62, 21, 5, 3), const Radius.circular(1.5)), p(0xFFFFF6C8));
    for (final cx in [14.0, 58.0]) {
      c.drawCircle(Offset(cx, 40), 8, p(0xFF1D1A28));
      c.drawCircle(Offset(cx, 40), 3, p(0xFF9A94B0));
      c.save();
      c.translate(cx, 40);
      c.rotate(t * math.pi * 4);
      c.drawRect(const Rect.fromLTWH(-1, -8, 2, 16), p(0xFF3A3550));
      c.restore();
    }
  }

  @override
  bool shouldRepaint(_CityPainter old) => old.t != t;
}
