package com.android.messaging.ui.appsettings;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.*;
import android.text.InputType;
import android.util.Base64;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import com.android.messaging.R;
import com.android.messaging.ui.KeypadDialogs;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import java.nio.charset.StandardCharsets;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.security.KeyStore;
import java.security.SecureRandom;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;
import org.json.JSONArray;

public class LinkedDevicesActivity extends Activity {
    private static final String SERVER = "https://sonim-messaging-sync.giteyid.workers.dev";
    private static final String ALIAS = "sonim_sync_credentials_v1";
    private static final Object LOCK = new Object();
    private SharedPreferences prefs;
    private ListView list;
    private TextView status;
    private boolean busy, enrolled, showingCode;
    private String ticketCode;
    private long expiresAt;
    private JSONArray devices = new JSONArray();

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        prefs = getSharedPreferences("sonim_sync_v1", MODE_PRIVATE);
        enrolled = prefs.getBoolean("enrolled", false);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(0xFFF5F7FA);
        TextView title = text("Linked devices",14,Color.WHITE);
        title.setBackgroundColor(0xFF2F6FED);
        root.addView(title,new LinearLayout.LayoutParams(-1,dp(30)));
        status = text("",11,0xFF526176);
        root.addView(status,new LinearLayout.LayoutParams(-1,-2));
        list = new ListView(this);
        root.addView(list,new LinearLayout.LayoutParams(-1,0,1));
        setContentView(root);
        list.setOnItemClickListener((p,v,i,id)->select(i));
        KeypadSettingsStyle.apply(root);
        list.setFocusableInTouchMode(true);
        list.setSelector(R.drawable.keypad_contact_selector);
        list.setDrawSelectorOnTop(true);
        render();
        if(enrolled) refresh();
        if(enrolled && prefs.getBoolean("auto_sync",false)){
            try{SmsSyncService.start(this);}catch(RuntimeException ignored){}
        }
    }
    private int dp(int x){return Math.round(x*getResources().getDisplayMetrics().density);}
    private TextView text(String s,int size,int color){
        TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(color);
        t.setPadding(dp(8),dp(5),dp(8),dp(5));return t;
    }
    private void render(){
        if(isFinishing()||isDestroyed())return;
        status.setText(busy?"Connecting…":enrolled?"Phone enrolled · SMS sync":"Phone not enrolled");
        java.util.ArrayList<String> rows=new java.util.ArrayList<>();
        if(!enrolled)rows.add("Enroll phone");
        else{
            rows.add("Link a computer");
            rows.add("Refresh linked devices");
            rows.add("Sync SMS history");
            rows.add("Automatic sync: "+(prefs.getBoolean("auto_sync",false)?"On":"Off"));
            rows.add("Desktop sending: "+(prefs.getBoolean("remote_send",false)?"On":"Off"));
            rows.add("Contact sync: "+(prefs.getBoolean("contact_sync",false)?"On":"Off"));
            rows.add("Refresh contacts now");
            rows.add("MMS sync: "+(prefs.getBoolean("mms_sync",false)?"On":"Off"));
            rows.add("Sync MMS now");
            rows.add("Closed-phone sync: "+(prefs.getBoolean("closed_sync",false)?"On":"Off"));
            android.os.PowerManager pm=getSystemService(android.os.PowerManager.class);
            rows.add("Battery optimization: "+(pm!=null&&pm.isIgnoringBatteryOptimizations(getPackageName())?"Exempt":"Restricted"));
            for(int i=0;i<devices.length();i++){
                JSONObject d=devices.optJSONObject(i);
                rows.add(d==null?"Computer":d.optString("name","Computer")+"  ›");
            }
        }
        final int selected=Math.max(0,list.getSelectedItemPosition());
        list.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_list_item_1,rows){
            @Override public View getView(int p,View old,android.view.ViewGroup parent){
                TextView v=text(getItem(p),13,0xFF17243A);v.setMinHeight(dp(36));
                v.setBackgroundColor(Color.WHITE);return v;
            }
        });
        list.requestFocus();list.setSelection(Math.min(selected,rows.size()-1));
    }
    @Override public void onWindowFocusChanged(boolean focused){
        super.onWindowFocusChanged(focused);
        if(focused)KeypadDialogs.labels(this,"Back","Select",enrolled?"Refresh":" ");
    }
    @Override protected void onPause(){KeypadDialogs.labels(this," "," "," ");super.onPause();}
    @Override public boolean dispatchKeyEvent(KeyEvent e){
        int k=e.getKeyCode();
        if(k==82||k==294||k==295||k==KeyEvent.KEYCODE_DPAD_CENTER||k==KeyEvent.KEYCODE_ENTER){
            if(e.getAction()==KeyEvent.ACTION_UP&&!e.isCanceled()){
                if(k==82)finish();
                else if(k==295){if(enrolled)refresh();}
                else select(Math.max(0,list.getSelectedItemPosition()));
            }return true;
        }return super.dispatchKeyEvent(e);
    }
    private void select(int i){
        if(busy)return;
        if(!enrolled){enrollDialog();return;}
        if(i==0)createPair();
        else if(i==1)refresh();
        else if(i==2)confirmSync();
        else if(i==3)toggleAuto();
        else if(i==4)toggleSend();
        else if(i==5)toggleContacts();
        else if(i==6)refreshContacts();
        else if(i==7)toggleMms();
        else if(i==8)syncMmsNow();
        else if(i==9)toggleClosedSync();
        else if(i==10)openBatterySettings();
        else{
            JSONObject d=devices.optJSONObject(i-11);
            if(d==null)return;
            AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Unlink computer?")
                .setMessage(d.optString("name","Computer"))
                .setNegativeButton("Cancel",null)
                .setPositiveButton("Unlink",(x,y)->runTask(()->{
                    request("/api/devices/revoke",new JSONObject().put("id",d.getString("id")),credential("token"));
                    return request("/api/devices",null,credential("token"));
                },r->{devices=r.optJSONArray("devices");if(devices==null)devices=new JSONArray();render();})).create();
            dialog.show();KeypadDialogs.confirmation(this,dialog);
        }
    }
    private void enrollDialog(){
        final EditText entry=new EditText(this);
        entry.setSingleLine(true);entry.setTextSize(13);
        entry.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        entry.setHint("64-character setup secret");
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Enroll phone")
            .setMessage("Enter your private setup secret. You may paste it using ADB or the clipboard.")
            .setView(entry).setNegativeButton("Cancel",null)
            .setPositiveButton("Enroll",null).create();
        dialog.show();KeypadDialogs.confirmation(this,dialog);
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            final String secret=entry.getText().toString().trim();
            if(!secret.matches("[a-f0-9]{64}")){entry.setError("Expected 64 lowercase hex characters");return;}
            entry.setText("");dialog.dismiss();
            runTask(()->{
                String token=credential("token");
                if(token==null){token=random(32);store("token",token);}
                if(credential("content_key")==null)store("content_key",random(32));
                JSONObject response=request("/api/enroll",new JSONObject().put("setup",secret).put("token",token),null);
                if(!prefs.edit().putBoolean("enrolled",true).commit())throw new Exception("Could not save enrollment");
                return response;
            },r->{enrolled=true;render();refresh();});
        });
        entry.requestFocus();
    }
    private void createPair(){
        runTask(()->{
            String ticket=random(16);
            request("/api/pair/create",new JSONObject().put("ticket",ticket),credential("token"));
            return new JSONObject().put("code",ticket+"."+credential("content_key"));
        },r->{
            ticketCode=r.optString("code");expiresAt=android.os.SystemClock.elapsedRealtime()+300000;
            showPairCode();
        });
    }
    private void showPairCode(){
        if(ticketCode==null||android.os.SystemClock.elapsedRealtime()>=expiresAt){toast("Code expired");return;}
        final TextView code=text(ticketCode,13,0xFF17243A);
        code.setTypeface(android.graphics.Typeface.MONOSPACE);
        code.setTextIsSelectable(true);
        code.setPadding(dp(8),dp(8),dp(8),dp(8));
        final AlertDialog d=new AlertDialog.Builder(this).setTitle("Pairing code · 5 min")
            .setMessage("Enter this code at the messaging web address. Keep it private.")
            .setView(code).setNegativeButton("Close",null).setPositiveButton("Copy",(a,b)->{
                if(android.os.SystemClock.elapsedRealtime()<expiresAt){
                    ((android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE))
                        .setPrimaryClip(android.content.ClipData.newPlainText("Pairing code",ticketCode));
                    toast("Copied — clear clipboard after use");
                }
            }).create();
        d.show();KeypadDialogs.confirmation(this,d);
        new android.os.Handler().postDelayed(()->{if(d.isShowing())d.dismiss();ticketCode=null;},Math.max(1,expiresAt-android.os.SystemClock.elapsedRealtime()));
    }
    private void openBatterySettings(){
        try{startActivity(new android.content.Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));}
        catch(RuntimeException e){toast("Battery settings unavailable on this phone");}
    }
    @Override protected void onResume(){
        super.onResume();
        if(list!=null)render();
    }
    private void toggleClosedSync(){
        if(prefs.getBoolean("closed_sync",false)){
            prefs.edit().putBoolean("closed_sync",false).apply();render();return;
        }
        if(!prefs.getBoolean("auto_sync",false)){toast("Enable automatic sync first");return;}
        AlertDialog d=new AlertDialog.Builder(this).setTitle("Sync while closed?")
            .setMessage("Keep the CPU awake while automatic sync is enabled so linked computers can send and receive messages when the phone is closed. Neither screen is kept on. Battery use may increase. Turn this off if you need longer battery life.")
            .setNegativeButton("Cancel",null).setPositiveButton("Enable",(a,b)->{
                prefs.edit().putBoolean("closed_sync",true).apply();
                try{SmsSyncService.start(this);}catch(RuntimeException e){
                    prefs.edit().putBoolean("closed_sync",false).apply();toast("Could not start sync");
                }
                render();
                android.os.PowerManager pm=getSystemService(android.os.PowerManager.class);
                if(pm!=null&&!pm.isIgnoringBatteryOptimizations(getPackageName()))
                    toast("For reliable sleep sync, open Battery optimization and exempt Messaging");
            }).create();
        d.show();KeypadDialogs.confirmation(this,d);
    }
    private void toggleAuto(){
        if(prefs.getBoolean("auto_sync",false)){
            prefs.edit().putBoolean("auto_sync",false).putBoolean("remote_send",false).apply();
            stopService(new android.content.Intent(this,SmsSyncService.class));
            runTask(()->request("/api/phone/poll",new JSONObject().put("enabled",false),credential("token")),r->render());
            return;
        }
        if(!new SmsSyncClient(this).eligible()){toast("Messaging must be the default SMS app with SMS permissions");return;}
        AlertDialog d=new AlertDialog.Builder(this).setTitle("Enable automatic sync?")
            .setMessage("Keep an ongoing sync service running. Encrypted SMS history will be uploaded automatically. Mobile data and battery use may increase.")
            .setNegativeButton("Cancel",null).setPositiveButton("Enable",(a,b)->{
                prefs.edit().putBoolean("auto_sync",true).apply();
                try{SmsSyncService.start(this);}catch(RuntimeException e){prefs.edit().putBoolean("auto_sync",false).apply();toast("Could not start sync");}
                render();
            }).create();
        d.show();KeypadDialogs.confirmation(this,d);
    }
    private void toggleSend(){
        if(prefs.getBoolean("remote_send",false)){
            prefs.edit().putBoolean("remote_send",false).apply();
            runTask(()->request("/api/phone/poll",new JSONObject().put("enabled",false),credential("token")),r->render());
            return;
        }
        if(!prefs.getBoolean("auto_sync",false)){toast("Enable automatic sync first");return;}
        AlertDialog d=new AlertDialog.Builder(this).setTitle("Allow desktop SMS?")
            .setMessage("All currently linked computers can send SMS using your SIM. Carrier charges may apply. Unlink any computer you no longer trust.")
            .setNegativeButton("Cancel",null).setPositiveButton("Allow",(a,b)->{
                prefs.edit().putBoolean("remote_send",true).apply();render();
                try{
                    SmsSyncService.start(this);
                    runTask(()->request("/api/phone/poll",new JSONObject().put("enabled",prefs.getBoolean("remote_send",false)&&prefs.getBoolean("auto_sync",false)),credential("token")),
                        r->toast("Desktop sending enabled on server"));
                }catch(RuntimeException e){prefs.edit().putBoolean("remote_send",false).apply();render();toast("Could not start sync");}
            }).create();
        d.show();KeypadDialogs.confirmation(this,d);
    }
    private void refreshContacts(){
        if(!prefs.getBoolean("contact_sync",false)){toast("Enable contact sync first");return;}
        runTask(()->new JSONObject().put("count",new SmsSyncClient(this).syncContacts()),r->toast("Contact numbers synced: "+r.optInt("count")));
    }
    private void toggleContacts(){
        if(prefs.getBoolean("contact_sync",false)){
            prefs.edit().putBoolean("contact_sync",false).apply();render();
            runTask(()->{new SmsSyncClient(this).clearContacts();return new JSONObject();},r->toast("Cloud contact snapshot removed"));
            return;
        }
        if(checkSelfPermission(android.Manifest.permission.READ_CONTACTS)!=android.content.pm.PackageManager.PERMISSION_GRANTED){
            requestPermissions(new String[]{android.Manifest.permission.READ_CONTACTS},9132);return;
        }
        AlertDialog d=new AlertDialog.Builder(this).setTitle("Sync contacts?")
            .setMessage("Share encrypted contact names and phone numbers with all linked computers. No other contact fields are uploaded. You can turn this off and remove the cloud copy.")
            .setNegativeButton("Cancel",null).setPositiveButton("Enable",(a,b)->{
                prefs.edit().putBoolean("contact_sync",true).apply();render();refreshContacts();
            }).create();
        d.show();KeypadDialogs.confirmation(this,d);
    }
    @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] grants){
        super.onRequestPermissionsResult(requestCode,permissions,grants);
        if(requestCode==9132&&grants.length>0&&grants[0]==android.content.pm.PackageManager.PERMISSION_GRANTED)toggleContacts();
    }
    private void toggleMms(){
        if(prefs.getBoolean("mms_sync",false)){
            prefs.edit().putBoolean("mms_sync",false).apply();render();return;
        }
        AlertDialog d=new AlertDialog.Builder(this).setTitle("Sync MMS?")
            .setMessage("Upload encrypted multimedia messages and attachments to linked computers. Up to 2 MB per attachment. This uses mobile data and limited cloud storage. Turning off stops new uploads but does not erase existing copies.")
            .setNegativeButton("Cancel",null).setPositiveButton("Enable",(a,b)->{
                prefs.edit().putBoolean("mms_sync",true).apply();render();syncMmsNow();
            }).create();
        d.show();KeypadDialogs.confirmation(this,d);
    }
    private void syncMmsNow(){
        if(!prefs.getBoolean("mms_sync",false)){toast("Enable MMS sync first");return;}
        runTask(()->new JSONObject().put("count",new MmsSyncClient(new SmsSyncClient(this)).sync()),
            r->toast("MMS uploaded: "+r.optInt("count")+" (up to 3 per pass)"));
    }
    private void confirmSync(){
        AlertDialog d=new AlertDialog.Builder(this).setTitle("Sync SMS history?")
            .setMessage("Upload encrypted copies of SMS messages to your linked computers. MMS is not included. This may use mobile data. You can also enable automatic sync separately.")
            .setNegativeButton("Cancel",null).setPositiveButton("Sync",(a,b)->runTask(()->syncSms(),r->toast("SMS records processed: "+r.optInt("count")))).create();
        d.show();KeypadDialogs.confirmation(this,d);
    }
    private JSONObject syncSms() throws Exception {
        return new SmsSyncClient(this).syncSms(false);
    }
    private void refresh(){
        if(busy||!enrolled)return;
        runTask(()->request("/api/devices",null,credential("token")),r->{
            devices=r.optJSONArray("devices");if(devices==null)devices=new JSONArray();render();
        });
    }
    private interface Work{JSONObject call() throws Exception;}
    private interface Done{void accept(JSONObject r);}
    private void runTask(Work work,Done done){
        if(busy)return;busy=true;render();
        new Thread(()->{
            try{
                JSONObject r=work.call();
                runOnUiThread(()->{busy=false;if(!isFinishing()&&!isDestroyed()){render();done.accept(r);}});
            }catch(Exception e){
                final String msg=(e instanceof ApiException||e instanceof SmsSyncClient.ApiException)?e.getMessage():"Connection or secure storage failed";
                runOnUiThread(()->{busy=false;if(!isFinishing()&&!isDestroyed()){render();toast(msg);}});
            }
        },"SonimLink").start();
    }
    private void toast(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
    private static class ApiException extends Exception {ApiException(String s){super(s);}}
    private static JSONObject request(String path,JSONObject body,String token)throws Exception{
        HttpsURLConnection c=(HttpsURLConnection)new URL(SERVER+path).openConnection();
        try{
            c.setConnectTimeout(15000);c.setReadTimeout(15000);c.setInstanceFollowRedirects(false);
            c.setRequestProperty("Accept","application/json");
            if(token!=null)c.setRequestProperty("Authorization","Bearer "+token);
            if(body!=null){
                c.setRequestMethod("POST");c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");
                byte[] b=body.toString().getBytes(StandardCharsets.UTF_8);
                c.setFixedLengthStreamingMode(b.length);
                try(java.io.OutputStream out=c.getOutputStream()){out.write(b);}
            }
            int status=c.getResponseCode();
            InputStream stream=status>=200&&status<300?c.getInputStream():c.getErrorStream();
            if(stream==null)throw new ApiException("Server HTTP "+status);
            ByteArrayOutputStream out=new ByteArrayOutputStream();
            try(InputStream in=stream){byte[] b=new byte[4096];int n;while((n=in.read(b))!=-1){if(out.size()+n>131072)throw new Exception("Response too large");out.write(b,0,n);}}
            JSONObject result=new JSONObject(new String(out.toByteArray(),StandardCharsets.UTF_8));
            if(status<200||status>=300)throw new ApiException(result.optString("error","Server HTTP "+status));
            return result;
        }finally{c.disconnect();}
    }
    private static String random(int bytes){byte[] b=new byte[bytes];new SecureRandom().nextBytes(b);return Base64.encodeToString(b,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);}
    private SecretKey key()throws Exception{
        synchronized(LOCK){
            KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
            if(ks.containsAlias(ALIAS))return (SecretKey)ks.getKey(ALIAS,null);
            KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
            gen.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());
            return gen.generateKey();
        }
    }
    private void store(String name,String value)throws Exception{
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key());
        c.updateAAD(name.getBytes(StandardCharsets.UTF_8));
        String encoded=Base64.encodeToString(c.getIV(),Base64.NO_WRAP)+"."+Base64.encodeToString(c.doFinal(value.getBytes(StandardCharsets.UTF_8)),Base64.NO_WRAP);
        if(!prefs.edit().putString(name,encoded).commit())throw new Exception("Save failed");
    }
    private String credential(String name)throws Exception{
        String value=prefs.getString(name,null);if(value==null)return null;
        String[] parts=value.split("\\.",2);
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(parts[0],Base64.DEFAULT)));
        c.updateAAD(name.getBytes(StandardCharsets.UTF_8));
        return new String(c.doFinal(Base64.decode(parts[1],Base64.DEFAULT)),StandardCharsets.UTF_8);
    }
}
