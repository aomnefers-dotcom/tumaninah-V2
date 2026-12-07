package com.tumaninah.v2

import android.content.Context
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** يحفظ تاريخ آخر إتمام لأذكار الصباح والمساء، ليتجاوزه التذكير الذكي */
object AdhkarDone {
    private fun prefs(c: Context) = c.getSharedPreferences("adhkar_done", Context.MODE_PRIVATE)
    private fun today(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

    fun mark(c: Context, id: String, date: String) {
        if (id != "morning" && id != "evening") return
        prefs(c).edit().putString(id, date).apply()
    }

    fun isDoneToday(c: Context, id: String): Boolean = prefs(c).getString(id, "") == today()
}
