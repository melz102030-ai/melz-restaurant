import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'dart:typed_data';
import 'package:file_picker/file_picker.dart';
import 'package:go_router/go_router.dart';
import 'package:uuid/uuid.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/models/category_model.dart';
import '../../../core/models/menu_item_model.dart';
import '../../../core/models/option_group_model.dart';
import '../../../core/services/menu_service.dart';
import '../../../core/services/cloudinary_service.dart';
import '../../../core/services/excel_import_service.dart';
import '../../../features/customer/providers/menu_provider.dart';
import '../../../core/providers/app_theme_provider.dart';
import '../../../shared/utils/async_utils.dart';
import '../../../shared/utils/format_utils.dart';
import '../../../shared/widgets/admin_action_widgets.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../../../core/models/combo_model.dart';
import '../../../core/services/combo_service.dart';

const _uuid = Uuid();

class MenuManagementScreen extends ConsumerStatefulWidget {
  const MenuManagementScreen({super.key});

  @override
  ConsumerState<MenuManagementScreen> createState() => _MenuManagementScreenState();
}

class _MenuManagementScreenState extends ConsumerState<MenuManagementScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  // كل الأصناف بصيغة ملف الاستيراد نفسها، فيُعدَّل الملف ويُستورد
  Future<void> _exportExcel() async {
    final messenger = ScaffoldMessenger.of(context);
    try {
      final items = await ref.read(adminMenuItemsProvider.future);
      final categories = await ref.read(adminCategoriesProvider.future);
      ExcelImportService.downloadMenu(categories, items);
    } catch (e) {
      debugPrint('menu-export: $e');
      messenger.showSnackBar(const SnackBar(
          content: Text('تعذّر تصدير القائمة، حاول مجدداً'), backgroundColor: AppColors.error));
    }
  }

  @override
  Widget build(BuildContext context) {
    final wide = MediaQuery.sizeOf(context).width >= 700;
    Widget action(IconData icon, String label, VoidCallback onPressed) => wide
        ? TextButton.icon(onPressed: onPressed, icon: Icon(icon, size: 18), label: Text(label))
        : IconButton(onPressed: onPressed, icon: Icon(icon), tooltip: label);
    return Scaffold(
      appBar: AppBar(
        title: const Text(AppStrings.menuManagement),
        automaticallyImplyLeading: false,
        actions: [
          action(Icons.file_download_outlined, 'تصدير Excel', _exportExcel),
          action(Icons.upload_file_outlined, 'استيراد Excel', () => context.go('/admin/menu/import')),
          const SizedBox(width: 4),
        ],
        bottom: TabBar(
          controller: _tabController,
          tabs: const [
            Tab(text: 'عناصر القائمة'),
            Tab(text: 'الفئات'),
            Tab(text: 'التركيبات'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _MenuItemsTab(),
          _CategoriesTab(),
          const _CombosTab(),
        ],
      ),
    );
  }
}

// ── Items tab ─────────────────────────────────────────────────────────────────

class _MenuItemsTab extends ConsumerStatefulWidget {
  @override
  ConsumerState<_MenuItemsTab> createState() => _MenuItemsTabState();
}

class _MenuItemsTabState extends ConsumerState<_MenuItemsTab> {
  final _searchCtrl = TextEditingController();
  String _query = '';
  String? _categoryFilter;

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final itemsAsync = ref.watch(adminMenuItemsProvider);
    final categories = ref.watch(adminCategoriesProvider).valueOrNull ?? [];

    return Scaffold(
      body: Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
          child: TextField(
            controller: _searchCtrl,
            onChanged: (v) => setState(() => _query = v.trim()),
            style: TextStyle(color: AppColors.textPrimary),
            decoration: InputDecoration(
              hintText: 'ابحث عن صنف...',
              prefixIcon: const Icon(Icons.search),
              suffixIcon: _query.isEmpty
                  ? null
                  : IconButton(
                      icon: const Icon(Icons.close),
                      onPressed: () => setState(() {
                        _searchCtrl.clear();
                        _query = '';
                      }),
                    ),
              filled: true,
              fillColor: AppColors.cardBackground,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: BorderSide.none,
              ),
              isDense: true,
            ),
          ),
        ),
        if (categories.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 4, bottom: 4),
            child: SizedBox(
            height: 34,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                _CatChip(
                  label: 'الكل',
                  selected: _categoryFilter == null,
                  onTap: () => setState(() => _categoryFilter = null),
                ),
                for (final cat in categories)
                  _CatChip(
                    label: cat.name,
                    selected: _categoryFilter == cat.id,
                    onTap: () => setState(
                        () => _categoryFilter = _categoryFilter == cat.id ? null : cat.id),
                  ),
              ],
            ),
          ),
          ),
        const SizedBox(height: 4),
        Expanded(
          child: itemsAsync.when(
            data: (allItems) {
              if (allItems.isEmpty) {
                return const EmptyState(
                  message: 'لا توجد عناصر في القائمة\nاضغط + لإضافة عنصر جديد',
                  icon: Icons.restaurant_menu,
                );
              }
              final items = allItems.where((i) {
                if (_categoryFilter != null && i.categoryId != _categoryFilter) return false;
                if (_query.isNotEmpty &&
                    !i.name.toLowerCase().contains(_query.toLowerCase())) {
                  return false;
                }
                return true;
              }).toList();

              if (items.isEmpty) {
                return const EmptyState(
                  message: 'لا توجد نتائج مطابقة',
                  icon: Icons.search_off,
                );
              }

              // السحب معطّل فقط أثناء البحث النصي: البحث قد يُخفي جزءاً من
              // عناصر نفس الفئة، فإعادة ترتيب الجزء الظاهر فقط بأرقام
              // sortOrder المتسلسلة تُربك ترتيب العناصر المخفية من نفس
              // الفئة. أما فلتر الفئة فيعرض كامل عناصرها دون إخفاء أي
              // منها، فالسحب ضمنه آمن تماماً.
              if (_query.isNotEmpty) {
                return ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: items.length,
                  itemBuilder: (_, i) => _MenuItemTile(key: ValueKey(items[i].id), item: items[i], index: i),
                );
              }

              if (_categoryFilter == null) {
                // نجمّع العناصر بحسب ترتيب فئاتها قبل عرضها — sortOrder حقل
                // مسطّح مشترك بين كل الأصناف بغضّ النظر عن الفئة، فبدون هذا
                // التجميع تظهر أصناف الفئات المختلفة متداخلة عشوائياً في "الكل"
                final categoryOrder = {
                  for (var i = 0; i < categories.length; i++) categories[i].id: i,
                };
                items.sort((a, b) {
                  final catCompare = (categoryOrder[a.categoryId] ?? categories.length)
                      .compareTo(categoryOrder[b.categoryId] ?? categories.length);
                  if (catCompare != 0) return catCompare;
                  return a.sortOrder.compareTo(b.sortOrder);
                });
              }

              return ReorderableListView.builder(
                padding: const EdgeInsets.all(16),
                buildDefaultDragHandles: false,
                onReorder: (oldIndex, newIndex) {
                  if (newIndex > oldIndex) newIndex--;
                  final reordered = List<MenuItemModel>.from(items);
                  final item = reordered.removeAt(oldIndex);
                  reordered.insert(newIndex, item);
                  MenuService.reorderMenuItems(reordered);
                },
                itemCount: items.length,
                itemBuilder: (_, i) => _MenuItemTile(key: ValueKey(items[i].id), item: items[i], index: i),
              );
            },
            loading: () => const LoadingWidget(message: 'تحميل القائمة...'),
            error: (e, _) => EmptyState(message: 'خطأ: $e', icon: Icons.error_outline),
          ),
        ),
      ],
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => showDialog(
          context: context,
          barrierDismissible: false,
          builder: (_) => const _MenuItemDialog(),
        ),
        backgroundColor: AppColors.purple,
        tooltip: 'إضافة صنف',
        child: const Icon(Icons.add, color: Colors.white),
      ),
    );
  }
}

class _MenuItemTile extends ConsumerWidget {
  final MenuItemModel item;
  final int index;
  const _MenuItemTile({super.key, required this.item, required this.index});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: item.isAvailable
              ? Colors.black.withValues(alpha: 0.06)
              : AppColors.error.withValues(alpha: 0.3),
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          ReorderableDragStartListener(
            index: index,
            child: Icon(Icons.drag_handle, color: AppColors.textHint, size: 16),
          ),
          const SizedBox(width: 8),
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: item.imageUrl != null
                ? Image.network(item.imageUrl!,
                    width: 48, height: 48, fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => _placeholder())
                : _placeholder(),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        item.name,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                            color: AppColors.textPrimary,
                            fontWeight: FontWeight.bold,
                            fontSize: 13),
                      ),
                    ),
                    if (!item.isAvailable)
                      Padding(
                        padding: const EdgeInsets.only(right: 4),
                        child: Icon(Icons.block, color: AppColors.error, size: 13),
                      ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  // صنف بحجم أو أصناف: سعره من خياراته ("من 7")، فسعره الأساسي المخزن صفر
                  '${item.categoryName} · ${item.priceGroup != null ? item.menuPriceText : item.price.toStringAsFixed(2)} ${AppStrings.sar}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(color: AppColors.textHint, fontSize: 11),
                ),
                if (item.hasOptions) ...[
                  const SizedBox(height: 3),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                    decoration: BoxDecoration(
                      color: AppColors.purple.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: Text(
                      '${item.optionGroups.length} خيارات',
                      style: TextStyle(color: AppColors.purple, fontSize: 10),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 2),
          Transform.scale(
            scale: 0.78,
            alignment: Alignment.centerLeft,
            child: Switch(
              value: item.isAvailable,
              onChanged: (v) =>
                  runOrShowError(context, () => MenuService.toggleItemAvailability(item.id, v)),
              materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
            ),
          ),
          PopupMenuButton<String>(
            icon: Icon(Icons.more_vert, size: 18, color: AppColors.textHint),
            padding: EdgeInsets.zero,
            onSelected: (v) {
              if (v == 'edit') {
                showDialog(context: context, builder: (_) => _MenuItemDialog(item: item));
              } else if (v == 'copy') {
                showDialog(
                  context: context,
                  builder: (_) => _MenuItemDialog(
                    item: item.copyWith(id: '', name: '${item.name} (نسخة)'),
                    isDuplicate: true,
                  ),
                );
              } else if (v == 'delete') {
                _confirmDelete(context, item);
              }
            },
            itemBuilder: (_) => [
              const PopupMenuItem(value: 'edit', child: ListTile(
                dense: true, contentPadding: EdgeInsets.zero,
                leading: Icon(Icons.edit_outlined, size: 18),
                title: Text('تعديل'),
              )),
              const PopupMenuItem(value: 'copy', child: ListTile(
                dense: true, contentPadding: EdgeInsets.zero,
                leading: Icon(Icons.copy_outlined, size: 18),
                title: Text('نسخ'),
              )),
              const PopupMenuItem(value: 'delete', child: ListTile(
                dense: true, contentPadding: EdgeInsets.zero,
                leading: Icon(Icons.delete_outline, size: 18, color: AppColors.error),
                title: Text('حذف', style: TextStyle(color: AppColors.error)),
              )),
            ],
          ),
        ],
      ),
    ).animate(delay: Duration(milliseconds: index * 40)).fadeIn();
  }

  Widget _placeholder() => Container(
        width: 48, height: 48, color: AppColors.surfaceLight,
        child: Icon(Icons.restaurant, color: AppColors.textHint, size: 20),
      );

  void _confirmDelete(BuildContext context, MenuItemModel item) {
    showDialog(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('حذف العنصر'),
        content: Text('هل تريد حذف "${item.name}"؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('إلغاء')),
          TextButton(
            onPressed: () {
              Navigator.pop(dialogContext);
              runOrShowError(context, () => MenuService.deleteMenuItem(item.id),
                  successMessage: 'تم حذف الصنف');
              MenuService.deleteItemImageIfUnused(item.imageUrl, item.id);
            },
            child: const Text('حذف', style: TextStyle(color: AppColors.error)),
          ),
        ],
      ),
    );
  }
}

