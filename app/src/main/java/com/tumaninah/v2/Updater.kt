package com.tumaninah.v2

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import androidx.core.content.pm.PackageInfoCompat
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/** التحديث من داخل التطبيق: يقرأ آخر نسخة من GitHub، ويحمّلها، ويفتح شاشة التثبيت */
object Updater {
    private const val API = "https://api.github.com/repos/aomnefers-dotcom/tumaninah-V2/releases/"
    private val exec = Executors.newSingleThreadExecutor()
    @Volatile private var busy = false

    fun versionCode(c: Context): Long = try {
        PackageInfoCompat.getLongVersionCode(c.packageManager.getPackageInfo(c.packageName, 0))
    } catch (_: Exception) { 0L }

    fun versionName(c: Context): String = try {
        c.packageManager.getPackageInfo(c.packageName, 0).versionName ?: ""
    } catch (_: Exception) { "" }

    /** which: latest أو اسم وسم مثل v2.0.25. النتيجة JSON أو null */
    fun fetch(which: String, done: (String?) -> Unit) {
        exec.execute {
            val path = if (which == "latest") "latest" else "tags/" + which.filter { it.isLetterOrDigit() || it == '.' }
            var out: String? = null
            try {
                val conn = URL(API + path).openConnection() as HttpURLConnection
                conn.connectTimeout = 12000; conn.readTimeout = 15000
                conn.setRequestProperty("Accept", "application/vnd.github+json")
                if (conn.responseCode == 200) {
                    val o = JSONObject(conn.inputStream.bufferedReader().readText())
                    val tag = o.optString("tag_name")
                    val code = Regex("""(\d+)$""").find(tag)?.value?.toLongOrNull() ?: 0L
                    var apk = ""
                    val assets = o.optJSONArray("assets")
                    if (assets != null) for (i in 0 until assets.length()) {
                        val a = assets.getJSONObject(i)
                        if (a.optString("name").endsWith(".apk")) { apk = a.optString("browser_download_url"); break }
                    }
                    out = JSONObject().put("code", code).put("name", tag.removePrefix("v")).put("url", apk)
                        .put("notes", o.optString("body")).toString()
                }
                conn.disconnect()
            } catch (_: Exception) {}
            done(out)
        }
    }

    private fun apkFile(c: Context): File = File(File(c.filesDir, "updates").apply { mkdirs() }, "update.apk")

    /** يحمّل ملف التحديث. progress بالنسبة المئوية */
    fun download(c: Context, url: String, progress: (Int) -> Unit, done: (Boolean) -> Unit) {
        if (busy) return
        if (!url.startsWith("https://github.com/aomnefers-dotcom/")) { done(false); return }
        busy = true
        exec.execute {
            var ok = false
            val f = apkFile(c)
            val tmp = File(f.parentFile, "update.part")
            try {
                val conn = URL(url).openConnection() as HttpURLConnection
                conn.connectTimeout = 15000; conn.readTimeout = 30000
                conn.instanceFollowRedirects = true
                if (conn.responseCode == 200) {
                    val total = conn.contentLengthLong
                    var got = 0L; var last = -1
                    conn.inputStream.use { inp -> tmp.outputStream().use { o ->
                        val buf = ByteArray(64 * 1024)
                        while (true) {
                            val n = inp.read(buf); if (n < 0) break
                            o.write(buf, 0, n); got += n
                            if (total > 0) { val p = (got * 100 / total).toInt(); if (p != last) { last = p; progress(p) } }
                        }
                    } }
                    if ((total <= 0 || tmp.length() == total) && tmp.length() > 100_000) {
                        f.delete(); ok = tmp.renameTo(f)
                    }
                }
                conn.disconnect()
            } catch (_: Exception) {}
            tmp.delete()
            busy = false
            done(ok)
        }
    }

    /** هل يُسمح للتطبيق بتثبيت التحديث؟ */
    fun canInstall(c: Context): Boolean = Build.VERSION.SDK_INT < 26 || c.packageManager.canRequestPackageInstalls()

    fun openInstallPermission(c: Context) {
        if (Build.VERSION.SDK_INT >= 26) try {
            c.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + c.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: Exception) {}
    }

    /** يفتح شاشة تثبيت أندرويد للملف المحمّل */
    fun install(c: Context): Boolean {
        val f = apkFile(c)
        if (!f.exists()) return false
        return try {
            val uri = FileProvider.getUriForFile(c, c.packageName + ".files", f)
            c.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK))
            true
        } catch (_: Exception) { false }
    }
}
