package com.kozmos.components.sidebar

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A sidebar that opens and closes moves its width between 256 and the rail's
 * 96 (GAP-453), as React's `collapsible` does, in the quick 150 ms, and at
 * once where the phone's animations are off. One that is not told to is at its
 * new width at once, as it was.
 */
class KozmosSidebarCollapsibleTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private class Seen(val first: Float, val widths: List<Float>, val besides: List<Float>, val ends: List<Rect>)

    /** The sidebar's width in each of 14 frames after it goes from one variant to the other, and where what is beside it starts. */
    private fun change(
        from: KozmosSidebarVariant,
        to: KozmosSidebarVariant,
        collapsible: Boolean?,
        animator: Float = 1f,
        direction: LayoutDirection = LayoutDirection.Ltr
    ): Seen {
        var variant by mutableStateOf(from)
        var sidebar = Rect.Zero
        var beside = Rect.Zero
        var first = 0f
        val widths = mutableListOf<Float>()
        val besides = mutableListOf<Float>()
        val ends = mutableListOf<Rect>()
        paparazzi.live(content = {
            CompositionLocalProvider(LocalKozmosAnimatorScale provides animator, LocalLayoutDirection provides direction) {
                KozmosMaterialTheme {
                    Row(Modifier.fillMaxSize()) {
                        val modifier = Modifier.height(300.dp).onGloballyPositioned { sidebar = it.boundsInRoot() }
                        if (collapsible == null) {
                            KozmosSidebar(modifier, variant, navigation = { Text("Plan") })
                        } else {
                            KozmosSidebar(modifier, variant, collapsible = collapsible, navigation = { Text("Plan") })
                        }
                        Box(Modifier.weight(1f).height(300.dp).onGloballyPositioned { beside = it.boundsInRoot() })
                    }
                }
            }
        }) {
            val density = view.resources.displayMetrics.density
            frames(3)
            first = sidebar.width / density
            variant = to
            repeat(14) {
                frames(1)
                widths += sidebar.width / density
                besides += beside.width / density
                ends += sidebar
            }
        }
        return Seen(first, widths, besides, ends)
    }

    private val expanded = KozmosSidebarVariant.Expanded
    private val rail = KozmosSidebarVariant.Rail

    @Test fun itsWidthMovesBothWays() {
        for (direction in LayoutDirection.entries) for ((from, to) in listOf(expanded to rail, rail to expanded)) {
            val seen = change(from, to, collapsible = true, direction = direction)
            val (start, end) = if (from == expanded) 256f to 96f else 96f to 256f
            val what = "$direction, $from to $to: ${seen.widths}"
            assertEquals("$what: at rest", start, seen.first, 0.5f)
            val between = seen.widths.filter { it > 100f && it < 252f }
            assertTrue("$what: it is seen on its way", between.size >= 3)
            assertEquals("$what: one way", if (from == expanded) seen.widths.sortedDescending() else seen.widths.sorted(), seen.widths)
            assertEquals("$what: it arrives", end, seen.widths.last(), 0.5f)
            // It stays at its own side, and what is beside it takes the rest.
            val side = seen.ends.map { if (direction == LayoutDirection.Ltr) it.left else it.right }.distinct()
            assertEquals("$what: its side", 1, side.size)
            seen.widths.zip(seen.besides).forEach { (own, other) -> assertEquals("$what: the room", seen.widths[0] + seen.besides[0], own + other, 0.7f) }
        }
    }

    /** 150 ms is nine frames and a little, and the first is the change itself. */
    @Test fun itIsThereAfterTheQuickTime() {
        val widths = change(expanded, rail, collapsible = true).widths
        assertTrue("$widths: still moving after half of it", widths[4] > 100f)
        assertEquals("$widths: there by its end", 96f, widths[11], 0.5f)
    }

    @Test fun withThePhonesAnimationsOffItChangesAtOnce() {
        for ((from, to) in listOf(expanded to rail, rail to expanded)) {
            val widths = change(from, to, collapsible = true, animator = 0f).widths
            assertTrue("$from to $to: $widths", widths.drop(1).all { kotlin.math.abs(it - if (to == rail) 96f else 256f) < 0.5f })
            assertTrue("$from to $to: $widths: a width between", widths.none { it > 100f && it < 252f })
        }
    }

    @Test fun oneThatIsNotToldToChangesAtOnceAsItDid() {
        for (collapsible in listOf(null, false)) for ((from, to) in listOf(expanded to rail, rail to expanded)) {
            val widths = change(from, to, collapsible).widths
            assertTrue("$collapsible, $from to $to: $widths: a width between", widths.none { it > 100f && it < 252f })
            assertEquals("$collapsible, $from to $to: $widths", if (to == rail) 96f else 256f, widths[1], 0.5f)
        }
    }
}
