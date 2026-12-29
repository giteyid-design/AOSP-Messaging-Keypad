package com.android.messaging.ui.appsettings;
import android.app.*;
import android.content.*;
import android.os.*;
import android.telephony.SmsManager;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.concurrent.*;
import javax.crypto.Cipher;
import javax.crypto.spec.*;
import org.json.*;

public class SmsSyncService extends Service {
    private ScheduledExecutorService executor;
    private SmsSyncClient client;
    private volatile boolean stopped;
    private long lastContactCheck;
    private long lastMmsCheck;
    private long lastReadCheck;
    private volatile boolean providerDirty=true;
    private long lastSmsCheck;
    private int lastMmsUploaded=3;
    private long nextAttempt;
    private int failures;
    private PowerManager.WakeLock tickWake;
    private PowerManager.WakeLock closedWake;
    private android.database.ContentObserver observer;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final Runnable changed=()->requestTick();
    private final SharedPreferences.OnSharedPreferenceChangeListener settingsChanged=(prefs,key)->{
        if("auto_sync".equals(key)||"closed_sync".equals(key))handler.post(()->updateWakePolicy());
    };
    private static final String CHANNEL="sonim_sync";
    public static void start(Context c){c.startForegroundService(new Intent(c,SmsSyncService.class));}
    @Override public void onCreate(){
        super.onCreate();
        client=new SmsSyncClient(this);
        NotificationManager nm=getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Desktop SMS sync",NotificationManager.IMPORTANCE_LOW));
        PendingIntent open=PendingIntent.getActivity(this,0,new Intent(this,LinkedDevicesActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        startForeground(9130,new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.stat_notify_sync)
            .setContentTitle("Messaging sync enabled").setContentText("Linked computers · SMS").setContentIntent(open).setOngoing(true).build());
        executor=Executors.newSingleThreadScheduledExecutor();
        PowerManager pm=getSystemService(PowerManager.class);
        tickWake=pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"Messaging:SyncTick");
        tickWake.setReferenceCounted(false);
        closedWake=pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"Messaging:ClosedSync");
        closedWake.setReferenceCounted(false);
        client.prefs.registerOnSharedPreferenceChangeListener(settingsChanged);
        observer=new android.database.ContentObserver(handler){
            @Override public void onChange(boolean selfChange){
                providerDirty=true;handler.removeCallbacks(changed);handler.postDelayed(changed,1500);
            }
        };
        try{
            getContentResolver().registerContentObserver(android.provider.Telephony.Sms.CONTENT_URI,true,observer);
            getContentResolver().registerContentObserver(android.net.Uri.parse("content://mms"),true,observer);
        }catch(RuntimeException e){android.util.Log.w("SonimSync","Observer unavailable",e);}
        updateWakePolicy();
        executor.scheduleWithFixedDelay(this::tick,0,30,TimeUnit.SECONDS);
    }
    @Override public int onStartCommand(Intent i,int flags,int startId){updateWakePolicy();requestTick();return START_STICKY;}
    @Override public IBinder onBind(Intent i){return null;}
    private void updateWakePolicy(){
        if(closedWake==null)return;
        boolean keep=enabled()&&client.prefs.getBoolean("closed_sync",false);
        if(keep&&!closedWake.isHeld()){closedWake.acquire();android.util.Log.i("SonimSync","Closed-phone CPU wake enabled");}
        else if(!keep&&closedWake.isHeld()){closedWake.release();}
    }
    private final java.util.concurrent.atomic.AtomicBoolean extraPending=new java.util.concurrent.atomic.AtomicBoolean();
    private void requestTick(){
        if(stopped||executor==null||!extraPending.compareAndSet(false,true))return;
        try{executor.execute(()->{try{tick();}finally{extraPending.set(false);}});}
        catch(RejectedExecutionException e){extraPending.set(false);}
    }
    @Override public void onDestroy(){
        stopped=true;handler.removeCallbacksAndMessages(null);
        if(client!=null)client.prefs.unregisterOnSharedPreferenceChangeListener(settingsChanged);
        if(observer!=null)try{getContentResolver().unregisterContentObserver(observer);}catch(RuntimeException ignored){}
        if(executor!=null)executor.shutdownNow();
        if(closedWake!=null&&closedWake.isHeld())closedWake.release();
        super.onDestroy();
    }
    private boolean enabled(){return !stopped&&client.prefs.getBoolean("auto_sync",false)&&client.eligible();}
    private void tick(){
        if(!enabled()){stopSelf();return;}
        if(SystemClock.elapsedRealtime()<nextAttempt)return;
        if(tickWake!=null)tickWake.acquire(120000L);
        try{
            String token=client.credential("token");
            if(token==null){stopSelf();return;}
            // Poll first, independently of history upload errors.
            boolean remote=client.prefs.getBoolean("remote_send",false);
            JSONObject poll=SmsSyncClient.request("/api/phone/poll",new JSONObject().put("enabled",remote).put("multiMms",true),token);
            JSONArray commands=poll.optJSONArray("commands");
            if(remote&&commands!=null)for(int i=0;i<commands.length()&&enabled()&&client.prefs.getBoolean("remote_send",false);i++) dispatch(commands.getJSONObject(i),token);
            boolean dirty=providerDirty;providerDirty=false;
            long now=SystemClock.elapsedRealtime();
            if(enabled()&&(dirty||now-lastSmsCheck>=120000||lastSmsCheck==0)){try{client.syncSms(true);lastSmsCheck=now;}catch(Exception e){providerDirty=true;throw e;}}
            if(enabled()&&client.prefs.getBoolean("contact_sync",false)&&SystemClock.elapsedRealtime()-lastContactCheck>=300000){
                lastContactCheck=SystemClock.elapsedRealtime();
                client.syncContacts();
            }
            if(enabled()&&client.prefs.getBoolean("mms_sync",false)&&(dirty||SystemClock.elapsedRealtime()-lastMmsCheck>=(lastMmsUploaded==0?300000:60000))){
                lastMmsCheck=SystemClock.elapsedRealtime();
                try{lastMmsUploaded=new MmsSyncClient(client).sync();}catch(Exception e){
                    android.util.Log.w("SonimMmsSync","MMS sync failed: "+e.getClass().getSimpleName());
                }
            }
            if(enabled()&&(dirty||now-lastReadCheck>=60000||lastReadCheck==0)){
                try{new ReadSyncClient(client).sync();lastReadCheck=now;}
                catch(Exception e){android.util.Log.w("SonimSync","Read sync failed: "+e.getClass().getSimpleName());}
            }
            if(enabled())try{RemoteSendReceipts.flush(client,token);}catch(Exception e){android.util.Log.w("SonimSync","Receipt sync failed: "+e.getClass().getSimpleName());}
            failures=0;nextAttempt=0;
            android.util.Log.d("SonimSync","Sync tick completed");
        }catch(Exception ignored){
            android.util.Log.w("SonimSync","Sync tick failed: "+ignored.getClass().getSimpleName());
            failures=Math.min(failures+1,6);
            nextAttempt=SystemClock.elapsedRealtime()+Math.min(900000L,30000L*(1L<<failures));
        }finally{if(tickWake!=null&&tickWake.isHeld())tickWake.release();}
    }
    private void dispatch(JSONObject cmd,String token)throws Exception{
        String id=cmd.getString("id");
        // Claim before invoking the carrier API. A lost response must never trigger automatic resend.
        if(!SmsSyncClient.request("/api/phone/claim",new JSONObject().put("id",id),token).optBoolean("claimed"))return;
        String state="failed";
        try{
            byte[] bytes=Base64.decode(cmd.getString("ciphertext"),Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);
            if(bytes.length<29)throw new Exception("Invalid ciphertext");
            byte[] key=Base64.decode(client.credential("content_key"),Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);
            Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,java.util.Arrays.copyOfRange(bytes,0,12)));
            c.updateAAD(("send-v1:"+id+":"+cmd.getString("device_id")).getBytes(StandardCharsets.UTF_8));
            JSONObject plain=new JSONObject(new String(c.doFinal(java.util.Arrays.copyOfRange(bytes,12,bytes.length)),StandardCharsets.UTF_8));
            if("mms".equals(plain.optString("kind"))){
                if(!enabled()||!client.prefs.getBoolean("remote_send",false))throw new Exception("Disabled");
                java.util.LinkedHashSet<String> recipients=new java.util.LinkedHashSet<>();
                JSONArray list=plain.getJSONArray("recipients");
                if(list.length()<1||list.length()>30)throw new Exception("Invalid recipients");
                for(int i=0;i<list.length();i++){
                    String number=list.getString(i);
                    if(!number.matches("[+]?[0-9]{3,20}"))throw new Exception("Invalid recipient");
                    recipients.add(number);
                }
                String text=plain.optString("body","");
                if(text.length()>1600)throw new Exception("Invalid text");
                ArrayList<com.android.messaging.datamodel.data.MessagePartData> media=new ArrayList<>();
                JSONArray attachments=plain.optJSONArray("attachments");
                if(attachments==null){attachments=new JSONArray();JSONObject single=plain.optJSONObject("attachment");if(single!=null)attachments.put(single);}
                if(attachments.length()>5)throw new Exception("Too many attachments");
                int offset=0,totalBytes=0;
                for(int a=0;a<attachments.length();a++){
                    JSONObject attachment=attachments.getJSONObject(a);
                    int size=attachment.getInt("bytes"),chunks=attachment.getInt("chunks");
                    String mime=attachment.getString("mime");
                    totalBytes+=size;
                    if(totalBytes>1048576||offset+chunks>20)throw new Exception("Attachment limit exceeded");
                    if(size<1||size>1048576||chunks!=(size+65535)/65536||
                      !java.util.Arrays.asList("image/jpeg","image/png","image/gif","audio/mpeg","video/mp4").contains(mime))
                        throw new Exception("Invalid media");
                    java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream(size);
                    for(int i=0;i<chunks;i++){
                        JSONObject r=SmsSyncClient.request("/api/phone/outbox/chunk?id="+id+"&idx="+(offset+i),null,token);
                        byte[] enc=Base64.decode(r.getString("ciphertext"),Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);
                        if(enc.length<29)throw new Exception("Invalid media chunk");
                        Cipher chunk=Cipher.getInstance("AES/GCM/NoPadding");
                        chunk.init(Cipher.DECRYPT_MODE,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,java.util.Arrays.copyOfRange(enc,0,12)));
                        chunk.updateAAD(("outgoing-mms-v1:"+id+":"+cmd.getString("device_id")+":"+(offset+i)).getBytes(StandardCharsets.UTF_8));
                        byte[] part=chunk.doFinal(java.util.Arrays.copyOfRange(enc,12,enc.length));
                        if(part.length!=Math.min(65536,size-i*65536))throw new Exception("Invalid media size");
                        out.write(part);
                    }
                    String ext=mime.equals("image/jpeg")?"jpg":mime.substring(mime.indexOf('/')+1);
                    android.net.Uri uri=com.android.messaging.datamodel.MediaScratchFileProvider.buildMediaScratchSpaceUri(ext);
                    if(uri==null)throw new Exception("Media storage unavailable");
                    try(java.io.OutputStream file=getContentResolver().openOutputStream(uri)){
                        if(file==null)throw new Exception("Media storage unavailable");
                        out.writeTo(file);
                    }
                    media.add(com.android.messaging.datamodel.data.MessagePartData.createMediaMessagePart(mime,uri,-1,-1));
                    offset+=chunks;
                }
                if(text.trim().isEmpty()&&media.isEmpty())throw new Exception("Empty MMS");
                if(!enabled()||!client.prefs.getBoolean("remote_send",false))throw new Exception("Disabled");
                int subId=android.telephony.SubscriptionManager.getDefaultSmsSubscriptionId();
                if(!android.telephony.SubscriptionManager.isValidSubscriptionId(subId))throw new Exception("No default SMS SIM");
                state="unknown";
                com.android.messaging.datamodel.action.InsertNewMessageAction.insertRemoteMms(subId,android.text.TextUtils.join(",",recipients),text,media,id);
                state="submitted";
            }else{
            String number=plain.getString("address"),body=plain.getString("body");
            if(!number.matches("[+]?[0-9]{3,20}")||body.trim().isEmpty()||body.length()>1600)throw new Exception("Invalid SMS");
            if(!enabled()||!client.prefs.getBoolean("remote_send",false))throw new Exception("Disabled");
            SmsManager sms=SmsManager.getDefault();
            ArrayList<String> parts=sms.divideMessage(body);
            if(parts.size()>25)throw new Exception("Too many parts");
            // Mark uncertain before handing over to Android; never retry an ambiguous submission.
            state="unknown";
            RemoteSendReceipts.beginSms(this,id,parts.size());
            ArrayList<PendingIntent> sent=RemoteSendReceipts.callbacks(this,id,parts.size(),false);
            ArrayList<PendingIntent> delivered=RemoteSendReceipts.callbacks(this,id,parts.size(),true);
            if(parts.size()==1)sms.sendTextMessage(number,null,body,sent.get(0),delivered.get(0));
            else sms.sendMultipartTextMessage(number,null,parts,sent,delivered);
            state="submitted";
            // The default SMS app is responsible for persisting messages sent via SmsManager.
            ContentValues values=new ContentValues();
            values.put("address",number);values.put("body",body);values.put("date",System.currentTimeMillis());
            values.put("type",android.provider.Telephony.Sms.MESSAGE_TYPE_SENT);values.put("read",1);
            values.put("thread_id",android.provider.Telephony.Threads.getOrCreateThreadId(this,number));
            getContentResolver().insert(android.provider.Telephony.Sms.Sent.CONTENT_URI,values);
            }
        }catch(Exception ignored){}
        SmsSyncClient.request("/api/phone/result",new JSONObject().put("id",id).put("state",state),token);
    }
    public static class BootReceiver extends BroadcastReceiver{
        @Override public void onReceive(Context c,Intent i){
            if(("android.intent.action.BOOT_COMPLETED".equals(i.getAction())||"android.intent.action.MY_PACKAGE_REPLACED".equals(i.getAction()))
              && c.getSharedPreferences("sonim_sync_v1",MODE_PRIVATE).getBoolean("auto_sync",false)){
                try{start(c);}catch(RuntimeException ignored){}
            }
        }
    }
}
