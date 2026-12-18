import 'dart:async';
import 'dart:js' as js;

import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/constants/app_colors.dart';
import '../../../shared/utils/format_utils.dart';
import '../../../core/constants/app_strings.dart';
import '../../../core/models/category_model.dart';
import '../../../core/models/menu_item_model.dart';
import '../../../core/models/order_model.dart';
import '../../../core/models/popup_ad_model.dart';
import '../../../core/models/promo_banner_model.dart';
import '../../../core/models/app_theme_settings.dart';
import '../../../core/providers/auth_provider.dart';
import '../../../core/providers/cart_provider.dart';
import '../../../core/providers/delivery_location_cache_provider.dart';
import '../../../core/providers/order_type_provider.dart';
import '../../../core/providers/popup_ad_provider.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../core/providers/maintenance_provider.dart';
import '../../../core/providers/app_theme_provider.dart';
import '../../../core/services/cloudinary_service.dart';
import '../../../core/models/combo_model.dart';
import '../../../core/providers/combo_cart_provider.dart';
import '../providers/menu_provider.dart';
import '../providers/orders_provider.dart';
import '../widgets/menu_item_card.dart';
import '../widgets/popup_ad_dialog.dart';
import 'combo_detail_sheet.dart';
import '../../../core/theme/k_design.dart';

class CustomerHomeScreen extends ConsumerStatefulWidget {
  const CustomerHomeScreen({super.key});

  @override
  ConsumerState<CustomerHomeScreen> createState() => _CustomerHomeScreenState();
}

class _CustomerHomeScreenState extends ConsumerState<CustomerHomeScreen> {
  final _scrollController = ScrollController();
  final _searchController = TextEditingController();
  final _searchFocusNode = FocusNode();
  final _catBarScroll = ScrollController();
  final Map<String, GlobalKey> _sectionKeys = {};
  String? _highlightedCatId;
  bool _suppressScrollDetection = false;
  bool _showInstallBanner = false;
  bool _isIosInstallable = false;
  bool _installBannerDismissed = false;
  bool _popupAdChecked = false;
  bool _pickupOnlyNoticeChecked = false;

  // إشعار "استلام فقط" — يظهر مرة واحدة عند أول دخول عندما التوصيل مغلق
  Future<void> _maybeShowPickupOnlyNotice() async {
    if (_pickupOnlyNoticeChecked) return;
    _pickupOnlyNoticeChecked = true;
    final prefs = await SharedPreferences.getInstance();
    if (prefs.getBool('seen_pickup_only_notice') == true) return;
    await prefs.setBool('seen_pickup_only_notice', true);
    if (!mounted) return;
    final d = KDesign.of(context);
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.surface,
        // في نمط الملصق تأخذ النافذة إطارها من السمة
        shape: d.modern ? null : RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        contentPadding: const EdgeInsets.fromLTRB(24, 28, 24, 20),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 60,
              height: 60,
              decoration: d.modern
                  ? BoxDecoration(color: d.fill, borderRadius: BorderRadius.circular(KDesign.radius))
                  : BoxDecoration(
                color: AppColors.purple.withValues(alpha: 0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(Icons.storefront_outlined, color: d.modern ? d.ink : AppColors.purple, size: 30),
            ),
            const SizedBox(height: 16),
            Text(
              'الاستلام من المطعم فقط',
              textAlign: TextAlign.center,
              style: TextStyle(
                color: AppColors.textPrimary,
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 10),
            Text(
              'التوصيل غير متاح حالياً.\nاطلب عبر الموقع وسنُعلمك حين يجهز طلبك لاستلامه.',
              textAlign: TextAlign.center,
              style: TextStyle(color: AppColors.textSecondary, fontSize: 14, height: 1.5),
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                style: d.modern
                    ? ElevatedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 13))
                    : ElevatedButton.styleFrom(
                  backgroundColor: AppColors.purple,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  padding: const EdgeInsets.symmetric(vertical: 13),
                ),
                onPressed: () => Navigator.pop(ctx),
                child: const Text('حسناً، فهمت', style: TextStyle(fontSize: 15)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // إعلان الأدمن المنبثق — يظهر مرة واحدة فقط لكل حملة إعلانية لكل عميل
  Future<void> _maybeShowPopupAd(PopupAdModel ad) async {
    if (_popupAdChecked) return;
    _popupAdChecked = true;
    final prefs = await SharedPreferences.getInstance();
    final seenKey = 'seen_popup_ad_${ad.id}';
    if (prefs.getBool(seenKey) == true) return;
    await prefs.setBool(seenKey, true);
    if (!mounted) return;
    final allItems = ref.read(menuItemsStreamProvider(null)).valueOrNull ?? [];
    await showPopupAdDialog(
      context,
      ad: ad,
      onTapAction: () => _handlePopupAdTap(ad, allItems),
    );
  }

  void _handlePopupAdTap(PopupAdModel ad, List<MenuItemModel> allItems) {
    switch (ad.linkType) {
      case PopupAdLinkType.category:
        if (ad.linkId != null) _selectCategory(ad.linkId);
        break;
      case PopupAdLinkType.item:
        if (ad.linkId != null) {
          final matches = allItems.where((i) => i.id == ad.linkId);
          if (matches.isNotEmpty) context.push('/item/${ad.linkId}');
        }
        break;
      case PopupAdLinkType.url:
        // الإعلانات القديمة قد تكون بدون https://
        final url = normalizeWebUrl(ad.externalUrl ?? '');
        if (url != null) {
          launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
        }
        break;
      case PopupAdLinkType.none:
        break;
    }
  }


  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
    // تحقق من توفر زر التثبيت بعد تحميل الصفحة
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _checkInstallPrompt();
      Future.delayed(const Duration(seconds: 4), _checkInstallPrompt);
    });
  }

  void _checkInstallPrompt() {
    try {
      final ready = js.context['_pwaInstallReady'] == true;
      final iosInstallable =
          js.context.callMethod('isIosSafariInstallable', []) == true;
      if (mounted &&
          (ready != _showInstallBanner || iosInstallable != _isIosInstallable)) {
        setState(() {
          _showInstallBanner = ready;
          _isIosInstallable = iosInstallable;
        });
      }
    } catch (_) {}
  }

  Future<void> _triggerInstall() async {
    try {
      js.context.callMethod('showPwaInstallPrompt', []);
    } catch (_) {}
    setState(() => _installBannerDismissed = true);
  }

