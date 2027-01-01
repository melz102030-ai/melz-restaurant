import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/models/support_ticket_model.dart';
import '../../../core/providers/auth_provider.dart';
import '../../../core/services/support_service.dart';
import '../../../shared/widgets/loading_widget.dart';
import '../../support/widgets/support_thread_view.dart';
import '../customer_file/customer_file_sheet.dart';
import '../widgets/order_delivery_info.dart';

class AdminSupportTicketScreen extends ConsumerWidget {
  final String ticketId;
  const AdminSupportTicketScreen({super.key, required this.ticketId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final admin = ref.watch(authProvider);
    return Scaffold(
      appBar: AppBar(
        title: const Text('محادثة الدعم'),
        leading: IconButton(icon: Icon(Icons.arrow_back_ios), onPressed: () => context.pop()),
      ),
      body: StreamBuilder<SupportTicketModel?>(
        stream: SupportService.streamTicket(ticketId),
        builder: (context, snap) {
          if (!snap.hasData) return const LoadingWidget();
          final ticket = snap.data;
          if (ticket == null) {
            return EmptyState(message: 'لم تعد هذه التذكرة موجودة', icon: Icons.error_outline);
          }
          final isOpen = ticket.status == SupportTicketStatus.open;
          return Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 10, 14, 0),
                child: Row(
                  children: [
                    Icon(Icons.person_outline, size: 16),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Row(
                        children: [
                          Flexible(
                            child: canOpenCustomerFile(admin) && ticket.customerId.isNotEmpty
                                ? GestureDetector(
                                    onTap: () => showCustomerFile(context,
                                        customerId: ticket.customerId,
                                        name: ticket.customerName,
                                        phone: ticket.customerPhone),
                                    child: MouseRegion(
                                      cursor: SystemMouseCursors.click,
                                      child: Text(ticket.customerName,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                              fontWeight: FontWeight.bold,
                                              fontSize: 13,
                                              decoration: TextDecoration.underline)),
                                    ),
                                  )
                                : Text(ticket.customerName,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                          ),
                          // الرقم يتصل، والاسم يفتح ملف العميل
                          GestureDetector(
                            onTap: () => launchUrl(Uri(scheme: 'tel', path: ticket.customerPhone)),
                            child: MouseRegion(
                              cursor: SystemMouseCursors.click,
                              child: Text(' · ${ticket.customerPhone}',
                                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                            ),
                          ),
                        ],
                      ),
                    ),
                    Text(ticket.reason == null ? ticket.category : '${ticket.category} · ${ticket.reason}',
                        style: const TextStyle(fontSize: 12)),
                  ],
                ),
              ),
              if (ticket.orderId != null) _LinkedOrder(orderId: ticket.orderId!, fallbackNumber: ticket.orderNumber),
              Expanded(
                child: SupportThreadView(
                  ticket: ticket,
                  currentRole: SupportSenderRole.admin,
                  currentName: admin?.name ?? 'الدعم الفني',
                  onSend: (text) => SupportService.addMessage(
                    ticketId,
                    SupportMessage(
                      senderRole: SupportSenderRole.admin,
                      senderName: admin?.name ?? 'الدعم الفني',
                      text: text,
                      createdAt: DateTime.now(),
                    ),
                  ),
                  toggleLabel: isOpen ? 'إغلاق المحادثة' : 'إعادة فتح المحادثة',
                  onToggle: () => SupportService.setStatus(
                    ticketId,
                    isOpen ? SupportTicketStatus.closed : SupportTicketStatus.open,
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

/// الطلب المرتبط بالتذكرة: رقمه والمندوب وأوقات مراحله
class _LinkedOrder extends StatelessWidget {
  final String orderId;
  final int? fallbackNumber;
  const _LinkedOrder({required this.orderId, this.fallbackNumber});

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<OrderDeliveryRaw?>(
      stream: OrderDeliveryRaw.watch(orderId),
      builder: (context, snap) {
        final raw = snap.data;
        final n = raw?.orderNumber ?? fallbackNumber;
        final driver = raw?.driverName;
        return Padding(
          padding: const EdgeInsets.fromLTRB(14, 8, 14, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(Icons.receipt_long_outlined, size: 16),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      [
                        if (n != null) 'طلب #${n.toString().padLeft(4, '0')}',
                        if (raw?.status != null) staffStatusFromName(raw!.status!),
                        if (driver != null) 'المندوب $driver',
                      ].join(' · '),
                      style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12.5),
                    ),
                  ),
                ],
              ),
              if (raw != null && raw.timeline.isNotEmpty) ...[
                const SizedBox(height: 6),
                DeliveryTimeline(raw: raw),
              ],
            ],
          ),
        );
      },
    );
  }
}