// ── Categories tab ────────────────────────────────────────────────────────────

class _CategoriesTab extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final catsAsync = ref.watch(adminCategoriesProvider);
    return Scaffold(
      body: catsAsync.when(
        data: (cats) {
          if (cats.isEmpty) {
            return const EmptyState(message: 'لا توجد فئات\nاضغط + لإضافة فئة', icon: Icons.category);
          }
          return ReorderableListView.builder(
            padding: const EdgeInsets.all(16),
            buildDefaultDragHandles: false,
            onReorder: (oldIndex, newIndex) {
              if (newIndex > oldIndex) newIndex--;
              final reordered = List<CategoryModel>.from(cats);
              final cat = reordered.removeAt(oldIndex);
              reordered.insert(newIndex, cat);
              MenuService.reorderCategories(reordered);
            },
            itemCount: cats.length,
            itemBuilder: (_, i) => _CategoryTile(key: ValueKey(cats[i].id), cat: cats[i], index: i),
          );
        },
        loading: () => const LoadingWidget(),
        error: (e, _) => EmptyState(message: 'خطأ: $e', icon: Icons.error),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => showDialog(
          context: context,
          builder: (_) => const _CategoryDialog(),
        ),
        child: Icon(Icons.add),
      ),
    );
  }
}

class _CategoryTile extends StatelessWidget {
  final CategoryModel cat;
  final int index;
  const _CategoryTile({super.key, required this.cat, required this.index});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.black.withValues(alpha: 0.06)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: ReorderableDragStartListener(
              index: index,
              child: Icon(Icons.drag_handle, color: AppColors.textHint, size: 18),
            ),
          ),
          const SizedBox(width: 10),
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: cat.imageUrl != null
                ? Image.network(cat.imageUrl!,
                    width: 36, height: 36, fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) =>
                        Icon(Icons.label_outline, color: AppColors.purple, size: 24))
                : Icon(Icons.label_outline, color: AppColors.purple, size: 24),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text(cat.name,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                      color: AppColors.textPrimary,
                      fontWeight: FontWeight.bold,
                      fontSize: 16)),
            ),
          ),
          const SizedBox(width: 6),
          // مكدَّسة عمودياً (مفتاح فوق، أزرار تحته) بدل صف أفقي واحد —
          // كانت تضغط عرض الاسم المتاح لدرجة التفافه بعد حرفين فقط
          Column(
            children: [
              Switch(
                value: cat.isActive,
                onChanged: (v) => MenuService.updateCategory(cat.copyWith(isActive: v)),
                materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
              ),
              const SizedBox(height: 6),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  ActionIcon(
                    icon: Icons.edit,
                    color: AppColors.textSecondary,
                    tooltip: 'تعديل',
                    onTap: () => showDialog(
                      context: context,
                      builder: (_) => _CategoryDialog(cat: cat),
                    ),
                  ),
                  const SizedBox(width: 10),
                  ActionIcon(
                    icon: Icons.delete,
                    color: AppColors.error,
                    tooltip: 'حذف',
                    onTap: () => _confirmDelete(context),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    ).animate(delay: Duration(milliseconds: index * 40)).fadeIn();
  }

  void _confirmDelete(BuildContext context) {
    showDialog(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('حذف الفئة'),
        content: Text('هل تريد حذف الفئة "${cat.name}"؟ لا يمكن حذف فئة فيها أصناف.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('إلغاء')),
          TextButton(
            onPressed: () {
              Navigator.pop(dialogContext);
              runOrShowError(context, () async {
                await MenuService.deleteCategory(cat.id);
                // بعد نجاح الحذف فقط، حتى لا تفقد فئة باقية صورتها
                await CloudinaryService.deleteImage(cat.imageUrl);
              }, successMessage: 'تم حذف الفئة');
            },
            child: const Text('حذف', style: TextStyle(color: AppColors.error)),
          ),
        ],
      ),
    );
  }
}

// ── Menu Item Dialog ──────────────────────────────────────────────────────────

class _MenuItemDialog extends ConsumerStatefulWidget {
  final MenuItemModel? item;
  final bool isDuplicate;
  const _MenuItemDialog({this.item, this.isDuplicate = false});

  @override
  ConsumerState<_MenuItemDialog> createState() => _MenuItemDialogState();
}