  void _showIosInstallInstructions() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.surface,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Text('تثبيت التطبيق',
            style: TextStyle(color: AppColors.textPrimary, fontSize: 17)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'لتثبيت التطبيق على شاشتك الرئيسية:',
              style: TextStyle(color: AppColors.textSecondary),
            ),
            const SizedBox(height: 12),
            const _IosStep(number: '1', text: 'اضغط زر المشاركة في شريط المتصفح'),
            const SizedBox(height: 8),
            const _IosStep(number: '2', text: 'اختر "إضافة إلى الشاشة الرئيسية"'),
            const SizedBox(height: 8),
            const _IosStep(number: '3', text: 'اضغط "إضافة" للتأكيد'),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('حسناً'),
          ),
        ],
      ),
    );
    setState(() => _installBannerDismissed = true);
  }

  @override
  void dispose() {
    _scrollController.dispose();
    _searchController.dispose();
    _searchFocusNode.dispose();
    _catBarScroll.dispose();
    super.dispose();
  }

  // زر "بحث" في التنقل السفلي — يمرّر لأعلى ثم يركّز على حقل البحث
  void _focusSearch() {
    _selectCategory(null);
    Future.delayed(const Duration(milliseconds: 200), () {
      if (mounted) _searchFocusNode.requestFocus();
    });
  }

  // Detect which category section is currently in the upper viewport.
  // Runs after the frame settles — reading section positions synchronously
  // inside the scroll listener returns the *previous* frame's layout (the
  // new scroll offset hasn't been laid out yet), which is what caused the
  // highlight to only catch up a good while after the next section's title
  // had actually scrolled under the sticky bar.
  void _onScroll() {
    if (_suppressScrollDetection) return;
    if (ref.read(searchQueryProvider).isNotEmpty) return;
    WidgetsBinding.instance.addPostFrameCallback((_) => _detectVisibleSection());
  }

  void _detectVisibleSection() {
    if (!mounted || _suppressScrollDetection) return;

    String? visible;
    double best = -double.infinity;
    // حد التبديل = ارتفاع الشريط اللاصق (بحث + فئات) تماماً، بلا هامش إضافي،
    // ليتحول الإطار فور وصول عنوان القسم التالي إلى أسفل الشريط مباشرة
    const stickyBarHeight = 152.0;

    for (final entry in _sectionKeys.entries) {
      final ctx = entry.value.currentContext;
      if (ctx == null) continue;
      final box = ctx.findRenderObject() as RenderBox?;
      if (box == null || !box.hasSize) continue;
      final dy = box.localToGlobal(Offset.zero).dy;
      // The section whose header most recently crossed the top zone
      if (dy <= stickyBarHeight && dy > best) {
        best = dy;
        visible = entry.key;
      }
    }

    if (visible != null && visible != _highlightedCatId) {
      setState(() => _highlightedCatId = visible);
      _scrollCatChipIntoView(visible);
    }
  }

  // Animate the horizontal category bar to show the active chip
  void _scrollCatChipIntoView(String catId) {
    if (!_catBarScroll.hasClients) return;
    final allItems = ref.read(menuItemsStreamProvider(null)).valueOrNull ?? [];
    final cats = (ref.read(categoriesStreamProvider).valueOrNull ?? [])
        .where((c) => allItems.any((i) => i.categoryId == c.id))
        .toList();
    final idx = cats.indexWhere((c) => c.id == catId);
    if (idx < 0) return;
    const chipW = 128.0;
    final offset = idx * chipW;
    _catBarScroll.animateTo(
      offset.clamp(0.0, _catBarScroll.position.maxScrollExtent),
      duration: const Duration(milliseconds: 280),
      curve: Curves.easeOut,
    );
  }

  // Handle tapping a category chip — scroll the main list to that section
  void _selectCategory(String? catId) {
    setState(() => _highlightedCatId = catId);
    _suppressScrollDetection = true;

    if (catId == null) {
      // "الكل" tapped — scroll to top
      _scrollController
          .animateTo(0,
              duration: const Duration(milliseconds: 350),
              curve: Curves.easeInOut)
          .then((_) => _suppressScrollDetection = false);
      return;
    }

    final key = _sectionKeys[catId];
    if (key?.currentContext != null) {
      Scrollable.ensureVisible(
        key!.currentContext!,
        duration: const Duration(milliseconds: 400),
        curve: Curves.easeInOut,
        alignment: 0.0,
      ).then((_) {
        Future.delayed(
            const Duration(milliseconds: 450),
            () => _suppressScrollDetection = false);
      });
    } else {
      _suppressScrollDetection = false;
    }
  }

  // يُستدعى عند اختيار "توصيل" — يطلب إذن الموقع في لحظة الحاجة الفعلية (لا عند
  // فتح التطبيق)، ويخزّن الموقع مؤقتاً ليُعاد استخدامه فوراً في شاشة اختيار
  // موقع التوصيل لاحقاً دون تكرار الإذن أو الانتظار من جديد
  Future<void> _maybeRequestDeliveryLocation() async {
    if (ref.read(cachedDeliveryLocationProvider) != null) return;
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        return; // التحديد اليدوي على الخريطة يبقى متاحاً دائماً لاحقاً
      }
      final pos = await Geolocator.getCurrentPosition(desiredAccuracy: LocationAccuracy.high);
      if (mounted) {
        ref.read(cachedDeliveryLocationProvider.notifier).state =
            CachedLatLng(pos.latitude, pos.longitude);
      }
    } catch (_) {
      // تجاهل بصمت — لا نزعج المستخدم برسالة خطأ لطلب لم يبدأه صراحة
    }
  }

  // نقر على بانر مرتبط بفئة (ينقل للقسم، نفس منطق حبات الفئات) أو بصنف (يفتح تفاصيله مباشرة)
  void _handleBannerTap(PromoBannerModel banner, List<MenuItemModel> allItems) {
    if (banner.linkType == BannerLinkType.category && banner.linkId != null) {
      _selectCategory(banner.linkId);
    } else if (banner.linkType == BannerLinkType.item && banner.linkId != null) {
      final matches = allItems.where((i) => i.id == banner.linkId);
      if (matches.isNotEmpty) context.push('/item/${banner.linkId}');
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authProvider);
    final settingsAsync = ref.watch(settingsStreamProvider);
    final settings = ref.watch(settingsProvider);
    final isOpen = settings.openFor(tester: ref.watch(isMaintenanceTesterProvider));
    final logoUrl = settingsAsync.valueOrNull?.logoUrl;
    final coverUrl = settingsAsync.valueOrNull?.coverUrl;
    final cartCount = ref.watch(cartItemCountProvider);
    final activeOrder = ref.watch(activeOrderProvider);

    final popupAd = ref.watch(activePopupAdProvider).valueOrNull;
    if (popupAd != null && !_popupAdChecked) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _maybeShowPopupAd(popupAd));
    }

    if (!settings.deliveryEnabled && !_pickupOnlyNoticeChecked) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _maybeShowPickupOnlyNotice());
    }

    final categoriesAsync = ref.watch(categoriesStreamProvider);
    final allItemsAsync = ref.watch(menuItemsStreamProvider(null));
    final bannersAsync = ref.watch(activeBannersStreamProvider);
    final searchQuery = ref.watch(searchQueryProvider);
    final displayStyle = ref.watch(appThemeProvider).menuDisplayStyle;

    final allItems = allItemsAsync.valueOrNull ?? [];
    // الأقسام التي لا تحتوي أصنافاً لا تُعرض للعميل كأقسام مستقلة
    final categories = (categoriesAsync.valueOrNull ?? [])
        .where((c) => allItems.any((i) => i.categoryId == c.id))
        .toList();
    final banners = bannersAsync.valueOrNull ?? [];
    final bestSellers = allItems.where((i) => i.isBestSeller).toList();
    final combos = ref.watch(activeCombosProvider).valueOrNull ?? const <ComboModel>[];

    // أول تحميل فقط (لا بيانات مخزّنة بعد) — نعرض هيكلاً نابضاً بدل فراغ مفاجئ
    final isInitialLoading = (categoriesAsync.isLoading && !categoriesAsync.hasValue) ||
        (allItemsAsync.isLoading && !allItemsAsync.hasValue);
    // فشل تحميل حقيقي (لا بيانات مخزّنة مسبقاً لعرضها بدلاً منه) — يُعرض بشكل
    // مختلف تماماً عن "لا توجد أصناف" حتى لا يظهر عطل الشبكة كأن المطعم فارغ
    final hasLoadError = (categoriesAsync.hasError && !categoriesAsync.hasValue) ||
        (allItemsAsync.hasError && !allItemsAsync.hasValue);

    // Filter items by search query (flat list, no grouping during search)
    final normalizedQuery = normalizeForSearch(searchQuery);
    final filteredItems = searchQuery.isEmpty
        ? allItems
        : allItems
            .where((i) =>
                normalizeForSearch(i.name).contains(normalizedQuery) ||
                normalizeForSearch(i.description).contains(normalizedQuery))
            .toList();

    final screenWidth = MediaQuery.of(context).size.width;
    final coverImageUrl = coverUrl ?? logoUrl;

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: KDesign.of(context).modern ? AppColors.background : AppColors.surface,
        elevation: 0,
        centerTitle: false,
        shape: KDesign.of(context).modern
            ? null
            : const RoundedRectangleBorder(
                borderRadius: BorderRadius.vertical(bottom: Radius.circular(22)),
              ),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(54),
          child: _OrderTypeSelector(
            deliveryEnabled: settings.deliveryEnabled,
            selected: ref.watch(orderTypeProvider),
            onChanged: (t) {
              ref.read(orderTypeProvider.notifier).state = t;
              if (t == OrderType.delivery) _maybeRequestDeliveryLocation();
            },
          ),
        ),
        title: Row(
          children: [
            Container(
              width: 8,
              height: 8,
              decoration: BoxDecoration(
                color: isOpen
                    ? AppColors.success
                    : AppColors.error,
                shape: BoxShape.circle,
              ),
            ),
            const SizedBox(width: 6),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  settings.maintenanceMode
                      ? (isOpen ? 'وضع الصيانة · طلبك مفتوح' : 'تحت الصيانة والتحديث')
                      : isOpen ? 'مفتوح الآن' : settings.isBusy ? 'مشغول حالياً' : 'مغلق حالياً',
                  style: TextStyle(
                    color: isOpen
                        ? AppColors.success
                        : AppColors.error,
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                if (!settings.maintenanceMode) Text(
                  settings.minOrderAmount > 0
                      ? '${isOpen ? 'يغلق ${settings.closeTimeLabel}' : 'يفتح ${settings.openTimeLabel}'} · الحد الأدنى ${settings.minOrderAmount.toStringAsFixed(0)} ${AppStrings.sar}'
                      : (isOpen
                          ? 'يغلق ${settings.closeTimeLabel}'
                          : 'يفتح ${settings.openTimeLabel}'),
                  style: TextStyle(
                    color: AppColors.textHint,
                    fontSize: 10,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ],
        ),
        // زر السلة أُزيل من هنا — السلة أصبحت زراً عائماً واحداً في التنقل السفلي فقط
        actions: [
          if (user != null)
            Padding(
              padding: const EdgeInsets.only(left: 12),
              child: IconButton(
                onPressed: () => context.push('/profile'),
                icon: CircleAvatar(
                  radius: 16,
                  backgroundColor: AppColors.purpleDark,
                  child: const Icon(Icons.person_rounded, color: Colors.white, size: 18),
                ),
              ),
            ),
        ],
      ),
      body: CustomScrollView(
        controller: _scrollController,
        physics: const BouncingScrollPhysics(),
        slivers: [
          // بانر تثبيت التطبيق (PWA) — لا يظهر مع بانر الطلب النشط معاً حتى لا
          // يتزاحم بانران متشابهان بصرياً؛ أولوية العرض لبانر الطلب الأهم تشغيلياً
          if (!_installBannerDismissed &&
              activeOrder == null &&
              (_showInstallBanner || _isIosInstallable))
            SliverToBoxAdapter(
              child: _InstallBanner(
                isIos: _isIosInstallable && !_showInstallBanner,
                onInstall: _isIosInstallable && !_showInstallBanner
                    ? _showIosInstallInstructions
                    : _triggerInstall,
                onDismiss: () => setState(() => _installBannerDismissed = true),
              ),
            ),

          // Active order banner (scrolls away with content)
          if (activeOrder != null)
            SliverToBoxAdapter(
              child: GestureDetector(
                onTap: () => context.push('/track/${activeOrder.id}'),
                child: Container(
                  margin: const EdgeInsets.fromLTRB(12, 10, 12, 10),
                  padding:
                      const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [AppColors.manjawiDark, AppColors.manjawi],
                    ),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [
                      Icon(Icons.receipt_long,
                          color: Colors.white, size: 20),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          'طلبك الحالي: ${activeOrder.status.label}',
                          style: TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w600,
                            fontSize: 14,
                          ),
                        ),
                      ),
                      Icon(Icons.chevron_left,
                          color: Colors.white, size: 20),
                    ],
                  ),
                ),
              ),
            ),

          // بانر عروض متحرك يديره الأدمن — أو الغلاف الثابت كـ fallback عند عدم وجود بانرات نشطة
          SliverToBoxAdapter(
            child: _PromoCarousel(
              banners: banners,
              fallbackImageUrl: coverImageUrl,
              screenWidth: screenWidth,
              onBannerTap: (b) => _handleBannerTap(b, allItems),
            ).animate().fadeIn(duration: 380.ms).slideY(begin: -0.04, curve: Curves.easeOut),
          ),

          // قسم الأكثر مبيعاً — وضع العرض العادي فقط، وعند وجود أصناف مميزة
          if (searchQuery.isEmpty && bestSellers.isNotEmpty)
            SliverToBoxAdapter(
              child: _BestSellersSection(items: bestSellers)
                  .animate()
                  .fadeIn(duration: 380.ms, delay: 80.ms)
                  .slideY(begin: 0.05, curve: Curves.easeOut),
            ),

          // تركيبات عامة (غير مرتبطة بصنف معين) — التركيبات المرتبطة بصنف
          // تظهر مباشرة على كرت ذلك الصنف في القائمة
          if (searchQuery.isEmpty)
            Builder(builder: (_) {
              final global = combos.where((c) => c.linkedItemIds.isEmpty).toList();
              if (global.isEmpty) return const SliverToBoxAdapter(child: SizedBox.shrink());
              return SliverToBoxAdapter(
                child: _CombosSection(combos: global)
                    .animate()
                    .fadeIn(duration: 380.ms, delay: 120.ms)
                    .slideY(begin: 0.05, curve: Curves.easeOut),
              );
            }),

          // Sticky search bar + category chips — stay at top after cover scrolls away
          SliverPersistentHeader(
            pinned: true,
            delegate: _StickyBarDelegate(
              height: KDesign.of(context).modern ? 114 : 152,
              child: _SearchCategoryBar(
                searchController: _searchController,
                searchFocusNode: _searchFocusNode,
                catBarScroll: _catBarScroll,
                categories: categories,
                highlightedCatId: _highlightedCatId,
                onCategoryTap: _selectCategory,
                onSearchChanged: (v) {
                  ref.read(searchQueryProvider.notifier).state = v;
                  setState(() {});
                },
                onClearSearch: () {
                  _searchController.clear();
                  ref.read(searchQueryProvider.notifier).state = '';
                  setState(() {});
                },
              ),
            ),
          ),

          // ── Menu content ─────────────────────────────────────────────────────
          if (isInitialLoading) ...[
            const SliverToBoxAdapter(child: _MenuSkeletonLoader()),
          ] else if (hasLoadError) ...[
            SliverToBoxAdapter(
              child: _MenuErrorState(
                onRetry: () {
                  ref.invalidate(categoriesStreamProvider);
                  ref.invalidate(menuItemsStreamProvider(null));
                },
              ),
            ),
          ] else if (searchQuery.isNotEmpty) ...[
            // Search mode: flat filtered list
            if (filteredItems.isEmpty)
              const SliverToBoxAdapter(child: _EmptyState())
            else
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
                sliver: _itemsSliver(filteredItems, displayStyle),
              ),
          ] else ...[
            // Normal mode: grouped by category with section headers
            for (final cat in categories)
              ..._buildCategorySection(cat, allItems, displayStyle),
            if (allItems.isEmpty)
              const SliverToBoxAdapter(child: _EmptyState()),
          ],

          const SliverToBoxAdapter(child: SizedBox(height: 120)),
        ],
      ),

      extendBody: true,
      bottomNavigationBar: _FloatingDockNav(
        cartCount: cartCount,
        hasActiveOrder: activeOrder != null,
        onMenuTap: () => _selectCategory(null),
        onSearchTap: _focusSearch,
        // إن كان هناك طلب نشط، الزر بارز خصيصاً لهذا الطلب — الانتقال لتتبعه
        // مباشرة أدق من فتح سجل الطلبات الكامل والبحث عنه يدوياً
        onOrdersTap: () => activeOrder != null
            ? context.push('/track/${activeOrder.id}')
            : context.push('/orders'),
        onProfileTap: () => context.push('/profile'),
        onCartTap: () => context.push('/cart'),
      ),
    );
  }

  // بنية العرض المشتركة بين وضع البحث ووضع الفئات: قائمة أو شبكة أو كروت أفقية حسب إعداد الأدمن
  Widget _itemsSliver(List<MenuItemModel> items, MenuDisplayStyle style) {
    if (style == MenuDisplayStyle.horizontal) {
      return SliverToBoxAdapter(
        child: SizedBox(
          height: 216,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            itemCount: items.length,
            itemBuilder: (_, i) => Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: SizedBox(width: 140, child: MenuItemGridCard(item: items[i])),
            ),
          ),
        ),
      );
    }
    if (style == MenuDisplayStyle.grid) {
      // SliverList بصفّين بدل SliverGrid لأن التركيبات (chips) تجعل ارتفاع
      // كل كرت متغيّراً ولا يتناسب مع childAspectRatio الثابت
      final rowCount = (items.length / 2).ceil();
      return SliverList(
        delegate: SliverChildBuilderDelegate(
          (_, row) {
            final left = items[row * 2];
            final rightIdx = row * 2 + 1;
            final right = rightIdx < items.length ? items[rightIdx] : null;
            return Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: MenuItemGridCard(item: left)),
                  const SizedBox(width: 10),
                  Expanded(
                    child: right != null
                        ? MenuItemGridCard(item: right)
                        : const SizedBox.shrink(),
                  ),
                ],
              ),
            );
          },
          childCount: rowCount,
        ),
      );
    }
    return SliverList(
      delegate: SliverChildBuilderDelegate(
        (_, i) => Padding(
          padding: const EdgeInsets.only(bottom: 1),
          child: MenuItemListCard(item: items[i]),
        ),
        childCount: items.length,
      ),
    );
  }

  // Returns a header sliver + items sliver for one category
  List<Widget> _buildCategorySection(
      CategoryModel cat, List<MenuItemModel> allItems, MenuDisplayStyle displayStyle) {
    // الأصناف النافدة تُدفع لآخر القائمة دون تغيير sortOrder الأصلي في
    // قاعدة البيانات — فتعود لموضعها الطبيعي تلقائياً فور توفرها من جديد
    final catItems = allItems.where((i) => i.categoryId == cat.id).toList()
      ..sort((a, b) {
        if (a.isAvailable != b.isAvailable) return a.isAvailable ? -1 : 1;
        return a.sortOrder.compareTo(b.sortOrder);
      });
    if (catItems.isEmpty) return const [];

    // Create the GlobalKey once and reuse across rebuilds
    _sectionKeys[cat.id] ??= GlobalKey();

    final d = KDesign.of(context);
    return [
      SliverToBoxAdapter(
        child: Container(
          key: _sectionKeys[cat.id],
          padding: const EdgeInsets.fromLTRB(16, 20, 16, 8),
          child: d.modern
              // عنوان قسم كبير بلا زخرفة
              ? Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      cat.name,
                      style: TextStyle(color: d.ink, fontSize: 21, fontWeight: FontWeight.w800, letterSpacing: -0.2),
                    ),
                  ],
                )
              : Text(
                  cat.name,
                  style: TextStyle(
                    color: AppColors.textPrimary,
                    fontSize: 17,
                    fontWeight: FontWeight.bold,
                  ),
                ),
        ),
      ),
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        sliver: _itemsSliver(catItems, displayStyle),
      ),
    ];
  }
}

