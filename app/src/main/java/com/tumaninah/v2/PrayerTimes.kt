package com.tumaninah.v2

import android.content.Context
import org.json.JSONObject
import java.util.Calendar

/**
 * جدول أوقات الصلاة (الموصل - القيارة - الحاج علي) محفوظ بصيغة 24 ساعة
 * في res/raw/prayer_times.json:  months -> "شهر" -> "يوم" -> [فجر، شروق، ظهر، عصر، مغرب، عشاء]
 */
object PrayerTimes {
    val KEYS = listOf("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")
    val NAMES = mapOf(
        "fajr" to "الفجر", "sunrise" to "الشروق", "dhuhr" to "الظهر",
        "asr" to "العصر", "maghrib" to "المغرب", "isha" to "العشاء"
    )
    private val FALLBACK = intArrayOf(5 * 60 + 15, 6 * 60 + 40, 12 * 60 + 10, 15 * 60, 17 * 60 + 30, 18 * 60 + 50)

    @Volatile private var months: JSONObject? = null
    @Volatile private var years: JSONObject? = null
    @Volatile private var loadedKey: String? = null
    @Volatile var region: String = "الموصل - القيارة"
        private set

    /** يقرأ جدول المنطقة المختارة: prayer_times (القيارة) أو prayer_times_<المنطقة> */
    private fun ensure(context: Context, key: String = "qayyarah"): JSONObject? {
        if (loadedKey == key) months?.let { return it }
        return try {
            var res = if (key == "qayyarah") 0 else context.resources.getIdentifier("prayer_times_" + key, "raw", context.packageName)
            if (res == 0) res = R.raw.prayer_times
            val text = context.resources.openRawResource(res)
                .bufferedReader(Charsets.UTF_8).use { it.readText() }
            val root = JSONObject(text)
            region = root.optString("region", region)
            months = root.optJSONObject("months")
            years = root.optJSONObject("years")
            loadedKey = key
            months
        } catch (_: Exception) {
            null
        }
    }

    private fun toMin(s: String): Int? {
        val p = s.split(":")
        val h = p.getOrNull(0)?.toIntOrNull() ?: return null
        val m = p.getOrNull(1)?.toIntOrNull() ?: return null
        return h * 60 + m
    }

    /** دقائق اليوم لكل صلاة بعد تطبيق تعديلات المستخدم */
    fun dayMinutes(context: Context, cal: Calendar, cfg: Config): IntArray {
        val m = cal.get(Calendar.MONTH) + 1
        var d = cal.get(Calendar.DAY_OF_MONTH)
        val base = ensure(context, cfg.region)
        val yearTable = years?.optJSONObject(cal.get(Calendar.YEAR).toString())
        val monthObj = (yearTable ?: base)?.optJSONObject(m.toString())
        var arr = monthObj?.optJSONArray(d.toString())
        while (arr == null && d > 1 && monthObj != null) {
            d -= 1
            arr = monthObj.optJSONArray(d.toString())
        }
        val out = IntArray(6)
        for (i in 0 until 6) {
            val base = arr?.optString(i)?.let { toMin(it) } ?: FALLBACK[i]
            out[i] = base + (cfg.offsets[KEYS[i]] ?: 0)
        }
        return out
    }

    /** وقت حدث معيّن (بالمللي ثانية) في يوم التقويم المعطى */
    fun millisAt(cal: Calendar, minuteOfDay: Int): Long {
        val c = cal.clone() as Calendar
        c.set(Calendar.HOUR_OF_DAY, 0)
        c.set(Calendar.MINUTE, 0)
        c.set(Calendar.SECOND, 0)
        c.set(Calendar.MILLISECOND, 0)
        c.add(Calendar.MINUTE, minuteOfDay)
        return c.timeInMillis
    }

    /** أقرب موعد قادم لصلاة معيّنة (مع طرح دقائق قبلها إن وُجدت) */
    fun nextFor(context: Context, cfg: Config, key: String, minutesBefore: Int, now: Long): Long? {
        val idx = KEYS.indexOf(key)
        if (idx < 0) return null
        for (dayOffset in 0..2) {
            val cal = Calendar.getInstance().apply {
                timeInMillis = now
                add(Calendar.DAY_OF_YEAR, dayOffset)
            }
            val t = millisAt(cal, dayMinutes(context, cal, cfg)[idx]) - minutesBefore * 60_000L
            if (t > now + 2_000L) return t
        }
        return null
    }

    /** أقرب بداية قادمة للثلث الأخير من الليل (من المغرب إلى الفجر)، مع طرح دقائق قبله */
    fun nextLastThird(context: Context, cfg: Config, minutesBefore: Int, now: Long): Long? {
        for (dayOffset in -1..2) {
            val cal = Calendar.getInstance().apply { timeInMillis = now; add(Calendar.DAY_OF_YEAR, dayOffset) }
            val nextCal = (cal.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, 1) }
            val maghrib = dayMinutes(context, cal, cfg)[4]
            val fajr = dayMinutes(context, nextCal, cfg)[0] + 1440
            val start = Math.round(fajr - (fajr - maghrib) / 3.0).toInt()
            val t = millisAt(cal, start) - minutesBefore * 60_000L
            if (t > now + 2_000L) return t
        }
        return null
    }

    data class Next(val key: String, val name: String, val atMillis: Long, val minuteOfDay: Int)

    /** الصلاة القادمة (للويدجت) */
    fun next(context: Context, cfg: Config, now: Long = System.currentTimeMillis()): Next? {
        for (dayOffset in 0..2) {
            val cal = Calendar.getInstance().apply {
                timeInMillis = now
                add(Calendar.DAY_OF_YEAR, dayOffset)
            }
            val mins = dayMinutes(context, cal, cfg)
            for (i in mins.indices) {
                val t = millisAt(cal, mins[i])
                if (t > now) return Next(KEYS[i], NAMES[KEYS[i]] ?: "", t, mins[i])
            }
        }
        return null
    }

    fun format12(minuteOfDay: Int): String {
        val total = ((minuteOfDay % 1440) + 1440) % 1440
        val h24 = total / 60
        val m = total % 60
        var h = h24 % 12
        if (h == 0) h = 12
        val suffix = if (h24 < 12) "ص" else "م"
        return String.format(java.util.Locale.US, "%d:%02d %s", h, m, suffix)
    }
}
