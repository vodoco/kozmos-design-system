package com.kozmos.components.categorytile

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosCategoryPresentation
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A category's name takes its tile's whole width, and 3 past it at each side,
 * before it breaks, as the web's: it kept 4 clear at each side here, so a word
 * of 66 broke inside itself in a phone's narrowest panels.
 */
class KozmosCategoryTileNameWidthTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Test fun aNameHasItsTilesWholeWidthAndThreePastIt() {
        val tree = paparazzi.readSemantics {
            // One pixel to the dp: four across, 8 apart, in a panel of 304.
            CompositionLocalProvider(LocalDensity provides Density(1f)) {
                KozmosMaterialTheme {
                    Row(Modifier.width(304.dp).testTag("row"), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        for (id in listOf("a", "b", "c", "d")) KozmosCategoryTile(
                            KozmosCategoryPresentation(id = id, label = "WWWWWWWWWWWWWWWWWWWWWWWWW"), {}, Modifier.weight(1f)
                        )
                    }
                }
            }
        }
        val names = tree.unmerged.filter { it.textWidth != null }
        assertEquals(4, names.size)
        // Each tile is 70 wide.
        assertEquals(List(4) { 76 }, names.map { it.textWidth })
        assertEquals("the tiles stand where they did", listOf(-3f, 75f, 153f, 231f), names.map { it.frame.left })
    }
}
