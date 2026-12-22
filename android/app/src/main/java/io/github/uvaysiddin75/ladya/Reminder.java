package io.github.uvaysiddin75.ladya;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import java.util.Calendar;

/**
 * Напоминание раз в день около 18:00. Включается только самим игроком.
 * Не приходит, если сегодня уже играли, и умолкает после пяти напоминаний без ответа.
 */
public class Reminder extends BroadcastReceiver {
    private static final String CHANNEL = "daily";
    private static final int HOUR = 18, MAX_IGNORED = 5;

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("reminder", Context.MODE_PRIVATE);
    }

    static boolean allowed(Context c) {
        return Build.VERSION.SDK_INT < 33 || c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
    }

    static boolean isOn(Context c) {
        return prefs(c).getBoolean("on", false) && allowed(c);
    }

    static void set(Context c, boolean on) {
        prefs(c).edit().putBoolean("on", on).putInt("ignored", 0).apply();
        if (on) schedule(c); else c.getSystemService(AlarmManager.class).cancel(intent(c));
    }

    /** Игру открыли: сегодня напоминать не нужно. */
    static void opened(Context c) {
        prefs(c).edit().putLong("opened", System.currentTimeMillis()).putInt("ignored", 0).apply();
        c.getSystemService(NotificationManager.class).cancel(1);
        if (isOn(c)) schedule(c);
    }

    private static PendingIntent intent(Context c) {
        return PendingIntent.getBroadcast(c, 1, new Intent(c, Reminder.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void schedule(Context c) {
        c.getSystemService(AlarmManager.class).setWindow(AlarmManager.RTC, next(System.currentTimeMillis()), 30 * 60 * 1000L, intent(c));
    }

    static long next(long now) {
        Calendar t = Calendar.getInstance();
        t.setTimeInMillis(now);
        t.set(Calendar.HOUR_OF_DAY, HOUR);
        t.set(Calendar.MINUTE, 0);
        t.set(Calendar.SECOND, 0);
        t.set(Calendar.MILLISECOND, 0);
        if (t.getTimeInMillis() <= now) t.add(Calendar.DAY_OF_YEAR, 1);
        return t.getTimeInMillis();
    }

    private static boolean today(long at) {
        Calendar a = Calendar.getInstance(), b = Calendar.getInstance();
        a.setTimeInMillis(at);
        return a.get(Calendar.YEAR) == b.get(Calendar.YEAR) && a.get(Calendar.DAY_OF_YEAR) == b.get(Calendar.DAY_OF_YEAR);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (!isOn(c)) return;
        schedule(c);
        if (Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) return;
        int hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        if (hour < 10 || hour > 21) return;               // телефон спал и проснулся ночью: не будим
        SharedPreferences p = prefs(c);
        int ignored = p.getInt("ignored", 0);
        if (today(p.getLong("opened", 0)) || ignored >= MAX_IGNORED) return;
        p.edit().putInt("ignored", ignored + 1).apply();
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL, c.getString(R.string.reminders), NotificationManager.IMPORTANCE_LOW));
        PendingIntent open = PendingIntent.getActivity(c, 2, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        nm.notify(1, new Notification.Builder(c, CHANNEL)
                .setSmallIcon(R.drawable.rook_small)
                .setColor(c.getColor(R.color.coral))
                .setContentTitle(p.getString("title", c.getString(R.string.app_name)))
                .setContentText(p.getString("text", c.getString(R.string.reminder_text)))
                .setContentIntent(open).setAutoCancel(true).build());
    }
}
