package com.tumaninah.v2

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import java.util.Calendar

class AlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        val cfg = ConfigStore.load(context)

        // نجهّز المنبّه الجاي قبل كل شي، حتى لو صار خطأ بعدين
        if (action != Scheduler.ACTION_TEST) {
            try { Scheduler.rescheduleAll(context) } catch (_: Exception) {}
        }
        try { PrayerWidget.updateAll(context) } catch (_: Exception) {}

        when (action) {
            Scheduler.ACTION_ADHAN, Scheduler.ACTION_TEST -> {
                val key = intent.getStringExtra(Scheduler.EXTRA_KEY) ?: "dhuhr"
                val name = PrayerTimes.NAMES[key] ?: "الصلاة"
                val isTest = action == Scheduler.ACTION_TEST
                if (key == "sunrise" && !isTest) {
                    Notifier.simple(
                        context, Notifier.ID_ADHAN, Notifier.CH_REMINDER,
                        "حان وقت الشروق", "انتهى وقت صلاة الفجر", "prayer"
                    )
                    return
                }
                val title = if (isTest) "تجربة الأذان" else "حان الآن موعد أذان $name"
                val body = "${PrayerTimes.region} • حيّ على الصلاة"
                val sound = if (cfg.adhanStyle == "madinah") "adhan_madinah" else "adhan_qattami"
                play(context, cfg, sound, title, body, Notifier.ID_ADHAN, AudioService.USAGE_ADHAN)
            }

            Scheduler.ACTION_PRE -> {
                val key = intent.getStringExtra(Scheduler.EXTRA_KEY) ?: return
                val mins = intent.getIntExtra(Scheduler.EXTRA_MINUTES, 0)
                val name = PrayerTimes.NAMES[key] ?: ""
                play(
                    context, cfg, "pre_adhan_baqi_qalil",
                    "باقي $mins دقيقة على أذان $name", PrayerTimes.region,
                    Notifier.ID_PRE, AudioService.USAGE_CLIP
                )
            }

            Scheduler.ACTION_HOUR, Scheduler.ACTION_HALF -> {
                val now = Calendar.getInstance()
                val mod = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
                if (cfg.isQuiet(mod)) return
                val isHour = action == Scheduler.ACTION_HOUR
                if (isHour && !cfg.hourEnabled) return
                if (!isHour && !cfg.halfEnabled) return
                val text = if (isHour) "أستغفرُ الله العظيم وأتوبُ إليه" else "اللهم صلِّ وسلِّم على نبينا محمد"
                val sound = if (isHour) "dhikr_hour_istighfar" else "dhikr_half_salat"
                play(context, cfg, sound, text, "طمأنينة", Notifier.ID_DHIKR, AudioService.USAGE_CLIP)
            }

            Scheduler.ACTION_REMINDER -> {
                val idx = intent.getIntExtra(Scheduler.EXTRA_INDEX, -1)
                val r = cfg.reminders.getOrNull(idx) ?: return
                if (!r.enabled) return
                Notifier.simple(
                    context, Notifier.ID_REMINDER_BASE + idx, Notifier.CH_REMINDER,
                    r.title, r.body.ifBlank { "ألا بذكر الله تطمئن القلوب" }, r.section
                )
            }
        }
    }

    private fun isSilent(context: Context): Boolean {
        val am = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return false
        return am.ringerMode != AudioManager.RINGER_MODE_NORMAL
    }

    private fun play(
        context: Context, cfg: Config, sound: String, title: String, body: String,
        notifId: Int, usage: Int
    ) {
        if (cfg.respectSilent && isSilent(context)) {
            // الموبايل صامت: إشعار فقط (مع اهتزاز إذا مفعّل)
            Notifier.simple(context, notifId, Notifier.CH_SILENT, title, body, "prayer")
            if (cfg.vibrate) Notifier.vibrate(context, longArrayOf(0, 350, 200, 350))
            return
        }
        AudioService.start(context, sound, title, body, notifId, usage)
    }
}
