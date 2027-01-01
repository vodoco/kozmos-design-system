package com.kozmos.components.drawer

import android.graphics.Insets
import android.view.WindowInsets
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material3.DrawerState
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadSemantics
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.dialogWindows
import com.kozmos.components.live
import com.kozmos.components.press
import com.kozmos.components.readSettledSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decision 334 (GAP-573): a drawer at a side never covers the whole screen. At
 * least 48 of the page stays beside it, at every width and text size and
 * clear of a cutout or a bar there, and a press in it closes the drawer.
 */
class KozmosDrawerStripTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var density = 1f
    private val sides = listOf(KozmosDrawerSide.Left, KozmosDrawerSide.Right)
    private val ways = listOf(LayoutDirection.Ltr, LayoutDirection.Rtl)

    private fun Rect.dp() = Rect(left / density, top / density, right / density, bottom / density)
    private fun ReadSemantics.pane(name: String) = merged.single { it.paneTitle == name }.bounds.dp()

    /** Left is the start: right to left it stands at the right. */
    private fun atTheLeft(side: KozmosDrawerSide, way: LayoutDirection) = (side == KozmosDrawerSide.Left) == (way == LayoutDirection.Ltr)

    @Test fun fortyEightOfThePageStaysBesideItAtEveryWidthAndTextSize() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C)
        data class Case(val width: Int, val side: KozmosDrawerSide, val way: LayoutDirection, val text: Float) {
            override fun toString() = "$width wide, $side, $way, text $text"
        }
        val cases = listOf(240, 320, 360, 412, 431, 432, 600, 840).flatMap { width -> sides.flatMap { side -> ways.flatMap { way -> listOf(1f, 2f).map { Case(width, side, way, it) } } } }
        val tree = paparazzi.readSettledSemantics {
            val screen = LocalDensity.current
            density = screen.density
            KozmosMaterialTheme {
                Box {
                    for (case in cases) Box(Modifier.size(case.width.dp, 600.dp).semantics { contentDescription = "Screen: $case" }) {
                        CompositionLocalProvider(LocalLayoutDirection provides case.way, LocalDensity provides Density(screen.density, case.text)) {
                            KozmosFixedDrawerLayer(case.side, true, "$case", "Close drawer", {}) {
                                KozmosDrawerWords(KozmosDrawerContent("Filters for this floor", "What the map shows.", side = case.side)) {}
                            }
                        }
                    }
                }
            }
        }
        val wrong = cases.mapNotNull { case ->
            val screen = tree.named("Screen: $case").bounds.dp()
            val panel = tree.pane("$case")
            val left = atTheLeft(case.side, case.way)
            val strip = if (left) screen.right - panel.right else panel.left - screen.left
            val edge = if (left) panel.left - screen.left else screen.right - panel.right
            val asItShould = minOf(384f, case.width - 48f)
            "$case: $strip of the page beside it, ${panel.width} wide, $edge from its edge".takeIf {
                strip < 47.9f || kotlin.math.abs(panel.width - asItShould) > 0.6f || kotlin.math.abs(edge) > 0.6f
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    /** A bar and a cutout, each this far in from the window's left and right. */
    private class Edges(val what: String, val bars: Pair<Int, Int> = 0 to 0, val cutout: Pair<Int, Int> = 0 to 0)

    private fun LiveSemantics.give(edges: Edges) {
        fun Pair<Int, Int>.px() = Insets.of((first * density).toInt(), 0, (second * density).toInt(), 0)
        view.dispatchApplyWindowInsets(
            WindowInsets.Builder()
                .setInsets(WindowInsets.Type.navigationBars(), edges.bars.px())
                .setInsets(WindowInsets.Type.displayCutout(), edges.cutout.px())
                .build()
        )
    }

    private val phonesEdges = listOf(
        Edges("nothing"),
        Edges("a bar at the left", bars = 48 to 0), Edges("a bar at the right", bars = 0 to 48),
        Edges("a cutout at the left", cutout = 40 to 0), Edges("a cutout at the right", cutout = 0 to 40),
        Edges("a cutout wider than its bar at the left", bars = 24 to 0, cutout = 40 to 0),
        Edges("a cutout at the left, a bar at the right", bars = 0 to 48, cutout = 40 to 0)
    )

    @Test fun theFortyEightIsOfPageThatIsSeen() {
        val wrong = mutableListOf<String>()
        for (side in sides) for (way in ways) paparazzi.live(content = {
            density = LocalDensity.current.density
            CompositionLocalProvider(LocalLayoutDirection provides way) {
                KozmosMaterialTheme { KozmosFixedDrawerLayer(side, true, "Filters", "Close drawer", {}) { Text("Levels") } }
            }
        }) {
            for (edges in phonesEdges) {
                give(edges)
                frames(4)
                val panel = read().pane("Filters")
                val screen = view.width / density
                val left = atTheLeft(side, way)
                // From the panel to what covers the page on that side.
                val seen = if (left) screen - maxOf(edges.bars.second, edges.cutout.second) - panel.right else panel.left - maxOf(edges.bars.first, edges.cutout.first)
                val own = if (left) panel.left - edges.bars.first else screen - edges.bars.second - panel.right
                if (kotlin.math.abs(seen - 48f) > 0.6f) wrong += "$side, $way, ${edges.what}: $seen of the page is seen, on a screen $screen wide"
                if (kotlin.math.abs(own) > 0.6f) wrong += "$side, $way, ${edges.what}: it stands $own from the bar at its own edge"
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    /** In the drawer's own window, on a phone 360 wide. */
    @Test fun aPressInItClosesTheDrawerAndReachesNothingUnderIt() {
        for (side in sides) for (dismissible in listOf(true, false)) for (from in listOf(2f, 24f, 46f)) {
            var open by mutableStateOf(true)
            var asked = 0
            var page = 0
            paparazzi.live(content = {
                density = LocalDensity.current.density
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                    KozmosMaterialTheme {
                        KozmosDrawer(open, { asked++; open = false }, "Filters", side = side, dismissible = dismissible) {
                            Box(Modifier.fillMaxSize().clickable { page++ }) { Text("Page") }
                        }
                    }
                }
            }) {
                frames(6)
                val window = dialogWindows(view.rootView).single()
                val what = "$side, dismissible $dismissible, $from from the screen's edge"
                assertEquals("$what: this phone's width", 360f, window.width / density, 0.5f)
                press(Offset(if (side == KozmosDrawerSide.Left) window.width - from * density else from * density, window.height / 2f), Press.Finger, on = window)
                assertEquals("$what: asked to close", if (dismissible) 1 else 0, asked)
                frames(12)
                assertEquals("$what: the drawer's windows left", if (dismissible) 0 else 1, dialogWindows(view.rootView).size)
                assertEquals("$what: the page under it was pressed", 0, page)
            }
        }
    }

    @Test fun rightToLeftTheStripIsPressedAtTheOtherSide() {
        for (side in sides) for (dismissible in listOf(true, false)) {
            var asked = 0
            paparazzi.live(content = {
                density = LocalDensity.current.density
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication, LocalLayoutDirection provides LayoutDirection.Rtl) {
                    KozmosMaterialTheme { KozmosFixedDrawerLayer(side, true, "Filters", "Close drawer", { asked++ }, dismissible) { Text("Levels") } }
                }
            }) {
                frames(3)
                press(Offset(if (side == KozmosDrawerSide.Left) 24 * density else view.width - 24 * density, view.height / 2f), Press.Finger)
                assertEquals("$side, dismissible $dismissible", if (dismissible) 1 else 0, asked)
            }
        }
    }

    /** The drawer on Material's own state leaves more, 64, and as much of what is seen. */
    @Test fun theDrawerOnMaterialsStateLeavesItToo() {
        val wrong = mutableListOf<String>()
        for (way in ways) for (edges in phonesEdges) {
            val state = DrawerState(DrawerValue.Open)
            paparazzi.live(content = {
                density = LocalDensity.current.density
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication, LocalLayoutDirection provides way) {
                    KozmosMaterialTheme {
                        KozmosDrawer({ Box(Modifier.fillMaxWidth().height(80.dp).semantics { contentDescription = "Sheet" }) }, drawerState = state) { Text("Page") }
                    }
                }
            }) {
                give(edges)
                frames(4)
                val sheet = read().named("Sheet").bounds.dp()
                val screen = view.width / density
                val seen = if (way == LayoutDirection.Ltr) screen - maxOf(edges.bars.second, edges.cutout.second) - sheet.right else sheet.left - maxOf(edges.bars.first, edges.cutout.first)
                if (seen < 47.9f) wrong += "$way, ${edges.what}: $seen of the page is seen"
                if (edges.what == "nothing" && kotlin.math.abs(seen - 64f) > 0.6f) wrong += "$way: $seen beside it, where it has always left 64"
                val hidden = if (way == LayoutDirection.Ltr) maxOf(edges.bars.second, edges.cutout.second) else maxOf(edges.bars.first, edges.cutout.first)
                val into = (hidden + 24) * density
                press(Offset(if (way == LayoutDirection.Ltr) view.width - into else into, view.height / 2f), Press.Finger)
                frames(20)
                if (state.currentValue != DrawerValue.Closed) wrong += "$way, ${edges.what}: a press beside it did not close it"
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    /** What the strip is not for: a drawer at the top or the bottom, and one in place. */
    @Test fun theOthersAreAsWideAsTheyWere() {
        for (side in listOf(KozmosDrawerSide.Top, KozmosDrawerSide.Bottom)) {
            val panel = paparazzi.readSettledSemantics {
                density = LocalDensity.current.density
                KozmosMaterialTheme { Box(Modifier.size(360.dp, 600.dp)) { KozmosFixedDrawerLayer(side, true, "Filters", "Close drawer", {}) { Text("Levels") } } }
            }.pane("Filters")
            assertEquals("$side", 360f, panel.width, 0.6f)
        }
        val inPlace = paparazzi.readSettledSemantics {
            density = LocalDensity.current.density
            KozmosMaterialTheme { Box(Modifier.size(360.dp, 600.dp)) { KozmosDrawer(true, {}, "Filters", placement = KozmosDrawerPlacement.Inline) { } } }
        }.pane("Filters")
        assertEquals("in place", 328f, inPlace.width, 0.6f)
        assertTrue("in place", inPlace.left in 15.4f..16.6f)
    }
}
