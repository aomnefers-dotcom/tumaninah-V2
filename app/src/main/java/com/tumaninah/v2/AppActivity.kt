package com.tumaninah.v2

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.util.Base64
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.FileProvider
import androidx.print.PrintHelper
import org.json.JSONObject
import java.io.File

class AppActivity : Activity() {

    companion object {
        const val EXTRA_SECTION = "section"
        private const val REQ_NOTIF = 41
        private const val REQ_PICK_ADHAN = 42
        private const val REQ_MIC = 43
        private const val REQ_LOC = 44
        private const val REQ_FILE = 45
    }

    private lateinit var web: WebView
    private var recognizer: android.speech.SpeechRecognizer? = null
    /** اختيار ملف (الصورة الشخصية في المجتمع) */
    private var fileCb: android.webkit.ValueCallback<Array<Uri>>? = null
    @Volatile private var pendingSection: String? = null
    /** صفحة الطباعة تبقى محفوظة حتى تنتهي الطباعة */
    private var printWeb: WebView? = null

    @SuppressLint("SetJavaScriptEnabled", "AddJavascriptInterface")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Notifier.ensureChannels(this)
        LauncherFix.restore(this)
        LockCounter.show(this)
        pendingSection = sectionOf(intent)

        web = WebView(this)
        web.setBackgroundColor(Color.parseColor("#F3EFE6"))
        web.overScrollMode = View.OVER_SCROLL_NEVER
        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = true
            textZoom = 100
            setSupportZoom(false)
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(view: WebView?, cb: android.webkit.ValueCallback<Array<Uri>>?, params: FileChooserParams?): Boolean {
                fileCb?.onReceiveValue(null)
                fileCb = cb
                return try {
                    val i = Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*")
                    startActivityForResult(Intent.createChooser(i, "اختيار صورة"), REQ_FILE)
                    true
                } catch (_: Exception) {
                    fileCb = null
                    false
                }
            }
        }
        web.webViewClient = object : WebViewClient() {
            /** خطوط صفحات المصحف تُخدَم من الملفات المحفوظة (وتُنزّل عند الحاجة) بعيداً عن الواجهة */
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): android.webkit.WebResourceResponse? {
                val u = request.url
                // تلاوة آية عبر التطبيق مع ترويسة CORS (لتصدير فيديو الريلز)
                if (u.host == "audio.tumaninah.app") return ReelMedia.ayahResponse(this@AppActivity, u.path ?: "")
                if (u.host != "qpc.tumaninah.app") return null
                val m = Regex("p(\\d{3})\\.woff2").find(u.path ?: "") ?: return null
                val p = m.groupValues[1].toInt()
                val f = QpcFonts.ensureSync(this@AppActivity, p) ?: return android.webkit.WebResourceResponse("text/plain", null, 404, "Not Found", mapOf("Access-Control-Allow-Origin" to "*"), null)
                return android.webkit.WebResourceResponse("font/woff2", null, 200, "OK",
                    mapOf("Access-Control-Allow-Origin" to "*", "Cache-Control" to "max-age=31536000"), java.io.FileInputStream(f))
            }
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                if (url.scheme == "file") return false
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, url)); true
                } catch (_: Exception) {
                    true
                }
            }
        }
        web.addJavascriptInterface(Bridge(), "Native")
        setContentView(web)
        web.loadUrl("file:///android_asset/www/index.html")

        try { Scheduler.rescheduleAll(this) } catch (_: Exception) {}
        try { PrayerWidget.updateAll(this) } catch (_: Exception) {}
        try { OngoingCard.update(this) } catch (_: Exception) {}
    }

    /** القسم المطلوب فتحه: من إشعار أو اختصار، أو «العداد» عند الضغط المطوّل على زر الشريط العلوي */
    private fun sectionOf(i: Intent?): String? {
        if (i?.action == "android.service.quicksettings.action.QS_TILE_PREFERENCES") return "tasbih"
        return i?.getStringExtra(EXTRA_SECTION)
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        val s = sectionOf(intent)
        if (!s.isNullOrBlank()) {
            pendingSection = s
            js("window.App && App.openFromNative()")
        }
    }

    override fun onResume() {
        super.onResume()
        try { OngoingCard.update(this) } catch (_: Exception) {}
        js("window.App && App.onResume()")
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        web.evaluateJavascript("(window.App && App.back()) ? '1' : '0'") { result ->
            if (result == null || !result.contains("1")) {
                @Suppress("DEPRECATION")
                super.onBackPressed()
            }
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQ_FILE) {
            val r = if (resultCode == RESULT_OK && data?.data != null) arrayOf(data.data!!) else null
            fileCb?.onReceiveValue(r)
            fileCb = null
            return
        }
        if (requestCode != REQ_PICK_ADHAN) return
        val uri = data?.data
        if (resultCode != RESULT_OK || uri == null) {
            js("window.App && App.onAdhanPicked(false, '')"); return
        }
        Thread {
            val err = CustomAdhan.import(this, uri)
            val msg = org.json.JSONObject.quote(err ?: CustomAdhan.name(this))
            js("window.App && App.onAdhanPicked(" + (err == null) + ", " + msg + ")")
        }.start()
    }

    override fun onDestroy() {
        try { recognizer?.destroy() } catch (_: Exception) {}
        recognizer = null
        super.onDestroy()
    }

    override fun onPause() {
        super.onPause()
        try { recognizer?.cancel() } catch (_: Exception) {}
        js("window.T && T.sr && T.sr.onPaused && T.sr.onPaused()")
    }

    /** يبدأ الاستماع: النتائج الجزئية والنهائية ترجع لـ T.sr في الواجهة */
    private fun startSpeech(lang: String) {
        if (!android.speech.SpeechRecognizer.isRecognitionAvailable(this)) {
            js("window.T && T.sr && T.sr.onError(-1)"); return
        }
        if (recognizer == null) {
            recognizer = android.speech.SpeechRecognizer.createSpeechRecognizer(this).apply {
                setRecognitionListener(object : android.speech.RecognitionListener {
                    override fun onReadyForSpeech(params: Bundle?) { js("window.T && T.sr && T.sr.onReady()") }
                    override fun onBeginningOfSpeech() {}
                    override fun onRmsChanged(rmsdB: Float) {}
                    override fun onBufferReceived(buffer: ByteArray?) {}
                    override fun onEndOfSpeech() {}
                    override fun onError(error: Int) { js("window.T && T.sr && T.sr.onError(" + error + ")") }
                    override fun onResults(results: Bundle?) { send("onFinal", results) }
                    override fun onPartialResults(partialResults: Bundle?) { send("onPartial", partialResults) }
                    override fun onEvent(eventType: Int, params: Bundle?) {}
                })
            }
        }
        val i = Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, lang)
            putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang)
            putExtra(android.speech.RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            putExtra(android.speech.RecognizerIntent.EXTRA_MAX_RESULTS, 3)
            putExtra(android.speech.RecognizerIntent.EXTRA_CALLING_PACKAGE, packageName)
            putExtra("android.speech.extra.SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS", 4000)
            putExtra("android.speech.extra.SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS", 4000)
        }
        try { recognizer?.startListening(i) } catch (_: Exception) { js("window.T && T.sr && T.sr.onError(5)") }
    }

    private fun send(fn: String, b: Bundle?) {
        val list = b?.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION) ?: arrayListOf()
        val arr = org.json.JSONArray()
        list.forEach { arr.put(it) }
        js("window.T && T.sr && T.sr." + fn + "(" + arr.toString() + ")")
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQ_LOC) {
            val ok = grantResults.any { it == PackageManager.PERMISSION_GRANTED }
            if (ok) doLocate() else js("window.T && T.onLocate && T.onLocate(false, 0, 0, 0, 'denied')")
            return
        }
        if (requestCode == REQ_MIC) {
            val ok = grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED
            js("window.T && T.sr && T.sr.onPerm(" + ok + ")")
            return
        }
        js("window.App && App.onResume()")
    }

    private fun doLocate() {
        if (!Locator.enabled(this)) { js("window.T && T.onLocate && T.onLocate(false, 0, 0, 0, 'off')"); return }
        Locator.locate(this) { loc ->
            if (loc == null) js("window.T && T.onLocate && T.onLocate(false, 0, 0, 0, 'fail')")
            else js("window.T && T.onLocate && T.onLocate(true, " + loc.latitude + ", " + loc.longitude + ", " + loc.accuracy + ", '')")
        }
    }

    private fun js(code: String) {
        runOnUiThread {
            try { web.evaluateJavascript(code, null) } catch (_: Exception) {}
        }
    }

    /** الجسر بين الواجهة (JavaScript) والأندرويد */
    inner class Bridge {
        private val ctx: Context get() = this@AppActivity

        @JavascriptInterface
        fun saveConfig(json: String) {
            ConfigStore.save(ctx, json)
            try { Scheduler.rescheduleAll(ctx) } catch (_: Exception) {}
            try { PrayerWidget.updateAll(ctx) } catch (_: Exception) {}
            try { OngoingCard.update(ctx) } catch (_: Exception) {}
        }

        @JavascriptInterface
        fun status(): String {
            val pm = ctx.getSystemService(Context.POWER_SERVICE) as PowerManager
            val battery = if (Build.VERSION.SDK_INT >= 23) pm.isIgnoringBatteryOptimizations(ctx.packageName) else true
            val o = JSONObject()
            o.put("notifications", Notifier.canPost(ctx))
            o.put("exact", Scheduler.canExact(ctx))
            o.put("battery", battery)
            o.put("playing", AudioService.isPlaying)
            o.put("sdk", Build.VERSION.SDK_INT)
            o.put("maker", Build.MANUFACTURER ?: "")
            o.put("version", try {
                ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName
            } catch (_: Exception) { "" })
            return o.toString()
        }

        @JavascriptInterface
        fun askNotifications() {
            runOnUiThread {
                if (Build.VERSION.SDK_INT >= 33 &&
                    checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                ) {
                    requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), REQ_NOTIF)
                } else if (!NotificationManagerCompat.from(ctx).areNotificationsEnabled()) {
                    openSettings(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                        .putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
                }
            }
        }

        @JavascriptInterface
        fun openExactAlarm() {
            if (Build.VERSION.SDK_INT >= 31) {
                openSettings(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:$packageName")))
            }
        }

        @SuppressLint("BatteryLife")
        @JavascriptInterface
        fun askBattery() {
            if (Build.VERSION.SDK_INT >= 23) {
                openSettings(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName")))
            }
        }

        @JavascriptInterface
        fun openAppSettings() {
            openSettings(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
        }

        @JavascriptInterface
        fun preview(sound: String) {
            val allowed = Config.VOICES.map { "adhan_$it" }.toSet() + setOf("pre_adhan_baqi_qalil", "dhikr_hour_istighfar", "dhikr_half_salat", CustomAdhan.SOUND)
            if (sound !in allowed) return
            AudioService.start(ctx, sound, "تجربة الصوت", "اضغط «إيقاف» لإيقاف الصوت", Notifier.ID_ADHAN, AudioService.USAGE_PREVIEW)
        }

        @JavascriptInterface
        fun stopSound() {
            AudioService.stop(ctx)
        }

        @JavascriptInterface
        fun testAlarm(seconds: Int) {
            Scheduler.scheduleTest(ctx, seconds)
        }

        @JavascriptInterface
        fun vibrate(ms: Int) {
            Notifier.vibrate(ctx, longArrayOf(0, ms.coerceIn(5, 600).toLong()))
        }

        /** اهتزاز قوي مزدوج عند اكتمال العدد */
        @JavascriptInterface
        fun vibrateStrong() {
            Notifier.vibrate(ctx, longArrayOf(0, 260, 110, 260), strong = true)
        }

        @JavascriptInterface
        fun getLog(): String = EventLog.json(ctx)

        @JavascriptInterface
        fun clearLog() {
            EventLog.clear(ctx)
        }

        /** صفحة «التشغيل التلقائي» بأجهزة شاومي وأوبو وفيفو وهواوي */
        @JavascriptInterface
        fun openAutostart() {
            val targets = listOf(
                ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"),
                ComponentName("com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"),
                ComponentName("com.oplus.safecenter", "com.oplus.safecenter.permission.startup.StartupAppListActivity"),
                ComponentName("com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"),
                ComponentName("com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"),
                ComponentName("com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity")
            )
            runOnUiThread {
                for (c in targets) {
                    try {
                        startActivity(Intent().setComponent(c).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                        return@runOnUiThread
                    } catch (_: Exception) {
                    }
                }
                try {
                    startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
                } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun copyText(text: String) {
            runOnUiThread {
                val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("طمأنينة", text))
            }
        }

        @JavascriptInterface
        fun shareText(text: String) {
            runOnUiThread {
                val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
                try { startActivity(Intent.createChooser(i, "مشاركة")) } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun shareImage(base64Png: String, text: String) {
            try {
                val clean = base64Png.substringAfter("base64,", base64Png)
                val bytes = Base64.decode(clean, Base64.DEFAULT)
                val dir = File(cacheDir, "shared").apply { mkdirs() }
                val f = File(dir, "share.png")
                f.writeBytes(bytes)
                val uri = FileProvider.getUriForFile(ctx, "$packageName.files", f)
                runOnUiThread {
                    val i = Intent(Intent.ACTION_SEND)
                        .setType("image/png")
                        .putExtra(Intent.EXTRA_STREAM, uri)
                        .putExtra(Intent.EXTRA_TEXT, text)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    try { startActivity(Intent.createChooser(i, "مشاركة")) } catch (_: Exception) {}
                }
            } catch (_: Exception) {
                shareText(text)
            }
        }

        /** حفظ فيديو الريلز في معرض الصور على دفعات (base64) */
        @JavascriptInterface
        fun videoStart(name: String, mime: String): String = ReelMedia.start(ctx, name, mime)

        @JavascriptInterface
        fun videoChunk(id: String, b64: String): Boolean = ReelMedia.chunk(id, b64)

        @JavascriptInterface
        fun videoEnd(id: String): String = ReelMedia.finish(ctx, id)

        @JavascriptInterface
        fun videoShare(uri: String) { runOnUiThread { try { ReelMedia.share(ctx, uri) } catch (_: Exception) {} } }

        /** البث المباشر للحرمين في مشغّل بملء الشاشة */
        @JavascriptInterface
        fun playLive(url: String, title: String) {
            if (!url.startsWith("https://")) return
            runOnUiThread { LiveActivity.open(this@AppActivity, url, title) }
        }

        /** إذاعات القرآن: التشغيل والإيقاف والحالة (تُبلَّغ الحالة إلى T.onRadio) */
        @JavascriptInterface
        fun radioPlay(url: String, name: String) {
            if (!url.startsWith("https://")) return
            RadioService.listener = { s -> js("window.T && T.onRadio && T.onRadio(" + RadioService.json() + ")") }
            RadioService.play(ctx, url, name)
        }

        @JavascriptInterface
        fun radioStop() { RadioService.stop(ctx) }

        @JavascriptInterface
        fun radioSleep(minutes: Int) { RadioService.sleep(ctx, minutes) }

        @JavascriptInterface
        fun radioState(): String {
            RadioService.listener = { s -> js("window.T && T.onRadio && T.onRadio(" + RadioService.json() + ")") }
            return RadioService.json()
        }

        /** عدّاد شاشة القفل */
        @JavascriptInterface
        fun lockCounter(): Boolean = LockCounter.enabled(ctx)

        @JavascriptInterface
        fun setLockCounter(on: Boolean) { LockCounter.set(ctx, on) }

        /** رقم النسخة الحالية: {"code":24,"name":"2.0.24"} */
        @JavascriptInterface
        fun appVersion(): String = org.json.JSONObject().put("code", Updater.versionCode(ctx)).put("name", Updater.versionName(ctx)).toString()

        /** جلب بيانات نسخة من GitHub (latest أو وسم). النتيجة إلى T.onRelease(id, json|null) */
        @JavascriptInterface
        fun fetchRelease(which: String, id: Int) {
            Updater.fetch(which) { r -> js("window.T && T.onRelease && T.onRelease(" + id + "," + (r ?: "null") + ")") }
        }

        /** تحميل التحديث ثم فتح التثبيت. التقدم إلى T.onUpdateProgress(pct) والنهاية إلى T.onUpdateDone(state) */
        @JavascriptInterface
        fun downloadUpdate(url: String) {
            var last = 0L
            Updater.download(ctx, url,
                progress = { p -> val now = System.currentTimeMillis(); if (p == 100 || now - last > 300) { last = now; js("window.T && T.onUpdateProgress && T.onUpdateProgress(" + p + ")") } },
                done = { ok -> runOnUiThread { js("window.T && T.onUpdateDone && T.onUpdateDone('" + (if (!ok) "fail" else if (!Updater.canInstall(ctx)) "perm" else if (Updater.install(ctx)) "ok" else "fail") + "')") } })
        }

        /** بعد منح إذن التثبيت: محاولة التثبيت مجدداً */
        @JavascriptInterface
        fun installUpdate(): String = if (!Updater.canInstall(ctx)) "perm" else if (Updater.install(ctx)) "ok" else "fail"

        @JavascriptInterface
        fun openInstallPermission() { Updater.openInstallPermission(ctx) }

        /** إبلاغ بإتمام أذكار الصباح أو المساء اليوم */
        @JavascriptInterface
        fun adhkarDone(id: String, date: String) { AdhkarDone.mark(ctx, id, date) }

        /** طلب إضافة زر التسبيح إلى الشريط العلوي (أندرويد 13 فما فوق). يرجع false إن لم يكن مدعوماً */
        @JavascriptInterface
        fun addTile(): Boolean {
            if (Build.VERSION.SDK_INT < 33) return false
            return try {
                val sbm = getSystemService(android.app.StatusBarManager::class.java)
                sbm.requestAddTileService(
                    ComponentName(ctx, TasbihTile::class.java), getString(R.string.tile_label),
                    android.graphics.drawable.Icon.createWithResource(ctx, R.drawable.ic_tile),
                    mainExecutor
                ) { r -> js("window.T && T.onTileResult && T.onTileResult(" + r + ")") }
                true
            } catch (_: Exception) { false }
        }

        /** طباعة صفحة HTML (كتيّب الأذكار) أو حفظها PDF. size: A4 أو A5 */
        @JavascriptInterface
        fun printHtml(html: String, name: String, size: String) {
            runOnUiThread {
                try {
                    val w = WebView(this@AppActivity)
                    w.settings.allowFileAccess = true
                    w.webViewClient = object : WebViewClient() {
                        override fun onPageFinished(view: WebView, url: String?) {
                            // مهلة قصيرة حتى تُحمَّل الخطوط
                            view.postDelayed({
                                try {
                                    val pm = getSystemService(Context.PRINT_SERVICE) as android.print.PrintManager
                                    val media = if (size == "A4") android.print.PrintAttributes.MediaSize.ISO_A4 else android.print.PrintAttributes.MediaSize.ISO_A5
                                    val attrs = android.print.PrintAttributes.Builder().setMediaSize(media).build()
                                    pm.print(name, view.createPrintDocumentAdapter(name), attrs)
                                } catch (_: Exception) {}
                            }, 700)
                        }
                    }
                    printWeb = w
                    w.loadDataWithBaseURL("file:///android_asset/www/", html, "text/html", "utf-8", null)
                } catch (_: Exception) {}
            }
        }

        /** طباعة صورة (جدول الشهر) أو حفظها PDF من نافذة الطباعة */
        @JavascriptInterface
        fun printImage(base64Png: String, name: String) {
            try {
                val bytes = Base64.decode(base64Png.substringAfter("base64,", base64Png), Base64.DEFAULT)
                val bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return
                runOnUiThread {
                    try {
                        val ph = PrintHelper(this@AppActivity)
                        ph.scaleMode = PrintHelper.SCALE_MODE_FIT
                        ph.orientation = PrintHelper.ORIENTATION_PORTRAIT
                        ph.printBitmap(name, bmp)
                    } catch (_: Exception) {}
                }
            } catch (_: Exception) {}
        }

        /** تحميل نص من النت مع حفظه. النتيجة ترجع لـ T.netDone(id, ok, text) */
        /** مثل fetchCached لكن من النت أولاً (بيانات تتغيّر كالطقس) */
        @JavascriptInterface
        fun fetchFresh(urlsJson: String, key: String, id: Int) {
            Thread {
                val urls = try {
                    val a = org.json.JSONArray(urlsJson)
                    (0 until a.length()).map { a.getString(it) }
                } catch (_: Exception) { emptyList() }
                val text = NetCache.fetch(ctx, urls, key, fresh = true)
                val payload = if (text != null) org.json.JSONObject.quote(text) else "''"
                js("window.T && T.netDone(" + id + ", " + (text != null) + ", " + payload + ")")
            }.start()
        }

        @JavascriptInterface
        fun fetchCached(urlsJson: String, key: String, id: Int) {
            Thread {
                val urls = try {
                    val a = org.json.JSONArray(urlsJson)
                    (0 until a.length()).map { a.getString(it) }
                } catch (_: Exception) { emptyList() }
                val text = NetCache.fetch(ctx, urls, key)
                val payload = if (text != null) org.json.JSONObject.quote(text) else "''"
                js("window.T && T.netDone(" + id + ", " + (text != null) + ", " + payload + ")")
            }.start()
        }

        @JavascriptInterface
        fun hasCached(key: String): Boolean = NetCache.cached(ctx, key) != null

        @JavascriptInterface
        fun cacheSize(): Double = NetCache.sizeBytes(ctx).toDouble()

        @JavascriptInterface
        fun clearCache() {
            NetCache.clear(ctx)
        }

        @JavascriptInterface
        fun pickAdhan() {
            runOnUiThread {
                val i = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "audio/*"
                }
                try {
                    @Suppress("DEPRECATION")
                    startActivityForResult(i, REQ_PICK_ADHAN)
                } catch (_: Exception) {
                    try {
                        @Suppress("DEPRECATION")
                        startActivityForResult(Intent(Intent.ACTION_GET_CONTENT).setType("audio/*"), REQ_PICK_ADHAN)
                    } catch (_: Exception) {}
                }
            }
        }

        @JavascriptInterface
        fun customAdhanName(): String = CustomAdhan.name(ctx)

        // ---------- التسميع (تحويل الكلام لنص) ----------
        @JavascriptInterface
        fun micGranted(): Boolean = checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED

        /** تحديد الموقع الحالي، والنتيجة إلى T.onLocate(ok, lat, lon, دقة بالأمتار، سبب الفشل) */
        @JavascriptInterface
        fun locate() {
            runOnUiThread {
                val fine = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                val coarse = checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
                if (fine || coarse) doLocate()
                else requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION), REQ_LOC)
            }
        }

        @JavascriptInterface
        fun openLocationSettings() {
            runOnUiThread { try { startActivity(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)) } catch (_: Exception) {} }
        }

        @JavascriptInterface
        fun askMic() {
            runOnUiThread { requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), REQ_MIC) }
        }

        @JavascriptInterface
        fun srStart(lang: String) {
            runOnUiThread { startSpeech(lang) }
        }

        @JavascriptInterface
        fun srStop() {
            runOnUiThread { try { recognizer?.stopListening() } catch (_: Exception) {} }
        }

        @JavascriptInterface
        fun srCancel() {
            runOnUiThread { try { recognizer?.cancel() } catch (_: Exception) {} }
        }

        // ---------- الويدجت ----------
        @JavascriptInterface
        fun takeWidgetCounts(): String = CounterWidget.takePending(ctx)

        @JavascriptInterface
        fun ayahToday(): String = AyahWidget.today(ctx)?.toString() ?: ""

        // ---------- تحميل التلاوة ----------
        @JavascriptInterface
        fun audioPath(rec: String, s: Int, a: Int): String = AudioDownloads.path(ctx, rec, s, a)

        @JavascriptInterface
        fun dlStatus(rec: String): String = AudioDownloads.status(ctx, rec)

        @JavascriptInterface
        fun dlSize(): Double = AudioDownloads.sizeBytes(ctx).toDouble()

        @JavascriptInterface
        fun dlDelete(rec: String, s: Int) { AudioDownloads.delete(ctx, rec, s) }

        @JavascriptInterface
        fun dlCancel() { AudioDownloads.cancel() }

        @JavascriptInterface
        fun dlSurah(rec: String, s: Int, count: Int, id: Int) {
            var last = 0L
            AudioDownloads.downloadSurah(ctx, rec, s, count,
                progress = { done, total ->
                    val now = System.currentTimeMillis()
                    if (done == total || now - last > 400) { last = now; js("window.T && T.dlProg(" + id + "," + done + "," + total + ")") }
                },
                done = { ok -> js("window.T && T.dlDone(" + id + "," + ok + ")") })
        }

        @JavascriptInterface
        fun dlSurahFile(rec: String, s: Int, url: String, id: Int) {
            if (!url.startsWith("https://cdn.mp3quran.net/")) { js("window.T && T.dlDone(" + id + ",false)"); return }
            var last = 0L
            AudioDownloads.downloadFile(ctx, rec, s, url,
                progress = { done, total ->
                    val now = System.currentTimeMillis()
                    if (done == total || now - last > 400) { last = now; js("window.T && T.dlProg(" + id + "," + done + "," + total + ")") }
                },
                done = { ok -> js("window.T && T.dlDone(" + id + "," + ok + ")") })
        }

        /** خط صفحة المصحف بصيغة Base64 إن كان محفوظاً، وإلا يُنزَّل ثم تُستدعى T.onQpcFont */
        @JavascriptInterface
        fun qpcFont(page: Int): String {
            if (QpcFonts.has(ctx, page)) {
                return try { Base64.encodeToString(QpcFonts.file(ctx, page).readBytes(), Base64.NO_WRAP) } catch (_: Exception) { "" }
            }
            QpcFonts.fetch(ctx, page) { ok -> js("window.T && T.onQpcFont && T.onQpcFont(" + page + "," + ok + ")") }
            return ""
        }

        @JavascriptInterface
        fun qpcStatus(): String = JSONObject().put("have", QpcFonts.count(ctx)).put("total", QpcFonts.TOTAL).put("running", QpcFonts.bulkRunning).toString()

        @JavascriptInterface
        fun qpcDownloadAll() {
            var last = 0L
            QpcFonts.downloadAll(ctx,
                progress = { done, total ->
                    val now = System.currentTimeMillis()
                    if (done == total || now - last > 500) { last = now; js("window.T && T.onQpcAll && T.onQpcAll(" + done + "," + total + ",false)") }
                },
                done = { ok -> js("window.T && T.onQpcAll && T.onQpcAll(-1," + QpcFonts.TOTAL + "," + ok + ")") })
        }

        @JavascriptInterface
        fun qpcCancel() { QpcFonts.bulkCancel = true }

        /** إبقاء الشاشة شغّالة (وضع ساعة الجامع) */
        @JavascriptInterface
        fun keepAwake(on: Boolean) {
            runOnUiThread {
                if (on) window.addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                else window.clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            }
        }

        /** السماح بتدوير الشاشة (وضع ساعة الجامع) أو قفلها عمودياً */
        @JavascriptInterface
        fun setRotate(free: Boolean) {
            runOnUiThread {
                requestedOrientation = if (free) android.content.pm.ActivityInfo.SCREEN_ORIENTATION_FULL_USER
                else android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
            }
        }

        @JavascriptInterface
        fun takeSection(): String {
            val s = pendingSection ?: ""
            pendingSection = null
            return s
        }

        @JavascriptInterface
        fun setBars(color: String, darkIcons: Boolean) {
            runOnUiThread {
                try {
                    val c = Color.parseColor(color)
                    window.statusBarColor = c
                    window.navigationBarColor = c
                    web.setBackgroundColor(c)
                    if (Build.VERSION.SDK_INT >= 23) {
                        var flags = window.decorView.systemUiVisibility
                        flags = if (darkIcons) flags or View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                        else flags and View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR.inv()
                        if (Build.VERSION.SDK_INT >= 26) {
                            flags = if (darkIcons) flags or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
                            else flags and View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR.inv()
                        }
                        @Suppress("DEPRECATION")
                        window.decorView.systemUiVisibility = flags
                    }
                } catch (_: Exception) {}
            }
        }

        private fun openSettings(i: Intent) {
            runOnUiThread {
                try {
                    startActivity(i)
                } catch (_: Exception) {
                    try {
                        startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
                    } catch (_: Exception) {}
                }
            }
        }
    }
}
