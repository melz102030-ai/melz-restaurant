import 'dart:ui' show Color;
import 'package:cloud_firestore/cloud_firestore.dart';
import '../constants/app_colors.dart';

enum OrderStatus {
  pending,
  confirmed,
  preparing,
  ready,
  outForDelivery,
  delivered,
  cancelled,
}

enum OrderType { delivery, pickup }

extension OrderTypeExt on OrderType {
  String get label => this == OrderType.delivery ? 'توصيل' : 'استلام من المطعم';
}

// طريقة الدفع — بطاقة/آبل باي/مدى غير مفعّلة حالياً في الواجهة (لا توجد
// بوابة دفع مربوطة بعد)، والحقول جاهزة لتفعيلها لاحقاً دون تعديل بنية
// الطلب. الخيار الفعلي الحالي بجانب النقد هو manualBankTransfer (تحويل يدوي +
// رفع إيصال يراجعه الأدمن يدوياً، بلا أي ربط API خارجي)
enum PaymentMethod { cash, card, applePay, mada, manualBankTransfer }

extension PaymentMethodExt on PaymentMethod {
  String get label {
    switch (this) {
      case PaymentMethod.cash:
        return 'نقداً عند الاستلام';
      case PaymentMethod.card:
        return 'بطاقة بنكية';
      case PaymentMethod.applePay:
        return 'Apple Pay';
      case PaymentMethod.mada:
        return 'مدى';
      case PaymentMethod.manualBankTransfer:
        return 'تحويل بنكي';
    }
  }
}

// حالة الدفع — تُحدَّث يدوياً من الإدارة حتى تُربط بوابة دفع فعلية تحدّثها
// تلقائياً عبر webhook من جهة الخادم (Cloud Function)، لا من تطبيق العميل
enum PaymentStatus { pending, paid, failed, refunded }

extension PaymentStatusExt on PaymentStatus {
  String get label {
    switch (this) {
      case PaymentStatus.pending:
        return 'بانتظار الدفع';
      case PaymentStatus.paid:
        return 'مدفوع';
      case PaymentStatus.failed:
        return 'فشل الدفع';
      case PaymentStatus.refunded:
        return 'مُسترجَع';
    }
  }
}

extension OrderStatusExt on OrderStatus {
  String get label {
    switch (this) {
      case OrderStatus.pending:
        return 'قيد الانتظار';
      // أُلغيت مرحلة "تم التأكيد": القبول ينقل الطلب إلى التحضير مباشرة،
      // وما بقي من طلبات قديمة بهذه الحالة يُعرض قيد التحضير
      case OrderStatus.confirmed:
        return 'قيد التحضير';
      case OrderStatus.preparing:
        return 'قيد التحضير';
      case OrderStatus.ready:
        return 'جاهز';
      case OrderStatus.outForDelivery:
        return 'في الطريق إليك';
      case OrderStatus.delivered:
        return 'تم التسليم';
      case OrderStatus.cancelled:
        return 'ملغى';
    }
  }

  int get step {
    switch (this) {
      case OrderStatus.pending:
        return 0;
      case OrderStatus.confirmed:
        return 2;
      case OrderStatus.preparing:
        return 2;
      case OrderStatus.ready:
        return 3;
      case OrderStatus.outForDelivery:
        return 4;
      case OrderStatus.delivered:
        return 5;
      case OrderStatus.cancelled:
        return -1;
    }
  }

  // لون موحّد لحالة الطلب — مصدر واحد بدل تكراره في كل شاشة تعرضه
  Color get color {
    switch (this) {
      case OrderStatus.pending:
        return AppColors.statusPending;
      case OrderStatus.confirmed:
        return AppColors.statusPreparing;
      case OrderStatus.preparing:
        return AppColors.statusPreparing;
      case OrderStatus.ready:
        return AppColors.statusReady;
      case OrderStatus.outForDelivery:
        return AppColors.statusOutForDelivery;
      case OrderStatus.delivered:
        return AppColors.statusDelivered;
      case OrderStatus.cancelled:
        return AppColors.statusCancelled;
    }
  }
}

// Summary of one option group selection (for order storage)
class OrderItemOption {
  final String groupName;
  final List<String> selectedNames;
  final double extra;
  // سعر كل خيار بجانب اسمه (الطلبات الأقدم بلا هذه القائمة)
  final List<double>? selectedExtras;
  // وجبة مختارة على الصنف: تُعرض سطراً واحداً "اسم الوجبة (اختياره)"
  final bool isMeal;
  // خيار أحادي (راديو) — يُضم بين قوسين بعد اسم الصنف في الفاتورة
  final bool isSingle;

