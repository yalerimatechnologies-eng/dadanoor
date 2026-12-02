package com.yalerima.dadanoor;

import android.app.Notification;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

public class AdhanService extends Service {
  public static final String STOP = "com.yalerima.dadanoor.STOP";
  static final int NID = 7001;
  MediaPlayer mp;
  AudioManager am;
  AudioFocusRequest focus;
  String title = "Prayer time", body = "";

  static String nz(String s, String d) { return (s == null || s.isEmpty()) ? d : s; }

  @Override public IBinder onBind(Intent i) { return null; }

  @Override
  public int onStartCommand(Intent i, int flags, int startId) {
    if (i != null && STOP.equals(i.getAction())) { end(true); return START_NOT_STICKY; }
    if (i == null) { stopSelf(); return START_NOT_STICKY; }
    title = nz(i.getStringExtra("title"), "Prayer time");
    body = nz(i.getStringExtra("body"), "");
    Notes.channels(this);
    Notification n = Notes.adhan(this, title, body);
    try {
      if (Build.VERSION.SDK_INT >= 29) startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
      else startForeground(NID, n);
    } catch (Exception e) {
      Notes.reminder(this, NID, title, body);
      stopSelf();
      return START_NOT_STICKY;
    }
    release();
    play(nz(i.getStringExtra("sound"), "makkah.mp3"), i.getFloatExtra("vol", 1f));
    return START_NOT_STICKY;
  }

  void play(String sound, float vol) {
    try {
      if (!sound.matches("[a-z0-9_]+\\.mp3")) sound = "makkah.mp3";
      File f = new File(getCacheDir(), sound);
      if (!f.exists() || f.length() == 0) {
        try (InputStream in = getAssets().open("public/public/audio/" + sound); OutputStream out = new FileOutputStream(f)) {
          byte[] b = new byte[16384]; int k;
          while ((k = in.read(b)) > 0) out.write(b, 0, k);
        }
      }
      am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
      AudioAttributes at = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build();
      focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(at).build();
      am.requestAudioFocus(focus);
      mp = new MediaPlayer();
      mp.setAudioAttributes(at);
      mp.setDataSource(f.getAbsolutePath());
      float v = Math.max(0.1f, Math.min(1f, vol));
      mp.setVolume(v, v);
      mp.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
      mp.setOnCompletionListener(m -> end(false));
      mp.setOnErrorListener((m, a, b) -> { end(false); return true; });
      mp.prepare();
      mp.start();
    } catch (Exception e) { end(false); }
  }

  void release() {
    try {
      if (mp != null) { mp.release(); mp = null; }
      if (am != null && focus != null) am.abandonAudioFocusRequest(focus);
    } catch (Exception e) { }
  }

  void end(boolean removed) {
    release();
    if (removed) stopForeground(Service.STOP_FOREGROUND_REMOVE);
    else { stopForeground(Service.STOP_FOREGROUND_DETACH); Notes.post(this, NID, Notes.done(this, title, body)); }
    stopSelf();
  }

  @Override public void onDestroy() { release(); super.onDestroy(); }
}
