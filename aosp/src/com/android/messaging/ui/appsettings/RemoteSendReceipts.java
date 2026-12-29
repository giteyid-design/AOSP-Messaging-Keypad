package com.android.messaging.ui.appsettings;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.*;
import android.net.Uri;
import android.database.Cursor;
import java.util.*;
import org.json.JSONObject;
import com.android.messaging.datamodel.DataModel;
import com.android.messaging.datamodel.DatabaseHelper;
import com.android.messaging.datamodel.data.MessageData;

public final class RemoteSendReceipts extends BroadcastReceiver {
    private static final Object LOCK=new Object();
    private static final String STORE="sonim_send_receipts_v1";
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences(STORE,Context.MODE_PRIVATE);}
    private static JSONObject read(Context c,String id){
        try{return new JSONObject(prefs(c).getString(id,"{}"));}catch(Exception e){return new JSONObject();}
    }
    private static void save(Context c,String id,JSONObject row){prefs(c).edit().putString(id,row.toString()).commit();}
    static void beginSms(Context c,String id,int count)throws Exception{
        synchronized(LOCK){save(c,id,new JSONObject().put("kind","sms").put("count",count).put("sent",new JSONObject()).put("delivered",new JSONObject()).put("created",System.currentTimeMillis()).put("status","sending"));}
    }
    public static void bindMms(Context c,String id,String localId){
        if(id==null||localId==null)return;
        synchronized(LOCK){try{save(c,id,new JSONObject().put("kind","mms").put("local",localId).put("created",System.currentTimeMillis()).put("status","sending"));}catch(Exception ignored){}}
    }
    static ArrayList<PendingIntent> callbacks(Context c,String id,int count,boolean delivery){
        ArrayList<PendingIntent> list=new ArrayList<>();
        for(int i=0;i<count;i++){
            Intent intent=new Intent(c,RemoteSendReceipts.class);
            intent.setData(Uri.parse("sonim-receipt://"+id+"/"+(delivery?"delivery":"sent")+"/"+i));
            intent.putExtra("id",id).putExtra("index",i).putExtra("delivery",delivery);
            list.add(PendingIntent.getBroadcast(c,0,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
        }
        return list;
    }
    @Override public void onReceive(Context c,Intent intent){
        String id=intent.getStringExtra("id");
        if(id==null||!id.matches("[A-Za-z0-9_-]{22}"))return;
        synchronized(LOCK){
            try{
                JSONObject r=read(c,id);
                int count=r.optInt("count",0),index=intent.getIntExtra("index",-1);
                if(!"sms".equals(r.optString("kind"))||index<0||index>=count)return;
                boolean delivery=intent.getBooleanExtra("delivery",false);
                JSONObject results=r.getJSONObject(delivery?"delivered":"sent");
                results.put(Integer.toString(index),getResultCode()==Activity.RESULT_OK);
                save(c,id,r);
            }catch(Exception ignored){}
        }
    }
    static void flush(SmsSyncClient client,String token)throws Exception{
        Context c=client.context;
        for(String id:prefs(c).getAll().keySet()){
            String status,prior;
            synchronized(LOCK){
                JSONObject r=read(c,id);prior=r.optString("published","");
                status=r.optString("status","sending");
                long age=System.currentTimeMillis()-r.optLong("created",0);
                if(age>7L*86400000){prefs(c).edit().remove(id).apply();continue;}
                if("sms".equals(r.optString("kind"))){
                    int count=r.optInt("count"),ok=0,bad=0,delivered=0;
                    JSONObject sent=r.optJSONObject("sent"),delivery=r.optJSONObject("delivered");
                    if(sent==null||delivery==null||count<1)continue;
                    for(int i=0;i<count;i++){
                        String k=Integer.toString(i);
                        if(sent.has(k)){if(sent.optBoolean(k))ok++;else bad++;}
                        if(delivery.optBoolean(k))delivered++;
                    }
                    if(ok==count)status=delivered==count?"delivered":"sent";
                    else if(ok+bad==count)status=ok>0?"partial":"failed";
                    else if(age>600000)status="unknown";
                }else if("mms".equals(r.optString("kind"))){
                    String local=r.optString("local");
                    try(Cursor cur=DataModel.get().getDatabase().rawQuery("SELECT message_status FROM "+DatabaseHelper.MESSAGES_TABLE+" WHERE _id=?",new String[]{local})){
                        if(cur.moveToFirst()){
                            int state=cur.getInt(0);
                            if(state==MessageData.BUGLE_STATUS_OUTGOING_DELIVERED)status="delivered";
                            else if(state==MessageData.BUGLE_STATUS_OUTGOING_COMPLETE)status="sent";
                            else if(state==MessageData.BUGLE_STATUS_OUTGOING_FAILED||state==MessageData.BUGLE_STATUS_OUTGOING_FAILED_EMERGENCY_NUMBER)status="failed";
                            else status="sending";
                        }else if(age>600000)status="unknown";
                    }
                }
            }
            if(status.equals(prior))continue;
            SmsSyncClient.request("/api/phone/receipt",new JSONObject().put("id",id).put("status",status),token);
            synchronized(LOCK){JSONObject latest=read(c,id);latest.put("published",status);save(c,id,latest);}
        }
    }
}
