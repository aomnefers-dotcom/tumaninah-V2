package com.tumaninah.v2

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** تذكير يضيفه المستخدم بوقت وأيام محددة */
data class Reminder(
    val id: String,
    val title: String,
    val body: String,
    val section: String,
    val hour: Int,
    val minute: Int,
    val days: Set<Int>, // 0 = الأحد ... 6 = السبت
    val enabled: Boolean
)

/** إعدادات الجزء الأصلي: تُرسل من الواجهة كـ JSON وتُحفظ هنا */
data class Config(
    val adhanEnabled: Boolean = true,
    val adhanStyle: String = "madinah",
    /** صوت الأذان لكل صلاة على حدة: qattami / madinah / dosari / custom */
    val adhanVoices: Map<String, String> = emptyMap(),
    val prayers: Map<String, Boolean> = PrayerTimes.KEYS.associateWith { it != "sunrise" },
    val preMinutes: Map<String, Int> = PrayerTimes.KEYS.associateWith { 0 },
    val offsets: Map<String, Int> = PrayerTimes.KEYS.associateWith { 0 },
    val respectSilent: Boolean = true,
    /** إذا كان الهاتف صامتاً: لا يُرسل أي إشعار من التطبيق */
    val silentNone: Boolean = false,
    val vibrate: Boolean = true,
    val stopByVolume: Boolean = true,
    val stopByShake: Boolean = true,
    val persistentNotif: Boolean = true,
    val palette: String = "green",
    val hijriOffset: Int = 0,
    /** منطقة أوقات الصلاة: qayyarah أو mosul ... */
    val region: String = "qayyarah",
    val adhkarMorning: Boolean = false,
    val adhkarEvening: Boolean = false,
    val adhkarAfter: Int = 20,
    /** التذكير الذكي: يذكّر بالأذكار إن لم تُقرأ بعد */
    val followMorning: Boolean = true,
    val followEvening: Boolean = true,
    /** وقت تذكير الصباح بالدقائق من منتصف الليل */
    val followAtMin: Int = 600,
    /** تذكير المساء قبل المغرب بكم دقيقة */
    val followBefore: Int = 30,
    /** تنبيه بدخول الثلث الأخير من الليل، وكم دقيقة قبله */
    val lastThird: Boolean = false,
    val lastThirdBefore: Int = 0,
    val hourEnabled: Boolean = false,
    val halfEnabled: Boolean = false,
    val quietEnabled: Boolean = true,
    val quietStart: Int = 23 * 60,
    val quietEnd: Int = 6 * 60,
    val reminders: List<Reminder> = emptyList()
) {
    companion object {
        /** أصوات الأذان المضمّنة في التطبيق (res/raw/adhan_*.mp3) */
        val VOICES = setOf("qattami", "madinah", "dosari", "daghriri", "surehi", "makkah", "madani2", "aassaf", "fajr_makki", "fajr_madani")
    }

    /** اسم ملف الصوت لأذان صلاة معيّنة */
    fun voiceFor(key: String): String = adhanVoices[key] ?: adhanStyle

    fun isQuiet(minuteOfDay: Int): Boolean {
        if (!quietEnabled || quietStart == quietEnd) return false
        return if (quietStart > quietEnd) {
            minuteOfDay >= quietStart || minuteOfDay < quietEnd
        } else {
            minuteOfDay in quietStart until quietEnd
        }
    }
}

object ConfigStore {
    private const val PREFS = "tumaninah_v2"
    private const val KEY = "config_json"

