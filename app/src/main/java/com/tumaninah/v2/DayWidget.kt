package com.tumaninah.v2

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.widget.RemoteViews
import java.util.Calendar

/** نصوص اليوم: اسم اليوم والتاريخ الهجري (أم القرى مع تعديل المستخدم) والميلادي بأسماء الأشهر العراقية */
object DayText {
    private val WEEK = arrayOf("الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت")
    private val GREG = arrayOf("كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول")
    private val HIJRI = arrayOf("محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة")

    fun weekday(cal: Calendar): String = WEEK[cal.get(Calendar.DAY_OF_WEEK) - 1]

    fun greg(cal: Calendar): String = "${cal.get(Calendar.DAY_OF_MONTH)} ${GREG[cal.get(Calendar.MONTH)]} ${cal.get(Calendar.YEAR)} م"

    fun hijri(cal: Calendar, offsetDays: Int): String = try {
        val ic = android.icu.util.IslamicCalendar()
        ic.calculationType = android.icu.util.IslamicCalendar.CalculationType.ISLAMIC_UMALQURA
        ic.timeInMillis = cal.timeInMillis + offsetDays * 86_400_000L
        "${ic.get(android.icu.util.Calendar.DAY_OF_MONTH)} ${HIJRI[ic.get(android.icu.util.Calendar.MONTH)]} ${ic.get(android.icu.util.Calendar.YEAR)} هـ"
    } catch (_: Exception) { "" }
}

/**
 * ويدجت «اليوم وأوقات الصلاة»: ساعة حية، اسم اليوم، التاريخان، عدّ تنازلي حي للصلاة القادمة، وأوقات الصلوات الست.
 * الساعة والعدّ يتحركان وحدهما؛ والبقية تتحدّث عند دخول كل صلاة وعند منتصف الليل.
 */
class DayWidget : AppWidgetProvider() {

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        updateAll(context)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_REFRESH) updateAll(context)
    }

    override fun onDisabled(context: Context) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        am.cancel(refreshIntent(context))
    }

    companion object {
        const val ACTION_REFRESH = "com.tumaninah.v2.DAY_REFRESH"
        private const val REQ = 530
        private val CELL = intArrayOf(R.id.d_c0, R.id.d_c1, R.id.d_c2, R.id.d_c3, R.id.d_c4, R.id.d_c5)
        private val NAME = intArrayOf(R.id.d_n0, R.id.d_n1, R.id.d_n2, R.id.d_n3, R.id.d_n4, R.id.d_n5)
        private val TIME = intArrayOf(R.id.d_t0, R.id.d_t1, R.id.d_t2, R.id.d_t3, R.id.d_t4, R.id.d_t5)

        private fun refreshIntent(context: Context): PendingIntent = PendingIntent.getBroadcast(
            context, REQ, Intent(context, DayWidget::class.java).setAction(ACTION_REFRESH),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        fun updateAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context) ?: return
            val ids = manager.getAppWidgetIds(ComponentName(context, DayWidget::class.java))
            if (ids.isEmpty()) return
            val cfg = ConfigStore.load(context)
            val now = System.currentTimeMillis()
            val today = Calendar.getInstance().apply { timeInMillis = now }
            val mins = PrayerTimes.dayMinutes(context, today, cfg)
            val next = PrayerTimes.next(context, cfg, now)
            // الصلاة القادمة مظلَّلة (وبعد العشاء يُظلَّل الفجر)
            val nextIdx = if (next != null) PrayerTimes.KEYS.indexOf(next.key) else -1
            val isTomorrow = next != null && Calendar.getInstance().apply { timeInMillis = next.atMillis }.get(Calendar.DAY_OF_YEAR) != today.get(Calendar.DAY_OF_YEAR)

            for (id in ids) {
                val v = RemoteViews(context.packageName, R.layout.widget_day)
                v.setInt(R.id.d_root, "setBackgroundResource", Palette.cardBg(cfg.palette))
                v.setTextViewText(R.id.d_week, DayText.weekday(today))
                v.setTextViewText(R.id.d_hijri, DayText.hijri(today, cfg.hijriOffset))
                v.setTextViewText(R.id.d_greg, DayText.greg(today))
                if (next != null) {
                    v.setTextViewText(R.id.d_next, "باقي على ${next.name}" + if (isTomorrow) " (غداً)" else "")
                    v.setChronometer(R.id.d_count, SystemClock.elapsedRealtime() + (next.atMillis - now), null, true)
                    v.setChronometerCountDown(R.id.d_count, true)
                }
                for (i in 0 until 6) {
                    v.setTextViewText(NAME[i], PrayerTimes.NAMES[PrayerTimes.KEYS[i]] ?: "")
                    v.setTextViewText(TIME[i], PrayerTimes.format12(mins[i]).substringBefore(" "))
                    val on = i == nextIdx
                    v.setInt(CELL[i], "setBackgroundResource", if (on) R.drawable.notif_cell_now else R.drawable.notif_cell)
                    v.setTextColor(NAME[i], if (on) 0xFF1B2B24.toInt() else 0xFFCFE0D8.toInt())
                    v.setTextColor(TIME[i], if (on) 0xFF1B2B24.toInt() else 0xFFF6F1E6.toInt())
                }
                v.setOnClickPendingIntent(R.id.d_root, Notifier.openApp(context, "prayer", 7700 + id))
                manager.updateAppWidget(id, v)
            }
            scheduleNext(context, now, next?.atMillis)
        }

        /** التحديث القادم: دخول الصلاة القادمة أو منتصف الليل، أيهما أقرب (منبّه غير موقظ) */
        private fun scheduleNext(context: Context, now: Long, nextPrayer: Long?) {
            val midnight = Calendar.getInstance().apply {
                timeInMillis = now; add(Calendar.DAY_OF_YEAR, 1)
                set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 5); set(Calendar.MILLISECOND, 0)
            }.timeInMillis
            val at = minOf(midnight, (nextPrayer ?: midnight) + 1_000L)
            val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            try { am.setExact(AlarmManager.RTC, at, refreshIntent(context)) }
            catch (_: SecurityException) { am.set(AlarmManager.RTC, at, refreshIntent(context)) }
        }
    }
}
