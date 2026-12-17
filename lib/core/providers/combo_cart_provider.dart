import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/combo_model.dart';
import '../models/menu_item_model.dart';
import '../models/option_group_model.dart';
import '../models/order_model.dart';
import 'cart_provider.dart' show CartSyncResult;

const _comboCartStorageKey = 'saved_combo_cart_v1';

class ComboSubSelection {
  final MenuItemModel item;
  final List<SelectedOptionGroup> selectedOptions;

  const ComboSubSelection({required this.item, this.selectedOptions = const []});

  double get optionsExtra => selectedOptions.fold(0.0, (s, g) => s + g.totalExtra);

  String get summary {
    final opts = selectedOptions.where((g) => g.selectedNames.isNotEmpty).map((g) => g.summary).join(' · ');
    return opts.isEmpty ? item.name : '${item.name} ($opts)';
  }
}

class ComboCartEntry {
  final ComboModel combo;
  final List<ComboSubSelection> subSelections;
  final int quantity;

  const ComboCartEntry({
    required this.combo,
    required this.subSelections,
    this.quantity = 1,
  });

  String get cartKey {
    final optId = subSelections
        .where((s) => combo.optionItemIds.contains(s.item.id))
        .map((s) => s.item.id)
        .join(',');
    return optId.isEmpty ? 'combo_${combo.id}' : 'combo_${combo.id}_opt_$optId';
  }
  /// الصنف الذي اختاره العميل من خيارات الوجبة، إن وُجدت
  String? get chosenOptionId => subSelections
      .where((s) => combo.optionItemIds.contains(s.item.id))
      .map((s) => s.item.id)
      .firstOrNull;

  double get unitPrice => combo.price;
  double get total => unitPrice * quantity;

  ComboCartEntry copyWith({int? quantity}) => ComboCartEntry(
        combo: combo,
        subSelections: subSelections,
        quantity: quantity ?? this.quantity,
      );

  Map<String, dynamic> _toLocalJson() => {
        'comboId': combo.id,
        'combo': combo.toMap(),
        'items': subSelections.map((s) => {'id': s.item.id, 'item': s.item.toMap()}).toList(),
        'quantity': quantity,
      };

  static ComboCartEntry? _fromLocalJson(Map<String, dynamic> json) {
    try {
      return ComboCartEntry(
        combo: ComboModel.fromMap(
            Map<String, dynamic>.from(json['combo'] as Map), json['comboId'] as String),
        subSelections: (json['items'] as List)
            .map((s) => ComboSubSelection(
                item: MenuItemModel.fromMap(
                    Map<String, dynamic>.from(s['item'] as Map), s['id'] as String)))
            .toList(),
        quantity: json['quantity'] as int,
      );
    } catch (_) {
      return null;
    }
  }

  // من القائمة الحية بسعرها الحالي، و null إن توقفت الوجبة أو صنف منها أو تغيّرت مكوناتها
  ComboCartEntry? _rebuiltFrom(ComboModel? live, Map<String, MenuItemModel> menu) {
    if (live == null) return null;
    bool available(String id) => menu[id]?.isAvailable == true;
    final chosen = chosenOptionId;
    if (!live.items.every((r) => available(r.itemId))) return null;
    if (live.optionItemIds.isNotEmpty &&
        (chosen == null || !live.optionItemIds.contains(chosen) || !available(chosen))) return null;
    return ComboCartEntry(
      combo: live,
      subSelections: [
        for (final r in live.items) ComboSubSelection(item: menu[r.itemId]!),
        if (live.optionItemIds.isNotEmpty) ComboSubSelection(item: menu[chosen]!),
      ],
      quantity: quantity,
    );
  }

  // ما يُرسل للخادم عند إنشاء الطلب — بلا أي سعر
  Map<String, dynamic> toOrderRequest() {
    final chosen = subSelections
        .where((s) => combo.optionItemIds.contains(s.item.id))
        .map((s) => s.item.id)
        .firstOrNull;
    return {
      'comboId': combo.id,
      'quantity': quantity,
      if (chosen != null) 'optionItemId': chosen,
    };
  }

  // التركيبة تُحوَّل لـ OrderItem واحد (الرأس بالسعر) + sub-items بسعر صفر
  // حتى يراها المطبخ والإدارة بشكل كامل
  List<OrderItem> toOrderItems() {
    final header = OrderItem(
      menuItemId: 'combo_${combo.id}',
      name: combo.name,
      price: combo.price,
      quantity: quantity,
      imageUrl: combo.imageUrl,
      selectedOptions: [],
    );
    final subs = subSelections.map((s) => OrderItem(
          menuItemId: s.item.id,
          name: '↳ ${s.item.name}',
          price: 0,
          quantity: quantity,
          imageUrl: s.item.imageUrl,
          selectedOptions: s.selectedOptions
              .map((g) => OrderItemOption(
                    groupName: g.groupName,
                    selectedNames: g.selectedNames,
                    extra: g.totalExtra,
                  ))
              .toList(),
        ));
    return [header, ...subs];
  }
}

