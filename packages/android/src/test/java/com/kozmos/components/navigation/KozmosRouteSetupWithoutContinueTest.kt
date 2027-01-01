package com.kozmos.components.navigation

import androidx.compose.material3.Text
import com.kozmos.components.readSemantics
import com.kozmos.components.routesetuppanel.KozmosRouteSetupPanel
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** The panel with nothing to go on to: a stop is being chosen in it, and the search has its own Cancel (decision 345). */
class KozmosRouteSetupWithoutContinueTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun height(tree: com.kozmos.components.ReadSemantics) = tree.unmerged.first { "Set up a route" in it.texts }.let { title ->
        tree.unmerged.first { "Lobby" in it.texts }.frame.bottom - title.frame.top
    }

    @Test fun withoutContinueThereIsNoButtonAndTheRestIsAsItWas() {
        var closes = 0
        val with = paparazzi.readSemantics { KozmosMaterialTheme { KozmosRouteSetupPanel(true, {}, {}) { Text("Lobby") } } }
        val without = paparazzi.readSemantics { KozmosMaterialTheme { KozmosRouteSetupPanel(true, null, { closes++ }) { Text("Lobby") } } }
        assertEquals(1, with.merged.count { "Continue" in it.texts })
        assertEquals(0, without.merged.count { "Continue" in it.texts })
        assertEquals("only Close is left to press", listOf("Close route setup"), without.merged.filter { it.click != null }.map { it.description })
        without.named("Close route setup").click!!.invoke()
        assertEquals(1, closes)
        assertEquals(height(with), height(without), 0.5f)
        // No room is kept for it either: the content is the panel's last thing.
        val end = without.unmerged.first { "Lobby" in it.texts }.frame.bottom
        assertTrue(without.unmerged.filter { it.placed && it.texts.isNotEmpty() }.all { it.frame.bottom <= end + 0.5f })
    }
}
