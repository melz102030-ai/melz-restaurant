import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_colors.dart';
import '../admin_nav.dart';
import 'admin_ui.dart';

/// بطاقات «المزيد»: أيقونة وعنوان وسطر بما تحتويه
class AdminMoreCards extends StatelessWidget {
  final List<AdminNavSection> sections;
  const AdminMoreCards({super.key, required this.sections});

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(builder: (context, c) {
      const gap = kAdminCardGap;
      final columns = c.maxWidth >= 760 ? 2 : 1;
      final width = (c.maxWidth - 32 - gap * (columns - 1)) / columns;
      return SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
        child: Wrap(
          spacing: gap,
          runSpacing: gap,
          children: [
            for (final s in sections) SizedBox(width: width, child: _MoreCard(section: s)),
          ],
        ),
      );
    });
  }
}

class _MoreCard extends StatelessWidget {
  final AdminNavSection section;
  const _MoreCard({required this.section});

  @override
  Widget build(BuildContext context) {
    return AdminCard(
      child: InkWell(
        onTap: () => context.go(moreSectionTarget(section)),
        child: Padding(
          padding: const EdgeInsetsDirectional.fromSTEB(16, 16, 12, 16),
          child: Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: AppColors.purple.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(section.icon, color: AppColors.purple, size: 22),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(children: [
                      Flexible(
                        child: Text(section.title,
                            style: TextStyle(
                                color: AppColors.textPrimary,
                                fontSize: 15.5,
                                fontWeight: FontWeight.w700)),
                      ),
                      if (section.sensitive) ...[
                        const SizedBox(width: 6),
                        Icon(Icons.lock_outline, size: 14, color: AppColors.textHint),
                      ],
                    ]),
                    const SizedBox(height: 4),
                    Text(moreSectionContents(section),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(color: AppColors.textHint, fontSize: 12.5, height: 1.4)),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Icon(Icons.chevron_left, color: AppColors.textHint),
            ],
          ),
        ),
      ),
    );
  }
}
