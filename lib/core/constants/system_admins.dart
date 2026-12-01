// أرقام مدراء النظام مُضمَّنة في الكود عمداً — لا يمكن لأحد (حتى قاعدة البيانات)
// أن يسقط صلاحيتهم أو يتلاعب بها؛ هذا ضمان أمني أساسي يتجاوز أي تغيير يطرأ على
// Firestore. الهاتف يُطابَق بعد توحيده فقط (أرقام فقط). نفس القائمة في
// firestore.rules (isSuperPhone) و cloudflare/receipts.js و cloudflare/lean-payments/staff.js
abstract class SystemAdmins {
  static const List<String> _superAdminPhones = ['0531131125', '0544174551'];

  static bool isSuperAdmin(String phone) =>
      _superAdminPhones.any((p) => _normalize(phone) == _normalize(p));

  static String _normalize(String p) =>
      p.replaceAll(RegExp(r'[^0-9]'), '').replaceFirst(RegExp(r'^966'), '0');
}