class _MenuItemDialogState extends ConsumerState<_MenuItemDialog>
    with SingleTickerProviderStateMixin {
  final _nameCtrl = TextEditingController();
  final _descCtrl = TextEditingController();
  final _priceCtrl = TextEditingController();
  final _discountCtrl = TextEditingController();
  final _caloriesCtrl = TextEditingController();
  String? _selectedCategoryId;
  String? _selectedCategoryName;
  bool _isAvailable = true;
  bool _isBestSeller = false;
  bool _isNew = false;
  bool _showNutritionInfo = false;
  bool _excludeBasePrice = false;
  bool _hidePrice = false;
  List<String> _allergens = [];
  bool _isSaving = false;
  String? _imageUrl;
  Uint8List? _imageBytes;
  List<OptionGroup> _optionGroups = [];
  List<String> _suggestedItemIds = [];
  String? _saveError;
  // إعدادات الصورة الشفافة
  bool _useTransparentBg = false;
  double _imageScale = 1.0;
  double _imageOffsetX = 0.0;
  double _imageOffsetY = 0.0;

  late TabController _tabCtrl;

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 3, vsync: this);
    if (widget.item != null) {
      final item = widget.item!;
      _nameCtrl.text = item.name;
      _descCtrl.text = item.description;
      _priceCtrl.text = item.price.toString();
      _discountCtrl.text = item.discountPercent?.toString() ?? '';
      _selectedCategoryId = item.categoryId;
      _selectedCategoryName = item.categoryName;
      _isAvailable = item.isAvailable;
      _isBestSeller = item.isBestSeller;
      _isNew = item.isNew;
      _imageUrl = item.imageUrl;
      _useTransparentBg = item.useTransparentBg;
      _imageScale = item.imageScale;
      _imageOffsetX = item.imageOffsetX;
      _imageOffsetY = item.imageOffsetY;
      _optionGroups = List.from(item.optionGroups);
      _suggestedItemIds = List.from(item.suggestedItemIds);
      _caloriesCtrl.text = item.calories?.toString() ?? '';
      _allergens = List.from(item.allergens);
      _showNutritionInfo = item.showNutritionInfo;
      _excludeBasePrice = item.excludeBasePrice;
      _hidePrice = item.priceHidden;
    }
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _descCtrl.dispose();
    _priceCtrl.dispose();
    _discountCtrl.dispose();
    _caloriesCtrl.dispose();
    _tabCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickImage() async {
    final result = await FilePicker.platform.pickFiles(type: FileType.image, withData: true);
    if (result != null && result.files.single.bytes != null) {
      setState(() => _imageBytes = result.files.single.bytes);
    }
  }

  // في الصنف مجموعة حجم أو أصناف: سعرها هو سعر الصنف، فلا سعر أساسي ولا خصم
  bool get _hasPriceGroup => _optionGroups.any((g) => g.setsPrice);

  // السعر الأساسي الداخل في الحساب الآن، يُضاف لخيارات مجموعة تتحول إلى حجم أو أصناف
  // حتى يبقى ما يدفعه العميل كما هو. صفر إن كان السعر من الخيارات أصلاً
  double _convertibleBasePrice({int? exceptIndex}) {
    final others = [
      for (var i = 0; i < _optionGroups.length; i++)
        if (i != exceptIndex) _optionGroups[i],
    ];
    if (_excludeBasePrice || others.any((g) => g.setsPrice)) return 0;
    final price = parseAmount(_priceCtrl.text) ?? 0;
    final discount = parseAmount(_discountCtrl.text) ?? 0;
    return discount > 0 && discount <= 100 ? price * (1 - discount / 100) : price;
  }

  Future<void> _save(List<CategoryModel> categories) async {
    final priceGroups = _optionGroups.where((g) => g.setsPrice).toList();
    if (priceGroups.length > 1) {
      setState(() => _saveError = 'لا يكون في الصنف إلا مجموعة واحدة من نوع حجم أو أصناف');
      return;
    }
    for (final g in priceGroups) {
      if (g.options.any((o) => o.priceAdjustment <= 0)) {
        setState(() => _saveError = 'كل خيار في مجموعة «${g.name}» يحتاج سعراً');
        return;
      }
    }
    if (_nameCtrl.text.isEmpty ||
        (_priceCtrl.text.isEmpty && priceGroups.isEmpty) ||
        _selectedCategoryId == null) {
      setState(() => _saveError = 'يرجى ملء جميع الحقول المطلوبة');
      return;
    }
    final price = _priceCtrl.text.trim().isEmpty ? 0.0 : parseAmount(_priceCtrl.text);
    if (price == null || price < 0) {
      setState(() => _saveError = 'السعر المُدخل غير صحيح');
      return;
    }
    double? discount;
    if (_discountCtrl.text.trim().isNotEmpty) {
      discount = parseAmount(_discountCtrl.text);
      if (discount == null || discount < 0 || discount > 100) {
        setState(() => _saveError = 'نسبة الخصم يجب أن تكون رقماً بين 0 و100');
        return;
      }
    }
    // صنف لا يُحسب له أي سعر (مثلاً حُذفت مجموعة حجمه من برجر سعره من الحجم) يُباع
    // مجاناً، فلا يُحفظ. والخادم يرفض طلبه أيضاً
    final chargedBase = _excludeBasePrice || priceGroups.isNotEmpty
        ? 0.0
        : (discount != null && discount > 0 ? price * (1 - discount / 100) : price);
    if (MenuItemModel.minimumUnitPriceOf(chargedBase: chargedBase, groups: _optionGroups) <= 0) {
      setState(() => _saveError = 'الصنف بلا سعر: أضف سعره أو مجموعة حجم بأسعارها');
      return;
    }
    int? calories;
    if (_caloriesCtrl.text.trim().isNotEmpty) {
      calories = parseWholeNumber(_caloriesCtrl.text);
      if (calories == null || calories < 0) {
        setState(() => _saveError = 'عدد السعرات المُدخل غير صحيح');
        return;
      }
    }
    setState(() => _isSaving = true);
    try {
      String? finalImageUrl = _imageUrl;
      if (_imageBytes != null) {
        finalImageUrl = await CloudinaryService.uploadImage(
            _imageBytes!, '${_nameCtrl.text.trim()}.jpg');
      }
      final newItem = MenuItemModel(
        id: widget.item?.id ?? '',
        name: _nameCtrl.text.trim(),
        description: _descCtrl.text.trim(),
        categoryId: _selectedCategoryId!,
        categoryName: _selectedCategoryName!,
        // مع مجموعة حجم أو أصناف لا يُستخدم السعر الأساسي، فيُحفظ صفراً: صفحة إدارة
        // قديمة لا تعرف نوع المجموعة لو حفظت الصنف لا تضيفه فوق سعر الحجم
        price: priceGroups.isNotEmpty ? 0 : price,
        imageUrl: finalImageUrl,
        // تعديل صنف موجود: توفره يتغير عبر الخادم بعد الحفظ، فيصل تنبيهه باسم من أوقفه
        isAvailable: widget.item != null && !widget.isDuplicate ? widget.item!.isAvailable : _isAvailable,
        sortOrder: widget.item?.sortOrder ?? 0,
        discountPercent: priceGroups.isNotEmpty ? null : discount,
        optionGroups: _optionGroups,
        isBestSeller: _isBestSeller,
        isNew: _isNew,
        suggestedItemIds: _suggestedItemIds,
        calories: calories,
        allergens: _allergens,
        showNutritionInfo: _showNutritionInfo,
        excludeBasePrice: _excludeBasePrice,
        hidePrice: _excludeBasePrice && _hidePrice,
        useTransparentBg: _useTransparentBg,
        imageScale: _imageScale,
        imageOffsetX: _imageOffsetX,
        imageOffsetY: _imageOffsetY,
      );
      if (widget.item != null && !widget.isDuplicate) {
        await MenuService.updateMenuItem(newItem, original: widget.item!);
        if (_isAvailable != widget.item!.isAvailable) {
          await MenuService.toggleItemAvailability(widget.item!.id, _isAvailable);
        }
        // حذف الصورة القديمة من Cloudinary بعد نجاح استبدالها فعلياً (وليس عند
        // التكرار — النسخة المكرَّرة تشارك نفس الصورة حتى تُغيَّر لاحقاً)
        if (_imageBytes != null && widget.item!.imageUrl != null && widget.item!.imageUrl != finalImageUrl) {
          MenuService.deleteItemImageIfUnused(widget.item!.imageUrl, widget.item!.id);
        }
      } else {
        await MenuService.addMenuItem(newItem);
      }
      if (mounted) Navigator.pop(context);
    } catch (e) {
      if (mounted) setState(() => _saveError = e.toString());
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final catsAsync = ref.watch(adminCategoriesProvider);
    return Dialog(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 560, maxHeight: 780),
        child: catsAsync.when(
          data: (categories) => Column(
            children: [
              // Header
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
                decoration: BoxDecoration(
                  gradient: AppColors.primaryGradient,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
                ),
                child: Row(
                  children: [
                    Flexible(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            widget.isDuplicate ? 'نسخة صنف' : widget.item != null ? AppStrings.editItem : AppStrings.addItem,
                            style: TextStyle(
                                color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
                          ),
                          if (widget.item != null && widget.item!.name.isNotEmpty)
                            Text(
                              widget.item!.name,
                              style: TextStyle(color: Colors.white70, fontSize: 13),
                              overflow: TextOverflow.ellipsis,
                            ),
                        ],
                      ),
                    ),
                    const Spacer(),
                    IconButton(
                      onPressed: () => Navigator.pop(context),
                      icon: Icon(Icons.close, color: Colors.white),
                    ),
                  ],
                ),
              ),
              TabBar(
                controller: _tabCtrl,
                tabs: const [
                  Tab(text: 'التفاصيل'),
                  Tab(text: 'الخيارات'),
                  Tab(text: 'الاقتراحات'),
                ],
              ),
              Expanded(
                child: TabBarView(
                  controller: _tabCtrl,
                  children: [
                    // ── Tab 1: details ──
                    _buildDetailsTab(categories),
                    // ── Tab 2: option groups ──
                    _buildOptionsTab(),
                    // ── Tab 3: suggestions (frequently ordered with) ──
                    _buildSuggestionsTab(),
                  ],
                ),
              ),
              // Error message
              if (_saveError != null)
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Colors.red.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: Colors.red.withValues(alpha: 0.4)),
                    ),
                    child: Text(_saveError!,
                        style: TextStyle(color: Colors.red, fontSize: 12)),
                  ),
                ),
              // Save button
              Padding(
                padding: const EdgeInsets.all(16),
                child: ElevatedButton(
                  onPressed: _isSaving ? null : () => _save(categories),
                  style: ElevatedButton.styleFrom(
                      minimumSize: const Size(double.infinity, 48)),
                  child: _isSaving
                      ? const SizedBox(
                          width: 20, height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : Text(widget.item != null ? AppStrings.save : AppStrings.add),
                ),
              ),
            ],
          ),
          loading: () => const LoadingWidget(),
          error: (e, _) => Text('خطأ: $e'),
        ),
      ),
    );
  }

  Widget _buildDetailsTab(List<CategoryModel> categories) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Image
          GestureDetector(
            onTap: _pickImage,
            child: Container(
              height: 120,
              decoration: BoxDecoration(
                color: AppColors.surfaceLight,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppColors.purpleDark),
              ),
              child: _imageBytes != null
                  ? ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Image.memory(_imageBytes!, fit: BoxFit.cover))
                  : _imageUrl != null
                      ? ClipRRect(
                          borderRadius: BorderRadius.circular(12),
                          child: Image.network(_imageUrl!, fit: BoxFit.cover))
                      : Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.add_photo_alternate, color: AppColors.textHint, size: 36),
                            const SizedBox(height: 6),
                            Text('اضغط لرفع صورة',
                                style: TextStyle(color: AppColors.textHint, fontSize: 13)),
                          ],
                        ),
            ),
          ),
          // ── إعدادات الصورة الشفافة ──────────────────────────────────────────
          if (_imageUrl != null || _imageBytes != null) ...[
            const SizedBox(height: 10),
            _ImageBgSection(
              imageUrl: _imageUrl,
              imageBytes: _imageBytes,
              useTransparentBg: _useTransparentBg,
              scale: _imageScale,
              offsetX: _imageOffsetX,
              offsetY: _imageOffsetY,
              onToggle: (v) => setState(() => _useTransparentBg = v),
              onScaleChanged: (v) => setState(() => _imageScale = v),
              onOffsetChanged: (x, y) => setState(() {
                _imageOffsetX = x;
                _imageOffsetY = y;
              }),
            ),
          ],
          const SizedBox(height: 14),
          TextField(
            controller: _nameCtrl,
            autofocus: true,
            style: TextStyle(color: AppColors.textPrimary),
            decoration: const InputDecoration(labelText: 'اسم العنصر *'),
          ),
          const SizedBox(height: 10),
          TextField(
            controller: _descCtrl,
            maxLines: 2,
            style: TextStyle(color: AppColors.textPrimary),
            decoration: const InputDecoration(labelText: 'الوصف'),
          ),
          const SizedBox(height: 10),
          DropdownButtonFormField<String>(
            initialValue: _selectedCategoryId,
            dropdownColor: AppColors.surface,
            style: TextStyle(color: AppColors.textPrimary),
            decoration: const InputDecoration(labelText: 'الفئة *'),
            items: categories
                .where((c) => c.isActive)
                .map((c) => DropdownMenuItem(value: c.id, child: Text(c.name)))
                .toList(),
            onChanged: (v) {
              setState(() {
                _selectedCategoryId = v;
                _selectedCategoryName =
                    categories.firstWhere((c) => c.id == v).name;
              });
            },
          ),
          if (!_hasPriceGroup) ...[
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _priceCtrl,
                  keyboardType: TextInputType.number,
                  style: TextStyle(color: AppColors.textPrimary),
                  decoration: const InputDecoration(
                      labelText: 'السعر *', suffix: Text(AppStrings.sar)),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: TextField(
                  controller: _discountCtrl,
                  keyboardType: TextInputType.number,
                  style: TextStyle(color: AppColors.textPrimary),
                  decoration: const InputDecoration(labelText: 'الخصم %', hintText: '10'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('عدم احتساب سعر الصنف:',
                        style: TextStyle(color: AppColors.textSecondary)),
                  ],
                ),
              ),
              Switch(
                value: _excludeBasePrice,
                onChanged: (v) => setState(() => _excludeBasePrice = v),
              ),
            ],
          ),
          // الإخفاء متاح فقط مع عدم الاحتساب: لا يُحسب على العميل سعر لا يراه
          if (_excludeBasePrice)
            Row(
              children: [
                Expanded(
                  child: Text('إخفاء سعر الصنف من المنيو وصفحة الصنف:',
                      style: TextStyle(color: AppColors.textSecondary)),
                ),
                Switch(
                  value: _hidePrice,
                  onChanged: (v) => setState(() => _hidePrice = v),
                ),
              ],
            ),
          ],
          Row(
            children: [
              Text('متوفر:', style: TextStyle(color: AppColors.textSecondary)),
              const Spacer(),
              Switch(
                value: _isAvailable,
                onChanged: (v) => setState(() => _isAvailable = v),
              ),
            ],
          ),
          Row(
            children: [
              Text('الأكثر مبيعاً:', style: TextStyle(color: AppColors.textSecondary)),
              const Spacer(),
              Switch(
                value: _isBestSeller,
                onChanged: (v) => setState(() => _isBestSeller = v),
              ),
            ],
          ),
          Row(
            children: [
              Text('جديد:', style: TextStyle(color: AppColors.textSecondary)),
              const Spacer(),
              Switch(
                value: _isNew,
                onChanged: (v) => setState(() => _isNew = v),
              ),
            ],
          ),
          const Divider(height: 12),
          ExpansionTile(
            title: Text('السعرات الحرارية ومسبّبات الحساسية',
                style: TextStyle(
                    color: AppColors.textPrimary, fontWeight: FontWeight.bold, fontSize: 14)),
            tilePadding: EdgeInsets.zero,
            childrenPadding: const EdgeInsets.only(top: 8),
            expandedCrossAxisAlignment: CrossAxisAlignment.start,
            shape: const Border(),
            collapsedShape: const Border(),
            children: [
              TextField(
                controller: _caloriesCtrl,
                keyboardType: TextInputType.number,
                style: TextStyle(color: AppColors.textPrimary),
                decoration: const InputDecoration(labelText: 'السعرات الحرارية', hintText: '450'),
              ),
              const SizedBox(height: 12),
              Text('مسبّبات الحساسية',
                  style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: kAllergens.entries.map((entry) {
                  final selected = _allergens.contains(entry.key);
                  return FilterChip(
                    label: Text(entry.value),
                    selected: selected,
                    onSelected: (v) => setState(() {
                      if (v) {
                        _allergens = [..._allergens, entry.key];
                      } else {
                        _allergens = _allergens.where((a) => a != entry.key).toList();
                      }
                    }),
                  );
                }).toList(),
              ),
              const SizedBox(height: 4),
              Row(
                children: [
                  Expanded(
                    child: Text('إظهار هذه المعلومات للعميل',
                        style: TextStyle(color: AppColors.textSecondary)),
                  ),
                  Switch(
                    value: _showNutritionInfo,
                    onChanged: (v) => setState(() => _showNutritionInfo = v),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildOptionsTab() {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Row(
            children: [
              Text(
                'مجموعات الخيارات',
                style: TextStyle(
                    color: AppColors.textPrimary,
                    fontWeight: FontWeight.bold,
                    fontSize: 15),
              ),
              const Spacer(),
              IconButton(
                onPressed: () => _copyOptionsFromItem(context),
                icon: Icon(Icons.copy_all_outlined, size: 20),
                tooltip: 'جلب الخيارات من صنف آخر',
                color: AppColors.purple,
              ),
              TextButton.icon(
                onPressed: _addOptionGroup,
                icon: Icon(Icons.add, size: 18),
                label: const Text('إضافة مجموعة'),
              ),
            ],
          ),
        ),
        if (_optionGroups.isEmpty)
          Expanded(
            child: Center(
              child: Text(
                'لا توجد خيارات\nاضغط "إضافة مجموعة" لإضافة خيارات',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppColors.textHint),
              ),
            ),
          )
        else
          Expanded(
            child: ReorderableListView(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              buildDefaultDragHandles: false,
              onReorder: (oldIdx, newIdx) {
                setState(() {
                  if (newIdx > oldIdx) newIdx--;
                  final g = _optionGroups.removeAt(oldIdx);
                  _optionGroups.insert(newIdx, g);
                });
              },
              children: _optionGroups.asMap().entries.map((e) {
                final i = e.key;
                final group = e.value;
                return _OptionGroupTile(
                  key: ValueKey(group.id),
                  index: i,
                  group: group,
                  onEdit: () => _editOptionGroup(i),
                  onDelete: () => setState(() => _optionGroups.removeAt(i)),
                );
              }).toList(),
            ),
          ),
      ],
    );
  }

  void _addOptionGroup() async {
    final result = await showDialog<OptionGroup>(
      context: context,
      builder: (_) => _OptionGroupDialog(
        itemName: _nameCtrl.text.trim(),
        basePrice: _convertibleBasePrice(),
        otherPriceGroup: _hasPriceGroup,
      ),
    );
    if (result != null) setState(() => _optionGroups.add(result));
  }

  void _editOptionGroup(int index) async {
    final result = await showDialog<OptionGroup>(
      context: context,
      builder: (_) => _OptionGroupDialog(
        group: _optionGroups[index],
        itemName: _nameCtrl.text.trim(),
        basePrice: _convertibleBasePrice(exceptIndex: index),
        otherPriceGroup: [
          for (var i = 0; i < _optionGroups.length; i++)
            if (i != index) _optionGroups[i],
        ].any((g) => g.setsPrice),
      ),
    );
    if (result != null) setState(() => _optionGroups[index] = result);
  }

  // ينسخ خيارات صنف آخر بنفس ترتيبها، بمعرّفات جديدة، فتصبح خاصة بهذا الصنف ولا
  // يربطه بالصنف الآخر أي شيء: تعديل أحدهما لاحقاً لا يمس الآخر
  Future<void> _copyOptionsFromItem(BuildContext context) async {
    final items = await ref.read(adminMenuItemsProvider.future);
    if (!context.mounted) return;
    final sources = items
        .where((i) => i.id != widget.item?.id && i.optionGroups.isNotEmpty)
        .toList()
      ..sort((a, b) => a.name.compareTo(b.name));
    if (sources.isEmpty) {
      setState(() => _saveError = 'لا توجد أصناف أخرى لها خيارات');
      return;
    }
    final source = await showDialog<MenuItemModel>(
      context: context,
      builder: (dialogContext) => SimpleDialog(
        title: const Text('جلب الخيارات من صنف'),
        children: [
          SizedBox(
            width: 360,
            height: 420,
            child: ListView(
              children: [
                for (final item in sources)
                  ListTile(
                    title: Text(item.name),
                    subtitle: Text(
                      item.optionGroups.map((g) => g.name).join('، '),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    onTap: () => Navigator.pop(dialogContext, item),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
    if (source == null || !context.mounted) return;
    if (_optionGroups.isNotEmpty) {
      final replace = await showDialog<bool>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: const Text('استبدال الخيارات'),
          content: Text('ستُستبدل خيارات هذا الصنف الحالية بخيارات «${source.name}».'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('إلغاء')),
            TextButton(onPressed: () => Navigator.pop(dialogContext, true), child: const Text('استبدال')),
          ],
        ),
      );
      if (replace != true) return;
    }
    setState(() {
      _optionGroups
        ..clear()
        ..addAll(source.optionGroups.map((g) => OptionGroup(
              id: _uuid.v4(),
              name: g.name,
              type: g.type,
              required: g.required,
              allowQuantity: g.allowQuantity,
              kitchenControl: g.kitchenControl,
              showFree: g.showFree,
              hidePlus: g.hidePlus,
              kind: g.kind,
              options: g.options
                  .map((o) => ItemOption(
                        id: _uuid.v4(),
                        name: o.name,
                        priceAdjustment: o.priceAdjustment,
                        isAvailable: o.isAvailable,
                      ))
                  .toList(),
            )));
      _saveError = null;
    });
  }

  Widget _buildSuggestionsTab() {
    final itemsAsync = ref.watch(adminMenuItemsProvider);
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('غالباً ما يُطلب معه',
              style: TextStyle(
                  color: AppColors.textPrimary, fontWeight: FontWeight.bold, fontSize: 15)),
          const SizedBox(height: 10),
          itemsAsync.when(
            data: (items) {
              final others = items.where((i) => i.id != widget.item?.id).toList();
              if (others.isEmpty) {
                return Text('لا توجد أصناف أخرى بعد',
                    style: TextStyle(color: AppColors.textHint));
              }
              return Wrap(
                spacing: 8,
                runSpacing: 8,
                children: others.map((i) {
                  final selected = _suggestedItemIds.contains(i.id);
                  return FilterChip(
                    label: Text(i.name),
                    selected: selected,
                    onSelected: (v) => setState(() {
                      if (v) {
                        _suggestedItemIds = [..._suggestedItemIds, i.id];
                      } else {
                        _suggestedItemIds =
                            _suggestedItemIds.where((id) => id != i.id).toList();
                      }
                    }),
                  );
                }).toList(),
              );
            },
            loading: () => const LoadingWidget(),
            error: (e, _) => Text('خطأ: $e'),
          ),
        ],
      ),
    );
  }
}

// ── Option group tile ─────────────────────────────────────────────────────────

class _OptionGroupTile extends StatelessWidget {
  final int index;
  final OptionGroup group;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  const _OptionGroupTile({
    super.key,
    required this.index,
    required this.group,
    required this.onEdit,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.black.withValues(alpha: 0.06)),
      ),
      child: ExpansionTile(
        // الاسم والشارتان كانتا بصف أفقي واحد مع أزرار تعديل/حذف/سحب على
        // الطرف الآخر — في نافذة ضيقة (مثل حوار إضافة الصنف) كان هذا يضغط
        // عرض الاسم المتاح لدرجة التفافه بعد حرفين فقط. الاسم الآن سطر
        // كامل والشارتان تحته بدل مزاحمته
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(group.name,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                    color: AppColors.textPrimary, fontWeight: FontWeight.w600)),
            const SizedBox(height: 5),
            Wrap(
              spacing: 6,
              runSpacing: 4,
              children: [
                _badge(
                  group.required ? 'إجباري' : 'اختياري',
                  group.required ? AppColors.manjawi : AppColors.textHint,
                ),
                _badge(
                  group.type == OptionGroupType.single ? 'واحد' : 'متعدد',
                  AppColors.purple,
                ),
                if (group.isSize) _badge('حجم', AppColors.success),
                if (group.isUnits) _badge('أصناف', AppColors.success),
                if (group.allowQuantity && !group.isUnits)
                  _badge('قابل للزيادة', AppColors.success),
              ],
            ),
          ],
        ),
        trailing: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            ActionIcon(icon: Icons.edit, color: AppColors.textSecondary, tooltip: 'تعديل', onTap: onEdit),
            const SizedBox(width: 8),
            ActionIcon(icon: Icons.delete, color: AppColors.error, tooltip: 'حذف', onTap: onDelete),
            const SizedBox(width: 8),
            ReorderableDragStartListener(
              index: index,
              child: Icon(Icons.drag_handle, color: AppColors.textHint, size: 20),
            ),
          ],
        ),
        children: group.options.map((opt) {
          return ListTile(
            dense: true,
            leading: Icon(
              group.type == OptionGroupType.single
                  ? Icons.radio_button_unchecked
                  : Icons.check_box_outline_blank,
              color: AppColors.textHint,
              size: 18,
            ),
            title: Text(opt.name,
                style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
            trailing: opt.priceAdjustment != 0
                ? Text(
                    '${opt.priceAdjustment > 0 && !group.hidePlus ? '+' : ''}${opt.priceAdjustment.toStringAsFixed(0)} ر',
                    style: TextStyle(color: AppColors.success, fontSize: 12),
                  )
                : group.showFree
                    ? Text('مجاناً', style: TextStyle(color: AppColors.success, fontSize: 12))
                    : null,
          );
        }).toList(),
      ),
    );
  }

  Widget _badge(String text, Color color) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.15),
          borderRadius: BorderRadius.circular(5),
        ),
        child: Text(text, style: TextStyle(color: color, fontSize: 10, fontWeight: FontWeight.w600)),
      );
}