  const OrderItemOption({
    required this.groupName,
    required this.selectedNames,
    required this.extra,
    this.selectedExtras,
    this.isMeal = false,
    this.isSingle = false,
    this.kind,
  });

  // "size" أو "units" من الخادم (نوع المجموعة)، وغيابه مجموعة عادية أو طلب قديم
  final String? kind;
  bool get isSize => kind == 'size';
  bool get isUnits => kind == 'units';

  // سعر الخيار رقم i. الطلب الأقدم بلا أسعار لكل خيار: يُعرف فقط إن كان وحيداً
  double extraOf(int i) {
    final extras = selectedExtras;
    if (extras != null) return i < extras.length ? extras[i] : 0;
    return selectedNames.length == 1 ? extra : 0;
  }

  String get summary => selectedNames.join('، ');

  String get mealLine =>
      selectedNames.isEmpty ? groupName : '$groupName (${selectedNames.join(' / ')})';

  factory OrderItemOption.fromMap(Map<String, dynamic> m) => OrderItemOption(
        groupName: m['groupName'] ?? '',
        selectedNames: List<String>.from(m['selectedNames'] ?? []),
        extra: (m['extra'] ?? 0).toDouble(),
        selectedExtras: (m['selectedExtras'] as List?)?.map((e) => (e as num).toDouble()).toList(),
        isMeal: m['isMeal'] == true,
        isSingle: m['isSingle'] == true,
        kind: m['kind'] as String?,
      );

  Map<String, dynamic> toMap() => {
        'groupName': groupName,
        'selectedNames': selectedNames,
        'extra': extra,
        if (selectedExtras != null) 'selectedExtras': selectedExtras,
        if (isMeal) 'isMeal': true,
        if (isSingle) 'isSingle': true,
        if (kind != null) 'kind': kind,
      };
}

class OrderItem {
  final String menuItemId;
  final String name;
  final double price;
  final int quantity;
  final String? imageUrl;
  final List<OrderItemOption> selectedOptions;
  final String? note;
  // صنف لا يُحتسب سعره الأساسي: مجموع عدد خياراته — للعرض فقط، والحساب بـ quantity
  final int? displayQuantity;

  const OrderItem({
    required this.menuItemId,
    required this.name,
    required this.price,
    required this.quantity,
    this.imageUrl,
    this.selectedOptions = const [],
    this.note,
    this.displayQuantity,
  });

  double get total => price * quantity;

  int get shownQuantity => displayQuantity ?? quantity;

  // صنف بمجموعة أصناف (الصوصات): يُعرض عنواناً بسعره وتحته كل خيار بعدده وسعره،
  // بلا رقم مجمّع بجانب اسمه
  bool get countsByUnits => selectedOptions.any((o) => o.isUnits);

  // اسم الصنف كما في الفاتورة: الحجم بين قوسين بجانبه ("برجر لحم (سنجل)")
  String get titleWithSize {
    final sizes = selectedOptions.where((o) => o.isSize).expand((o) => o.selectedNames).toList();
    return sizes.isEmpty ? name : '$name (${sizes.join('، ')})';
  }

  // خيارات مجموعة الأصناف بعددها ("×2 صوص ثوم، ×1 صوص حراق")، أو null لغيرها
  String? get unitsLine {
    final units = selectedOptions.where((o) => o.isUnits).expand((o) => o.selectedNames).toList();
    return units.isEmpty ? null : units.join('، ');
  }

  // عنوان الصنف في الأسطر المختصرة (التتبع والإدارة والمندوب): الحجم بين قوسين،
  // والأصناف بعدد كل خيار لأن الصنف نفسه بلا عدد مجمّع
  String get rowTitle {
    final units = unitsLine;
    return units != null ? '$name ($units)' : titleWithSize;
  }

  // سطر مختصر واحد: "برجر لحم (سنجل) ×2" أو "صوصات (×2 صوص ثوم، ×1 صوص حراق)"
  String get compactLine {
    final units = unitsLine;
    return units != null ? '$name ($units)' : '$titleWithSize ×$shownQuantity';
  }

