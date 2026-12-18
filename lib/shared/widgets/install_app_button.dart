import 'dart:async';
import 'dart:js' as js;

import 'package:flutter/material.dart';

import '../../core/constants/app_colors.dart';

/// زر «حمّل التطبيق» في صفحات البداية: يظهر فقط إن كان التثبيت ممكناً من هذا المتصفح
/// (أندرويد وكروم بنافذة التثبيت، وآيفون بخطوات زر المشاركة)، ويختفي بعد التثبيت.
/// الأيقونة والاسم بحسب العنوان: العملاء أو الإدارة (web/index.html)
class InstallAppButton extends StatefulWidget {
  const InstallAppButton({super.key});

  @override
  State<InstallAppButton> createState() => _InstallAppButtonState();
}

class _InstallAppButtonState extends State<InstallAppButton> {
  bool _prompt = false;
  bool _ios = false;
  Timer? _timer;
  int _checks = 0;

  @override
  void initState() {
    super.initState();
    _check();
    // المتصفح يعلن إمكانية التثبيت بعد ثوانٍ من فتح الصفحة
    _timer = Timer.periodic(const Duration(seconds: 2), (_) {
      _check();
      if (++_checks >= 5) _timer?.cancel();
    });
  }

  void _check() {
    try {
      final prompt = js.context['_pwaInstallReady'] == true;
      final ios = js.context.callMethod('isIosSafariInstallable', []) == true;
      if (mounted && (prompt != _prompt || ios != _ios)) {
        setState(() {
          _prompt = prompt;
          _ios = ios;
        });
      }
    } catch (_) {}
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _install() {
    if (_prompt) {
      try {
        js.context.callMethod('showPwaInstallPrompt', []);
      } catch (_) {}
      setState(() => _prompt = false);
      return;
    }
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('تثبيت التطبيق'),
        content: const Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('1. اضغط زر المشاركة في شريط المتصفح'),
            SizedBox(height: 8),
            Text('2. اختر «إضافة إلى الشاشة الرئيسية»'),
            SizedBox(height: 8),
            Text('3. اضغط «إضافة»'),
          ],
        ),
        actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('حسناً'))],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (!_prompt && !_ios) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 16),
      child: OutlinedButton.icon(
        onPressed: _install,
        icon: Icon(Icons.install_mobile_outlined, size: 18, color: AppColors.purple),
        label: Text('حمّل التطبيق', style: TextStyle(color: AppColors.purple, fontWeight: FontWeight.w600)),
        style: OutlinedButton.styleFrom(
          side: BorderSide(color: AppColors.purple.withValues(alpha: 0.35)),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
        ),
      ),
    );
  }
}