// ── Option Group Dialog ───────────────────────────────────────────────────────

class _OptionGroupDialog extends StatefulWidget {
  final OptionGroup? group;
  final String? itemName;
  // السعر الأساسي المحسوب الآن في الصنف، يُضاف لكل خيار عند تحويل المجموعة إلى حجم أو أصناف
  final double basePrice;
  // في الصنف مجموعة حجم أو أصناف غير هذه
  final bool otherPriceGroup;
  const _OptionGroupDialog({
    this.group,
    this.itemName,
    this.basePrice = 0,
    this.otherPriceGroup = false,
  });

  @override
  State<_OptionGroupDialog> createState() => _OptionGroupDialogState();
}

class _OptionGroupDialogState extends State<_OptionGroupDialog> {
  final _nameCtrl = TextEditingController();
  OptionGroupType _type = OptionGroupType.single;
  bool _required = false;
  bool _allowQuantity = false;
  bool _kitchenControl = false;
  bool _showFree = false;
  bool _hidePlus = false;
  OptionGroupKind _kind = OptionGroupKind.normal;
  // أسعار الخيارات تشمل السعر الأساسي (مجموعة حجم أو أصناف)
  bool _includesBase = false;
  List<ItemOption> _options = [];
  String? _error;

  @override
  void initState() {
    super.initState();
    if (widget.group != null) {
      _nameCtrl.text = widget.group!.name;
      _type = widget.group!.type;
      _required = widget.group!.required;
      _allowQuantity = widget.group!.allowQuantity;
      _kitchenControl = widget.group!.kitchenControl;
      _showFree = widget.group!.showFree;
      _hidePlus = widget.group!.hidePlus;
      _kind = widget.group!.kind;
      _includesBase = widget.group!.setsPrice;
      _options = List.from(widget.group!.options);
    }
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    super.dispose();
  }

