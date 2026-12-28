package com.android.messaging.ui.appsettings;
import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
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

final class SmsSyncClient {
    private static final String SERVER="https://sonim-messaging-sync.giteyid.workers.dev";
    private static final String ALIAS="sonim_sync_credentials_v1";
    private static final Object LOCK=new Object();
    final Context context;
    final SharedPreferences prefs;
    SmsSyncClient(Context c){context=c.getApplicationContext();prefs=context.getSharedPreferences("sonim_sync_v1",Context.MODE_PRIVATE);}
    boolean eligible(){return context.getPackageName().equals(android.provider.Telephony.Sms.getDefaultSmsPackage(context))
        && context.checkSelfPermission(android.Manifest.permission.READ_SMS)==android.content.pm.PackageManager.PERMISSION_GRANTED
        && context.checkSelfPermission(android.Manifest.permission.SEND_SMS)==android.content.pm.PackageManager.PERMISSION_GRANTED;}
    private static final Object SMS_LOCK=new Object();
    JSONObject syncSms(boolean incremental) throws Exception {
        synchronized(SMS_LOCK){return syncSmsLocked(incremental);}
    }
    private JSONObject syncSmsLocked(boolean incremental) throws Exception {
        final String token=credential("token"), contentKey=credential("content_key");
        if(token==null||contentKey==null)throw new ApiException("Phone credentials unavailable");
        if(context.checkSelfPermission(android.Manifest.permission.READ_SMS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)
            throw new ApiException("SMS permission required");
        if(!context.getPackageName().equals(android.provider.Telephony.Sms.getDefaultSmsPackage(context)))
            throw new ApiException("Set Messaging as default SMS app first");
        final byte[] keyBytes=Base64.decode(contentKey,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);
        final javax.crypto.spec.SecretKeySpec aes=new javax.crypto.spec.SecretKeySpec(keyBytes,"AES");
        final javax.crypto.Mac mac=javax.crypto.Mac.getInstance("HmacSHA256");
        mac.init(new javax.crypto.spec.SecretKeySpec(keyBytes,"HmacSHA256"));
        final SecureRandom rng=new SecureRandom();
        int count=0, size=0;
        long since=incremental?prefs.getLong("last_scan",0):0;
        long scanStarted=System.currentTimeMillis();
        // Persist only keyed record IDs, never plaintext SMS. Keep a rolling window
        // to cover recently sent rows that transition from pending to sent.
        SharedPreferences ledger=context.getSharedPreferences("sonim_sms_uploaded_v2",Context.MODE_PRIVATE);
        if(incremental&&since>0&&scanStarted-since>86400000)since=0;
        long cutoff=scanStarted-86400000;
        SharedPreferences.Editor cleanup=ledger.edit();
        for(java.util.Map.Entry<String,?> e:ledger.getAll().entrySet())
            if(e.getValue() instanceof Long && ((Long)e.getValue())<cutoff)cleanup.remove(e.getKey());
        cleanup.apply();
        JSONArray batch=new JSONArray();
        final String[] columns={"_id","address","body","date","type","thread_id"};
        try(android.database.Cursor cursor=context.getContentResolver().query(android.provider.Telephony.Sms.CONTENT_URI,columns,
                "type IN (1,2) AND date >= ?",new String[]{Long.toString(Math.max(0,since-300000))},"_id ASC")){
            if(cursor==null)throw new ApiException("SMS provider unavailable");
            while(cursor.moveToNext()){
                String localId=cursor.getString(0);
                String address=cursor.getString(1), message=cursor.getString(2);
                if(address==null||message==null)continue;
                String id=Base64.encodeToString(mac.doFinal(("sms-id-v1:"+localId).getBytes(StandardCharsets.UTF_8)),Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);
                if(incremental&&ledger.contains(id))continue;
                JSONObject plain=new JSONObject().put("address",address).put("body",message)
                    .put("date",cursor.getLong(3)).put("outgoing",cursor.getInt(4)==2)
                    .put("thread",cursor.getString(5));
                byte[] iv=new byte[12];rng.nextBytes(iv);
                Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
                cipher.init(Cipher.ENCRYPT_MODE,aes,new GCMParameterSpec(128,iv));
                cipher.updateAAD(("sms-v1:"+id).getBytes(StandardCharsets.UTF_8));
                byte[] encrypted=cipher.doFinal(plain.toString().getBytes(StandardCharsets.UTF_8));
                byte[] combined=new byte[iv.length+encrypted.length];
                System.arraycopy(iv,0,combined,0,iv.length);
                System.arraycopy(encrypted,0,combined,iv.length,encrypted.length);
                String data=Base64.encodeToString(combined,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);
                if(data.length()>24000)continue;
                if(batch.length()>=40||size+data.length()>180000){
                    uploadAndRemember(batch,token,ledger,scanStarted);
                    batch=new JSONArray();size=0;
                }
                batch.put(new JSONObject().put("id",id).put("data",data));size+=data.length()+100;count++;
            }
        }
        if(batch.length()>0)uploadAndRemember(batch,token,ledger,scanStarted);
        prefs.edit().putLong("last_scan",scanStarted).apply();
        return new JSONObject().put("count",count);
    }

    private void uploadAndRemember(JSONArray batch,String token,SharedPreferences ledger,long timestamp)throws Exception{
        request("/api/sms/upload",new JSONObject().put("records",batch),token);
        SharedPreferences.Editor editor=ledger.edit();
        for(int i=0;i<batch.length();i++)editor.putLong(batch.getJSONObject(i).getString("id"),timestamp);
        editor.commit();
    }
    static final Object CONTACT_LOCK=new Object();
    int syncContacts() throws Exception {
        synchronized(CONTACT_LOCK){
            if(!prefs.getBoolean("contact_sync",false))return 0;
            if(context.checkSelfPermission(android.Manifest.permission.READ_CONTACTS)!=android.content.pm.PackageManager.PERMISSION_GRANTED)
                throw new ApiException("Contacts permission required");
            String token=credential("token"),contentKey=credential("content_key");
            if(token==null||contentKey==null)throw new ApiException("Phone not enrolled");
            final String[] columns={android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                android.provider.ContactsContract.CommonDataKinds.Phone.NUMBER};
            JSONArray rows=new JSONArray();
            java.util.HashSet<String> seen=new java.util.HashSet<>();
            try(android.database.Cursor cur=context.getContentResolver().query(
                    android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_URI,columns,null,null,
                    android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME+" ASC, "+
                    android.provider.ContactsContract.CommonDataKinds.Phone.NUMBER+" ASC")){
                if(cur==null)throw new ApiException("Contacts unavailable");
                while(cur.moveToNext()){
                    String name=cur.getString(0),number=cur.getString(1);
                    if(name==null||number==null||name.trim().isEmpty()||number.trim().isEmpty())continue;
                    if(!seen.add(name+"\n"+number))continue;
                    rows.put(new JSONObject().put("name",name).put("number",number));
                    if(rows.length()>10000)throw new ApiException("Phonebook exceeds preview limit");
                }
            }
            byte[] plain=rows.toString().getBytes(StandardCharsets.UTF_8);
            if(plain.length>550000)throw new ApiException("Phonebook exceeds preview size limit");
            byte[] keyBytes=Base64.decode(contentKey,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);
            javax.crypto.Mac mac=javax.crypto.Mac.getInstance("HmacSHA256");
            mac.init(new javax.crypto.spec.SecretKeySpec(keyBytes,"HmacSHA256"));
            mac.update("contacts-revision-v1:".getBytes(StandardCharsets.UTF_8));
            String revision=Base64.encodeToString(mac.doFinal(plain),Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);
            if(revision.equals(prefs.getString("contact_revision","")))return rows.length();
            byte[] iv=new byte[12];new SecureRandom().nextBytes(iv);
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE,new javax.crypto.spec.SecretKeySpec(keyBytes,"AES"),new GCMParameterSpec(128,iv));
            cipher.updateAAD(("contacts-v1:"+revision).getBytes(StandardCharsets.UTF_8));
            byte[] encrypted=cipher.doFinal(plain),combined=new byte[iv.length+encrypted.length];
            System.arraycopy(iv,0,combined,0,iv.length);
            System.arraycopy(encrypted,0,combined,iv.length,encrypted.length);
            if(!prefs.getBoolean("contact_sync",false))return 0;
            request("/api/contacts",new JSONObject().put("revision",revision).put("data",
                Base64.encodeToString(combined,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING)),token);
            prefs.edit().putString("contact_revision",revision).apply();
            return rows.length();
        }
    }
    void clearContacts()throws Exception{
        synchronized(CONTACT_LOCK){
            request("/api/contacts/clear",new JSONObject(),credential("token"));
            prefs.edit().remove("contact_revision").apply();
        }
    }
    static class ApiException extends Exception {ApiException(String s){super(s);}}
    static JSONObject request(String path,JSONObject body,String token)throws Exception{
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
    static String random(int bytes){byte[] b=new byte[bytes];new SecureRandom().nextBytes(b);return Base64.encodeToString(b,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);}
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
    void store(String name,String value)throws Exception{
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key());
        c.updateAAD(name.getBytes(StandardCharsets.UTF_8));
        String encoded=Base64.encodeToString(c.getIV(),Base64.NO_WRAP)+"."+Base64.encodeToString(c.doFinal(value.getBytes(StandardCharsets.UTF_8)),Base64.NO_WRAP);
        if(!prefs.edit().putString(name,encoded).commit())throw new Exception("Save failed");
    }
    String credential(String name)throws Exception{
        String value=prefs.getString(name,null);if(value==null)return null;
        String[] parts=value.split("\\.",2);
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(parts[0],Base64.DEFAULT)));
        c.updateAAD(name.getBytes(StandardCharsets.UTF_8));
        return new String(c.doFinal(Base64.decode(parts[1],Base64.DEFAULT)),StandardCharsets.UTF_8);
    }
}