  String get optionsSummary => selectedOptions
      .where((o) => o.selectedNames.isNotEmpty)
      .map((o) => '${o.groupName}: ${o.summary}')
      .join(' | ');

  factory OrderItem.fromMap(Map<String, dynamic> map) {
    return OrderItem(
      menuItemId: map['menuItemId'] ?? '',
      name: map['name'] ?? '',
      price: (map['price'] ?? 0).toDouble(),
      quantity: map['quantity'] ?? 1,
      imageUrl: map['imageUrl'],
      selectedOptions: (map['selectedOptions'] as List? ?? [])
          .map((o) => OrderItemOption.fromMap(o as Map<String, dynamic>))
          .toList(),
      note: map['note'] as String?,
      displayQuantity: (map['displayQuantity'] as num?)?.toInt(),
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'menuItemId': menuItemId,
      'name': name,
      'price': price,
      'quantity': quantity,
      'imageUrl': imageUrl,
      'selectedOptions': selectedOptions.map((o) => o.toMap()).toList(),
      if (note != null && note!.isNotEmpty) 'note': note,
      if (displayQuantity != null) 'displayQuantity': displayQuantity,
    };
  }
}

class OrderModel {
  final String id;
  // رقم تسلسلي رقمي بحت يُعرض للعميل/المطبخ/المندوب بدل معرّف Firestore
  // العشوائي (حروف+أرقام) — يُخصَّص مرة واحدة عند الإنشاء عبر عدّاد ذري
  // (راجع OrderService.placeOrder). الطلبات القديمة قبل هذا التعديل تحمل 0
  final int orderNumber;
  final String customerId;
  final String customerName;
  final String customerPhone;
  final List<OrderItem> items;
  final double subtotal;
  final double deliveryFee;
  final double total;
  final OrderStatus status;
  final String? notes;
  final DateTime createdAt;
  final DateTime updatedAt;
  final String? estimatedTime;
  final String? kitchenNotes;
  final int? estimatedMinutes;
  final DateTime? estimatedSetAt;
  final OrderType orderType;
  final double? deliveryLat;
  final double? deliveryLng;
  final String? deliveryAddress;
  final String? deliveryZoneId;
  final String? deliveryZoneName;
  final String? driverId;
  final String? driverName;
  final String? driverPhone;
  final DateTime? assignedAt;
  final DateTime? driverAcceptedAt;
  final DateTime? pickedUpAt;
  final double? driverLat;
  final double? driverLng;
  final DateTime? driverLocationUpdatedAt;
  final PaymentMethod paymentMethod;
  final PaymentStatus paymentStatus;
  // إيصال التحويل البنكي اليدوي الذي يرفعه العميل (صورة أو PDF): صيغته فقط مثل
  // receipt.pdf، والملف خاص (الطلبات القديمة قد تحوي رابطاً كاملاً) —
  // يراجعه الأدمن يدوياً قبل تأكيد الدفع، لا تحقّق تلقائي
  final String? paymentReceiptUrl;
  // الدفع الإلكتروني (ميسر): رقم الدفعة، وسبب عدم المطابقة إن وُجد. يكتبهما الخادم وحده
  final String? paymentId;
  final String? paymentIssue;
  // نتيجة الفحص الدوري لطلب بانتظار تأكيد الدفع (D-023): سبب بقائه معلّقاً
  final String? paymentCheck;
  final double? paidAmount;
  // ما استرجعه المدير من لوحة ميسر حتى الآن (يكتبه الخادم من إشعار ميسر)
  final double? refundedAmount;
  // ما أرجعه المطعم بنفسه خارج ميسر وأكده المدير (يكتبه الخادم)
  final double? manualRefundedAmount;
  // من ألغى الطلب ومتى، باسمه من ملفه (المراجعة المستقلة 2026-12-19، البند 1)
  final String? cancelledByName;
  final DateTime? cancelledAt;
  // معرّفات أصناف القائمة (menuItemId) التي أبلغ المطبخ بعدم توفرها —
  // تُكتَب من المطبخ، يقرأها تطبيق العميل ليعرض تنبيهاً ويحذف الأصناف
  // المعنية من الطلب ثم يُصفّرها بعد أن يوافق العميل
  final List<String> unavailableItemIds;

