package com.android.messaging.ui;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;

public final class KeypadDialogs {
    private KeypadDialogs() {}
    public static void labels(Activity a, String left, String center, String right) {
        a.sendBroadcast(new Intent("android.intent.action.CHANGE_NAV_BAR")
                .putExtra("left", left).putExtra("center", center).putExtra("right", right));
    }
    public static void fullWidth(AlertDialog dialog) {
        if (dialog.getWindow() != null) dialog.getWindow().setLayout(
                WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.WRAP_CONTENT);
    }
    public static void menu(Activity a, AlertDialog dialog) {
        fullWidth(dialog);
        labels(a, "Cancel", "Select", " ");
        dialog.setOnKeyListener((d, key, event) -> {
            if (key != 82 && key != 294 && key != 295) return false;
            if (event.getAction() == KeyEvent.ACTION_UP && !event.isCanceled()) {
                if (key == 82 || key == 295) dialog.cancel();
                else if (dialog.getListView() != null) {
                    android.widget.ListView list = dialog.getListView();
                    int pos = list.getSelectedItemPosition();
                    if (pos >= 0) list.performItemClick(list.getSelectedView(), pos,
                            list.getAdapter().getItemId(pos));
                }
            }
            return true;
        });
        if (dialog.getListView() != null) {
            dialog.getListView().requestFocus();
            dialog.getListView().setSelection(0);
        }
    }
    public static void confirmation(Activity a, AlertDialog dialog) {
        fullWidth(dialog);
        final Button yes = dialog.getButton(AlertDialog.BUTTON_POSITIVE);
        final Button no = dialog.getButton(AlertDialog.BUTTON_NEGATIVE);
        if (yes == null || no == null) return;
        labels(a, "Cancel", " ", "Confirm");
        dialog.setOnKeyListener((d, key, event) -> {
            if (key != 82 && key != 295) return false;
            if (event.getAction() == KeyEvent.ACTION_UP && !event.isCanceled()) {
                (key == 82 ? no : yes).performClick();
            }
            return true;
        });
        // Keep the existing buttons as a fallback for non-Sonim devices.
    }
}
