package com.tumaninah.v2

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * ويدجت العداد: كل ضغطة تحسب ذكراً، وكل 33 هزّة قوية.
 * أذكار غِراس تُحفظ معلّقة هنا، ويضيفها التطبيق إلى البستان أول ما ينفتح.
 */
class CounterWidget : AppWidgetProvider() {

    companion object {
        const val ACTION_COUNT = "com.tumaninah.v2.W_COUNT"
        const val ACTION_NEXT = "com.tumaninah.v2.W_NEXT"
        private const val PREFS = "tumaninah_v2_widget"
        const val ROUND = 33

        // [المعرّف، الاسم]
        val DHIKR = listOf(
            "g_palm" to "سبحان الله العظيم وبحمده",
            "g_subhan" to "سبحان الله",
            "g_hamd" to "الحمد لله",
            "g_tahlil" to "لا إله إلا الله",
            "g_takbir" to "الله أكبر",
            "istighfar" to "أستغفر الله"
        )

        private fun today() = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

        internal fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

        internal fun countKey(id: String) = "c_" + today() + "_" + id

        fun updateAll(context: Context) {
            val m = AppWidgetManager.getInstance(context) ?: return
            val ids = m.getAppWidgetIds(ComponentName(context, CounterWidget::class.java))
            if (ids.isNotEmpty()) render(context, m, ids)
        }

        private fun render(context: Context, m: AppWidgetManager, ids: IntArray) {
            val p = prefs(context)
            val idx = p.getInt("idx", 0).coerceIn(0, DHIKR.size - 1)
            val (id, name) = DHIKR[idx]
            val n = p.getInt(countKey(id), 0)
            val cfg = ConfigStore.load(context)
            for (wid in ids) {
                val v = RemoteViews(context.packageName, R.layout.widget_counter)
                v.setInt(R.id.wc_root, "setBackgroundResource", Palette.cardBg(cfg.palette))
                v.setTextViewText(R.id.wc_name, name)
                v.setTextViewText(R.id.wc_count, n.toString())
                v.setProgressBar(R.id.wc_bar, ROUND, n % ROUND, false)
                v.setOnClickPendingIntent(R.id.wc_root, broadcast(context, ACTION_COUNT, 900))
                v.setOnClickPendingIntent(R.id.wc_name, broadcast(context, ACTION_NEXT, 901))
                m.updateAppWidget(wid, v)
            }
        }

        private fun broadcast(context: Context, action: String, req: Int): PendingIntent =
            PendingIntent.getBroadcast(
                context, req, Intent(context, CounterWidget::class.java).setAction(action),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

        /** يرجّع العدّ المعلّق ويصفّره: {"total":n,"palms":n,"trees":{"g_subhan":2}} */
        @Synchronized
        fun takePending(context: Context): String {
            val p = prefs(context)
            val raw = p.getString("pending", null) ?: return "{}"
            p.edit().remove("pending").apply()
            return raw
        }

        @Synchronized
        internal fun addPending(context: Context, id: String, newCount: Int) {
            val p = prefs(context)
            val o = try { JSONObject(p.getString("pending", "{}") ?: "{}") } catch (_: Exception) { JSONObject() }
            o.put("total", o.optInt("total", 0) + 1)
            if (id == "g_palm") o.put("palms", o.optInt("palms", 0) + 1)
            else if (id.startsWith("g_") && newCount % ROUND == 0) {
                val t = o.optJSONObject("trees") ?: JSONObject()
                t.put(id, t.optInt(id, 0) + 1)
                o.put("trees", t)
            }
            p.edit().putString("pending", o.toString()).apply()
        }
    }

    /** الذكر الحالي وعدّه اليوم (للويدجت وزر الشريط العلوي) */
    object Shared {
        fun current(context: Context): Pair<String, Int> {
            val p = prefs(context)
            val idx = p.getInt("idx", 0).coerceIn(0, DHIKR.size - 1)
            val (id, name) = DHIKR[idx]
            return name to p.getInt(countKey(id), 0)
        }

        /** الانتقال إلى الذكر التالي */
        fun nextDhikr(context: Context) {
            val p = prefs(context)
            p.edit().putInt("idx", (p.getInt("idx", 0) + 1) % DHIKR.size).apply()
            updateAll(context)
            LockCounter.show(context)
        }

        /** يحسب تسبيحة واحدة مع الهزة، ويحدّث الويدجت */
        fun countOnce(context: Context) {
            val p = prefs(context)
            val idx = p.getInt("idx", 0).coerceIn(0, DHIKR.size - 1)
            val id = DHIKR[idx].first
            val n = p.getInt(countKey(id), 0) + 1
            p.edit().putInt(countKey(id), n).apply()
            addPending(context, id, n)
            val cfg = ConfigStore.load(context)
            if (cfg.vibrate) {
                if (n % ROUND == 0) Notifier.vibrate(context, longArrayOf(0, 260, 110, 260), strong = true)
                else Notifier.vibrate(context, longArrayOf(0, 32))
            }
            updateAll(context)
            LockCounter.show(context)
        }
    }

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        render(context, manager, ids)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        val p = prefs(context)
        when (intent.action) {
            ACTION_COUNT -> Shared.countOnce(context)
            ACTION_NEXT -> {
                val idx = (p.getInt("idx", 0) + 1) % DHIKR.size
                p.edit().putInt("idx", idx).apply()
                updateAll(context)
            }
        }
        TasbihTile.refresh(context)
        LockCounter.show(context)
    }
}
