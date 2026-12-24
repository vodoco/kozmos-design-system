package com.kozmos.components.navigationitem

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A side item that shows only its icon is a 44 square, so the next one stands
 * beside it. A width of the app's own still wins, and an item with a label
 * still fills its list.
 */
class KozmosNavigationItemIconOnlyTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    /** Where "item" and "next" are in a row 360 wide, 8 apart, in dp. */
    private fun row(first: @Composable (Modifier) -> Unit): Pair<Rect, Rect?> {
        var density = 1f
        val tree = paparazzi.readSemantics {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                Box {
                    Row(Modifier.width(360.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        first(Modifier.testTag("item"))
                        KozmosNavigationItem(modifier = Modifier.testTag("next"), content = KozmosNavigationItemContent.IconOnly, icon = { KozmosIcon("search-md") })
                    }
                }
            }
        }
        fun at(tag: String) = tree.unmerged.firstOrNull { it.tag == tag }?.frame?.let { Rect(it.left / density, it.top / density, it.right / density, it.bottom / density) }
        return at("item")!! to at("next")
    }

    private fun iconOnly(density: KozmosNavigationItemDensity, own: Modifier = Modifier): @Composable (Modifier) -> Unit = {
        KozmosNavigationItem(modifier = it.then(own), density = density, content = KozmosNavigationItemContent.IconOnly, selected = true, icon = { KozmosIcon("home-line") })
    }

    @Test fun itIsA44SquareAndTheNextOneStandsBesideIt() {
        for (density in KozmosNavigationItemDensity.values()) {
            val (item, next) = row(iconOnly(density))
            assertEquals("$density: width", 44f, item.width, 0.5f)
            assertEquals("$density: height", 44f, item.height, 0.5f)
            assertEquals("$density: the next one", 52f, next!!.left, 0.5f)
            assertEquals("$density: the next one's width", 44f, next.width, 0.5f)
        }
    }

    @Test fun anAppsOwnWidthWinsAndALabelStillFills() {
        assertEquals("width(200.dp)", 200f, row(iconOnly(KozmosNavigationItemDensity.Default, Modifier.width(200.dp))).first.width, 0.5f)
        assertEquals("fillMaxWidth()", 360f, row(iconOnly(KozmosNavigationItemDensity.Default, Modifier.fillMaxWidth())).first.width, 0.5f)
        val (labelled) = row { KozmosNavigationItem(label = "Overview", modifier = it, content = KozmosNavigationItemContent.IconLabel, icon = { KozmosIcon("home-line") }) }
        assertEquals("with a label", 360f, labelled.width, 0.5f)
        val (rail) = row { KozmosNavigationItem(modifier = it, placement = KozmosNavigationItemPlacement.Rail, content = KozmosNavigationItemContent.IconOnly, icon = { KozmosIcon("home-line") }) }
        assertEquals("on a rail", 360f, rail.width, 0.5f)
    }
}