// ── تنقل سفلي عائم (Floating Dock) ──────────────────────────────────────────
// كبسولة داكنة متدرّجة تطفو فوق المحتوى بهوامش من الجانبين (لا حواف مستقيمة
// تلامس أطراف الشاشة)، وزر السلة الأبيض يبرز فوقها كنتوء منفصل بدل أن يكون
// أيقونة عادية ضمن الصف — تباين واضح مع أي خلفية بيضاء/بيج خلفها.

class _FloatingDockNav extends StatelessWidget {
  final int cartCount;
  final bool hasActiveOrder;
  final VoidCallback onMenuTap;
  final VoidCallback onSearchTap;
  final VoidCallback? onOrdersTap;
  final VoidCallback onProfileTap;
  final VoidCallback onCartTap;

  static const double _pillHeight = 62;
  static const double _pillBottomMargin = 10;
  static const double _cartSize = 62;
  static const double _cartOverlap = 26;
  static const double _boxHeight = _pillBottomMargin + _pillHeight - _cartOverlap + _cartSize;

  const _FloatingDockNav({
    required this.cartCount,
    required this.hasActiveOrder,
    required this.onMenuTap,
    required this.onSearchTap,
    required this.onOrdersTap,
    required this.onProfileTap,
    required this.onCartTap,
  });

