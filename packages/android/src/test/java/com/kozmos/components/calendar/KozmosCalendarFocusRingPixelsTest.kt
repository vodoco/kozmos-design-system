package com.kozmos.components.calendar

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
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import java.time.LocalDate
import java.time.YearMonth
import java.util.Locale
import kotlin.math.roundToInt

/**
 * The keyboard's ring round a day with no fill, and round a month button,
 * read off the drawn frame:
 * React's `ring-2 ring-offset-2`, a 2dp band of theme/600 2dp outside the
 * day, and nothing of it inside the day's edge. `kozmosFocusRing` stroked
 * centred on the edge and left the control's fill to cover the inner
 * halves: a day with none showed a second theme/600 band 2 to 4dp inside
 * its edge (found 15 Dec 2026).
 */
class KozmosCalendarFocusRingPixelsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @OptIn(ExperimentalComposeUiApi::class)
    private val keyboard = object : InputModeManager {
        override val inputMode = InputMode.Keyboard
        override fun requestInputMode(inputMode: InputMode) = false
    }

    @Test fun theKeyboardsRingOnADayWithNoFillIsDrawnOutsideItsEdgeOnly() {
        var ring = 0
        var density = 1f
        var canvas = IntSize(1, 1)
        var focused = false
        var day = Rect.Zero
        paparazzi.live(content = {
            CompositionLocalProvider(LocalInputModeManager provides keyboard) {
                KozmosMaterialTheme {
                    ring = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                    density = LocalDensity.current.density
                    Box(
                        Modifier
                            .fillMaxSize()
                            .background(KozmosThemeTokens.primitivesColorsBackground0)
                            .onGloballyPositioned { canvas = it.size }
                            .padding(16.dp)
                    ) {
                        // Nothing chosen and today in June: the keyboard's day
                        // is May's first, which has no fill.
                        KozmosCalendar(
                            value = null, onValueChange = {}, locale = Locale.US,
                            defaultMonth = YearMonth.of(2026, 5), today = LocalDate.of(2026, 6, 3), autoFocus = true
                        )
                    }
                }
            }
        }) {
            frames(4)
            val tree = read()
            focused = tree.unmerged.any { it.focused == true }
            day = tree.merged.single { it.description == "Friday, May 1, 2026" || it.description?.startsWith("Friday, May 1, 2026,") == true }.frame
        }
        assertTrue("the grid never took the keyboard's focus, so no ring was drawn", focused)
        val drawn = DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
        // The frame is drawn scaled: positions from its own size.
        val scale = drawn.width.toFloat() / canvas.width
        fun px(at: Float) = (at * scale).roundToInt()
        fun isRing(x: Int, y: Int) = DrawnPixels.matches(drawn.argb(x, y), ring, 24)
        val dp = density

        // Across the day's middle row and down its middle column, where its
        // edge is straight: the ring outside the edge (2 to 4dp out), and
        // nothing of it inside, 1dp in from the edge to the middle.
        val middleY = px(day.center.y)
        val middleX = px(day.center.x)
        val outsideLeft = (px(day.left - 5 * dp)..px(day.left)).count { isRing(it, middleY) }
        val outsideTop = (px(day.top - 5 * dp)..px(day.top)).count { isRing(middleX, it) }
        val inside = mutableListOf<String>()
        for (y in (middleY - 1)..(middleY + 1)) for (x in px(day.left + dp)..px(day.right - dp)) {
            if (isRing(x, y)) inside += "($x, $y)"
        }
        for (x in (middleX - 1)..(middleX + 1)) for (y in px(day.top + dp)..px(day.bottom - dp)) {
            if (isRing(x, y)) inside += "($x, $y)"
        }
        assertTrue("no ${DrawnPixels.hex(ring)} ring outside the day's edge: $outsideLeft at its left, $outsideTop above", outsideLeft > 0 && outsideTop > 0)
        assertTrue(
            "${inside.size} ${DrawnPixels.hex(ring)} pixels inside the day's edge (the day at ${px(day.left)}..${px(day.right)} × " +
                "${px(day.top)}..${px(day.bottom)}): ${inside.take(8)}",
            inside.isEmpty()
        )
    }

    /**
     * A month button with the keyboard's focus is ringed as a day is, as
     * React's `.kozmos-calendar-nav-button:focus-visible`: 2dp of theme/600
     * 2dp outside its edge, on Control's corner. It drew none (15 Dec 2026).
     */
    @Test fun theKeyboardsRingIsDrawnRoundAFocusedMonthButton() {
        var ring = 0
        var density = 1f
        var canvas = IntSize(1, 1)
        var focused: Boolean? = null
        var button = Rect.Zero
        paparazzi.live(content = {
            CompositionLocalProvider(LocalInputModeManager provides keyboard) {
                KozmosMaterialTheme {
                    ring = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                    density = LocalDensity.current.density
                    Box(
                        Modifier
                            .fillMaxSize()
                            .background(KozmosThemeTokens.primitivesColorsBackground0)
                            .onGloballyPositioned { canvas = it.size }
                            .padding(16.dp)
                    ) {
                        KozmosCalendar(
                            value = null, onValueChange = {}, locale = Locale.US,
                            defaultMonth = YearMonth.of(2026, 5), today = LocalDate.of(2026, 6, 3)
                        )
                    }
                }
            }
        }) {
            frames(4)
            read().merged.single { it.description == "Next month" }.requestFocus?.invoke()
            frames(4)
            val next = read().merged.single { it.description == "Next month" }
            focused = next.focused
            button = next.frame
        }
        assertTrue("Next month never took the keyboard's focus", focused == true)
        val drawn = DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
        val scale = drawn.width.toFloat() / canvas.width
        fun px(at: Float) = (at * scale).roundToInt()
        fun isRing(x: Int, y: Int) = DrawnPixels.matches(drawn.argb(x, y), ring, 24)
        val dp = density

        // Past its end, where the calendar ends, and above it, across the
        // middle of each edge: the ring 2 to 4dp out.
        val middleY = px(button.center.y)
        val middleX = px(button.center.x)
        val outsideEnd = (px(button.right)..px(button.right + 5 * dp)).count { isRing(it, middleY) }
        val outsideTop = (px(button.top - 5 * dp)..px(button.top)).count { isRing(middleX, it) }
        assertTrue(
            "no ${DrawnPixels.hex(ring)} ring outside Next month's edge: $outsideEnd past its end, $outsideTop above",
            outsideEnd > 0 && outsideTop > 0
        )
    }
}
