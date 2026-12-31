package com.kozmos.components.navigationitem

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A rail item's badge on its icon's corner (GAP-504), as React's
 * `badgeVariant="count"` and `"dot"`: a count that hangs from its start edge,
 * so it covers the same 8 by 8 of the icon's 24 whatever it says, and a dot
 * of 8; each read after the item's name.
 */
class KozmosNavigationItemBadgeVariantTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val iconColour = Color(0xFFFF00FF)

    /** An icon that is a block of one colour, and so says what is over it. */
    private val block: @Composable () -> Unit = { Box(Modifier.size(24.dp).background(iconColour).testTag("icon")) }

    @Composable
    private fun Rail(
        badge: String?,
        variant: KozmosNavigationItemBadgeVariant,
        content: KozmosNavigationItemContent = KozmosNavigationItemContent.IconLabel,
        enabled: Boolean = true,
        label: String? = "Notifications",
        icon: (@Composable () -> Unit)? = block,
        wide: Int = 96
    ) = Box(Modifier.width(wide.dp).testTag("rail")) {
        KozmosNavigationItem(
            label = label, placement = KozmosNavigationItemPlacement.Rail, content = content, enabled = enabled,
            icon = icon, badge = badge?.let { { Text(it) } }, badgeVariant = variant
        )
    }

    private fun PartDrawing.tagged(tag: String) = boxOf(tree.unmerged.first { it.tag == tag })

    /** The mark's box from the icon's start and top, in its reading direction, over the label. */
    private fun PartDrawing.mark(colour: Int, rtl: Boolean = false, tolerance: Int = 24): Rect {
        val icon = tagged("icon")
        val mark = checkNotNull(extent(tagged("rail").copy(bottom = icon.bottom)) { DrawnPixels.matches(it, colour, tolerance) }) { "no mark was drawn" }
        return if (rtl) Rect(icon.right - mark.right, mark.top - icon.top, icon.right - mark.left, mark.bottom - icon.top)
        else mark.translate(-icon.left, -icon.top)
    }

    @Test fun aCountCoversTheSame8Of24WhateverItSaysAndGrowsAway() {
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) {
            var last = 0f
            for (count in listOf("3", "12", "99+")) {
                var fill = 0
                val drawing = paparazzi.drawPart(frames, dark = dark, zoom = 1f) {
                    fill = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb()
                    CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) { Rail(count, KozmosNavigationItemBadgeVariant.Count) }
                }
                val mark = drawing.mark(fill, rtl)
                val why = "$count, dark $dark, right to left $rtl"
                assertEquals("$why: its start", 16f, mark.left, 0.8f)
                assertEquals("$why: its top", -10f, mark.top, 0.8f)
                assertEquals("$why: its height", 18f, mark.height, 0.9f)
                if (count == "3") assertEquals("$why: one figure is a circle", 18f, mark.width, 0.9f)
                assertTrue("$why: it grows", mark.width > last)
                last = mark.width
                val rail = drawing.tagged("rail")
                assertTrue("$why: inside its rail", drawing.tagged("icon").center.x - rail.left > mark.right - 12f)
            }
        }
    }

    @Test fun aDotIs8And2PastTheCorner() {
        for (rtl in listOf(false, true)) {
            var fill = 0
            val drawing = paparazzi.drawPart(frames) {
                fill = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb()
                CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) { Rail("New reply", KozmosNavigationItemBadgeVariant.Dot) }
            }
            val mark = drawing.mark(fill, rtl)
            assertEquals("right to left $rtl", Rect(18f, -2f, 26f, 6f).toString(), Rect(mark.left.near(18f), mark.top.near(-2f), mark.right.near(26f), mark.bottom.near(6f)).toString())
        }
    }

    private fun Float.near(expected: Float) = if (kotlin.math.abs(this - expected) <= 0.6f) expected else this

    /** The words under the icon and the label's own, none drawn for a dot: the picture is the same whatever they are. */
    @Test fun aDotsWordsAreNotDrawnAndMoveNothing() {
        fun drawn(badge: String?) = paparazzi.drawPart(frames, zoom = 1f) { Rail(badge, KozmosNavigationItemBadgeVariant.Dot) }
        val none = drawn(null)
        val some = drawn("New reply")
        assertTrue("TalkBack hears them", some.tree.merged.any { "New reply" in it.texts })
        assertEquals(none.tagged("rail"), some.tagged("rail"))
        assertEquals(none.tagged("icon"), some.tagged("icon"))
        val under = none.tagged("icon").let { Rect(none.tagged("rail").left, it.bottom + 1, none.tagged("rail").right, none.tagged("rail").bottom) }
        assertEquals("ink under the icon", none.extent(under), some.extent(under))
    }

    @Test fun theBadgeIsReadAfterTheName() {
        for (variant in listOf(KozmosNavigationItemBadgeVariant.Count, KozmosNavigationItemBadgeVariant.Dot)) {
            val drawing = paparazzi.drawPart(frames, zoom = 1f) { Rail("3", variant) }
            assertEquals("$variant", listOf("Notifications", "3"), drawing.tree.merged.single { it.click != null }.texts)
            fun top(words: String) = drawing.tree.unmerged.single { words in it.texts }.frame.top
            assertTrue("$variant: read from the top down, it is under the name", top("3") >= top("Notifications"))
            // With no name drawn, after the icon's.
            val alone = paparazzi.drawPart(frames, zoom = 1f) {
                Rail("3", variant, KozmosNavigationItemContent.IconOnly, icon = { KozmosIcon("home-line", contentDescription = "Home", size = KozmosIconSize.Lg) })
            }
            val item = alone.tree.merged.single { it.click != null }
            assertEquals("$variant alone", "Home" to listOf("3"), item.description to item.texts)
        }
    }

    @Test fun aDisabledItemsCountAndDotAreTheGrey() {
        var fill = 0; var quiet = 0; var brand = 0
        fun drawn(variant: KozmosNavigationItemBadgeVariant) = paparazzi.drawPart(frames, zoom = 1f) {
            fill = KozmosDisabled.Fill.toArgb(); quiet = KozmosDisabled.QuietInk.toArgb()
            brand = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb()
            Rail("3", variant, enabled = false)
        }
        val count = drawn(KozmosNavigationItemBadgeVariant.Count)
        assertEquals(18f, count.mark(fill, tolerance = 2).height, 1.4f)
        assertNull(count.extent(count.tagged("rail")) { DrawnPixels.matches(it, brand, 6) })
        val dot = drawn(KozmosNavigationItemBadgeVariant.Dot)
        val at = dot.tagged("icon")
        assertTrue(DrawnPixels.matches(dot.at(at.right - 2, at.top + 2), quiet, 6))
    }

    @Test fun atTheLargestTextTheCountStaysInTheItemAndOffTheIconsMiddle() {
        var fill = 0
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            fill = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb()
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, 2f)) { Rail("3", KozmosNavigationItemBadgeVariant.Count) }
        }
        val mark = drawing.mark(fill)
        assertTrue("it grew: $mark", mark.height > 24f)
        assertTrue("cut at the item's top: $mark", mark.top >= -16.7f)
        assertEquals("its start", 16f, mark.left, 0.8f)
        assertTrue("whole: $mark", mark.width >= mark.height - 1f)
    }

    /** One too wide for what a 96 rail leaves beside its icon comes in from the end: it is as wide as in a rail with room. */
    @Test fun atTheLargestTextALongCountIsNotCutAtTheItemsEnd() {
        for (rtl in listOf(false, true)) for (says in listOf("12", "99+")) {
            val (tight, roomy) = listOf(96, 200).map { wide ->
                var fill = 0
                val drawing = paparazzi.drawPart(frames, zoom = 1f) {
                    fill = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb()
                    CompositionLocalProvider(
                        LocalDensity provides Density(LocalDensity.current.density, 2f),
                        LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr
                    ) { Rail(says, KozmosNavigationItemBadgeVariant.Count, wide = wide) }
                }
                drawing.mark(fill)
            }
            assertEquals("$says, right to left $rtl: its width in 96", roomy.width, tight.width, 1.2f)
        }
    }

    @Test fun whateverElseItsContentSaysAndNowhereButARailsIcon() {
        var fill = 0
        fun marked(content: KozmosNavigationItemContent, icon: (@Composable () -> Unit)? = block): Boolean {
            val drawing = paparazzi.drawPart(frames, zoom = 1f) {
                fill = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb()
                Rail("3", KozmosNavigationItemBadgeVariant.Count, content, icon = icon)
            }
            return drawing.count(fill, drawing.tagged("rail"), 6) > 50
        }
        for (content in KozmosNavigationItemContent.entries) assertEquals("$content", content != KozmosNavigationItemContent.Label, marked(content))
        assertEquals("no icon", false, marked(KozmosNavigationItemContent.IconLabel, icon = null))
    }

    /** Off a rail each is the pill, and a rail's pill is none, as before. */
    @Test fun offARailItIsThePill() {
        fun side(variant: KozmosNavigationItemBadgeVariant?) = paparazzi.drawPart(frames, zoom = 1f) {
            Column(Modifier.width(280.dp).testTag("side")) {
                if (variant == null) KozmosNavigationItem("Notifications", content = KozmosNavigationItemContent.Badge, icon = block, badge = { Text("3") })
                else KozmosNavigationItem("Notifications", content = KozmosNavigationItemContent.Badge, icon = block, badge = { Text("3") }, badgeVariant = variant)
            }
        }
        fun PartDrawing.picture(): List<Int> = tagged("side").let { box ->
            (0 until box.height.toInt()).flatMap { y -> (0 until box.width.toInt()).map { x -> at(box.left + x, box.top + y) } }
        }
        val before = side(null).picture()
        for (variant in KozmosNavigationItemBadgeVariant.entries) assertEquals("$variant", before, side(variant).picture())
        val rail = paparazzi.drawPart(frames, zoom = 1f) { Rail("3", KozmosNavigationItemBadgeVariant.Pill, KozmosNavigationItemContent.Badge) }
        assertEquals(listOf("Notifications"), rail.tree.merged.single { it.click != null }.texts)
        assertNotEquals(0, before.toSet().size)
    }
}