  const OrderModel({
    required this.id,
    this.orderNumber = 0,
    required this.customerId,
    required this.customerName,
    required this.customerPhone,
    required this.items,
    required this.subtotal,
    required this.deliveryFee,
    required this.total,
    required this.status,
    this.notes,
    required this.createdAt,
    required this.updatedAt,
    this.estimatedTime,
    this.kitchenNotes,
    this.estimatedMinutes,
    this.estimatedSetAt,
    this.orderType = OrderType.delivery,
    this.deliveryLat,
    this.deliveryLng,
    this.deliveryAddress,
    this.deliveryZoneId,
    this.deliveryZoneName,
    this.driverId,
    this.driverName,
    this.driverPhone,
    this.assignedAt,
    this.driverAcceptedAt,
    this.pickedUpAt,
    this.driverLat,
    this.driverLng,
    this.driverLocationUpdatedAt,
    this.paymentMethod = PaymentMethod.cash,
    this.paymentStatus = PaymentStatus.pending,
    this.paymentReceiptUrl,
    this.paymentId,
    this.paymentIssue,
    this.paymentCheck,
    this.paidAmount,
    this.refundedAmount,
    this.manualRefundedAmount,
    this.cancelledByName,
    this.cancelledAt,
    this.unavailableItemIds = const [],
  });

  bool get hasDeliveryLocation => deliveryLat != null && deliveryLng != null;

  // تنسيق 4 خانات على الأقل (0001، 0042، 1234...) — أوضح بصرياً من رقم
  // مفرد صغير، ويكبر تلقائياً بلا مشاكل إن تجاوز 9999
  String get orderNumberLabel => orderNumber.toString().padLeft(4, '0');

  // هل المندوب مُسنَد لكن لم يوافق بعد على استلام الطلب؟
  bool get isAwaitingDriverAcceptance => driverId != null && driverAcceptedAt == null;

  bool get hasLiveDriverLocation => driverLat != null && driverLng != null;

  // المستحق للعميل من دفعته الإلكترونية: كلها إن أُلغي الطلب، وإلا الفرق بعد نقص
  // أصناف، مطروحاً منه ما استُرجع. للعرض فقط، والخادم يحسب المبلغ من ميسر عند
  // الاسترجاع (زر الإدارة)
  double get refundDue {
    final online = paymentMethod == PaymentMethod.mada || paymentMethod == PaymentMethod.applePay;
    if (!online || paymentStatus != PaymentStatus.paid) return 0;
    final paid = paidAmount ?? total;
    final kept = status == OrderStatus.cancelled ? 0 : total;
    final due = paid - kept - returnedTotal;
    return due > 0.009 ? due : 0;
  }

  // هل يبقى شيء بعد ما أبلغ المطبخ بنفاده؟ سطر الوجبة المجمّعة (combo_) لا يُعد وحده بلا
  // أصنافها (↳)، كما يحسبه الخادم
  bool get hasItemsLeft => items.any((i) =>
      !i.menuItemId.startsWith('combo_') && !unavailableItemIds.contains(i.menuItemId));

  // دفعة إلكترونية رجعت كاملة وطلبها ما زال مفتوحاً (استرداد من لوحة ميسر قبل الإلغاء)
  bool get isRefundedOpen =>
      (paymentMethod == PaymentMethod.mada || paymentMethod == PaymentMethod.applePay) &&
      paymentStatus == PaymentStatus.refunded &&
      status != OrderStatus.delivered &&
      status != OrderStatus.cancelled;

  double get returnedTotal => (refundedAmount ?? 0) + (manualRefundedAmount ?? 0);

  // ميسر تسترد مرة واحدة للدفعة: ما بقي بعدها يرجعه المطعم بنفسه ثم يؤكده المدير
  bool get refundByHand => refundDue > 0 && (refundedAmount ?? 0) > 0;

  // أرفق العميل إيصال التحويل والإدارة لم تؤكد وصوله بعد
  bool get awaitsTransferReview =>
      paymentMethod == PaymentMethod.manualBankTransfer &&
      paymentStatus == PaymentStatus.pending &&
      paymentReceiptUrl != null &&
      status != OrderStatus.cancelled;

  // الوقت المتبقي حتى الجاهزية (سالب = تأخير)
  Duration? get remainingTime {
    if (estimatedMinutes == null || estimatedSetAt == null) return null;
    final endTime = estimatedSetAt!.add(Duration(minutes: estimatedMinutes!));
    return endTime.difference(DateTime.now());
  }

