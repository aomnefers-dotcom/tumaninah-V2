package com.tumaninah.v2

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView

/** البث المباشر للحرمين: مشغّل بملء الشاشة يدعم التدوير */
class LiveActivity : Activity() {

    companion object {
        const val EXTRA_URL = "url"
        const val EXTRA_TITLE = "title"
        fun open(context: Context, url: String, title: String) {
            context.startActivity(Intent(context, LiveActivity::class.java).apply {
                putExtra(EXTRA_URL, url); putExtra(EXTRA_TITLE, title)
                if (context !is Activity) addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            })
        }
    }

    private var player: ExoPlayer? = null
    private lateinit var spinner: ProgressBar
    private lateinit var errorBox: LinearLayout
    private lateinit var playerView: PlayerView
    private var url = ""

    private fun dp(v: Int) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics).toInt()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        url = intent.getStringExtra(EXTRA_URL) ?: ""
        val title = intent.getStringExtra(EXTRA_TITLE) ?: "البث المباشر"
        if (!url.startsWith("https://")) { finish(); return }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window.statusBarColor = Color.BLACK
        window.navigationBarColor = Color.BLACK

        // نوقف الإذاعة والأذان إن كانا يعملان حتى لا يختلط الصوت
        try { RadioService.stop(this) } catch (_: Exception) {}

        val root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }
        playerView = PlayerView(this).apply {
            layoutParams = FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            useController = true
            setShowNextButton(false); setShowPreviousButton(false)
            setShowFastForwardButton(false); setShowRewindButton(false)
            controllerShowTimeoutMs = 2500
        }
        root.addView(playerView)

        val head = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            layoutDirection = View.LAYOUT_DIRECTION_RTL
            setPadding(dp(16), dp(14), dp(16), dp(14))
            setBackgroundColor(0x66000000)
        }
        val dot = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(dp(9), dp(9)).apply { marginEnd = dp(8) }
            background = android.graphics.drawable.GradientDrawable().apply { shape = android.graphics.drawable.GradientDrawable.OVAL; setColor(0xFFD9534F.toInt()) }
        }
        val label = TextView(this).apply {
            text = "مباشر • $title"
            setTextColor(0xFFF6F1E6.toInt()); textSize = 15f; typeface = Typeface.DEFAULT_BOLD
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        }
        val close = TextView(this).apply {
            text = "✕"; setTextColor(0xFFF6F1E6.toInt()); textSize = 20f
            setPadding(dp(10), dp(2), dp(4), dp(2))
            setOnClickListener { finish() }
        }
        head.addView(dot); head.addView(label); head.addView(close)
        root.addView(head, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP))
        playerView.setControllerVisibilityListener(PlayerView.ControllerVisibilityListener { v -> head.visibility = v })

        spinner = ProgressBar(this).apply { isIndeterminate = true }
        root.addView(spinner, FrameLayout.LayoutParams(dp(48), dp(48), Gravity.CENTER))

        errorBox = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; visibility = View.GONE
        }
        val msg = TextView(this).apply {
            text = "تعذّر تشغيل البث الآن.\nتأكّد من اتصال الإنترنت ثم أعد المحاولة."
            setTextColor(0xFFF6F1E6.toInt()); textSize = 16f; gravity = Gravity.CENTER
            setLineSpacing(0f, 1.3f)
        }
        val retry = Button(this).apply { text = "إعادة المحاولة"; setOnClickListener { start() } }
        errorBox.addView(msg); errorBox.addView(retry, LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(16) })
        root.addView(errorBox, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER))

        setContentView(root)
        start()
    }

    private fun start() {
        errorBox.visibility = View.GONE
        spinner.visibility = View.VISIBLE
        player?.release()
        val p = ExoPlayer.Builder(this).build()
        player = p
        playerView.player = p
        p.addListener(object : Player.Listener {
            override fun onPlaybackStateChanged(state: Int) {
                spinner.visibility = if (state == Player.STATE_BUFFERING) View.VISIBLE else View.GONE
            }
            override fun onPlayerError(error: PlaybackException) {
                spinner.visibility = View.GONE
                errorBox.visibility = View.VISIBLE
            }
        })
        p.setMediaItem(MediaItem.fromUri(url))
        p.playWhenReady = true
        p.prepare()
    }

    override fun onStop() {
        super.onStop()
        player?.pause()
    }

    override fun onStart() {
        super.onStart()
        player?.let { if (it.playbackState != Player.STATE_IDLE) { it.seekToDefaultPosition(); it.play() } }
    }

    override fun onDestroy() {
        player?.release(); player = null
        super.onDestroy()
    }
}
