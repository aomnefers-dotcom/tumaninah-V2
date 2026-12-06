package com.tumaninah.v2

import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.media.VolumeProvider
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

/**
 * خدمة تشغيل الأذان والمقاطع الصوتية. تشتغل كخدمة أمامية حتى ما يقطعها النظام
 * بنص الأذان، وإشعارها فيه زر «إيقاف».
 */
class AudioService : Service() {

    companion object {
        const val ACTION_PLAY = "com.tumaninah.v2.PLAY"
        const val ACTION_STOP = "com.tumaninah.v2.STOP"
        const val USAGE_ADHAN = 1
        const val USAGE_CLIP = 2
        const val USAGE_PREVIEW = 3

        @Volatile var isPlaying: Boolean = false
            private set

        fun start(context: Context, sound: String, title: String, body: String, notifId: Int, usage: Int, section: String = "prayer"): Boolean {
            val i = Intent(context, AudioService::class.java).apply {
                action = ACTION_PLAY
                putExtra("sound", sound)
                putExtra("title", title)
                putExtra("body", body)
                putExtra("id", notifId)
                putExtra("usage", usage)
                putExtra("section", section)
            }
            return try {
                ContextCompat.startForegroundService(context, i)
                true
            } catch (_: Exception) {
                // إذا رفض النظام تشغيل الخدمة، على الأقل يطلع إشعار بصوت
                Notifier.simple(context, notifId, Notifier.CH_REMINDER, title, body, "prayer")
                false
            }
        }

        fun stop(context: Context) {
            try {
                context.startService(Intent(context, AudioService::class.java).setAction(ACTION_STOP))
            } catch (_: Exception) {
            }
        }
    }

    private var player: MediaPlayer? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var focusRequest: AudioFocusRequest? = null

    // ---------- الإيقاف السريع: زر الصوت أو هزّ الجهاز ----------
    private var session: MediaSession? = null
    private var volumeReceiver: BroadcastReceiver? = null
    private var sensorManager: SensorManager? = null
    private var shakeListener: SensorEventListener? = null
    private var startedAt = 0L

    private fun startStoppers() {
        val cfg = ConfigStore.load(this)
        startedAt = System.currentTimeMillis()

        if (cfg.stopByVolume) {
            // 1) جلسة وسائط نشطة: أي ضغطة على زر الصوت (رفع أو خفض) توصلنا حتى والشاشة مقفلة
            try {
                val s = MediaSession(this, "tumaninah-stop")
                s.setPlaybackToRemote(object : VolumeProvider(VolumeProvider.VOLUME_CONTROL_RELATIVE, 100, 50) {
                    override fun onAdjustVolume(direction: Int) {
                        quickStop()
                    }
                })
                s.setPlaybackState(
                    PlaybackState.Builder()
                        .setState(PlaybackState.STATE_PLAYING, 0L, 1f)
                        .setActions(PlaybackState.ACTION_STOP or PlaybackState.ACTION_PAUSE)
                        .build()
                )
                s.setCallback(object : MediaSession.Callback() {
                    override fun onStop() = quickStop()
                    override fun onPause() = quickStop()
                })
                s.isActive = true
                session = s
            } catch (_: Exception) {
            }
            // 2) احتياط: تغيّر مستوى الصوت من أي زر
            try {
                val r = object : BroadcastReceiver() {
                    override fun onReceive(c: Context?, i: Intent?) {
                        if (System.currentTimeMillis() - startedAt > 700) quickStop()
                    }
                }
                val f = IntentFilter("android.media.VOLUME_CHANGED_ACTION")
                if (Build.VERSION.SDK_INT >= 33) registerReceiver(r, f, Context.RECEIVER_NOT_EXPORTED)
                else registerReceiver(r, f)
                volumeReceiver = r
            } catch (_: Exception) {
            }
        }

        if (cfg.stopByShake) {
            // هزّتان قويتان خلال ثانية = إيقاف (حتى ما ينكتم من حركة عادية بالجيب)
            try {
                val sm = getSystemService(Context.SENSOR_SERVICE) as SensorManager
                val acc = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
                if (acc != null) {
                    val l = object : SensorEventListener {
                        private var lastShake = 0L
                        override fun onSensorChanged(e: SensorEvent) {
                            val gx = e.values[0] / SensorManager.GRAVITY_EARTH
                            val gy = e.values[1] / SensorManager.GRAVITY_EARTH
                            val gz = e.values[2] / SensorManager.GRAVITY_EARTH
                            val g = Math.sqrt((gx * gx + gy * gy + gz * gz).toDouble())
                            if (g > 2.4) {
                                val now = System.currentTimeMillis()
                                if (now - startedAt < 800) return
                                if (lastShake in (now - 1000)..(now - 120)) quickStop()
                                lastShake = now
                            }
                        }
                        override fun onAccuracyChanged(s: Sensor?, a: Int) {}
                    }
                    sm.registerListener(l, acc, SensorManager.SENSOR_DELAY_GAME)
                    sensorManager = sm
                    shakeListener = l
                }
            } catch (_: Exception) {
            }
        }
    }