  factory OrderModel.fromMap(Map<String, dynamic> map, String id) {
    return OrderModel(
      id: id,
      orderNumber: (map['orderNumber'] as num?)?.toInt() ?? 0,
      customerId: map['customerId'] ?? '',
      customerName: map['customerName'] ?? '',
      customerPhone: map['customerPhone'] ?? '',
      items: (map['items'] as List<dynamic>? ?? [])
          .map((i) => OrderItem.fromMap(i as Map<String, dynamic>))
          .toList(),
      subtotal: (map['subtotal'] ?? 0).toDouble(),
      deliveryFee: (map['deliveryFee'] ?? 0).toDouble(),
      total: (map['total'] ?? 0).toDouble(),
      status: OrderStatus.values.firstWhere(
        (s) => s.name == (map['status'] ?? 'pending'),
        orElse: () => OrderStatus.pending,
      ),
      notes: map['notes'],
      createdAt: map['createdAt'] is Timestamp
          ? (map['createdAt'] as Timestamp).toDate()
          : DateTime.now(),
      updatedAt: map['updatedAt'] is Timestamp
          ? (map['updatedAt'] as Timestamp).toDate()
          : DateTime.now(),
      estimatedTime: map['estimatedTime'],
      kitchenNotes: map['kitchenNotes'],
      estimatedMinutes: map['estimatedMinutes'] as int?,
      estimatedSetAt: map['estimatedSetAt'] is Timestamp
          ? (map['estimatedSetAt'] as Timestamp).toDate()
          : null,
      orderType: OrderType.values.firstWhere(
        (t) => t.name == (map['orderType'] ?? 'delivery'),
        orElse: () => OrderType.delivery,
      ),
      deliveryLat: (map['deliveryLat'] as num?)?.toDouble(),
      deliveryLng: (map['deliveryLng'] as num?)?.toDouble(),
      deliveryAddress: map['deliveryAddress'],
      deliveryZoneId: map['deliveryZoneId'],
      deliveryZoneName: map['deliveryZoneName'],
      driverId: map['driverId'],
      driverName: map['driverName'],
      driverPhone: map['driverPhone'],
      assignedAt: map['assignedAt'] is Timestamp
          ? (map['assignedAt'] as Timestamp).toDate()
          : null,
      driverAcceptedAt: map['driverAcceptedAt'] is Timestamp
          ? (map['driverAcceptedAt'] as Timestamp).toDate()
          : null,
      pickedUpAt: map['pickedUpAt'] is Timestamp
          ? (map['pickedUpAt'] as Timestamp).toDate()
          : null,
      driverLat: (map['driverLat'] as num?)?.toDouble(),
      driverLng: (map['driverLng'] as num?)?.toDouble(),
      driverLocationUpdatedAt: map['driverLocationUpdatedAt'] is Timestamp
          ? (map['driverLocationUpdatedAt'] as Timestamp).toDate()
          : null,
      paymentMethod: PaymentMethod.values.firstWhere(
        (m) => m.name == (map['paymentMethod'] ?? 'cash'),
        orElse: () => PaymentMethod.cash,
      ),
      paymentStatus: PaymentStatus.values.firstWhere(
        (s) => s.name == (map['paymentStatus'] ?? 'pending'),
        orElse: () => PaymentStatus.pending,
      ),
      paymentReceiptUrl: map['paymentReceiptUrl'],
      paymentId: map['paymentId'] as String?,
      paymentIssue: map['paymentIssue'] as String?,
      paymentCheck: map['paymentCheck'] as String?,
      paidAmount: (map['paidAmount'] as num?)?.toDouble(),
      refundedAmount: (map['refundedAmount'] as num?)?.toDouble(),
      manualRefundedAmount: (map['manualRefundedAmount'] as num?)?.toDouble(),
      cancelledByName: map['cancelledByName'] as String?,
      cancelledAt: map['cancelledAt'] is Timestamp ? (map['cancelledAt'] as Timestamp).toDate() : null,
      unavailableItemIds: List<String>.from(map['unavailableItemIds'] ?? []),
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'orderNumber': orderNumber,
      'customerId': customerId,
      'customerName': customerName,
      'customerPhone': customerPhone,
      'items': items.map((i) => i.toMap()).toList(),
      'subtotal': subtotal,
      'deliveryFee': deliveryFee,
      'total': total,
      'status': status.name,
      'notes': notes,
      'createdAt': Timestamp.fromDate(createdAt),
      'updatedAt': Timestamp.fromDate(updatedAt),
      'estimatedTime': estimatedTime,
      'kitchenNotes': kitchenNotes,
      'estimatedMinutes': estimatedMinutes,
      'estimatedSetAt': estimatedSetAt != null
          ? Timestamp.fromDate(estimatedSetAt!)
          : null,
      'orderType': orderType.name,
      'deliveryLat': deliveryLat,
      'deliveryLng': deliveryLng,
      'deliveryAddress': deliveryAddress,
      'deliveryZoneId': deliveryZoneId,
      'deliveryZoneName': deliveryZoneName,
      'driverId': driverId,
      'driverName': driverName,
      'driverPhone': driverPhone,
      'assignedAt': assignedAt != null ? Timestamp.fromDate(assignedAt!) : null,
      'driverAcceptedAt':
          driverAcceptedAt != null ? Timestamp.fromDate(driverAcceptedAt!) : null,
      'pickedUpAt': pickedUpAt != null ? Timestamp.fromDate(pickedUpAt!) : null,
      'driverLat': driverLat,
      'driverLng': driverLng,
      'driverLocationUpdatedAt': driverLocationUpdatedAt != null
          ? Timestamp.fromDate(driverLocationUpdatedAt!)
          : null,
      'paymentMethod': paymentMethod.name,
      'paymentStatus': paymentStatus.name,
      'paymentReceiptUrl': paymentReceiptUrl,
      'unavailableItemIds': unavailableItemIds,
    };
  }

