import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/models/order_model.dart';
import '../../../core/models/settings_model.dart';
import '../../../core/models/support_ticket_model.dart';
import '../../../core/providers/auth_provider.dart';
import '../../../core/providers/settings_provider.dart';
import '../../../core/services/support_service.dart';
import '../../../shared/widgets/app_button.dart';
import '../../../shared/widgets/gradient_container.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../../auth/widgets/guest_checkout_sheet.dart';
import '../providers/orders_provider.dart';

const String _orderIssue = 'مشكلة بطلب';
const String _deliveryIssue = 'مشكلة بالتوصيل';
const List<String> _supportCategories = ['استفسار عام', _orderIssue, _deliveryIssue, 'شكوى', 'اقتراح'];
const List<String> _deliveryReasons = [
  'تأخر',
  'لم يصلني الطلب',
  'الطلب ناقص أو خطأ',
  'وصل متضرراً أو بارداً',
  'تعامل المندوب',
];

class SupportScreen extends ConsumerWidget {
  const SupportScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(settingsProvider);
    final user = ref.watch(authProvider);
    // من بطاقة الشكر بعد التسليم: /support?order=<id>، فتُفتح تذكرة جديدة والطلب مرتبط
    final linkOrderId = GoRouterState.of(context).uri.queryParameters['order'];
    final linked = linkOrderId == null
        ? null
        : (ref.watch(customerOrdersStreamProvider).valueOrNull ?? const <OrderModel>[])
            .where((o) => o.id == linkOrderId)
            .firstOrNull;

    return Scaffold(
      appBar: AppBar(
        title: const Text('الدعم الفني'),
        leading: IconButton(icon: Icon(Icons.arrow_back_ios), onPressed: () => context.pop()),
      ),
      // وضع واتساب متاح دائماً، ووضع التذاكر داخل التطبيق يحتاج تسجيل الدخول
      body: settings.isWhatsappSupportMode
          ? _WhatsappSupportView(
              settings: settings,
              userName: user?.name ?? '',
              userPhone: user?.phone ?? '',
              orderLabel: linked?.orderNumberLabel,
            )
          : user == null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(32),
                    child: AppButton(
                      label: 'تسجيل الدخول',
                      icon: Icons.login,
                      width: double.infinity,
                      onPressed: () async {
                        final loggedIn = await showCustomerLoginSheet(context);
                        if (loggedIn != null) await ref.read(authProvider.notifier).login(loggedIn);
                      },
                    ),
                  ),
                )
              : _TicketListView(
                  userId: user.id,
                  userName: user.name,
                  userPhone: user.phone,
                  linkOrderId: linkOrderId,
                ),
    );
  }
}

// ─── وضع واتساب: لا تذاكر داخل التطبيق، مجرد فتح محادثة مباشرة ──────────────
class _WhatsappSupportView extends StatelessWidget {
  final RestaurantSettings settings;
  final String userName;
  final String userPhone;
  final String? orderLabel;
  const _WhatsappSupportView(
      {required this.settings, required this.userName, required this.userPhone, this.orderLabel});

  @override
  Widget build(BuildContext context) {
    final number = settings.effectiveSupportWhatsapp.replaceAll(RegExp(r'\D'), '');
    final hasNumber = number.isNotEmpty;

    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            GradientContainer(
              borderRadius: 50,
              padding: const EdgeInsets.all(22),
              child: const Icon(Icons.chat, color: Colors.white, size: 40),
            ).animate().scale(duration: 500.ms, curve: Curves.elasticOut),
            const SizedBox(height: 20),
            Text('تواصل معنا عبر واتساب',
                style: TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.bold, fontSize: 18)),
            const SizedBox(height: 8),
            Text(
              hasNumber
                  ? 'فريق الدعم الفني جاهز للرد عليك مباشرة عبر واتساب'
                  : 'لم يُحدَّد رقم واتساب للدعم بعد، تواصل مع المطعم من شاشة أخرى',
              style: TextStyle(color: AppColors.textSecondary),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 28),
            if (hasNumber)
              AppButton(
                label: 'فتح واتساب',
                icon: Icons.chat,
                width: double.infinity,
                onPressed: () {
                  final lines = ['مرحباً، أحتاج مساعدة.'];
                  if (orderLabel != null) lines.add('الطلب: #$orderLabel');
                  if (userPhone.isNotEmpty) lines.add('الجوال: $userPhone');
                  final text = Uri.encodeComponent(lines.join('\n'));
                  launchUrl(Uri.parse('https://wa.me/$number?text=$text'), mode: LaunchMode.externalApplication);
                },
              ),
          ],
        ),
      ),
    );
  }
}

