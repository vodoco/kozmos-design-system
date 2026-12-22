package com.kozmos.components.colorpicker

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import kotlin.math.hypot
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * The colour field's swatch is Figma's (decision 294), as React draws it: a
 * 24 square with corners of 6, 10 from the field's start edge, filled with
 * the colour to its one ring, and the value 48 in. It was 32 with corners of
 * 4, 12 in.
 *
 * The screen is 300 dp wide at three pixels to the dp, small enough that
 * Paparazzi draws it whole, so a point is read where it is.
 */
class KozmosColorPickerSwatchPixelsTest {
    private val frames = KeptFrames()

    @get:Rule
    val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.NEXUS_5.copy(screenWidth = 900, screenHeight = 960),
        snapshotHandler = frames.handler
    )

    private fun isRed(argb: Int) = DrawnPixels.matches(argb, 0xFFFF0000.toInt(), 3)

    @Test fun theSwatchIsFigmasSquareInOneRing() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) for (readOnly in listOf(false, true)) {
            val at = "${if (dark) "dark" else "light"}, ${if (rtl) "right to left" else "left to right"}, read only $readOnly"
            var ring = 0
            var field = 0
            val drawn = paparazzi.drawn(frames) {
                CompositionLocalProvider(
                    LocalKozmosUseDarkTokens provides dark,
                    LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr
                ) {
                    KozmosMaterialTheme {
                        ring = KozmosThemeTokens.semanticsBorderInput.toArgb()
                        field = (if (readOnly) KozmosThemeTokens.primitivesColorsBackground100 else KozmosThemeTokens.primitivesColorsBackground0).toArgb()
                        Box(Modifier.fillMaxSize().background(Color(0xFF808080))) {
                            KozmosColorPicker(value = "#FF0000", onValueChange = {}, readOnly = readOnly)
                        }
                    }
                }
            }
            assertEquals("the frame was scaled", 900, drawn.width)
            // The swatch in pixels: 72 square, 30 from the field's start and top.
            val left = if (rtl) 900 - 102 else 30
            fun pixel(x: Int, y: Int) = drawn.argb(left + x, 30 + y)
            fun hold(ok: Boolean, what: () -> String) { if (!ok) wrong += "$at: ${what()}" }

            val red = (0 until 132).flatMap { y -> (0 until 900).filter { isRed(drawn.argb(it, y)) }.map { it to y } }
            val box = if (red.isEmpty()) null else listOf(red.minOf { it.first }, red.minOf { it.second }, red.maxOf { it.first } + 1, red.maxOf { it.second } + 1)
            hold(box == listOf(left + 3, 33, left + 69, 99)) { "the colour is drawn in $box, not ${listOf(left + 3, 33, left + 69, 99)}" }
            for ((x, y) in listOf(1 to 36, 70 to 36, 36 to 1, 36 to 70)) hold(DrawnPixels.matches(pixel(x, y), ring, 3)) {
                "${DrawnPixels.hex(pixel(x, y))} at $x, $y, not the ring's ${DrawnPixels.hex(ring)}"
            }
            for ((x, y) in listOf(-2 to 36, 73 to 36, 36 to -2, 36 to 73)) hold(DrawnPixels.matches(pixel(x, y), field, 3)) {
                "${DrawnPixels.hex(pixel(x, y))} at $x, $y, not the field's ${DrawnPixels.hex(field)}"
            }
            // Nothing inside the ring but the colour, to corners of 5.
            var other = 0
            for (y in 3 until 69) for (x in 3 until 69) {
                val outX = maxOf(18 - x - 0.5, x + 0.5 - 54, 0.0)
                val outY = maxOf(18 - y - 0.5, y + 0.5 - 54, 0.0)
                if (hypot(outX, outY) < 13.5 && !isRed(pixel(x, y))) other++
            }
            hold(other == 0) { "$other pixels inside the ring are not the colour" }
            // Corners of 6: 6.7 from a corner's centre is the field, 5.5 from it the ring.
            for (x in listOf(3, 68)) for (y in listOf(3, 68)) hold(DrawnPixels.matches(pixel(x, y), field, 3)) { "a corner tighter than 6: ${DrawnPixels.hex(pixel(x, y))} at $x, $y" }
            for (x in listOf(6, 65)) for (y in listOf(6, 65)) hold(DrawnPixels.matches(pixel(x, y), ring, 3)) { "a corner rounder than 6: ${DrawnPixels.hex(pixel(x, y))} at $x, $y" }

            // The value, 48 in: its first glyph's own bearing is under 2.
            val words = (110 until 790).filter { x -> (24 until 108).any { y -> !DrawnPixels.matches(drawn.argb(x, y), field, 60) && !isRed(drawn.argb(x, y)) && x !in left - 3 until left + 75 } }
            val start = if (rtl) 900 - (words.last() + 1) else words.first()
            hold(start in 144..150) { "the value starts ${start / 3.0} in" }
        }
        assertEquals("the colour field's swatch", emptyList<String>(), wrong)
    }
}
