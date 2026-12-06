package com.tumaninah.v2

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/**
 * تحميل تلاوة السور (آية آية من everyayah.com) وحفظها داخل التطبيق،
 * حتى تشتغل التلاوة بدون إنترنت.
 */
object AudioDownloads {
    private val exec = Executors.newSingleThreadExecutor()
    @Volatile private var cancelled = false

    private fun safe(s: String) = s.replace(Regex("[^A-Za-z0-9_]"), "_")
    private fun root(context: Context) = File(context.filesDir, "recitations").apply { mkdirs() }
    private fun dir(context: Context, rec: String) = File(root(context), safe(rec)).apply { mkdirs() }
    private fun name(s: Int, a: Int) = String.format(java.util.Locale.US, "%03d%03d.mp3", s, a)

    fun path(context: Context, rec: String, s: Int, a: Int): String {
        val f = File(dir(context, rec), name(s, a))
        return if (f.exists() && f.length() > 500) f.absolutePath else ""
    }

    /** عدد الآيات المحمّلة لكل سورة: {"1":7, "2":120 ...} */
    fun status(context: Context, rec: String): String {
        val o = JSONObject()
        dir(context, rec).listFiles()?.forEach { f ->
            if (f.name.length == 10 && f.name.endsWith(".mp3") && f.length() > 500) {
                val s = f.name.substring(0, 3).toIntOrNull() ?: return@forEach
                o.put(s.toString(), o.optInt(s.toString(), 0) + 1)
            }
        }
        return o.toString()
    }

    fun sizeBytes(context: Context): Long = root(context).walkTopDown().filter { it.isFile }.sumOf { it.length() }

    fun delete(context: Context, rec: String, s: Int) {
        val prefix = String.format(java.util.Locale.US, "%03d", s)
        dir(context, rec).listFiles()?.filter { it.name.startsWith(prefix) }?.forEach { it.delete() }
    }

    fun cancel() { cancelled = true }

    /** يحمّل سورة كاملة. progress(تم، الكل) تُستدعى بعد كل آية، و done(نجاح) بالنهاية */
    fun downloadSurah(
        context: Context, rec: String, s: Int, count: Int,
        progress: (Int, Int) -> Unit, done: (Boolean) -> Unit
    ) {
        cancelled = false
        exec.execute {
            var ok = true
            val d = dir(context, rec)
            for (a in 1..count) {
                if (cancelled) { ok = false; break }
                val f = File(d, name(s, a))
                if (!(f.exists() && f.length() > 500)) {
                    var saved = false
                    for (attempt in 0 until 3) {
                        try {
                            val c = URL("https://everyayah.com/data/$rec/${name(s, a)}").openConnection() as HttpURLConnection
                            c.connectTimeout = 15000
                            c.readTimeout = 30000
                            if (c.responseCode == 200) {
                                val tmp = File(d, name(s, a) + ".part")
                                c.inputStream.use { inp -> tmp.outputStream().use { inp.copyTo(it) } }
                                c.disconnect()
                                if (tmp.length() > 500 && tmp.renameTo(f)) { saved = true; break }
                            } else {
                                c.disconnect()
                            }
                        } catch (_: Exception) {
                        }
                    }
                    if (!saved) { ok = false; break }
                }
                progress(a, count)
            }
            done(ok)
        }
    }

    /** يحمّل ملف سورة كاملة (للقرّاء المتاحين بالسورة كاملة) ويحفظه باسم SSS000.mp3. progress بالنسبة المئوية */
    fun downloadFile(
        context: Context, rec: String, s: Int, url: String,
        progress: (Int, Int) -> Unit, done: (Boolean) -> Unit
    ) {
        cancelled = false
        exec.execute {
            val d = dir(context, rec)
            val f = File(d, name(s, 0))
            if (f.exists() && f.length() > 500) { progress(100, 100); done(true); return@execute }
            var ok = false
            for (attempt in 0 until 3) {
                if (cancelled) break
                val tmp = File(d, name(s, 0) + ".part")
                try {
                    val c = URL(url).openConnection() as HttpURLConnection
                    c.connectTimeout = 15000
                    c.readTimeout = 30000
                    if (c.responseCode == 200) {
                        val total = c.contentLengthLong
                        var got = 0L
                        var lastPct = -1
                        c.inputStream.use { inp ->
                            tmp.outputStream().use { out ->
                                val buf = ByteArray(32 * 1024)
                                while (true) {
                                    if (cancelled) break
                                    val n = inp.read(buf)
                                    if (n < 0) break
                                    out.write(buf, 0, n)
                                    got += n
                                    if (total > 0) {
                                        val pct = (got * 100 / total).toInt()
                                        if (pct != lastPct) { lastPct = pct; progress(pct, 100) }
                                    }
                                }
                            }
                        }
                        c.disconnect()
                        if (!cancelled && tmp.length() > 500 && (total <= 0 || tmp.length() == total) && tmp.renameTo(f)) { ok = true; break }
                    } else {
                        c.disconnect()
                    }
                } catch (_: Exception) {
                }
                tmp.delete()
            }
            if (ok) progress(100, 100)
            done(ok)
        }
    }
}
