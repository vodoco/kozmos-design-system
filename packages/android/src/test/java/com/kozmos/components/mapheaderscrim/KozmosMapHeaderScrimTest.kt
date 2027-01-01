package com.kozmos.components.mapheaderscrim

import android.graphics.Insets
import android.view.View
import android.view.WindowInsets
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.locationpin.KozmosLocationPin
import com.kozmos.components.press
import com.kozmos.components.surface.LocalKozmosGlassIsWhole
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.abs
import kotlin.math.pow

/** The blur behind the words at the top of a map (GAP-243), read off what is drawn. */
class KozmosMapHeaderScrimTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, snapshotHandler = frames.handler)

    private fun draw(dark: Boolean = false, whole: Boolean = false, content: @Composable () -> Unit): PartDrawing =
        paparazzi.drawPart(frames, dark, zoom = 1f) {
            CompositionLocalProvider(LocalKozmosGlassIsWhole provides whole) { Box(Modifier.size(300.dp, 300.dp)) { content() } }
        }

    /** A map of upright bars, 10 wide, black and white. */
    @Composable private fun Bars() = Canvas(Modifier.fillMaxSize()) {
        drawRect(Color.White)
        for (i in 0 until 15) drawRect(Color.Black, Offset(i * 20.dp.toPx(), 0f), Size(10.dp.toPx(), size.height))
    }

    @Composable private fun Filled(colour: Long) = Box(Modifier.fillMaxSize().background(Color(colour)))

    private fun red(argb: Int) = argb shr 16 and 0xFF

    /** How far a black bar and the white one beside it are apart at a height: 255 on the bare map. */
    private fun PartDrawing.apart(y: Float, x: Float = 145f) = abs(red(at(x, y)) - red(at(x + 10f, y)))

    @Test fun theMapIsBlurredWholeFor55PerCentAndFadesOutDownTo180() {
        val drawn = draw { KozmosMapHeaderScrim { Bars() } }
        for (y in listOf(1f, 20f, 60f, 95f)) for (x in listOf(5f, 145f, 285f)) {
            assertTrue("at $x, $y the bars are ${drawn.apart(y, x)} apart", drawn.apart(y, x) <= 12)
        }
        // A quarter, half and three quarters of the way down the fade, from 99 to 180.
        for (part in listOf(0.25f, 0.5f, 0.75f)) {
            assertEquals("$part down the fade", 255 * part, drawn.apart(99f + 81f * part).toFloat(), 10f)
        }
        for (y in listOf(181f, 200f, 290f)) assertEquals("under it, at $y", 255, drawn.apart(y))
    }

    @Test fun itHasNoTintAndNoEdgeAndMakesColoursALittleStronger() {
        for (dark in listOf(false, true)) {
            val grey = draw(dark) { KozmosMapHeaderScrim { Filled(0xFF808080) } }
            for (y in 1..299) for (x in listOf(1f, 150f, 299f)) {
                assertTrue("dark $dark: at $x, $y it is ${DrawnPixels.hex(grey.at(x, y.toFloat()))}", DrawnPixels.matches(grey.at(x, y.toFloat()), 0xFF808080.toInt(), 2))
            }
        }
        // CSS's saturate(1.2) of #6080A0, and the map's own colour under it.
        val blue = draw { KozmosMapHeaderScrim { Filled(0xFF6080A0) } }
        assertTrue("it is ${DrawnPixels.hex(blue.at(150f, 50f))}", DrawnPixels.matches(blue.at(150f, 50f), 0xFF5A80A7.toInt(), 2))
        assertTrue(DrawnPixels.matches(blue.at(150f, 200f), 0xFF6080A0.toInt(), 1))
    }

    @Test fun aHeightKeepsItsShape() {
        val drawn = draw { KozmosMapHeaderScrim(height = 240.dp) { Bars() } }
        assertTrue("whole down to 132", drawn.apart(128f) <= 12)
        assertEquals("half way down the fade", 127f, drawn.apart(186f).toFloat(), 10f)
        assertEquals(255, drawn.apart(242f))
        // Taller than the map, it is cut, not squeezed.
        val tall = draw { KozmosMapHeaderScrim(height = 600.dp) { Bars() } }
        assertTrue("whole to the map's foot", tall.apart(298f) <= 12)
    }

    @Test fun withTransparencyReducedOrWithNoMapGivenItIsAFadeOfSurface0() {
        for (dark in listOf(false, true)) {
            val surface = if (dark) 0 else 255
            for ((name, drawn) in listOf(
                "reduced" to draw(dark, whole = true) { KozmosMapHeaderScrim { Filled(0xFF808080) } },
                "on its own" to draw(dark) { Filled(0xFF808080); KozmosMapHeaderScrim() }
            )) {
                val on = "$name, dark $dark"
                for (y in listOf(1f, 50f, 98f)) for (x in listOf(1f, 299f)) assertEquals("$on: at $x, $y", surface.toFloat(), red(drawn.at(x, y)).toFloat(), 1f)
                for (part in listOf(0.25f, 0.5f, 0.75f)) {
                    assertEquals("$on: $part down the fade", surface + (128 - surface) * part, red(drawn.at(150f, 99f + 81f * part)).toFloat(), 3f)
                }
                assertEquals("$on: under it", 128f, red(drawn.at(150f, 182f)).toFloat(), 1f)
            }
        }
    }

    /** A phone's status bar, as the window gives it: [over] of it stands over the drawing, which starts a margin down the window. */
    @Composable private fun StatusBar(over: Int) {
        val view = LocalView.current
        // Once it is placed: a window gives its own, none here, as it opens.
        Spacer(Modifier.onGloballyPositioned {
            val bar = Insets.of(0, ((over + PartDrawing.Margin) * view.resources.displayMetrics.density).toInt(), 0, 0)
            view.dispatchApplyWindowInsets(WindowInsets.Builder().setInsets(WindowInsets.Type.statusBars(), bar).build())
        })
    }

    @Test fun underTheStatusBarItsHeightStartsBelowTheBar() {
        // 40 more of it, whole.
        val blurred = draw { KozmosMapHeaderScrim { Bars() }; StatusBar(40) }
        for (y in listOf(1f, 39f, 135f)) assertTrue("blurred at $y", blurred.apart(y) <= 12)
        assertEquals("half way down the fade", 127f, blurred.apart(40f + 99f + 40.5f).toFloat(), 10f)
        assertEquals("under it", 255, blurred.apart(222f))
        for (reduced in listOf(true, false)) {
            val faded = draw(dark = true, whole = reduced) {
                if (reduced) KozmosMapHeaderScrim { Filled(0xFF808080) } else { Filled(0xFF808080); KozmosMapHeaderScrim() }
                StatusBar(40)
            }
            for ((y, want) in listOf(1f to 0f, 138f to 0f, 179.5f to 64f, 222f to 128f)) assertEquals("reduced $reduced: at $y", want, red(faded.at(150f, y)).toFloat(), 3f)
        }
        // Lower on the page no bar stands over it.
        val lower = draw(dark = true) { Filled(0xFF808080); Box(Modifier.padding(top = 60.dp)) { KozmosMapHeaderScrim() }; StatusBar(40) }
        for ((y, want) in listOf(61f to 0f, 158f to 0f, 199.5f to 64f, 242f to 128f)) assertEquals("lower: at $y", want, red(lower.at(150f, y)).toFloat(), 3f)
    }

    /** A canvas in memory draws no blur: the words are still readable on it. */
    @Test fun onACanvasInMemoryItIsTheFade() {
        val drawn = draw {
            val view = LocalView.current
            view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
            KozmosMapHeaderScrim { Filled(0xFF808080) }
        }
        assertEquals(255f, red(drawn.at(150f, 50f)).toFloat(), 1f)
        assertEquals(128f, red(drawn.at(150f, 200f)).toFloat(), 1f)
    }

    /** Over a map with a filled pin where the words are, each map with its own theme: 4.5:1 at the worst point. */
    @Test fun theTextInkReadsOnIt() {
        fun light(argb: Int): Double = listOf(16 to 0.2126, 8 to 0.7152, 0 to 0.0722).sumOf { (shift, part) ->
            val c = (argb shr shift and 0xFF) / 255.0
            part * if (c <= 0.03928) c / 12.92 else ((c + 0.055) / 1.055).pow(2.4)
        }
        for (dark in listOf(false, true)) {
            val drawn = draw(dark) {
                KozmosMapHeaderScrim {
                    Filled(if (dark) 0xFF2B3138 else 0xFFEEF0F3)
                    KozmosLocationPin(label = "Beacon 7", number = 7, selected = true)
                }
            }
            val ink = if (dark) 1.0 else 0.0
            val worst = (0..199).minOf { i ->
                val ground = light(drawn.at((i % 20) * 4f + 1f, (i / 20) * 8f + 1f))
                (maxOf(ink, ground) + 0.05) / (minOf(ink, ground) + 0.05)
            }
            assertTrue("dark $dark: $worst to 1", worst >= 4.5)
        }
    }

    @Test fun aPressGoesThroughItToTheMapAndTalkBackHearsOnlyTheMap() {
        for (own in listOf(false, true)) {
            var pressed = 0
            paparazzi.live(content = {
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                    KozmosMaterialTheme {
                        val map = @Composable { Box(Modifier.size(200.dp).semantics { contentDescription = "Map" }.clickable { pressed++ }) }
                        Box { if (own) { map(); KozmosMapHeaderScrim() } else KozmosMapHeaderScrim(map = map) }
                    }
                }
            }) {
                press(Offset(100f, 100f), Press.Finger)
                assertEquals("own $own", 1, pressed)
                assertEquals("own $own", listOf("Map"), read().unmerged.mapNotNull { it.words })
            }
        }
    }
}
