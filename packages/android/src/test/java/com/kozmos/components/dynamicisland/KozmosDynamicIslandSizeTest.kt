package com.kozmos.components.dynamicisland

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.android.resources.Density
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The island's sizes are Apple's (decision 240, 9 Dec 2026: GAP-343,
 * GAP-346), as React, Vue and SwiftUI draw them: a 240 × 36.67 capsule; a
 * minimal 36.67 tall and as wide as its content from 36.67 to 45; an
 * expanded card the window less 11 at each side, at most 408, and as tall as
 * its content from 84 to 160. Until 9 Dec it was 240 × 44, a 56 circle and a
 * 360 × 160 card. What is measured is what the island lays out, in dp.
 */
class KozmosDynamicIslandSizeTest {
    private val frames = KeptFrames()

    @get:Rule
    val paparazzi = Paparazzi(deviceConfig = window(393), snapshotHandler = frames.handler)

    /** A phone [dp] wide at 3×, as an iPhone draws its points. */
    private fun window(dp: Int) = DeviceConfig.PIXEL_5.copy(
        screenWidth = dp * 3, xdpi = 480, ydpi = 480, density = Density.XXHIGH
    )

    /** Where each tagged part was laid out, in dp from the root. */
    private class Laid {
        val bounds = mutableMapOf<String, Rect>()
        var density = 1f
        operator fun get(name: String): Rect {
            val px = checkNotNull(bounds[name]) { "$name was never laid out" }
            return Rect(px.left / density, px.top / density, px.right / density, px.bottom / density)
        }
    }

    private fun Modifier.tagged(laid: Laid, name: String) =
        onGloballyPositioned { laid.bounds[name] = it.boundsInRoot() }

    private fun laidOut(window: Int = 393, content: @Composable (Laid) -> Unit): Laid {
        paparazzi.unsafeUpdateConfig(deviceConfig = window(window))
        val laid = Laid()
        paparazzi.drawn(frames) {
            laid.density = LocalDensity.current.density
            // Paparazzi's root holds its child to the whole screen: a box with
            // nothing of its own lets the island take its own size.
            Box { content(laid) }
        }
        return laid
    }

    private fun island(
        state: KozmosDynamicIslandState,
        expandedHeight: Int = 10,
        minimalWidth: Int = 10,
        window: Int = 393
    ): Rect = laidOut(window) { laid ->
        Box(Modifier.tagged(laid, "island")) {
            KozmosDynamicIsland(
                state = state,
                expandedContent = { Box(Modifier.fillMaxWidth().height(expandedHeight.dp)) },
                minimalContent = { Box(Modifier.size(minimalWidth.dp, 10.dp)) }
            )
        }
    }["island"]

    @Test
    fun theCompactIslandIsA240By36_67Capsule() {
        val box = island(KozmosDynamicIslandState.Compact)
        assertEquals("compact's width", 240f, box.width, 0.5f)
        assertEquals("compact's height", 36.67f, box.height, 0.5f)
    }

    @Test
    fun theMinimalIslandHugsItsContentFrom36_67To45() {
        val wrong = mutableListOf<String>()
        for ((content, width) in listOf(10 to 36.67f, 40 to 40f, 45 to 45f, 60 to 45f)) {
            val box = island(KozmosDynamicIslandState.Minimal, minimalWidth = content)
            if (kotlin.math.abs(box.width - width) > 0.5f) wrong += "around $content: ${box.width} wide, not $width"
            if (kotlin.math.abs(box.height - 36.67f) > 0.5f) wrong += "around $content: ${box.height} tall, not 36.67"
        }
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }

    @Test
    fun theExpandedIslandIsTheWindowLess11AtEachSideUpTo408() {
        val wrong = mutableListOf<String>()
        for ((window, width) in listOf(393 to 371f, 430 to 408f, 480 to 408f)) {
            val box = island(KozmosDynamicIslandState.Expanded, window = window)
            if (kotlin.math.abs(box.width - width) > 0.5f) wrong += "in $window: ${box.width} wide, not $width"
        }
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }

    @Test
    fun theExpandedIslandIsAsTallAsItsContentFrom84To160() {
        val wrong = mutableListOf<String>()
        // The content and its 16 above and below.
        for ((content, height) in listOf(20 to 84f, 52 to 84f, 100 to 132f, 128 to 160f, 300 to 160f)) {
            val box = island(KozmosDynamicIslandState.Expanded, expandedHeight = content)
            if (kotlin.math.abs(box.height - height) > 0.5f) wrong += "around $content: ${box.height} tall, not $height"
        }
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }

