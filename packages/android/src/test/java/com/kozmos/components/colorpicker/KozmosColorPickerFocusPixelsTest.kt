package com.kozmos.components.colorpicker

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import kotlin.math.roundToInt

/**
 * The picker's focus, as drawn: the square's ring is every control's, 2 of the
 * theme's 600 standing 2 off it, for the keyboard alone, and a box typed in
 * has the theme's caret, and is otherwise as it was.
 */
class KozmosColorPickerFocusPixelsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val bench = PickerBench()

    @OptIn(ExperimentalComposeUiApi::class)
    private fun inputIn(mode: InputMode) = object : InputModeManager {
        override val inputMode = mode
        override fun requestInputMode(inputMode: InputMode) = false
    }

    private class Drawing(val pixels: DrawnPixels, val scale: Float, val density: Float, val ring: Int, val page: Int, val part: Rect) {
        fun at(x: Float, y: Float) = pixels.argb((x * scale).roundToInt(), (y * scale).roundToInt())
        fun ringed(x: Float, y: Float) = DrawnPixels.matches(at(x, y), ring, 24)
    }

    /** The part called [name], with the focus where it is asked for. */
    private fun drawn(name: String, focused: Boolean, mode: InputMode = InputMode.Keyboard, dark: Boolean = false): Drawing {
        var canvas = IntSize(1, 1)
        var ring = 0
        var page = 0
        var part = Rect.Zero
        paparazzi.live(durationMillis = 400, content = {
            CompositionLocalProvider(LocalInputModeManager provides inputIn(mode), LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    ring = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                    page = KozmosThemeTokens.primitivesColorsBackground0.toArgb()
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0).onGloballyPositioned { canvas = it.size }.padding(16.dp)) {
                        bench.Picker()
                    }
                }
            }
        }) {
            with(bench) {
                if (focused) focus(name)
                frames(3)
                part = named(name).frame
            }
        }
        val pixels = DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
        return Drawing(pixels, pixels.width.toFloat() / canvas.width, bench.density, ring, page, part)
    }

    @Test fun theKeyboardsSquareIsRingedAsEveryControlIs() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for ((focused, mode) in listOf(true to InputMode.Keyboard, true to InputMode.Touch, false to InputMode.Keyboard)) {
            val drawing = drawn("Choose saturation and lightness", focused, mode, dark)
            val (box, dp) = drawing.part to drawing.density
            val name = "dark $dark, focused $focused, $mode"
            for ((side, x, y) in listOf(
                Triple("top", box.center.x, box.top - 3 * dp), Triple("bottom", box.center.x, box.bottom + 3 * dp),
                Triple("left", box.left - 3 * dp, box.center.y), Triple("right", box.right + 3 * dp, box.center.y)
            )) if (drawing.ringed(x, y) != (focused && mode == InputMode.Keyboard)) wrong += "$name: $side is ${DrawnPixels.hex(drawing.at(x, y))}"
            if (!DrawnPixels.matches(drawing.at(box.center.x, box.top - 1 * dp), drawing.page, 24)) wrong += "$name: no gap round it"
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    @Test fun aBoxTypedInHasTheThemesCaretAndIsOtherwiseAsItWas() {
        for (dark in listOf(false, true)) {
            val rest = drawn("Hue value", focused = false, dark = dark)
            val typed = drawn("Hue value", focused = true, dark = dark)
            val box = rest.part
            assertEquals("it does not move", box, typed.part)
            val changed = (0 until (box.width).toInt()).flatMap { x -> (0 until box.height.toInt()).map { y -> box.left + x to box.top + y } }
                .filter { (x, y) -> rest.at(x, y) != typed.at(x, y) }
            assertEquals("something other than a caret, dark $dark", emptyList<Any>(), changed.filterNot { (x, _) -> x in changed.minOf { it.first }..(changed.minOf { it.first } + 4 * rest.density) })
            assertEquals("the caret's colour, dark $dark", true, changed.any { (x, y) -> typed.ringed(x, y) })
        }
    }
}
