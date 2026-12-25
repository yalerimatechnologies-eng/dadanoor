package com.yalerima.dadanoor;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(PrayerAlarmPlugin.class);
    super.onCreate(savedInstanceState);
    View root = findViewById(android.R.id.content);
    root.setBackgroundColor(Color.parseColor("#05050A"));
    ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
      Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
      Insets keys = insets.getInsets(WindowInsetsCompat.Type.ime());
      v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keys.bottom));
      return WindowInsetsCompat.CONSUMED;
    });
    WindowCompat.getInsetsController(getWindow(), root).setAppearanceLightStatusBars(false);
    WindowCompat.getInsetsController(getWindow(), root).setAppearanceLightNavigationBars(false);
  }
}
