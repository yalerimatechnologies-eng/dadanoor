package com.yalerima.dadanoor;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import androidx.core.content.ContextCompat;

public class AlarmReceiver extends BroadcastReceiver {
  @Override
  public void onReceive(Context c, Intent i) {
    Alarms.remove(c, i.getIntExtra("id", 0));
    if (i.getBooleanExtra("adhan", false)) {
      Intent s = new Intent(c, AdhanService.class);
      s.putExtras(i);
      try { ContextCompat.startForegroundService(c, s); }
      catch (Exception e) { Notes.reminder(c, i.getIntExtra("id", 0), i.getStringExtra("title"), i.getStringExtra("body")); }
    } else {
      Notes.reminder(c, i.getIntExtra("id", 0), i.getStringExtra("title"), i.getStringExtra("body"));
    }
  }
}
