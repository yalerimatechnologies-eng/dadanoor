package com.yalerima.dadanoor;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.BitmapFactory;
import android.os.Build;
import androidx.core.app.NotificationCompat;

public class Notes {
  public static final String CH_ADHAN = "adhan_v1";
  public static final String CH_REM = "reminders_v1";

  public static void channels(Context c) {
    if (Build.VERSION.SDK_INT < 26) return;
    NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    NotificationChannel a = new NotificationChannel(CH_ADHAN, "Prayer time (Adhan)", NotificationManager.IMPORTANCE_HIGH);
    a.setDescription("Shown while the Adhan plays. The app plays the Adhan audio itself.");
    a.setSound(null, null);
    nm.createNotificationChannel(a);
    NotificationChannel r = new NotificationChannel(CH_REM, "Worship reminders", NotificationManager.IMPORTANCE_HIGH);
    r.setDescription("Before-prayer, adhkar, Quran and custom reminders.");
    nm.createNotificationChannel(r);
  }

  static PendingIntent open(Context c) {
    Intent i = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
    return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
  }

  static NotificationCompat.Builder base(Context c, String ch, String title, String body) {
    return new NotificationCompat.Builder(c, ch)
      .setSmallIcon(R.drawable.ic_stat)
      .setLargeIcon(BitmapFactory.decodeResource(c.getResources(), R.mipmap.ic_launcher))
      .setContentTitle(title).setContentText(body)
      .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
      .setColor(0xFFFF1744).setContentIntent(open(c))
      .setCategory(NotificationCompat.CATEGORY_REMINDER)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setAutoCancel(true).setShowWhen(true).setWhen(System.currentTimeMillis());
  }

  public static Notification adhan(Context c, String title, String body) {
    PendingIntent stop = PendingIntent.getService(c, 1, new Intent(c, AdhanService.class).setAction(AdhanService.STOP),
      PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    return base(c, CH_ADHAN, title, body).setOngoing(true).setAutoCancel(false)
      .setCategory(NotificationCompat.CATEGORY_ALARM).addAction(R.drawable.ic_stat, "Stop Adhan", stop).build();
  }

  public static Notification done(Context c, String title, String body) {
    return base(c, CH_ADHAN, title, body).setOngoing(false).build();
  }

  public static void post(Context c, int id, Notification n) {
    try { ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(id, n); } catch (Exception e) { }
  }

  public static void reminder(Context c, int id, String title, String body) {
    channels(c);
    post(c, id, base(c, CH_REM, title, body).build());
  }
}