  @override
  Widget build(BuildContext context) {
    if (KDesign.of(context).modern) {
      return _ModernDockNav(
        cartCount: cartCount,
        hasActiveOrder: hasActiveOrder,
        onMenuTap: onMenuTap,
        onSearchTap: onSearchTap,
        onOrdersTap: onOrdersTap,
        onProfileTap: onProfileTap,
        onCartTap: onCartTap,
      );
    }
    return SafeArea(
      top: false,
      minimum: const EdgeInsets.only(bottom: 4),
      child: SizedBox(
        height: _boxHeight,
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            Positioned(
              left: 20,
              right: 20,
              bottom: _pillBottomMargin,
              height: _pillHeight,
              child: Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [AppColors.purpleDark, AppColors.manjawiDark],
                    begin: Alignment.centerRight,
                    end: Alignment.centerLeft,
                  ),
                  borderRadius: BorderRadius.circular(_pillHeight / 2),
                  boxShadow: [
                    BoxShadow(
                      color: AppColors.purpleDark.withValues(alpha: 0.4),
                      blurRadius: 22,
                      offset: const Offset(0, 10),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: [
                    _NavIcon(icon: Icons.restaurant_menu_rounded, label: 'القائمة', active: true, onTap: onMenuTap),
                    _NavIcon(icon: Icons.search_rounded, label: 'بحث', active: false, onTap: onSearchTap),
                    const SizedBox(width: _cartSize - 6), // مساحة نتوء زر السلة
                    _NavIcon(
                      icon: Icons.receipt_long_rounded,
                      label: 'طلبي',
                      active: hasActiveOrder,
                      onTap: onOrdersTap,
                    ),
                    _NavIcon(icon: Icons.person_rounded, label: 'حسابي', active: false, onTap: onProfileTap),
                  ],
                ),
              ),
            ),
            Positioned(
              left: 0,
              right: 0,
              bottom: _pillBottomMargin + _pillHeight - _cartOverlap,
              child: Center(child: _CartFab(count: cartCount, onTap: onCartTap)),
            ),
          ],
        ),
      ),
    );
  }
}

