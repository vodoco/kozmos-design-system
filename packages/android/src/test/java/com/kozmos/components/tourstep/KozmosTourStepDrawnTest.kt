package com.kozmos.components.tourstep

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * What a step draws, in the one frame Paparazzi draws: the target lit through
 * Backdrop's cut-out, ringed in the theme's 600, the rest dimmed, and the
 * card under the target, its start on the target's start in either
 * direction. Read from the frame, so it holds without a recorded image.
 */
class KozmosTourStepDrawnTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val red = Color(0xFFFF0000)
    private val ground = Color(0xFF2266CC)

    private class Box2(var minX: Int = Int.MAX_VALUE, var minY: Int = Int.MAX_VALUE, var maxX: Int = -1, var maxY: Int = -1) {
        val found get() = maxX >= 0
        fun add(x: Int, y: Int) {
            minX = minOf(minX, x); minY = minOf(minY, y); maxX = maxOf(maxX, x); maxY = maxOf(maxY, y)
        }
        override fun toString() = "($minX, $minY)-($maxX, $maxY)"
    }

    private fun bounds(drawn: DrawnPixels, ink: Int, tolerance: Int = 2, near: Box2? = null, reach: Int = 0): Box2 {
        val box = Box2()
        val xs = if (near == null) 0 until drawn.width else maxOf(0, near.minX - reach)..minOf(drawn.width - 1, near.maxX + reach)
        val ys = if (near == null) 0 until drawn.height else maxOf(0, near.minY - reach)..minOf(drawn.height - 1, near.maxY + reach)
        for (y in ys) for (x in xs) if (DrawnPixels.matches(drawn.argb(x, y), ink, tolerance)) box.add(x, y)
        return box
    }

    private fun draw(direction: LayoutDirection): Triple<DrawnPixels, Int, Int> {
        var ring = 0
        var surface = 0
        val drawn = paparazzi.drawn(frames) {
            // Drawn arrived: one frame is drawn, at the arrival's start.
            CompositionLocalProvider(LocalLayoutDirection provides direction, LocalKozmosAnimatorScale provides 0f) {
                KozmosMaterialTheme {
                    ring = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                    surface = KozmosThemeTokens.semanticsSurface0.toArgb()
                    val layers = rememberKozmosTourTarget()
                    Box(Modifier.fillMaxSize().background(ground)) {
                        Box(Modifier.padding(start = 200.dp, top = 40.dp).size(44.dp).background(red).kozmosTourTarget(layers))
                        KozmosTourStep(
                            title = "Change what the map shows", target = layers, align = KozmosTourStepAlign.Start,
                            tourLabel = "Map tour", step = 2, stepCount = 5, onBack = {}, onNext = {}, onClose = {}
                        )
                    }
                }
            }
        }
        return Triple(drawn, ring, surface)
    }

    @Test fun theTargetIsLitRingedAndTheCardSitsUnderItFromItsStart() {
        // A tablet's width, so the card lines up by its start, not by an edge.
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C)
        for (direction in listOf(LayoutDirection.Ltr, LayoutDirection.Rtl)) {
            val (drawn, ring, surface) = draw(direction)
            val lit = bounds(drawn, red.toArgb())
            assertTrue("$direction: the target is not lit, it is dimmed", lit.found)
            // Near the target: the card's eyebrow and progress are the theme's
            // 600 too. The ring is 10dp out, a quarter of the target's 44.
            val ringed = bounds(drawn, ring, tolerance = 4, near = lit, reach = (lit.maxX - lit.minX) * 3 / 8)
            assertTrue("$direction: no ring round the cut-out", ringed.found)
            assertTrue("$direction: the ring $ringed is not round the target $lit", ringed.minX < lit.minX && ringed.maxX > lit.maxX && ringed.minY < lit.minY && ringed.maxY > lit.maxY)
            // The ground shows undimmed only in the cut-out's 8 round the target.
            val clear = bounds(drawn, ground.toArgb())
            assertTrue("$direction: the ground is undimmed at $clear, outside the ring $ringed", !clear.found || (clear.minX >= ringed.minX && clear.maxX <= ringed.maxX && clear.minY >= ringed.minY && clear.maxY <= ringed.maxY))
            val card = bounds(drawn, surface)
            assertTrue("$direction: no card", card.found)
            assertTrue("$direction: the card $card is not under the target $lit", card.minY > ringed.maxY)
            val width = lit.maxX - lit.minX
            if (direction == LayoutDirection.Ltr) {
                assertEquals("$direction: the card's start is not the target's left", lit.minX.toFloat(), card.minX.toFloat(), width / 10f)
            } else {
                assertEquals("$direction: the card's start is not the target's right", lit.maxX.toFloat(), card.maxX.toFloat(), width / 10f)
            }
        }
    }
}
