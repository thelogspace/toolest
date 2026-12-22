package xyz.logspace.toolest;

import android.app.Activity;
import android.content.Intent;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.net.Uri;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.io.*;

@CapacitorPlugin(name="Toolest", permissions={
    @Permission(alias="light", strings={android.Manifest.permission.CAMERA})
})
public class ToolestPlugin extends Plugin {
    private String lit;
    private PluginCall waiting;
    private boolean inactive;

    @PluginMethod public void tap(PluginCall call) {
        int strength = Math.max(0, Math.min(24, call.getInt("strength", 0)));
        Vibrator motor = getContext().getSystemService(Vibrator.class);
        if (strength > 0 && motor != null && motor.hasVibrator() &&
            Settings.System.getInt(getContext().getContentResolver(), Settings.System.HAPTIC_FEEDBACK_ENABLED, 1) != 0) {
            int duration = 5 + strength / 2;
            if (Build.VERSION.SDK_INT >= 26 && motor.hasAmplitudeControl()) {
                motor.vibrate(VibrationEffect.createOneShot(duration, 24 + strength * 3));
            } else {
                // Fixed-amplitude motors need a shorter pulse.
                motor.vibrate(3 + strength / 3);
            }
        }
        call.resolve();
    }

    private CameraManager manager() { return getContext().getSystemService(CameraManager.class); }
    private synchronized void off() throws Exception {
        if (waiting != null) {
            waiting.resolve(new JSObject().put("enabled",false));
            waiting = null;
        }
        if (lit != null) manager().setTorchMode(lit,false);
        lit = null;
    }
    @Override protected synchronized void handleOnStop() {
        inactive = true;
        try { off(); } catch (Exception ignored) {}
    }
    @Override protected synchronized void handleOnResume() { inactive = false; }
    @PermissionCallback private synchronized void permitted(PluginCall call) {
        if (waiting != call) return;
        waiting = null;
        if (getPermissionState("light") == PermissionState.GRANTED) torch(call);
        else call.reject("Fener izni verilmedi","DENIED");
    }
    @PluginMethod public synchronized void torch(PluginCall call) {
        try {
            if (!call.getBoolean("enabled",false) || inactive) off();
            else {
                String id = null;
                for (String candidate : manager().getCameraIdList()) {
                    CameraCharacteristics info = manager().getCameraCharacteristics(candidate);
                    if (Boolean.TRUE.equals(info.get(CameraCharacteristics.FLASH_INFO_AVAILABLE))) {
                        id = candidate;
                        if (Integer.valueOf(CameraCharacteristics.LENS_FACING_BACK).equals(info.get(CameraCharacteristics.LENS_FACING))) break;
                    }
                }
                if (id == null) { call.reject("Bu cihazda flaş yok","UNAVAILABLE"); return; }
                if (getPermissionState("light") != PermissionState.GRANTED) {
                    if (waiting != null) { call.reject("İzin bekleniyor"); return; }
                    waiting = call;
                    requestPermissionForAlias("light",call,"permitted");
                    return;
                }
                manager().setTorchMode(id,true);
                lit = id;
            }
            call.resolve(new JSObject().put("enabled",lit != null));
        } catch (Exception e) { call.reject("Fener kullanılamıyor","BUSY",e); }
    }
    @PluginMethod public void settings(PluginCall call) {
        getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            Uri.parse("package:"+getContext().getPackageName())));
        call.resolve();
    }
    @PluginMethod public void save(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("mime","application/octet-stream"))
            .putExtra(Intent.EXTRA_TITLE,call.getString("name"));
        startActivityForResult(call,intent,"onSave");
    }
    @ActivityCallback private void onSave(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode()!=Activity.RESULT_OK || result.getData()==null) {
            call.resolve(new JSObject().put("status","cancelled")); return;
        }
        new Thread(()->{
            try {
                File source = new File(Uri.parse(call.getString("uri")).getPath()).getCanonicalFile();
                File dir = new File(getContext().getCacheDir(),"exports");
                if (!source.getPath().startsWith(dir.getCanonicalPath()+File.separator)) throw new IOException();
                try (InputStream in = new FileInputStream(source);
                     OutputStream out = getContext().getContentResolver().openOutputStream(result.getData().getData())) {
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n=in.read(buf))!=-1) out.write(buf,0,n);
                }
                call.resolve(new JSObject().put("status","downloaded"));
            } catch (Exception e) { call.reject("Kaydedilemedi",e); }
        }).start();
    }
}
