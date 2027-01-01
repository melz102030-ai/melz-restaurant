import 'package:flutter/material.dart';

/// أزرار الشاشة حين تُعرض تبويباً داخل صفحة أخرى بدل شريطها العلوي
class TabActionsBar extends StatelessWidget {
  final List<Widget> actions;
  const TabActionsBar({super.key, required this.actions});

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(8, 6, 8, 0),
        child: IconTheme.merge(
          data: IconThemeData(color: Theme.of(context).appBarTheme.foregroundColor),
          child: Row(mainAxisAlignment: MainAxisAlignment.end, children: actions),
        ),
      );
}
