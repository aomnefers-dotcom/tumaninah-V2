package com.tumaninah.v2

/** ألوان التطبيق الاختيارية: نفس اللون بالبطاقة الثابتة والويدجت */
object Palette {
    fun cardBg(name: String): Int = when (name) {
        "lapis" -> R.drawable.card_lapis
        "sand" -> R.drawable.card_sand
        "teal" -> R.drawable.card_teal
        "plum" -> R.drawable.card_plum
        "charcoal" -> R.drawable.card_charcoal
        else -> R.drawable.card_green
    }

    fun color(name: String): Int = when (name) {
        "lapis" -> 0xFF1F3B73.toInt()
        "sand" -> 0xFF7A4A2E.toInt()
        "teal" -> 0xFF17616B.toInt()
        "plum" -> 0xFF5A3D63.toInt()
        "charcoal" -> 0xFF2E3436.toInt()
        else -> 0xFF1F5A4A.toInt()
    }
}
