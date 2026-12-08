package com.tumaninah.v2

import android.content.Context
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/** خطوط صفحات مصحف المدينة (مجمع الملك فهد – الإصدار الأول): تُنزّل عند الحاجة وتُحفظ للقراءة بدون إنترنت */
object QpcFonts {
    const val TOTAL = 604
    private val exec = Executors.newFixedThreadPool(3)
    private val bulk = Executors.newSingleThreadExecutor()
    private val inflight = HashSet<Int>()
    @Volatile var bulkRunning = false
    @Volatile var bulkCancel = false

    private fun name(p: Int) = "p%03d.woff2".format(p)
    private fun urls(p: Int) = listOf(
        "https://raw.githubusercontent.com/aomnefers-dotcom/tumaninah-V2/main/qpc1/" + name(p),
        "https://raw.githubusercontent.com/zonetecde/mushaf-layout/refs/heads/v2/fonts/QPC1/" + name(p)
    )

    fun dir(context: Context): File = File(context.filesDir, "qpc1").apply { mkdirs() }
    fun file(context: Context, p: Int): File = File(dir(context), name(p))
    fun has(context: Context, p: Int): Boolean { val f = file(context, p); return f.exists() && f.length() > 1000 }
    fun count(context: Context): Int = (1..TOTAL).count { has(context, it) }

    /** تنزيل صفحة واحدة (بدون تكرار الطلبات) */
    fun fetch(context: Context, p: Int, done: (Boolean) -> Unit) {
        if (p < 1 || p > TOTAL) { done(false); return }
        synchronized(inflight) { if (!inflight.add(p)) return }
        exec.execute {
            val ok = has(context, p) || download(context, p)
            synchronized(inflight) { inflight.remove(p) }
            done(ok)
        }
    }

    /** للطلبات المعترضة من الواجهة: يرجع الملف (ينزّله أولاً إن لزم) */
    fun ensureSync(context: Context, p: Int): File? {
        if (p < 1 || p > TOTAL) return null
        if (has(context, p)) return file(context, p)
        return if (download(context, p)) file(context, p) else null
    }

    @Synchronized private fun lockFor(p: Int): Any = locks.getOrPut(p) { Any() }
    private val locks = HashMap<Int, Any>()

    private fun download(context: Context, p: Int): Boolean {
        synchronized(lockFor(p)) {
            if (has(context, p)) return true
            return downloadNow(context, p)
        }
    }

    private fun downloadNow(context: Context, p: Int): Boolean {
        val target = file(context, p)
        for (u in urls(p)) {
            val tmp = File(dir(context), name(p) + "." + Thread.currentThread().id + ".part")
            try {
                val c = URL(u).openConnection() as HttpURLConnection
                c.connectTimeout = 15000
                c.readTimeout = 30000
                if (c.responseCode == 200) {
                    c.inputStream.use { inp -> tmp.outputStream().use { out -> inp.copyTo(out) } }
                    if (tmp.length() > 1000 && tmp.renameTo(target)) return true
                }
                c.disconnect()
            } catch (_: Exception) {
            } finally { if (tmp.exists()) tmp.delete() }
        }
        return false
    }

    /** تنزيل كل الصفحات للقراءة بدون إنترنت */
    fun downloadAll(context: Context, progress: (Int, Int) -> Unit, done: (Boolean) -> Unit) {
        if (bulkRunning) return
        bulkRunning = true; bulkCancel = false
        bulk.execute {
            var ok = true
            for (p in 1..TOTAL) {
                if (bulkCancel) { ok = false; break }
                if (!has(context, p) && !download(context, p)) { ok = false; break }
                if (p % 4 == 0 || p == TOTAL) progress(count(context), TOTAL)
            }
            bulkRunning = false
            done(ok)
        }
    }
}
