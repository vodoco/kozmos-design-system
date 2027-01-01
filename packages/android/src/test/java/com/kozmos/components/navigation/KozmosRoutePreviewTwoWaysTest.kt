package com.kozmos.components.navigation

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.kozmos.components.readSemantics
import com.kozmos.components.routepreviewpanel.KozmosRoutePreviewPanel
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosRouteOptionPresentation
import com.kozmos.contracts.KozmosRoutePreference
import com.kozmos.contracts.KozmosRouteReadiness
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-653: two ways there share the row in a panel under 381 wide, each 136 or
 * more, as the web's: the second was cut, with nothing after it to go on to.
 * In a wider one, and where there is one way or three, each is as wide as it was.
 */
class KozmosRoutePreviewTwoWaysTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val ways = listOf(
        KozmosRouteOptionPresentation("quickest", "Quickest", 240.0, "8 min", 150.0, "750 m", KozmosRoutePreference.Quickest, selected = true),
        KozmosRouteOptionPresentation("step-free", "Step-free", 720.0, "12 min", 1200.0, "1.2 km", KozmosRoutePreference.StepFree),
        KozmosRouteOptionPresentation("quiet", "Quiet", 720.0, "13 min", 1300.0, "1.3 km", KozmosRoutePreference.Quickest)
    )

    /** Where each way starts and ends, in dp from the panel's side. */
    private fun ways(panel: Int, count: Int = 2, text: Float = 1f): List<Pair<Float, Float>> {
        var density = 1f
        val tree = paparazzi.readSemantics {
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, text)) {
                density = LocalDensity.current.density
                KozmosMaterialTheme { Box(Modifier.requiredWidth(panel.dp)) {
                    KozmosRoutePreviewPanel(
                        destinationName = "Gate 12", options = ways.take(count), status = KozmosRouteReadiness.Ready,
                        backLabel = "Back", continueLabel = "Continue", onOptionSelect = {}, onBack = {}, onContinue = {}
                    )
                } }
            }
        }
        val side = tree.unmerged.single { it.description == "Route preview" }.frame.left
        return tree.merged.filter { it.selected != null }.map { (it.frame.left - side) / density to (it.frame.right - side) / density }
            .also { assertEquals("the ways read", count, it.size) }
    }

    private fun widths(panel: Int, count: Int = 2, text: Float = 1f) = ways(panel, count, text).map { (from, to) -> to - from }

    @Test fun twoShareTheRowInANarrowPanel() {
        for (panel in listOf(353, 380)) {
            val both = ways(panel)
            val each = (panel - 32 - 12) / 2f
            for ((from, to) in both) assertEquals("a way in a panel $panel wide: $both", each, to - from, 0.5f)
            assertEquals("12 between them in a panel $panel wide: $both", 12f, both[1].first - both[0].second, 0.5f)
            assertEquals("the second ends with the row in a panel $panel wide: $both", panel - 16f, both[1].second, 0.5f)
        }
    }

    @Test fun eachIsAtLeast136() = widths(300).forEach { assertEquals(136f, it, 0.5f) }

    @Test fun inAWiderPanelEachIsAsItWas() {
        for (panel in listOf(381, 402)) widths(panel).forEach { assertEquals("in a panel $panel wide", 224f, it, 0.5f) }
    }

    @Test fun oneWayOrThreeAreAsTheyWere() {
        for (count in listOf(1, 3)) widths(353, count).forEach { assertEquals("$count ways", 224f, it, 0.5f) }
    }

    /** At twice the text size two do not fit: they scroll, as they did. */
    @Test fun largeTextKeepsAWidthToReadAt() = widths(353, text = 2f).forEach { assertEquals(224f, it, 0.5f) }

    @Test fun theWordsAreAllThere() {
        val tree = paparazzi.readSemantics { KozmosMaterialTheme { Box(Modifier.requiredWidth(353.dp)) {
            KozmosRoutePreviewPanel(
                destinationName = "Gate 12", options = ways.take(2), status = KozmosRouteReadiness.Ready,
                backLabel = "Back", continueLabel = "Continue", onOptionSelect = {}, onBack = {}, onContinue = {}
            )
        } } }
        val words = tree.unmerged.filter { it.textLayout != null && it.texts.singleOrNull() in listOf("Quickest", "Step-free", "8 min", "12 min", "750 m", "1.2 km") }
        assertTrue("the ways' words were read: ${words.map { it.texts }}", words.size >= 6)
        assertEquals(emptyList<List<String>>(), words.filter { it.textLayout!!.hasVisualOverflow || (0 until it.textLayout!!.lineCount).any(it.textLayout!!::isLineEllipsized) }.map { it.texts })
    }
}
