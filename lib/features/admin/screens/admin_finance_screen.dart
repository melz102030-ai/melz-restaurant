import 'package:flutter/material.dart';

import '../widgets/admin_nav_list.dart';
import 'admin_reconciliation_screen.dart';
import 'admin_settlements_screen.dart';
import 'admin_transactions_screen.dart';

/// تبويبات صفحة المدفوعات بأسمائها في الرابط (?tab=)
enum FinanceTab { operations, reconciliation, transfers }

FinanceTab financeTabFrom(String? name) =>
    FinanceTab.values.where((t) => t.name == name).firstOrNull ?? FinanceTab.operations;

/// المدفوعات في صفحة واحدة: العمليات، ومطابقتها مع طلباتنا، والتحويلات للبنك
class AdminFinanceScreen extends StatefulWidget {
  final FinanceTab initialTab;
  const AdminFinanceScreen({super.key, this.initialTab = FinanceTab.operations});

  @override
  State<AdminFinanceScreen> createState() => _AdminFinanceScreenState();
}

class _AdminFinanceScreenState extends State<AdminFinanceScreen> with SingleTickerProviderStateMixin {
  late final TabController _tabs = TabController(
    length: FinanceTab.values.length,
    vsync: this,
    initialIndex: widget.initialTab.index,
  );

  @override
  void didUpdateWidget(AdminFinanceScreen old) {
    super.didUpdateWidget(old);
    if (widget.initialTab != old.initialTab && _tabs.index != widget.initialTab.index) {
      _tabs.animateTo(widget.initialTab.index);
    }
  }

  @override
  void dispose() {
    _tabs.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('المدفوعات'),
        leading: const AdminBackButton('/admin/more'),
        bottom: TabBar(
          controller: _tabs,
          tabs: const [Tab(text: 'العمليات'), Tab(text: 'المطابقة'), Tab(text: 'التحويلات')],
        ),
      ),
      body: TabBarView(
        controller: _tabs,
        children: const [
          AdminTransactionsScreen(),
          AdminReconciliationScreen(),
          AdminSettlementsScreen(),
        ],
      ),
    );
  }
}
