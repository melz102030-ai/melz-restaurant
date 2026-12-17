import 'dart:html' as html;

import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/order_model.dart';

// طريقة الاستلام المختارة من الشاشة الرئيسية — تُستخدم كقيمة ابتدائية في شاشة السلة
// الافتراضي "استلام من المطعم" — العميل يبدّل لـ"توصيل" صراحةً عند رغبته
// يُحفظ لهذه الزيارة، فلا يرجع "توصيل" إلى "استلام" بتحديث الصفحة أو بالعودة من الدفع
const _storageKey = 'melz_order_type';

final orderTypeProvider = StateProvider<OrderType>((ref) {
  ref.listenSelf((_, next) => html.window.sessionStorage[_storageKey] = next.name);
  return html.window.sessionStorage[_storageKey] == OrderType.delivery.name
      ? OrderType.delivery
      : OrderType.pickup;
});
