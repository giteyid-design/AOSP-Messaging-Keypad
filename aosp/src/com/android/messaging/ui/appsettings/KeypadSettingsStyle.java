package com.android.messaging.ui.appsettings;

import android.app.Activity;
import android.content.Context;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.view.View;
import android.view.ViewGroup;
import android.widget.AbsListView;
import android.widget.ListView;
import android.widget.TextView;
import com.android.messaging.R;

final class KeypadSettingsStyle {
    private KeypadSettingsStyle() {}

    private static int dp(Context c, int n) {
        return Math.round(n * c.getResources().getDisplayMetrics().density);
    }

    static void apply(View root) {
        if (root == null) return;
        final ListView list = root.findViewById(android.R.id.list);
        if (list == null) return;
        final Context context = list.getContext();
        list.setBackgroundColor(0xFFF5F7FA);
        list.setDivider(new ColorDrawable(0xFFE0E5ED));
        list.setDividerHeight(dp(context, 1));
        list.setPadding(dp(context, 3), dp(context, 3), dp(context, 3), dp(context, 3));
        list.setClipToPadding(false);
        list.setFocusable(true);
        list.setFocusableInTouchMode(true);
        list.setItemsCanFocus(false);
        list.setDescendantFocusability(ViewGroup.FOCUS_BLOCK_DESCENDANTS);
        list.setSelector(R.drawable.keypad_contact_selector);
        list.setDrawSelectorOnTop(true);
        list.setOnHierarchyChangeListener(new ViewGroup.OnHierarchyChangeListener() {
            @Override public void onChildViewAdded(View parent, View child) {
                styleRow(child);
            }
            @Override public void onChildViewRemoved(View parent, View child) {}
        });
        list.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob) -> {
            for (int i=0; i<list.getChildCount(); i++) styleRow(list.getChildAt(i));
        });
        list.post(() -> {
            for (int i=0; i<list.getChildCount(); i++) styleRow(list.getChildAt(i));
            list.requestFocus();
            if (list.getSelectedItemPosition() < 0 && list.getCount() > 0) {
                for (int i=0; i<list.getCount(); i++) {
                    if (list.getAdapter().isEnabled(i)) { list.setSelection(i); break; }
                }
            }
        });
    }

    private static void styleRow(View row) {
        final Context c = row.getContext();
        row.setMinimumHeight(dp(c, 34));
        row.setPadding(dp(c, 6), dp(c, 3), dp(c, 6), dp(c, 3));
        row.setBackgroundColor(0xFFFFFFFF);
        final TextView title = row.findViewById(android.R.id.title);
        final TextView summary = row.findViewById(android.R.id.summary);
        if (title != null) {
            title.setTextSize(13);
            title.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
            title.setTextColor(new android.content.res.ColorStateList(
                new int[][]{new int[]{-android.R.attr.state_enabled},new int[]{}},
                new int[]{0xFF8893A3,0xFF17243A}));
        }
        if (summary != null) {
            summary.setTextSize(11);
            summary.setTextColor(new android.content.res.ColorStateList(
                new int[][]{new int[]{-android.R.attr.state_enabled},new int[]{}},
                new int[]{0xFF9AA4B2,0xFF526176}));
        }
        if (row instanceof ViewGroup) {
            final ViewGroup group = (ViewGroup) row;
            for (int i=0; i<group.getChildCount(); i++) {
                final View child = group.getChildAt(i);
                if (child instanceof android.widget.CompoundButton) {
                    ((android.widget.CompoundButton) child).setButtonTintList(
                        android.content.res.ColorStateList.valueOf(0xFF2F6FED));
                    if (child instanceof android.widget.Switch) {
                        android.widget.Switch sw = (android.widget.Switch) child;
                        sw.setThumbTintList(new android.content.res.ColorStateList(
                            new int[][]{new int[]{android.R.attr.state_checked},new int[]{}},
                            new int[]{0xFF2F6FED,0xFF94A3B8}));
                    }
                }
            }
        }
    }

    static void select(Activity activity) {
        final ListView list = activity.findViewById(android.R.id.list);
        if (list == null || list.getAdapter() == null) return;
        final int p = list.getSelectedItemPosition();
        if (p >= 0 && list.getAdapter().isEnabled(p)) {
            list.performItemClick(list.getSelectedView(), p, list.getAdapter().getItemId(p));
        } else {
            list.requestFocus();
            for (int i=0;i<list.getCount();i++) {
                if (list.getAdapter().isEnabled(i)) { list.setSelection(i); break; }
            }
        }
    }
}
