package com.yalerima.dadanoor;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import org.json.JSONArray;
import org.json.JSONObject;

public class Alarms {
  static final String PREF = "dn_alarms";

  static PendingIntent pi(Context c, JSONObject o) throws Exception {
    Intent i = new Intent(c, AlarmReceiver.class).setAction("com.yalerima.dadanoor.ALARM");
    i.putExtra("id", o.getInt("id"));
    i.putExtra("title", o.optString("title"));
    i.putExtra("body", o.optString("body"));
    i.putExtra("adhan", o.optBoolean("adhan"));
    i.putExtra("sound", o.optString("sound", "makkah.mp3"));
    i.putExtra("vol", (float) o.optDouble("vol", 1.0));
    return PendingIntent.getBroadcast(c, o.getInt("id"), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  static void set(Context c, JSONObject o) {
    try {
      AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
      PendingIntent show = PendingIntent.getActivity(c, 0, c.getPackageManager().getLaunchIntentForPackage(c.getPackageName()),
        PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
      am.setAlarmClock(new AlarmManager.AlarmClockInfo(o.getLong("at"), show), pi(c, o));
    } catch (Exception e) { }
  }

  static void cancel(Context c, JSONObject o) {
    try { ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).cancel(pi(c, o)); } catch (Exception e) { }
  }

  static JSONArray load(Context c) {
    try { return new JSONArray(c.getSharedPreferences(PREF, 0).getString("list", "[]")); } catch (Exception e) { return new JSONArray(); }
  }

  static void save(Context c, JSONArray a) { c.getSharedPreferences(PREF, 0).edit().putString("list", a.toString()).apply(); }

  static void remove(Context c, int id) {
    JSONArray a = load(c), k = new JSONArray();
    for (int i = 0; i < a.length(); i++) { JSONObject o = a.optJSONObject(i); if (o != null && o.optInt("id") != id) k.put(o); }
    save(c, k);
  }

  static void restore(Context c) {
    JSONArray a = load(c), keep = new JSONArray();
    long now = System.currentTimeMillis();
    for (int i = 0; i < a.length(); i++) {
      JSONObject o = a.optJSONObject(i);
      if (o == null) continue;
      long at = o.optLong("at");
      if (at > now) { set(c, o); keep.put(o); }
      else if (o.optBoolean("adhan") && now - at < 30 * 60000L) {
        Notes.reminder(c, 7002 + (o.optInt("id") % 500), "Missed: " + o.optString("title"), "This prayer time passed while the phone was off or the alarm was blocked.");
      }
    }
    save(c, keep);
  }
}
