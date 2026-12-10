package com.tumaninah.v2

import android.content.Context
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/** تحميل نصوص (مثل التفسير) من النت مع حفظها بالجهاز، فثاني مرة تنفتح بدون نت */
object NetCache {
    private fun dir(context: Context) = File(context.filesDir, "netcache").apply { mkdirs() }

    private fun safe(key: String) = key.replace(Regex("[^A-Za-z0-9_.-]"), "_")

    fun cached(context: Context, key: String): String? {
        val f = File(dir(context), safe(key))
        return if (f.exists() && f.length() > 0) f.readText(Charsets.UTF_8) else null
    }

    /** fresh = true: من النت أولاً (كالطقس)، وعند انقطاعه تُرجَع آخر نسخة محفوظة */
    fun fetch(context: Context, urls: List<String>, key: String, fresh: Boolean = false): String? {
        if (!fresh) cached(context, key)?.let { return it }
        for (u in urls) {
            try {
                val c = URL(u).openConnection() as HttpURLConnection
                c.connectTimeout = 12000
                c.readTimeout = 20000
                c.setRequestProperty("Accept", "application/json")
                if (c.responseCode == 200) {
                    val text = c.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
                    c.disconnect()
                    if (text.isNotBlank()) {
                        File(dir(context), safe(key)).writeText(text, Charsets.UTF_8)
                        return text
                    }
                } else {
                    c.disconnect()
                }
            } catch (_: Exception) {
            }
        }
        return if (fresh) cached(context, key) else null
    }

    fun sizeBytes(context: Context): Long = dir(context).listFiles()?.sumOf { it.length() } ?: 0L

    fun clear(context: Context) {
        dir(context).listFiles()?.forEach { it.delete() }
    }
}