// ── شريط سفلي حديث: أبيض بخط فاصل رفيع، والسلة دائرة داكنة بعدد برتقالي ─────
class _ModernDockNav extends StatelessWidget {
  final int cartCount;
  final bool hasActiveOrder;
  final VoidCallback onMenuTap;
  final VoidCallback onSearchTap;
  final VoidCallback? onOrdersTap;
  final VoidCallback onProfileTap;
  final VoidCallback onCartTap;

  const _ModernDockNav({
    required this.cartCount,
    required this.hasActiveOrder,
    required this.onMenuTap,
    required this.onSearchTap,
    required this.onOrdersTap,
    required this.onProfileTap,
    required this.onCartTap,
  });

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    return Container(
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        border: Border(top: d.side),
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 64,
          child: Row(
            children: [
              _ModernNavItem(icon: Icons.restaurant_menu_outlined, label: 'القائمة', active: true, onTap: onMenuTap),
              _ModernNavItem(icon: Icons.search, label: 'بحث', onTap: onSearchTap),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 10),
                child: _ModernCartButton(count: cartCount, onTap: onCartTap),
              ),
              _ModernNavItem(
                icon: Icons.receipt_long_outlined,
                label: 'طلبي',
                active: hasActiveOrder,
                onTap: onOrdersTap,
              ),
              _ModernNavItem(icon: Icons.person_outline, label: 'حسابي', onTap: onProfileTap),
            ],
          ),
        ),
      ),
    );
  }
}

class _ModernNavItem extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool active;
  final VoidCallback? onTap;

  const _ModernNavItem({required this.icon, required this.label, this.active = false, this.onTap});

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    final color = active ? d.ink : AppColors.textHint;
    return Expanded(
      child: InkWell(
        onTap: onTap,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: color, size: 22),
            const SizedBox(height: 4),
            Text(
              label,
              style: TextStyle(
                color: color,
                fontSize: 10.5,
                fontWeight: active ? FontWeight.w700 : FontWeight.w500,
              ),
            ),
            const SizedBox(height: 4),
            Container(
              width: 4,
              height: 4,
              decoration: BoxDecoration(
                color: active ? d.accent : Colors.transparent,
                shape: BoxShape.circle,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ModernCartButton extends StatelessWidget {
  final int count;
  final VoidCallback onTap;
  const _ModernCartButton({required this.count, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    return GestureDetector(
      onTap: onTap,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Container(
            width: 50,
            height: 50,
            decoration: BoxDecoration(
              color: AppColors.purple,
              shape: BoxShape.circle,
              boxShadow: d.shadow(),
            ),
            child: const Icon(Icons.shopping_bag_outlined, color: Colors.white, size: 22),
          ),
          if (count > 0)
            Positioned(
              top: -2,
              right: -2,
              child: Container(
                constraints: const BoxConstraints(minWidth: 20, minHeight: 20),
                padding: const EdgeInsets.symmetric(horizontal: 5),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: d.accent,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: AppColors.cardBackground, width: 2),
                ),
                child: Text(
                  '$count',
                  style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w800),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

// زر السلة العائم — دائرة بيضاء بارزة فوق الكبسولة الداكنة لضمان تباين قوي
class _CartFab extends StatelessWidget {
  final int count;
  final VoidCallback onTap;
  const _CartFab({required this.count, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: _FloatingDockNav._cartSize,
        height: _FloatingDockNav._cartSize,
        decoration: BoxDecoration(
          color: Colors.white,
          shape: BoxShape.circle,
          border: Border.all(color: AppColors.purple.withValues(alpha: 0.25), width: 2),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.18),
              blurRadius: 14,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Stack(
          clipBehavior: Clip.none,
          alignment: Alignment.center,
          children: [
            Icon(Icons.shopping_cart_rounded, color: AppColors.purple, size: 26),
            if (count > 0)
              Positioned(
                top: -4,
                right: -4,
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 250),
                  transitionBuilder: (child, anim) => ScaleTransition(scale: anim, child: child),
                  child: Container(
                    key: ValueKey(count),
                    padding: const EdgeInsets.all(3),
                    constraints: const BoxConstraints(minWidth: 20, minHeight: 20),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: AppColors.red,
                      shape: BoxShape.circle,
                      border: Border.all(color: Colors.white, width: 2),
                    ),
                    child: Text('$count',
                        textAlign: TextAlign.center,
                        style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                  ),
                ),
              ),
          ],
        ),
      ),
    ).animate().scale(duration: 450.ms, curve: Curves.elasticOut);
  }
}

class _NavIcon extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool active;
  final VoidCallback? onTap;

  const _NavIcon({
    required this.icon,
    required this.label,
    required this.active,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final color = active ? Colors.white : Colors.white.withValues(alpha: 0.65);
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, color: color, size: 21),
            const SizedBox(height: 3),
            Text(label,
                style: TextStyle(
                    color: color, fontSize: 10, fontWeight: active ? FontWeight.bold : FontWeight.normal)),
          ],
        ),
      ),
    );
  }
}

// ── محدد طريقة الاستلام (توصيل/استلام) ─────────────────────────────────────────

class _OrderTypeSelector extends StatelessWidget {
  final bool deliveryEnabled;
  final OrderType selected;
  final ValueChanged<OrderType> onChanged;

