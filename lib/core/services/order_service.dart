import 'dart:convert';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;
import '../constants/app_config.dart';
import '../models/closing_report.dart';
import '../models/orders_summary.dart';
import '../models/order_model.dart';
import '../models/reconciliation.dart';
import '../models/settings_model.dart';

// رفض الخادم للطلب، ورسالته جاهزة للعرض للعميل كما هي
class OrderRejectedException implements Exception {
  final String message;
  // رمز الرفض وبياناته من الخادم، لمن يحتاج أن يتصرف بحسبه
  final String? code;
  final Map<String, dynamic> data;
  const OrderRejectedException(this.message, {this.code, this.data = const {}});
}

class OrderService {
  static final FirebaseFirestore _db = FirebaseFirestore.instance;
  static const String _colOrders = 'orders';

  static const String _ordersUrl = '$kWorkerUrl/orders';
  static const String _serverFailure = 'تعذّر إرسال الطلب، حاول مجدداً';

  // يرسل للخادم بتوكن المستخدم، ويرمي OrderRejectedException برسالة جاهزة للعرض
  static Future<Map<String, dynamic>> _postToServer(
      String url, Map<String, dynamic> body,
      {String failure = _serverFailure}) async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) throw OrderRejectedException(failure);
    final idToken = await user.getIdToken();

    final res = await http.post(
      Uri.parse(url),
      headers: {
        'Authorization': 'Bearer $idToken',
        'Content-Type': 'application/json',
      },
      body: jsonEncode(body),
    );

    final Map<String, dynamic> data;
    try {
      data = jsonDecode(res.body) as Map<String, dynamic>;
    } on FormatException {
      throw OrderRejectedException(failure);
    }
    if (res.statusCode != 200) {
      throw OrderRejectedException(data['message'] as String? ?? failure,
          code: data['error'] as String?, data: data);
    }
    return data;
  }

  // إنشاء الطلب يتم في الخادم (cloudflare/lean-payments): نرسل المعرّفات
  // والكميات فقط، وهو يقرأ الأسعار الحية ويحسب الإجمالي ويتحقق من أوقات العمل
  // والحد الأدنى ويولّد رقم الطلب، فلا يتأثر المبلغ بأي تلاعب في المتصفح
  static Future<({String orderId, double total})> submitOrder(
      Map<String, dynamic> request) async {
    final data = await _postToServer(_ordersUrl, request);
    if (data['orderId'] == null) throw const OrderRejectedException(_serverFailure);
    return (
      orderId: data['orderId'] as String,
      total: (data['total'] as num).toDouble(),
    );
  }

  // الدفع الإلكتروني (مدى، Apple Pay): الخادم يسعّر السلة ويحفظ جلسة دفع، ولا يُنشأ
  // الطلب إلا بعد الدفع (docs/payments/PHASE2_DESIGN.md)
  static Future<({String checkoutId, int amountHalalas, String project})> createCheckout(
      Map<String, dynamic> request) async {
    final data = await _postToServer('$kWorkerUrl/checkouts', request);
    if (data['checkoutId'] == null || data['amountHalalas'] is! num) {
      throw const OrderRejectedException(_serverFailure);
    }
    return (
      checkoutId: data['checkoutId'] as String,
      amountHalalas: (data['amountHalalas'] as num).toInt(),
      project: data['project'] as String,
    );
  }

  // عودة العميل من صفحة الدفع. orderId فارغ يعني أن الدفع لم يكتمل
  static Future<({String? orderId, String? paymentStatus})> returnFromCheckout(
      String checkoutId, String? status, String? paymentId) async {
    final data = await _postToServer('$kWorkerUrl/checkouts/return',
        {'checkoutId': checkoutId, 'status': status, 'paymentId': paymentId});
    return (
      orderId: data['orderId'] as String?,
      paymentStatus: data['paymentStatus'] as String?,
    );
  }

  // Stream customer orders — sort in Dart to avoid composite index
  static Stream<List<OrderModel>> streamCustomerOrders(String customerId) {
    return _db
        .collection(_colOrders)
        .where('customerId', isEqualTo: customerId)
        .snapshots()
        .map((snap) {
          final orders = snap.docs
              .map((d) => OrderModel.fromMap(d.data(), d.id))
              .toList();
          orders.sort((a, b) => b.createdAt.compareTo(a.createdAt));
          return orders;
        });
  }

  // Stream single order (for tracking)
  static Stream<OrderModel?> streamOrder(String orderId) {
    return _db
        .collection(_colOrders)
        .doc(orderId)
        .snapshots()
        .map((snap) =>
            snap.exists ? OrderModel.fromMap(snap.data()!, snap.id) : null);
  }

  // آخر الطلبات (admin)، بعدد تزيده شاشة الطلبات عند طلب الأقدم. أرقام اللوحة
  // والتقارير من getOrdersSummary بنطاق تاريخ مستقل، فلا يؤثر هذا الحد عليها
  static Stream<List<OrderModel>> streamRecentOrders(int limit) {
    return _db
        .collection(_colOrders)
        .orderBy('createdAt', descending: true)
        .limit(limit)
        .snapshots()
        .map((snap) => snap.docs.map((d) => OrderModel.fromMap(d.data(), d.id)).toList());
  }

  // استرجاع المستحق للعميل عبر الخادم (المدير بصلاحية الطلبات وحده): الخادم يحسب
  // المبلغ من الطلب ومن ميسر، ولا يُرسل أي مبلغ من هنا. يرجع ما استُرجع بالريال
  static Future<double> refundOrder(String orderId) async {
    const failure = 'تعذّر الاسترجاع، حدّث الصفحة وتأكد من حالته قبل إعادة المحاولة';
    final data = await _postToServer(
        '$kWorkerUrl/orders/refund', {'orderId': orderId}, failure: failure);
    return (data['refundedAmount'] as num?)?.toDouble() ?? 0;
  }

  // المدير أرجع الباقي للعميل خارج ميسر ويؤكده. المبلغ المرسل للمقارنة فقط: يرفض الخادم
  // إن تغيّر المستحق بعد أن رآه المدير
  static Future<void> confirmManualRefund(String orderId, double amount) => _postToServer(
      '$kWorkerUrl/orders/refund/manual', {'orderId': orderId, 'amount': amount},
      failure: 'تعذّر التأكيد، حدّث الصفحة وحاول مجدداً');

  // الطلبات المدفوعة إلكترونياً التي بقي للعميل منها مبلغ (ملغاة أو نقصت أصنافها).
  // فلترة واحدة في Firestore (paymentStatus) والباقي في Dart لتجنب Composite Index
  // الدفع الإلكتروني بانتظار التأكيد (D-023). paymentOpen يضعه الخادم على الطلب
  // الإلكتروني المعلّق وحده، فلا تُقرأ الطلبات النقدية (PAY-005)
  static Stream<List<OrderModel>> streamAwaitingOnlinePayment() {
    return _db
        .collection(_colOrders)
        .where('paymentOpen', isEqualTo: true)
        .snapshots()
        .map((snap) {
          final orders = snap.docs
              .map((d) => OrderModel.fromMap(d.data(), d.id))
              .where((o) =>
                  (o.paymentMethod == PaymentMethod.mada || o.paymentMethod == PaymentMethod.applePay) &&
                  o.status != OrderStatus.cancelled)
              .toList();
          orders.sort((a, b) => a.createdAt.compareTo(b.createdAt));
          return orders;
        });
  }

  // المطابقة اليومية مع ميسر: الخادم يقارن ويحفظ النتيجة، والواجهة تعرضها فقط
  static const _reconcileFailure = 'تعذّرت المطابقة، حاول بعد قليل';

  static Future<void> reconcileDay(String day) => _postToServer(
      '$kWorkerUrl/payments/reconciliation', {'action': 'run', 'day': day},
      failure: _reconcileFailure);

  static Future<void> reviewReconciliation(String day) => _postToServer(
      '$kWorkerUrl/payments/reconciliation', {'action': 'review', 'day': day},
      failure: _reconcileFailure);

  // تنبيهات تيليجرام: الإعداد كله في الخادم، والواجهة ترسل الأمر وتعرض الحالة
  static Future<Map<String, dynamic>> telegramSettings(Map<String, dynamic> body) =>
      _postToServer('$kWorkerUrl/telegram/settings', body,
          failure: 'تعذّر الاتصال، حاول بعد قليل');

  static Stream<List<Reconciliation>> streamReconciliations() => _db
      .collection('reconciliations')
      .orderBy('day', descending: true)
      .limit(30)
      .snapshots()
      .map((snap) => snap.docs.map((d) => Reconciliation.fromMap(d.data())).toList());

  static Stream<List<OrderModel>> streamPendingRefunds() {
    return _db
        .collection(_colOrders)
        .where('paymentStatus', isEqualTo: PaymentStatus.paid.name)
        .snapshots()
        .map((snap) {
          final orders = snap.docs
              .map((d) => OrderModel.fromMap(d.data(), d.id))
              .where((o) => o.refundDue > 0)
              .toList();
          orders.sort((a, b) => a.updatedAt.compareTo(b.updatedAt));
          return orders;
        });
  }

  // دعوات تعيين لم يردّ عليها المندوب بعد — تُعرض له كـ"قبول/رفض" بغض النظر عن
  // مرحلة تجهيز الطلب (قد يُسنَد المندوب من لحظة وصول الطلب للمطبخ)
  // فلترة واحدة فقط في Firestore (driverId) والباقي في Dart لتجنب Composite Index
  static Stream<List<OrderModel>> streamDriverInvitations(String driverId) {
    return _db
        .collection(_colOrders)
        .where('driverId', isEqualTo: driverId)
        .snapshots()
        .map((snap) {
          final orders = snap.docs
              .map((d) => OrderModel.fromMap(d.data(), d.id))
              .where((o) =>
                  o.isAwaitingDriverAcceptance &&
                  o.status != OrderStatus.delivered &&
                  o.status != OrderStatus.cancelled)
              .toList();
          orders.sort((a, b) =>
              (a.assignedAt ?? a.createdAt).compareTo(b.assignedAt ?? b.createdAt));
          return orders;
        });
  }

  // الطلبات التي وافق عليها المندوب — جاهزة للاستلام أو في الطريق بالفعل
  // تبقى ظاهرة للمندوب من لحظة قبوله وحتى التسليم — تشمل مراحل التحضير في
  // المطبخ (قيد الانتظار/مؤكد/قيد التحضير)، لا فقط "جاهز"/"في الطريق"
  static Stream<List<OrderModel>> streamDriverOrders(String driverId) {
    return _db
        .collection(_colOrders)
        .where('driverId', isEqualTo: driverId)
        .snapshots()
        .map((snap) {
          final orders = snap.docs
              .map((d) => OrderModel.fromMap(d.data(), d.id))
              .where((o) =>
                  o.driverAcceptedAt != null &&
                  o.status != OrderStatus.delivered &&
                  o.status != OrderStatus.cancelled)
              .toList();
          // الطلب الجاهز فعلياً (أو الذي يحمله المندوب بالفعل) يُعتبر "الحالي"
          // بغض النظر عن ترتيب الإسناد الزمني — قبله كان طلب أُسنِد أولاً لكن
          // لا يزال قيد التحضير في المطبخ يحجب طلباً آخر جاهزاً فعلاً للاستلام
          int readinessRank(OrderModel o) {
            switch (o.status) {
              case OrderStatus.ready:
              case OrderStatus.outForDelivery:
                return 0;
              default:
                return 1;
            }
          }

          orders.sort((a, b) {
            final rankDiff = readinessRank(a).compareTo(readinessRank(b));
            if (rankDiff != 0) return rankDiff;
            return (a.assignedAt ?? a.createdAt).compareTo(b.assignedAt ?? b.createdAt);
          });
          return orders;
        });
  }

  // Assign a driver to a delivery order — من أي مرحلة تجهيز (حتى لحظة وصول الطلب)،
  // بانتظار موافقة المندوب قبل اعتباره مسؤولاً فعلياً عنه
  static Future<void> assignDriver(
      String orderId, String driverId, String driverName, String? driverPhone) async {
    await _db.collection(_colOrders).doc(orderId).update({
      'driverId': driverId,
      'driverName': driverName,
      'driverPhone': driverPhone,
      'assignedAt': Timestamp.fromDate(DateTime.now()),
      'driverAcceptedAt': null,
      'updatedAt': Timestamp.fromDate(DateTime.now()),
    });
  }

  // Kitchen/admin cancels a driver assignment (سواء بانتظار الموافقة أو بعدها) —
  // ممنوع بعد أن يكون المندوب قد استلم الطلب فعلياً وخرج للتوصيل، حتى لو
  // استُدعيت هذه الدالة من مكان لا يخفي الزر في تلك الحالة
  static Future<void> unassignDriver(String orderId) async {
    final doc = await _db.collection(_colOrders).doc(orderId).get();
    if (doc.data()?['status'] == OrderStatus.outForDelivery.name) {
      throw Exception('لا يمكن إلغاء تعيين المندوب بعد استلامه الطلب وخروجه للتوصيل');
    }
    await _db.collection(_colOrders).doc(orderId).update({
      'driverId': null,
      'driverName': null,
      'driverPhone': null,
      'assignedAt': null,
      'driverAcceptedAt': null,
      'updatedAt': Timestamp.fromDate(DateTime.now()),
    });
  }

  // المندوب يردّ على دعوة تعيين: قبول (يثبّت driverAcceptedAt) أو رفض (يُلغي إسناده بالكامل)
  static Future<void> respondToDriverAssignment(String orderId, {required bool accepted}) async {
    if (!accepted) {
      await unassignDriver(orderId);
      return;
    }
    await _db.collection(_colOrders).doc(orderId).update({
      'driverAcceptedAt': Timestamp.fromDate(DateTime.now()),
      'updatedAt': Timestamp.fromDate(DateTime.now()),
    });
  }

  // Driver confirms pickup of an assigned order — moves it to "out for delivery"
  static Future<void> confirmPickup(String orderId) async {
    final now = DateTime.now();
    await _db.collection(_colOrders).doc(orderId).update({
      'status': OrderStatus.outForDelivery.name,
      'pickedUpAt': Timestamp.fromDate(now),
      'updatedAt': Timestamp.fromDate(now),
    });
  }

  // Driver broadcasts live GPS position while an order is active
  static Future<void> updateDriverLocation(
    String orderId,
    double lat,
    double lng,
  ) async {
    await _db.collection(_colOrders).doc(orderId).update({
      'driverLat': lat,
      'driverLng': lng,
      'driverLocationUpdatedAt': Timestamp.fromDate(DateTime.now()),
    });
  }

  // يُستدعى من العميل نفسه بعد تحويل بنكي يدوي — مسموح حسب قاعدة أمان
  // مخصَّصة في firestore.rules تقيّد الكتابة على هذا الحقل وحده فقط
  static Future<void> attachPaymentReceipt(String orderId, String receipt) async {
    await _db.collection(_colOrders).doc(orderId).update({
      'paymentReceiptUrl': receipt,
      'updatedAt': Timestamp.fromDate(DateTime.now()),
    });
  }

  // للأدمن/المطبخ فقط — بعد مراجعة إيصال التحويل البنكي اليدوي يدوياً
  static Future<void> updatePaymentStatus(String orderId, PaymentStatus status) async {
    await _db.collection(_colOrders).doc(orderId).update({
      'paymentStatus': status.name,
      'updatedAt': Timestamp.fromDate(DateTime.now()),
    });
  }

  // Update order status
  static Future<void> updateOrderStatus(
    String orderId,
    OrderStatus status, {
    String? estimatedTime,
    String? kitchenNotes,
    int? estimatedMinutes,
  }) async {
    final now = DateTime.now();
    final update = <String, dynamic>{
      'status': status.name,
      'updatedAt': Timestamp.fromDate(now),
    };
    if (estimatedTime != null) update['estimatedTime'] = estimatedTime;
    if (kitchenNotes != null) update['kitchenNotes'] = kitchenNotes;
    if (estimatedMinutes != null) {
      update['estimatedMinutes'] = estimatedMinutes;
      update['estimatedSetAt'] = Timestamp.fromDate(now);
    }
    await _db.collection(_colOrders).doc(orderId).update(update);
  }

  // تغيير الحالة بشرط أنها لم تتغير من جهاز آخر منذ عرض الطلب على الشاشة
  static Future<void> advanceOrderStatus(
    String orderId, {
    required OrderStatus from,
    required OrderStatus to,
  }) {
    final ref = _db.collection(_colOrders).doc(orderId);
    return _db.runTransaction((tx) async {
      final snap = await tx.get(ref);
      if (snap.data()?['status'] != from.name) {
        throw Exception('هذا الطلب تغيّرت حالته من جهاز آخر');
      }
      // كما في القواعد (ORD-013): الموقوف على رد العميل يُلغى ولا يتقدم
      if (to != OrderStatus.cancelled &&
          from != OrderStatus.outForDelivery &&
          ((snap.data()?['unavailableItemIds'] as List?) ?? const []).isNotEmpty) {
        throw Exception('الطلب بانتظار رد العميل على أصناف غير متوفرة');
      }
      tx.update(ref, {
        'status': to.name,
        'updatedAt': Timestamp.fromDate(DateTime.now()),
        if (to == OrderStatus.cancelled) ...await _cancelStamp(tx),
      });
    });
  }

  // من ألغى الطلب ومتى، باسمه كما في ملفه، فالقواعد تقارنه به وترفض إلغاء الموظف بدونه
  // (المراجعة المستقلة 2026-12-19، البند 1)
  static Future<Map<String, dynamic>> _cancelStamp([Transaction? tx]) async {
    final uid = FirebaseAuth.instance.currentUser!.uid;
    final ref = _db.collection('users').doc(uid);
    final data = (tx != null ? await tx.get(ref) : await ref.get()).data();
    return {
      'cancelledBy': uid,
      'cancelledByName': data != null && data.containsKey('name') ? data['name'] : '',
      'cancelledAt': FieldValue.serverTimestamp(),
    };
  }

  // العميل يوافق على إزالة الأصناف غير المتوفرة — الخادم يحذفها ويعيد الحساب،
  // لأن القواعد تمنع أي متصفح من تعديل أصناف الطلب وأسعاره
  static Future<void> acknowledgeUnavailableItems(OrderModel order) async {
    await _postToServer('$_ordersUrl/acknowledge-unavailable',
        {'orderId': order.id, 'itemIds': order.unavailableItemIds});
  }

  // Cancel order (customer)
  static Future<void> cancelOrder(String orderId) async {
    await _db.collection(_colOrders).doc(orderId).update({
      'status': OrderStatus.cancelled.name,
      'updatedAt': Timestamp.fromDate(DateTime.now()),
      ...await _cancelStamp(),
    });
  }

  // ملخص التقارير. الأيام الأخيرة تُقرأ طلباتها مباشرة لأنها قد تتغير، وما قبلها من
  // ملخصات يومية محفوظة، حتى لا تكلف الضغطة قراءة كل طلب منذ بداية التشغيل.
  static const String _colDaySummaries = 'daily_summaries';
  static const int _liveReportDays = 3;

  static Future<Map<String, dynamic>> getOrdersSummary(
    RestaurantSettings settings, {
    DateTime? from,
  }) async {
    final liveStart =
        settings.currentBusinessDayStart.subtract(const Duration(days: _liveReportDays));
    if (from != null && !from.isBefore(liveStart)) {
      return summarizeOrders(await _ordersSince(from));
    }

    try {
      await _saveFinishedDays(settings, liveStart);
      final total = await _savedDaysBefore(settings.businessDayKeyOf(liveStart), from, settings);
      final live = DaySummary();
      (await _ordersSince(liveStart)).forEach(live.addOrder);
      return (total..merge(live)).toReport();
    } on FirebaseException {
      // من لا يقدر على حفظ الملخصات يبقى يرى التقرير، بقراءة الطلبات مباشرة
      return summarizeOrders(await _ordersSince(from));
    }
  }

  static Future<List<OrderModel>> _ordersSince(DateTime? from) async {
    Query<Map<String, dynamic>> query = _db.collection(_colOrders);
    if (from != null) {
      query = query.where('createdAt', isGreaterThanOrEqualTo: Timestamp.fromDate(from));
    }
    final snap = await query.get();
    return snap.docs.map((d) => OrderModel.fromMap(d.data(), d.id)).toList();
  }

  // يلخص مرة واحدة ما انتهى من أيام منذ آخر حفظ. مستند _meta يحدد ما تم تلخيصه
  static Future<void> _saveFinishedDays(RestaurantSettings settings, DateTime before) async {
    final metaRef = _db.collection(_colDaySummaries).doc('_meta');
    final savedUntil = (await metaRef.get()).data()?['savedUntil'] as Timestamp?;
    if (savedUntil != null && !savedUntil.toDate().isBefore(before)) return;

    Query<Map<String, dynamic>> query = _db
        .collection(_colOrders)
        .where('createdAt', isLessThan: Timestamp.fromDate(before));
    if (savedUntil != null) {
      query = query.where('createdAt', isGreaterThanOrEqualTo: savedUntil);
    }
    final snap = await query.get();
    final days = summarizeByDay(
      snap.docs.map((d) => OrderModel.fromMap(d.data(), d.id)).toList(),
      settings.businessDayKeyOf,
    ).entries.toList();

    // الدفعة الواحدة في Firestore لا تتجاوز 500 كتابة
    for (var i = 0; i < days.length; i += 400) {
      final batch = _db.batch();
      for (final day in days.skip(i).take(400)) {
        batch.set(_db.collection(_colDaySummaries).doc(day.key), day.value.toMap());
      }
      await batch.commit();
    }
    await metaRef.set({'savedUntil': Timestamp.fromDate(before)});
  }

  static Future<DaySummary> _savedDaysBefore(
    String beforeKey,
    DateTime? from,
    RestaurantSettings settings,
  ) async {
    Query<Map<String, dynamic>> query = _db
        .collection(_colDaySummaries)
        .where(FieldPath.documentId, isLessThan: beforeKey);
    if (from != null) {
      query = query.where(
        FieldPath.documentId,
        isGreaterThanOrEqualTo: settings.businessDayKeyOf(from),
      );
    }
    final snap = await query.get();
    final total = DaySummary();
    for (final doc in snap.docs) {
      total.merge(DaySummary.fromMap(doc.data()));
    }
    return total;
  }

  // تقرير إغلاق يوم عمل واحد يبدأ من dayStart
  static Future<ClosingReport> getClosingReport(DateTime dayStart) async {
    final snap = await _db
        .collection(_colOrders)
        .where('createdAt', isGreaterThanOrEqualTo: Timestamp.fromDate(dayStart))
        .where('createdAt', isLessThan: Timestamp.fromDate(dayStart.add(const Duration(days: 1))))
        .get();
    return ClosingReport.fromOrders(
      snap.docs.map((d) => OrderModel.fromMap(d.data(), d.id)).toList(),
    );
  }

  // Stream daily order counts for the last 7 days
  static Future<List<Map<String, dynamic>>> getDailyStats(RestaurantSettings settings) async {
    final todayStart = settings.currentBusinessDayStart;

    final snap = await _db
        .collection(_colOrders)
        .where(
          'createdAt',
          isGreaterThanOrEqualTo:
              Timestamp.fromDate(todayStart.subtract(const Duration(days: 6))),
        )
        .get();

    final orders = snap.docs.map((d) => OrderModel.fromMap(d.data(), d.id)).toList();
    final dailyMap = <String, Map<String, dynamic>>{};

    for (int i = 0; i < 7; i++) {
      final key = settings.businessDayKeyOf(todayStart.subtract(Duration(days: 6 - i)));
      dailyMap[key] = {'date': key, 'orders': 0, 'revenue': 0.0};
    }

    for (final order in orders) {
      final key = settings.businessDayKeyOf(order.createdAt);
      if (dailyMap.containsKey(key)) {
        dailyMap[key]!['orders'] = (dailyMap[key]!['orders'] as int) + 1;
        if (order.status == OrderStatus.delivered) {
          dailyMap[key]!['revenue'] = (dailyMap[key]!['revenue'] as double) + order.total;
        }
      }
    }

    return dailyMap.values.toList();
  }
}
