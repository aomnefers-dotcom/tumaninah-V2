package com.tumaninah.v2

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

/**
 * بطاقة أوقات الصلاة الثابتة: نفس البطاقة الخضراء بالرئيسية، تبقى بالإشعارات وشاشة القفل.
 * تتحدّث عند كل صلاة (منبّه ACTION_TICK) وعند فتح التطبيق وتغيير الإعدادات.
 */
object OngoingCard {
    const val CHANNEL = "ongoing_times_v2"
    const val ID = 4000

    private val IDS_CELL = intArrayOf(R.id.c0, R.id.c1, R.id.c2, R.id.c3, R.id.c4, R.id.c5)
    private val IDS_NAME = intArrayOf(R.id.cn0, R.id.cn1, R.id.cn2, R.id.cn3, R.id.cn4, R.id.cn5)
    private val IDS_TIME = intArrayOf(R.id.ct0, R.id.ct1, R.id.ct2, R.id.ct3, R.id.ct4, R.id.ct5)

    private fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = context.getSystemService(NotificationManager::class.java) ?: return
        val ch = NotificationChannel(CHANNEL, "بطاقة أوقات الصلاة", NotificationManager.IMPORTANCE_DEFAULT).apply {
            description = "بطاقة ثابتة بالإشعارات وشاشة القفل فيها الصلاة القادمة والأوقات"
            setSound(null, null)
            enableVibration(false)
            setShowBadge(false)
            lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
        }
        nm.createNotificationChannel(ch)
    }

    private fun short12(minuteOfDay: Int): String = PrayerTimes.format12(minuteOfDay).substringBefore(" ")

    fun cancel(context: Context) {
        try { NotificationManagerCompat.from(context).cancel(ID) } catch (_: Exception) {}
    }

    fun update(context: Context) {
        val cfg = ConfigStore.load(context)
        if (!cfg.persistentNotif) { cancel(context); return }
        if (!Notifier.canPost(context)) return
        ensureChannel(context)

        val now = System.currentTimeMillis()
        val next = PrayerTimes.next(context, cfg, now) ?: return
        val dayCal = Calendar.getInstance().apply { timeInMillis = next.atMillis }
        val mins = PrayerTimes.dayMinutes(context, dayCal, cfg)
        val nextIdx = PrayerTimes.KEYS.indexOf(next.key)
        val isTomorrow = Calendar.getInstance().apply { timeInMillis = now }.get(Calendar.DAY_OF_YEAR) !=
            dayCal.get(Calendar.DAY_OF_YEAR)
        val timeText = PrayerTimes.format12(next.minuteOfDay) + if (isTomorrow) " (غداً)" else ""
        val base = SystemClock.elapsedRealtime() + (next.atMillis - now)

        val bg = Palette.cardBg(cfg.palette)
        val small = RemoteViews(context.packageName, R.layout.notif_small).apply {
            setInt(R.id.n_root, "setBackgroundResource", bg)
            setTextViewText(R.id.n_name, next.name)
            setTextViewText(R.id.n_time, timeText)
            setChronometer(R.id.n_count, base, null, true)
            setChronometerCountDown(R.id.n_count, true)
        }

        val todayCal = Calendar.getInstance().apply { timeInMillis = now }
        val dateText = DayText.weekday(todayCal) + " • " + DayText.hijri(todayCal, cfg.hijriOffset) + " • " + DayText.greg(todayCal)

        val big = RemoteViews(context.packageName, R.layout.notif_big).apply {
            setInt(R.id.n_root, "setBackgroundResource", bg)
            setTextViewText(R.id.n_name, next.name)
            setTextViewText(R.id.n_time, timeText)
            setChronometer(R.id.n_count, base, null, true)
            setChronometerCountDown(R.id.n_count, true)
            for (i in 0 until 6) {
                setTextViewText(IDS_NAME[i], PrayerTimes.NAMES[PrayerTimes.KEYS[i]] ?: "")
                setTextViewText(IDS_TIME[i], short12(mins[i]))
                val isNext = i == nextIdx
                setInt(IDS_CELL[i], "setBackgroundResource", if (isNext) R.drawable.notif_cell_now else R.drawable.notif_cell)
                setTextColor(IDS_NAME[i], if (isNext) 0xFF1B2B24.toInt() else 0xFFCFE0D8.toInt())
                setTextColor(IDS_TIME[i], if (isNext) 0xFF1B2B24.toInt() else 0xFFF6F1E6.toInt())
            }
            setTextViewText(R.id.n_date, dateText)
        }

        // إذا المستخدم سحب البطاقة، ترجع (للإخفاء: من إعدادات التطبيق)
        val repost = PendingIntent.getBroadcast(
            context, 501,
            Intent(context, AlarmReceiver::class.java).setAction(Scheduler.ACTION_REPOST),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val n = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle("${next.name} • $timeText")
            .setCustomContentView(small)
            .setCustomBigContentView(big)
            .setCustomHeadsUpContentView(small)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setShowWhen(false)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setColor(Palette.color(cfg.palette))
            .setContentIntent(Notifier.openApp(context, "prayer", 4001))
            .setDeleteIntent(repost)
            .build()
        try {
            NotificationManagerCompat.from(context).notify(ID, n)
        } catch (_: SecurityException) {
        }
    }
}
