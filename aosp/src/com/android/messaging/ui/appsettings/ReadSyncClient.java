package com.android.messaging.ui.appsettings;

import android.content.*;
import android.database.Cursor;
import android.net.Uri;
import android.util.Base64;
import com.android.messaging.datamodel.*;
import com.android.messaging.datamodel.DatabaseHelper.MessageColumns;
import java.nio.charset.StandardCharsets;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.json.*;

final class ReadSyncClient {
    private final SmsSyncClient client;
    private final Context context;
    private final SharedPreferences ledger;
    ReadSyncClient(SmsSyncClient c){
        client=c;context=c.context;
        ledger=context.getSharedPreferences("sonim_read_sync_v1",Context.MODE_PRIVATE);
    }
    private static final class Row {
        String id,local; long thread; boolean read,mms;
        Row(String i,String l,long t,boolean r,boolean m){id=i;local=l;thread=t;read=r;mms=m;}
    }
    private void collect(List<Row> rows,Mac mac,boolean mms)throws Exception{
        Uri uri=Uri.parse(mms?"content://mms":"content://sms");
        String where=mms?"msg_box=1 AND m_type=132":"type=1";
        try(Cursor c=context.getContentResolver().query(uri,new String[]{"_id","thread_id","read"},where,null,"_id DESC")){
            if(c==null)throw new Exception("Provider unavailable");
            while(c.moveToNext()){
                String local=c.getString(0);
                String id=Base64.encodeToString(mac.doFinal(((mms?"mms-id-v1:":"sms-id-v1:")+local).getBytes(StandardCharsets.UTF_8)),Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING);
                rows.add(new Row(id,local,c.getLong(1),c.getInt(2)!=0,mms));
            }
        }
    }
    void sync()throws Exception{
        if(!client.eligible())return;
        String token=client.credential("token"),secret=client.credential("content_key");
        if(token==null||secret==null)return;
        Mac mac=Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(Base64.decode(secret,Base64.URL_SAFE|Base64.NO_WRAP|Base64.NO_PADDING),"HmacSHA256"));
        ArrayList<Row> rows=new ArrayList<>();
        collect(rows,mac,false);
        // Honor MMS opt-in; never export read state for messages not selected for sync.
        if(client.prefs.getBoolean("mms_sync",false))collect(rows,mac,true);
        HashMap<String,Row> index=new HashMap<>();for(Row r:rows)index.put(r.id,r);
        JSONArray remote=SmsSyncClient.request("/api/phone/read",null,token).optJSONArray("records");
        JSONArray ack=new JSONArray();
        boolean changed=false;
        if(remote!=null)for(int i=0;i<remote.length();i++){
            String id=remote.getJSONObject(i).getString("record_id");
            Row r=index.get(id);if(r==null)continue;
            apply(r);
            r.read=true;changed=true;ack.put(id);
        }
        if(changed)BugleNotifications.update(true,BugleNotifications.UPDATE_ALL);
        if(ack.length()>0)SmsSyncClient.request("/api/phone/read/ack",new JSONObject().put("ids",ack),token);
        JSONArray batch=new JSONArray();
        SharedPreferences smsUploaded=context.getSharedPreferences("sonim_sms_uploaded_v2",Context.MODE_PRIVATE);
        SharedPreferences mmsUploaded=context.getSharedPreferences("sonim_mms_uploaded_v2",Context.MODE_PRIVATE);
        for(Row r:rows){
            int prior=ledger.getInt(r.id,-1), state=r.read?1:0;
            if(prior==1||prior==state)continue;
            // Older SMS may predate the rolling upload ledger. The server confirms existence
            // before accepting any receipt. Only acknowledged records enter the local ledger.
            if(r.mms&&!mmsUploaded.getBoolean(r.id,false))continue;
            batch.put(new JSONObject().put("id",r.id).put("read",r.read));
            if(batch.length()==100){publish(batch,token);batch=new JSONArray();}
        }
        if(batch.length()>0)publish(batch,token);
    }
    private void publish(JSONArray batch,String token)throws Exception{
        JSONObject response=SmsSyncClient.request("/api/read",new JSONObject().put("records",batch),token);
        JSONArray accepted=response.optJSONArray("accepted");
        if(accepted==null)return;
        HashSet<String> ids=new HashSet<>();for(int i=0;i<accepted.length();i++)ids.add(accepted.getString(i));
        SharedPreferences.Editor edit=ledger.edit();
        for(int i=0;i<batch.length();i++){
            JSONObject r=batch.getJSONObject(i);
            if(ids.contains(r.getString("id")))edit.putInt(r.getString("id"),r.getBoolean("read")?1:0);
        }
        edit.commit();
    }
    private void apply(Row r)throws Exception{
        Uri uri=Uri.parse((r.mms?"content://mms/":"content://sms/")+r.local);
        ContentValues values=new ContentValues();values.put("read",1);values.put("seen",1);
        context.getContentResolver().update(uri,values,null,null);
        DatabaseWrapper db=DataModel.get().getDatabase();
        String conversation=BugleDatabaseOperations.getExistingConversation(db,r.thread,false);
        db.beginTransaction();
        try{
            db.update(DatabaseHelper.MESSAGES_TABLE,values,MessageColumns.SMS_MESSAGE_URI+"=? OR "+MessageColumns.SMS_MESSAGE_URI+"=?",
                new String[]{uri.toString(),(r.mms?"content://mms/inbox/":"content://sms/inbox/")+r.local});
            db.setTransactionSuccessful();
        }finally{db.endTransaction();}
        if(conversation!=null)MessagingContentProvider.notifyMessagesChanged(conversation);
        MessagingContentProvider.notifyConversationListChanged();
        if(conversation!=null) {
            // Only clear a matching cover notification when the entire thread is read.
            boolean unread=false;
            for(String base:new String[]{"content://sms","content://mms"}){
                try(Cursor c=context.getContentResolver().query(Uri.parse(base),new String[]{"_id"},"thread_id=? AND read=0",new String[]{Long.toString(r.thread)},null)){
                    if(c==null||c.moveToFirst())unread=true;
                }
            }
            if(!unread)BugleNotifications.clearReadCoverNotification(context,conversation);
        }
    }
}
