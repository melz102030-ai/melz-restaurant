import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../services/settings_service.dart';
import 'auth_provider.dart';
import 'settings_provider.dart';

// هل رقم هذا العميل من أرقام التجربة؟ لا يُقرأ شيء ما لم يكن وضع الصيانة مفعّلاً
final _testerStreamProvider = StreamProvider<bool>((ref) {
  final maintenance = ref.watch(settingsProvider.select((s) => s.maintenanceMode));
  final uid = ref.watch(authProvider.select((u) => u?.id));
  if (!maintenance || uid == null) return Stream.value(false);
  return SettingsService.streamIsTester(uid);
});

final isMaintenanceTesterProvider =
    Provider<bool>((ref) => ref.watch(_testerStreamProvider).valueOrNull ?? false);
