package com.kozmos.components.slider

import android.os.SystemClock
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Rule
import org.junit.Test

/** How a slider looks in error (GAP-397), with several thumbs, inverted, and with its value over the thumb (GAP-454). */
class KozmosSliderLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** What each stretch of the track is drawn in, its middle line, from its start: the colour of each point given, by name. */
    private fun PartDrawing.along(names: Map<String, Int>, vararg at: Float) = at.map { x ->
        names.entries.firstOrNull { DrawnPixels.matches(at(x, 10f), it.value, 4) }?.key ?: DrawnPixels.hex(at(x, 10f))
    }

    private fun drawn(dark: Boolean = false, rtl: Boolean = false, slider: @Composable () -> Unit): Pair<PartDrawing, Map<String, Int>> {
        val names = linkedMapOf<String, Int>()
        val drawing = paparazzi.drawPart(frames, dark, zoom = 1f) {
            names["filled"] = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
            names["danger"] = KozmosThemeTokens.primitivesColorsEmotionalDanger600.toArgb()
            names["rest"] = KozmosThemeTokens.primitivesColorsBackground200.toArgb()
            names["edge"] = KozmosThemeTokens.semanticsBorderInput.toArgb()
            names["page"] = KozmosThemeTokens.primitivesColorsBackground0.toArgb()
            names["off"] = KozmosThemeTokens.semanticsDisabledFill.toArgb()
            names["off edge"] = KozmosThemeTokens.semanticsBorderSubtle.toArgb()
            CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                Box(Modifier.width(320.dp)) { slider() }
            }
        }
        return drawing to names
    }

    @Test fun severalFillWhatLiesBetweenTheFirstAndTheLast() {
        for (rtl in listOf(false, true)) {
            val (drawing, names) = drawn(rtl = rtl) { KozmosSlider(listOf(20f, 50f, 80f), {}, valueRange = 0f..100f) }
            // The thumbs stand at 70, 160 and 250.
            assertEquals("right to left $rtl", listOf("rest", "page", "filled", "page", "filled", "page", "rest"),
                drawing.along(names, 30f, 70f, 110f, 160f, 200f, 250f, 290f))
        }
    }

    @Test fun invertedItFillsFromItsEnd() {
        for ((rtl, filled) in listOf(false to listOf("rest", "page", "filled"), true to listOf("filled", "page", "rest"))) {
            val value = if (rtl) 20f else 80f
            val (drawing, names) = drawn(rtl = rtl) { KozmosSlider(value, {}, valueRange = 0f..100f, inverted = true) }
            // 80 from the right end, or 20 from the left one: the thumb is at 70 both times.
            assertEquals("right to left $rtl", filled, drawing.along(names, 30f, 70f, 200f))
        }
    }

    @Test fun inErrorItsTrackIsOutlinedAndNothingIsDrawnRoundIt() {
        for (dark in listOf(false, true)) {
            val (drawing, names) = drawn(dark) { KozmosSlider(20f..80f, {}, valueRange = 0f..100f, error = true) }
            assertEquals(listOf("rest", "danger", "rest"), drawing.along(names, 30f, 160f, 290f))
            fun line(x: Float) = drawing.count(names.getValue("danger"), Rect(x, 5f, x + 4f, 7.5f)) > 0
            assertEquals("its line, beside the fill", listOf(true, true), listOf(line(30f), line(290f)))
            val all = checkNotNull(drawing.extent())
            assertEquals("nothing past the thumb, 20", 20f, all.height, 0.75f)
            assertEquals("nor past the track", 320f, all.width, 0.75f)
            assertEquals("between the track and where the ring was", 0, drawing.count(names.getValue("danger"), Rect(100f, -3f, 220f, 4.5f)))
        }
    }

    @Test fun disabledAnErrorIsGrey() {
        val (drawing, names) = drawn { KozmosSlider(20f..80f, {}, valueRange = 0f..100f, enabled = false, error = true) }
        assertEquals("no danger", 0, drawing.count(names.getValue("danger"), Rect(-4f, -4f, 324f, 24f)))
        assertEquals("off", drawing.along(names, 30f).single())
    }

    @Test fun theUsualOneIsDrawnAsItWas() {
        val (drawing, names) = drawn { KozmosSlider(20f, {}, valueRange = 0f..100f) }
        assertEquals(listOf("filled", "page", "rest"), drawing.along(names, 30f, 70f, 200f))
        assertEquals(20f, checkNotNull(drawing.extent()).height, 0.75f)
    }

    // The value over the thumb.

    private var density = 1f
    private var page = 0
    private var edge = 0

    /** The box, in dp from the slider's own corner, of all that is drawn over the slider as [hold] leaves it. */
    private fun bubble(value: Float = 60f, tooltip: Boolean = true, rtl: Boolean = false, dark: Boolean = false, hold: suspend LiveSemantics.(Rect) -> Unit): Rect? {
        var frame = 1f
        frames.last = null
        paparazzi.live(durationMillis = 700, content = {
            density = LocalDensity.current.density
            CompositionLocalProvider(
                LocalKozmosUseDarkTokens provides dark,
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr
            ) {
                KozmosMaterialTheme {
                    page = KozmosThemeTokens.primitivesColorsBackground0.toArgb()
                    edge = KozmosThemeTokens.semanticsBorderSubtle.toArgb()
                    Box(Modifier.fillMaxSize().background(Color(page)).onGloballyPositioned { frame = it.size.width.toFloat() }.padding(20.dp, 60.dp)) {
                        KozmosSlider(value, {}, Modifier.width(320.dp), valueRange = 0f..100f, showValueTooltip = tooltip, formatValue = { "${it.toInt()}%" })
                    }
                }
            }
        }) {
            view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
            (view.parent as? View)?.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
            hold(read().merged.single { it.progressRange != null }.frame)
            frames(3)
        }
        val drawn = DrawnPixels(checkNotNull(frames.last))
        val scale = drawn.width / frame * density
        var (left, top, right, bottom) = listOf(Float.MAX_VALUE, Float.MAX_VALUE, -1f, -1f)
        // Over the slider's thumb, which starts 60 down, by its own line.
        for (y in 0 until (59 * scale).toInt()) for (x in 0 until drawn.width) if (DrawnPixels.matches(drawn.argb(x, y), edge, 3)) {
            left = minOf(left, x / scale); right = maxOf(right, (x + 1) / scale)
            top = minOf(top, y / scale); bottom = maxOf(bottom, (y + 1) / scale)
        }
        return if (right < 0) null else Rect(left - 20f, top - 60f, right - 20f, bottom - 60f)
    }

    private suspend fun LiveSemantics.down(at: Offset) {
        view.dispatchTouchEvent(MotionEvent.obtain(1_000L, 1_000L, MotionEvent.ACTION_DOWN, at.x, at.y, 0))
        frames(2)
    }

    @Test fun theValueStandsSixOverTheThumbWhileItIsHeld() {
        for (dark in listOf(false, true)) {
            val held = checkNotNull(bubble(dark = dark) { down(Offset(it.left + (10 + 3f * 60) * density, it.center.y)) }) { "no bubble" }
            assertEquals("its foot over the thumb's top", -6f, held.bottom, 0.8f)
            assertEquals("12 on 16, 4 round it and its line", 26f, held.height, 1f)
            assertEquals("over the thumb's middle", 190f, held.center.x, 0.8f)
        }
    }

    @Test fun atEitherEndItIsNotCut() {
        val widths = listOf(0f to false, 100f to false, 0f to true).map { (value, rtl) ->
            val end = if ((value == 0f) != rtl) 10f else 310f
            val held = checkNotNull(bubble(value, rtl = rtl) { down(Offset(it.left + end * density, it.center.y)) }) { "no bubble at $value" }
            assertEquals("over the thumb at $value, right to left $rtl", end, held.center.x, 0.8f)
            held
        }
        assertEquals("the wider past the slider's end", true, widths[1].right > 320f)
    }

    @Test fun thePointerAndTheKeyboardShowItToo() {
        val pointed = bubble {
            val now = SystemClock.uptimeMillis()
            view.dispatchGenericMotionEvent(
                MotionEvent.obtain(
                    now, now, MotionEvent.ACTION_HOVER_ENTER, 1,
                    arrayOf(MotionEvent.PointerProperties().apply { id = 0; toolType = MotionEvent.TOOL_TYPE_MOUSE }),
                    arrayOf(MotionEvent.PointerCoords().apply { x = it.left + 190 * density; y = it.center.y }),
                    0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_MOUSE, 0
                )
            )
        }
        assertEquals("under a pointer", 190f, checkNotNull(pointed).center.x, 0.8f)
        val focused = bubble {
            view.requestFocus()
            for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) view.dispatchKeyEvent(KeyEvent(action, KeyEvent.KEYCODE_TAB))
        }
        assertEquals("with the keyboard", 190f, checkNotNull(focused).center.x, 0.8f)
    }

    @Test fun atRestAndWithoutTheOptionThereIsNone() {
        assertNull("at rest", bubble { })
        assertNull("held, and not asked for", bubble(tooltip = false) { down(Offset(it.left + 190 * density, it.center.y)) })
    }
}
