package com.kozmos.components.completionburst

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.LocalSaveableStateRegistry
import androidx.compose.runtime.saveable.SaveableStateRegistry
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.PartDrawing
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.filmPart
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconSize
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** The moment a long piece of work is done (GAP-244): the web's mark and sparks, and its half second, read off what is drawn. */
class KozmosCompletionBurstTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, snapshotHandler = frames.handler)

    private fun film(
        millis: Long = 100, dark: Boolean = false, rtl: Boolean = false, animations: Float = 0f,
        script: suspend LiveSemantics.() -> Unit = {}, each: ((PartDrawing) -> Unit)? = null, content: @Composable () -> Unit = { KozmosCompletionBurst() }
    ): PartDrawing = paparazzi.filmPart(frames, millis, dark, rtl, animations = animations, each = each, content = content, script = script)

    /** The box is 260 by 168; the mark's middle is at 130, 120. */
    private fun PartDrawing.from(x: Float, y: Float) = at(130f + x, 120f + y)

    private class Look(val surface: Int, val success: Int, val themed: Int)
    private val looks = mapOf(
        false to Look(0xFFCBF5E0.toInt(), 0xFF14653D.toInt(), 0xFF1051E8.toInt()),
        true to Look(0xFF14653D.toInt(), 0xFF4BDC93.toInt(), 0xFF5887F3.toInt())
    )

    @Test fun theMarkIsADiscOf96AtTheFootOfItsBoxWithATickOf32() {
        for ((dark, look) in looks) {
            val drawn = film(dark = dark)
            // Inside the sparks: none is nearer than 76.
            val disc = checkNotNull(drawn.extent(Rect(130f - 60f, 120f - 60f, 130f + 60f, 120f + 52f)))
            assertEquals("dark $dark: $disc", 96f, disc.width, 0.6f)
            assertEquals("dark $dark: $disc", 96f, disc.height, 0.6f)
            assertEquals("dark $dark: in the middle", 130f, disc.center.x, 0.3f)
            assertEquals("dark $dark: at the foot", 168f, disc.bottom, 0.3f)
            assertTrue("dark $dark: the success surface", DrawnPixels.matches(drawn.from(-40f, 0f), look.surface, 3))
            val tick = checkNotNull(drawn.extent(Rect(100f, 90f, 160f, 150f)) { DrawnPixels.matches(it, look.success, 20) })
            // Its 16 by 11 of 24, at 32, with its line's ends.
            assertTrue("dark $dark: the tick is $tick", tick.width in 21f..26f && tick.height in 15f..19f)
        }
    }

    @Test fun theSparksAreWhereTheWebsAreAndNoneIsMirrored() {
        for ((dark, look) in looks) for (rtl in listOf(false, true)) {
            val drawn = film(dark = dark, rtl = rtl)
            val on = "dark $dark, rtl $rtl"
            // The middle of each line and dot of `recipes/completion-burst.ts`.
            val success = listOf(-93f to 0f, -26f to -96.5f, 81f to -47f, -111f to -30f, 0f to -114f, 111f to -30f)
            val themed = listOf(-94f to -43.5f, -64.5f to -77f, 17f to -95.5f, 61f to -87.5f, 103f to -9f, 94.5f to 34f, -63f to -109f, 63f to -109f, 124f to 22f)
            for ((colour, points) in listOf(look.success to success, look.themed to themed)) for ((x, y) in points) {
                assertTrue("$on: at $x, $y it is ${DrawnPixels.hex(drawn.from(x, y))}", DrawnPixels.matches(drawn.from(x, y), colour, 8))
            }
            // The dots' sizes, 10 and 7.
            for ((x, across) in listOf(0f to 10f, 63f to 7f)) {
                val y = if (x == 0f) -114f else -109f
                val dot = checkNotNull(drawn.extent(Rect(130f + x - 5.5f, 120f + y - 5.5f, 130f + x + 5.5f, 120f + y + 5.5f)) { !DrawnPixels.matches(it, drawn.page, 90) })
                assertEquals("$on: a dot", across, dot.width, 0.8f)
            }
            // Everything in its box: from 1 down to the mark's foot.
            val all = checkNotNull(drawn.extent())
            assertTrue("$on: it reaches $all", all.left >= 0f && all.top >= 0f && all.right <= 260f && all.bottom <= 168.3f)
        }
    }

    /** How far the topmost dot is from the mark's middle, and how strong it is, of 1. */
    private fun PartDrawing.top(): Pair<Float, Float>? {
        val colour = looks.getValue(false).success
        // The dot alone: the lines beside it stand 10 away and more.
        val dot = extent(Rect(125f, -6f, 135f, 71f)) { !DrawnPixels.matches(it, page, 3) } ?: return null
        val red = at(130f, dot.center.y) shr 16 and 0xFF
        return 120f - dot.center.y to (255 - red) / (255f - (colour shr 16 and 0xFF))
    }

    @Test fun theSparksFlyOutInHalfASecondAndStay() {
        // Every frame of a film at 30 a second: how far they are and how strong, none while they are not there yet.
        val seen = buildList { film(1500, animations = 1f, each = { add(it.top()) }) }.filterNotNull()
        val (flying, there) = seen.partition { it.second < 0.98f }
        assertTrue("half a second, 33 ms a frame, most of it in sight: ${flying.size} of $seen", flying.size in 6..16)
        assertTrue("further and stronger in each: $seen", seen.zipWithNext().all { (one, next) -> next.first >= one.first - 0.5f && next.second >= one.second - 0.01f })
        // At that strength they have gone that far: one clock for both, on the web's own way.
        for ((far, strong) in flying.filter { it.second > 0.1f }) assertEquals("as far as they are strong: $seen", 114f * (0.55f + 0.45f * strong), far, 3f)
        assertTrue("they stay: $seen", there.size > 20)
        for ((far, strong) in there) {
            assertEquals("where they land: $seen", 114f, far, 1.5f)
            assertEquals("whole: $seen", 1f, strong, 0.02f)
        }
    }

    @Test fun withTheAnimationsOffItIsStillFromTheStart() {
        val moving = film(100, animations = 1f).top()
        assertTrue("by then one that plays is not there: $moving", moving == null || moving.second < 0.9f)
        val first = film(100)
        assertEquals(114f, first.top()!!.first, 0.5f)
        assertEquals(1f, first.top()!!.second, 0.02f)
        var waits = true
        film(200, script = { frames(3); waits = hasPendingWork })
        assertTrue("nothing waits for a frame", !waits)
    }

    @Test fun anotherKeyPlaysItAgainAndATurnOfThePhoneDoesNot() {
        var moment by mutableIntStateOf(0)
        fun after(millis: Long, next: Int) = film(1000 + millis, animations = 1f, script = { frames(28); moment = next }, content = { key(moment) { KozmosCompletionBurst() } })
        assertEquals("the same key: where they landed", 1f, after(150, 0).top()!!.second, 0.02f)
        moment = 0
        val again = after(150, 1).top()
        assertTrue("another key: on their way again: $again", again == null || again.second < 0.9f)
        // What the screen saved of it is given to the next, as a turn does.
        var saved = SaveableStateRegistry(null) { true }
        val screen = @Composable { CompositionLocalProvider(LocalSaveableStateRegistry provides saved) { KozmosCompletionBurst() } }
        var kept: Map<String, List<Any?>> = emptyMap()
        film(700, animations = 1f, script = { frames(15); kept = saved.performSave() }, content = screen)
        saved = SaveableStateRegistry(kept) { true }
        val turned = film(100, animations = 1f, content = screen)
        assertEquals("turned: still", 1f, turned.top()?.second ?: 0f, 0.02f)
    }

    @Test fun anIconIsDrawnAt32InTheSuccessTextsColour() {
        val ink = looks.getValue(false).success
        val square = checkNotNull(film { KozmosCompletionBurst { Box(Modifier.size(50.dp).background(LocalContentColor.current)) } }
            .extent(Rect(82f, 72f, 178f, 168f)) { DrawnPixels.matches(it, ink, 4) })
        assertTrue("$square", PartDrawing.near(square.width, 32f) && PartDrawing.near(square.height, 32f) && PartDrawing.near(square.center.x, 130f) && PartDrawing.near(square.center.y, 120f))
        val large = film { KozmosCompletionBurst { KozmosIcon("bookmark", size = KozmosIconSize.Xl) } }
        val small = film { KozmosCompletionBurst { KozmosIcon("bookmark", size = KozmosIconSize.Sm) } }
        for (x in 200..320) for (y in 180..300) assertEquals(large.at(x / 2f, y / 2f), small.at(x / 2f, y / 2f))
    }

    @Test fun talkBackNeverMeetsIt() {
        val drawn = film { KozmosCompletionBurst { KozmosIcon("check", contentDescription = "Tick") } }
        assertEquals(emptyList<String>(), drawn.tree.merged.mapNotNull { it.words })
        assertEquals("the box", Offset(260f, 168f), drawn.tree.unmerged.map { drawn.boxOf(it) }.filter { it.width in 250f..270f }.map { Offset(it.width, it.height) }.firstOrNull())
    }
}
