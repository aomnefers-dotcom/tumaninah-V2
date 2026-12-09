package com.tumaninah.v2

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.widget.RemoteViews

/** ويدجت الشاشة الرئيسية: اسم الصلاة القادمة ووقتها */
class PrayerWidget : AppWidgetProvider() {

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        render(context, manager, ids)
    }

    companion object {
        fun updateAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context) ?: return
            val ids = manager.getAppWidgetIds(ComponentName(context, PrayerWidget::class.java))
            if (ids.isNotEmpty()) render(context, manager, ids)
            try { CounterWidget.updateAll(context) } catch (_: Exception) {}
            try { AyahWidget.updateAll(context) } catch (_: Exception) {}
            try { RingWidget.updateAll(context) } catch (_: Exception) {}
            try { DayWidget.updateAll(context) } catch (_: Exception) {}
        }

        private fun render(context: Context, manager: AppWidgetManager, ids: IntArray) {
            val cfg = ConfigStore.load(context)
            val next = PrayerTimes.next(context, cfg)
            for (id in ids) {
                val views = RemoteViews(context.packageName, R.layout.widget_prayer)
                views.setInt(R.id.widget_root, "setBackgroundResource", Palette.cardBg(cfg.palette))
                if (next != null) {
                    views.setTextViewText(R.id.w_name, next.name)
                    views.setTextViewText(R.id.w_time, PrayerTimes.format12(next.minuteOfDay))
                }
                views.setOnClickPendingIntent(R.id.widget_root, Notifier.openApp(context, "prayer", 7000 + id))
                manager.updateAppWidget(id, views)
            }
        }
    }
}
