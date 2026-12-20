import 'package:flutter/material.dart';

import '../widgets/admin_nav_list.dart';
import 'admin_banners_screen.dart';
import 'admin_popup_ads_screen.dart';

/// البانرات والإعلانات المنبثقة: كلاهما صورة عرض تفتح فئة أو صنفاً
class AdminOffersScreen extends StatelessWidget {
  const AdminOffersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('العروض'),
          leading: const AdminBackButton('/admin/more'),
          bottom: const TabBar(
            tabs: [Tab(text: 'البانرات'), Tab(text: 'الإعلانات المنبثقة')],
          ),
        ),
        body: const TabBarView(children: [AdminBannersTab(), AdminPopupAdsTab()]),
      ),
    );
  }
}
