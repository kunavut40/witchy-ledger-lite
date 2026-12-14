package app.witchyledger.lite;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;

public class AlarmReceiver extends BroadcastReceiver {
  public static final String ACTION_FIRE = "app.witchyledger.lite.ALARM_FIRE";
  public static final String ACTION_STOP = "app.witchyledger.lite.ALARM_STOP";
  private static final String CHANNEL_ID = "witchy_task_alarm_v1";
  private static Ringtone activeRingtone;
  private static final Handler stopHandler = new Handler(Looper.getMainLooper());
  private static final Runnable autoStopTask = AlarmReceiver::stopCurrentAlarm;

  public static synchronized void stopCurrentAlarm() {
    stopHandler.removeCallbacks(autoStopTask);
    if (activeRingtone != null) {
      try {
        if (activeRingtone.isPlaying()) activeRingtone.stop();
      } catch (Exception ignored) {
      }
      activeRingtone = null;
    }
  }

  @Override
  public void onReceive(Context context, Intent intent) {
    if (intent == null) return;
    int notifId = intent.getIntExtra("notifId", 1001);
    NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);

    if (ACTION_STOP.equals(intent.getAction())) {
      stopCurrentAlarm();
      if (nm != null) nm.cancel(notifId);
      return;
    }

    String title = intent.getStringExtra("title");
    String body = intent.getStringExtra("body");
    if (title == null || title.isEmpty()) title = "แจ้งเตือนตารางงาน";
    if (body == null) body = "";

    Uri alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
    if (alarmUri == null) alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);

    AudioAttributes attrs = new AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build();

    if (nm != null) {
      NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "แจ้งเตือนตารางงาน (เสียงปลุก)", NotificationManager.IMPORTANCE_HIGH);
      ch.setDescription("แจ้งเตือนก่อนถึงเวลานัดหมายพร้อมเสียงปลุก");
      ch.setSound(alarmUri, attrs);
      ch.enableVibration(true);
      ch.setBypassDnd(true);
      nm.createNotificationChannel(ch);
    }

    // Play alarm ringtone + vibrate
    try {
      stopCurrentAlarm();
      Ringtone rt = RingtoneManager.getRingtone(context, alarmUri);
      if (rt != null) {
        rt.setAudioAttributes(attrs);
        rt.play();
        activeRingtone = rt;
        stopHandler.postDelayed(autoStopTask, 25000);
      }
    } catch (Exception ignored) {
    }

    try {
      Vibrator vib = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
      if (vib != null && vib.hasVibrator()) {
        vib.vibrate(VibrationEffect.createWaveform(new long[]{0, 450, 250, 450, 250, 450}, -1));
      }
    } catch (Exception ignored) {
    }

    Intent openIntent = new Intent(context, MainActivity.class);
    openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    openIntent.putExtra("stopAlarm", true);
    PendingIntent openPi = PendingIntent.getActivity(context, notifId, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

    Intent stopIntent = new Intent(context, AlarmReceiver.class);
    stopIntent.setAction(ACTION_STOP);
    stopIntent.putExtra("notifId", notifId);
    PendingIntent stopPi = PendingIntent.getBroadcast(context, notifId + 50000, stopIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

    if (nm != null) {
      Notification.Builder nb = new Notification.Builder(context, CHANNEL_ID)
          .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
          .setContentTitle("⏰ " + title)
          .setContentText(body)
          .setStyle(new Notification.BigTextStyle().bigText(body))
          .setCategory(Notification.CATEGORY_ALARM)
          .setAutoCancel(true)
          .setContentIntent(openPi)
          .addAction(new Notification.Action.Builder(null, "ปิดเสียงปลุก", stopPi).build());
      nm.notify(notifId, nb.build());
    }
  }
}
