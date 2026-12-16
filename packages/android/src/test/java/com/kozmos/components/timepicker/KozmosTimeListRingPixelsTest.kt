package com.kozmos.components.timepicker

import android.os.SystemClock
import android.view.KeyEvent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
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
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import java.util.Locale
import kotlin.math.roundToInt

/**
 * React's Listbox rings the keyboard's row, the time list's too: an inset
 * 2px of theme/600 (`box-shadow: inset 0 0 0 2px`) while the keyboard is in
 * use, none under a finger or a pointer. Read off the drawn frame, 1dp
 * inside each row's top edge, in its middle. Compose's list drew the hover
 * fill alone (found 15 Dec 2026). Listbox's own rows have no ring either;
 * that is not this test's.
 */
class KozmosTimeListRingPixelsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @OptIn(ExperimentalComposeUiApi::class)
    private fun inputIn(mode: InputMode) = object : InputModeManager {
        override val inputMode = mode
        override fun requestInputMode(inputMode: InputMode) = false
    }

    private val clock = kozmosTimeFormatter(Locale.US, is24Hour = true)

    private suspend fun LiveSemantics.key(code: Int) {
        val now = SystemClock.uptimeMillis()
        view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, code, 0, 0))
        view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, code, 0, 0))
        frames(3)
    }

    /**
     * The list, 09:30 chosen, in [mode], after [script]: whether each of
     * [rows] is ringed, by its colour 1dp inside its top edge.
     */
    private fun ringed(mode: InputMode, vararg rows: String, script: suspend LiveSemantics.() -> Unit = {}): Map<String, String?> {
        var canvas = IntSize(1, 1)
        var density = 1f
        var ring = 0
        var where = emptyMap<String, Rect>()
        paparazzi.live(content = {
            CompositionLocalProvider(LocalInputModeManager provides inputIn(mode)) {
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
                        KozmosTimeList(
                            options = kozmosTimeOptions(null, null, null, clock), selected = 9 * 60 + 30, name = "Arrival",
                            modifier = Modifier.width(240.dp), choose = {}
                        )
                    }
                }
            }
        }) {
            frames(4)
            script()
            frames(4)
            val tree = read()
            where = rows.associateWith { row -> tree.merged.single { it.texts == listOf(row) && it.placed }.frame }
        }
        val drawn = DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
        // The frame is drawn scaled: sample from its own size.
        val scale = drawn.width.toFloat() / canvas.width
        return rows.associateWith { row ->
            val frame = where.getValue(row)
            val colour = drawn.argb((frame.center.x * scale).roundToInt(), ((frame.top + density) * scale).roundToInt())
            if (DrawnPixels.matches(colour, ring, 24)) null else DrawnPixels.hex(colour)
        }
    }

    @Test fun theKeyboardsRowIsRingedAndNoOtherNorUnderAFinger() {
        val wrong = mutableListOf<String>()
        // A key opened it: the chosen row, the keyboard's, is ringed at once.
        // It opens scrolled to the chosen row's foot, so the row above is shown.
        val opened = ringed(InputMode.Keyboard, "09:30", "09:00")
        if (opened["09:30"] != null) wrong += "with the keyboard, the chosen row has no ring (${opened["09:30"]})"
        if (opened["09:00"] == null) wrong += "with the keyboard, a row it is not on is ringed"
        // The down arrow moves the ring.
        val moved = ringed(InputMode.Keyboard, "09:30", "10:00") { key(KeyEvent.KEYCODE_DPAD_DOWN) }
        if (moved["10:00"] != null) wrong += "the down arrow's row has no ring (${moved["10:00"]})"
        if (moved["09:30"] == null) wrong += "the ring stayed on the chosen row after the down arrow"
        // Under a finger, none.
        val touched = ringed(InputMode.Touch, "09:30")
        if (touched["09:30"] == null) wrong += "under a finger, the chosen row is ringed"
        assertTrue(wrong.joinToString("; "), wrong.isEmpty())
    }
}