  const _OrderTypeSelector({
    required this.deliveryEnabled,
    required this.selected,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    if (d.modern) return _modernSelector(d);
    if (!deliveryEnabled) {
      return Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 11),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [AppColors.purpleDark, AppColors.purple, AppColors.purpleLight],
              begin: Alignment.centerRight,
              end: Alignment.centerLeft,
            ),
            borderRadius: BorderRadius.circular(12),
            boxShadow: [
              BoxShadow(
                color: AppColors.purple.withValues(alpha: 0.35),
                blurRadius: 8,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.storefront, size: 16, color: Colors.white),
              const SizedBox(width: 6),
              const Text('استلام من المطعم',
                  style: TextStyle(
                      color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700,
                      letterSpacing: 0.3)),
            ],
          ),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
      child: Container(
        padding: const EdgeInsets.all(4),
        decoration: BoxDecoration(
          color: AppColors.surfaceLight,
          borderRadius: BorderRadius.circular(14),
        ),
        child: Row(
          children: [
            Expanded(
              child: _OrderTypePill(
                icon: Icons.storefront,
                label: 'استلام',
                active: selected == OrderType.pickup,
                onTap: () => onChanged(OrderType.pickup),
              ),
            ),
            Expanded(
              child: _OrderTypePill(
                icon: Icons.delivery_dining,
                label: 'توصيل',
                active: selected == OrderType.delivery,
                onTap: () => onChanged(OrderType.delivery),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // مربعان منفصلان بإطار، والمختار برتقالي مسطح بظل صلب
  // مسار رمادي فاتح، والمختار مقطع أبيض مرتفع قليلاً
  Widget _modernSelector(KDesign d) {
    if (!deliveryEnabled) {
      return Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.storefront_outlined, size: 16, color: AppColors.textSecondary),
            const SizedBox(width: 6),
            Text(
              'استلام من المطعم',
              style: TextStyle(color: AppColors.textSecondary, fontSize: 13, fontWeight: FontWeight.w600),
            ),
          ],
        ),
      );
    }

    Widget segment(IconData icon, String label, bool active, VoidCallback onTap) => Expanded(
          child: GestureDetector(
            onTap: onTap,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              curve: Curves.easeOut,
              padding: const EdgeInsets.symmetric(vertical: 9),
              decoration: BoxDecoration(
                color: active ? AppColors.cardBackground : Colors.transparent,
                borderRadius: BorderRadius.circular(11),
                boxShadow: active
                    ? [BoxShadow(color: Colors.black.withValues(alpha: 0.08), blurRadius: 8, offset: const Offset(0, 2))]
                    : null,
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(icon, size: 17, color: active ? d.ink : AppColors.textSecondary),
                  const SizedBox(width: 6),
                  Text(
                    label,
                    style: TextStyle(
                      color: active ? d.ink : AppColors.textSecondary,
                      fontSize: 13,
                      fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                    ),
                  ),
                ],
              ),
            ),
          ),
        );

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
      child: Container(
        padding: const EdgeInsets.all(4),
        decoration: BoxDecoration(color: d.fill, borderRadius: BorderRadius.circular(14)),
        child: Row(
          children: [
            segment(Icons.storefront_outlined, 'استلام', selected == OrderType.pickup,
                () => onChanged(OrderType.pickup)),
            segment(Icons.delivery_dining_outlined, 'توصيل', selected == OrderType.delivery,
                () => onChanged(OrderType.delivery)),
          ],
        ),
      ),
    );
  }
}

