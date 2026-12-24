package com.kozmos.components.emptystate

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-555: an empty state's description is at most 280 wide, the web's
 * `max-w-[280px]`, however wide the state is, and stays in its middle.
 */
class KozmosEmptyStateDescriptionWidthTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val long = "Try another name, or look through the categories to find a shop, a cafe or a gate near you."

    @Test fun aLongDescriptionWrapsAt280InTheMiddle() {
        var density = 1f
        val tree = paparazzi.readSemantics {
            density = LocalDensity.current.density
            KozmosMaterialTheme { Box(Modifier.width(360.dp)) { KozmosEmptyState(title = "No results", description = long) } }
        }
        val words = tree.unmerged.single { it.texts == listOf(long) }.bounds
        assertTrue("the description is ${words.width / density} wide", words.width / density <= 280.5f)
        assertTrue("the description is ${words.width / density} wide, so it did not need the room", words.width / density > 200f)
        assertEquals("the description is not in the middle", 180f, words.center.x / density, 1f)
    }
}
