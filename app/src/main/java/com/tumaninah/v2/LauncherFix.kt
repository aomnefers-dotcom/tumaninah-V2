package com.tumaninah.v2

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager

/**
 * بعد إزالة خيار تغيير الأيقونة: إن كان المستخدم قد غيّرها سابقاً فالأيقونة الأصلية معطّلة،
 * فنعيد تفعيلها عند تحديث التطبيق أو فتحه حتى لا يختفي التطبيق من الشاشة.
 */
object LauncherFix {
    fun restore(context: Context) {
        try {
            val pm = context.packageManager
            val c = ComponentName(context, "com.tumaninah.v2.MainActivity")
            if (pm.getComponentEnabledSetting(c) == PackageManager.COMPONENT_ENABLED_STATE_DISABLED) {
                pm.setComponentEnabledSetting(c, PackageManager.COMPONENT_ENABLED_STATE_DEFAULT, PackageManager.DONT_KILL_APP)
            }
        } catch (_: Exception) {}
    }
}