class _OrderTypePill extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool active;
  final VoidCallback onTap;

  const _OrderTypePill({
    required this.icon,
    required this.label,
    required this.active,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(vertical: 9),
        decoration: BoxDecoration(
          gradient: active ? AppColors.primaryGradient : null,
          borderRadius: BorderRadius.circular(10),
          boxShadow: active
              ? [
                  BoxShadow(
                    color: AppColors.purple.withValues(alpha: 0.3),
                    blurRadius: 8,
                    offset: const Offset(0, 2),
                  ),
                ]
              : null,
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 16, color: active ? Colors.white : AppColors.textSecondary),
            const SizedBox(width: 6),
            Text(
              label,
              style: TextStyle(
                color: active ? Colors.white : AppColors.textSecondary,
                fontSize: 13,
                fontWeight: active ? FontWeight.bold : FontWeight.w600,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ── Sticky search + category bar ──────────────────────────────────────────────

class _SearchCategoryBar extends StatelessWidget {
  final TextEditingController searchController;
  final FocusNode? searchFocusNode;
  final ScrollController catBarScroll;
  final List<CategoryModel> categories;
  final String? highlightedCatId;
  final void Function(String?) onCategoryTap;
  final void Function(String) onSearchChanged;
  final VoidCallback onClearSearch;

  const _SearchCategoryBar({
    required this.searchController,
    this.searchFocusNode,
    required this.catBarScroll,
    required this.categories,
    required this.highlightedCatId,
    required this.onCategoryTap,
    required this.onSearchChanged,
    required this.onClearSearch,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        // Search field
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 8, 12, 6),
          child: TextField(
            controller: searchController,
            focusNode: searchFocusNode,
            style:
                TextStyle(color: AppColors.textPrimary, fontSize: 14),
            decoration: InputDecoration(
              hintText: AppStrings.search,
              hintStyle:
                  TextStyle(color: AppColors.textHint, fontSize: 14),
              prefixIcon: Icon(Icons.search,
                  color: AppColors.textHint, size: 20),
              suffixIcon: searchController.text.isNotEmpty
                  ? IconButton(
                      icon: Icon(Icons.close,
                          color: AppColors.textHint, size: 18),
                      onPressed: onClearSearch,
                    )
                  : null,
              contentPadding: const EdgeInsets.symmetric(vertical: 10),
              isDense: true,
            ),
            onChanged: onSearchChanged,
          ),
        ),

        if (KDesign.of(context).modern)
          _modernCategories(KDesign.of(context))
        else
        // فئات كأيقونات دائرية بصور (مع fallback متدرّج عند غياب الصورة) — تلاشٍ خفيف عند الحواف
        SizedBox(
          height: 96,
          child: ShaderMask(
            shaderCallback: (rect) => const LinearGradient(
              colors: [Colors.transparent, Colors.black, Colors.black, Colors.transparent],
              stops: [0.0, 0.05, 0.95, 1.0],
            ).createShader(rect),
            blendMode: BlendMode.dstIn,
            child: ListView.builder(
            controller: catBarScroll,
            scrollDirection: Axis.horizontal,
            padding:
                const EdgeInsets.fromLTRB(12, 8, 12, 4),
            itemCount: categories.length,
            itemBuilder: (_, i) {
              final isSelected = highlightedCatId == categories[i].id;
              final label = categories[i].name;
              final catId = categories[i].id;
              final imageUrl = categories[i].imageUrl;

              return GestureDetector(
                onTap: () => onCategoryTap(catId),
                child: Container(
                  width: 74,
                  margin: const EdgeInsets.only(left: 10),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      AnimatedContainer(
                        duration: const Duration(milliseconds: 200),
                        width: 60,
                        height: 60,
                        padding: const EdgeInsets.all(2.5),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          // حدّ محايد دائماً — بدونه تختفي الدائرة غير المحدَّدة
                          // إذا تقارب لون صورتها مع لون الخلفية
                          border: Border.all(
                            color: isSelected
                                ? AppColors.purple
                                : Colors.black.withValues(alpha: 0.1),
                            width: isSelected ? 2.4 : 1.4,
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: isSelected
                                  ? AppColors.purple.withValues(alpha: 0.35)
                                  : Colors.black.withValues(alpha: 0.08),
                              blurRadius: isSelected ? 8 : 4,
                              offset: const Offset(0, 2),
                            ),
                          ],
                        ),
                        child: ClipOval(
                          child: imageUrl != null
                              ? Image.network(
                                  CloudinaryService.optimized(imageUrl, width: 150),
                                  fit: BoxFit.contain,
                                  alignment: Alignment.center,
                                  errorBuilder: (_, __, ___) =>
                                      const _CategoryIconFallback(),
                                )
                              : const _CategoryIconFallback(),
                        ),
                      ),
                      const SizedBox(height: 5),
                      Text(
                        label,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: isSelected
                              ? AppColors.purple
                              : AppColors.textSecondary,
                          fontSize: 12,
                          fontWeight: isSelected
                              ? FontWeight.bold
                              : FontWeight.normal,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
            ),
          ),
        ),
      ],
    );
  }
}

// أقسام النمط الحديث: شرائح دائرية الأطراف، والمختارة داكنة بنص أبيض
extension on _SearchCategoryBar {
  Widget _modernCategories(KDesign d) {
    return SizedBox(
      height: 54,
      child: ListView.builder(
        controller: catBarScroll,
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.fromLTRB(12, 6, 12, 8),
        itemCount: categories.length,
        itemBuilder: (_, i) {
          final cat = categories[i];
          final selected = highlightedCatId == cat.id;
          return Padding(
            padding: const EdgeInsets.only(left: 8),
            child: GestureDetector(
              onTap: () => onCategoryTap(cat.id),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                alignment: Alignment.center,
                padding: const EdgeInsets.symmetric(horizontal: 18),
                decoration: BoxDecoration(
                  color: selected ? AppColors.purple : d.fill,
                  borderRadius: BorderRadius.circular(40),
                ),
                child: Text(
                  cat.name,
                  style: TextStyle(
                    color: selected ? Colors.white : d.ink,
                    fontSize: 13.5,
                    fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

// دائرة متدرّجة بأيقونة عامة — تُستخدم عند غياب صورة الفئة أو فشل تحميلها
class _CategoryIconFallback extends StatelessWidget {
  const _CategoryIconFallback();

  @override
  Widget build(BuildContext context) => Container(
        decoration: BoxDecoration(gradient: AppColors.primaryGradient),
        child: const Icon(
          Icons.restaurant_menu,
          color: Colors.white,
          size: 24,
        ),
      );
}

// ── Sticky header delegate ─────────────────────────────────────────────────────

class _StickyBarDelegate extends SliverPersistentHeaderDelegate {
  final double height;
  final Widget child;

  const _StickyBarDelegate({required this.height, required this.child});

  @override
  double get minExtent => height;

  @override
  double get maxExtent => height;

  @override
  Widget build(
      BuildContext context, double shrinkOffset, bool overlapsContent) {
    return Material(
      color: AppColors.background,
      elevation: overlapsContent ? 1 : 0,
      shadowColor: AppColors.purple.withValues(alpha: 0.08),
      child: child,
    );
  }

  @override
  bool shouldRebuild(_StickyBarDelegate old) =>
      old.child != child || old.height != height;
}

// ── Promo carousel ──────────────────────────────────────────────────────────

class _PromoCarousel extends StatefulWidget {
  final List<PromoBannerModel> banners;
  final String? fallbackImageUrl;
  final double screenWidth;
  final void Function(PromoBannerModel banner) onBannerTap;

  const _PromoCarousel({
    required this.banners,
    required this.fallbackImageUrl,
    required this.screenWidth,
    required this.onBannerTap,
  });

  @override
  State<_PromoCarousel> createState() => _PromoCarouselState();
}

class _PromoCarouselState extends State<_PromoCarousel> {
  final _pageController = PageController();
  Timer? _timer;
  int _page = 0;

  @override
  void initState() {
    super.initState();
    _restartAutoPlay();
  }

  @override
  void didUpdateWidget(covariant _PromoCarousel old) {
    super.didUpdateWidget(old);
    if (old.banners.length != widget.banners.length) {
      _page = 0;
      _restartAutoPlay();
    }
  }

  void _restartAutoPlay() {
    _timer?.cancel();
    if (widget.banners.length < 2) return;
    _timer = Timer.periodic(const Duration(seconds: 4), (_) {
      if (!_pageController.hasClients) return;
      final next = (_page + 1) % widget.banners.length;
      _pageController.animateToPage(next,
          duration: const Duration(milliseconds: 500), curve: Curves.easeInOut);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _pageController.dispose();
    super.dispose();
  }

  Widget _fallbackGradient(double height) => Container(
        height: height,
        decoration: BoxDecoration(gradient: AppColors.heroGradient),
        child: const Center(
          child: Icon(Icons.restaurant, color: Colors.white, size: 72),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    if (!d.modern) return _content(widget.screenWidth, false, d);
    // النمط الحديث: البانر بهوامش جانبية وزوايا مستديرة كبيرة، بدل الامتداد لعرض الشاشة
    final inner = widget.screenWidth - 32;
    if (widget.banners.isEmpty && widget.fallbackImageUrl == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 4),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(22),
        child: _content(inner, true, d),
      ),
    );
  }

  Widget _content(double width, bool modern, KDesign d) {
    final height = width * 0.55;
    final imageSize = CloudinaryService.fullWidthImageSize(
      width,
      MediaQuery.devicePixelRatioOf(context),
    );

    // لا بانرات نشطة — نعود لسلوك الغلاف الثابت القديم كـ fallback
    if (widget.banners.isEmpty) {
      if (widget.fallbackImageUrl == null) return const SizedBox.shrink();
      return Image.network(
        CloudinaryService.optimized(widget.fallbackImageUrl, width: imageSize),
        width: width,
        fit: BoxFit.fitWidth,
        errorBuilder: (_, __, ___) => _fallbackGradient(height),
      );
    }

    return SizedBox(
      height: height,
      width: width,
      child: Stack(
        children: [
          PageView.builder(
            controller: _pageController,
            itemCount: widget.banners.length,
            onPageChanged: (i) => setState(() => _page = i),
            itemBuilder: (_, i) {
              final banner = widget.banners[i];
              return GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => widget.onBannerTap(banner),
                child: Image.network(
                  CloudinaryService.optimized(banner.imageUrl, width: imageSize),
                  width: width,
                  height: height,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => _fallbackGradient(height),
                ),
              );
            },
          ),
          if (widget.banners.length > 1)
            Positioned(
              bottom: 10,
              left: 0,
              right: 0,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(widget.banners.length, (i) {
                  final active = i == _page;
                  return AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    margin: const EdgeInsets.symmetric(horizontal: 3),
                    width: active ? 18 : 6,
                    height: 6,
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(active ? 0.95 : 0.5),
                      borderRadius: BorderRadius.circular(3),
                    ),
                  );
                }),
              ),
            ),
        ],
      ),
    );
  }
}

// ── عنوان قسم: أيقونة ونص، أو في النمط الحديث نص كبير بلا أيقونة ─────────────
class _SectionTitle extends StatelessWidget {
  final IconData icon;
  final Color iconColor;
  final String label;
  const _SectionTitle({required this.icon, required this.iconColor, required this.label});

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    if (d.modern) {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: TextStyle(color: d.ink, fontSize: 21, fontWeight: FontWeight.w800, letterSpacing: -0.2)),
          ],
        ),
      );
    }
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: [
          Icon(icon, color: iconColor, size: 18),
          const SizedBox(width: 6),
          Text(
            label,
            style: TextStyle(
              color: AppColors.textPrimary,
              fontSize: 17,
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }
}

// ── Best sellers section ──────────────────────────────────────────────────────

class _BestSellersSection extends StatelessWidget {
  final List<MenuItemModel> items;
  const _BestSellersSection({required this.items});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _SectionTitle(
            icon: Icons.local_fire_department,
            iconColor: AppColors.manjawi,
            label: 'الأكثر مبيعاً',
          ),
          const SizedBox(height: 10),
          SizedBox(
            height: 216,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              itemCount: items.length,
              itemBuilder: (_, i) => Padding(
                padding: const EdgeInsets.symmetric(horizontal: 4),
                child: SizedBox(width: 140, child: MenuItemGridCard(item: items[i])),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ── Combos Section ────────────────────────────────────────────────────────────

class _CombosSection extends StatelessWidget {
  final List<ComboModel> combos;
  const _CombosSection({required this.combos});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _SectionTitle(
            icon: Icons.layers_outlined,
            iconColor: AppColors.purple,
            label: 'الوجبات',
          ),
          const SizedBox(height: 10),
          SizedBox(
            height: 108,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              itemCount: combos.length,
              itemBuilder: (_, i) => Padding(
                padding: const EdgeInsets.symmetric(horizontal: 4),
                child: _ComboCard(combo: combos[i]),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ComboCard extends ConsumerWidget {
  final ComboModel combo;
  const _ComboCard({required this.combo});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final qty = ref
        .watch(comboCartProvider)
        .where((e) => e.combo.id == combo.id)
        .fold(0, (sum, e) => sum + e.quantity);

    final d = KDesign.of(context);
    return GestureDetector(
      onTap: () => showComboSheet(context, combo),
      child: Container(
        width: 180,
        padding: const EdgeInsets.all(12),
        decoration: d.modern
            ? d.box(
                color: qty > 0
                    ? Color.alphaBlend(d.accent.withValues(alpha: 0.10), AppColors.cardBackground)
                    : AppColors.cardBackground)
            : BoxDecoration(
          color: qty > 0 ? AppColors.purple.withOpacity(0.12) : AppColors.cardBackground,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: qty > 0 ? AppColors.purple : AppColors.divider,
            width: qty > 0 ? 1.5 : 1,
          ),
          boxShadow: [
            BoxShadow(
              color: AppColors.purple.withOpacity(qty > 0 ? 0.08 : 0.03),
              blurRadius: 8,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    combo.name,
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                      fontSize: 13.5,
                      color: AppColors.textPrimary,
                    ),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                if (qty > 0)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color: AppColors.purple,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text('×$qty',
                        style: const TextStyle(
                            color: Colors.white,
                            fontSize: 11,
                            fontWeight: FontWeight.bold)),
                  ),
              ],
            ),
            const Spacer(),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '${combo.price.toStringAsFixed(2)} ر.س',
                  style: TextStyle(
                    color: AppColors.purple,
                    fontWeight: FontWeight.bold,
                    fontSize: 13,
                  ),
                ),
                Icon(qty > 0 ? Icons.check_circle : Icons.add_circle_outline,
                    color: AppColors.purple, size: 20),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// ── PWA Install Banner ────────────────────────────────────────────────────────

class _IosStep extends StatelessWidget {
  final String number;
  final String text;
  const _IosStep({required this.number, required this.text});

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 22,
          height: 22,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: AppColors.purple,
            shape: BoxShape.circle,
          ),
          child: Text(number,
              style: TextStyle(
                  color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold)),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Text(text,
              style: TextStyle(color: AppColors.textPrimary, fontSize: 13)),
        ),
      ],
    );
  }
}

class _InstallBanner extends StatelessWidget {
  final VoidCallback onInstall;
  final VoidCallback onDismiss;
  final bool isIos;
  const _InstallBanner({
    required this.onInstall,
    required this.onDismiss,
    this.isIos = false,
  });

  @override
  Widget build(BuildContext context) {
    final d = KDesign.of(context);
    return Container(
      margin: d.modern ? const EdgeInsets.fromLTRB(16, 12, 16, 0) : const EdgeInsets.fromLTRB(12, 10, 12, 0),
      decoration: d.modern
          ? d.box(color: AppColors.purple)
          : BoxDecoration(
        gradient: LinearGradient(
          colors: [AppColors.purpleDark, AppColors.manjawi],
          begin: Alignment.centerRight,
          end: Alignment.centerLeft,
        ),
        borderRadius: BorderRadius.circular(14),
        boxShadow: [
          BoxShadow(
            color: AppColors.purple.withOpacity(0.35),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        child: Row(
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.15),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(Icons.install_mobile, color: Colors.white, size: 24),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'حمّل تطبيق ${AppStrings.appName}',
                    style: TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                      fontSize: 13,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    isIos
                        ? 'أضفه لشاشتك الرئيسية عبر زر المشاركة'
                        : 'أضفه لشاشتك الرئيسية للوصول السريع',
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.8),
                      fontSize: 11,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            ElevatedButton(
              onPressed: onInstall,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: AppColors.purple,
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                minimumSize: Size.zero,
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8)),
                elevation: 0,
              ),
              child: Text(isIos ? 'كيف؟' : 'تحميل',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
            ),
            const SizedBox(width: 4),
            GestureDetector(
              onTap: onDismiss,
              child: Icon(Icons.close, color: Colors.white.withOpacity(0.7), size: 18),
            ),
          ],
        ),
      ),
    );
  }
}

// ── Skeleton loader (أول تحميل) ─────────────────────────────────────────────────

class _MenuSkeletonLoader extends StatelessWidget {
  const _MenuSkeletonLoader();

  Widget _box({double? w, double h = 14, double r = 8}) => Container(
        width: w,
        height: h,
        decoration: BoxDecoration(color: AppColors.surfaceLight, borderRadius: BorderRadius.circular(r)),
      );

  Widget _cardSkeleton() => Container(
        margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: AppColors.cardBackground, borderRadius: BorderRadius.circular(18)),
        child: Row(
          children: [
            _box(w: 84, h: 84, r: 16),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _box(w: 120),
                  const SizedBox(height: 8),
                  _box(w: 180, h: 11),
                  const SizedBox(height: 10),
                  _box(w: 60, h: 16),
                ],
              ),
            ),
          ],
        ),
      );

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Column(
        children: List.generate(5, (_) => _cardSkeleton()),
      ),
    ).animate(onPlay: (c) => c.repeat()).shimmer(
          duration: 1200.ms,
          color: AppColors.surface.withValues(alpha: 0.6),
        );
  }
}