    fun save(context: Context, json: String) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putString(KEY, json).apply()
    }

    fun raw(context: Context): String? =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null)

    fun load(context: Context): Config {
        val raw = raw(context) ?: return Config()
        return try {
            parse(JSONObject(raw))
        } catch (_: Exception) {
            Config()
        }
    }

    private fun hm(text: String?, fallback: Int): Int {
        if (text.isNullOrBlank()) return fallback
        val p = text.split(":")
        val h = p.getOrNull(0)?.trim()?.toIntOrNull() ?: return fallback
        val m = p.getOrNull(1)?.trim()?.toIntOrNull() ?: return fallback
        return (h.coerceIn(0, 23) * 60) + m.coerceIn(0, 59)
    }

    private fun parse(o: JSONObject): Config {
        val def = Config()
        val prayersObj = o.optJSONObject("prayers")
        val preObj = o.optJSONObject("pre")
        val offObj = o.optJSONObject("offsets")
        val voiceObj = o.optJSONObject("adhanVoices")
        val style = o.optString("adhanStyle", def.adhanStyle)
        val voices = PrayerTimes.KEYS.associateWith { k -> voiceObj?.optString(k, style)?.ifBlank { style } ?: style }

        val prayers = PrayerTimes.KEYS.associateWith { k ->
            prayersObj?.optBoolean(k, def.prayers[k] ?: false) ?: (def.prayers[k] ?: false)
        }
        val pre = PrayerTimes.KEYS.associateWith { k ->
            (preObj?.optInt(k, 0) ?: 0).coerceIn(0, 120)
        }
        val offsets = PrayerTimes.KEYS.associateWith { k ->
            (offObj?.optInt(k, 0) ?: 0).coerceIn(-60, 60)
        }

        val list = mutableListOf<Reminder>()
        val arr = o.optJSONArray("reminders") ?: JSONArray()
        for (i in 0 until arr.length()) {
            val r = arr.optJSONObject(i) ?: continue
            val t = hm(r.optString("time", "07:00"), 7 * 60)
            val daysArr = r.optJSONArray("days")
            val days = mutableSetOf<Int>()
            if (daysArr != null) {
                for (j in 0 until daysArr.length()) days.add(daysArr.optInt(j, 0).coerceIn(0, 6))
            }
            list.add(
                Reminder(
                    id = r.optString("id", "r$i"),
                    title = r.optString("title", "تذكير"),
                    body = r.optString("body", ""),
                    section = r.optString("section", ""),
                    hour = t / 60,
                    minute = t % 60,
                    days = if (days.isEmpty()) (0..6).toSet() else days,
                    enabled = r.optBoolean("enabled", true)
                )
            )
        }

        return Config(
            adhanEnabled = o.optBoolean("adhanEnabled", def.adhanEnabled),
            adhanStyle = style,
            adhanVoices = voices,
            prayers = prayers,
            preMinutes = pre,
            offsets = offsets,
            respectSilent = o.optBoolean("respectSilent", def.respectSilent),
            silentNone = o.optBoolean("silentNone", def.silentNone),
            vibrate = o.optBoolean("vibrate", def.vibrate),
            stopByVolume = o.optBoolean("stopByVolume", def.stopByVolume),
            stopByShake = o.optBoolean("stopByShake", def.stopByShake),
            persistentNotif = o.optBoolean("persistentNotif", def.persistentNotif),
            palette = o.optString("palette", def.palette),
            hijriOffset = o.optInt("hijriOffset", 0).coerceIn(-3, 3),
            region = o.optString("region", "qayyarah").ifBlank { "qayyarah" },
            adhkarMorning = o.optBoolean("adhkarMorning", def.adhkarMorning),
            adhkarEvening = o.optBoolean("adhkarEvening", def.adhkarEvening),
            adhkarAfter = o.optInt("adhkarAfter", def.adhkarAfter).coerceIn(0, 120),
            followMorning = o.optBoolean("followMorning", def.followMorning),
            followEvening = o.optBoolean("followEvening", def.followEvening),
            followAtMin = o.optString("followAt", "10:00").split(":").let { p -> ((p.getOrNull(0)?.toIntOrNull() ?: 10) * 60 + (p.getOrNull(1)?.toIntOrNull() ?: 0)).coerceIn(0, 1439) },
            followBefore = o.optInt("followBefore", def.followBefore).coerceIn(5, 120),
            lastThird = o.optBoolean("lastThird", false),
            lastThirdBefore = o.optInt("lastThirdBefore", 0).coerceIn(0, 60),
            hourEnabled = o.optBoolean("hourEnabled", def.hourEnabled),
            halfEnabled = o.optBoolean("halfEnabled", def.halfEnabled),
            quietEnabled = o.optBoolean("quietEnabled", def.quietEnabled),
            quietStart = hm(o.optString("quietStart", "23:00"), def.quietStart),
            quietEnd = hm(o.optString("quietEnd", "06:00"), def.quietEnd),
            reminders = list
        )
    }
}
