package com.tumaninah.v2

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.widget.RemoteViews
import java.util.Calendar

/**
 * ويدجت دائري صغير: اسم الصلاة القادمة ووقتها، وحولها حلقة تكتمل كلما اقترب الوقت.
 * يُحدَّث عند كل صلاة، وكل ربع ساعة تقريباً بلا إيقاظ للجهاز.
 */
class RingWidget : AppWidgetProvider() {

    companion object {
        const val ACTION_REFRESH = "com.tumaninah.v2.RING_REFRESH"
        private const val REQ = 520

        fun updateAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context) ?: return
            val ids = manager.getAppWidgetIds(ComponentName(context, RingWidget::class.java))
            if (ids.isEmpty()) return
            val cfg = ConfigStore.load(context)
            val bmp = draw(context, cfg)
            for (id in ids) {
                val v = RemoteViews(context.packageName, R.layout.widget_ring)
                v.setImageViewBitmap(R.id.ring_img, bmp)
                v.setOnClickPendingIntent(R.id.ring_root, Notifier.openApp(context, "prayer", 7600 + id))
                manager.updateAppWidget(id, v)
            }
            ensureRepeating(context)
        }

        /** تحديث دوري غير موقِظ كل ربع ساعة ما دام الويدجت موجوداً */
        fun ensureRepeating(context: Context) {
            val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            val pi = PendingIntent.getBroadcast(
                context, REQ, Intent(context, RingWidget::class.java).setAction(ACTION_REFRESH),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            am.setInexactRepeating(AlarmManager.RTC, System.currentTimeMillis() + AlarmManager.INTERVAL_FIFTEEN_MINUTES, AlarmManager.INTERVAL_FIFTEEN_MINUTES, pi)
        }

        private fun cancelRepeating(context: Context) {
            val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            val pi = PendingIntent.getBroadcast(
                context, REQ, Intent(context, RingWidget::class.java).setAction(ACTION_REFRESH),
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            ) ?: return
            am.cancel(pi)
        }

        /** وقت الحدث السابق (آخر صلاة أو شروق دخل) */
        private fun previousMillis(context: Context, cfg: Config, now: Long): Long? {
            var best: Long? = null
            for (dayOffset in -1..0) {
                val cal = Calendar.getInstance().apply { timeInMillis = now; add(Calendar.DAY_OF_YEAR, dayOffset) }
                val mins = PrayerTimes.dayMinutes(context, cal, cfg)
                for (m in mins) {
                    val t = PrayerTimes.millisAt(cal, m)
                    if (t <= now && (best == null || t > best)) best = t
                }
            }
            return best
        }

        private fun draw(context: Context, cfg: Config): Bitmap {
            val s = 320
            val bmp = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
            val c = Canvas(bmp)
            val now = System.currentTimeMillis()
            val next = PrayerTimes.next(context, cfg, now)
            val prev = previousMillis(context, cfg, now)
            val frac = if (next != null && prev != null && next.atMillis > prev)
                ((now - prev).toFloat() / (next.atMillis - prev)).coerceIn(0f, 1f) else 0f

            val bg = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Palette.color(cfg.palette) }
            c.drawCircle(s / 2f, s / 2f, s / 2f - 2, bg)
            val stroke = 18f
            val r = RectF(stroke + 10, stroke + 10, s - stroke - 10, s - stroke - 10)
            val track = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE; strokeWidth = stroke; color = Color.argb(48, 246, 241, 230)
            }
            c.drawArc(r, 0f, 360f, false, track)
            val arc = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE; strokeWidth = stroke; strokeCap = Paint.Cap.ROUND; color = Color.rgb(233, 201, 135)
            }
            if (frac > 0.005f) c.drawArc(r, -90f, 360f * frac, false, arc)
            // نقطة رأس الحلقة
            val ang = Math.toRadians((-90 + 360 * frac).toDouble())
            val rad = (s - 2 * (stroke + 10)) / 2f
            val dot = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(255, 244, 214) }
            c.drawCircle((s / 2f + rad * Math.cos(ang)).toFloat(), (s / 2f + rad * Math.sin(ang)).toFloat(), stroke / 2.6f, dot)

            val name = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.rgb(246, 241, 230); textAlign = Paint.Align.CENTER; textSize = 62f
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            }
            val time = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.rgb(233, 201, 135); textAlign = Paint.Align.CENTER; textSize = 40f
            }
            c.drawText(next?.name ?: "", s / 2f, s / 2f + 6, name)
            c.drawText(next?.let { PrayerTimes.format12(it.minuteOfDay) } ?: "", s / 2f, s / 2f + 58, time)
            return bmp
        }
    }

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = updateAll(context)

    override fun onEnabled(context: Context) { ensureRepeating(context) }

    override fun onDisabled(context: Context) { cancelRepeating(context) }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_REFRESH) updateAll(context)
    }
}
