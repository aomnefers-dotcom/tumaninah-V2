package com.tumaninah.v2

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.widget.RemoteViews
import org.json.JSONArray
import java.util.Calendar

/** ويدجت آية اليوم: آية قصيرة تتغير كل يوم، والضغط يفتحها في المصحف */
class AyahWidget : AppWidgetProvider() {

    companion object {
        @Volatile private var cache: JSONArray? = null

        private fun list(context: Context): JSONArray {
            cache?.let { return it }
            val text = context.resources.openRawResource(R.raw.daily_ayat).bufferedReader(Charsets.UTF_8).use { it.readText() }
            return JSONArray(text).also { cache = it }
        }

        /** [سورة، آية، النص، اسم السورة] لآية اليوم */
        fun today(context: Context): JSONArray? = try {
            val arr = list(context)
            val c = Calendar.getInstance()
            val dayIndex = c.get(Calendar.YEAR) * 400 + c.get(Calendar.DAY_OF_YEAR)
            arr.getJSONArray(dayIndex % arr.length())
        } catch (_: Exception) { null }

        fun updateAll(context: Context) {
            val m = AppWidgetManager.getInstance(context) ?: return
            val ids = m.getAppWidgetIds(ComponentName(context, AyahWidget::class.java))
            if (ids.isNotEmpty()) render(context, m, ids)
        }

        private fun render(context: Context, m: AppWidgetManager, ids: IntArray) {
            val a = today(context) ?: return
            val s = a.getInt(0); val n = a.getInt(1)
            for (wid in ids) {
                val v = RemoteViews(context.packageName, R.layout.widget_ayah)
                v.setTextViewText(R.id.wa_text, "﴿" + a.getString(2) + "﴾")
                v.setTextViewText(R.id.wa_ref, "سورة " + a.getString(3) + "، الآية " + n)
                v.setOnClickPendingIntent(R.id.wa_root, Notifier.openApp(context, "ayah:$s:$n", 8000 + wid))
                m.updateAppWidget(wid, v)
            }
        }
    }

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        render(context, manager, ids)
    }
}
