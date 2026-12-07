package com.tumaninah.v2

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.net.wifi.WifiManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat

/**
 * تشغيل إذاعات القرآن المباشرة في الخلفية.
 * يتوقف مؤقتاً عند الأذان (فقدان التركيز الصوتي المؤقت) ويعود بعده، وله مؤقت نوم.
 */
class RadioService : Service() {

    companion object {
        private const val CH = "radio_v1"
        private const val NID = 6300
        const val ACTION_PLAY = "com.tumaninah.v2.RADIO_PLAY"
        const val ACTION_STOP = "com.tumaninah.v2.RADIO_STOP"
        const val ACTION_SLEEP = "com.tumaninah.v2.RADIO_SLEEP"

        @Volatile var name: String = ""
        @Volatile var url: String = ""
        /** idle / buffering / playing / paused / error */
        @Volatile var state: String = "idle"
        @Volatile var sleepAt: Long = 0L
        var listener: ((String) -> Unit)? = null

        fun play(c: Context, url: String, name: String) {
            val i = Intent(c, RadioService::class.java).setAction(ACTION_PLAY).putExtra("url", url).putExtra("name", name)
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i) else c.startService(i)
        }

        fun stop(c: Context) {
            if (state == "idle") return
            try { c.startService(Intent(c, RadioService::class.java).setAction(ACTION_STOP)) } catch (_: Exception) {}
        }

        fun sleep(c: Context, minutes: Int) {
            if (state == "idle") return
            try { c.startService(Intent(c, RadioService::class.java).setAction(ACTION_SLEEP).putExtra("min", minutes)) } catch (_: Exception) {}
        }

        fun json(): String = org.json.JSONObject().put("state", state).put("name", name).put("url", url).put("sleepAt", sleepAt).toString()
    }

    private var player: MediaPlayer? = null
    private var wake: PowerManager.WakeLock? = null
    private var wifi: WifiManager.WifiLock? = null
    private var focus: AudioFocusRequest? = null
    private var pausedByFocus = false
    private val main = Handler(Looper.getMainLooper())
    private val sleepTask = Runnable { stopAll() }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun setState(s: String) { state = s; notifyUi(); listener?.invoke(s) }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_PLAY -> {
                val u = intent.getStringExtra("url") ?: return START_NOT_STICKY
                name = intent.getStringExtra("name") ?: ""
                url = u
                goForeground()
                startPlayer(u)
            }
            ACTION_STOP -> stopAll()
            ACTION_SLEEP -> {
                val m = intent.getIntExtra("min", 0)
                main.removeCallbacks(sleepTask)
                if (m > 0) { sleepAt = System.currentTimeMillis() + m * 60_000L; main.postDelayed(sleepTask, m * 60_000L) } else sleepAt = 0L
                notifyUi(); listener?.invoke(state)
            }
            else -> if (state == "idle") stopSelf()
        }
        return START_NOT_STICKY
    }

    private fun channel() {
        if (Build.VERSION.SDK_INT < 26) return
        val nm = getSystemService(NotificationManager::class.java) ?: return
        nm.createNotificationChannel(NotificationChannel(CH, "إذاعات القرآن", NotificationManager.IMPORTANCE_LOW).apply {
            setSound(null, null); enableVibration(false); setShowBadge(false)
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        })
    }

    private fun build(): Notification {
        channel()
        val stopPi = PendingIntent.getService(this, 6301, Intent(this, RadioService::class.java).setAction(ACTION_STOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val text = when (state) {
            "buffering" -> "جاري الاتصال…"
            "paused" -> "متوقفة مؤقتاً أثناء الأذان"
            "error" -> "تعذّر التشغيل، تأكد من الإنترنت"
            else -> if (sleepAt > 0) "تتوقف تلقائياً بعد " + ((sleepAt - System.currentTimeMillis()) / 60000 + 1) + " دقيقة" else "بث مباشر"
        }
        return NotificationCompat.Builder(this, CH)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle(name.ifBlank { "إذاعة القرآن" })
            .setContentText(text)
            .setOngoing(state != "error")
            .setSilent(true)
            .setShowWhen(false)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(Notifier.openApp(this, "radio", 6302))
            .addAction(R.drawable.ic_stop, "إيقاف", stopPi)
            .build()
    }

    private fun goForeground() {
        val n = build()
        try {
            ServiceCompat.startForeground(this, NID, n,
                if (Build.VERSION.SDK_INT >= 29) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0)
        } catch (_: Exception) { startForeground(NID, n) }
    }

    private fun notifyUi() {
        try { (getSystemService(NotificationManager::class.java))?.notify(NID, build()) } catch (_: Exception) {}
    }

    private val focusListener = AudioManager.OnAudioFocusChangeListener { f ->
        when (f) {
            AudioManager.AUDIOFOCUS_LOSS -> stopAll()
            AudioManager.AUDIOFOCUS_LOSS_TRANSIENT, AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK -> {
                if (player?.isPlaying == true) { player?.pause(); pausedByFocus = true; setState("paused") }
            }
            AudioManager.AUDIOFOCUS_GAIN -> {
                if (pausedByFocus) { pausedByFocus = false; try { player?.start(); setState("playing") } catch (_: Exception) { startPlayer(url) } }
            }
        }
    }

    private fun requestFocus(): Boolean {
        val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        return if (Build.VERSION.SDK_INT >= 26) {
            val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                .setOnAudioFocusChangeListener(focusListener).build()
            focus = req
            am.requestAudioFocus(req) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
        } else {
            @Suppress("DEPRECATION")
            am.requestAudioFocus(focusListener, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
        }
    }

    private fun startPlayer(u: String) {
        releasePlayer()
        requestFocus()
        setState("buffering")
        try {
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            wake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "tumaninah:radio").apply { setReferenceCounted(false); acquire(4 * 60 * 60 * 1000L) }
            val wm = applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
            @Suppress("DEPRECATION")
            wifi = wm.createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "tumaninah:radio").apply { setReferenceCounted(false); acquire() }
        } catch (_: Exception) {}
        val mp = MediaPlayer()
        player = mp
        try {
            mp.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            mp.setDataSource(u)
            mp.setOnPreparedListener { if (player === it) { it.start(); setState("playing") } }
            mp.setOnErrorListener { _, _, _ -> if (player === mp) { releasePlayer(); setState("error") }; true }
            mp.setOnCompletionListener { if (player === it) { releasePlayer(); setState("error") } }
            mp.prepareAsync()
        } catch (_: Exception) {
            releasePlayer(); setState("error")
        }
    }

    private fun releasePlayer() {
        try { player?.reset(); player?.release() } catch (_: Exception) {}
        player = null
        try { wake?.release() } catch (_: Exception) {}
        try { wifi?.release() } catch (_: Exception) {}
        wake = null; wifi = null
    }

    private fun stopAll() {
        main.removeCallbacks(sleepTask)
        sleepAt = 0L
        releasePlayer()
        val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        try {
            if (Build.VERSION.SDK_INT >= 26) focus?.let { am.abandonAudioFocusRequest(it) } else @Suppress("DEPRECATION") am.abandonAudioFocus(focusListener)
        } catch (_: Exception) {}
        state = "idle"; listener?.invoke("idle")
        try { ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE) } catch (_: Exception) {}
        stopSelf()
    }

    override fun onDestroy() {
        main.removeCallbacks(sleepTask)
        releasePlayer()
        if (state != "idle") { state = "idle"; listener?.invoke("idle") }
        super.onDestroy()
    }
}
