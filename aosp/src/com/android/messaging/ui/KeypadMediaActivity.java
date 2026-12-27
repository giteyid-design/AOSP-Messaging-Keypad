package com.android.messaging.ui;

import android.app.Activity;
import android.os.Bundle;
import android.os.Handler;
import android.net.Uri;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Matrix;
import android.media.MediaPlayer;
import android.view.KeyEvent;
import android.view.View;
import android.widget.*;
import com.android.messaging.ui.conversation.ConversationFragment;

public class KeypadMediaActivity extends Activity {
    private Uri uri;
    private String mime;
    private boolean audio, ready, playing;
    private MediaPlayer player;
    private ImageView image;
    private Bitmap bitmap;
    private android.graphics.drawable.AnimatedImageDrawable animation;
    private boolean animationPaused;
    private boolean resumed;
    private TextView info;
    private ProgressBar progress;
    private int zoom = 1;
    private float panX, panY;
    private final Handler handler = new Handler(android.os.Looper.getMainLooper());
    private final Runnable tick = new Runnable() {
        public void run() {
            if (ready && player != null) {
                try {
                    int pos = player.getCurrentPosition(), duration = player.getDuration();
                    progress.setMax(Math.max(1, duration));
                    progress.setProgress(pos);
                    info.setText(format(pos) + " / " + format(duration));
                } catch (IllegalStateException ignored) {}
            }
            handler.postDelayed(this, 300);
        }
    };
    private String format(int ms) {
        return String.format(java.util.Locale.US, "%d:%02d", ms / 60000, ms / 1000 % 60);
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        uri = getIntent().getData();
        mime = getIntent().getType();
        if (uri == null || mime == null) { finish(); return; }
        audio = mime.startsWith("audio/");
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.BLACK);
        setContentView(root);
        if (audio) {
            root.setGravity(android.view.Gravity.CENTER);
            TextView title = new TextView(this);
            title.setText("Audio attachment");
            title.setTextColor(Color.WHITE);
            title.setTextSize(18);
            root.addView(title);
            info = new TextView(this);
            info.setTextColor(Color.WHITE);
            info.setText("Loading...");
            root.addView(info);
            progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
            root.addView(progress, new LinearLayout.LayoutParams(-1, 24));
            try {
                player = new MediaPlayer();
                player.setDataSource(this, uri);
                player.setAudioAttributes(new android.media.AudioAttributes.Builder()
                    .setUsage(android.media.AudioAttributes.USAGE_MEDIA)
                    .setContentType(android.media.AudioAttributes.CONTENT_TYPE_MUSIC).build());
                player.setOnPreparedListener(p -> { ready = true; labels(); });
                player.setOnCompletionListener(p -> { playing = false; labels(); });
                player.setOnErrorListener((p,w,e) -> { ready = false; playing = false; info.setText("Cannot play audio"); labels(); return true; });
                player.prepareAsync();
            } catch (Exception e) { info.setText("Cannot open audio"); }
            handler.post(tick);
        } else {
            image = new ImageView(this);
            image.setScaleType(ImageView.ScaleType.MATRIX);
            root.addView(image, new LinearLayout.LayoutParams(-1,-1));
            new Thread(() -> {
                // Android 9+ supplies an animated GIF decoder without rastermill JNI.
                if (android.os.Build.VERSION.SDK_INT >= 28) {
                    try {
                        final android.graphics.drawable.Drawable drawable =
                                android.graphics.ImageDecoder.decodeDrawable(
                                    android.graphics.ImageDecoder.createSource(getContentResolver(), uri),
                                    (decoder, info, source) -> {
                                        int w = info.getSize().getWidth(), h = info.getSize().getHeight();
                                        int max = Math.max(w, h);
                                        if (max > 2048) decoder.setTargetSize(
                                                Math.max(1, (int)(w * 2048.0 / max)),
                                                Math.max(1, (int)(h * 2048.0 / max)));
                                    });
                        if (drawable instanceof android.graphics.drawable.AnimatedImageDrawable) {
                            final android.graphics.drawable.AnimatedImageDrawable animated =
                                    (android.graphics.drawable.AnimatedImageDrawable) drawable;
                            runOnUiThread(() -> {
                                if (isFinishing() || isDestroyed()) return;
                                animation = animated;
                                animation.setRepeatCount(android.graphics.drawable.AnimatedImageDrawable.REPEAT_INFINITE);
                                image.setImageDrawable(animation);
                                image.post(this::drawImage);
                                if (resumed && !animationPaused) animation.start();
                                labels();
                            });
                            return;
                        }
                        if (drawable instanceof android.graphics.drawable.BitmapDrawable) {
                            final Bitmap decoded = ((android.graphics.drawable.BitmapDrawable) drawable).getBitmap();
                            runOnUiThread(() -> {
                                if (isFinishing() || isDestroyed()) return;
                                bitmap = decoded;
                                image.setImageDrawable(drawable);
                                image.post(this::drawImage);
                            });
                            return;
                        }
                    } catch (Exception | LinkageError e) {
                        android.util.Log.w("BugleMedia", "Platform image decoder failed; trying still frame", e);
                    }
                }
                Bitmap result = null;
                try {
                    BitmapFactory.Options opts = new BitmapFactory.Options();
                    opts.inJustDecodeBounds = true;
                    try (java.io.InputStream in = getContentResolver().openInputStream(uri)) {
                        BitmapFactory.decodeStream(in,null,opts);
                    }
                    opts.inSampleSize = 1;
                    while (Math.max(opts.outWidth,opts.outHeight) / opts.inSampleSize > 2048)
                        opts.inSampleSize *= 2;
                    opts.inJustDecodeBounds = false;
                    try (java.io.InputStream in = getContentResolver().openInputStream(uri)) {
                        result = BitmapFactory.decodeStream(in,null,opts);
                    }
                } catch (Exception ignored) {}
                final Bitmap loaded = result;
                runOnUiThread(() -> {
                    if (isFinishing() || isDestroyed()) { if (loaded != null) loaded.recycle(); return; }
                    bitmap = loaded;
                    if (bitmap == null) Toast.makeText(this,"Cannot open picture",Toast.LENGTH_LONG).show();
                    else { image.setImageBitmap(bitmap); image.post(this::drawImage); }
                });
            }).start();
        }
    }
    private void drawImage() {
        if (image == null || image.getDrawable() == null || image.getWidth()==0 || image.getHeight()==0) return;
        final int bw=image.getDrawable().getIntrinsicWidth(), bh=image.getDrawable().getIntrinsicHeight();
        if (bw <= 0 || bh <= 0) return;
        float w=image.getWidth(), h=image.getHeight();
        float scale=Math.min(w/bw,h/bh)*zoom;
        float maxX=Math.max(0,(bw*scale-w)/2), maxY=Math.max(0,(bh*scale-h)/2);
        panX=Math.max(-maxX,Math.min(maxX,panX));
        panY=Math.max(-maxY,Math.min(maxY,panY));
        Matrix m=new Matrix();
        m.setScale(scale,scale);
        m.postTranslate((w-bw*scale)/2+panX,(h-bh*scale)/2+panY);
        image.setImageMatrix(m);
    }
    private void labels() {
        if (hasWindowFocus()) KeypadDialogs.labels(this,"Back",audio?(ready?(playing?"Pause":"Play"):" "):animation!=null?(animationPaused?"Play":"Pause"):"Zoom","Save");
    }
    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if(focus) labels(); }
    private void toggleAnimation() {
        if (animation == null) return;
        animationPaused = !animationPaused;
        if (animationPaused) animation.stop(); else if (resumed) animation.start();
        labels();
    }
    private void toggle() {
        if (audio) {
            if (!ready || player==null) return;
            try { if (playing) player.pause(); else player.start(); playing=!playing; } catch (IllegalStateException ignored) {}
        } else { zoom=zoom==1?2:zoom==2?4:1; panX=panY=0; drawImage(); }
        labels();
    }
    private void save() {
        if (android.os.Build.VERSION.SDK_INT >= 29 || com.android.messaging.util.OsUtil.hasStoragePermission())
            new ConversationFragment.SaveAttachmentTask(this,uri,mime).executeOnThreadPool();
        else requestPermissions(new String[]{android.Manifest.permission.WRITE_EXTERNAL_STORAGE},1);
    }
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int k=e.getKeyCode();
        if (k==82 || k==294 || k==295 || k==KeyEvent.KEYCODE_DPAD_CENTER || k==KeyEvent.KEYCODE_ENTER) {
            if(e.getAction()==KeyEvent.ACTION_UP && !e.isCanceled()) {
                if(k==82) finish(); else if(k==295) save(); else if(k==294 && animation!=null) toggleAnimation(); else toggle();
            }
            return true;
        }
        if (k==19||k==20||k==21||k==22) {
            if(e.getAction()==KeyEvent.ACTION_DOWN) {
                if(audio && ready && player!=null && (k==21||k==22)) {
                    try { player.seekTo(Math.max(0,Math.min(player.getDuration(),player.getCurrentPosition()+(k==21?-5000:5000)))); } catch(IllegalStateException ignored){}
                } else if(!audio) {
                    if(k==19) panY+=40; if(k==20) panY-=40;
                    if(k==21) panX+=40; if(k==22) panX-=40;
                    drawImage();
                }
            }
            return true;
        }
        return super.dispatchKeyEvent(e);
    }
    @Override protected void onResume() {
        super.onResume();
        resumed = true;
        if (animation != null && !animationPaused) animation.start();
        labels();
    }
    @Override protected void onPause() {
        resumed = false;
        if (animation != null) animation.stop();
        if(player!=null && ready && playing) { try { player.pause(); } catch(IllegalStateException ignored){} playing=false; }
        KeypadDialogs.labels(this," "," "," ");
        super.onPause();
    }
    @Override protected void onDestroy() {
        handler.removeCallbacks(tick);
        if (animation != null) { animation.stop(); animation = null; }
        if(player!=null) { player.release(); player=null; }
        if(image!=null) image.setImageDrawable(null);
        if(bitmap!=null) bitmap.recycle();
        super.onDestroy();
    }
}
