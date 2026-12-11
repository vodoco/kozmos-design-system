package com.kozmos.components.poidetailpanel

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosPOIAction
import com.kozmos.contracts.KozmosPOIDetailsPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosTravelEstimatePresentation
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decision 242, GAP-353: Go keeps its label and its travel estimate on one
 * line, "Go · 1 min · 45 m", as tall as Share beside it; it stacked the
 * estimate under its label and stood 56dp tall. An estimate that arrives
 * grows Go on the standard motion, at once with the system's animations
 * off. Where the strip shows too little for Go on one line with its
 * estimate, the estimate gives way rather than run Go past the strip, and
 * TalkBack still hears it as Go's state.
 */
class KozmosPOIDetailPanelGoOneLineTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    private val poi = KozmosPOIPresentation(
        id = "harbour-coffee",
        name = "Harbour Coffee Co.",
        floorId = "2",
        floorLabel = "Level 2",
        actions = listOf(KozmosPOIAction.Navigate, KozmosPOIAction.Share)
    )

    private val english = mapOf(KozmosPOIAction.Navigate to "Go", KozmosPOIAction.Share to "Share")
    private val german = mapOf(
        KozmosPOIAction.Navigate to "Wegbeschreibung starten",
        KozmosPOIAction.Share to "Mit Freunden teilen"
    )

    private val walk = KozmosTravelEstimatePresentation(durationSeconds = 60.0, durationLabel = "1 min", distanceLabel = "45 m")
    private val longWalk = KozmosTravelEstimatePresentation(durationSeconds = 720.0, durationLabel = "12 Min.", distanceLabel = "850 m")

    @Composable
    private fun Panel(
        width: Dp,
        labels: Map<KozmosPOIAction, String>,
        estimate: KozmosTravelEstimatePresentation?,
        fontScale: Float = 1f,
        animatorScale: Float? = null
    ) {
        val density = LocalDensity.current
        CompositionLocalProvider(
            LocalDensity provides Density(density.density, fontScale),
            LocalKozmosAnimatorScale provides animatorScale
        ) {
            KozmosMaterialTheme {
                // Required: the window is narrower than the widest card.
                Box(Modifier.padding(20.dp).requiredWidth(width)) {
                    KozmosPOIDetailPanel(
                        poi = poi,
                        actionLabels = labels,
                        onAction = { _, _ -> },
                        details = KozmosPOIDetailsPresentation(travelEstimate = estimate)
                    )
                }
            }
        }
    }

    private fun ReadSemantics.button(label: String): ReadNode = merged.single { label in it.texts }

    private val density get() = paparazzi.context.resources.displayMetrics.density

    private fun dp(pixels: Float) = pixels / density

    @Test
    fun goDrawsItsEstimateOnItsLineAsTallAsShare() {
        val bare = paparazzi.readSemantics { Panel(360.dp, english, null) }.button("Go")
        val tree = paparazzi.readSemantics { Panel(360.dp, english, walk) }
        val go = tree.button("Go")
        val share = tree.button("Share")
        assertEquals("Go ${go.frame} and Share ${share.frame} are not one height", share.frame.height, go.frame.height, 0.5f)
        assertEquals("the estimate made Go taller", bare.frame.height, go.frame.height, 0.5f)
        assertTrue("the estimate is not drawn beside the label: ${bare.frame} → ${go.frame}",
            dp(go.frame.width - bare.frame.width) > 30f)
        assertEquals("1 min, 45 m", go.stateDescription)
    }

    @Test
    fun inGermanAt320TheEstimateGivesWayBeforeGoRunsPastTheStrip() {
        val label = "Wegbeschreibung starten"
        val bare = paparazzi.readSemantics { Panel(320.dp, german, null) }.button(label)
        val tree = paparazzi.readSemantics { Panel(320.dp, german, longWalk) }
        val go = tree.button(label)
        val card = tree.named("Harbour Coffee Co.").bounds
        assertTrue("Go runs past the strip: ${go.frame} in $card",
            go.frame.right <= card.right - 16f * density + 0.5f)
        assertEquals("the estimate did not give way", bare.frame.width, go.frame.width, 0.5f)
        assertEquals(tree.button("Mit Freunden teilen").frame.height, go.frame.height, 0.5f)
        // Still said, though not drawn.
        assertEquals("12 Min., 850 m", go.stateDescription)

        // With the room, it is drawn.
        val wide = paparazzi.readSemantics { Panel(600.dp, german, longWalk) }.button(label)
        assertTrue("the estimate did not come back with the room: ${bare.frame} → ${wide.frame}",
            dp(wide.frame.width - bare.frame.width) > 30f)
    }

    @Test
    fun twiceTheTextSizeKeepsGoAndShareOneHeight() {
        val tree = paparazzi.readSemantics { Panel(600.dp, english, walk, fontScale = 2f) }
        assertEquals(tree.button("Share").frame.height, tree.button("Go").frame.height, 0.5f)
    }

    /** Go's width on each of [count] frames. */
    private suspend fun LiveSemantics.widths(count: Int): List<Float> =
        (1..count).map { frames(1); read().button("Go").frame.width }

    @Test
    fun anArrivingEstimateGrowsGoOnTheStandardMotion() {
        var estimate by mutableStateOf<KozmosTravelEstimatePresentation?>(null)
        paparazzi.live(content = { Panel(360.dp, english, estimate, animatorScale = 1f) }) {
            val start = read().button("Go").frame.width
            estimate = walk
            val seen = widths(20)
            val end = seen.last()
            assertTrue("Go did not grow: $start → $seen", dp(end - start) > 30f)
            assertTrue("Go jumped to its new width: $start → $seen",
                seen.any { it > start + 2f * density && it < end - 2f * density })
        }
    }

    @Test
    fun anArrivingEstimateIsDrawnAtOnceWithAnimationsOff() {
        var estimate by mutableStateOf<KozmosTravelEstimatePresentation?>(null)
        paparazzi.live(content = { Panel(360.dp, english, estimate, animatorScale = 0f) }) {
            val start = read().button("Go").frame.width
            estimate = walk
            val seen = widths(6)
            val end = seen.last()
            assertTrue("Go did not grow: $start → $seen", dp(end - start) > 30f)
            // The frame after the change lays the estimate out; none between.
            assertTrue("Go moved through widths with animations off: $start → $seen",
                seen.all { it == start || it == end })
        }
    }
}
