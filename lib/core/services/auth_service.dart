import 'dart:convert';
import 'dart:math';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../constants/app_config.dart';
import '../constants/app_permissions.dart';
import '../../shared/utils/hosts.dart';
import '../models/user_model.dart';

class AuthService {
  static final FirebaseAuth _auth = FirebaseAuth.instance;
  static final FirebaseFirestore _db = FirebaseFirestore.instance;
  static const String _colUsers = 'users';

  static String _pseudoEmail(String normalizedPhone) =>
      '$normalizedPhone@meals.local';

  static String phonePasswordError(String code) {
    switch (code) {
      case 'user-not-found':
      case 'invalid-credential':
      case 'wrong-password':
        return 'رقم الجوال أو كلمة المرور غير صحيحة';
      case 'email-already-in-use':
        return 'يوجد حساب مسجّل بهذا الرقم مسبقاً، سجّل الدخول بدلاً من ذلك';
      case 'weak-password':
        return 'كلمة المرور ضعيفة، اختر كلمة مرور أطول';
      case 'invalid-email':
        return 'رقم الجوال غير صحيح';
      case 'too-many-requests':
        return 'طلبات كثيرة، حاول لاحقاً';
      case 'network-request-failed':
        return 'تحقق من اتصال الإنترنت';
      default:
        return 'خطأ: $code';
    }
  }

  // stream وثيقة المستخدم الحالي — يُستخدم لمزامنة صلاحياته حياً
  static Stream<UserModel?> streamUserById(String userId) {
    return _db.collection(_colUsers).doc(userId).snapshots().map((doc) =>
        doc.exists ? UserModel.fromMap(doc.data()!, doc.id) : null);
  }