  // الحجم والأصناف: سعر الخيار هو سعر الصنف كله. عند التحويل من مجموعة عادية يُضاف
  // السعر الأساسي لكل خيار (برجر لغوصة 10: سنجل 0 يصير 10، ودبل 5 يصير 15)، ويُطرح
  // عند الرجوع، فيبقى ما يدفعه العميل كما هو
  void _setKind(OptionGroupKind kind) {
    if (kind != OptionGroupKind.normal && widget.otherPriceGroup) {
      setState(() => _error = 'في هذا الصنف مجموعة حجم أو أصناف أخرى');
      return;
    }
    final base = widget.basePrice;
    setState(() {
      _error = null;
      final wantsBase = kind != OptionGroupKind.normal;
      if (base > 0 && wantsBase != _includesBase) {
        final delta = wantsBase ? base : -base;
        _options = [
          for (final o in _options) o.copyWith(priceAdjustment: o.priceAdjustment + delta),
        ];
      }
      // الرجوع إلى "عادية": علامة + تعود (كانت مخفية إجبارياً مع الحجم والأصناف)
      if (!wantsBase && _kind != OptionGroupKind.normal) _hidePlus = false;
      _includesBase = wantsBase;
      _kind = kind;
    });
  }

  void _save() {
    if (_nameCtrl.text.isEmpty || _options.isEmpty) {
      setState(() => _error = 'أضف اسم المجموعة وخياراً واحداً على الأقل');
      return;
    }
    final isSize = _kind == OptionGroupKind.size;
    final isUnits = _kind == OptionGroupKind.units;
    if ((isSize || isUnits) && _options.any((o) => o.priceAdjustment <= 0)) {
      setState(() => _error = 'كل خيار في مجموعة ${isSize ? 'الحجم' : 'الأصناف'} يحتاج سعراً');
      return;
    }
    Navigator.pop(
      context,
      OptionGroup(
        id: widget.group?.id ?? _uuid.v4(),
        name: _nameCtrl.text.trim(),
        // الحجم اختيار واحد إجباري بلا عدد، والأصناف متعددة إجبارية بعدد لكل خيار
        type: isSize
            ? OptionGroupType.single
            : isUnits
                ? OptionGroupType.multiple
                : _type,
        required: isSize || isUnits || _required,
        options: _options,
        allowQuantity: isUnits || (!isSize && _allowQuantity),
        kitchenControl: _kitchenControl,
        showFree: _showFree,
        hidePlus: isSize || isUnits || _hidePlus,
        kind: _kind,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 460, maxHeight: 620),
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                gradient: AppColors.primaryGradient,
                borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
              ),
              child: Row(
                children: [
                  Flexible(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          widget.group != null ? 'تعديل مجموعة خيارات' : 'إضافة مجموعة خيارات',
                          style: TextStyle(
                              color: Colors.white, fontWeight: FontWeight.bold, fontSize: 16),
                        ),
                        if (widget.itemName != null && widget.itemName!.isNotEmpty)
                          Text(
                            widget.itemName!,
                            style: TextStyle(color: Colors.white70, fontSize: 12),
                            overflow: TextOverflow.ellipsis,
                          ),
                      ],
                    ),
                  ),
                  const Spacer(),
                  IconButton(
                    onPressed: () => Navigator.pop(context),
                    icon: Icon(Icons.close, color: Colors.white),
                  ),
                ],
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    TextField(
                      controller: _nameCtrl,
                      autofocus: true,
                      style: TextStyle(color: AppColors.textPrimary),
                      decoration: const InputDecoration(
                          labelText: 'اسم المجموعة *',
                          hintText: 'مثال: الصوص، الحجم، الإضافات'),
                    ),
                    const SizedBox(height: 14),
                    Text('نوع المجموعة:',
                        style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: TypeChip(
                            label: 'عادية',
                            icon: Icons.tune,
                            selected: _kind == OptionGroupKind.normal,
                            onTap: () => _setKind(OptionGroupKind.normal),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TypeChip(
                            label: 'حجم',
                            icon: Icons.straighten,
                            selected: _kind == OptionGroupKind.size,
                            onTap: () => _setKind(OptionGroupKind.size),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TypeChip(
                            label: 'أصناف',
                            icon: Icons.apps,
                            selected: _kind == OptionGroupKind.units,
                            onTap: () => _setKind(OptionGroupKind.units),
                          ),
                        ),
                      ],
                    ),
                    if (_kind == OptionGroupKind.normal) ...[
                    const SizedBox(height: 14),
                    // Type selector
                    Text('نوع الاختيار:',
                        style: TextStyle(color: AppColors.textSecondary, fontSize: 13)),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: TypeChip(
                            label: 'اختيار واحد',
                            icon: Icons.radio_button_checked,
                            selected: _type == OptionGroupType.single,
                            onTap: () => setState(() => _type = OptionGroupType.single),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TypeChip(
                            label: 'اختيار متعدد',
                            icon: Icons.check_box,
                            selected: _type == OptionGroupType.multiple,
                            onTap: () => setState(() => _type = OptionGroupType.multiple),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    // Required toggle
                    Row(
                      children: [
                        Text('إجباري:',
                            style: TextStyle(color: AppColors.textSecondary)),
                        const Spacer(),
                        Switch(
                          value: _required,
                          onChanged: (v) => setState(() => _required = v),
                        ),
                      ],
                    ),
                    // Allow quantity toggle
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('السماح بزيادة العدد:',
                                  style: TextStyle(color: AppColors.textSecondary)),
                            ],
                          ),
                        ),
                        Switch(
                          value: _allowQuantity,
                          onChanged: (v) => setState(() => _allowQuantity = v),
                        ),
                      ],
                    ),
                    ],
                    // تحكم المطبخ بتوفر الخيارات
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('يتحكم المطبخ بتوفرها:',
                                  style: TextStyle(color: AppColors.textSecondary)),
                            ],
                          ),
                        ),
                        Switch(
                          value: _kitchenControl,
                          onChanged: (v) => setState(() => _kitchenControl = v),
                        ),
                      ],
                    ),
                    Row(
                      children: [
                        Text('إظهار «مجاناً» للخيار المجاني:',
                            style: TextStyle(color: AppColors.textSecondary)),
                        const Spacer(),
                        Switch(
                          value: _showFree,
                          onChanged: (v) => setState(() => _showFree = v),
                        ),
                      ],
                    ),
                    if (_kind == OptionGroupKind.normal)
                    Row(
                      children: [
                        Text('إخفاء علامة + من السعر:',
                            style: TextStyle(color: AppColors.textSecondary)),
                        const Spacer(),
                        Switch(
                          value: _hidePlus,
                          onChanged: (v) => setState(() => _hidePlus = v),
                        ),
                      ],
                    ),
                    Divider(color: AppColors.surfaceLight),
                    // Options list
                    Row(
                      children: [
                        Text('الخيارات:',
                            style: TextStyle(
                                color: AppColors.textPrimary, fontWeight: FontWeight.bold)),
                        const Spacer(),
                        TextButton.icon(
                          onPressed: _addOption,
                          icon: Icon(Icons.add, size: 16),
                          label: const Text('إضافة'),
                        ),
                      ],
                    ),
                    if (_options.isEmpty)
                      Center(
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Text('لا توجد خيارات بعد',
                              style: TextStyle(color: AppColors.textHint)),
                        ),
                      )
                    else
                      ReorderableListView(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        buildDefaultDragHandles: false,
                        onReorder: (oldIdx, newIdx) {
                          setState(() {
                            if (newIdx > oldIdx) newIdx--;
                            final opt = _options.removeAt(oldIdx);
                            _options.insert(newIdx, opt);
                          });
                        },
                        children: _options.asMap().entries.map((e) => _OptionRow(
                              key: ValueKey(e.value.id),
                              index: e.key,
                              opt: e.value,
                              fullPrice: _kind != OptionGroupKind.normal,
                              onEdit: () => _editOption(e.key),
                              onDelete: () => setState(() => _options.removeAt(e.key)),
                            )).toList(),
                      ),
                  ],
                ),
              ),
            ),
            if (_error != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 4),
                child: Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  decoration: BoxDecoration(
                    color: Colors.red.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: Colors.red.withValues(alpha: 0.35)),
                  ),
                  child: Text(_error!,
                      style: TextStyle(color: Colors.red, fontSize: 12)),
                ),
              ),
            Padding(
              padding: const EdgeInsets.all(16),
              child: ElevatedButton(
                onPressed: _save,
                style: ElevatedButton.styleFrom(
                    minimumSize: const Size(double.infinity, 44)),
                child: const Text('حفظ المجموعة'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _addOption() async {
    final result = await showDialog<ItemOption>(
      context: context,
      builder: (_) => const _ItemOptionDialog(),
    );
    if (result != null) setState(() => _options.add(result));
  }

  void _editOption(int index) async {
    final result = await showDialog<ItemOption>(
      context: context,
      builder: (_) => _ItemOptionDialog(option: _options[index]),
    );
    if (result != null) setState(() => _options[index] = result);
  }
}

class _OptionRow extends StatelessWidget {
  final int index;
  final ItemOption opt;
  // سعر الخيار هو سعر الصنف (حجم أو أصناف): بلا علامة +
  final bool fullPrice;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  const _OptionRow({
    super.key,
    required this.index,
    required this.opt,
    this.fullPrice = false,
    required this.onEdit,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 6),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: AppColors.surfaceLight),
      ),
      child: Row(
        children: [
          ReorderableDragStartListener(
            index: index,
            child: Icon(Icons.drag_handle, color: AppColors.textHint, size: 20),
          ),
          const SizedBox(width: 8),
          if (opt.hasImage) ...[
            ClipRRect(
              borderRadius: BorderRadius.circular(6),
              child: Image.network(
                CloudinaryService.optimized(opt.imageUrl, width: 96),
                width: 32,
                height: 32,
                fit: BoxFit.cover,
                errorBuilder: (_, __, ___) => const SizedBox(width: 32, height: 32),
              ),
            ),
            const SizedBox(width: 8),
          ],
          Expanded(
            child: Text(opt.name,
                style: TextStyle(color: AppColors.textPrimary, fontSize: 14)),
          ),
          if (opt.priceAdjustment != 0)
            Text(
              '${opt.priceAdjustment > 0 && !fullPrice ? '+' : ''}${opt.priceAdjustment.toStringAsFixed(0)} ر',
              style: TextStyle(color: AppColors.success, fontSize: 13),
            ),
          ActionIcon(icon: Icons.edit, color: AppColors.textSecondary, tooltip: 'تعديل', onTap: onEdit),
          const SizedBox(width: 4),
          ActionIcon(icon: Icons.close, color: AppColors.error, tooltip: 'حذف', onTap: onDelete),
        ],
      ),
    );
  }
}

