package com.tumaninah.v2

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import java.util.Calendar

/**
 * يجدول كل التنبيهات. كل صلاة لها منبّه مستقل (مو سلسلة وحدة)،
 * فإذا فات منبّه ما يخرب الباقي. يُعاد الحساب عند فتح التطبيق، وبعد كل تنبيه،
 * وبعد إعادة تشغيل الموبايل أو تغيير الوقت.
 */
object Scheduler {
    const val ACTION_ADHAN = "com.tumaninah.v2.ADHAN"
    const val ACTION_PRE = "com.tumaninah.v2.PRE"
    const val ACTION_HOUR = "com.tumaninah.v2.HOUR"
    const val ACTION_HALF = "com.tumaninah.v2.HALF"
    const val ACTION_REMINDER = "com.tumaninah.v2.REMINDER"
    const val ACTION_TEST = "com.tumaninah.v2.TEST"
    const val ACTION_TICK = "com.tumaninah.v2.TICK"
    const val ACTION_ADHKAR = "com.tumaninah.v2.ADHKAR"
    const val ACTION_REPOST = "com.tumaninah.v2.REPOST"
    const val ACTION_NIGHT = "com.tumaninah.v2.NIGHT"

    const val EXTRA_KEY = "key"
    const val EXTRA_MINUTES = "minutes"
    const val EXTRA_INDEX = "index"
    const val EXTRA_AT = "at"

    private const val REQ_ADHAN = 100
    private const val REQ_PRE = 200
    private const val REQ_HOUR = 300
    private const val REQ_HALF = 301
    private const val REQ_REMINDER = 400
    private const val MAX_REMINDERS = 40
    private const val REQ_TEST = 999
    private const val REQ_TICK = 500
    private const val REQ_ADHKAR_M = 310
    private const val REQ_ADHKAR_E = 311
    private const val REQ_FOLLOW_M = 312
    private const val REQ_FOLLOW_E = 313
    private const val REQ_NIGHT = 314
    const val EXTRA_FOLLOW = "follow"

    private fun am(context: Context) = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