    /**
     * Content taller than 160 is clipped, as iOS clips it: a red band past
     * 160 is not drawn, a blue one inside it is.
     */
    @Test
    fun theExpandedIslandClipsContentBeyond160() {
        paparazzi.unsafeUpdateConfig(deviceConfig = window(393))
        val drawn = paparazzi.drawn(frames) {
            Box {
                KozmosDynamicIsland(
                    state = KozmosDynamicIslandState.Expanded,
                    expandedContent = {
                        Column {
                            Box(Modifier.fillMaxWidth().height(100.dp))
                            Box(Modifier.fillMaxWidth().height(20.dp).background(Color.Blue))
                            Box(Modifier.fillMaxWidth().height(60.dp))
                            Box(Modifier.fillMaxWidth().height(40.dp).background(Color.Red))
                        }
                    }
                )
            }
        }
        fun count(test: (Int) -> Boolean): Int {
            var found = 0
            for (y in 0 until drawn.height) for (x in 0 until drawn.width) if (test(drawn.argb(x, y))) found += 1
            return found
        }
        val blue = count { (it shr 16 and 0xFF) < 60 && (it shr 8 and 0xFF) < 60 && (it and 0xFF) > 200 }
        val red = count { (it shr 16 and 0xFF) > 200 && (it shr 8 and 0xFF) < 60 && (it and 0xFF) < 60 }
        assertTrue("content inside 160 is not drawn", blue > 0)
        assertEquals("content past 160 is drawn: $red red pixels", 0, red)
    }

    /**
     * ActivityKit's regions: leading and trailing at the ends of a top row,
     * center under them, bottom across the full width, last; 16 inside the
     * card and 8 between rows.
     */
    @Test
    fun theExpandedRegionsSitWhereActivityKitPutsThem() {
        val laid = laidOut { laid ->
            Box(Modifier.tagged(laid, "island")) {
                KozmosDynamicIsland(
                    state = KozmosDynamicIslandState.Expanded,
                    expandedContent = { Box(Modifier.size(10.dp).tagged(laid, "free")) },
                    expandedLeading = { Box(Modifier.size(24.dp).tagged(laid, "leading")) },
                    expandedTrailing = { Box(Modifier.size(40.dp, 20.dp).tagged(laid, "trailing")) },
                    expandedCenter = { Box(Modifier.size(100.dp, 20.dp).tagged(laid, "center")) },
                    expandedBottom = { Box(Modifier.fillMaxWidth().height(16.dp).tagged(laid, "bottom")) }
                )
            }
        }
        val card = laid["island"]
        val leading = laid["leading"]
        val trailing = laid["trailing"]
        val center = laid["center"]
        val bottom = laid["bottom"]
        val a = 0.5f
        assertEquals("leading from the start", 16f, leading.left - card.left, a)
        assertEquals("leading from the top", 16f, leading.top - card.top, a)
        assertEquals("trailing from the end", 16f, card.right - trailing.right, a)
        assertEquals("trailing in leading's row", leading.center.y, trailing.center.y, a)
        assertEquals("center under the top row", 8f, center.top - leading.bottom, a)
        assertEquals("center centred", card.center.x, center.center.x, a)
        assertEquals("bottom under center", 8f, bottom.top - center.bottom, a)
        assertEquals("bottom from the start", 16f, bottom.left - card.left, a)
        assertEquals("bottom to the end", 16f, card.right - bottom.right, a)
        // 16 + 24 + 8 + 20 + 8 + 16 + 16 = 108.
        assertEquals("the card as tall as its regions", 108f, card.height, a)
        // The regions take expandedContent's place.
        assertNull("expandedContent drawn beside the regions", laid.bounds["free"])
    }

    /** A region left out takes no room: center alone sits 16 from the top. */
    @Test
    fun anExpandedRegionLeftOutTakesNoRoom() {
        val laid = laidOut { laid ->
            Box(Modifier.tagged(laid, "island")) {
                KozmosDynamicIsland(
                    state = KozmosDynamicIslandState.Expanded,
                    expandedCenter = { Box(Modifier.size(100.dp, 20.dp).tagged(laid, "center")) }
                )
            }
        }
        assertEquals("center from the top", 16f, laid["center"].top - laid["island"].top, 0.5f)
        assertEquals("the card's least height", 84f, laid["island"].height, 0.5f)
    }

    @Test
    fun theCompactGlyphInsetIsDerivedFromTheHeight() {
        assertEquals((36.67f - 16f) / 2f, KozmosDynamicIslandMetrics.CompactGlyphInset.value, 0.001f)
    }
}