// ── Single option dialog ───────────────────────────────────────────────────────

class _ItemOptionDialog extends StatefulWidget {
  final ItemOption? option;
  const _ItemOptionDialog({this.option});

  @override
  State<_ItemOptionDialog> createState() => _ItemOptionDialogState();
}

class _ItemOptionDialogState extends State<_ItemOptionDialog> {
  final _nameCtrl = TextEditingController();
  final _priceCtrl = TextEditingController();
  String? _priceError;
  // الصورة اختيارية: المحفوظة، أو جديدة تُرفع عند الحفظ
  String? _imageUrl;
  Uint8List? _imageBytes;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    if (widget.option != null) {
      _nameCtrl.text = widget.option!.name;
      _priceCtrl.text = widget.option!.priceAdjustment == 0
          ? ''
          : widget.option!.priceAdjustment.toString();
      _imageUrl = widget.option!.imageUrl;
    }
  }

  Future<void> _pickImage() async {
    final result = await FilePicker.platform.pickFiles(type: FileType.image, withData: true);
    if (result != null && result.files.single.bytes != null) {
      setState(() => _imageBytes = result.files.single.bytes);
    }
  }

  // الصورة القديمة لا تُحذف من Cloudinary هنا: الخيار لا يُحفظ إلا مع الصنف لاحقاً،
  // وإلغاء الصنف بعد حذفها يترك خياراً بصورة مفقودة
  Future<void> _submit() async {
    if (_nameCtrl.text.trim().isEmpty) return;
    // الحقل الفارغ يعني خياراً مجانياً، أما النص غير المفهوم فخطأ لا صفر
    final priceText = _priceCtrl.text.trim();
    final price = priceText.isEmpty ? 0.0 : parseAmount(priceText);
    if (price == null) {
      setState(() => _priceError = 'اكتب رقماً فقط، مثل 5 أو 2.5');
      return;
    }
    var imageUrl = _imageUrl;
    if (_imageBytes != null) {
      setState(() => _saving = true);
      try {
        imageUrl = await CloudinaryService.uploadImage(_imageBytes!, 'opt_${_nameCtrl.text.trim()}.jpg');
      } catch (e) {
        if (!mounted) return;
        setState(() => _saving = false);
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(e.toString().replaceFirst('Exception: ', '')),
          backgroundColor: AppColors.error,
        ));
        return;
      }
      if (!mounted) return;
    }
    Navigator.pop(
      context,
      ItemOption(
        id: widget.option?.id ?? _uuid.v4(),
        name: _nameCtrl.text.trim(),
        priceAdjustment: price,
        // تعديل خيار موقوف لا يعيد تشغيله
        isAvailable: widget.option?.isAvailable ?? true,
        imageUrl: imageUrl,
      ),
    );
  }

  Widget _imagePicker() {
    final hasImage = _imageBytes != null || (_imageUrl?.isNotEmpty ?? false);
    return Row(
      children: [
        GestureDetector(
          onTap: _saving ? null : _pickImage,
          child: Container(
            width: 72,
            height: 72,
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              color: AppColors.surfaceLight,
              borderRadius: BorderRadius.circular(14),
            ),
            child: _imageBytes != null
                ? Image.memory(_imageBytes!, fit: BoxFit.cover)
                : hasImage
                    ? Image.network(CloudinaryService.optimized(_imageUrl, width: 216), fit: BoxFit.cover)
                    : Icon(Icons.add_photo_alternate_outlined, color: AppColors.textHint, size: 26),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            'صورة الخيار (اختياري)',
            style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
          ),
        ),
        if (hasImage)
          TextButton(
            onPressed: _saving
                ? null
                : () => setState(() {
                      _imageBytes = null;
                      _imageUrl = null;
                    }),
            child: Text('إزالة', style: TextStyle(color: AppColors.error)),
          ),
      ],
    );
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _priceCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text(widget.option != null ? 'تعديل خيار' : 'إضافة خيار'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          TextField(
            controller: _nameCtrl,
            autofocus: true,
            style: TextStyle(color: AppColors.textPrimary),
            decoration: const InputDecoration(
                labelText: 'اسم الخيار *', hintText: 'مثال: كاتشب، جبنة إضافية'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _priceCtrl,
            keyboardType: const TextInputType.numberWithOptions(signed: true, decimal: true),
            style: TextStyle(color: AppColors.textPrimary),
            decoration: InputDecoration(
              labelText: 'فرق السعر (ريال)',
              hintText: '0 = مجاني · 5 = يُضاف · -2 = يُخصم',
              suffix: const Text(AppStrings.sar),
              errorText: _priceError,
            ),
          ),
          const SizedBox(height: 14),
          _imagePicker(),
        ],
      ),
      actions: [
        TextButton(onPressed: _saving ? null : () => Navigator.pop(context), child: const Text('إلغاء')),
        ElevatedButton(
          onPressed: _saving ? null : _submit,
          child: _saving
              ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
              : Text(widget.option != null ? AppStrings.save : AppStrings.add),
        ),
      ],
    );
  }
}

// ── Category Dialog ───────────────────────────────────────────────────────────

class _CategoryDialog extends ConsumerStatefulWidget {
  final CategoryModel? cat;
  const _CategoryDialog({this.cat});

  @override
  ConsumerState<_CategoryDialog> createState() => _CategoryDialogState();
}

class _CategoryDialogState extends ConsumerState<_CategoryDialog> {
  final _nameCtrl = TextEditingController();
  final _iconCtrl = TextEditingController();
  bool _isSaving = false;
  String? _imageUrl;
  Uint8List? _imageBytes;