    private fun stopStoppers() {
        try { session?.isActive = false; session?.release() } catch (_: Exception) {}
        session = null
        try { volumeReceiver?.let { unregisterReceiver(it) } } catch (_: Exception) {}
        volumeReceiver = null
        try { shakeListener?.let { sensorManager?.unregisterListener(it) } } catch (_: Exception) {}
        shakeListener = null
        sensorManager = null
    }

    private fun quickStop() {
        android.os.Handler(mainLooper).post { finish() }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            finish()
            return START_NOT_STICKY
        }
        val sound = intent?.getStringExtra("sound") ?: "adhan_qattami"
        val title = intent?.getStringExtra("title") ?: "طمأنينة"
        val body = intent?.getStringExtra("body") ?: ""
        val id = intent?.getIntExtra("id", Notifier.ID_ADHAN) ?: Notifier.ID_ADHAN
        val usage = intent?.getIntExtra("usage", USAGE_ADHAN) ?: USAGE_ADHAN

        val section = intent?.getStringExtra("section") ?: "prayer"
        val notification = Notifier.playing(this, title, body, id, section)
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ServiceCompat.startForeground(
                    this, id, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                )
            } else {
                startForeground(id, notification)
            }
        } catch (_: Exception) {
            stopSelf()
            return START_NOT_STICKY
        }

        playSound(sound, usage)
        return START_NOT_STICKY
    }

    private fun playSound(name: String, usage: Int) {
        stopStoppers()
        releasePlayer()
        val custom = name == CustomAdhan.SOUND
        val resId = if (custom) 0 else resources.getIdentifier(name, "raw", packageName)
        if (!custom && resId == 0) {
            finish(); return
        }
        if (custom && !CustomAdhan.exists(this)) {
            finish(); return
        }
        val attrs = AudioAttributes.Builder()
            .setUsage(
                when (usage) {
                    USAGE_ADHAN -> AudioAttributes.USAGE_ALARM
                    USAGE_PREVIEW -> AudioAttributes.USAGE_MEDIA
                    else -> AudioAttributes.USAGE_NOTIFICATION_EVENT
                }
            )
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build()

        try {
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "tumaninah:audio").apply {
                setReferenceCounted(false)
                acquire(6 * 60 * 1000L)
            }
        } catch (_: Exception) {
        }

        requestFocus(attrs)

        try {
            val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val mp: MediaPlayer? = if (custom) {
                MediaPlayer().apply {
                    setAudioAttributes(attrs)
                    setDataSource(CustomAdhan.file(this@AudioService).absolutePath)
                    prepare()
                }
            } else {
                MediaPlayer.create(this, resId, attrs, am.generateAudioSessionId())
            }
            if (mp == null) {
                finish(); return
            }
            player = mp
            isPlaying = true
            mp.setOnCompletionListener { finish() }
            mp.setOnErrorListener { _, _, _ -> finish(); true }
            mp.start()
            startStoppers()
        } catch (_: Exception) {
            finish()
        }
    }

    private fun requestFocus(attrs: AudioAttributes) {
        val am = getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(attrs)
                    .build()
                focusRequest = req
                am.requestAudioFocus(req)
            } else {
                @Suppress("DEPRECATION")
                am.requestAudioFocus(null, AudioManager.STREAM_ALARM, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
            }
        } catch (_: Exception) {
        }
    }

    private fun abandonFocus() {
        val am = getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                focusRequest?.let { am.abandonAudioFocusRequest(it) }
            } else {
                @Suppress("DEPRECATION")
                am.abandonAudioFocus(null)
            }
        } catch (_: Exception) {
        }
        focusRequest = null
    }

    private fun releasePlayer() {
        try {
            player?.let {
                if (it.isPlaying) it.stop()
                it.release()
            }
        } catch (_: Exception) {
        }
        player = null
        isPlaying = false
    }

    private fun finish() {
        stopStoppers()
        releasePlayer()
        abandonFocus()
        try {
            if (wakeLock?.isHeld == true) wakeLock?.release()
        } catch (_: Exception) {
        }
        wakeLock = null
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        stopStoppers()
        releasePlayer()
        abandonFocus()
        try {
            if (wakeLock?.isHeld == true) wakeLock?.release()
        } catch (_: Exception) {
        }
        super.onDestroy()
    }
}
