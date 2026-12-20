package com.kozmos.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.badge.KozmosBadgeSize
import com.kozmos.components.badge.KozmosBadge
import com.kozmos.components.chip.KozmosChipSize
import com.kozmos.components.chip.KozmosChip
import com.kozmos.components.tag.KozmosTag
import com.kozmos.components.dynamicisland.KozmosDynamicIsland
import com.kozmos.components.dynamicisland.KozmosDynamicIslandState
import com.kozmos.components.poidetailpanel.POIDetailChips
import com.kozmos.contracts.KozmosPOIServicePresentation
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.abs

/**
 * Decision 238: an icon, counter or remove at a pill's end sits concentric
 * with the pill's round end — as far from the end as from the top and
 * bottom. Equivalently, its centre is the end's centre: half the pill's
 * height from the end, and half from the top. Words keep their padding.
 *
 * Each part is drawn alone on a mid grey at twice the density, the pill found
 * as what is not grey, and the part by a colour only it draws, in the end's
 * own square, where the words never reach.
 */
class KozmosConcentricEndsTest {
    private val frames = KeptFrames()

    @get:Rule
    val paparazzi = pixelsPaparazzi(frames)

    private val ground = 0xFF808080.toInt()

    private fun draw(rightToLeft: Boolean, content: @Composable () -> Unit): DrawnPixels =
        paparazzi.drawn(frames) {
            val density = LocalDensity.current
            CompositionLocalProvider(
                LocalDensity provides Density(density.density * 2f, density.fontScale),
                LocalLayoutDirection provides if (rightToLeft) LayoutDirection.Rtl else LayoutDirection.Ltr
            ) {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize().background(Color(ground)).padding(8.dp)) { content() }
                }
            }
        }

    private data class Box2(val left: Int, val top: Int, val right: Int, val bottom: Int) {
        val width get() = right - left + 1
        val height get() = bottom - top + 1
        val centreX get() = (left + right) / 2.0
        val centreY get() = (top + bottom) / 2.0
    }

    private fun DrawnPixels.box(x0: Int, x1: Int, y0: Int, y1: Int, matches: (Int) -> Boolean): Box2? {
        var left = Int.MAX_VALUE; var top = Int.MAX_VALUE; var right = -1; var bottom = -1
        for (y in y0..y1) for (x in x0..x1) if (matches(argb(x, y))) {
            left = minOf(left, x); right = maxOf(right, x); top = minOf(top, y); bottom = maxOf(bottom, y)
        }
        return if (right < 0) null else Box2(left, top, right, bottom)
    }

    /**
     * The part's centre against the end's centre, in pixels; a problem when
     * either is more than [toleranceDp] off. [heightDp] scales the end's
     * square: from the end to a point past the part's reach (its radius is 10
     * at most), clear of the words, which stop 4 before the part.
     */
    private fun DrawnPixels.problem(
        what: String, heightDp: Float, atEnd: Boolean, rightToLeft: Boolean,
        toleranceDp: Float = 0.75f,
        /** What the pill is drawn in: anything but the grey ground, unless
         * the pill casts a shadow, which is not the pill. */
        pillIs: (Int) -> Boolean = { !DrawnPixels.matches(it, ground, 12) },
        part: (Int) -> Boolean
    ): String? {
        val pill = box(0, width - 1, 0, height - 1, pillIs) ?: return "$what: no pill drawn"
        val perDp = pill.height / heightDp
        val reach = ((heightDp / 2 + 11) * perDp).toInt()
        val onRight = atEnd != rightToLeft
        val x0 = if (onRight) pill.right - reach else pill.left
        val x1 = if (onRight) pill.right else pill.left + reach
        val found = box(x0, x1, pill.top, pill.bottom, part) ?: return "$what: nothing of the part drawn at its end"
        val fromEnd = if (onRight) pill.right + 1 - found.centreX - 0.5 else found.centreX + 0.5 - pill.left
        val fromTop = found.centreY + 0.5 - pill.top
        val half = pill.height / 2.0
        val off = maxOf(abs(fromEnd - half), abs(fromTop - half)) / perDp
        println("$what: centre ${"%.2f".format(fromEnd / perDp)}dp from the end, ${"%.2f".format(fromTop / perDp)}dp from the top; the end's ${heightDp / 2}dp")
        return if (off > toleranceDp) {
            "$what: the part's centre is ${"%.2f".format(fromEnd / perDp)}dp from the end and ${"%.2f".format(fromTop / perDp)}dp from the top, not ${heightDp / 2}dp"
        } else null
    }

    private val red: (Int) -> Boolean = { (it shr 16 and 0xFF) > 200 && (it shr 8 and 0xFF) < 60 && (it and 0xFF) < 60 }
    private val white: (Int) -> Boolean = { DrawnPixels.lightness(it) > 700 }
    /** The dark theme's foreground, an off-white near 232 (lightness about 696), on black. */
    private val light: (Int) -> Boolean = { DrawnPixels.lightness(it) > 540 }
    private val ink: (Int) -> Boolean = { DrawnPixels.lightness(it) < 330 }

    @Test
    fun aChipsLeadingIconIsConcentricWithItsStart() {
        val wrong = mutableListOf<String>()
        for ((size, height) in listOf(KozmosChipSize.Sm to 28f, KozmosChipSize.Default to 32f, KozmosChipSize.Lg to 36f)) {
            for (rtl in listOf(false, true)) {
                val drawn = draw(rtl) {
                    KozmosChip(text = "Food", size = size, leadingIcon = {
                        Box(Modifier.fillMaxSize().background(Color.Red))
                    })
                }
                drawn.problem("$size${if (rtl) " rtl" else ""} chip icon", height, atEnd = false, rightToLeft = rtl, part = red)
                    ?.let { wrong += it }
            }
        }
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }

    @Test
    fun aChipsRemoveIsConcentricWithItsEnd() {
        val wrong = mutableListOf<String>()
        for ((size, height) in listOf(KozmosChipSize.Sm to 28f, KozmosChipSize.Default to 32f, KozmosChipSize.Lg to 36f)) {
            for (rtl in listOf(false, true)) {
                val drawn = draw(rtl) { KozmosChip(text = "Open now", size = size, onRemove = {}) }
                drawn.problem("$size${if (rtl) " rtl" else ""} chip remove", height, atEnd = true, rightToLeft = rtl, part = ink)
                    ?.let { wrong += it }
            }
        }
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }

    /** On the default Badge, the theme fill, the counter is a white disc. */
    @Test
    fun aBadgesCounterIsConcentricWithItsEnd() {
        val wrong = mutableListOf<String>()
        for ((size, height) in listOf(KozmosBadgeSize.Sm to 28f, KozmosBadgeSize.Default to 32f, KozmosBadgeSize.Lg to 36f)) {
            for (rtl in listOf(false, true)) {
                val drawn = draw(rtl) { KozmosBadge(text = "Messages", size = size, counter = "3", showCounter = true) }
                drawn.problem("$size${if (rtl) " rtl" else ""} badge counter", height, atEnd = true, rightToLeft = rtl, part = white)
                    ?.let { wrong += it }
            }
        }
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }

    /**
     * GAP-341: a POI detail chip that starts with its icon, a circle drawn in
     * the chip's ink, 32 tall.
     */
    @Test
    fun aPOIChipsIconIsConcentricWithItsStart() {
        val wrong = mutableListOf<String>()
        for (rtl in listOf(false, true)) {
            val drawn = draw(rtl) {
                POIDetailChips(
                    items = listOf(KozmosPOIServicePresentation(id = "a", label = "Wheelchair", iconName = "alert-circle")),
                    modifier = Modifier.background(Color.White)
                )
            }
            drawn.problem("${if (rtl) "rtl " else ""}poi chip icon", 32f, atEnd = false, rightToLeft = rtl, part = ink)
                ?.let { wrong += it }
        }
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }

    /** GAP-341: the compact island's leading icon, named by compactLeadingIcon, 36.67 tall (decision 240). */
    @Test
    fun theCompactIslandsLeadingIconIsConcentricWithItsStart() {
        val wrong = mutableListOf<String>()
        for (rtl in listOf(false, true)) {
            val drawn = draw(rtl) {
                KozmosDynamicIsland(state = KozmosDynamicIslandState.Compact, compactLeadingIcon = "plus")
            }
            // The island casts a 16 shadow, a point beyond its black capsule
            // at each side: the capsule is what is black.
            drawn.problem(
                "${if (rtl) "rtl " else ""}compact island icon", 36.67f, atEnd = false, rightToLeft = rtl,
                pillIs = { DrawnPixels.lightness(it) < 40 }, part = light
            )
                ?.let { wrong += it }
        }
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }

    /**
     * GAP-341: a composable of the caller's in the compact leading slot may be
     * words, which keep their 16 (decision 238): a red 16 box starts 16 from
     * the capsule's end.
     */
    @Test
    fun theCompactIslandsLeadingViewKeepsItsSixteen() {
        val wrong = mutableListOf<String>()
        for (rtl in listOf(false, true)) {
            val drawn = draw(rtl) {
                KozmosDynamicIsland(
                    state = KozmosDynamicIslandState.Compact,
                    compactLeading = { Box(Modifier.size(16.dp).background(Color.Red)) }
                )
            }
            val pill = drawn.box(0, drawn.width - 1, 0, drawn.height - 1) { DrawnPixels.lightness(it) < 40 }
            val found = drawn.box(0, drawn.width - 1, 0, drawn.height - 1, red)
            if (pill == null || found == null) {
                wrong += "${if (rtl) "rtl " else ""}compact island: nothing drawn"
                continue
            }
            val perDp = pill.height / 36.67f
            val fromEnd = (if (rtl) pill.right - found.right else found.left - pill.left) / perDp
            println("${if (rtl) "rtl " else ""}compact island leading view: ${"%.2f".format(fromEnd)}dp from the end")
            if (abs(fromEnd - 16f) > 0.75f) {
                wrong += "${if (rtl) "rtl " else ""}compact island's leading view starts ${"%.2f".format(fromEnd)}dp from the end, not 16"
            }
        }
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }

    /** On the default Tag, the theme fill, the remove is a white mark. */
    @Test
    fun aTagsRemoveIsConcentricWithItsEnd() {
        val wrong = mutableListOf<String>()
        for (rtl in listOf(false, true)) {
            val drawn = draw(rtl) { KozmosTag(text = "Removable", onRemove = {}) }
            // 24 tall: its 16 words' line and 4 above and below.
            drawn.problem("${if (rtl) "rtl " else ""}tag remove", 24f, atEnd = true, rightToLeft = rtl, part = white)
                ?.let { wrong += it }
        }
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }
}
