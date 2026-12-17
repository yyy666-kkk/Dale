package cn.dale.days;

import android.Manifest;
import android.content.*;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CalendarContract.Calendars;
import android.provider.CalendarContract.Events;
import android.util.Log;
import java.time.*;
import org.json.*;

final class CalendarSync {
    static boolean allowed(Context c) {
        return c.checkSelfPermission(Manifest.permission.READ_CALENDAR)==PackageManager.PERMISSION_GRANTED
            && c.checkSelfPermission(Manifest.permission.WRITE_CALENDAR)==PackageManager.PERMISSION_GRANTED;
    }
    static String choices(Context c) {
        JSONArray list=new JSONArray();
        if(allowed(c))try(Cursor rows=c.getContentResolver().query(Calendars.CONTENT_URI,
            new String[]{Calendars._ID,Calendars.CALENDAR_DISPLAY_NAME,Calendars.ACCOUNT_NAME},
            Calendars.VISIBLE+"=1 AND "+Calendars.CALENDAR_ACCESS_LEVEL+">="+Calendars.CAL_ACCESS_CONTRIBUTOR,null,null)){
            while(rows!=null&&rows.moveToNext())list.put(new JSONObject().put("id",rows.getString(0))
                .put("name",rows.getString(1)+" · "+rows.getString(2)));
        }catch(Exception e){Log.w("Dale","Calendar list unavailable",e);}
        return list.toString();
    }
    // Only manage events created by this installation. Never scan the user's agenda.
    static synchronized boolean reconcile(Context c){
        SharedPreferences prefs=AlarmReceiver.prefs(c);
        try{
            JSONArray plans=new JSONArray(prefs.getString("plan","[]"));
            JSONObject old=new JSONObject(prefs.getString("links","{}")), desired=new JSONObject();
            LocalDate today=LocalDate.now();
            ZoneId zone=ZoneId.systemDefault();
            for(int i=0;i<plans.length();i++){
                JSONObject plan=plans.getJSONObject(i);
                String calendar=plan.optString("calendar");
                if(calendar.isEmpty())continue;
                JSONArray dates=plan.getJSONArray("dates");
                int count=0;
                for(int j=0;j<dates.length()&&count<3;j++){
                    String date=dates.getString(j);
                    LocalDate day=LocalDate.parse(date);
                    if(dates.length()>1&&day.isBefore(today))continue;
                    String key=plan.getString("id")+"-"+date+"-"+calendar;
                    long start=day.atTime(LocalTime.parse(plan.getString("time"))).atZone(zone).toInstant().toEpochMilli();
                    desired.put(key,new JSONObject().put("cal",calendar).put("start",start)
                        .put("zone",zone.getId()).put("title",plan.getString("title")));
                    count++;
                }
            }
            if(old.length()==0&&desired.length()==0)return true;
            if(!allowed(c))return false;
            ContentResolver resolver=c.getContentResolver();
            JSONArray keys=old.names();
            for(int i=0;keys!=null&&i<keys.length();i++){
                String key=keys.getString(i);
                if(desired.has(key))continue;
                JSONObject prev=old.getJSONObject(key);
                Uri uri=ContentUris.withAppendedId(Events.CONTENT_URI,prev.getLong("id"));
                resolver.delete(uri,Events.CALENDAR_ID+"=? AND "+Events.CUSTOM_APP_URI+"=?",
                    new String[]{prev.getString("cal"),"dale:"+key});
                old.remove(key);
                prefs.edit().putString("links",old.toString()).commit();
            }
            keys=desired.names();
            for(int i=0;keys!=null&&i<keys.length();i++){
                String key=keys.getString(i);
                JSONObject val=desired.getJSONObject(key),prev=old.optJSONObject(key);
                if(prev!=null&&prev.getLong("start")==val.getLong("start")&&prev.getString("title").equals(val.getString("title"))
                    &&prev.getString("zone").equals(val.getString("zone")))continue;
                ContentValues cv=new ContentValues();
                cv.put(Events.TITLE,val.getString("title"));
                cv.put(Events.DTSTART,val.getLong("start"));
                cv.put(Events.DTEND,val.getLong("start")+3600000L);
                cv.put(Events.EVENT_TIMEZONE,zone.getId());
                cv.put(Events.CUSTOM_APP_PACKAGE,c.getPackageName());
                cv.put(Events.CUSTOM_APP_URI,"dale:"+key);
                long id=prev!=null?prev.getLong("id"):-1;
                if(id<0||resolver.update(ContentUris.withAppendedId(Events.CONTENT_URI,id),cv,
                    Events.CALENDAR_ID+"=? AND "+Events.CUSTOM_APP_URI+"=?",new String[]{val.getString("cal"),"dale:"+key})==0){
                    cv.put(Events.CALENDAR_ID,val.getLong("cal"));
                    Uri uri=resolver.insert(Events.CONTENT_URI,cv);
                    if(uri==null)return false;
                    id=ContentUris.parseId(uri);
                }
                old.put(key,val.put("id",id));
                prefs.edit().putString("links",old.toString()).commit();
            }
            return true;
        }catch(Exception e){Log.w("Dale","System calendar unavailable",e);return false;}
    }
}
