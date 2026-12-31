package com.kozmos.components.dynamicisland

import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.LiveRegionMode
import com.kozmos.components.LiveSemantics
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The island stands away from focus, so a visitor who cannot see it is told of
 * its new state (GAP-333), once, and of nothing else: a distance that counts
 * down would talk without end. React's is a polite status that says what is
 * added. TalkBack reads a live region as its words change, so each reading is
 * what the region has in it at a frame.
 */
class KozmosDynamicIslandSaidTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var state by mutableStateOf(KozmosDynamicIslandState.Compact)
    private var distance by mutableStateOf("1.2 km")

    @Composable
    private fun Island(live: Boolean? = null) = KozmosMaterialTheme {
        val leading: @Composable () -> Unit = { KozmosIcon("arrow-right", contentDescription = "Right") }
        val trailing: @Composable () -> Unit = { Text(distance) }
        val expanded: @Composable () -> Unit = { Row { Text("Turn right on Main St"); Text(distance) } }
        if (live == null) KozmosDynamicIsland(state = state, compactLeading = leading, compactTrailing = trailing, expandedContent = expanded, minimalContent = { Text("R") })
        else KozmosDynamicIsland(state = state, compactLeading = leading, compactTrailing = trailing, expandedContent = expanded, minimalContent = { Text("R") }, live = live)
    }

    private fun LiveSemantics.regions() = read().unmerged.filter { it.liveRegion != null }

    /** Each new thing the region says while [count] frames are drawn. */
    private suspend fun LiveSemantics.said(count: Int = 6): List<String> {
        val heard = mutableListOf(regions().single().description)
        repeat(count) {
            frames(1)
            val now = regions().single().description
            if (now != heard.last()) heard += now
        }
        return heard.drop(1).filterNotNull()
    }

    /** Frames until the region says nothing, so what it said last is not heard again. */
    private suspend fun LiveSemantics.quiet() {
        var tries = 0
        while (regions().single().description != null && tries++ < 500) { Thread.sleep(10); frames(1) }
        assertEquals("the words are left for a swipe to find again", null, regions().single().description)
    }

    @Test fun aNewStatesWordsAreSaidOnceAndPolitely() {
        paparazzi.live(durationMillis = 20_000, content = { Island() }) {
            frames(2)
            // On the page before its words, which say nothing of what was there first.
            assertEquals(listOf(LiveRegionMode.Polite), regions().map { it.liveRegion })
            assertEquals(emptyList<String>(), said())
            val region = regions().single().id
            state = KozmosDynamicIslandState.Expanded
            assertEquals(listOf("Turn right on Main St, 1.2 km"), said())
            assertEquals("the same region", region, regions().single().id)
            quiet()
            state = KozmosDynamicIslandState.Compact
            assertEquals("a picture by its name", listOf("Right, 1.2 km"), said())
            state = KozmosDynamicIslandState.Minimal
            assertEquals("the next is not kept waiting", listOf("R"), said())
        }
    }

    @Test fun wordsThatChangeInPlaceAreNotSaid() {
        paparazzi.live(durationMillis = 20_000, content = { Island() }) {
            frames(2)
            for (now in KozmosDynamicIslandState.entries) {
                state = now
                said()
                quiet()
                for (left in listOf("1.1 km", "1 km", "900 m")) {
                    distance = left
                    assertEquals("$now, $left", emptyList<String>(), said())
                }
                if (now != KozmosDynamicIslandState.Minimal) assertTrue("drawn all the same", read().unmerged.any { "900 m" in it.texts })
            }
        }
    }

    @Test fun anAppThatSaysItsTurnsItselfTurnsItOff() {
        paparazzi.live(durationMillis = 20_000, content = { Island(live = false) }) {
            frames(2)
            state = KozmosDynamicIslandState.Expanded
            repeat(6) {
                frames(1)
                assertEquals(0, regions().size)
            }
        }
    }
}
