package com.tumaninah.v2

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

object Notifier {
    const val CH_ADHAN = "adhan_v2"        // الأذان والتنبيهات الصوتية (الصوت من التطبيق نفسه)
    const val CH_REMINDER = "reminders_v2" // تذكيرات عادية بصوت الإشعار
    const val CH_SILENT = "silent_v2"      // وقت الصامت

    const val ID_ADHAN = 5001
    const val ID_PRE = 5002
    const val ID_DHIKR = 5003
    const val ID_REMINDER_BASE = 6000

    fun ensureChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = context.getSystemService(NotificationManager::class.java) ?: return
        val adhan = NotificationChannel(CH_ADHAN, "الأذان", NotificationManager.IMPORTANCE_HIGH).apply {
            description = "إشعار الأذان والتنبيه قبله والأذكار الصوتية"
            setSound(null, null)
            enableVibration(false)
        }
        val rem = NotificationChannel(CH_REMINDER, "التذكيرات", NotificationManager.IMPORTANCE_DEFAULT).apply {
            description = "تذكيرات الأذكار التي تضيفها"
        }
        val silent = NotificationChannel(CH_SILENT, "وقت الصامت", NotificationManager.IMPORTANCE_DEFAULT).apply {
            description = "إشعار من دون صوت حين يكون الهاتف صامتاً"
            setSound(null, null)
            enableVibration(false)
        }
        nm.createNotificationChannels(listOf(adhan, rem, silent))
    }

    fun openApp(context: Context, section: String?, req: Int): PendingIntent {
        val i = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            if (!section.isNullOrBlank()) putExtra(MainActivity.EXTRA_SECTION, section)
        }
        return PendingIntent.getActivity(
            context, req, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    fun canPost(context: Context): Boolean {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) return false
        return NotificationManagerCompat.from(context).areNotificationsEnabled()
    }

    fun simple(context: Context, id: Int, channel: String, title: String, body: String, section: String?) {
        ensureChannels(context)
        if (!canPost(context)) return
        val n = NotificationCompat.Builder(context, channel)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setColor(0xFF1F5A4A.toInt())
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(openApp(context, section, id))
            .build()
        try {
            NotificationManagerCompat.from(context).notify(id, n)
        } catch (_: SecurityException) {
        }
    }

    fun playing(context: Context, title: String, body: String, id: Int, section: String = "prayer"): Notification {
        ensureChannels(context)
        val stop = PendingIntent.getService(
            context, id + 100,
            Intent(context, AudioService::class.java).setAction(AudioService.ACTION_STOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        return NotificationCompat.Builder(context, CH_ADHAN)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle(title)
            .setContentText(body)
            .setColor(0xFF1F5A4A.toInt())
            .setOngoing(true)
            .setSubText("للإيقاف: زر الصوت أو هزّ الجهاز")
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(openApp(context, section, id))
            .setDeleteIntent(stop)
            .addAction(R.drawable.ic_stop, "إيقاف", stop)
            .build()
    }

    /** اهتزاز. strong = بأقوى شدة يسمح بيها الجهاز */
    fun vibrate(context: Context, pattern: LongArray, strong: Boolean = false) {
        try {
            val v: Vibrator? = if (Build.VERSION.SDK_INT >= 31) {
                (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            }
            if (v == null || !v.hasVibrator()) return
            if (Build.VERSION.SDK_INT >= 26) {
                val effect = if (v.hasAmplitudeControl()) {
                    val amp = if (strong) 255 else 180
                    val amps = IntArray(pattern.size) { i -> if (i % 2 == 0) 0 else amp }
                    VibrationEffect.createWaveform(pattern, amps, -1)
                } else {
                    VibrationEffect.createWaveform(pattern, -1)
                }
                v.vibrate(effect)
            } else {
                @Suppress("DEPRECATION")
                v.vibrate(pattern, -1)
            }
        } catch (_: Exception) {
        }
    }
}
