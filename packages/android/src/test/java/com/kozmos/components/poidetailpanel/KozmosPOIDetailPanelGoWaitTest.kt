package com.kozmos.components.poidetailpanel

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.unit.dp
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.live
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosPOIAction
import com.kozmos.contracts.KozmosPOIDetailsPresentation
import com.kozmos.contracts.KozmosPOIHostActionPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosTravelEstimatePresentation
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decision 248 (GAP-370): after a tap on Go, Pointr's SDK waits for a
 * position on the site, then calculates the route. Go says which on its
 * second line, in the product's words, its state's `loadingLabel`: drawn in
 * its estimate's place, Go 56 tall with them or without them (decision
 * 249), and heard as its state in place of the estimate, politely as each
 * phase changes. Without words a loading Go
 * draws its estimate and says the panel's `loadingLabel`, as before. The
 * same cases as the web's stories and SwiftUI's tests.
 */
class KozmosPOIDetailPanelGoWaitTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    private val walk = KozmosTravelEstimatePresentation(
        durationSeconds = 240.0,
        durationLabel = "4 min",
        distanceLabel = "300 m"
    )

    @Composable
    private fun Panel(
        go: KozmosPOIActionState? = null,
        hostStates: Map<String, KozmosPOIActionState> = emptyMap(),
        estimate: KozmosTravelEstimatePresentation? = walk,
        toggles: Map<KozmosPOIAction, KozmosPOIActionState> = emptyMap()
    ) {
        KozmosMaterialTheme {
            Box(Modifier.width(360.dp)) {
                KozmosPOIDetailPanel(
                    poi = KozmosPOIPresentation(
                        id = "harbour-coffee",
                        name = "Harbour Coffee Co.",
                        actions = listOf(KozmosPOIAction.Navigate, KozmosPOIAction.Share) + toggles.keys
                    ),
                    actionLabels = mapOf(
                        KozmosPOIAction.Navigate to "Go",
                        KozmosPOIAction.Share to "Share",
                        KozmosPOIAction.Favourite to "Favourite",
                        KozmosPOIAction.Bookmark to "Bookmark"
                    ),
                    onAction = { _, _ -> },
                    actionStates = toggles + (go?.let { mapOf(KozmosPOIAction.Navigate to it) } ?: emptyMap()),
                    details = KozmosPOIDetailsPresentation(
                        travelEstimate = estimate,
                        hostActions = listOf(KozmosPOIHostActionPresentation(id = "open-in-app", label = "Open in app"))
                    ),
                    hostActionStates = hostStates,
                    onHostAction = { _, _ -> }
                )
            }
        }
    }

    private val density get() = paparazzi.context.resources.displayMetrics.density

    private fun ReadSemantics.go(): ReadNode = merged.single { "Go" in it.texts }

    private fun ReadNode.heightDp() = frame.height / density

    @Test
    fun goSaysWhatItWaitsForAsItsStatePolitelyAndTakesNoPress() {
        for (words in listOf("Finding your location…", "Finding your route…")) {
            val go = paparazzi.readSemantics { Panel(KozmosPOIActionState(loading = true, loadingLabel = words)) }.go()
            assertEquals(words, go.stateDescription)
            assertEquals("each phase is not said as it changes", LiveRegionMode.Polite, go.liveRegion)
            assertFalse("a waiting Go can be pressed", go.enabled)
            // The words are said as its state, not read again as its text.
            assertEquals(listOf("Go"), go.texts)
        }
    }

    /**
     * The words take the estimate's line, not a line of their own: a
     * waiting Go is as tall as a ready one with its estimate. And Go is 56
     * tall with or without a second line (decision 249): ready with no
     * estimate too, and Share beside it 44.
     */
    @Test
    fun theWordsTakeTheEstimatesLineAndGoIs56WithOrWithoutOne() {
        val waiting = KozmosPOIActionState(loading = true, loadingLabel = "Finding your route…")
        val ready = paparazzi.readSemantics { Panel() }.go().heightDp()
        assertEquals("a ready Go with its estimate is not 56dp", 56f, ready, 0.5f)
        val waitingWithEstimate = paparazzi.readSemantics { Panel(waiting) }.go().heightDp()
        assertEquals("the words are drawn beside the estimate, or not at all", ready, waitingWithEstimate, 0.5f)
        val waitingAlone = paparazzi.readSemantics { Panel(waiting, estimate = null) }.go().heightDp()
        assertEquals("a waiting Go with no estimate is not 56dp", 56f, waitingAlone, 0.5f)
        val tree = paparazzi.readSemantics { Panel(estimate = null) }
        assertEquals("a ready Go with no estimate is not 56dp", 56f, tree.go().heightDp(), 0.5f)
        val share = tree.merged.single { "Share" in it.texts }
        assertTrue("Share is not one line: ${share.heightDp()}", share.heightDp() < 56f - 0.5f)
    }

    /**
     * A Go with no estimate keeps its height as the wait's words appear,
     * change and go: it never jumps from 44 to 56 and back (decision 249).
     */
    @Test
    fun aGoWithNoEstimateKeepsItsHeightAsTheWaitsWordsComeAndGo() {
        var go by mutableStateOf<KozmosPOIActionState?>(null)
        paparazzi.live(content = { Panel(go, estimate = null) }) {
            val heights = mutableListOf(read().go().heightDp())
            for (words in listOf("Finding your location…", "Finding your route…", null)) {
                go = words?.let { KozmosPOIActionState(loading = true, loadingLabel = it) }
                frames(2)
                heights += read().go().heightDp()
            }
            heights.forEach { assertEquals("Go's height moved: $heights", 56f, it, 0.5f) }
        }
    }

    /**
     * Blank words, empty or white space, are none, as on the web: Go says
     * the panel's `loadingLabel`, not an empty state, and is no live region.
     */
    @Test
    fun blankWordsAreNone() {
        for (blank in listOf("", "   ")) {
            val go = paparazzi.readSemantics { Panel(KozmosPOIActionState(loading = true, loadingLabel = blank)) }.go()
            assertEquals("\"$blank\"", "Loading", go.stateDescription)
            assertNull("\"$blank\" is a live region", go.liveRegion)
        }
    }

    /**
     * The header's toggles wait as every action does: the spinner in the
     * icon's place, and the words said as the toggle's state, politely as
     * they change; without words, the panel's `loadingLabel`.
     */
    @Test
    fun aWaitingHeaderToggleSaysWhatItWaitsFor() {
        val tree = paparazzi.readSemantics {
            Panel(
                toggles = mapOf(
                    KozmosPOIAction.Bookmark to KozmosPOIActionState(loading = true, loadingLabel = "Saving…"),
                    KozmosPOIAction.Favourite to KozmosPOIActionState(loading = true)
                )
            )
        }
        val bookmark = tree.merged.single { it.description == "Bookmark" }
        assertEquals("Saving…", bookmark.stateDescription)
        assertEquals(LiveRegionMode.Polite, bookmark.liveRegion)
        assertFalse("a waiting toggle can be pressed", bookmark.enabled)
        val favourite = tree.merged.single { it.description == "Favourite" }
        assertEquals("Loading", favourite.stateDescription)
        assertNull(favourite.liveRegion)
    }

    @Test
    fun eachPhaseIsTheStateAsItChangesAndTheEstimateComesBack() {
        var go by mutableStateOf<KozmosPOIActionState?>(
            KozmosPOIActionState(loading = true, loadingLabel = "Finding your location…")
        )
        paparazzi.live(content = { Panel(go) }) {
            assertEquals("Finding your location…", read().go().stateDescription)
            go = KozmosPOIActionState(loading = true, loadingLabel = "Finding your route…")
            frames(2)
            assertEquals("Finding your route…", read().go().stateDescription)
            go = null
            frames(2)
            val ready = read().go()
            assertEquals("4 min, 300 m", ready.stateDescription)
            assertNull("a ready Go is still a live region", ready.liveRegion)
            assertTrue(ready.enabled)
        }
    }

    @Test
    fun withoutWordsALoadingGoSaysThePanelsLoadingLabelAndKeepsItsEstimate() {
        val tree = paparazzi.readSemantics { Panel(KozmosPOIActionState(loading = true)) }
        assertEquals("Loading", tree.go().stateDescription)
        assertNull("a loading Go with no words is a live region, as it was not", tree.go().liveRegion)
        val ready = paparazzi.readSemantics { Panel() }.go().heightDp()
        assertEquals(ready, tree.go().heightDp(), 0.5f)
        // No words, no second line of its own, and Go 56 all the same.
        val alone = paparazzi.readSemantics { Panel(KozmosPOIActionState(loading = true), estimate = null) }.go()
        assertEquals("a loading Go with no words or estimate is not 56dp", 56f, alone.heightDp(), 0.5f)
        assertEquals(listOf("Go"), alone.texts)
    }

    /** Any action says its words; only Go draws them, so a host action stays one line. */
    @Test
    fun anyActionSaysItsWordsAndOnlyGoDrawsThem() {
        val tree = paparazzi.readSemantics {
            Panel(hostStates = mapOf("open-in-app" to KozmosPOIActionState(loading = true, loadingLabel = "Opening the app…")))
        }
        val host = tree.merged.single { "Open in app" in it.texts }
        assertEquals("Opening the app…", host.stateDescription)
        assertEquals(LiveRegionMode.Polite, host.liveRegion)
        assertFalse(host.enabled)
        assertTrue("a waiting host action draws its words: ${host.heightDp()}", host.heightDp() < 56f - 0.5f)
    }

    /** In hybrid mode no indoor position arrived: Go is ready again, and its message says why. */
    @Test
    fun aHybridFailureIsGosErrorMessageWithGoReadyAgain() {
        val words = "We couldn't find your location indoors. Try again."
        val tree = paparazzi.readSemantics {
            Panel(
                KozmosPOIActionState(
                    message = words,
                    messageTone = KozmosPOIActionState.MessageTone.Error
                )
            )
        }
        val message = tree.merged.single { words in it.texts }
        assertEquals(LiveRegionMode.Polite, message.liveRegion)
        assertTrue(tree.go().enabled)
        assertEquals("4 min, 300 m", tree.go().stateDescription)
    }
}
