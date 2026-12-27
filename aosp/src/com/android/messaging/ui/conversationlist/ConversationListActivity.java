/*
 * Copyright (C) 2015 The Android Open Source Project
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

package com.android.messaging.ui.conversationlist;

import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import androidx.appcompat.app.ActionBar;
import android.view.Menu;
import android.view.MenuItem;

import com.android.messaging.R;
import com.android.messaging.ui.UIIntents;
import com.android.messaging.util.DebugUtils;
import com.android.messaging.util.Trace;

public class ConversationListActivity extends AbstractConversationListActivity {
    @Override
    protected void onCreate(final Bundle savedInstanceState) {
        Trace.beginSection("ConversationListActivity.onCreate");
        super.onCreate(savedInstanceState);
        setContentView(R.layout.conversation_list_activity);
        Trace.endSection();
        invalidateActionBar();
        handleCoverTestIntent(getIntent());
    }

    @Override
    protected boolean useKeypadOnlyMenu() { return true; }

    private void updateNativeSoftkeys(final boolean show) {
        refreshKeypadMenuVisibility();
        final android.content.Intent intent = new android.content.Intent("android.intent.action.CHANGE_NAV_BAR");
        intent.putExtra("left", show ? (isInConversationListSelectMode() ? "Cancel" : "Menu") : " ");
        intent.putExtra("center", show ? (isInConversationListSelectMode() ? "Select" : " ") : " ");
        intent.putExtra("right", show ? (isInConversationListSelectMode() ? "Options" : "New message") : " ");
        sendBroadcast(intent);
    }

    @Override
    public boolean dispatchKeyEvent(final android.view.KeyEvent event) {
        final int key = event.getKeyCode();
        if (event.getAction() == android.view.KeyEvent.ACTION_DOWN && event.getRepeatCount() == 0) {
            android.util.Log.d("SonimSoftKeys", "list key=" + key + " scan=" + event.getScanCode());
        }
        final boolean selecting = isInConversationListSelectMode();
        final boolean left = key == 82 || key == android.view.KeyEvent.KEYCODE_SOFT_LEFT;
        final boolean right = key == 295 || key == android.view.KeyEvent.KEYCODE_SOFT_RIGHT
                || key == android.view.KeyEvent.KEYCODE_F2;
        if (left || right || key == 294) {
            if (event.getAction() == android.view.KeyEvent.ACTION_UP && !event.isCanceled()) {
                if (left && selecting) exitMultiSelectState();
                else if (left) showKeypadMenu();
                else if (right && selecting) {
                    showKeypadConversationActions(findViewById(android.R.id.list));
                    return true; // Do not overwrite the dialog's native labels.
                } else if (right) onActionBarStartNewConversation();
                else if (selecting && getCurrentFocus() instanceof ConversationListItemView)
                    getCurrentFocus().performClick();
                if (hasWindowFocus()) updateNativeSoftkeys(true);
            }
            return true;
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    protected void onPause() {
        updateNativeSoftkeys(false);
        super.onPause();
    }

    @Override
    protected void onNewIntent(final android.content.Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleCoverTestIntent(intent);
    }

    private void handleCoverTestIntent(final android.content.Intent intent) {
        if (intent != null && intent.getBooleanExtra("sonim_cover_test", false)) {
            intent.removeExtra("sonim_cover_test");
            startCoverTest();
        }
    }

    private void startCoverTest() {
        android.util.Log.i("SonimCoverDisplay", "Manual test requested");
        new android.app.AlertDialog.Builder(this)
                .setTitle("Front display test")
                .setMessage("Close the flip after pressing OK. The test will run in 5 seconds.")
                .setNegativeButton("Cancel", null)
                .setPositiveButton("OK", (dialog, which) -> {
                    new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> {
                        final String result = com.android.messaging.datamodel.BugleNotifications
                                .testSonimCoverDisplay(getApplicationContext());
                        android.util.Log.i("SonimCoverDisplay", result);
                        getPreferences(MODE_PRIVATE).edit().putString("cover_test_result", result).apply();
                        if (!isFinishing() && !isDestroyed()) showCoverTestResult(result);
                    }, 5000);
                }).show();
    }

    @Override
    protected void updateActionBar(final ActionBar actionBar) {
        actionBar.setTitle(getString(R.string.app_name));
        actionBar.setDisplayShowTitleEnabled(true);
        actionBar.setDisplayHomeAsUpEnabled(false);
        actionBar.setNavigationMode(ActionBar.NAVIGATION_MODE_STANDARD);
        actionBar.setBackgroundDrawable(new ColorDrawable(
                getResources().getColor(R.color.action_bar_background_color)));
        actionBar.show();
        super.updateActionBar(actionBar);
    }

    @Override
    public void onResume() {
        super.onResume();
        // Invalidate the menu as items that are based on settings may have changed
        // while not in the app (e.g. Talkback enabled/disable affects new conversation
        // button)
        supportInvalidateOptionsMenu();
        if (hasWindowFocus()) updateNativeSoftkeys(true);
    }

    @Override
    public void onBackPressed() {
        if (isInConversationListSelectMode()) {
            exitMultiSelectState();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    public boolean onCreateOptionsMenu(final Menu menu) {
        if (super.onCreateOptionsMenu(menu)) {
            return true;
        }
        getMenuInflater().inflate(R.menu.conversation_list_fragment_menu, menu);
        menu.add(0, 0x534f4d53, 50, "Multi-select")
                .setShowAsAction(MenuItem.SHOW_AS_ACTION_NEVER);
        menu.add(0, 0x534f4e49, 100, "Test front display")
                .setShowAsAction(MenuItem.SHOW_AS_ACTION_NEVER);
        final MenuItem item = menu.findItem(R.id.action_debug_options);
        if (item != null) {
            final boolean enableDebugItems = DebugUtils.isDebugEnabled();
            item.setVisible(enableDebugItems).setEnabled(enableDebugItems);
        }
        return true;
    }

    @Override
    public boolean onOptionsItemSelected(final MenuItem menuItem) {
        if (menuItem.getItemId() == 0x534f4d53) {
            startMultiSelectActionMode();
            updateNativeSoftkeys(true);
            return true;
        }
        if (menuItem.getItemId() == 0x534f4e49) {
            startCoverTest();
            return true;
        }
        switch(menuItem.getItemId()) {
            case R.id.action_start_new_conversation:
                onActionBarStartNewConversation();
                return true;
            case R.id.action_settings:
                onActionBarSettings();
                return true;
            case R.id.action_debug_options:
                onActionBarDebug();
                return true;
            case R.id.action_show_archived:
                onActionBarArchived();
                return true;
            case R.id.action_show_blocked_contacts:
                onActionBarBlockedParticipants();
                return true;
        }
        return super.onOptionsItemSelected(menuItem);
    }

    private void showCoverTestResult(final String result) {
        new android.app.AlertDialog.Builder(this)
                .setTitle("Front display diagnostic result")
                .setMessage(result)
                .setPositiveButton("OK", null)
                .show();
    }

    @Override
    protected void exitMultiSelectState() {
        super.exitMultiSelectState();
        if (hasWindowFocus()) updateNativeSoftkeys(true);
    }

    @Override
    public void onActionBarHome() {
        exitMultiSelectState();
    }

    public void onActionBarStartNewConversation() {
        UIIntents.get().launchCreateNewConversationActivity(this, null);
    }

    public void onActionBarSettings() {
        UIIntents.get().launchSettingsActivity(this);
    }

    public void onActionBarBlockedParticipants() {
        UIIntents.get().launchBlockedParticipantsActivity(this);
    }

    public void onActionBarArchived() {
        UIIntents.get().launchArchivedConversationsActivity(this);
    }

    @Override
    public boolean isSwipeAnimatable() {
        return !isInConversationListSelectMode();
    }

    @Override
    public void onWindowFocusChanged(final boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) updateNativeSoftkeys(true);
        final ConversationListFragment conversationListFragment =
                (ConversationListFragment) getFragmentManager().findFragmentById(
                        R.id.conversation_list_fragment);
        // When the screen is turned on, the last used activity gets resumed, but it gets
        // window focus only after the lock screen is unlocked.
        if (hasFocus && conversationListFragment != null) {
            conversationListFragment.setScrolledToNewestConversationIfNeeded();
        }
    }
}
