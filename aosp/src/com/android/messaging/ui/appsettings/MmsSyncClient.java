package com.android.messaging.ui.appsettings;

import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.util.Base64;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;
import org.json.*;

final class MmsSyncClient {
    private static final Object LOCK=new Object();
    private static final int CHUNK=65536, MAX_PART=2097152;
    private static final Map<String,Long> deferred=new HashMap<>();
    private static final String TAG="SonimMmsSync";
    private final SmsSyncClient client;
    private final Context context;
    private final SharedPreferences ledger;
    private final SecureRandom rng=new SecureRandom();
    MmsSyncClient(SmsSyncClient c){
        client=c;context=c.context;
        ledger=context.getSharedPreferences("sonim_mms_uploaded_v2",Context.MODE_PRIVATE);
    }
    private static String b64(byte[] b){return Base64.encodeToString(b,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);}
    private String id(byte[] key,String value)throws Exception{
        Mac m=Mac.getInstance("HmacSHA256");m.init(new SecretKeySpec(key,"HmacSHA256"));
        return b64(m.doFinal(value.getBytes(StandardCharsets.UTF_8)));
    }
    private String encrypt(byte[] key,String aad,byte[] data)throws Exception{
        byte[] iv=new byte[12];rng.nextBytes(iv);
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,iv));
        c.updateAAD(aad.getBytes(StandardCharsets.UTF_8));
        byte[] enc=c.doFinal(data),out=new byte[12+enc.length];
        System.arraycopy(iv,0,out,0,12);System.arraycopy(enc,0,out,12,enc.length);
        return b64(out);
    }
    int sync()throws Exception{
        synchronized(LOCK){
            if(!client.eligible()||!client.prefs.getBoolean("mms_sync",false))return 0;
            String token=client.credential("token"),secret=client.credential("content_key");
            if(token==null||secret==null)return 0;
            byte[] key=Base64.decode(secret,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);
            int uploaded=0, skipped=0, blocked=0, transmitted=0, failures=0, examined=0;
            long start=android.os.SystemClock.elapsedRealtime();
            try(Cursor c=context.getContentResolver().query(Uri.parse("content://mms"),
                    new String[]{"_id","date","msg_box","thread_id","sub","m_type"},
                    "msg_box IN (1,2) AND m_type IN (128,132)",null,"_id DESC")){
                if(c==null)throw new IOException("MMS provider unavailable");
                while(c.moveToNext()&&uploaded<3&&examined<12&&client.prefs.getBoolean("mms_sync",false)){
                    String local=c.getString(0),rid=id(key,"mms-id-v1:"+local);
                    if(ledger.getBoolean(rid,false)){skipped++;continue;}
                    Long retry=deferred.get(rid);
                    if(retry!=null&&retry>android.os.SystemClock.elapsedRealtime()){blocked++;continue;}
                    deferred.remove(rid);
                    examined++;
                    try{
                    boolean outgoing=c.getInt(2)==2;
                    String thread=c.getString(3);
                    JSONArray destinations=addresses(local,"type IN (151,130,129)");
                    JSONArray senders=addresses(local,"type=137");
                    JSONArray recipients=threadRecipients(thread);
                    if(recipients.length()==0)recipients=outgoing?destinations:senders;
                    String address=outgoing?destinations.optString(0,recipients.optString(0,"Unknown")):senders.optString(0,"Unknown");
                    StringBuilder body=new StringBuilder();
                    if(c.getString(4)!=null&&!c.getString(4).isEmpty())body.append(c.getString(4)).append("\n");
                    JSONArray parts=new JSONArray();
                    try(Cursor p=context.getContentResolver().query(Uri.parse("content://mms/"+local+"/part"),
                        new String[]{"_id","ct","text","name","cl"},null,null,"_id ASC")){
                        if(p==null)throw new IOException("MMS parts unavailable");
                        while(p.moveToNext()){
                            String pid=p.getString(0),mime=p.getString(1);
                            if(mime==null||mime.equalsIgnoreCase("application/smil"))continue;
                            if(mime.equalsIgnoreCase("text/plain")){
                                String text=p.getString(2);
                                if(text==null){byte[] raw=readPart(pid,16384);if(raw!=null)text=new String(raw,StandardCharsets.UTF_8);}
                                if(text!=null){if(body.length()>0)body.append("\n");body.append(text);}
                                continue;
                            }
                            String name=p.getString(3);if(name==null)name=p.getString(4);
                            if(name==null||name.isEmpty())name="Attachment";
                            JSONObject meta=new JSONObject().put("name",name.substring(0,Math.min(name.length(),120))).put("mime",mime);
                            if(parts.length()>=12){body.append("\n[Additional attachments not synced]");break;}
                            byte[] bytes=readPart(pid,MAX_PART);
                            if(bytes==null||bytes.length==0){parts.put(meta.put("unavailable",true));continue;}
                            String hash=b64(java.security.MessageDigest.getInstance("SHA-256").digest(bytes));
                            String aid=id(key,"mms-part-v1:"+local+":"+pid+":"+hash);
                            int chunks=(bytes.length+CHUNK-1)/CHUNK;
                            JSONObject preflight=SmsSyncClient.request("/api/mms/status",new JSONObject().put("id",aid).put("bytes",bytes.length),token);
                            if(preflight.optBoolean("blocked")){
                                android.util.Log.w(TAG,"Storage blocked: local MMS "+local+" part bytes="+bytes.length+" remaining="+preflight.optLong("remaining")+" required="+preflight.optLong("required"));
                                throw new StorageBlockedException();
                            }
                            JSONArray missing=preflight.getJSONArray("missing");
                            for(int k=0;k<missing.length();k++){
                                int i=missing.getInt(k);
                                if(i<0||i>=chunks)throw new IOException("Invalid chunk index");
                                byte[] piece=Arrays.copyOfRange(bytes,i*CHUNK,Math.min(bytes.length,(i+1)*CHUNK));
                                SmsSyncClient.request("/api/mms/chunk",new JSONObject().put("id",aid).put("idx",i)
                                    .put("data",encrypt(key,"mms-part-v1:"+aid+":"+i,piece)),token);
                                transmitted+=piece.length;
                            }
                            SmsSyncClient.request("/api/mms/complete",new JSONObject().put("id",aid).put("chunks",chunks).put("bytes",bytes.length),token);
                            parts.put(meta.put("id",aid).put("chunks",chunks).put("bytes",bytes.length));
                        }
                    }
                    if(body.length()>3500)body.setLength(3500);
                    if(body.length()==0&&parts.length()==0)continue;
                    JSONObject message=new JSONObject().put("kind","mms").put("address",address)
                        .put("recipients",recipients).put("group",recipients.length()>1).put("body",body.toString()).put("date",c.getLong(1)*1000L)
                        .put("outgoing",outgoing).put("thread",c.getString(3)).put("attachments",parts);
                    String data=encrypt(key,"sms-v1:"+rid,message.toString().getBytes(StandardCharsets.UTF_8));
                    if(data.length()>24000)throw new IOException("MMS metadata too large");
                    SmsSyncClient.request("/api/mms/repair",new JSONObject().put("records",new JSONArray().put(
                        new JSONObject().put("id",rid).put("data",data))),token);
                    if(!ledger.edit().putBoolean(rid,true).commit())throw new IOException("Ledger commit failed");uploaded++;
                    }catch(StorageBlockedException e){
                        blocked++;deferred.put(rid,android.os.SystemClock.elapsedRealtime()+3600000L);
                    }catch(Exception e){
                        failures++;deferred.put(rid,android.os.SystemClock.elapsedRealtime()+300000L);
                        android.util.Log.w(TAG,"MMS "+local+" failed: "+e.getClass().getSimpleName());
                    }
                }
            }
            android.util.Log.i(TAG,"Cycle: uploaded="+uploaded+" skipped="+skipped+" deferred="+blocked+" failed="+failures+" rawBytesSent="+transmitted+" elapsedMs="+(android.os.SystemClock.elapsedRealtime()-start));
            return uploaded;
        }
    }
    private static final class StorageBlockedException extends IOException {}
    private JSONArray addresses(String local,String selection)throws Exception{
        JSONArray result=new JSONArray();
        LinkedHashSet<String> values=new LinkedHashSet<>();
        try(Cursor c=context.getContentResolver().query(Uri.parse("content://mms/"+local+"/addr"),
            new String[]{"address","type"},selection,null,null)){
            if(c!=null)while(c.moveToNext()){
                String a=c.getString(0);
                if(a!=null&&!a.isEmpty()&&!a.equals("insert-address-token")&&values.size()<20)values.add(a);
            }
        }
        for(String a:values)result.put(a);return result;
    }
    private JSONArray threadRecipients(String thread){
        JSONArray result=new JSONArray();
        if(thread==null||!thread.matches("[0-9]+"))return result;
        LinkedHashSet<String> values=new LinkedHashSet<>();
        try(Cursor t=context.getContentResolver().query(
                Uri.parse("content://mms-sms/conversations?simple=true"),
                new String[]{"recipient_ids"},"_id=?",new String[]{thread},null)){
            if(t==null||!t.moveToFirst()||t.getString(0)==null)return result;
            for(String rid:t.getString(0).trim().split(" +")){
                if(!rid.matches("[0-9]+")||values.size()>=50)continue;
                try(Cursor a=context.getContentResolver().query(
                        Uri.parse("content://mms-sms/canonical-address/"+rid),
                        new String[]{"address"},null,null,null)){
                    if(a!=null&&a.moveToFirst()){
                        String value=a.getString(0);
                        if(value!=null&&!value.isEmpty()&&!value.equals("insert-address-token"))values.add(value);
                    }
                }
            }
        }catch(RuntimeException ignored){}
        for(String value:values)result.put(value);
        return result;
    }
    private byte[] readPart(String pid,int max)throws IOException{
        try(InputStream in=context.getContentResolver().openInputStream(Uri.parse("content://mms/part/"+pid))){
            if(in==null)return null;
            ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buf=new byte[8192];int n;
            while((n=in.read(buf))!=-1){if(out.size()+n>max)return null;out.write(buf,0,n);}
            return out.toByteArray();
        }catch(FileNotFoundException e){return null;}
    }
}
