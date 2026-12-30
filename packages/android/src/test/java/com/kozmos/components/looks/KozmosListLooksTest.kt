package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.breadcrumb.KozmosBreadcrumb
import com.kozmos.components.dialog.KozmosDialog
import com.kozmos.components.dialogWindows
import com.kozmos.components.drawPart
import com.kozmos.components.drawer.KozmosDrawerContent
import com.kozmos.components.drawer.KozmosDrawerSide
import com.kozmos.components.drawer.KozmosDrawerWords
import com.kozmos.components.drawer.KozmosFixedDrawerLayer
import com.kozmos.components.live
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.roundToInt

/**
 * What the lists, the notices and the navigation look like where the table of
 * [KozmosListTableTest] says nothing: each measured against what the web
 * draws, left to right and right to left.
 */
class KozmosListLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = Paparazzi(deviceConfig = DeviceConfig.NEXUS_5.copy(screenHeight = 1200), snapshotHandler = frames.handler)

    /** Draws [content] in 328 of width, and reads it in both directions. */
    private fun eachWay(state: String = "rest", dark: Boolean = false, content: @Composable () -> Unit, read: ListDrawing.(String) -> Unit) {
        val roles = paparazzi.rolesDrawn(frames, dark)
        for (rtl in listOf(false, true)) {
            val drawing = paparazzi.drawPart(frames, dark, zoom = 1f) {
                CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    Box(Modifier.fillMaxWidth().testTag(Whole)) { content() }
                }
            }
            ListDrawing(drawing, state, rtl) { roles.getValue(it) }.read(if (rtl) "right to left" else "left to right")
        }
    }

    /** One line that ran off the end cut the page the visitor is on; the trail began 4 in, and a chevron stood 6 from its words. */
    @Test fun aTrailStartsAtTheEdgeAndGoesOnToAnotherLine() = eachWay(content = { KozmosBreadcrumb(listOf("Boston Logan Airport", "Terminal B", "Level 2 Departures", "Settings"), {}) }) { way ->
        val (airport, terminal, level, settings) = listOf("Boston Logan Airport", "Terminal B", "Level 2 Departures", "Settings").map(::words)
        fun start(box: Rect) = start(if (rtl) box.right else box.left)
        assertEquals("$way: the trail's start", 0f, start(airport), 0.6f)
        assertEquals("$way: the second line's start", 0f, start(level), 0.6f)
        assertEquals("$way: from one line to the next", 8f, level.top - airport.bottom, 0.6f)
        assertEquals("$way: the page the visitor is on is on it", level.center.y, settings.center.y, 0.6f)
        // 8, the chevron's box of 14, and 8.
        assertEquals("$way: from name to name", 30f, between(airport, terminal), 0.6f)
        assertEquals("$way: every name whole", listOf(20f, 20f, 20f, 20f), listOf(airport, terminal, level, settings).map { it.height })
    }

    /** A drawer as wide as the web's, its line on the edge that faces the page alone, and 16 between its words. */
    @Test fun aDrawerHasOneEdgeAndSixteenBetweenItsWords() {
        for (side in KozmosDrawerSide.values()) eachWay(content = {
            Box(Modifier.height(400.dp)) {
                KozmosFixedDrawerLayer(side, false, "Layers", "Close drawer", {}) {
                    KozmosDrawerWords(KozmosDrawerContent("Layers", "Nine of them", "Every one is drawn", side, showCloseButton = false)) {}
                }
            }
        }) { way ->
            val what = "$side, $way"
            val upright = side == KozmosDrawerSide.Left || side == KozmosDrawerSide.Right
            if (upright) assertEquals("$what: a phone's whole width", 16f, start(words("Layers").let { if (rtl) it.right else it.left }), 1.1f)
            assertEquals("$what: under the description", 16f, words("Every one").top - words("Nine of").bottom, 0.6f)
            // The panel's box: as wide as the room, and as tall as its words or the room.
            val top = if (side == KozmosDrawerSide.Bottom) words("Layers").top - 19f else room.top
            val bottom = if (side == KozmosDrawerSide.Top) words("Every one").bottom + 17f else room.bottom
            val line = role("semantics-border-subtle")
            fun lined(x: Float, y: Float) = DrawnPixels.matches(drawing.at(x, y), line, 6)
            val edges = mapOf(
                "left" to lined(room.left + 0.5f, (top + bottom) / 2),
                "right" to lined(room.right - 0.5f, (top + bottom) / 2),
                "top" to lined(room.center.x, top + 0.5f),
                "bottom" to lined(room.center.x, bottom - 0.5f)
            )
            val facing = when (side) {
                KozmosDrawerSide.Left -> if (rtl) "left" else "right"
                KozmosDrawerSide.Right -> if (rtl) "right" else "left"
                KozmosDrawerSide.Top -> "bottom"
                KozmosDrawerSide.Bottom -> "top"
            }
            assertEquals("$what: where its line is", listOf(facing), edges.filterValues { it }.keys.toList())
        }
    }

    /** They touched; and with more than there is room for, the newest was the one with none. */
    @Test fun toastsAreEightApartAndTheNewestIsInView() {
        eachWay(content = { Toasts("Link copied", "Location saved") }) { way ->
            val (above, below) = toastsShown()
            assertEquals("$way: between them", 8f, below.top - above.bottom, 0.6f)
            assertTrue("$way: the newest is the lowest", words("Location saved").center.y > below.top)
        }
        eachWay(content = { Toasts("Link copied", "Location saved", "Route shared", height = 150) }) { way ->
            assertEquals("$way: the newest, whole and 16 from the bottom", 150f - 16f, toastsShown().last().bottom, 0.6f)
            assertEquals("$way: all three as tall", 1, toastsShown().map { it.height.roundToInt() }.distinct().size)
        }
    }

    /** The dialog a product fills itself was as narrow as what it held, or as the system's own width. */
    @Test fun aDialogWithItsOwnContentIsAsWideAsTheOther() {
        var box = Rect.Zero
        var density = 1f
        paparazzi.live(content = {
            density = LocalDensity.current.density
            KozmosMaterialTheme { KozmosDialog({}, Modifier.testTag("dialog")) { Text("Nine layers") } }
        }) {
            frames(4)
            box = readSemanticsOf(dialogWindows(view.rootView).single()).unmerged.first { it.tag == "dialog" }.frame
        }
        assertEquals("the window's 360 less 16 each side", 328f, box.width / density, 1f)
    }
}
