package cn.dale.days;

import android.app.*;
import android.content.*;
import android.provider.Settings;
import android.util.Log;
import java.time.*;
import java.util.*;
import org.json.*;

public class AlarmReceiver extends BroadcastReceiver {
    static final String REMIND = "cn.dale.days.DUE", TEST = "cn.dale.days.TEST", STOP = "cn.dale.days.STOP";
    static final int FLAGS = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("dale", Context.MODE_PRIVATE);
    }
    static boolean exact(Context c) {
        return c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }
    static void channels(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        NotificationChannel channel = new NotificationChannel("ring","当天响铃",NotificationManager.IMPORTANCE_HIGH);
        channel.setSound(null,null);
        nm.createNotificationChannel(channel);
        nm.createNotificationChannel(new NotificationChannel("days","日程通知",NotificationManager.IMPORTANCE_HIGH));
    }
    static PendingIntent operation(Context c, String action) {
        return PendingIntent.getBroadcast(c, 0, new Intent(c, AlarmReceiver.class).setAction(action), FLAGS);
    }
    static PendingIntent open(Context c) {
        return PendingIntent.getActivity(c,0,new Intent(c, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP),FLAGS);
    }
    static void arm(Context c, long when, String action) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent op = operation(c,action);
        if (when == Long.MAX_VALUE) { am.cancel(op); return; }
        if (exact(c)) {
            try {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,when,op);
                return;
            } catch (SecurityException ignored) {}
        }
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,when,op);
    }
    private static Schedule next(Context c, long after) throws JSONException {
        Schedule slot = new Schedule();
        JSONArray plans = new JSONArray(prefs(c).getString("plan","[]"));
        ZoneId zone = ZoneId.systemDefault();
        for (int i=0; i<plans.length(); i++) {
            JSONObject p = plans.getJSONObject(i);
            JSONArray days=p.getJSONArray("dates"), offsets=p.getJSONArray("offsets"), done=p.getJSONArray("done");
            ArrayList<String> dates = new ArrayList<>();
            Set<String> checked = new HashSet<>();
            for(int j=0;j<days.length();j++) dates.add(days.getString(j));
            for(int j=0;j<done.length();j++) checked.add(done.getString(j));
            for(int j=0;j<offsets.length();j++)
                slot.add(p.getString("title"),dates,p.getString("time"),checked,offsets.getInt(j),
                         p.optBoolean("ring"),after,zone);
        }
        return slot;
    }
    // Use one system alarm. Simultaneous reminders are delivered as a single batch.
    static synchronized void update(Context c, boolean deliver) {
        try {
            long now=System.currentTimeMillis(), due=prefs(c).getLong("due",Long.MAX_VALUE);
            if (deliver && due<=now && due>=now-3600000L) {
                Schedule batch=next(c,due-1);
                if (batch.when==due) alert(c,batch);
            }
            Schedule slot=next(c,now);
            prefs(c).edit().putLong("due",slot.when).apply();
            arm(c,slot.when,REMIND);
        } catch (Exception e) {Log.e("Dale","Could not schedule reminders",e);}
    }
    static void alert(Context c, Schedule batch) {
        channels(c);
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        if(!manager.areNotificationsEnabled()) return;
        if (!batch.ringing.isEmpty() && exact(c) &&
            manager.getNotificationChannel("ring").getImportance()!=NotificationManager.IMPORTANCE_NONE) {
            try {
                c.startForegroundService(new Intent(c,Ringer.class)
                    .putExtra("text",String.join("、",batch.ringing)));
            } catch (RuntimeException e) {Log.w("Dale","Ringing unavailable",e);}
        }
        for(String line:batch.messages) {
            Notification n = new Notification.Builder(c,"days").setSmallIcon(R.drawable.notice)
                .setContentTitle("Dale · 日程提醒").setContentText(line).setContentIntent(open(c))
                .setCategory(Notification.CATEGORY_REMINDER).setAutoCancel(true).build();
            manager.notify(line.hashCode(),n);
        }
    }
    @Override public void onReceive(Context c, Intent intent) {
        String a=intent.getAction();
        if (STOP.equals(a)) { c.stopService(new Intent(c,Ringer.class)); return; }
        if (TEST.equals(a)) {
            Schedule slot=new Schedule();
            slot.ringing.add("测试提醒"); slot.messages.add("Dale 测试提醒已送达");
            alert(c,slot); return;
        }
        update(c, REMIND.equals(a));
    }
}
