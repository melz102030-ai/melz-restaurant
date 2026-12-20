import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/services/excel_import_service.dart';
import '../widgets/admin_nav_list.dart';

class AdminMenuImportScreen extends StatelessWidget {
  const AdminMenuImportScreen({super.key});

  Future<void> _importFromExcel(BuildContext context) async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['xlsx', 'xls'],
      withData: true,
    );
    if (result == null || result.files.single.bytes == null) return;

    if (!context.mounted) return;
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (_) => const AlertDialog(
        content: Row(children: [
          CircularProgressIndicator(),
          SizedBox(width: 16),
          Text('جاري الاستيراد...'),
        ]),
      ),
    );

    try {
      final importResult =
          await ExcelImportService.importFromBytes(result.files.single.bytes!);
      if (!context.mounted) return;
      Navigator.of(context, rootNavigator: true).pop();
      showDialog(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: const Text('اكتمل الاستيراد'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('أصناف مضافة: ${importResult.itemsAdded}'),
              Text('فئات جديدة: ${importResult.catsAdded}'),
              if (importResult.errors.isNotEmpty) ...[
                const SizedBox(height: 12),
                const Text('تحذيرات:', style: TextStyle(color: Colors.orange)),
                ...importResult.errors.map((e) => Text('• $e',
                    style: TextStyle(fontSize: 12, color: Colors.orange))),
              ],
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext),
              child: const Text('حسناً'),
            ),
          ],
        ),
      );
    } catch (e) {
      if (!context.mounted) return;
      Navigator.of(context, rootNavigator: true).pop();
      showDialog(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: const Text('خطأ في الاستيراد'),
          content: Text(e.toString()),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext),
              child: const Text('حسناً'),
            ),
          ],
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('استيراد الأصناف من Excel'),
        leading: const AdminBackButton('/admin/advanced'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          OutlinedButton.icon(
            onPressed: () => ExcelImportService.downloadTemplate(),
            icon: const Icon(Icons.download),
            label: const Text('تنزيل القالب'),
          ),
          const SizedBox(height: 12),
          FilledButton.icon(
            onPressed: () => _importFromExcel(context),
            icon: const Icon(Icons.upload_file),
            label: const Text('استيراد الملف'),
            style: FilledButton.styleFrom(backgroundColor: AppColors.purple),
          ),
        ],
      ),
    );
  }
}
