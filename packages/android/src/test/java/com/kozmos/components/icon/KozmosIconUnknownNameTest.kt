package com.kozmos.components.icon

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A name nobody knows draws nothing and takes no room, as the web's `Icon`
 * returns nothing for one: a row with one in it is the row without it. It was
 * Material's Info.
 */
class KozmosIconUnknownNameTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** The row's size, and how many pixels are drawn on. */
    private fun row(icon: @Composable () -> Unit): Pair<IntSize, Int> {
        var size = IntSize.Zero
        val pixels = paparazzi.drawn(frames) {
            Box(Modifier.fillMaxSize().background(Color.White)) {
                Row(Modifier.onSizeChanged { size = it }, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Box(Modifier.size(10.dp))
                    icon()
                    Box(Modifier.size(10.dp))
                }
            }
        }
        val white = Color.White.toArgb()
        return size to (0 until pixels.height).sumOf { y -> (0 until pixels.width).count { x -> pixels.argb(x, y) != white } }
    }

    @Test fun anUnknownNameDrawsNothingAndTakesNoRoom() {
        val (without, _) = row {}
        val (known, knownInk) = row { KozmosIcon("check", size = KozmosIconSize.Xl) }
        val (unknown, unknownInk) = row { KozmosIcon("no-such-kozmos-name", size = KozmosIconSize.Xl, contentDescription = "Lift") }
        assertTrue("a known name takes no room, so this proves nothing", known.width > without.width && knownInk > 0)
        assertEquals("an unknown name takes room", without, unknown)
        assertEquals("an unknown name draws a mark", 0, unknownInk)
    }

    /** Nothing drawn is easy to miss, so a debuggable app's log names it. */
    @Test fun anUnknownNameIsSaidInTheLogAndAKnownOneIsNot() {
        assertNull(kozmosUnknownIconWarning("check"))
        val warning = checkNotNull(kozmosUnknownIconWarning("no-such-kozmos-name")) { "nothing is logged" }
        assertTrue(warning, warning.contains("\"no-such-kozmos-name\""))
    }

    @Test fun anUnknownNamesVectorDrawsNothing() {
        val (_, knownInk) = row { Icon(kozmosIconVector("check"), contentDescription = null) }
        val (_, unknownInk) = row { Icon(kozmosIconVector("no-such-kozmos-name"), contentDescription = null) }
        assertTrue("a known name draws nothing, so this proves nothing", knownInk > 0)
        assertEquals("an unknown name's vector draws a mark", 0, unknownInk)
    }
}