  // ─── الجلسة ───────────────────────────────────────────────────────────────
  static Future<void> saveSession(UserModel user) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('user_id', user.id);
    await prefs.setString('user_phone', user.phone);
    await prefs.setString('user_name', user.name);
    await prefs.setString('user_role', user.role.name);
  }

  static Future<UserModel?> loadSession() async {
    // على الويب تُستعاد جلسة Firebase Auth من IndexedDB بشكل غير متزامن،
    // فـcurrentUser قد يعود null مباشرةً حتى لو كانت هناك جلسة محفوظة.
    // authStateChanges().first ينتظر اكتمال هذا الاستعادة قبل المتابعة.
    final firebaseUser = await _auth.authStateChanges().first;
    final prefs = await SharedPreferences.getInstance();

    // بلا جلسة Firebase حقيقية لا نستعيد المستخدم من الكاش: كانت الواجهة تظهر
    // كمدير مسجّل بينما ترفض قاعدة البيانات كل حفظ (جلسة انتهت أو أُبطلت)
    // وجلسة الضيف القديمة (قبل الدخول برمز التحقق) لا تُعامل كدخول: يُطلب رقمه
    // ورمزه عند الطلب، وتبقى جلسة Firebase حتى تنتقل طلباته القديمة لحسابه
    if (firebaseUser == null || firebaseUser.isAnonymous) {
      await clearSessionCache();
      return null;
    }

    try {
      final doc = await _db.collection(_colUsers).doc(firebaseUser.uid).get();
      if (doc.exists) {
        final user = UserModel.fromMap(doc.data()!, doc.id);
        if (await _staffSessionOnCustomerHost(user.role)) return null;
        await saveSession(user); // حدّث الكاش المحلي بأحدث بيانات
        return user;
      }
    } catch (_) {}

    // تعذّر الاتصال: الكاش المحلي فقط، وبشرط أنه لنفس الجلسة الحالية
    final id = firebaseUser.uid;
    if (prefs.getString('user_id') != id) return null;
    final cachedRole = prefs.getString('user_role') ?? 'customer';
    if (cachedRole != UserRole.customer.name &&
        await _staffSessionOnCustomerHost(UserRole.admin)) {
      return null;
    }
    return UserModel(
      id: id,
      phone: prefs.getString('user_phone') ?? '',
      name: prefs.getString('user_name') ?? '',
      role: UserRole.values.firstWhere(
        (r) => r.name == (prefs.getString('user_role') ?? 'customer'),
        orElse: () => UserRole.customer,
      ),
      createdAt: DateTime.now(),
    );
  }

  // بعد فصل العناوين (hosts.dart) لا تبقى جلسة موظف على عنوان العميل، حتى لا تظهر
  // صفحاته بهوية موظف. تُغلق هنا فقط، وجلسته على عنوان الموظفين كما هي
  static Future<bool> _staffSessionOnCustomerHost(UserRole role) async {
    if (!hostsSeparated || !isCustomerHost || role == UserRole.customer) return false;
    await _auth.signOut();
    await clearSessionCache();
    return true;
  }

  static Future<void> clearSessionCache() async {
    final prefs = await SharedPreferences.getInstance();
    for (final key in ['user_id', 'user_phone', 'user_name', 'user_role']) {
      await prefs.remove(key);
    }
  }

  static Future<void> logout() async {
    await _auth.signOut();
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
  }

  // استعادة كلمة مرور الموظف، الخطوة 1: الخادم يتحقق من الرمز ويعيد تصريحاً لمرة واحدة
  // (10 دقائق). null = الرمز خاطئ. يرمي برسالة الخادم عند قفل الرقم أو أي خطأ آخر
  static Future<String?> verifyResetOtp(String phone, String otp) async {
    final res = await http.post(
      Uri.parse('$kWorkerUrl/staff/verify-reset-otp'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'phone': phone, 'otp': otp}),
    );
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode == 401) return null;
    if (res.statusCode != 200 || data['resetToken'] is! String) {
      throw Exception(data['message'] ?? 'تعذّر التحقق من الرمز، حاول مجدداً');
    }
    return data['resetToken'] as String;
  }

  // الخطوة 2: تعيين كلمة المرور بالتصريح
  static Future<void> resetPasswordByOtp({
    required String phone,
    required String resetToken,
    required String newPassword,
  }) async {
    final res = await http.post(
      Uri.parse('$kWorkerUrl/staff/reset-password-otp'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'phone': phone, 'resetToken': resetToken, 'newPassword': newPassword}),
    );
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode == 404) throw Exception('الرقم غير مسجّل في النظام');
    if (res.statusCode == 403) throw Exception('هذا الرقم ليس حساب موظف');
    if (res.statusCode == 401) {
      throw Exception(data['message'] ?? 'انتهت صلاحية التحقق، اطلب رمزاً جديداً');
    }
    if (res.statusCode != 200 || data['ok'] != true) {
      throw Exception(data['message'] ?? 'تعذّر إعادة تعيين كلمة المرور');
    }
  }

  static Future<void> updateUserName(String userId, String name) async {
    // استخدم set+merge بدلاً من update حتى يعمل حتى لو لم يكن الـ document موجوداً
    await _db.collection(_colUsers).doc(userId).set(
      {'name': name},
      SetOptions(merge: true),
    );
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('user_name', name);
  }

  // يحفظ موقع التوصيل الافتراضي للعميل — يُستخدم تلقائياً في المرات القادمة حتى يغيّره
  static Future<void> updateSavedLocation(
    String userId, {
    required double lat,
    required double lng,
    String? address,
  }) async {
    await _db.collection(_colUsers).doc(userId).set(
      {'savedLat': lat, 'savedLng': lng, 'savedAddress': address},
      SetOptions(merge: true),
    );
  }

  static Stream<List<UserModel>> streamAllUsers() {
    return _db
        .collection(_colUsers)
        .orderBy('createdAt', descending: true)
        .snapshots()
        .map((s) =>
            s.docs.map((d) => UserModel.fromMap(d.data(), d.id)).toList());
  }

  static Future<void> changeUserRole(String userId, UserRole role) async {
    await _db.collection(_colUsers).doc(userId).update({'role': role.name});
  }

  static Future<void> setExtraRoles(
      String userId, List<String> extraRoles) async {
    await _db
        .collection(_colUsers)
        .doc(userId)
        .update({'extraRoles': extraRoles});
  }

  static Future<void> setSystemRole(String userId, String systemRole) async {
    await _db
        .collection(_colUsers)
        .doc(userId)
        .update({'systemRole': systemRole});
  }

  static Future<void> setPermissions(
      String userId, Map<String, bool> permissions) async {
    await _db
        .collection(_colUsers)
        .doc(userId)
        .update({'permissions': permissions});
  }

  // ترقية حساب عميل (مجهول) إلى موظف (مطبخ/إدارة/مندوب):
  // ينشئ حساب Firebase Auth جديداً بالجوال+كلمة مرور ثم يحذف مستند الفايرستور القديم.
  // الطلبات القديمة تبقى مرتبطة بالـUID القديم ولا يمكن ترحيلها بدون Admin SDK.
  static Future<void> promoteCustomerToStaff({
    required String oldUserId,
    required String phone,
    required String name,
    required String password,
    required UserRole newRole,
    Map<String, bool> permissions = const {},
  }) async {
    await createStaffUser(phone, name, newRole, password, permissions: permissions);
    await deleteUserProfile(oldUserId);
  }

  // يعدّل اسم مستخدم آخر من لوحة الأدمن — عمداً لا يلمس SharedPreferences
  // المحلي (بخلاف updateUserName أعلاه المخصَّصة لتعديل العميل اسمه هو)، وإلا
  // لاستبدلت جلسة الأدمن المحلية نفسها باسم المستخدم الآخر الذي يعدّله
  static Future<void> adminUpdateUserName(String userId, String name) async {
    await _db.collection(_colUsers).doc(userId).update({'name': name});
  }

  // يحذف الملف فقط — لحساب عميل مجهول رُقّي لموظف بحساب جديد في promoteCustomerToStaff.
  // لحذف مستخدم فعلياً استخدم deleteUser.
  static Future<void> deleteUserProfile(String userId) async {
    await _db.collection(_colUsers).doc(userId).delete();
  }

  // ─── دخول العميل برقم جواله ────────────────────────────────────────────────
  // الخادم يتحقق من الرمز ويُصدر توكناً بمعرّف ثابت لهذا الرقم، فيكون للعميل
  // الحساب نفسه وطلباته نفسها في أي جهاز. يُعيد null إن كان الرمز خاطئاً.
  static Future<UserModel?> customerLogin({
    required String phone,
    required String otp,
  }) async {
    final current = _auth.currentUser;
    final guestToken = current != null && current.isAnonymous ? await current.getIdToken() : null;

    final res = await http.post(
      Uri.parse('$kWorkerUrl/customer/login-otp'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'phone': phone,
        'otp': otp,
        if (guestToken != null) 'idToken': guestToken,
      }),
    );
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode == 401) return null;
    if (res.statusCode != 200 || data['ok'] != true) {
      throw Exception(data['message'] ?? 'تعذّر تسجيل الدخول، حاول مجدداً');
    }

    final cred = await _auth.signInWithCustomToken(data['customToken'] as String);
    final doc = await _db.collection(_colUsers).doc(cred.user!.uid).get();
    return UserModel.fromMap(doc.data()!, doc.id);
  }


  // إنشاء موظف مباشرة من الأدمن — يُنشئ حساب Firebase Auth حقيقياً (بنفس نمط
  // البريد الوهمي المستخدم لعملاء الجوال/كلمة المرور) عبر تطبيق Firebase مؤقت
  // منفصل، حتى لا تُستبدل جلسة الأدمن الحالي بجلسة الموظف الجديد فور إنشائه.
  // يسجّل الموظف دخوله لاحقاً عبر /staff-login بنفس رقمه وكلمة المرور هذه.
  // كلمة مرور أولى لا يعرفها أحد: الموظف يدخل أول مرة برمز التحقق ويضع كلمته بنفسه
  static String randomPassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    final r = Random.secure();
    return List.generate(24, (_) => chars[r.nextInt(chars.length)]).join();
  }

  // صلاحيات المدير الجديد (مراجعة 2026-12-18، البند 6): لوحة التحكم والطلبات إن كانت عند
  // مُنشئه، وكل المفاتيح مكتوبة فلا تُقرأ الخريطة فارغةً بمعنى «كل الصلاحيات»
  static Map<String, bool> newAdminPermissions(UserModel? actor) => {
        for (final e in Perm.defaultAdmin.entries)
          e.key: e.value && (actor?.hasPermission(e.key) ?? false),
      };

  static Future<UserModel> createStaffUser(
      String phone, String name, UserRole role, String password,
      {Map<String, bool> permissions = const {}}) async {
    final tempApp = await Firebase.initializeApp(
      name: 'staffCreate_${DateTime.now().microsecondsSinceEpoch}',
      options: Firebase.app().options,
    );
    try {
      final tempAuth = FirebaseAuth.instanceFor(app: tempApp);
      final credential = await tempAuth.createUserWithEmailAndPassword(
        email: _pseudoEmail(phone),
        password: password,
      );
      final firebaseUser = credential.user;
      if (firebaseUser == null) throw Exception('فشل إنشاء حساب الموظف');

      final user = UserModel(
        id: firebaseUser.uid,
        phone: phone,
        name: name,
        role: role,
        permissions: permissions,
        createdAt: DateTime.now(),
      );
      await _db.collection(_colUsers).doc(firebaseUser.uid).set(user.toMap());
      return user;
    } on FirebaseAuthException catch (e) {
      if (e.code == 'email-already-in-use') {
        // قد يكون حساباً بقي بلا ملف من موظف حُذف سابقاً، والخادم يرفض إن كان موظفاً فعلياً
        final data = await _staffApi(
          'reclaim',
          {'phone': phone, 'name': name, 'role': role.name, 'password': password},
          'يوجد موظف مسجّل بهذا الرقم مسبقاً',
        );
        return UserModel(
          id: data['uid'] as String,
          phone: phone,
          name: name,
          role: role,
          createdAt: DateTime.now(),
        );
      }
      throw Exception(phonePasswordError(e.code));
    } finally {
      await tempApp.delete();
    }
  }

  // ─── دخول فريق العمل (أدمن/مطبخ/مندوب) برقم الجوال + كلمة المرور ─────────
  static Future<UserModel> loginStaff(String phone, String password) async {
    final credential = await _auth.signInWithEmailAndPassword(
      email: _pseudoEmail(phone),
      password: password,
    );
    final firebaseUser = credential.user;
    if (firebaseUser == null) throw Exception('فشل تسجيل الدخول');
    final doc = await _db.collection(_colUsers).doc(firebaseUser.uid).get();
    if (!doc.exists) throw Exception('بيانات الموظف غير موجودة');
    final user = UserModel.fromMap(doc.data()!, doc.id);
    if (user.role == UserRole.customer) {
      await _auth.signOut();
      throw Exception('هذا الحساب ليس من فريق العمل');
    }
    return user;
  }

  // ─── تغيير كلمة مرور موظف (مطبخ/إدارة/مندوب) من لوحة الأدمن ────────────
  // نستخدم Firebase App مؤقتة (بنفس نمط createStaffUser) لتسجيل الدخول كالموظف
  // ثم تغيير كلمته دون المساس بجلسة الأدمن الحالية.
  // phone هو رقم الجوال كما خُزِّن لدى إنشاء الحساب (يُشكّل البريد الوهمي).
  static Future<void> changeStaffPassword(
      String phone, String currentPassword, String newPassword) async {
    final tempApp = await Firebase.initializeApp(
      name: 'pwChange_${DateTime.now().microsecondsSinceEpoch}',
      options: Firebase.app().options,
    );
    try {
      final tempAuth = FirebaseAuth.instanceFor(app: tempApp);
      final cred = await tempAuth.signInWithEmailAndPassword(
        email: _pseudoEmail(phone),
        password: currentPassword,
      );
      await cred.user!.updatePassword(newPassword);
    } on FirebaseAuthException catch (e) {
      throw Exception(phonePasswordError(e.code));
    } finally {
      await tempApp.delete();
    }
  }

  static String? get currentUserId => _auth.currentUser?.uid;

  // عمليات حسابات الدخول تتطلب صلاحية إدارية، فتمر عبر الخادم
  static Future<Map<String, dynamic>> _staffApi(
      String path, Map<String, dynamic> body, String failure) async {
    final idToken = await _auth.currentUser?.getIdToken();
    if (idToken == null) throw Exception(failure);
    final res = await http.post(
      Uri.parse('$kWorkerUrl/staff/$path'),
      headers: {
        'Authorization': 'Bearer $idToken',
        'Content-Type': 'application/json',
      },
      body: jsonEncode(body),
    );
    Map<String, dynamic>? data;
    try {
      data = jsonDecode(res.body) as Map<String, dynamic>;
    } on FormatException {
      data = null;
    }
    if (res.statusCode == 200 && data != null) return data;
    throw Exception(data?['message'] as String? ?? failure);
  }

  // المدير يعيّن كلمة مرور جديدة لموظف نسيها
  static Future<void> resetStaffPassword(String userId, String newPassword) async {
    await _staffApi(
      'reset-password',
      {'userId': userId, 'newPassword': newPassword},
      'تعذّر تغيير كلمة المرور، حاول مجدداً',
    );
  }

  // حذف كامل: حساب الدخول مع الملف، حتى يصير الرقم متاحاً لإضافته من جديد
  static Future<void> deleteUser(String userId) async {
    await _staffApi('delete', {'userId': userId}, 'تعذّر حذف المستخدم، حاول مجدداً');
  }

  // ─── المناديب ─────────────────────────────────────────────────────────────
  static Stream<List<UserModel>> streamDrivers() {
    return _db
        .collection(_colUsers)
        .where('role', isEqualTo: UserRole.driver.name)
        .snapshots()
        .map((s) => s.docs.map((d) => UserModel.fromMap(d.data(), d.id)).toList());
  }

  static Future<void> setDriverAvailability(String driverId, bool isAvailable) async {
    await _db
        .collection(_colUsers)
        .doc(driverId)
        .set({'isAvailable': isAvailable}, SetOptions(merge: true));
  }
}