  @override
  void initState() {
    super.initState();
    if (widget.cat != null) {
      _nameCtrl.text = widget.cat!.name;
      _iconCtrl.text = widget.cat!.icon ?? '';
      _imageUrl = widget.cat!.imageUrl;
    }
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _iconCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickImage() async {
    final result = await FilePicker.platform.pickFiles(type: FileType.image, withData: true);
    if (result != null && result.files.single.bytes != null) {
      setState(() => _imageBytes = result.files.single.bytes);
    }
  }

  Future<void> _save() async {
    if (_nameCtrl.text.isEmpty) return;
    setState(() => _isSaving = true);
    try {
      String? finalImageUrl = _imageUrl;
      if (_imageBytes != null) {
        finalImageUrl = await CloudinaryService.uploadImage(
            _imageBytes!, 'cat_${_nameCtrl.text.trim()}.jpg');
      }
      final cat = CategoryModel(
        id: widget.cat?.id ?? '',
        name: _nameCtrl.text.trim(),
        icon: _iconCtrl.text.trim().isEmpty ? null : _iconCtrl.text.trim(),
        imageUrl: finalImageUrl,
        sortOrder: widget.cat?.sortOrder ?? 0,
        isActive: widget.cat?.isActive ?? true,
      );
      if (widget.cat != null) {
        await MenuService.updateCategory(cat);
        if (_imageBytes != null &&
            widget.cat!.imageUrl != null &&
            widget.cat!.imageUrl != finalImageUrl) {
          CloudinaryService.deleteImage(widget.cat!.imageUrl);
        }
      } else {
        await MenuService.addCategory(cat);
      }
      if (mounted) Navigator.pop(context);
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text(widget.cat != null ? 'تعديل الفئة' : 'إضافة فئة'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          GestureDetector(
            onTap: _pickImage,
            child: Container(
              width: 88,
              height: 88,
              decoration: BoxDecoration(
                color: AppColors.surfaceLight,
                borderRadius: BorderRadius.circular(44),
                border: Border.all(color: AppColors.purpleDark),
              ),
              child: _imageBytes != null
                  ? ClipOval(child: Image.memory(_imageBytes!, fit: BoxFit.contain))
                  : _imageUrl != null
                      ? ClipOval(child: Image.network(_imageUrl!, fit: BoxFit.contain))
                      : Icon(Icons.add_photo_alternate, color: AppColors.textHint, size: 28),
            ),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _nameCtrl,
            autofocus: true,
            style: TextStyle(color: AppColors.textPrimary),
            decoration: const InputDecoration(labelText: 'اسم الفئة *'),
          ),
        ],
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text(AppStrings.cancel)),
        ElevatedButton(
          onPressed: _isSaving ? null : _save,
          child: Text(widget.cat != null ? AppStrings.save : AppStrings.add),
        ),
      ],
    );
  }
}

// ── قسم إعدادات الخلفية الشفافة للصورة ───────────────────────────────────────

class _ImageBgSection extends ConsumerStatefulWidget {
  final String? imageUrl;
  final Uint8List? imageBytes;
  final bool useTransparentBg;
  final double scale;
  final double offsetX;
  final double offsetY;
  final ValueChanged<bool> onToggle;
  final ValueChanged<double> onScaleChanged;
  final void Function(double x, double y) onOffsetChanged;

  const _ImageBgSection({
    required this.imageUrl,
    required this.imageBytes,
    required this.useTransparentBg,
    required this.scale,
    required this.offsetX,
    required this.offsetY,
    required this.onToggle,
    required this.onScaleChanged,
    required this.onOffsetChanged,
  });

  @override
  ConsumerState<_ImageBgSection> createState() => _ImageBgSectionState();
}

class _ImageBgSectionState extends ConsumerState<_ImageBgSection> {
  static const double _previewSize = 140.0;

  @override
  Widget build(BuildContext context) {
    final theme = ref.watch(appThemeProvider);
    final bgColor = Color(theme.transparentItemBgColor);

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.surfaceLight.withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.purple.withValues(alpha: 0.2)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.auto_fix_high, size: 16, color: AppColors.purple),
              const SizedBox(width: 6),
              Text('خلفية شفافة',
                  style: TextStyle(
                      color: AppColors.textPrimary,
                      fontSize: 13,
                      fontWeight: FontWeight.w700)),
              const Spacer(),
              Switch(
                value: widget.useTransparentBg,
                onChanged: widget.onToggle,
                activeColor: AppColors.purple,
              ),
            ],
          ),
          if (widget.useTransparentBg) ...[
            // تلميح: اللون يُعدَّل من شاشة المظهر
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(
                children: [
                  Container(
                    width: 16,
                    height: 16,
                    decoration: BoxDecoration(
                      color: bgColor,
                      borderRadius: BorderRadius.circular(4),
                      border: Border.all(color: AppColors.textHint.withValues(alpha: 0.3)),
                    ),
                  ),
                ],
              ),
            ),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // معاينة تفاعلية
                Column(
                  children: [
                    Text('معاينة، اسحب لضبط الموضع',
                        style: TextStyle(color: AppColors.textHint, fontSize: 10)),
                    const SizedBox(height: 4),
                    GestureDetector(
                      onPanUpdate: (d) => widget.onOffsetChanged(
                        widget.offsetX + d.delta.dx,
                        widget.offsetY + d.delta.dy,
                      ),
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(10),
                        child: SizedBox(
                          width: _previewSize,
                          height: _previewSize,
                          child: Container(
                            color: bgColor,
                            child: ClipRect(
                              child: Transform.translate(
                                offset: Offset(widget.offsetX, widget.offsetY),
                                child: Transform.scale(
                                  scale: widget.scale,
                                  child: widget.imageBytes != null
                                      ? Image.memory(widget.imageBytes!, fit: BoxFit.contain)
                                      : Image.network(widget.imageUrl!, fit: BoxFit.contain),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    TextButton.icon(
                      onPressed: () {
                        widget.onOffsetChanged(0, 0);
                        widget.onScaleChanged(1.0);
                      },
                      icon: Icon(Icons.refresh, size: 14, color: AppColors.textHint),
                      label: Text('إعادة ضبط',
                          style: TextStyle(color: AppColors.textHint, fontSize: 11)),
                      style: TextButton.styleFrom(
                          minimumSize: Size.zero, padding: EdgeInsets.zero),
                    ),
                  ],
                ),
                const SizedBox(width: 14),
                // شريط التكبير
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('حجم الصورة  ×${widget.scale.toStringAsFixed(1)}',
                          style: TextStyle(color: AppColors.textSecondary, fontSize: 11)),
                      SliderTheme(
                        data: SliderThemeData(
                          thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 7),
                          overlayShape: const RoundSliderOverlayShape(overlayRadius: 14),
                          activeTrackColor: AppColors.purple,
                          thumbColor: AppColors.purple,
                          inactiveTrackColor: AppColors.surfaceLight,
                          trackHeight: 3,
                        ),
                        child: Slider(
                          value: widget.scale.clamp(0.3, 3.0),
                          min: 0.3,
                          max: 3.0,
                          divisions: 27,
                          onChanged: widget.onScaleChanged,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

// ── شريحة فئة مدمجة وأنيقة ────────────────────────────────────────────────────

class _CatChip extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _CatChip({required this.label, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        margin: const EdgeInsets.only(left: 6),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          gradient: selected
              ? LinearGradient(
                  colors: [AppColors.purpleDark, AppColors.purple],
                  begin: Alignment.topRight,
                  end: Alignment.bottomLeft,
                )
              : null,
          color: selected ? null : AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(20),
          boxShadow: selected
              ? [
                  BoxShadow(
                    color: AppColors.purple.withValues(alpha: 0.3),
                    blurRadius: 6,
                    offset: const Offset(0, 2),
                  )
                ]
              : null,
        ),
        child: Text(
          label,
          style: TextStyle(
            color: selected ? Colors.white : AppColors.textSecondary,
            fontSize: 11,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
          ),
        ),
      ),
    );
  }
}

// ─── تبويب التركيبات ──────────────────────────────────────────────────────────

final _combosStreamProvider = StreamProvider<List<ComboModel>>((ref) {
  return ComboService.streamCombos();
});

class _CombosTab extends ConsumerWidget {
  const _CombosTab();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final combosAsync = ref.watch(_combosStreamProvider);
    return Scaffold(
      floatingActionButton: FloatingActionButton(
        backgroundColor: AppColors.purple,
        tooltip: 'تركيبة جديدة',
        onPressed: () => _showComboDialog(context, ref),
        child: const Icon(Icons.add, color: Colors.white),
      ),
      body: combosAsync.when(
        data: (combos) {
          if (combos.isEmpty) {
            return const EmptyState(
              message: 'لا توجد تركيبات بعد\nاضغط + لإضافة تركيبة',
              icon: Icons.layers_outlined,
            );
          }
          return ListView.builder(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 90),
            itemCount: combos.length,
            itemBuilder: (_, i) => _ComboManageTile(
              combo: combos[i],
              onEdit: () => _showComboDialog(context, ref, combo: combos[i]),
              onDelete: () => _confirmDeleteCombo(context, combos[i]),
              onToggle: (active) => ComboService.save(combos[i].copyWith(isActive: active)),
            ),
          );
        },
        loading: () => const LoadingWidget(),
        error: (e, _) => EmptyState(message: 'خطأ: $e', icon: Icons.error),
      ),
    );
  }

  Future<void> _showComboDialog(BuildContext context, WidgetRef ref, {ComboModel? combo}) async {
    await showDialog(
      context: context,
      builder: (_) => _ComboEditDialog(combo: combo, ref: ref),
    );
  }

  Future<void> _confirmDeleteCombo(BuildContext context, ComboModel combo) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('حذف التركيبة'),
        content: Text('هل تريد حذف "${combo.name}"؟'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(_, false), child: const Text('إلغاء')),
          TextButton(
            onPressed: () => Navigator.pop(_, true),
            child: Text('حذف', style: TextStyle(color: AppColors.error)),
          ),
        ],
      ),
    );
    if (ok == true) await ComboService.delete(combo.id);
  }
}

class _ComboManageTile extends StatelessWidget {
  final ComboModel combo;
  final VoidCallback onEdit;
  final VoidCallback onDelete;
  final void Function(bool) onToggle;

  const _ComboManageTile({
    required this.combo,
    required this.onEdit,
    required this.onDelete,
    required this.onToggle,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: combo.isActive
              ? AppColors.purple.withOpacity(0.18)
              : AppColors.divider,
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: AppColors.purple.withOpacity(0.1),
              borderRadius: BorderRadius.circular(10),
            ),
            child: combo.imageUrl != null
                ? ClipRRect(
                    borderRadius: BorderRadius.circular(10),
                    child: Image.network(combo.imageUrl!, fit: BoxFit.cover))
                : Icon(Icons.layers_outlined, color: AppColors.purple, size: 24),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(combo.name,
                    style: TextStyle(
                        fontWeight: FontWeight.bold,
                        color: AppColors.textPrimary,
                        fontSize: 14)),
                const SizedBox(height: 2),
                Text(
                  '${combo.items.length} صنف · ${combo.price.toStringAsFixed(2)} ر.س',
                  style: TextStyle(color: AppColors.textSecondary, fontSize: 12),
                ),
              ],
            ),
          ),
          Switch(
            value: combo.isActive,
            activeColor: AppColors.purple,
            onChanged: onToggle,
          ),
          PopupMenuButton<String>(
            color: AppColors.surface,
            icon: Icon(Icons.more_vert, color: AppColors.textHint, size: 20),
            onSelected: (v) {
              if (v == 'edit') onEdit();
              if (v == 'delete') onDelete();
            },
            itemBuilder: (_) => [
              const PopupMenuItem(value: 'edit', child: Text('تعديل')),
              const PopupMenuItem(value: 'delete', child: Text('حذف')),
            ],
          ),
        ],
      ),
    );
  }
}

