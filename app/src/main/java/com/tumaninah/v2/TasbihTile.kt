package com.tumaninah.v2

import android.content.ComponentName
import android.content.Context
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import androidx.annotation.RequiresApi

/**
 * زر «طمأنينة» في شريط الإعدادات السريعة: كل ضغطة تسبيحة (مثل ويدجت العداد)،
 * ويبيّن الصلاة القادمة. الضغط المطوّل يفتح العداد في التطبيق.
 */
@RequiresApi(Build.VERSION_CODES.N)
class TasbihTile : TileService() {

    companion object {
        fun refresh(context: Context) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return
            try { requestListeningState(context, ComponentName(context, TasbihTile::class.java)) } catch (_: Exception) {}
        }
    }

    override fun onStartListening() {
        super.onStartListening()
        render()
    }

    override fun onTileAdded() {
        super.onTileAdded()
        render()
    }

    override fun onClick() {
        super.onClick()
        CounterWidget.Shared.countOnce(this)
        render()
    }

    private fun render() {
        val t = qsTile ?: return
        try {
            val (name, n) = CounterWidget.Shared.current(this)
            t.state = Tile.STATE_ACTIVE
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                t.label = "$name • $n"
                val nx = PrayerTimes.next(this, ConfigStore.load(this))
                t.subtitle = nx?.let { it.name + " " + PrayerTimes.format12(it.minuteOfDay) } ?: ""
            } else {
                t.label = "$name • $n"
            }
            t.updateTile()
        } catch (_: Exception) {}
    }
}