// ─── وضع التذاكر داخل التطبيق ────────────────────────────────────────────────
class _TicketListView extends StatefulWidget {
  final String userId;
  final String userName;
  final String userPhone;
  final String? linkOrderId;
  const _TicketListView(
      {required this.userId, required this.userName, required this.userPhone, this.linkOrderId});

  @override
  State<_TicketListView> createState() => _TicketListViewState();
}

class _TicketListViewState extends State<_TicketListView> {
  @override
  void initState() {
    super.initState();
    if (widget.linkOrderId != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _openNewTicketSheet(context, linkOrderId: widget.linkOrderId);
      });
    }
  }

  void _openNewTicketSheet(BuildContext context, {String? linkOrderId}) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _NewTicketSheet(
        userId: widget.userId,
        userName: widget.userName,
        userPhone: widget.userPhone,
        linkOrderId: linkOrderId,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final userId = widget.userId;
    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openNewTicketSheet(context),
        backgroundColor: AppColors.purple,
        icon: const Icon(Icons.add, color: Colors.white),
        label: const Text('تذكرة جديدة', style: TextStyle(color: Colors.white)),
      ),
      body: StreamBuilder<List<SupportTicketModel>>(
        stream: SupportService.streamMyTickets(userId),
        builder: (context, snap) {
          if (!snap.hasData) return const LoadingWidget(message: 'جاري التحميل...');
          final tickets = snap.data!;
          if (tickets.isEmpty) {
            return EmptyState(
              message: 'لا توجد طلبات دعم سابقة\nاضغط + لإنشاء طلب جديد',
              icon: Icons.support_agent_outlined,
            );
          }
          return ListView.builder(
            padding: const EdgeInsets.fromLTRB(14, 14, 14, 90),
            itemCount: tickets.length,
            itemBuilder: (_, i) => _TicketTile(ticket: tickets[i]),
          );
        },
      ),
    );
  }
}

class _TicketTile extends StatelessWidget {
  final SupportTicketModel ticket;
  const _TicketTile({required this.ticket});

  @override
  Widget build(BuildContext context) {
    final isOpen = ticket.status == SupportTicketStatus.open;
    final last = ticket.lastMessage;
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: (isOpen ? AppColors.purple : AppColors.textHint).withOpacity(0.2)),
      ),
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
        onTap: () => context.push('/support/${ticket.id}'),
        leading: CircleAvatar(
          backgroundColor: (isOpen ? AppColors.purple : AppColors.textHint).withOpacity(0.12),
          child: Icon(Icons.support_agent, color: isOpen ? AppColors.purple : AppColors.textHint),
        ),
        title: Text(ticket.category,
            style: TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.bold, fontSize: 14)),
        subtitle: Text(
          last?.text ?? '',
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(color: AppColors.textHint, fontSize: 12),
        ),
        trailing: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
              decoration: BoxDecoration(
                color: (isOpen ? AppColors.success : AppColors.textHint).withOpacity(0.12),
                borderRadius: BorderRadius.circular(6),
              ),
              child: Text(ticket.status.label,
                  style: TextStyle(
                      color: isOpen ? AppColors.success : AppColors.textHint,
                      fontSize: 10,
                      fontWeight: FontWeight.bold)),
            ),
            const SizedBox(height: 4),
            Text(DateFormat('dd/MM hh:mm a').format(ticket.updatedAt),
                style: TextStyle(color: AppColors.textHint, fontSize: 9.5)),
          ],
        ),
      ),
    );
  }
}

class _NewTicketSheet extends ConsumerStatefulWidget {
  final String userId;
  final String userName;
  final String userPhone;
  final String? linkOrderId;
  const _NewTicketSheet(
      {required this.userId, required this.userName, required this.userPhone, this.linkOrderId});

  @override
  ConsumerState<_NewTicketSheet> createState() => _NewTicketSheetState();
}

class _NewTicketSheetState extends ConsumerState<_NewTicketSheet> {
  // من رابط الطلب: بلا نوع محدد مسبقاً، فيختار العميل
  late String? _category = widget.linkOrderId == null ? _supportCategories.first : null;
  late String? _orderId = widget.linkOrderId;
  String? _reason;
  final _msgCtrl = TextEditingController();
  bool _sending = false;