class _ComboEditDialog extends ConsumerStatefulWidget {
  final ComboModel? combo;
  final WidgetRef ref;
  const _ComboEditDialog({this.combo, required this.ref});

  @override
  ConsumerState<_ComboEditDialog> createState() => _ComboEditDialogState();
}

class _ComboEditDialogState extends ConsumerState<_ComboEditDialog> {
  final _nameCtrl = TextEditingController();
  final _descCtrl = TextEditingController();
  final _priceCtrl = TextEditingController();
  final _newNameCtrl = TextEditingController();
  bool _isActive = true;
  List<ComboItemRef> _items = [];
  List<String> _optionItemIds = [];
  List<String> _linkedItemIds = [];
  List<String> _includedNames = [];
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final c = widget.combo;
    if (c != null) {
      _nameCtrl.text = c.name;
      _descCtrl.text = c.description ?? '';
      _priceCtrl.text = c.price.toStringAsFixed(2);
      _isActive = c.isActive;
      _items = List.from(c.items);
      _optionItemIds = List.from(c.optionItemIds);
      _linkedItemIds = List.from(c.linkedItemIds);
      _includedNames = List.from(c.includedNames);
    }
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _descCtrl.dispose();
    _priceCtrl.dispose();
    _newNameCtrl.dispose();
    super.dispose();
  }

  String? _formError;

  void _addIncludedName() {
    final name = _newNameCtrl.text.trim();
    if (name.isEmpty || _includedNames.contains(name)) return;
    setState(() {
      _includedNames.add(name);
      _newNameCtrl.clear();
    });
  }

  Future<void> _save() async {
    if (_nameCtrl.text.trim().isEmpty) return;
    final price = parseAmount(_priceCtrl.text);
    if (price == null || price <= 0) {
      setState(() => _formError = 'اكتب سعراً صحيحاً أكبر من صفر');
      return;
    }
    if (_items.isEmpty) {
      setState(() => _formError = 'أضف صنفاً واحداً على الأقل للتركيبة');
      return;
    }
    setState(() {
      _formError = null;
      _saving = true;
    });
    try {
      await ComboService.save(ComboModel(
        id: widget.combo?.id ?? '',
        name: _nameCtrl.text.trim(),
        description: _descCtrl.text.trim().isEmpty ? null : _descCtrl.text.trim(),
        imageUrl: widget.combo?.imageUrl,
        price: price,
        isActive: _isActive,
        sortOrder: widget.combo?.sortOrder ?? 0,
        items: _items,
        optionItemIds: _optionItemIds,
        linkedItemIds: _linkedItemIds,
        includedNames: _includedNames,
      ));
      if (mounted) Navigator.pop(context);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final allItems = ref.watch(adminMenuItemsProvider).valueOrNull ?? const <MenuItemModel>[];
    return AlertDialog(
      title: Text(widget.combo == null ? 'تركيبة جديدة' : 'تعديل التركيبة'),
      content: SizedBox(
        width: 420,
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              TextFormField(
                controller: _nameCtrl,
                autofocus: true,
                decoration: const InputDecoration(labelText: 'اسم التركيبة'),
              ),
              const SizedBox(height: 10),
              TextFormField(
                controller: _descCtrl,
                decoration: const InputDecoration(labelText: 'وصف (اختياري)'),
                maxLines: 2,
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Icon(Icons.check_circle_outline, size: 15, color: AppColors.purple),
                  const SizedBox(width: 6),
                  const Text('محتوى الوجبة', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                ],
              ),
              if (_includedNames.isNotEmpty)
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: _includedNames.map((name) => Chip(
                    label: Text(name, style: const TextStyle(fontSize: 12)),
                    deleteIcon: const Icon(Icons.close, size: 15),
                    onDeleted: () => setState(() => _includedNames.remove(name)),
                    backgroundColor: AppColors.purple.withOpacity(0.1),
                    side: BorderSide(color: AppColors.purple.withOpacity(0.4)),
                    padding: EdgeInsets.zero,
                    materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                  )).toList(),
                ),
              const SizedBox(height: 4),
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _newNameCtrl,
                      decoration: const InputDecoration(
                        labelText: 'اسم عنصر (مثال: بطاطس)',
                        isDense: true,
                      ),
                      onFieldSubmitted: (_) => _addIncludedName(),
                    ),
                  ),
                  IconButton(
                    icon: Icon(Icons.add_circle, color: AppColors.purple),
                    onPressed: _addIncludedName,
                  ),
                ],
              ),
              const SizedBox(height: 10),
              TextFormField(
                controller: _priceCtrl,
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                decoration: InputDecoration(
                  labelText: 'السعر (ر.س)',
                  suffixText: 'ر.س',
                  errorText: _formError,
                ),
              ),
              const SizedBox(height: 10),
              const SizedBox(height: 10),
              // الأصناف التي تظهر عليها التركيبة
              InputDecorator(
                decoration: InputDecoration(
                  labelText: 'يظهر على صنف',
                  prefixIcon: Icon(Icons.link, color: AppColors.purple, size: 20),
                  isDense: true,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (_linkedItemIds.isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 6,
                        runSpacing: 4,
                        children: _linkedItemIds.map((id) {
                          final item =
                              allItems.where((i) => i.id == id).firstOrNull;
                          return Chip(
                            label: Text(item?.name ?? id,
                                style: const TextStyle(fontSize: 12)),
                            deleteIcon: const Icon(Icons.close, size: 15),
                            onDeleted: () =>
                                setState(() => _linkedItemIds.remove(id)),
                            backgroundColor:
                                AppColors.purple.withOpacity(0.1),
                            side: BorderSide(
                                color: AppColors.purple.withOpacity(0.4)),
                            padding: EdgeInsets.zero,
                            materialTapTargetSize:
                                MaterialTapTargetSize.shrinkWrap,
                          );
                        }).toList(),
                      ),
                    ],
                    DropdownButtonHideUnderline(
                      child: DropdownButton<String>(
                        value: null,
                        hint: Text(
                          _linkedItemIds.isEmpty ? 'اختر صنفاً' : '+ أضف صنفاً آخر',
                          style: TextStyle(
                              fontSize: 13, color: AppColors.textHint),
                        ),
                        isDense: true,
                        isExpanded: true,
                        items: allItems
                            .where((i) => !_linkedItemIds.contains(i.id))
                            .map((i) => DropdownMenuItem(
                                  value: i.id,
                                  child: Text(i.name,
                                      overflow: TextOverflow.ellipsis),
                                ))
                            .toList(),
                        onChanged: (v) {
                          if (v != null && !_linkedItemIds.contains(v)) {
                            setState(() => _linkedItemIds.add(v));
                          }
                        },
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 4),
              SwitchListTile(
                value: _isActive,
                onChanged: (v) => setState(() => _isActive = v),
                title: const Text('ظاهرة للعملاء'),
                activeColor: AppColors.purple,
                contentPadding: EdgeInsets.zero,
              ),
              const Divider(),
              const Text('أصناف التركيبة', style: TextStyle(fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              ..._items.map((r) {
                final item = allItems.where((i) => i.id == r.itemId).firstOrNull;
                return ListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  leading: Icon(Icons.drag_handle, color: AppColors.textHint),
                  title: Text(item?.name ?? r.itemId,
                      style: TextStyle(color: AppColors.textPrimary, fontSize: 13)),
                  trailing: IconButton(
                    icon: Icon(Icons.remove_circle_outline, color: AppColors.error, size: 20),
                    onPressed: () => setState(() => _items.removeWhere((x) => x.itemId == r.itemId)),
                  ),
                );
              }),
              const SizedBox(height: 4),
              DropdownButtonFormField<MenuItemModel>(
                value: null,
                decoration: const InputDecoration(labelText: 'أضف صنفاً', isDense: true),
                items: allItems
                    .where((i) => !_items.any((r) => r.itemId == i.id))
                    .map((i) => DropdownMenuItem(value: i, child: Text(i.name, overflow: TextOverflow.ellipsis)))
                    .toList(),
                onChanged: (i) {
                  if (i != null && !_items.any((r) => r.itemId == i.id)) {
                    setState(() => _items.add(ComboItemRef(itemId: i.id)));
                  }
                },
              ),
              const SizedBox(height: 12),
              const Divider(),
              Row(
                children: [
                  Icon(Icons.tune, size: 16, color: AppColors.purple),
                  const SizedBox(width: 6),
                  const Text('خيارات التركيبة',
                      style: TextStyle(fontWeight: FontWeight.bold)),
                ],
              ),
              ..._optionItemIds.map((id) {
                final item = allItems.where((i) => i.id == id).firstOrNull;
                return ListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  leading: Icon(Icons.radio_button_checked,
                      color: AppColors.purple, size: 18),
                  title: Text(item?.name ?? id,
                      style: TextStyle(
                          color: AppColors.textPrimary, fontSize: 13)),
                  trailing: IconButton(
                    icon: Icon(Icons.remove_circle_outline,
                        color: AppColors.error, size: 20),
                    onPressed: () =>
                        setState(() => _optionItemIds.remove(id)),
                  ),
                );
              }),
              const SizedBox(height: 4),
              DropdownButtonFormField<MenuItemModel>(
                value: null,
                decoration: const InputDecoration(
                    labelText: 'أضف خياراً', isDense: true),
                items: allItems
                    .where((i) => !_optionItemIds.contains(i.id))
                    .map((i) => DropdownMenuItem(
                        value: i,
                        child: Text(i.name,
                            overflow: TextOverflow.ellipsis)))
                    .toList(),
                onChanged: (i) {
                  if (i != null && !_optionItemIds.contains(i.id)) {
                    setState(() => _optionItemIds.add(i.id));
                  }
                },
              ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('إلغاء')),
        FilledButton(
          onPressed: _saving ? null : _save,
          child: Text(_saving ? 'جارٍ الحفظ...' : 'حفظ'),
        ),
      ],
    );
  }
}

