package com.kozmos.components.locationpin

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.LocalIndication
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/** Where a moved thing stood (GAP-249): the web's ring and line (`recipes/location-pin.ts`), read off what is drawn. */
class KozmosLocationPinMoveTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** In dp from the top left of a box 150 square, on a grey map. */
    private fun draw(from: Offset, to: Offset, dark: Boolean = false, rtl: Boolean = false): PartDrawing =
        paparazzi.drawPart(frames, dark, ground = { Color(0xFF808080) }) {
            CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                val density = LocalDensity.current.density
                Box(Modifier.size(150.dp)) { KozmosLocationPinMove(from * density, to * density, "Beacon 7, its old place") }
            }
        }

    /** The ink and the ground, in light and in dark. */
    private val looks = mapOf(false to (0xFF0F52EB.toInt() to 0xFFFFFFFF.toInt()), true to (0xFF5A89F5.toInt() to 0xFF000000.toInt()))

    /** How much of a dash is where the [ink] is: runs of it along [points], as [start, length]s in points. */
    private fun PartDrawing.runs(ink: Int, points: List<Offset>): List<Pair<Int, Int>> {
        val on = points.map { DrawnPixels.matches(at(it.x, it.y), ink, 90) }
        val found = mutableListOf<Pair<Int, Int>>()
        var start = -1
        for (i in 0..on.size) {
            val here = i < on.size && on[i]
            if (here && start < 0) start = i
            if (!here && start >= 0) { found += start to i - start; start = -1 }
        }
        return found
    }

    @Test fun theRingIs26AcrossOnTheOldPointWithSevenDashesOfSix() {
        for ((dark, look) in looks) {
            val (ink, ground) = look
            // No line: the ring covers the new point.
            val drawn = draw(Offset(60f, 70f), Offset(70f, 70f), dark)
            val ring = checkNotNull(drawn.extent()) { "drew nothing" }
            assertEquals("dark $dark: across", 26f, ring.width, 0.75f)
            assertEquals("dark $dark: its middle", 60f, ring.center.x, 0.4f)
            assertEquals("dark $dark: its middle", 70f, ring.center.y, 0.4f)
            assertTrue("dark $dark: filled with surface 0", DrawnPixels.matches(drawn.at(60f, 70f), ground, 3))
            // A degree at a time round the middle of its edge, from just before twelve o'clock.
            val dashes = drawn.runs(ink, (-8 until 352).map { Offset(60f + 12f * sin(it * PI / 180).toFloat(), 70f - 12f * cos(it * PI / 180).toFloat()) })
            assertEquals("dark $dark: $dashes", 7, dashes.size)
            for ((i, dash) in dashes.withIndex()) {
                assertEquals("dark $dark: dash $i begins", 8f + 360f / 7 * i, dash.first.toFloat(), 4f)
                assertEquals("dark $dark: dash $i is 6 long, 29 degrees", 29f, dash.second.toFloat(), 5f)
            }
            // Between two dashes it is the ground, not the map.
            val gap = Offset(60f + 12f * sin(40 * PI / 180).toFloat(), 70f - 12f * cos(40 * PI / 180).toFloat())
            assertTrue("dark $dark: a gap is ${DrawnPixels.hex(drawn.at(gap.x, gap.y))}", DrawnPixels.matches(drawn.at(gap.x, gap.y), ground, 40))
        }
    }

    @Test fun theLineRunsFromTheRingsEdgeToTheNewPointIn2WideDashesOfFour() {
        for ((dark, look) in looks) {
            val drawn = draw(Offset(20f, 30f), Offset(100f, 30f), dark)
            val dashes = drawn.runs(look.first, (132..420).map { Offset(it / 4f, 30f) })
            // From 33, the ring's edge, to 100: 67 of it, a dash every 8.
            assertEquals("dark $dark: $dashes", 9, dashes.size)
            for ((i, dash) in dashes.withIndex().toList().dropLast(1)) {
                assertEquals("dark $dark: dash $i begins", 33f + 8 * i, 33f + dash.first / 4f, 0.75f)
                assertEquals("dark $dark: dash $i is 4 long", 4f, dash.second / 4f, 0.75f)
            }
            val end = 33f + (dashes.last().first + dashes.last().second) / 4f
            assertEquals("dark $dark: it ends on the new point", 100f, end, 0.75f)
            val thick = checkNotNull(drawn.extent(Rect(41f, 20f, 44f, 40f)) { DrawnPixels.matches(it, look.first, 60) })
            assertEquals("dark $dark: 2 wide", 2f, thick.height, 0.6f)
        }
    }

    @Test fun theLineLeavesTheRingTowardsThePointWhicheverWayItIs() {
        for ((name, to) in mapOf("up and left" to Offset(20f, 30f), "down" to Offset(80f, 140f), "right and up" to Offset(140f, 60f))) {
            val from = Offset(80f, 80f)
            val drawn = draw(from, to)
            val all = checkNotNull(drawn.extent())
            val wanted = Rect(minOf(67f, to.x), minOf(67f, to.y), maxOf(93f, to.x), maxOf(93f, to.y))
            // The last dash may end 4 short of the point, and a 2 wide line reaches 1 to each side of it.
            for ((a, b) in listOf(all.left to wanted.left, all.top to wanted.top, all.right to wanted.right, all.bottom to wanted.bottom)) {
                assertEquals("$name: it reaches $all, not $wanted", b, a, 4.2f)
            }
        }
    }

    @Test fun thereIsNoLineWhereTheRingCoversTheNewPoint() {
        val ring = draw(Offset(60f, 60f), Offset(60f, 60f))
        for (to in listOf(Offset(72f, 60f), Offset(60f, 48f))) {
            val drawn = draw(Offset(60f, 60f), to)
            for (x in 60..180) for (y in 60..180) assertEquals("to $to, at ${x / 2f}, ${y / 2f}", ring.at(x / 2f, y / 2f), drawn.at(x / 2f, y / 2f))
        }
    }

    @Test fun rightToLeftItIsNotMirrored() {
        val one = draw(Offset(20f, 30f), Offset(120f, 90f))
        val other = draw(Offset(20f, 30f), Offset(120f, 90f), rtl = true)
        for (x in 0..300) for (y in 0..300) {
            assertEquals("at ${x / 2f}, ${y / 2f}", one.at(x / 2f, y / 2f), other.at(x / 2f, y / 2f))
        }
    }

    @Test fun talkBackHearsTheRingByItsNameAndNothingOfTheLine() {
        val drawn = draw(Offset(40f, 40f), Offset(120f, 120f))
        val node = drawn.tree.merged.single { it.description != null }
        assertEquals("Beacon 7, its old place", node.description)
        assertEquals(Role.Image, node.role)
        assertEquals(null, node.click)
        val box = drawn.boxOf(node)
        for ((a, b) in listOf(box.left to 27f, box.top to 27f, box.right to 53f, box.bottom to 53f)) assertEquals("the ring's box is $box", b, a, 0.3f)
    }

    @Test fun aPressOnItIsTheMaps() {
        var pressed = 0
        paparazzi.live(content = {
            CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                KozmosMaterialTheme {
                    Box {
                        Box(Modifier.size(150.dp).clickable { pressed++ })
                        Box(Modifier.size(150.dp)) { KozmosLocationPinMove(Offset(100f, 100f), Offset(300f, 100f), "Its old place") }
                    }
                }
            }
        }) {
            press(Offset(100f, 100f), Press.Finger)
            press(Offset(200f, 100f), Press.Finger)
            assertEquals(2, pressed)
        }
    }
}
