package cn.dale.days;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;
import org.json.*;

public class MainActivity extends Activity {
    static final int PHOTO=1, EXPORT=2, IMPORT=3;
    static final ExecutorService io=Executors.newSingleThreadExecutor();
    private WebView web;
    private ValueCallback<Uri[]> photo;
    private boolean ready;
    private SharedPreferences prefs;
    private void js(String code){
        runOnUiThread(()->{if(ready&&!isDestroyed())web.evaluateJavascript(code,null);});
    }
    private void message(String s){
        runOnUiThread(()->Toast.makeText(this,s,Toast.LENGTH_LONG).show());
    }
    private void sync(){
        io.execute(()->{
            if(!CalendarSync.reconcile(this))message("已保存本地数据，系统日历未更新。请检查日历权限及所选日历。");
        });
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        prefs=AlarmReceiver.prefs(this);
        AlarmReceiver.channels(this);
        web=new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setVerticalScrollBarEnabled(false);
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setAlgorithmicDarkeningAllowed(false);
        settings.setTextZoom(Math.round(100*getResources().getConfiguration().fontScale));
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){return true;}
            @Override public void onPageFinished(WebView v,String url){
                ready=true;
                if(Ringer.active)js("stopAlert()");
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> callback,FileChooserParams params){
                if(photo!=null)photo.onReceiveValue(null);
                photo=callback;
                try{startActivityForResult(new Intent(android.provider.MediaStore.ACTION_PICK_IMAGES).setType("image/*"),PHOTO);}
                catch(ActivityNotFoundException e){
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE),PHOTO);
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(),"Dale");
        android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
        frame.addView(web);
        frame.setOnApplyWindowInsetsListener((v,insets)->{
            Insets pad=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            v.setPadding(pad.left,pad.top,pad.right,pad.bottom);
            return WindowInsets.CONSUMED;
        });
        setContentView(frame);
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,()->js("back()"));
        web.loadUrl("file:///android_asset/index.html");
    }
    @Override protected void onResume(){
        super.onResume();
        AlarmReceiver.update(this,true);
        sync();js("refresh()");
        if(Ringer.active)js("stopAlert()");
    }
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);
        if(Ringer.active)js("stopAlert()");
    }
    @Override public void onConfigurationChanged(Configuration config){
        super.onConfigurationChanged(config);js("refresh()");
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] results){
        super.onRequestPermissionsResult(code,names,results);
        js("refresh()");
    }
    @Override protected void onDestroy(){
        ready=false;web.destroy();super.onDestroy();
    }
    public final class Bridge {
        @JavascriptInterface public String load(){return prefs.getString("data","");}
        @JavascriptInterface public boolean store(String data,String plan){
            SharedPreferences.Editor e=prefs.edit().putString("data",data);
            if(!plan.isEmpty())e.putString("plan",plan);
            if(!e.commit())return false;
            if(!plan.isEmpty()){AlarmReceiver.update(MainActivity.this,false);sync();}
            return true;
        }
        @JavascriptInterface public String status(){
            boolean dark=(getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
            boolean notifications=getSystemService(NotificationManager.class).areNotificationsEnabled();
            boolean reduced=!android.animation.ValueAnimator.areAnimatorsEnabled();
            return "{\"dark\":"+dark+",\"reducedMotion\":"+reduced+",\"notifications\":"+notifications+",\"calendar\":"+CalendarSync.allowed(MainActivity.this)
                +",\"exact\":"+AlarmReceiver.exact(MainActivity.this)+"}";
        }
        @JavascriptInterface public String calendars(){return CalendarSync.choices(MainActivity.this);}
        @JavascriptInterface public void appearance(boolean dark){
            runOnUiThread(()->{
                Window w=getWindow();
                w.getDecorView().setBackgroundColor(Color.parseColor(dark?"#08080a":"#f6f6f8"));
                int type=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                w.getInsetsController().setSystemBarsAppearance(dark?0:type,type);
            });
        }
        @JavascriptInterface public void background(){runOnUiThread(()->moveTaskToBack(true));}
        @JavascriptInterface public void permission(String kind){
            runOnUiThread(()->{
                try{
                    Uri uri=Uri.parse("package:"+getPackageName());
                    if(kind.equals("notifications")){
                        if(!prefs.getBoolean("asked",false)&&!getSystemService(NotificationManager.class).areNotificationsEnabled()){
                            prefs.edit().putBoolean("asked",true).apply();
                            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},11);
                        }else startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));
                    }else if(kind.equals("calendar")){
                        if(!CalendarSync.allowed(MainActivity.this)&&(!prefs.getBoolean("askedCal",false)||shouldShowRequestPermissionRationale(Manifest.permission.WRITE_CALENDAR))){
                            prefs.edit().putBoolean("askedCal",true).apply();
                            requestPermissions(new String[]{Manifest.permission.READ_CALENDAR,Manifest.permission.WRITE_CALENDAR},12);
                        }else startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,uri));
                    }else if(kind.equals("exact"))startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,uri));
                }catch(ActivityNotFoundException e){message("请在系统设置中打开 Dale 的应用权限");}
            });
        }
        @JavascriptInterface public boolean ringing(){return Ringer.active;}
        @JavascriptInterface public void test(){
            AlarmReceiver.arm(MainActivity.this,System.currentTimeMillis()+10000,AlarmReceiver.TEST);
        }
        @JavascriptInterface public void silence(){stopService(new Intent(MainActivity.this,Ringer.class));}
        @JavascriptInterface public void file(String kind){
            runOnUiThread(()->{
                boolean out=kind.equals("backup");
                Intent intent=new Intent(out?Intent.ACTION_CREATE_DOCUMENT:Intent.ACTION_OPEN_DOCUMENT);
                intent.setType(out?"application/json":"*/*").addCategory(Intent.CATEGORY_OPENABLE);
                if(out)intent.putExtra(Intent.EXTRA_TITLE,"Dale-"+java.time.LocalDate.now()+".json");
                try{startActivityForResult(intent,out?EXPORT:IMPORT);}
                catch(ActivityNotFoundException e){message("没有可用的文件选择器");}
            });
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
        if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
        if(code==PHOTO){
            if(photo!=null)photo.onReceiveValue(uri==null?null:new Uri[]{uri});
            photo=null;return;
        }
        if(uri==null)return;
        final Uri chosen=uri;
        io.execute(()->{
            try{
                if(code==EXPORT){
                    try(OutputStream out=getContentResolver().openOutputStream(chosen,"wt")){
                        String raw=prefs.getString("data","");
                        if(raw.isEmpty())js("toast('暂无数据可备份')");
                        else{out.write(raw.getBytes(StandardCharsets.UTF_8));message("备份已导出");}
                    }
                }else if(code==IMPORT){
                    try(InputStream in=getContentResolver().openInputStream(chosen)){
                        ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                        byte[] b=new byte[8192];int n;
                        while((n=in.read(b))!=-1){
                            if(bytes.size()+n>16777216)throw new IOException("file too large");
                            bytes.write(b,0,n);
                        }
                        js("importData("+JSONObject.quote(bytes.toString("UTF-8"))+")");
                    }
                }
            }catch(Exception e){message("文件操作失败，请检查文件及可用空间。备份导入上限 16 MB。");}
        });
    }
}
