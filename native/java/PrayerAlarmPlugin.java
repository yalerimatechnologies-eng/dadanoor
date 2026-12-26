package com.yalerima.dadanoor;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "PrayerAlarm")
public class PrayerAlarmPlugin extends Plugin {

  @PluginMethod
  public void schedule(PluginCall call) {
    try {
      Context c = getContext();
      JSONArray old = Alarms.load(c);
      for (int i = 0; i < old.length(); i++) Alarms.cancel(c, old.getJSONObject(i));
      JSArray in = call.getArray("alarms");
      JSONArray keep = new JSONArray();
      long now = System.currentTimeMillis();
      if (in != null) {
        for (int i = 0; i < in.length() && keep.length() < 300; i++) {
          JSONObject o = in.getJSONObject(i);
          if (o.optLong("at") > now + 1000) { Alarms.set(c, o); keep.put(o); }
        }
      }
      Alarms.save(c, keep);
      Notes.channels(c);
      JSObject r = new JSObject();
      r.put("count", keep.length());
      call.resolve(r);
    } catch (Exception e) { call.reject("schedule failed: " + e.getMessage()); }
  }

  @PluginMethod
  public void cancelAll(PluginCall call) {
    try {
      Context c = getContext();
      JSONArray old = Alarms.load(c);
      for (int i = 0; i < old.length(); i++) Alarms.cancel(c, old.getJSONObject(i));
      Alarms.save(c, new JSONArray());
      call.resolve();
    } catch (Exception e) { call.reject("cancel failed"); }
  }

  @PluginMethod
  public void playNow(PluginCall call) {
    Intent s = new Intent(getContext(), AdhanService.class);
    s.putExtra("title", call.getString("title", "Prayer time"));
    s.putExtra("body", call.getString("body", ""));
    s.putExtra("sound", call.getString("sound", "makkah.mp3"));
    Double v = call.getDouble("vol", 1.0);
    s.putExtra("vol", (float) (v == null ? 1.0 : v));
    ContextCompat.startForegroundService(getContext(), s);
    call.resolve();
  }

  @PluginMethod
  public void stopAdhan(PluginCall call) {
    getContext().startService(new Intent(getContext(), AdhanService.class).setAction(AdhanService.STOP));
    call.resolve();
  }

  @PluginMethod
  public void status(PluginCall call) {
    Context c = getContext();
    JSObject r = new JSObject();
    r.put("sdk", Build.VERSION.SDK_INT);
    r.put("manufacturer", Build.MANUFACTURER);
    r.put("model", Build.MODEL);
    try { r.put("appVersion", c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName); } catch (Exception e) { }
    r.put("notifications", NotificationManagerCompat.from(c).areNotificationsEnabled());
    PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
    r.put("batteryUnrestricted", pm.isIgnoringBatteryOptimizations(c.getPackageName()));
    JSONArray a = Alarms.load(c);
    long next = 0, now = System.currentTimeMillis();
    for (int i = 0; i < a.length(); i++) {
      long at = a.optJSONObject(i).optLong("at");
      if (at > now && (next == 0 || at < next)) next = at;
    }
    r.put("scheduled", a.length());
    r.put("next", next);
    call.resolve(r);
  }

  @PluginMethod
  public void requestNotifications(PluginCall call) {
    if (Build.VERSION.SDK_INT >= 33 && getActivity() != null) {
      ActivityCompat.requestPermissions(getActivity(), new String[] { Manifest.permission.POST_NOTIFICATIONS }, 4711);
    }
    call.resolve();
  }

  @PluginMethod
  public void openBatterySettings(PluginCall call) {
    try { getActivity().startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception e) { }
    call.resolve();
  }

  @PluginMethod
  public void declination(PluginCall call) {
    Double lat = call.getDouble("lat"), lng = call.getDouble("lng");
    if (lat == null || lng == null) { call.reject("no position"); return; }
    android.hardware.GeomagneticField f = new android.hardware.GeomagneticField(lat.floatValue(), lng.floatValue(), 0f, System.currentTimeMillis());
    JSObject r = new JSObject();
    r.put("value", (double) f.getDeclination());
    call.resolve(r);
  }

  @PluginMethod
  public void bioStatus(PluginCall call) {
    android.hardware.biometrics.BiometricManager m = (android.hardware.biometrics.BiometricManager) getContext().getSystemService(Context.BIOMETRIC_SERVICE);
    JSObject r = new JSObject();
    r.put("available", m != null && m.canAuthenticate() == android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS);
    call.resolve(r);
  }

  @PluginMethod
  public void bioAuth(final PluginCall call) {
    getActivity().runOnUiThread(() -> {
      try {
        java.util.concurrent.Executor ex = ContextCompat.getMainExecutor(getContext());
        new android.hardware.biometrics.BiometricPrompt.Builder(getContext())
          .setTitle("Unlock DADA NOOR")
          .setNegativeButton("Use passcode", ex, (d, w) -> call.reject("cancelled"))
          .build()
          .authenticate(new android.os.CancellationSignal(), ex, new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
            @Override public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult result) { call.resolve(); }
            @Override public void onAuthenticationError(int code, CharSequence msg) { call.reject(String.valueOf(msg)); }
          });
      } catch (Exception e) { call.reject("fingerprint unavailable"); }
    });
  }

  @PluginMethod
  public void openAppSettings(PluginCall call) {
    try {
      Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
      getActivity().startActivity(i);
    } catch (Exception e) { }
    call.resolve();
  }
}