  bool get _orderCategory => _category == _orderIssue || _category == _deliveryIssue;

  @override
  void dispose() {
    _msgCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit(List<OrderModel> orders) async {
    final category = _category;
    if (category == null) return;
    final text = _msgCtrl.text.trim();
    final reason = category == _deliveryIssue ? _reason : null;
    if (text.isEmpty && reason == null) return;
    var message = reason == null ? text : (text.isEmpty ? reason : '$reason: $text');
    if (message.length > 1000) message = message.substring(0, 1000);
    final linked = _orderId == null ? null : orders.where((o) => o.id == _orderId).firstOrNull;
    setState(() => _sending = true);
    try {
      final id = await SupportService.createTicket(
        customerId: widget.userId,
        customerName: widget.userName,
        customerPhone: widget.userPhone,
        category: category,
        message: message,
        orderId: linked?.id,
        orderNumber: linked?.orderNumber,
        reason: reason,
      );
      if (mounted) {
        Navigator.pop(context);
        context.push('/support/$id');
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  Widget _chip(String label, bool selected, VoidCallback onTap) => ChoiceChip(
        label: Text(label),
        selected: selected,
        onSelected: (_) => onTap(),
        selectedColor: AppColors.purple,
        labelStyle: TextStyle(color: selected ? Colors.white : AppColors.textPrimary, fontSize: 12.5),
        backgroundColor: AppColors.surfaceLight,
      );

  Widget _label(String text) => Padding(
        padding: const EdgeInsets.only(top: 16, bottom: 8),
        child: Text(text,
            style: TextStyle(color: AppColors.textSecondary, fontSize: 12.5, fontWeight: FontWeight.w600)),
      );

  @override
  Widget build(BuildContext context) {
    final all = [...(ref.watch(customerOrdersStreamProvider).valueOrNull ?? const <OrderModel>[])]
      ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
    final recent = all.take(5).toList();
    // الطلب المرتبط من الرابط يبقى ظاهراً ولو لم يكن من آخر خمسة
    final linked = widget.linkOrderId == null ? null : all.where((o) => o.id == widget.linkOrderId).firstOrNull;
    if (linked != null && !recent.any((o) => o.id == linked.id)) recent.insert(0, linked);
    final showOrders = recent.isNotEmpty && (_orderCategory || _orderId != null);
    final canSend = _category != null &&
        (_msgCtrl.text.trim().isNotEmpty || (_category == _deliveryIssue && _reason != null));
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: Container(
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: const BorderRadius.vertical(top: Radius.circular(22)),
        ),
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                margin: const EdgeInsets.only(bottom: 16),
                decoration: BoxDecoration(color: AppColors.surfaceLight, borderRadius: BorderRadius.circular(2)),
              ),
            ),
            Text('طلب دعم جديد',
                style: TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.bold, fontSize: 17)),
            const SizedBox(height: 16),
            Text('نوع الطلب', style: TextStyle(color: AppColors.textSecondary, fontSize: 12.5, fontWeight: FontWeight.w600)),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final c in _supportCategories) _chip(c, c == _category, () => setState(() => _category = c)),
              ],
            ),
            if (_category == _deliveryIssue) ...[
              _label('السبب'),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final r in _deliveryReasons)
                    _chip(r, r == _reason, () => setState(() => _reason = _reason == r ? null : r)),
                ],
              ),
            ],
            if (showOrders) ...[
              _label('الطلب'),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final o in recent)
                    _chip('#${o.orderNumberLabel} · ${DateFormat('dd/MM').format(o.createdAt)}', o.id == _orderId,
                        () => setState(() => _orderId = _orderId == o.id ? null : o.id)),
                ],
              ),
            ],
            const SizedBox(height: 16),
            TextField(
              controller: _msgCtrl,
              onChanged: (_) => setState(() {}),
              maxLines: 4,
              inputFormatters: [LengthLimitingTextInputFormatter(1000)],
              style: TextStyle(color: AppColors.textPrimary),
              decoration: InputDecoration(
                hintText: 'اشرح مشكلتك أو استفسارك بالتفصيل...',
                filled: true,
                fillColor: AppColors.surfaceLight,
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
              ),
            ),
            const SizedBox(height: 18),
            AppButton(
              label: 'إرسال',
              icon: Icons.send,
              isLoading: _sending,
              width: double.infinity,
              onPressed: canSend ? () => _submit(all) : null,
            ),
          ],
        ),
      ),
    );
  }
}