class ComboCartNotifier extends StateNotifier<List<ComboCartEntry>> {
  ComboCartNotifier() : super([]) {
    _restore();
  }

  // محفوظة في الجهاز كالسلة: العائد من صفحة الدفع يفتح الموقع من جديد، وكانت الوجبات
  // تضيع من سلته إن لم تكتمل الدفعة (PAY-016). و clear() قبل الاستعادة يمنعها كما في السلة
  bool _cleared = false;

  Future<void> _restore() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      if (_cleared) return;
      final raw = prefs.getString(_comboCartStorageKey);
      if (raw == null || raw.isEmpty) return;
      final restored = (jsonDecode(raw) as List)
          .map((e) => ComboCartEntry._fromLocalJson(Map<String, dynamic>.from(e as Map)))
          .whereType<ComboCartEntry>()
          .toList();
      if (restored.isNotEmpty && state.isEmpty) state = restored;
    } catch (_) {
      // تخزين تالف: تُبدأ فارغة
    }
  }

  Future<void> _persist() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      if (state.isEmpty) {
        await prefs.remove(_comboCartStorageKey);
      } else {
        await prefs.setString(
            _comboCartStorageKey, jsonEncode(state.map((e) => e._toLocalJson()).toList()));
      }
    } catch (_) {}
  }

  /// مطابقة المحفوظ مع القائمة الحية، كالسلة: السعر يُحدَّث وما توقف يُحذف
  CartSyncResult syncWithMenu(List<ComboModel> combos, List<MenuItemModel> menu) {
    final liveCombos = {for (final c in combos) c.id: c};
    final liveItems = {for (final m in menu) m.id: m};
    final synced = <ComboCartEntry>[];
    final removed = <String>[];
    var changed = false;
    for (final entry in state) {
      final rebuilt = entry._rebuiltFrom(liveCombos[entry.combo.id], liveItems);
      if (rebuilt == null) {
        removed.add(entry.combo.name);
        continue;
      }
      if ((rebuilt.total - entry.total).abs() > 0.001) changed = true;
      synced.add(rebuilt);
    }
    if (state.isNotEmpty) {
      state = synced;
      _persist();
    }
    return CartSyncResult(removedNames: removed, pricesChanged: changed);
  }

  void add(ComboCartEntry entry) {
    final idx = state.indexWhere((e) => e.cartKey == entry.cartKey);
    if (idx >= 0) {
      state = [
        ...state.sublist(0, idx),
        state[idx].copyWith(quantity: state[idx].quantity + 1),
        ...state.sublist(idx + 1),
      ];
    } else {
      state = [...state, entry];
    }
    _persist();
  }

  void remove(String cartKey) {
    final idx = state.indexWhere((e) => e.cartKey == cartKey);
    if (idx < 0) return;
    if (state[idx].quantity > 1) {
      state = [
        ...state.sublist(0, idx),
        state[idx].copyWith(quantity: state[idx].quantity - 1),
        ...state.sublist(idx + 1),
      ];
    } else {
      state = [...state.sublist(0, idx), ...state.sublist(idx + 1)];
    }
    _persist();
  }

  void delete(String cartKey) {
    state = state.where((e) => e.cartKey != cartKey).toList();
    _persist();
  }

  /// تعديل اختيار سابق في مكانه، ويُدمج مع سطر مطابق إن وُجد
  void replace(String oldKey, ComboCartEntry entry) {
    final pos = state.indexWhere((e) => e.cartKey == oldKey);
    final rest = state.where((e) => e.cartKey != oldKey).toList();
    final same = rest.indexWhere((e) => e.cartKey == entry.cartKey);
    if (same >= 0) {
      rest[same] = rest[same].copyWith(quantity: rest[same].quantity + entry.quantity);
    } else {
      rest.insert(pos < 0 ? rest.length : pos, entry);
    }
    state = rest;
    _persist();
  }

  /// إلغاء اختيار الوجبة كلها من السلة
  void deleteCombo(String comboId) {
    state = state.where((e) => e.combo.id != comboId).toList();
    _persist();
  }

  void clear() {
    _cleared = true;
    state = [];
    _persist();
  }

  int getQuantity(String comboId) {
    final entry = state.where((e) => e.combo.id == comboId).firstOrNull;
    return entry?.quantity ?? 0;
  }
}

final comboCartProvider =
    StateNotifierProvider<ComboCartNotifier, List<ComboCartEntry>>(
        (ref) => ComboCartNotifier());

final comboCartTotalProvider = Provider<double>((ref) {
  return ref.watch(comboCartProvider).fold(0.0, (s, e) => s + e.total);
});
