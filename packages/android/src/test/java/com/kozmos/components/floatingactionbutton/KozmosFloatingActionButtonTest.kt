package com.kozmos.components.floatingactionbutton

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.ReadNode
import com.kozmos.components.drawn
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The FloatingActionButton as React's (decision 261's parity): a name a
 * caller gives it, read by TalkBack as the button's; no name of its own when
 * it is given none, where it said "Action", in English, whatever it did
 * (GAP-389); React's small size, 48, beside today's 56; and a Kozmos glyph
 * drawn where it is given one.
 */
class KozmosFloatingActionButtonTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    private var density = 0f

    private fun read(content: @Composable () -> Unit) = paparazzi.readSemantics {
        density = LocalDensity.current.density
        KozmosMaterialTheme { content() }
    }

    private fun List<ReadNode>.button(): ReadNode = single { it.role == Role.Button }

    @Test
    fun talkBackCallsItByTheNameItIsGiven() {
        val read = read { KozmosFloatingActionButton(onClick = {}, contentDescription = "Add place") }
        val button = read.merged.button()
        assertEquals("Add place", button.description)
        // Said once: the icon carries no name of its own.
        assertEquals(listOf("Add place"), read.names())
    }

    @Test
    fun givenNoNameItSaysNoWordOfItsOwn() {
        val read = read { KozmosFloatingActionButton(onClick = {}) }
        assertNull("a nameless button is nameless, as IconButton's is", read.merged.button().description)
        assertTrue("it said ${read.names()}", read.names().none { it.contains("Action") })
    }

    @Test
    fun itIsFiftySixAcrossAndTheSmallSizeFortyEight() {
        for ((size, side) in listOf(KozmosFloatingActionButtonSize.Default to 56f, KozmosFloatingActionButtonSize.Sm to 48f)) {
            val button = read { KozmosFloatingActionButton(onClick = {}, contentDescription = "Jump", size = size) }.merged.button()
            assertEquals("$size: its width", side, button.bounds.width / density, 0.5f)
            assertEquals("$size: its height", side, button.bounds.height / density, 0.5f)
        }
    }
}

/** What the FloatingActionButton draws: its glyph, and its neutral fill. */
class KozmosFloatingActionButtonPixelsTest {
    private val frames = KeptFrames()

    @get:Rule
    val paparazzi = pixelsPaparazzi(frames)

    private var neutralFill = 0

    /** The small secondary at twice the density, on the surface. */
    private fun draw(icon: ImageVector): DrawnPixels = paparazzi.drawn(frames) {
        val density = LocalDensity.current
        CompositionLocalProvider(LocalDensity provides Density(density.density * 2f, density.fontScale)) {
            KozmosMaterialTheme {
                neutralFill = KozmosThemeTokens.componentsPrimaryButtonsNeutralButtonBackgroundIdle.toArgb()
                Box(Modifier.fillMaxSize().background(KozmosThemeTokens.semanticsSurface0).padding(16.dp)) {
                    KozmosFloatingActionButton(
                        onClick = {},
                        icon = icon,
                        contentDescription = "Jump to latest",
                        variant = KozmosFloatingActionButtonVariant.Secondary,
                        size = KozmosFloatingActionButtonSize.Sm
                    )
                }
            }
        }
    }

    /** The box the neutral fill is drawn in, in pixels. */
    private fun DrawnPixels.fillBox(): Pair<IntRange, IntRange> {
        var minX = Int.MAX_VALUE; var minY = Int.MAX_VALUE; var maxX = -1; var maxY = -1
        for (y in 0 until height) for (x in 0 until width) {
            if (DrawnPixels.matches(argb(x, y), neutralFill)) {
                minX = minOf(minX, x); maxX = maxOf(maxX, x); minY = minOf(minY, y); maxY = maxOf(maxY, y)
            }
        }
        check(maxX >= 0) { "no neutral fill drawn (${DrawnPixels.hex(neutralFill)})" }
        return (minX..maxX) to (minY..maxY)
    }

    /** Whether the ink is drawn round a point of the 24 grid, centred in the 48 button. */
    private fun DrawnPixels.inkAt(box: Pair<IntRange, IntRange>, gridX: Float, gridY: Float): Boolean {
        val (xs, ys) = box
        val scale = (xs.last - xs.first + 1) / 48f
        val cx = (xs.first + (12f + gridX) * scale).toInt()
        val cy = (ys.first + (12f + gridY) * scale).toInt()
        val reach = maxOf(1, (scale * 0.75f).toInt())
        return (cx - reach..cx + reach).any { x ->
            (cy - reach..cy + reach).any { y -> DrawnPixels.lightness(argb(x, y)) < 200 }
        }
    }

    @Test
    fun theSecondaryIsTheNeutralFillRound() {
        val drawn = draw(KozmosPointrIcons.ArrowDown)
        val (xs, ys) = drawn.fillBox()
        assertEquals("as tall as it is wide", (xs.last - xs.first).toFloat(), (ys.last - ys.first).toFloat(), 2f)
        // Round, as React's rounded-pill is. On the diagonal from its box's
        // corner a circle's edge is 7.0 in and Material's 16 corner's 4.7:
        // 5.8 in is filled only on the rounded square.
        val inset = (5.8f * (xs.last - xs.first + 1) / 48f).toInt()
        assertTrue(
            "5.8 in from its corner is filled: a rounded square, not a circle",
            !DrawnPixels.matches(drawn.argb(xs.first + inset, ys.first + inset), neutralFill)
        )
    }

    @Test
    fun itDrawsTheKozmosGlyphItIsGiven() {
        val arrow = draw(KozmosPointrIcons.ArrowDown)
        val arrowBox = arrow.fillBox()
        // Pointr's arrow-down, M12 5V19 M5 12L12 19L19 12: its two heads.
        assertTrue("no ink on the arrow's left head", arrow.inkAt(arrowBox, 8.5f, 15.5f))
        assertTrue("no ink on the arrow's right head", arrow.inkAt(arrowBox, 15.5f, 15.5f))
        assertTrue("ink above the heads, where the arrow has none", !arrow.inkAt(arrowBox, 8.5f, 8.5f))
        // The plus has no heads: the glyph drawn is the one given.
        val plus = draw(Icons.Default.Add)
        assertTrue("the plus drew the arrow's head", !plus.inkAt(plus.fillBox(), 8.5f, 15.5f))
    }
}
