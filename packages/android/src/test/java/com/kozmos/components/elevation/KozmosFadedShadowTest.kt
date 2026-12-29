package com.kozmos.components.elevation

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.languageswitcher.KozmosLanguageOption
import com.kozmos.components.languageswitcher.KozmosLanguageSwitcher
import com.kozmos.components.live
import com.kozmos.components.locationpin.KozmosLocationPin
import com.kozmos.components.locationpin.kozmosLocationPinAt
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.toast.KozmosToastStore
import com.kozmos.components.toast.KozmosToaster
import com.kozmos.components.toast.toast
import com.kozmos.tokens.KozmosColorsDark
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import kotlin.time.Duration

/**
 * A part drawn faint keeps its shadow, faint with it. A fade is drawn in a
 * layer the node's size, which cut the shadow off at the part's edge. In the
 * dark theme on white, where a shadow is easiest to read.
 */
class KozmosFadedShadowTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @Before fun emptyTheQueue() = KozmosToastStore.reset()

    /** The greys at the points [read] gives, on white, in the dark theme. */
    private fun greys(content: @Composable (Modifier) -> Unit, read: (Rect) -> List<Offset>): List<Int> {
        val drawn = paparazzi.drawPart(frames, dark = true, zoom = 1f, ground = { Color.White }) { content(Modifier.testTag("part")) }
        val box = drawn.boxOf(drawn.tree.unmerged.first { it.tag == "part" })
        return read(box).map { DrawnPixels.lightness(drawn.at(it.x, it.y)) / 3 }
    }

    private fun assertHalf(part: String, whole: List<Int>, half: List<Int>) {
        assertTrue("$part casts a shadow there: $whole", whole.all { it < 253 })
        val meant = whole.map { 255 - (255 - it) / 2 }
        assertTrue("$part, disabled: $half, half of $whole is $meant", half.zip(meant).all { (a, b) -> kotlin.math.abs(a - b) <= 2 })
    }

    /** Beside each marker's body, which stays where it was on the map. */
    @Test fun aDisabledPinsShadowIsHalvedNotCut() {
        // How far the body's middle is over the anchor, and half its width: the
        // tile's 44, the circle's 40, and a pill as wide as five figures.
        class Pin(val name: String, val up: Float, val half: Float?, val draw: @Composable (Modifier, Boolean) -> Unit)
        val pins = listOf(
            Pin("result", 22f, null) { m, on -> KozmosLocationPin(m, number = 12345, enabled = on) },
            Pin("featured", 29f, 22f) { m, on -> KozmosLocationPin(m, featured = true, enabled = on) },
            Pin("place", 29f, 20f) { m, on -> KozmosLocationPin(m, place = true, enabled = on) }
        )
        for (pin in pins) {
            fun drawn(enabled: Boolean) = paparazzi.drawPart(frames, dark = true, zoom = 1f, ground = { Color.White }) {
                Box(Modifier.size(200.dp)) {
                    pin.draw(Modifier.kozmosLocationPinAt { IntOffset(100.dp.roundToPx(), 100.dp.roundToPx()) }, enabled)
                }
            }
            fun PartDrawing.grey(x: Float) = DrawnPixels.lightness(at(x, 100f - pin.up)) / 3
            val whole = drawn(enabled = true)
            val edge = 100f - (pin.half ?: generateSequence(20f) { it + 0.25f }.first { whole.grey(100f - it) > 130 })
            val beside = listOf(1f, 2f, 4f).map { edge - it }
            val dim = drawn(enabled = false)
            assertHalf("the ${pin.name} pin", beside.map { whole.grey(it) }, beside.map { dim.grey(it) })
        }
    }

    /** The map controls' shadow is the widest: the 24 of room it had is not enough. */
    @Test fun aDisabledLanguageSwitchersShadowIsHalvedNotCut() {
        fun at(disabled: Boolean) = greys({
            KozmosLanguageSwitcher(listOf(KozmosLanguageOption("en", "English"), KozmosLanguageOption("tr", "Türkçe")), "en", {}, it, disabled = disabled)
        }) { box ->
            listOf(2f, 8f).map { Offset(box.left - it, box.center.y) } + listOf(2f, 12f, 20f, 28f, 36f).map { Offset(box.center.x, box.bottom + it) }
        }
        assertHalf("the switcher", at(disabled = false), at(disabled = true))
    }

    @Test fun aToastsShadowFadesInWithIt() {
        val seen = mutableListOf<Pair<Float, Int>>()
        var density = 1f
        paparazzi.live(content = {
            density = LocalDensity.current.density
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides true) {
                KozmosMaterialTheme { Box { Box(Modifier.size(360.dp, 400.dp).background(Color.White)) { KozmosToaster() } } }
            }
        }) {
            toast("Saved", duration = Duration.INFINITE)
            val fill = DrawnPixels.lightness(KozmosColorsDark.primitivesColorsBackground0.toArgb()) / 3f
            repeat(20) {
                frames(1)
                val drawn = frames.last?.let { DrawnPixels(it) } ?: return@repeat
                val px = drawn.width / 360f
                // 16 from the box's edges, in the toast's last rows, 24 under its top from halfway up its slide: nearer the top a whole shadow is as faint as a cut one.
                fun grey(x: Float) = DrawnPixels.lightness(drawn.argb((x * px).toInt(), ((400 - 16 - 12) * px).toInt())) / 3
                val drawnAt = (255 - grey(24f)) / (255 - fill)
                if (drawnAt > 0.3f && drawnAt < 0.9f) seen += drawnAt to grey(12f)
            }
        }
        assertTrue("the toast was seen half drawn", seen.isNotEmpty())
        // Whole, it is 241 there, 4 outside the toast's edge.
        val cut = seen.filter { (alpha, beside) -> beside > 255 - alpha * 16 * 0.6f }
        assertEquals("drawn in part, its shadow beside it", emptyList<Pair<Float, Int>>(), cut)
    }
}
