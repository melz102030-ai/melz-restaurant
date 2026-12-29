import 'dart:async';
// ignore: avoid_web_libraries_in_flutter, deprecated_member_use
import 'dart:html' as html;

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

import '../../../core/constants/app_colors.dart';

// صفحة الإدارة تبقى مفتوحة أياماً على نسختها القديمة. النسخة القديمة لا تعرف ما أُضيف
// بعدها (مثل نوع مجموعة الخيارات)، فحفظها لصنف قد يغيّر سعره. كل 5 دقائق تُقارن بصمة
// ملف التطبيق المنشور (ETag) ببصمته عند فتح الصفحة، وإن اختلفت يظهر زر التحديث
class NewVersionBanner extends StatefulWidget {
  const NewVersionBanner({super.key});

  @override
  State<NewVersionBanner> createState() => _NewVersionBannerState();
}

class _NewVersionBannerState extends State<NewVersionBanner> {
  static const _every = Duration(minutes: 5);
  Timer? _timer;
  String? _loaded;
  bool _outdated = false;

  @override
  void initState() {
    super.initState();
    _check();
    _timer = Timer.periodic(_every, (_) => _check());
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _check() async {
    if (_outdated) return;
    try {
      final url = Uri.base.resolve('main.dart.js').replace(
        queryParameters: {'v': DateTime.now().millisecondsSinceEpoch.toString()},
      );
      final res = await http.head(url);
      final tag = res.headers['etag'] ?? res.headers['last-modified'];
      if (res.statusCode != 200 || tag == null || tag.isEmpty) return;
      _loaded ??= tag;
      if (tag != _loaded && mounted) setState(() => _outdated = true);
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    if (!_outdated) return const SizedBox.shrink();
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: () => html.window.location.reload(),
        child: Container(
          width: double.infinity,
          margin: const EdgeInsets.fromLTRB(12, 10, 12, 0),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(
            color: AppColors.purple,
            borderRadius: BorderRadius.circular(14),
          ),
          child: const Row(
            children: [
              Icon(Icons.refresh, color: Colors.white, size: 22),
              SizedBox(width: 12),
              Expanded(
                child: Text(
                  'نسخة جديدة متاحة',
                  style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 14),
                ),
              ),
              Text(
                'تحديث',
                style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
