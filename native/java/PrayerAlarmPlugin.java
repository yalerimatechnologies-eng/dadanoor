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

  private android.hardware.SensorEventListener compass;
  private boolean compassWanted = false;

  private boolean startCompass() {
    stopCompass();
    android.hardware.SensorManager sm = (android.hardware.SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
    android.hardware.Sensor rot = sm.getDefaultSensor(android.hardware.Sensor.TYPE_ROTATION_VECTOR);
    android.hardware.Sensor mag = sm.getDefaultSensor(android.hardware.Sensor.TYPE_MAGNETIC_FIELD);
    if (rot == null || mag == null) return false;
    compass = new android.hardware.SensorEventListener() {
      int level = 3;
      long last = 0;
      final float[] m = new float[9], o = new float[3];
      @Override public void onSensorChanged(android.hardware.SensorEvent e) {
        if (e.sensor.getType() == android.hardware.Sensor.TYPE_MAGNETIC_FIELD) { level = e.accuracy; return; }
        long now = System.currentTimeMillis();
        if (now - last < 60) return;
        last = now;
        android.hardware.SensorManager.getRotationMatrixFromVector(m, e.values);
        android.hardware.SensorManager.getOrientation(m, o);
        JSObject r = new JSObject();
        r.put("heading", (Math.toDegrees(o[0]) + 360) % 360);
        r.put("level", level);
        r.put("accuracy", e.values.length > 4 && e.values[4] >= 0 ? Math.toDegrees(e.values[4]) : -1.0);
        r.put("tilt", Math.toDegrees(Math.acos(Math.max(-1, Math.min(1, m[8])))));
        notifyListeners("heading", r);
      }
      @Override public void onAccuracyChanged(android.hardware.Sensor s, int a) {
        if (s.getType() == android.hardware.Sensor.TYPE_MAGNETIC_FIELD) level = a;
      }
    };
    sm.registerListener(compass, rot, android.hardware.SensorManager.SENSOR_DELAY_GAME);
    sm.registerListener(compass, mag, android.hardware.SensorManager.SENSOR_DELAY_UI);
    return true;
  }

  private void stopCompass() {
    if (compass == null) return;
    ((android.hardware.SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE)).unregisterListener(compass);
    compass = null;
  }

  @PluginMethod
  public void buzz(PluginCall call) {
    android.os.Vibrator v = (android.os.Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
    if (v != null) v.vibrate(android.os.VibrationEffect.createWaveform(new long[] { 0, 250, 100, 250, 100, 400 }, -1));
    call.resolve();
  }

  @PluginMethod
  public void headingStart(PluginCall call) {
    compassWanted = startCompass();
    if (compassWanted) call.resolve(); else call.reject("no compass sensor");
  }

  @PluginMethod
  public void headingStop(PluginCall call) { compassWanted = false; stopCompass(); call.resolve(); }

  @Override
  protected void handleOnPause() { super.handleOnPause(); stopCompass(); }

  @Override
  protected void handleOnResume() { super.handleOnResume(); if (compassWanted) startCompass(); }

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
    boolean ok = false;
    if (m != null) {
      if (Build.VERSION.SDK_INT >= 30) ok = m.canAuthenticate(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG) == android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS;
      else ok = m.canAuthenticate() == android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS;
    }
    JSObject r = new JSObject();
    r.put("available", ok);
    call.resolve(r);
  }

  private javax.crypto.Cipher bioCipher(String alias, boolean enroll) throws Exception {
    java.security.KeyStore ks = java.security.KeyStore.getInstance("AndroidKeyStore");
    ks.load(null);
    if (enroll) {
      javax.crypto.KeyGenerator g = javax.crypto.KeyGenerator.getInstance("AES", "AndroidKeyStore");
      g.init(new android.security.keystore.KeyGenParameterSpec.Builder(alias, android.security.keystore.KeyProperties.PURPOSE_ENCRYPT)
        .setBlockModes(android.security.keystore.KeyProperties.BLOCK_MODE_GCM)
        .setEncryptionPaddings(android.security.keystore.KeyProperties.ENCRYPTION_PADDING_NONE)
        .setUserAuthenticationRequired(true)
        .setInvalidatedByBiometricEnrollment(true)
        .build());
      g.generateKey();
    }
    javax.crypto.SecretKey k = (javax.crypto.SecretKey) ks.getKey(alias, null);
    if (k == null) throw new IllegalStateException("not set up");
    javax.crypto.Cipher c = javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
    c.init(javax.crypto.Cipher.ENCRYPT_MODE, k);
    return c;
  }

  @PluginMethod
  public void bioAuth(final PluginCall call) {
    final String alias = "dn_bio_" + call.getString("id", "user");
    final boolean enroll = Boolean.TRUE.equals(call.getBoolean("enroll", false));
    final int max = call.getInt("tries", 3);
    getActivity().runOnUiThread(() -> {
      try {
        final javax.crypto.Cipher cipher = bioCipher(alias, enroll);
        final android.os.CancellationSignal stop = new android.os.CancellationSignal();
        final int[] bad = { 0 };
        java.util.concurrent.Executor ex = ContextCompat.getMainExecutor(getContext());
        android.hardware.biometrics.BiometricPrompt.Builder b = new android.hardware.biometrics.BiometricPrompt.Builder(getContext())
          .setTitle("Unlock DADA NOOR")
          .setNegativeButton("Use passcode", ex, (d, w) -> call.reject("cancelled"));
        if (Build.VERSION.SDK_INT >= 30) b.setAllowedAuthenticators(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG);
        b.build().authenticate(new android.hardware.biometrics.BiometricPrompt.CryptoObject(cipher), stop, ex, new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
          @Override public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult result) {
            try { result.getCryptoObject().getCipher().doFinal(new byte[] { 1 }); call.resolve(); }
            catch (Exception e) { call.reject("not verified"); }
          }
          @Override public void onAuthenticationFailed() { if (++bad[0] >= max) stop.cancel(); }
          @Override public void onAuthenticationError(int code, CharSequence msg) { call.reject(String.valueOf(msg)); }
        });
      } catch (android.security.keystore.KeyPermanentlyInvalidatedException e) { call.reject("CHANGED"); }
      catch (Exception e) { call.reject("fingerprint unavailable"); }
    });
  }

  @PluginMethod
  public void installUpdate(final PluginCall call) {
    final String address = call.getString("url", "");
    if (!address.startsWith("https://github.com/yalerimatechnologies-eng/dadanoor/releases/download/")) { call.reject("bad address"); return; }
    if (!getContext().getPackageManager().canRequestPackageInstalls()) {
      Intent allow = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
      allow.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      getContext().startActivity(allow);
      call.reject("PERMISSION");
      return;
    }
    new Thread(() -> {
      try {
        java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(address).openConnection();
        c.setConnectTimeout(20000);
        c.setReadTimeout(30000);
        if (c.getResponseCode() != 200) throw new Exception("server said " + c.getResponseCode());
        long total = c.getContentLength(), got = 0;
        int last = -1, n;
        java.io.File file = new java.io.File(getContext().getCacheDir(), "update.apk");
        try (java.io.InputStream in = c.getInputStream(); java.io.FileOutputStream out = new java.io.FileOutputStream(file)) {
          byte[] buffer = new byte[65536];
          while ((n = in.read(buffer)) > 0) {
            out.write(buffer, 0, n);
            got += n;
            int percent = total > 0 ? (int) (got * 100 / total) : 0;
            if (percent != last) { last = percent; JSObject p = new JSObject(); p.put("percent", percent); notifyListeners("updateProgress", p); }
          }
        }
        if (total > 0 && got != total) throw new Exception("download was cut off");
        Uri uri = androidx.core.content.FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
        Intent install = new Intent(Intent.ACTION_VIEW);
        install.setDataAndType(uri, "application/vnd.android.package-archive");
        install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(install);
        call.resolve();
      } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }).start();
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
