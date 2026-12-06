package com.tumaninah.v2

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import java.io.File

/** صوت أذان يختاره المستخدم من جهازه: ننسخه داخل التطبيق حتى يبقى يشتغل حتى لو انحذف الأصل */
object CustomAdhan {
    const val SOUND = "adhan_custom"
    private const val PREFS = "tumaninah_v2_custom"
    private const val MAX_BYTES = 40L * 1024 * 1024

    fun file(context: Context) = File(context.filesDir, "custom_adhan.audio")

    fun exists(context: Context) = file(context).let { it.exists() && it.length() > 1000 }

    fun name(context: Context): String =
        if (exists(context)) context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("name", "صوتي") ?: "صوتي" else ""

    /** يرجّع رسالة خطأ، أو null إذا نجح */
    fun import(context: Context, uri: Uri): String? {
        return try {
            var display = "صوتي"
            var size = -1L
            context.contentResolver.query(uri, null, null, null, null)?.use { c ->
                if (c.moveToFirst()) {
                    val ni = c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    val si = c.getColumnIndex(OpenableColumns.SIZE)
                    if (ni >= 0) display = c.getString(ni) ?: display
                    if (si >= 0 && !c.isNull(si)) size = c.getLong(si)
                }
            }
            if (size > MAX_BYTES) return "الملف كبير، اختر ملفاً أصغر من 40 ميغابايت"
            val tmp = File(context.filesDir, "custom_adhan.tmp")
            context.contentResolver.openInputStream(uri)?.use { input ->
                tmp.outputStream().use { out ->
                    val buf = ByteArray(64 * 1024)
                    var total = 0L
                    while (true) {
                        val n = input.read(buf)
                        if (n < 0) break
                        total += n
                        if (total > MAX_BYTES) return "الملف كبير، اختر ملفاً أصغر من 40 ميغابايت"
                        out.write(buf, 0, n)
                    }
                }
            } ?: return "تعذّر فتح الملف"
            if (tmp.length() < 1000) { tmp.delete(); return "الملف فارغ" }
            val dest = file(context)
            if (dest.exists()) dest.delete()
            tmp.renameTo(dest)
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                .putString("name", display.substringBeforeLast('.')).apply()
            null
        } catch (e: Exception) {
            "تعذّر حفظ الملف"
        }
    }
}
