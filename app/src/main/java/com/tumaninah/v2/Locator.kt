package com.tumaninah.v2

import android.annotation.SuppressLint
import android.content.Context
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper

/** تحديد الموقع الحالي بدقة: يطلب قراءة جديدة من GPS والشبكة، ويأخذ الأدق خلال مهلة قصيرة */
object Locator {
    @SuppressLint("MissingPermission")
    fun locate(context: Context, done: (Location?) -> Unit) {
        val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return done(null)
        val main = Handler(Looper.getMainLooper())
        val providers = listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
            .filter { try { lm.isProviderEnabled(it) } catch (_: Exception) { false } }
        // آخر موقع معروف حديث (خلال ٣ دقائق) بدقة جيدة يكفي
        val last = providers.mapNotNull { try { lm.getLastKnownLocation(it) } catch (_: Exception) { null } }
            .filter { System.currentTimeMillis() - it.time < 3 * 60_000 }
            .minByOrNull { it.accuracy }
        if (last != null && last.accuracy <= 50f) return done(last)
        if (providers.isEmpty()) return done(last)

        var best: Location? = last
        var finished = false
        val listeners = mutableListOf<LocationListener>()
        fun finish() {
            if (finished) return
            finished = true
            listeners.forEach { try { lm.removeUpdates(it) } catch (_: Exception) {} }
            if (best == null) best = (listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
                .mapNotNull { try { lm.getLastKnownLocation(it) } catch (_: Exception) { null } }
                .maxByOrNull { it.time })
            done(best)
        }
        for (p in providers) {
            val l = object : LocationListener {
                override fun onLocationChanged(loc: Location) {
                    if (best == null || loc.accuracy < best!!.accuracy) best = loc
                    if (loc.accuracy <= 25f) main.post { finish() }
                }
                @Deprecated("") override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
                override fun onProviderEnabled(provider: String) {}
                override fun onProviderDisabled(provider: String) {}
            }
            listeners.add(l)
            try { lm.requestLocationUpdates(p, 1000L, 0f, l, Looper.getMainLooper()) } catch (_: Exception) {}
        }
        // مهلة: ١٥ ثانية، ثم نأخذ أدق ما وصل
        main.postDelayed({ finish() }, 15_000)
    }

    fun enabled(context: Context): Boolean {
        val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return false
        return if (Build.VERSION.SDK_INT >= 28) lm.isLocationEnabled
        else try { lm.isProviderEnabled(LocationManager.GPS_PROVIDER) || lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER) } catch (_: Exception) { false }
    }
}