  OrderModel copyWith({
    OrderStatus? status,
    String? estimatedTime,
    String? kitchenNotes,
    int? estimatedMinutes,
    DateTime? estimatedSetAt,
    String? driverId,
    String? driverName,
    String? driverPhone,
    DateTime? assignedAt,
    DateTime? driverAcceptedAt,
    DateTime? pickedUpAt,
    PaymentStatus? paymentStatus,
    double? driverLat,
    double? driverLng,
    DateTime? driverLocationUpdatedAt,
    String? paymentReceiptUrl,
  }) {
    return OrderModel(
      id: id,
      customerId: customerId,
      customerName: customerName,
      customerPhone: customerPhone,
      items: items,
      subtotal: subtotal,
      deliveryFee: deliveryFee,
      total: total,
      status: status ?? this.status,
      notes: notes,
      createdAt: createdAt,
      updatedAt: DateTime.now(),
      estimatedTime: estimatedTime ?? this.estimatedTime,
      kitchenNotes: kitchenNotes ?? this.kitchenNotes,
      estimatedMinutes: estimatedMinutes ?? this.estimatedMinutes,
      estimatedSetAt: estimatedSetAt ?? this.estimatedSetAt,
      orderType: orderType,
      deliveryLat: deliveryLat,
      deliveryLng: deliveryLng,
      deliveryAddress: deliveryAddress,
      deliveryZoneId: deliveryZoneId,
      deliveryZoneName: deliveryZoneName,
      driverId: driverId ?? this.driverId,
      driverName: driverName ?? this.driverName,
      driverPhone: driverPhone ?? this.driverPhone,
      assignedAt: assignedAt ?? this.assignedAt,
      driverAcceptedAt: driverAcceptedAt ?? this.driverAcceptedAt,
      pickedUpAt: pickedUpAt ?? this.pickedUpAt,
      driverLat: driverLat ?? this.driverLat,
      driverLng: driverLng ?? this.driverLng,
      driverLocationUpdatedAt: driverLocationUpdatedAt ?? this.driverLocationUpdatedAt,
      paymentMethod: paymentMethod,
      paymentStatus: paymentStatus ?? this.paymentStatus,
      paymentReceiptUrl: paymentReceiptUrl ?? this.paymentReceiptUrl,
      paymentId: this.paymentId,
      paymentIssue: this.paymentIssue,
      paymentCheck: this.paymentCheck,
      paidAmount: this.paidAmount,
      refundedAmount: this.refundedAmount,
      manualRefundedAmount: this.manualRefundedAmount,
      cancelledByName: this.cancelledByName,
      cancelledAt: this.cancelledAt,
    );
  }
}

// الدفع الإلكتروني بانتظار التأكيد منذ مدة التنبيه (D-023): يظهر للإدارة
const Duration kPaymentAlertAfter = Duration(minutes: 5);
