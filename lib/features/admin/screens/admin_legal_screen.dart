import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/models/legal_document_model.dart';
import '../../../core/providers/legal_provider.dart';
import '../../../core/services/legal_service.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../widgets/admin_nav_list.dart';
import '../widgets/admin_ui.dart';

class AdminLegalScreen extends ConsumerStatefulWidget {
  const AdminLegalScreen({super.key});

  @override
  ConsumerState<AdminLegalScreen> createState() => _AdminLegalScreenState();
}

class _AdminLegalScreenState extends ConsumerState<AdminLegalScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tab;

  @override
  void initState() {
    super.initState();
    _tab = TabController(length: 2, vsync: this);
  }

  @override
  void dispose() {
    _tab.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('السياسات والشروط'),
        leading: const AdminBackButton('/admin/more'),
        bottom: TabBar(
          controller: _tab,
          tabs: const [
            Tab(text: 'سياسة الخصوصية'),
            Tab(text: 'الشروط والأحكام'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tab,
        children: [
          _DocEditor(
            stream: ref.watch(privacyPolicyProvider),
            docId: LegalService.privacyId,
          ),
          _DocEditor(
            stream: ref.watch(termsConditionsProvider),
            docId: LegalService.termsId,
          ),
        ],
      ),
    );
  }
}

class _DocEditor extends StatefulWidget {
  final AsyncValue<LegalDocumentModel?> stream;
  final String docId;

  const _DocEditor({required this.stream, required this.docId});

  @override
  State<_DocEditor> createState() => _DocEditorState();
}

class _DocEditorState extends State<_DocEditor> {
  List<_SectionEditor>? _editors;
  bool _saving = false;
  String? _savedKey;

  // نص الأقسام كلها، فيظهر «حفظ» عند اختلافه عن المحفوظ فقط
  String get _key => (_editors ?? const <_SectionEditor>[])
      .map((e) => '${e.heading.text}\u0000${e.body.text}')
      .join('\u0001');
  bool get _dirty => _editors != null && _key != _savedKey;

  _SectionEditor _editor(String heading, String body) {
    final e = _SectionEditor(
      heading: TextEditingController(text: heading),
      body: TextEditingController(text: body),
    );
    e.heading.addListener(_markDirty);
    e.body.addListener(_markDirty);
    return e;
  }

  void _markDirty() {
    if (mounted) setState(() {});
  }

  void _loadEditors(LegalDocumentModel? doc) {
    if (_editors != null) return; // لا تُعيد التهيئة إذا كان المستخدم يعدّل
    _editors = (doc?.sections ?? const <LegalSection>[])
        .map((s) => _editor(s.heading, s.body))
        .toList();
    _savedKey = _key;
  }

  void _addSection() {
    setState(() {
      _editors ??= [];
      _editors!.add(_editor('', ''));
    });
  }

  void _removeSection(int index) {
    setState(() => _editors!.removeAt(index));
  }

  Future<void> _save(String title) async {
    if (_editors == null) return;
    setState(() => _saving = true);
    final key = _key;
    try {
      final doc = LegalDocumentModel(
        id: widget.docId,
        title: title,
        sections: _editors!
            .map((e) => LegalSection(
                  heading: e.heading.text.trim(),
                  body: e.body.text.trim(),
                ))
            .where((s) => s.heading.isNotEmpty)
            .toList(),
      );
      await LegalService.saveDocument(doc);
      if (mounted) {
        setState(() => _savedKey = key);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('تم الحفظ'), backgroundColor: Colors.green),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('خطأ: $e'), backgroundColor: AppColors.error),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return widget.stream.when(
      loading: () => const Center(child: LoadingWidget()),
      error: (e, _) => Center(child: Text('$e')),
      data: (doc) {
        _loadEditors(doc);
        return _buildForm(doc?.title ?? LegalService.titles[widget.docId]!);
      },
    );
  }

  Widget _buildForm(String title) {
    return Scaffold(
      backgroundColor: Colors.transparent,
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton:
          AdminSaveButton(visible: _dirty, busy: _saving, onPressed: () => _save(title)),
      body: ListView(
        padding: kAdminPagePadding,
        children: [
          if (_editors != null)
            for (int i = 0; i < _editors!.length; i++)
              _SectionCard(
                index: i,
                editor: _editors![i],
                onRemove: () => _removeSection(i),
              ),
          AdminCard(
            child: AdminRow(icon: Icons.add_rounded, label: 'إضافة قسم', onTap: _addSection),
          ),
        ],
      ),
    );
  }
}

class _SectionEditor {
  final TextEditingController heading;
  final TextEditingController body;
  _SectionEditor({required this.heading, required this.body});
}

class _SectionCard extends StatelessWidget {
  final int index;
  final _SectionEditor editor;
  final VoidCallback onRemove;

  const _SectionCard({
    required this.index,
    required this.editor,
    required this.onRemove,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: kAdminCardGap),
      child: AdminCard(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Container(
                  width: 26,
                  height: 26,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: AppColors.purple.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    '${index + 1}',
                    style: TextStyle(
                      color: AppColors.purple,
                      fontWeight: FontWeight.bold,
                      fontSize: 12,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: TextField(
                    controller: editor.heading,
                    style: TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.bold),
                    decoration: InputDecoration(
                      hintText: 'عنوان القسم',
                      hintStyle: TextStyle(color: AppColors.textHint),
                      border: InputBorder.none,
                      isDense: true,
                      contentPadding: EdgeInsets.zero,
                    ),
                  ),
                ),
                IconButton(
                  icon: Icon(Icons.delete_outline, color: AppColors.error, size: 20),
                  onPressed: onRemove,
                  tooltip: 'حذف القسم',
                  constraints: const BoxConstraints(),
                  padding: const EdgeInsets.all(4),
                ),
              ],
            ),
            const SizedBox(height: 10),
            TextField(
              controller: editor.body,
              maxLines: null,
              minLines: 3,
              style: TextStyle(color: AppColors.textSecondary, fontSize: 13, height: 1.6),
              decoration: InputDecoration(
                hintText: 'نص القسم',
                hintStyle: TextStyle(color: AppColors.textHint),
                filled: true,
                fillColor: AppColors.background.withValues(alpha: 0.5),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(10),
                  borderSide: BorderSide.none,
                ),
                contentPadding: const EdgeInsets.all(12),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