// ── Empty state ───────────────────────────────────────────────────────────────

class _EmptyState extends StatelessWidget {
  const _EmptyState();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 60),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.search_off, size: 48, color: AppColors.textHint),
          const SizedBox(height: 12),
          Text(
            AppStrings.noItemsFound,
            style: TextStyle(color: AppColors.textHint, fontSize: 15),
          ),
        ],
      ),
    );
  }
}

// حالة فشل تحميل حقيقي (شبكة/صلاحيات) — منفصلة عمداً عن _EmptyState حتى لا
// يظهر عطل تقني وكأن المطعم بلا قائمة فعلياً
class _MenuErrorState extends StatelessWidget {
  final VoidCallback onRetry;
  const _MenuErrorState({required this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 60, horizontal: 32),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.wifi_off_rounded, size: 48, color: AppColors.textHint),
          const SizedBox(height: 12),
          Text(
            'تعذّر تحميل القائمة، تحقّق من اتصالك بالإنترنت',
            textAlign: TextAlign.center,
            style: TextStyle(color: AppColors.textHint, fontSize: 15),
          ),
          const SizedBox(height: 14),
          OutlinedButton.icon(
            onPressed: onRetry,
            icon: const Icon(Icons.refresh),
            label: const Text('إعادة المحاولة'),
          ),
        ],
      ),
    );
  }
}
