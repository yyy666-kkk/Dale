package cn.dale.days;

import android.app.*;
import android.content.*;
import android.media.*;
import android.net.Uri;
import android.os.*;
import android.util.Log;

public class Ringer extends Service {
    static volatile boolean active;
    private Ringtone sound;
    private final Handler end = new Handler(Looper.getMainLooper());
    @Override public IBinder onBind(Intent intent){return null;}
    @Override public int onStartCommand(Intent intent,int flags,int id){
        PendingIntent stop=AlarmReceiver.operation(this,AlarmReceiver.STOP);
        Notification n=new Notification.Builder(this,"ring").setSmallIcon(R.drawable.notice)
            .setContentTitle(intent.getStringExtra("text")).setContentText("Dale 正在响铃 · 点此打开")
            .setOngoing(true).setCategory(Notification.CATEGORY_ALARM)
            .setContentIntent(AlarmReceiver.open(this)).setDeleteIntent(stop)
            .setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
            .addAction(new Notification.Action.Builder((android.graphics.drawable.Icon)null,"停止响铃",stop).build()).build();
        startForeground(42,n);
        active=true;
        end.removeCallbacksAndMessages(null);
        end.postDelayed(()->stopSelf(),60000);
        try {
            if(sound!=null)sound.stop();
            Uri uri=RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            sound=RingtoneManager.getRingtone(this,uri);
            if(sound==null)throw new IllegalStateException();
            sound.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            sound.setLooping(true);
            sound.play();
        }catch(Exception e){Log.w("Dale","Alarm sound unavailable",e);stopSelf();}
        return START_NOT_STICKY;
    }
    @Override public void onDestroy(){
        active=false;end.removeCallbacksAndMessages(null);
        if(sound!=null)sound.stop();
        stopForeground(STOP_FOREGROUND_REMOVE);super.onDestroy();
    }
}