    fun canExact(context: Context): Boolean =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) am(context).canScheduleExactAlarms() else true

    private fun pending(context: Context, action: String, req: Int, fill: (Intent) -> Unit = {}): PendingIntent {
        val intent = Intent(context, AlarmReceiver::class.java).setAction(action)
        fill(intent)
        return PendingIntent.getBroadcast(
            context, req, intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    private fun cancel(context: Context, action: String, req: Int) {
        val intent = Intent(context, AlarmReceiver::class.java).setAction(action)
        val pi = PendingIntent.getBroadcast(
            context, req, intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        if (pi != null) {
            am(context).cancel(pi)
            pi.cancel()
        }
    }

    /**
     * منبّه دقيق. نستخدم setAlarmClock لكل التنبيهات: هو الوحيد اللي النظام ما يأخّره
     * بوضع السكون (Doze) ولا يجمّعه مع غيره، فيوصل بالدقيقة حتى والشاشة مقفلة.
     */
    private fun set(context: Context, at: Long, pi: PendingIntent, alarmClock: Boolean) {
        val manager = am(context)
        try {
            if (canExact(context)) {
                if (alarmClock) {
                    val show = PendingIntent.getActivity(
                        context, 0, Intent(context, AppActivity::class.java),
                        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                    )
                    manager.setAlarmClock(AlarmManager.AlarmClockInfo(at, show), pi)
                } else {
                    manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
                }
            } else {
                manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
            }
        } catch (_: SecurityException) {
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
        }
    }

    fun rescheduleAll(context: Context) {
        val cfg = ConfigStore.load(context)
        val now = System.currentTimeMillis()

        PrayerTimes.KEYS.forEachIndexed { i, key ->
            // الأذان
            val wantAdhan = cfg.adhanEnabled && (cfg.prayers[key] == true)
            val at = if (wantAdhan) PrayerTimes.nextFor(context, cfg, key, 0, now) else null
            if (at != null) {
                set(context, at, pending(context, ACTION_ADHAN, REQ_ADHAN + i) {
                    it.putExtra(EXTRA_KEY, key)
                    it.putExtra(EXTRA_AT, at)
                }, alarmClock = true)
            } else {
                cancel(context, ACTION_ADHAN, REQ_ADHAN + i)
            }

            // التنبيه قبل الأذان
            val pre = cfg.preMinutes[key] ?: 0
            val preAt = if (cfg.adhanEnabled && key != "sunrise" && pre > 0)
                PrayerTimes.nextFor(context, cfg, key, pre, now) else null
            if (preAt != null) {
                set(context, preAt, pending(context, ACTION_PRE, REQ_PRE + i) {
                    it.putExtra(EXTRA_KEY, key)
                    it.putExtra(EXTRA_AT, preAt)
                    it.putExtra(EXTRA_MINUTES, pre)
                }, alarmClock = true)
            } else {
                cancel(context, ACTION_PRE, REQ_PRE + i)
            }
        }

        // الاستغفار رأس كل ساعة، والصلاة على النبي ﷺ عند منتصفها
        scheduleHourly(context, cfg, ACTION_HOUR, REQ_HOUR, 0, cfg.hourEnabled, now)
        scheduleHourly(context, cfg, ACTION_HALF, REQ_HALF, 30, cfg.halfEnabled, now)

        // أذكار الصباح بعد الفجر، والمساء بعد العصر (بعد دقائق يختارها المستخدم)
        listOf(Triple("fajr", REQ_ADHKAR_M, cfg.adhkarMorning), Triple("asr", REQ_ADHKAR_E, cfg.adhkarEvening)).forEach { (key, req, on) ->
            val at = if (on) PrayerTimes.nextFor(context, cfg, key, -cfg.adhkarAfter, now) else null
            if (at != null) {
                set(context, at, pending(context, ACTION_ADHKAR, req) {
                    it.putExtra(EXTRA_KEY, key)
                    it.putExtra(EXTRA_AT, at)
                }, alarmClock = true)
            } else {
                cancel(context, ACTION_ADHKAR, req)
            }
        }

        // التذكير الذكي: صباحاً في ساعة يختارها المستخدم، ومساءً قبل المغرب، ولا يصل إن أُتمّت الأذكار
        val fm = if (cfg.followMorning) nextClock(now, cfg.followAtMin) else null
        if (fm != null) set(context, fm, pending(context, ACTION_ADHKAR, REQ_FOLLOW_M) {
            it.putExtra(EXTRA_KEY, "fajr"); it.putExtra(EXTRA_FOLLOW, true); it.putExtra(EXTRA_AT, fm)
        }, alarmClock = true) else cancel(context, ACTION_ADHKAR, REQ_FOLLOW_M)
        val fe = if (cfg.followEvening) PrayerTimes.nextFor(context, cfg, "maghrib", cfg.followBefore, now) else null
        if (fe != null) set(context, fe, pending(context, ACTION_ADHKAR, REQ_FOLLOW_E) {
            it.putExtra(EXTRA_KEY, "asr"); it.putExtra(EXTRA_FOLLOW, true); it.putExtra(EXTRA_AT, fe)
        }, alarmClock = true) else cancel(context, ACTION_ADHKAR, REQ_FOLLOW_E)

        // الثلث الأخير من الليل
        val nt = if (cfg.lastThird) PrayerTimes.nextLastThird(context, cfg, cfg.lastThirdBefore, now) else null
        if (nt != null) set(context, nt, pending(context, ACTION_NIGHT, REQ_NIGHT) {
            it.putExtra(EXTRA_AT, nt); it.putExtra(EXTRA_MINUTES, cfg.lastThirdBefore)
        }, alarmClock = true) else cancel(context, ACTION_NIGHT, REQ_NIGHT)

        // تحديث بطاقة الأوقات الثابتة عند دخول كل صلاة
        val next = if (cfg.persistentNotif) PrayerTimes.next(context, cfg, now) else null
        if (next != null) {
            set(context, next.atMillis + 1_000L, pending(context, ACTION_TICK, REQ_TICK), alarmClock = false)
            // وعند منتصف الليل حتى يتبدّل اليوم والتاريخ في البطاقة
            val midnight = java.util.Calendar.getInstance().apply {
                timeInMillis = now; add(java.util.Calendar.DAY_OF_YEAR, 1)
                set(java.util.Calendar.HOUR_OF_DAY, 0); set(java.util.Calendar.MINUTE, 0); set(java.util.Calendar.SECOND, 5); set(java.util.Calendar.MILLISECOND, 0)
            }.timeInMillis
            set(context, midnight, pending(context, ACTION_TICK, REQ_TICK + 1), alarmClock = false)
        } else {
            cancel(context, ACTION_TICK, REQ_TICK)
            cancel(context, ACTION_TICK, REQ_TICK + 1)
        }

        // تذكيرات المستخدم
        for (i in 0 until MAX_REMINDERS) {
            val r = cfg.reminders.getOrNull(i)
            val at = if (r != null && r.enabled) nextReminder(r, now) else null
            if (at != null) {
                set(context, at, pending(context, ACTION_REMINDER, REQ_REMINDER + i) {
                    it.putExtra(EXTRA_INDEX, i)
                    it.putExtra(EXTRA_AT, at)
                }, alarmClock = true)
            } else {
                cancel(context, ACTION_REMINDER, REQ_REMINDER + i)
            }
        }
    }

    private fun scheduleHourly(
        context: Context, cfg: Config, action: String, req: Int,
        minute: Int, enabled: Boolean, now: Long
    ) {
        if (!enabled) {
            cancel(context, action, req); return
        }
        val c = Calendar.getInstance().apply {
            timeInMillis = now
            set(Calendar.MINUTE, minute)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
            if (timeInMillis <= now + 2_000L) add(Calendar.HOUR_OF_DAY, 1)
        }
        repeat(26) {
            val mod = c.get(Calendar.HOUR_OF_DAY) * 60 + c.get(Calendar.MINUTE)
            if (!cfg.isQuiet(mod)) {
                val at = c.timeInMillis
                set(context, at, pending(context, action, req) { it.putExtra(EXTRA_AT, at) }, alarmClock = true)
                return
            }
            c.add(Calendar.HOUR_OF_DAY, 1)
        }
        cancel(context, action, req)
    }

    private fun nextReminder(r: Reminder, now: Long): Long? {
        for (dayOffset in 0..7) {
            val c = Calendar.getInstance().apply {
                timeInMillis = now
                add(Calendar.DAY_OF_YEAR, dayOffset)
                set(Calendar.HOUR_OF_DAY, r.hour)
                set(Calendar.MINUTE, r.minute)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }
            val dow = c.get(Calendar.DAY_OF_WEEK) - 1 // 0 = الأحد
            if (c.timeInMillis > now + 2_000L && r.days.contains(dow)) return c.timeInMillis
        }
        return null
    }

    /** تجربة الأذان بعد ثوانٍ — نفس طريق المنبّه الحقيقي */
    fun scheduleTest(context: Context, seconds: Int) {
        val at = System.currentTimeMillis() + seconds.coerceIn(3, 120) * 1000L
        set(context, at, pending(context, ACTION_TEST, REQ_TEST) { it.putExtra(EXTRA_AT, at) }, alarmClock = true)
    }

    /** أقرب موعد قادم لساعة معيّنة من اليوم (بالدقائق من منتصف الليل) */
    private fun nextClock(now: Long, minuteOfDay: Int): Long {
        val c = java.util.Calendar.getInstance().apply {
            timeInMillis = now
            set(java.util.Calendar.HOUR_OF_DAY, minuteOfDay / 60)
            set(java.util.Calendar.MINUTE, minuteOfDay % 60)
            set(java.util.Calendar.SECOND, 0)
            set(java.util.Calendar.MILLISECOND, 0)
        }
        if (c.timeInMillis <= now + 1000) c.add(java.util.Calendar.DAY_OF_YEAR, 1)
        return c.timeInMillis
    }
}
