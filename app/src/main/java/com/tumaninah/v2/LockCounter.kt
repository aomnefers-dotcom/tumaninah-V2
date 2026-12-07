package com.tumaninah.v2

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

/**
 * عدّاد شاشة القفل: إشعار ثابت فيه زر «+1» يسبّح منه المستخدم والموبايل مقفل.
 * يشارك ويدجت العداد وزر الشريط العلوي نفس العدد، ويُضاف إلى مجموع اليوم في التطبيق.
 */
object LockCounter {
    const val ID = 6200
    private const val CH = "counter_v1"
    const val ACTION_COUNT = "com.tumaninah.v2.LC_COUNT"
    const val ACTION_NEXT = "com.tumaninah.v2.LC_NEXT"

    private fun prefs(c: Context) = c.getSharedPreferences("lock_counter", Context.MODE_PRIVATE)
    fun enabled(c: Context) = prefs(c).getBoolean("on", false)

    fun set(c: Context, on: Boolean) {
        prefs(c).edit().putBoolean("on", on).apply()
        if (on) show(c) else NotificationManagerCompat.from(c).cancel(ID)
    }

    private fun channel(c: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = c.getSystemService(NotificationManager::class.java) ?: return
        val ch = NotificationChannel(CH, "عدّاد شاشة القفل", NotificationManager.IMPORTANCE_DEFAULT).apply {
            description = "زر التسبيح الظاهر على شاشة القفل"
            setSound(null, null)
            enableVibration(false)
            setShowBadge(false)
            lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
        }
        nm.createNotificationChannel(ch)
    }

    private fun action(c: Context, act: String, req: Int): PendingIntent =
        PendingIntent.getBroadcast(c, req, Intent(c, LockCounterReceiver::class.java).setAction(act),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    fun show(c: Context) {
        if (!enabled(c)) return
        try {
            channel(c)
            val (name, n) = CounterWidget.Shared.current(c)
            val round = if (n == 0) 0 else ((n - 1) % CounterWidget.ROUND) + 1
            val b = NotificationCompat.Builder(c, CH)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle("$name • $n")
                .setContentText("الجولة: $round من ${CounterWidget.ROUND}")
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setSilent(true)
                .setShowWhen(false)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setColor(Palette.color(ConfigStore.load(c).palette))
                .setContentIntent(Notifier.openApp(c, "tasbih", 6201))
                .addAction(0, "$name +1", action(c, ACTION_COUNT, 6202))
                .addAction(0, "ذكر آخر", action(c, ACTION_NEXT, 6203))
            NotificationManagerCompat.from(c).notify(ID, b.build())
        } catch (_: SecurityException) {
        } catch (_: Exception) {}
    }
}

class LockCounterReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            LockCounter.ACTION_COUNT -> CounterWidget.Shared.countOnce(context)
            LockCounter.ACTION_NEXT -> CounterWidget.Shared.nextDhikr(context)
        }
        LockCounter.show(context)
        TasbihTile.refresh(context)
    }
}
