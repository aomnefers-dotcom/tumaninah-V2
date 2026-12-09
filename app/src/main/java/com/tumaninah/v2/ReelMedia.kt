package com.tumaninah.v2

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.media.MediaScannerConnection
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.UUID

/** وسائط الريلز: تمرير التلاوة مع CORS، وحفظ الفيديو المُصدَّر في المعرض */
object ReelMedia {
    private val CORS = mapOf("Access-Control-Allow-Origin" to "*")

    /** المسار: /<القارئ>/<SSSAAA>.mp3 — من الملفات المحمّلة إن وُجدت، وإلا من everyayah */
    fun ayahResponse(context: Context, path: String): WebResourceResponse {
        val m = Regex("^/([A-Za-z0-9_\\-]+)/(\\d{3})(\\d{3})\\.mp3$").find(path)
            ?: return WebResourceResponse("text/plain", null, 404, "Not Found", CORS, null)
        val rec = m.groupValues[1]
        val s = m.groupValues[2].toInt(); val a = m.groupValues[3].toInt()
        val local = AudioDownloads.path(context, rec, s, a)
        if (local.isNotEmpty()) return WebResourceResponse("audio/mpeg", null, 200, "OK", CORS, FileInputStream(local))
        return try {
            val c = URL("https://everyayah.com/data/$rec/${m.groupValues[2]}${m.groupValues[3]}.mp3").openConnection() as HttpURLConnection
            c.connectTimeout = 15000; c.readTimeout = 30000
            val bytes = c.inputStream.use { it.readBytes() }
            WebResourceResponse("audio/mpeg", null, 200, "OK", CORS, ByteArrayInputStream(bytes))
        } catch (e: Exception) {
            WebResourceResponse("text/plain", null, 502, "Bad Gateway", CORS, null)
        }
    }

    private class Job(val file: File, val name: String, val mime: String) { val out = FileOutputStream(file) }
    private val jobs = HashMap<String, Job>()

    fun start(context: Context, name: String, mime: String): String {
        val id = UUID.randomUUID().toString()
        val safe = name.replace(Regex("[^\\p{L}\\p{N} _\\-.]"), "").ifBlank { "reel" }
        val f = File(context.cacheDir, "$id.tmp")
        synchronized(jobs) { jobs[id] = Job(f, safe, mime) }
        return id
    }

    fun chunk(id: String, b64: String): Boolean {
        val j = synchronized(jobs) { jobs[id] } ?: return false
        return try { j.out.write(Base64.decode(b64, Base64.DEFAULT)); true } catch (_: Exception) { false }
    }

    private var lastUri = ""

    /** يعيد "ok|<uri>" أو رسالة خطأ */
    fun finish(context: Context, id: String): String {
        lastUri = ""
        val j = synchronized(jobs) { jobs.remove(id) } ?: return "missing"
        try { j.out.close() } catch (_: Exception) {}
        val ext = if (j.mime.contains("mp4")) "mp4" else "webm"
        val display = "${j.name}.$ext"
        return try {
            if (Build.VERSION.SDK_INT >= 29) {
                val v = ContentValues().apply {
                    put(MediaStore.Video.Media.DISPLAY_NAME, display)
                    put(MediaStore.Video.Media.MIME_TYPE, if (ext == "mp4") "video/mp4" else "video/webm")
                    put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/Tumaninah")
                    put(MediaStore.Video.Media.IS_PENDING, 1)
                }
                val res = context.contentResolver
                val uri = res.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, v) ?: return "insert"
                res.openOutputStream(uri)?.use { o -> FileInputStream(j.file).use { it.copyTo(o) } }
                v.clear(); v.put(MediaStore.Video.Media.IS_PENDING, 0)
                res.update(uri, v, null, null)
                lastUri = uri.toString()
            } else {
                @Suppress("DEPRECATION")
                val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES), "Tumaninah")
                dir.mkdirs()
                val out = File(dir, display)
                FileInputStream(j.file).use { i -> FileOutputStream(out).use { i.copyTo(it) } }
                MediaScannerConnection.scanFile(context, arrayOf(out.absolutePath), null, null)
            }
            "ok|" + lastUri
        } catch (e: Exception) {
            e.message ?: "error"
        } finally {
            j.file.delete()
        }
    }

    /** مشاركة الفيديو المحفوظ عبر واتساب وإنستغرام وغيرها */
    fun share(context: Context, uri: String) {
        if (uri.isBlank()) return
        val i = Intent(Intent.ACTION_SEND).apply {
            type = "video/*"
            putExtra(Intent.EXTRA_STREAM, Uri.parse(uri))
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(i, "مشاركة الفيديو").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
}
