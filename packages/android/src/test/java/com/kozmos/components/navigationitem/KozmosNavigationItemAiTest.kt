package com.kozmos.components.navigationitem

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.KozmosAIColors
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** The assistant's place (GAP-529): an item's icon, and a selected rail item's bar, in the six colours; the rest is the item's. */
class KozmosNavigationItemAiTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** An app's icon that fills its box, so that a colour can be read anywhere in it. */
    private val block = ImageVector.Builder("Block", 24.dp, 24.dp, 24f, 24f)
        .apply { path(fill = SolidColor(Color.Black)) { moveTo(0f, 0f); lineTo(24f, 0f); lineTo(24f, 24f); lineTo(0f, 24f); close() } }.build()

    private var mark = emptyList<Int>()

    private fun draw(
        variant: KozmosNavigationItemVariant,
        placement: KozmosNavigationItemPlacement,
        state: KozmosNavigationItemState = KozmosNavigationItemState.Default,
        dark: Boolean = false,
        rtl: Boolean = false
    ): PartDrawing = paparazzi.drawPart(frames, dark) {
        mark = KozmosAIColors.mark.map { it.toArgb() }
        CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
            Box(Modifier.width(96.dp).testTag("item")) {
                KozmosNavigationItem(
                    "Ask", placement = placement, content = KozmosNavigationItemContent.IconLabel, state = state, variant = variant,
                    icon = { Icon(block, null, Modifier.fillMaxSize().testTag("icon")) },
                    badge = { Text("3") }, badgeVariant = KozmosNavigationItemBadgeVariant.Count
                )
            }
        }
    }

    private fun PartDrawing.tagged(tag: String): Rect = boxOf(tree.unmerged.single { it.tag == tag })

    private fun assertColour(what: String, want: Int, got: Int, by: Int = 16) =
        assertTrue("$what: ${DrawnPixels.hex(got)}, not ${DrawnPixels.hex(want)}", DrawnPixels.matches(got, want, by))

    /** Where the two drawings differ, a point every half dp. */
    private fun apart(a: PartDrawing, b: PartDrawing): Rect? {
        var found: Rect? = null
        for (y in 0..200) for (x in 0..200) {
            val at = Rect(x / 2f, y / 2f, x / 2f + 0.5f, y / 2f + 0.5f)
            if (a.at(at.left, at.top) != b.at(at.left, at.top)) {
                found = found?.let { Rect(minOf(it.left, at.left), minOf(it.top, at.top), maxOf(it.right, at.right), maxOf(it.bottom, at.bottom)) } ?: at
            }
        }
        return found
    }

    @Test fun itsIconTakesTheColoursAndNothingElseOfTheItemChanges() {
        for (placement in KozmosNavigationItemPlacement.entries) for (dark in listOf(false, true)) for (rtl in listOf(false, true)) {
            for (state in listOf(KozmosNavigationItemState.Default, KozmosNavigationItemState.Hover, KozmosNavigationItemState.Focus)) {
                val at = "$placement, $state, dark $dark, rtl $rtl"
                val own = draw(KozmosNavigationItemVariant.Ai, placement, state, dark, rtl)
                val icon = own.tagged("icon")
                // Its bottom left half, where no badge is, whichever way it reads.
                for ((i, along) in listOf(0.125f, 0.275f, 0.425f).withIndex()) {
                    val x = if (placement == KozmosNavigationItemPlacement.Rail && rtl) 0.45f else along
                    val y = if (x == along) along else 2 * along - x
                    if (y > 0.04f) assertColour("$at, colour $i", mark[i], own.at(icon.left + x * icon.width, icon.bottom - y * icon.height))
                }
                val apart = checkNotNull(apart(own, draw(KozmosNavigationItemVariant.Default, placement, state, dark, rtl)))
                assertTrue("$at: only the icon differs, not $apart from $icon", icon.inflate(0.6f).let { apart.left >= it.left && apart.top >= it.top && apart.right <= it.right && apart.bottom <= it.bottom })
            }
        }
    }

    @Test fun aSelectedRailItemsBarHasThemToo() {
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) {
            val drawing = draw(KozmosNavigationItemVariant.Ai, KozmosNavigationItemPlacement.Rail, KozmosNavigationItemState.Selected, dark, rtl)
            val item = drawing.tagged("item")
            val x = if (rtl) item.left + 1f else item.right - 1f
            // Evenly up it, red at its bottom and purple at its top.
            for ((i, colour) in mark.withIndex()) {
                val y = (item.bottom - i * item.height / 5).coerceIn(item.top + 0.5f, item.bottom - 0.5f)
                assertColour("dark $dark, rtl $rtl, colour $i of the bar", colour, drawing.at(x, y))
            }
            val inside = if (rtl) item.left + 2.75f else item.right - 2.75f
            assertColour("2 wide", drawing.at(item.center.x, item.top + 2), drawing.at(inside, item.center.y), 2)
        }
    }

    @Test fun inABarOrAListASelectedOneHasNoBarAndItsWordsAreAnyItems() {
        for (placement in listOf(KozmosNavigationItemPlacement.Side, KozmosNavigationItemPlacement.Top)) {
            val own = draw(KozmosNavigationItemVariant.Ai, placement, KozmosNavigationItemState.Selected)
            val apart = checkNotNull(apart(own, draw(KozmosNavigationItemVariant.Default, placement, KozmosNavigationItemState.Selected)))
            assertTrue("$placement: only the icon differs, not $apart", own.tagged("icon").inflate(0.6f).contains(apart.center) && apart.width <= 21f)
        }
    }

    @Test fun disabledItIsAnyDisabledItem() {
        for (placement in KozmosNavigationItemPlacement.entries) for (dark in listOf(false, true)) {
            assertEquals(
                "$placement, dark $dark", null,
                apart(
                    draw(KozmosNavigationItemVariant.Ai, placement, KozmosNavigationItemState.Disabled, dark),
                    draw(KozmosNavigationItemVariant.Default, placement, KozmosNavigationItemState.Disabled, dark)
                )
            )
        }
    }
}
