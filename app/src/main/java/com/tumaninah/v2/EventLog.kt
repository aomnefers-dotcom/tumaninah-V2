package com.tumaninah.v2

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** سجل صغير لآخر التنبيهات: متى كان المفروض توصل، ومتى وصلت فعلاً. يظهر بالإعدادات للتشخيص */
object EventLog {
    private const val PREFS = "tumaninah_v2_log"
    private const val KEY = "events"
    private const val MAX = 40

    @Synchronized
    fun add(context: Context, label: String, scheduledAt: Long, note: String) {
        try {
            val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val old = JSONArray(prefs.getString(KEY, "[]"))
            val arr = JSONArray()
            val e = JSONObject()
                .put("label", label)
                .put("sched", scheduledAt)
                .put("fired", System.currentTimeMillis())
                .put("note", note)
            arr.put(e)
            for (i in 0 until minOf(old.length(), MAX - 1)) arr.put(old.get(i))
            prefs.edit().putString(KEY, arr.toString()).apply()
        } catch (_: Exception) {
        }
    }

    fun json(context: Context): String =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "[]") ?: "[]"

    fun clear(context: Context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(KEY).apply()
    }
}
