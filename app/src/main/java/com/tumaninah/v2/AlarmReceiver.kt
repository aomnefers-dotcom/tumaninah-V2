package com.tumaninah.v2

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.app.NotificationManager
import android.media.AudioManager
import android.os.Build
import java.util.Calendar

class AlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        val cfg = ConfigStore.load(context)
        val sched = intent.getLongExtra(Scheduler.EXTRA_AT, 0L)

        // نجهّز المنبّه الجاي قبل كل شي، حتى لو صار خطأ بعدين
        if (action != Scheduler.ACTION_TEST) {
            try { Scheduler.rescheduleAll(context) } catch (_: Exception) {}
        }
        try { PrayerWidget.updateAll(context) } catch (_: Exception) {}
        try { OngoingCard.update(context) } catch (_: Exception) {}
        if (action == Scheduler.ACTION_TICK || action == Scheduler.ACTION_REPOST) return

        // الهاتف صامت والمستخدم اختار ألا يصله شيء: لا صوت ولا إشعار
        if (action != Scheduler.ACTION_TEST && cfg.silentNone && isSilent(context)) {
            EventLog.add(context, silentLabel(action, intent), sched, "الهاتف صامت: لم يُرسل شيء")
            return
        }

        when (action) {
            Scheduler.ACTION_ADHAN, Scheduler.ACTION_TEST -> {
                val key = intent.getStringExtra(Scheduler.EXTRA_KEY) ?: "dhuhr"
                val name = PrayerTimes.NAMES[key] ?: "الصلاة"
                val isTest = action == Scheduler.ACTION_TEST
                val label = if (isTest) "تجربة الأذان" else "أذان $name"
                if (key == "sunrise" && !isTest) {
                    Notifier.simple(
                        context, Notifier.ID_ADHAN, remCh(context, cfg),
                        "حان وقت الشروق", "انتهى وقت صلاة الفجر", "prayer"
                    )
                    EventLog.add(context, "الشروق", sched, "إشعار")
                    return
                }
                val title = if (isTest) "تجربة الأذان" else "حان الآن موعد أذان $name"
                val body = "${PrayerTimes.region} • حيّ على الصلاة"
                // في التجربة: صوت أذان الصلاة القادمة
                val voiceKey = if (isTest) (PrayerTimes.next(context, cfg)?.key ?: key) else key
                val voice = cfg.voiceFor(voiceKey)
                val sound = when {
                    voice == "custom" -> if (CustomAdhan.exists(context)) CustomAdhan.SOUND else "adhan_qattami"
                    voice in Config.VOICES -> "adhan_$voice"
                    else -> "adhan_qattami"
                }
                val note = play(context, cfg, sound, title, body, Notifier.ID_ADHAN, "repeat")
                EventLog.add(context, label, sched, note)
            }

            Scheduler.ACTION_PRE -> {
                val key = intent.getStringExtra(Scheduler.EXTRA_KEY) ?: return
                val mins = intent.getIntExtra(Scheduler.EXTRA_MINUTES, 0)
                val name = PrayerTimes.NAMES[key] ?: ""
                val note = play(
                    context, cfg, "pre_adhan_baqi_qalil",
                    "بقي القليل على موعد صلاة $name",
                    "هيّئ قلبك لذكر الله • بقي $mins دقائق", Notifier.ID_PRE
                )
                EventLog.add(context, "قبل أذان $name", sched, note)
            }

            Scheduler.ACTION_HOUR, Scheduler.ACTION_HALF -> {
                val isHour = action == Scheduler.ACTION_HOUR
                val label = if (isHour) "أستغفر الله" else "الصلاة على النبي ﷺ"
                val now = Calendar.getInstance()
                val mod = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
                if ((isHour && !cfg.hourEnabled) || (!isHour && !cfg.halfEnabled)) return
                if (cfg.isQuiet(mod)) {
                    EventLog.add(context, label, sched, "وقت الهدوء"); return
                }
                val text = if (isHour) "أستغفرُ الله العظيم وأتوبُ إليه" else "اللهم صلِّ وسلِّم على نبينا محمد"
                val sound = if (isHour) "dhikr_hour_istighfar" else "dhikr_half_salat"
                val note = play(context, cfg, sound, text, "طمأنينة", Notifier.ID_DHIKR)
                EventLog.add(context, label, sched, note)
            }

            Scheduler.ACTION_ADHKAR -> {
                val morning = intent.getStringExtra(Scheduler.EXTRA_KEY) == "fajr"
                val follow = intent.getBooleanExtra(Scheduler.EXTRA_FOLLOW, false)
                val title = if (morning) "أذكار الصباح" else "أذكار المساء"
                if (AdhkarDone.isDoneToday(context, if (morning) "morning" else "evening")) {
                    EventLog.add(context, title + (if (follow) " (تذكير ذكي)" else ""), sched, "لم يُرسل: أُتمّت اليوم")
                    return
                }
                val body = when {
                    follow && morning -> "لم تقرأ أذكار الصباح بعد، وما زال في الوقت متّسع"
                    follow -> "اقترب المغرب ولم تقرأ أذكار المساء بعد"
                    morning -> "حان وقت أذكار الصباح، حصّن يومك بذكر الله"
                    else -> "حان وقت أذكار المساء، حصّن ليلتك بذكر الله"
                }
                Notifier.simple(context, if (morning) 6101 else 6102, remCh(context, cfg), title, body, if (morning) "morning" else "evening")
                EventLog.add(context, title + (if (follow) " (تذكير ذكي)" else ""), sched, "إشعار")
            }

            Scheduler.ACTION_NIGHT -> {
                val mins = intent.getIntExtra(Scheduler.EXTRA_MINUTES, 0)
                val title = if (mins > 0) "يقترب الثلث الأخير من الليل" else "دخل الثلث الأخير من الليل"
                val body = "«ينزل ربنا تبارك وتعالى كل ليلة إلى السماء الدنيا حين يبقى ثلث الليل الآخر، يقول: من يدعوني فأستجيب له، من يسألني فأعطيه، من يستغفرني فأغفر له» (البخاري 1145)"
                Notifier.simple(context, 6104, remCh(context, cfg), title, body, "prayer")
                EventLog.add(context, "الثلث الأخير من الليل", sched, "إشعار")
            }
            Scheduler.ACTION_REMINDER -> {
                val idx = intent.getIntExtra(Scheduler.EXTRA_INDEX, -1)
                val r = cfg.reminders.getOrNull(idx) ?: return
                if (!r.enabled) return
                Notifier.simple(
                    context, Notifier.ID_REMINDER_BASE + idx, remCh(context, cfg),
                    r.title, r.body.ifBlank { "ألا بذكر الله تطمئن القلوب" }, r.section
                )
                EventLog.add(context, r.title, sched, "إشعار")
            }
        }
    }

    private fun silentLabel(action: String, intent: Intent): String {
        val key = intent.getStringExtra(Scheduler.EXTRA_KEY)
        return when (action) {
            Scheduler.ACTION_ADHAN -> if (key == "sunrise") "الشروق" else "أذان " + (PrayerTimes.NAMES[key] ?: "")
            Scheduler.ACTION_PRE -> "قبل أذان " + (PrayerTimes.NAMES[key] ?: "")
            Scheduler.ACTION_HOUR -> "أستغفر الله"
            Scheduler.ACTION_HALF -> "الصلاة على النبي ﷺ"
            Scheduler.ACTION_ADHKAR -> if (key == "fajr") "أذكار الصباح" else "أذكار المساء"
            Scheduler.ACTION_NIGHT -> "الثلث الأخير من الليل"
            else -> "تذكير"
        }
    }

    /** الهاتف صامت بأي طريقة: الصامت، أو الاهتزاز، أو «عدم الإزعاج»، أو صوت الرنين على الصفر */
    private fun isSilent(context: Context): Boolean {
        val am = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        if (am != null) {
            if (am.ringerMode != AudioManager.RINGER_MODE_NORMAL) return true
            try { if (am.getStreamVolume(AudioManager.STREAM_RING) == 0) return true } catch (_: Exception) {}
        }
        if (Build.VERSION.SDK_INT >= 23) {
            val nm = context.getSystemService(NotificationManager::class.java)
            if (nm != null && nm.currentInterruptionFilter > NotificationManager.INTERRUPTION_FILTER_ALL) return true
        }
        return false
    }
    /** قناة التذكيرات: بلا صوت إن كان الهاتف صامتاً */
    private fun remCh(context: Context, cfg: Config) =
        if (cfg.respectSilent && isSilent(context)) Notifier.CH_SILENT else Notifier.CH_REMINDER

    /** يشغّل الصوت، ويرجّع وصف شنو صار (للسجل) */
    private fun play(context: Context, cfg: Config, sound: String, title: String, body: String, notifId: Int, section: String = "prayer"): String {
        if (cfg.respectSilent && isSilent(context)) {
            // الموبايل صامت: إشعار فقط (مع اهتزاز إذا مفعّل)
            Notifier.simple(context, notifId, Notifier.CH_SILENT, title, body, section)
            if (cfg.vibrate) Notifier.vibrate(context, longArrayOf(0, 350, 200, 350), strong = true)
            return "الهاتف صامت: إشعار فقط"
        }
        val ok = AudioService.start(context, sound, title, body, notifId, AudioService.USAGE_ADHAN, section)
        return if (ok) "صوت" else "النظام منع الصوت: إشعار فقط"
    }
}
