package com.kozmos.components.colorpicker

import androidx.compose.runtime.saveable.Saver
import androidx.compose.ui.graphics.Color
import kotlin.math.roundToInt

/*
 * The colour arithmetic between hex, RGB and HSL, React's of
 * `recipes/color-picker.ts` in every rounding, so the same colour reads and
 * steps the same on both.
 */

internal data class RgbColor(val r: Int, val g: Int, val b: Int)

/** A hue of 0 to 360, a saturation and a lightness of 0 to 100. */
internal data class HslColor(val h: Int, val s: Int, val l: Int)

internal val HslColor.hex: String get() = rgbToHex(hslToRgb(this))

/** The HSL last chosen, kept as the panel is, through a turn of the phone. */
internal val HslColorSaver: Saver<HslColor?, Any> = Saver(
    save = { hsl -> hsl?.let { intArrayOf(it.h, it.s, it.l) } },
    restore = { (it as IntArray).let { (h, s, l) -> HslColor(h, s, l) } }
)

internal fun isHexColor(value: String): Boolean =
    value.trim().removePrefix("#").matches(Regex("^([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$"))

internal fun normalizeHexColor(value: String): String {
    val raw = value.trim().removePrefix("#")
    return when {
        raw.matches(Regex("^[0-9a-fA-F]{3}$")) -> "#${raw.map { "$it$it" }.joinToString("").uppercase()}"
        raw.matches(Regex("^[0-9a-fA-F]{6}$")) -> "#${raw.uppercase()}"
        else -> "#135BEC"
    }
}

internal fun colorFromHex(value: String): Color =
    Color(android.graphics.Color.parseColor(normalizeHexColor(value)))

internal fun hexToRgb(value: String): RgbColor {
    val hex = normalizeHexColor(value).removePrefix("#")
    return RgbColor(
        r = hex.substring(0, 2).toInt(16),
        g = hex.substring(2, 4).toInt(16),
        b = hex.substring(4, 6).toInt(16)
    )
}

internal fun rgbToHex(rgb: RgbColor): String =
    "#%02X%02X%02X".format(rgb.r.coerceIn(0, 255), rgb.g.coerceIn(0, 255), rgb.b.coerceIn(0, 255))

internal fun rgbToHsl(rgb: RgbColor): HslColor {
    val red = rgb.r / 255.0
    val green = rgb.g / 255.0
    val blue = rgb.b / 255.0
    val max = maxOf(red, green, blue)
    val min = minOf(red, green, blue)
    val lightness = (max + min) / 2
    val delta = max - min
    if (delta == 0.0) return HslColor(0, 0, (lightness * 100).roundToInt())
    val saturation = if (lightness > 0.5) delta / (2 - max - min) else delta / (max + min)
    val hue = when (max) {
        blue -> (red - green) / delta + 4
        green -> (blue - red) / delta + 2
        else -> (green - blue) / delta + if (green < blue) 6 else 0
    }
    return HslColor((hue * 60).roundToInt(), (saturation * 100).roundToInt(), (lightness * 100).roundToInt())
}

internal fun hslToRgb(hsl: HslColor): RgbColor {
    val hue = ((hsl.h % 360) + 360) % 360 / 360.0
    val saturation = hsl.s.coerceIn(0, 100) / 100.0
    val lightness = hsl.l.coerceIn(0, 100) / 100.0
    if (saturation == 0.0) {
        val value = (lightness * 255).roundToInt()
        return RgbColor(value, value, value)
    }
    val q = if (lightness < 0.5) lightness * (1 + saturation) else lightness + saturation - lightness * saturation
    val p = 2 * lightness - q
    fun channel(offset: Double): Int {
        var t = hue + offset
        if (t < 0) t += 1
        if (t > 1) t -= 1
        val part = when {
            t < 1.0 / 6 -> p + (q - p) * 6 * t
            t < 1.0 / 2 -> q
            t < 2.0 / 3 -> p + (q - p) * (2.0 / 3 - t) * 6
            else -> p
        }
        return (part * 255).roundToInt()
    }
    return RgbColor(channel(1.0 / 3), channel(0.0), channel(-1.0 / 3))
}

/**
 * A colour's HSL, as it was last [chosen] while the app's colour is still the
 * one that makes. Eight bits a channel hold fewer colours than HSL has steps:
 * read back from the hex, a dark colour's hue was the step before, a hue of
 * 360 went to 0, and black, white and every grey lost the hue chosen on them
 * (GAP-604). A grey from elsewhere has [shownHue], the hue of the last colour
 * there was, which colours it once it has one again. Any other colour is read
 * afresh, so the app's own wins. Both are null until there is one.
 */
internal fun heldHsl(value: String, chosen: HslColor?, shownHue: Int?): HslColor {
    val read = rgbToHsl(hexToRgb(value))
    return when {
        chosen != null && rgbToHex(hslToRgb(chosen)) == normalizeHexColor(value) -> chosen
        read.s == 0 && shownHue != null -> read.copy(h = shownHue)
        else -> read
    }
}
