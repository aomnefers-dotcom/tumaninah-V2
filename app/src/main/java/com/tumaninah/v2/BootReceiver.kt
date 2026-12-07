package com.tumaninah.v2

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** بعد إعادة تشغيل الموبايل أو تغيير الوقت أو تحديث التطبيق: نرجّع كل المنبّهات */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        try { LauncherFix.restore(context) } catch (_: Exception) {}
        try { Scheduler.rescheduleAll(context) } catch (_: Exception) {}
        try { PrayerWidget.updateAll(context) } catch (_: Exception) {}
        try { OngoingCard.update(context) } catch (_: Exception) {}
        try { LockCounter.show(context) } catch (_: Exception) {}
    }
}
