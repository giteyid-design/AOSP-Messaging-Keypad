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
package com.android.messaging.ui.conversation;

import android.content.Context;
import android.database.Cursor;
import androidx.recyclerview.widget.RecyclerView;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import com.android.messaging.R;
import com.android.messaging.ui.AsyncImageView;
import com.android.messaging.ui.CursorRecyclerAdapter;
import com.android.messaging.ui.AsyncImageView.AsyncImageViewDelayLoader;
import com.android.messaging.ui.conversation.ConversationMessageView.ConversationMessageViewHost;
import com.android.messaging.util.Assert;

import java.util.HashSet;
import java.util.List;

/**
 * Provides an interface to expose Conversation Message Cursor data to a UI widget like a
 * RecyclerView.
 */
public class ConversationMessageAdapter extends
    CursorRecyclerAdapter<ConversationMessageAdapter.ConversationMessageViewHolder> {

    private final ConversationMessageViewHost mHost;
    private final AsyncImageViewDelayLoader mImageViewDelayLoader;
    private final View.OnClickListener mViewClickListener;
    private final View.OnLongClickListener mViewLongClickListener;
    private boolean mOneOnOne;
    private String mSelectedMessageId;

    public ConversationMessageAdapter(final Context context, final Cursor cursor,
        final ConversationMessageViewHost host,
        final AsyncImageViewDelayLoader imageViewDelayLoader,
        final View.OnClickListener viewClickListener,
        final View.OnLongClickListener longClickListener) {
        super(context, cursor, 0);
        mHost = host;
        mViewClickListener = viewClickListener;
        mViewLongClickListener = longClickListener;
        mImageViewDelayLoader = imageViewDelayLoader;
        setHasStableIds(true);
    }

    @Override
    public void bindViewHolder(final ConversationMessageViewHolder holder,
            final Context context, final Cursor cursor) {
        Assert.isTrue(holder.mView instanceof ConversationMessageView);
        final ConversationMessageView conversationMessageView =
                (ConversationMessageView) holder.mView;
        conversationMessageView.bind(cursor, mOneOnOne, mSelectedMessageId);
    }

    @Override
    public ConversationMessageViewHolder createViewHolder(final Context context,
            final ViewGroup parent, final int viewType) {
        final LayoutInflater layoutInflater = LayoutInflater.from(context);
        final ConversationMessageView conversationMessageView = (ConversationMessageView)
                layoutInflater.inflate(R.layout.conversation_message_view, null);
        conversationMessageView.setHost(mHost);
        conversationMessageView.setImageViewDelayLoader(mImageViewDelayLoader);
        return new ConversationMessageViewHolder(conversationMessageView,
                            mViewClickListener, mViewLongClickListener);
    }

    public void setSelectedMessage(final String messageId) {
        mSelectedMessageId = messageId;
        notifyDataSetChanged();
    }

    public void setOneOnOne(final boolean oneOnOne, final boolean invalidate) {
        if (mOneOnOne != oneOnOne) {
            mOneOnOne = oneOnOne;
            if (invalidate) {
                notifyDataSetChanged();
            }
        }
    }

    /**
    * ViewHolder that holds a ConversationMessageView.
    */
    public static class ConversationMessageViewHolder extends RecyclerView.ViewHolder {
        final View mView;

        /**
         * @param viewClickListener a View.OnClickListener that should define the interaction when
         *        an item in the RecyclerView is clicked.
         */
        public ConversationMessageViewHolder(final View itemView,
                final View.OnClickListener viewClickListener,
                final View.OnLongClickListener viewLongClickListener) {
            super(itemView);
            mView = itemView;

            mView.setOnClickListener(viewClickListener);
            mView.setOnLongClickListener(viewLongClickListener);
            mView.setOnKeyListener((v, code, event) -> {
                if (code == android.view.KeyEvent.KEYCODE_DPAD_CENTER ||
                        code == android.view.KeyEvent.KEYCODE_ENTER ||
                        code == android.view.KeyEvent.KEYCODE_NUMPAD_ENTER) {
                    if (event.getAction() == android.view.KeyEvent.ACTION_UP &&
                            !event.isCanceled()) v.performLongClick();
                    return true;
                }
                if (event.getAction() == android.view.KeyEvent.ACTION_DOWN &&
                        (code == android.view.KeyEvent.KEYCODE_DPAD_UP ||
                         code == android.view.KeyEvent.KEYCODE_DPAD_DOWN) &&
                        v.getParent() instanceof RecyclerView) {
                    final RecyclerView list = (RecyclerView) v.getParent();
                    final boolean up = code == android.view.KeyEvent.KEYCODE_DPAD_UP;
                    final int top = list.getPaddingTop();
                    final int bottom = list.getHeight() - list.getPaddingBottom();
                    final int hidden = up ? top - v.getTop() : v.getBottom() - bottom;
                    if (hidden > 0 && list.canScrollVertically(up ? -1 : 1)) {
                        final int step = Math.max(1, Math.round(40 *
                                list.getResources().getDisplayMetrics().density));
                        list.scrollBy(0, (up ? -1 : 1) * Math.min(step, hidden));
                        return true;
                    }
                }
                if (event.getAction() == android.view.KeyEvent.ACTION_DOWN &&
                        code == android.view.KeyEvent.KEYCODE_DPAD_DOWN &&
                        getAdapterPosition() != RecyclerView.NO_POSITION) {
                    RecyclerView list = (RecyclerView) v.getParent();
                    if (list.getAdapter() != null &&
                            getAdapterPosition() == list.getAdapter().getItemCount() - 1) {
                        View editor = v.getRootView().findViewById(R.id.compose_message_text);
                        if (editor != null && editor.requestFocus()) return true;
                    }
                }
                return false;
            });
        }
    }
}
