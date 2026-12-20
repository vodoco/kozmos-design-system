package com.kozmos.components.navigation

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.components.drawn
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.progress.KozmosProgressMotion
import com.kozmos.components.progress.KozmosProgressPositionMode
import com.kozmos.components.progress.KozmosProgressRange
import com.kozmos.components.routeprogressrail.KozmosRouteProgressRail
import com.kozmos.components.routeprogressrail.KozmosRouteProgressRailGeometry
import com.kozmos.components.routeprogressrail.KozmosRouteProgressWaypoint
import com.kozmos.components.routeprogressrail.KozmosRouteTraveller
import com.kozmos.components.routeprogressrail.KozmosRouteWalkClock
import com.kozmos.components.routeprogressrail.rememberKozmosRouteWalkFrame
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosColors
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import com.kozmos.utils.KozmosNavigationGlyphs
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

/**
 * Decision 237 (3 Dec 2026), as React's RouteProgressRail.walker.test.tsx
 * holds it: the next waypoint with its symbol, the rest ahead as points, none
 * passed, nothing at the bar's ends, and the visitor as a marker over them: a
 * walking figure whose walk cycle turns only while they move, or the
 * wheelchair, still.
 */
class KozmosRouteWalkerTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val escalator = KozmosRouteProgressWaypoint("escalator", 0.3f, KozmosDirectionKind.EscalatorUp, "Escalator to Level 1")
    private val lift = KozmosRouteProgressWaypoint("lift", 0.6f, KozmosDirectionKind.LiftUp, "Lift to Level 2")
    private val ramp = KozmosRouteProgressWaypoint("ramp", 0.8f, KozmosDirectionKind.RampUp, "Ramp up")
    private val arrive = KozmosRouteProgressWaypoint("arrive", 1f, KozmosDirectionKind.Destination, "Gate 12")
    private val route = listOf(escalator, lift, ramp, arrive)

    private fun drawn(points: List<KozmosRouteProgressWaypoint>, progress: Float?, active: String? = null, passedThrough: Float? = null): Pair<String?, List<String>> {
        val (next, rest) = KozmosRouteProgressRailGeometry.railWaypoints(points, progress, active, passedThrough)
        return next?.id to rest.map { it.id }
    }

    // The waypoint rule.

    @Test fun theNextWaypointCarriesItsSymbolAndTheRestAheadArePoints() {
        // The destination, at the bar's end, is not drawn: the bar ends in its plain dot.
        assertEquals("escalator" to listOf("lift", "ramp"), drawn(route, 0.1f))
    }

    @Test fun aPassedWaypointIsGoneAndTheNextTakesTheSymbol() {
        assertEquals("lift" to listOf("ramp"), drawn(route, 0.45f))
    }

    @Test fun theWaypointTheVisitorIsAtIsStillAhead() {
        assertEquals("escalator", drawn(route, 0.3f).first)
    }

    @Test fun nothingIsDrawnAtTheBarsEnds() {
        val start = KozmosRouteProgressWaypoint("start", 0f, KozmosDirectionKind.Straight, "Entrance")
        assertEquals("lift" to emptyList<String>(), drawn(listOf(start, lift, arrive), 0f))
    }

    @Test fun theHostsActiveWaypointIsTheNextWhileItIsAhead() {
        assertEquals("lift" to listOf("escalator"), drawn(listOf(escalator, lift), 0.1f, "lift"))
        // Passed, the active one gives way to the first ahead.
        assertEquals("lift", drawn(listOf(escalator, lift), 0.4f, "escalator").first)
        // With no position, every waypoint is ahead.
        assertEquals("escalator", drawn(listOf(escalator, lift), null).first)
    }

    /**
     * A passed waypoint disappears, known position or not: with none (a
     * static rail, or a position outside the leg), what lies at or before the
     * leg's start is passed.
     */
    @Test fun aPassedWaypointStaysGoneWhenThePositionIsUnknown() {
        assertEquals("lift" to listOf("ramp"), drawn(route, null, passedThrough = 0.45f))
        // A waypoint at the leg's start is the one just passed.
        assertEquals("lift", drawn(route, null, passedThrough = 0.3f).first)
        // The active waypoint, passed, gives way to the first ahead.
        assertEquals("lift", drawn(route, null, "escalator", 0.45f).first)
        // From the route's start, or with no leg, every waypoint is ahead.
        assertEquals("escalator", drawn(route, null, passedThrough = 0f).first)
        assertEquals("escalator", drawn(route, null).first)
        // A known position keeps its own rule: the waypoint it is at is ahead.
        assertEquals("escalator", drawn(route, 0.3f, passedThrough = 0.3f).first)
    }

    /**
     * The stairs the visitor took at the leg's start are behind them, with no
     * position and no active waypoint: the escalator at the leg's end is next.
     * React's railWaypoints(points, null, undefined, passedThrough).
     */
    @Test fun withNoPositionTheStairsAtTheLegsStartArePassed() {
        val stairs = KozmosRouteProgressWaypoint("stairs", 0.2f, KozmosDirectionKind.StairsUp, "Stairs")
        val escalator = KozmosRouteProgressWaypoint("escalator", 0.45f, KozmosDirectionKind.EscalatorUp, "Escalator")
        val lift = KozmosRouteProgressWaypoint("lift", 0.65f, KozmosDirectionKind.LiftUp, "Lift")
        val leg = KozmosProgressRange(0.2f, 0.45f)
        assertEquals("escalator" to listOf("lift"), drawn(listOf(stairs, escalator, lift), leg.position(null), passedThrough = leg.start))
    }

    // The walk cycle.

    private val t0 = 1_000_000L
    private val walk = listOf(KozmosNavigationGlyphs.WalkCycle1, KozmosNavigationGlyphs.WalkCycle2, KozmosNavigationGlyphs.WalkCycle3,
        KozmosNavigationGlyphs.WalkCycle4, KozmosNavigationGlyphs.WalkCycle5, KozmosNavigationGlyphs.WalkCycle6,
        KozmosNavigationGlyphs.WalkCycle7, KozmosNavigationGlyphs.WalkCycle8)

    private fun walking(from: Float? = 0.1f, to: Float? = 0.12f, mode: KozmosProgressPositionMode = KozmosProgressPositionMode.Live,
                        motion: KozmosProgressMotion = KozmosProgressMotion.Directional) =
        KozmosRouteWalkClock(from).observe(to, mode, motion, t0)

    @Test fun walkingStepsThroughItsEightFramesIn088Seconds() {
        val clock = walking()
        val seen = (0 until 8).map { clock.glyph(KozmosRouteTraveller.Walking, animationsOn = true, now = t0 + 55 + it * 110L) }
        assertEquals("every frame, 110 ms each", walk.toSet(), seen.toSet())
        assertSame("the cycle loops every 0.88 s", seen[0], clock.glyph(KozmosRouteTraveller.Walking, true, t0 + 55 + 880))
    }

    @Test fun theCycleStartsOnFrame3() {
        val clock = walking()
        val seen = (0 until 3).map { clock.glyph(KozmosRouteTraveller.Walking, true, t0 + 55 + it * 110L) }
        assertEquals(listOf(walk[2], walk[3], walk[4]), seen)
    }

    /**
     * Pausing or going static is not a move: it stops the walk, and the figure
     * walks again only on the next move, as React's rail does.
     */
    @Test fun aChangeThatIsNotAMoveStopsTheWalkUntilTheNextMove() {
        for ((mode, motion) in listOf(KozmosProgressPositionMode.Live to KozmosProgressMotion.None,
            KozmosProgressPositionMode.Static to KozmosProgressMotion.Directional)) {
            var clock = walking().observe(0.12f, mode, motion, t0 + 300)
            assertFalse("stopped by $mode $motion", clock.isMoving(t0 + 310))
            // Resumed within 1.2 s of the move, with no move since.
            clock = clock.observe(0.12f, KozmosProgressPositionMode.Live, KozmosProgressMotion.Directional, t0 + 500)
            assertFalse("resumed after $mode $motion", clock.isMoving(t0 + 600))
            assertSame(KozmosNavigationGlyphs.WalkCycle3, clock.glyph(KozmosRouteTraveller.Walking, true, t0 + 600))
            // The next move walks, from frame 3.
            clock = clock.observe(0.14f, KozmosProgressPositionMode.Live, KozmosProgressMotion.Directional, t0 + 700)
            assertTrue(clock.isMoving(t0 + 800))
            assertSame(KozmosNavigationGlyphs.WalkCycle4, clock.glyph(KozmosRouteTraveller.Walking, true, t0 + 700 + 165))
        }
    }

    /**
     * The walk as composed, given frames: a move walks; pausing stops it, and
     * resuming within 1.2 s does not walk until the next move; a rail gone
     * static and back stands still; with animations off it stands still.
     */
    @Test fun theComposedWalkTurnsOnlyOnAMove() {
        var progress by mutableStateOf(0.1f)
        var mode by mutableStateOf(KozmosProgressPositionMode.Live)
        var motion by mutableStateOf(KozmosProgressMotion.Directional)
        var animationsOn by mutableStateOf(true)
        var frame = 0
        val seen = mutableListOf<Int>()
        paparazzi.live(durationMillis = 6000, content = {
            // As the rail resolves it: a static rail has no position.
            val position = if (mode == KozmosProgressPositionMode.Static) null else progress
            frame = rememberKozmosRouteWalkFrame(position, mode, motion, KozmosRouteTraveller.Walking, animationsOn)
            SideEffect { seen.add(frame) }
        }) {
            val rest = KozmosRouteWalkClock.REST_FRAME
            suspend fun after(count: Int, change: () -> Unit): List<Int> {
                val from = seen.size
                change()
                frames(count)
                return seen.drop(from)
            }
            frames(3)
            assertEquals("at rest before a move", rest, frame)
            // About 230 ms at Paparazzi's 30 frames a second.
            val moved = after(7) { progress = 0.12f }
            assertNotEquals("a move walks: $moved", rest, frame)
            // Walking on with nothing else changing, it recomposes when the
            // frame changes, every 110 ms, not on every display frame: over
            // 15 display frames no walk frame is composed twice in a row.
            val steady = after(15) { }
            assertTrue("walks on: $steady", steady.size >= 3)
            assertTrue("composed once a walk frame: $steady", (listOf(moved.last()) + steady).zipWithNext().all { (a, b) -> a != b })
            after(2) { motion = KozmosProgressMotion.None }
            assertEquals("paused stands still", rest, frame)
            val resumed = after(7) { motion = KozmosProgressMotion.Directional }
            assertTrue("resumed, no move: $resumed", resumed.all { it == rest })
            assertEquals(rest, frame)
            val again = after(7) { progress = 0.14f }
            assertTrue("the next move walks: $again", again.any { it != rest })
            after(2) { mode = KozmosProgressPositionMode.Static }
            assertEquals("static stands still", rest, frame)
            val live = after(7) { mode = KozmosProgressPositionMode.Live }
            assertTrue("back from static, no move: $live", live.all { it == rest })
            frames(40)
            val reduced = after(7) { animationsOn = false; progress = 0.16f }
            assertTrue("animations off stands still: $reduced", reduced.all { it == rest })
        }
    }

    @Test fun theWheelchairStaysStill() {
        val clock = walking()
        for (step in 0 until 12) assertSame(KozmosNavigationGlyphs.WheelchairAccessible, clock.glyph(KozmosRouteTraveller.Wheelchair, true, t0 + step * 110L))
        assertSame(KozmosNavigationGlyphs.WheelchairAccessible, KozmosRouteWalkClock(0.1f).glyph(KozmosRouteTraveller.Wheelchair, true, t0))
    }

    @Test fun itWalksOnlyWhileMovingAndStandsStill12SecondsAfter() {
        val still = KozmosRouteWalkClock(0.1f)
        assertFalse(still.isMoving(t0))
        assertSame("frame 3 at rest", KozmosNavigationGlyphs.WalkCycle3, still.glyph(KozmosRouteTraveller.Walking, true, t0))
        var clock = walking()
        assertTrue(clock.isMoving(t0 + 1_190))
        assertFalse(clock.isMoving(t0 + 1_210))
        assertSame(KozmosNavigationGlyphs.WalkCycle3, clock.glyph(KozmosRouteTraveller.Walking, true, t0 + 1_210))
        // Another change keeps it walking for 1.2 s from that change.
        clock = clock.observe(0.14f, KozmosProgressPositionMode.Live, KozmosProgressMotion.Directional, t0 + 1_000)
        assertTrue(clock.isMoving(t0 + 2_190))
        assertFalse(clock.isMoving(t0 + 2_210))
        // The same position again is no move.
        assertFalse(KozmosRouteWalkClock(0.1f).observe(0.1f, KozmosProgressPositionMode.Live, KozmosProgressMotion.Directional, t0).isMoving(t0 + 100))
    }

    @Test fun itNeverWalksWhenPausedStaticOrWithoutAPosition() {
        for (clock in listOf(walking(motion = KozmosProgressMotion.None), walking(mode = KozmosProgressPositionMode.Static), walking(from = null), walking(to = null))) {
            assertFalse(clock.isMoving(t0 + 100))
            for (step in 0 until 8) assertSame(KozmosNavigationGlyphs.WalkCycle3, clock.glyph(KozmosRouteTraveller.Walking, true, t0 + step * 110L))
        }
    }

    @Test fun reducedMotionShowsFrame3Still() {
        val clock = walking()
        for (step in 0 until 8) assertSame(KozmosNavigationGlyphs.WalkCycle3, clock.glyph(KozmosRouteTraveller.Walking, animationsOn = false, now = t0 + step * 110L))
    }

    // Drawn. Paparazzi scales its frame, so each check maps the rail's own
    // coordinates, in dp, onto the frame first.

    private class Drawn(val pixels: DrawnPixels, val left: Float, val top: Float, val perDp: Float) {
        fun x(dp: Float) = (left + dp * perDp).toInt()
        fun y(dp: Float) = (top + dp * perDp).toInt()
        fun box(fromX: Float, fromY: Float, toX: Float, toY: Float, colour: Int, tolerance: Int = 2): Rect? {
            var l = Int.MAX_VALUE; var t = Int.MAX_VALUE; var r = -1; var b = -1
            for (y in y(fromY) until y(toY)) for (x in x(fromX) until x(toX)) {
                if (DrawnPixels.matches(pixels.argb(x, y), colour, tolerance)) { l = minOf(l, x); t = minOf(t, y); r = maxOf(r, x); b = maxOf(b, y) }
            }
            return if (r < 0) null else Rect((l - left) / perDp, (t - top) / perDp, (r + 1 - left) / perDp, (b + 1 - top) / perDp)
        }
        /**
         * How far two drawings of a region, in dp, differ: the mean difference
         * per channel, at the best of the frame's pixel and its neighbours.
         * Paparazzi scales its frame, so the same drawing placed a pixel
         * apart differs at every edge; a different figure differs throughout.
         */
        fun difference(other: Drawn, fromX: Float, fromY: Float, toX: Float, toY: Float): Double {
            var best = Double.MAX_VALUE
            for (dy in -1..1) for (dx in -1..1) {
                var sum = 0L; var count = 0
                for (j in 0 until y(toY) - y(fromY)) for (i in 0 until x(toX) - x(fromX)) {
                    val a = pixels.argb(x(fromX) + i, y(fromY) + j)
                    val b = other.pixels.argb(other.x(fromX) + i + dx, other.y(fromY) + j + dy)
                    for (shift in listOf(16, 8, 0)) sum += kotlin.math.abs((a shr shift and 0xFF) - (b shr shift and 0xFF))
                    count += 3
                }
                best = minOf(best, sum.toDouble() / count)
            }
            return best
        }
    }

    private fun draw(direction: LayoutDirection = LayoutDirection.Ltr, backdrop: Color = Color.White, content: @Composable (Modifier) -> Unit): Drawn {
        var bounds = Rect.Zero
        var rootWidth = 0
        val pixels = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalLayoutDirection provides direction, LocalKozmosUseDarkTokens provides false) {
                KozmosMaterialTheme {
                    val view = LocalView.current
                    Box(Modifier.fillMaxSize().background(backdrop)) {
                        content(Modifier.width(300.dp).onGloballyPositioned { bounds = it.boundsInRoot(); rootWidth = view.width })
                    }
                }
            }
        }
        val cameraScale = pixels.width.toFloat() / rootWidth
        return Drawn(pixels, bounds.left * cameraScale, bounds.top * cameraScale, bounds.width * cameraScale / 300f)
    }

    private fun rail(progress: Float?, waypoints: List<KozmosRouteProgressWaypoint> = emptyList(), leg: KozmosProgressRange,
                     mode: KozmosProgressPositionMode = KozmosProgressPositionMode.Live, traveller: KozmosRouteTraveller = KozmosRouteTraveller.Walking,
                     direction: LayoutDirection = LayoutDirection.Ltr, backdrop: Color = Color.White) = draw(direction, backdrop) { modifier ->
        KozmosRouteProgressRail(progress, KozmosDirectionKind.Walking, "Journey", modifier, waypoints = waypoints, activeLeg = leg,
            positionMode = mode, traveller = traveller)
    }

    /** The rail's axis runs from 14 to 286 in a 300 rail, at 24 in its 48. */
    private fun along(position: Float, direction: LayoutDirection = LayoutDirection.Ltr) =
        14 + 272 * (if (direction == LayoutDirection.Rtl) 1 - position else position)

    /**
     * A static rail has no position: the waypoint before its leg is passed,
     * and is drawn neither as a symbol nor as a point.
     */
    @Test fun aStaticRailDrawsNoWaypointBeforeItsLeg() {
        val ring = KozmosColors.primitivesColorsBackground400.toArgb()
        val point = KozmosColors.primitivesColorsBackground500.toArgb()
        val drawn = rail(null, listOf(escalator, lift), KozmosProgressRange(0.4f, 1f), mode = KozmosProgressPositionMode.Static)
        assertNull("the passed waypoint's symbol", drawn.box(along(0.3f) - 16, 0f, along(0.3f) + 16, 48f, ring, 10))
        assertNull("the passed waypoint's point", drawn.box(along(0.3f) - 16, 0f, along(0.3f) + 16, 48f, point, 10))
        val symbol = assertNotNullAndGet("the next waypoint's symbol", drawn.box(along(0.6f) - 16, 0f, along(0.6f) + 16, 48f, ring, 10))
        assertEquals(24f, symbol.width, 1.5f)
    }

    @Test fun theBarIsFourTallCentredInTheRail() {
        val drawn = rail(null, leg = KozmosProgressRange(0f, 0.4f), mode = KozmosProgressPositionMode.Static)
        val bar = assertNotNullAndGet("no bar drawn", drawn.box(40f, 0f, 60f, 48f, KozmosColors.primitivesColorsTheme600.toArgb()))
        assertEquals(4f, bar.height, 1f)
        assertEquals(24f, bar.center.y, 0.75f)
    }

    @Test fun theNextWaypointIsASymbolAndTheRestArePoints() {
        val ring = KozmosColors.primitivesColorsBackground400.toArgb()
        val point = KozmosColors.primitivesColorsBackground500.toArgb()
        val drawn = rail(0.1f, route, KozmosProgressRange(0f, 0.3f))
        val symbol = assertNotNullAndGet("no symbol drawn", drawn.box(along(0.3f) - 16, 0f, along(0.3f) + 16, 48f, ring, 10))
        assertEquals(24f, symbol.width, 1.5f)
        assertEquals(24f, symbol.center.y, 1f)
        for (position in listOf(0.6f, 0.8f)) {
            // A symbol's ring would span 24; a point's edge may blend to its colour.
            assertTrue("a point at $position, not a symbol", (drawn.box(along(position) - 16, 0f, along(position) + 16, 48f, ring, 10)?.width ?: 0f) < 12f)
            val dot = assertNotNullAndGet("no point at $position", drawn.box(along(position) - 16, 0f, along(position) + 16, 48f, point, 10))
            assertEquals(6f, dot.width, 1.5f)
            assertEquals(6f, dot.height, 1.5f)
            assertEquals(24f, dot.center.y, 1f)
        }
    }

    @Test fun theMarkerIsDrawnOverTheWaypointItStandsOn() {
        val disc = KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb()
        val surface = KozmosColors.primitivesColorsBackground0.toArgb()
        val drawn = rail(0.25f, listOf(KozmosRouteProgressWaypoint("escalator", 0.25f, KozmosDirectionKind.EscalatorUp, "Escalator")),
            KozmosProgressRange(0f, 0.5f), backdrop = Color(0xFF808080))
        val marker = assertNotNullAndGet("no marker drawn", drawn.box(0f, 0f, 300f, 48f, disc, 3))
        assertEquals(28f, marker.width, 1.5f)
        assertEquals(28f, marker.height, 1.5f)
        assertEquals(along(0.25f), marker.center.x, 1f)
        assertEquals(24f, marker.center.y, 1f)
        // The waypoint's 24 disc lies under the marker: where its ring would
        // be, round it, the marker's disc is drawn.
        for ((dx, dy) in listOf(-11.5f to 0f, 11.5f to 0f, 0f to -11.5f, 0f to 11.5f)) {
            val x = along(0.25f) + dx; val y = 24f + dy
            assertTrue("the waypoint shows at $dx, $dy", DrawnPixels.matches(drawn.pixels.argb(drawn.x(x), drawn.y(y)), disc, 3))
        }
        // The 2 ring of the surface, on the bar and off it.
        for ((x, y) in listOf(along(0.25f) - 15 to 24f, along(0.25f) to 9f)) {
            assertTrue("no ring at $x, $y", DrawnPixels.matches(drawn.pixels.argb(drawn.x(x), drawn.y(y)), surface, 3))
        }
    }

    /**
     * The marker's figure drawn apart from the rail, at the same place: in
     * the same direction, so Paparazzi scales both from the same pixels.
     */
    private fun figure(glyph: ImageVector, mirrored: Boolean, direction: LayoutDirection = LayoutDirection.Ltr) =
        draw(direction, Color(0xFF808080)) { modifier ->
        Box(modifier.height(48.dp)) {
            Box(Modifier.offset(x = 136.dp, y = 10.dp).size(28.dp)
                .background(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, CircleShape), contentAlignment = Alignment.Center) {
                Icon(glyph, contentDescription = null, tint = KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle,
                    modifier = Modifier.size(20.dp).graphicsLayer { scaleX = if (mirrored) -1f else 1f })
            }
        }
    }

    // The figure's 20 square, inside the disc, for a marker at 0.5.
    private fun Drawn.figureDifference(other: Drawn) = difference(other, 140f, 14f, 160f, 34f)

    @Test fun theMarkerShowsWalkCycle3AtRestAndTheWheelchairInStepFree() {
        val leg = KozmosProgressRange(0f, 1f)
        val grey = Color(0xFF808080)
        val walker = rail(0.5f, leg = leg, backdrop = grey)
        val still = figure(KozmosNavigationGlyphs.WalkCycle3, false)
        assertTrue("frame 3 at rest", walker.figureDifference(still) < 2)
        assertTrue("not frame 1", walker.figureDifference(figure(KozmosNavigationGlyphs.WalkCycle1, false)) > 8)
        val wheelchair = rail(0.5f, leg = leg, traveller = KozmosRouteTraveller.Wheelchair, backdrop = grey)
        assertTrue(wheelchair.figureDifference(figure(KozmosNavigationGlyphs.WheelchairAccessible, false)) < 2)
        assertTrue(wheelchair.figureDifference(still) > 8)
    }

    @Test fun theFigureFacesTheWayTheRouteRunsInRightToLeft() {
        val leg = KozmosProgressRange(0f, 1f)
        for (traveller in KozmosRouteTraveller.values()) {
            val glyph = if (traveller == KozmosRouteTraveller.Walking) KozmosNavigationGlyphs.WalkCycle3 else KozmosNavigationGlyphs.WheelchairAccessible
            val drawn = rail(0.5f, leg = leg, traveller = traveller, direction = LayoutDirection.Rtl, backdrop = Color(0xFF808080))
            assertTrue("$traveller mirrored", drawn.figureDifference(figure(glyph, true, LayoutDirection.Rtl)) < 2)
            assertTrue("$traveller not as left to right", drawn.figureDifference(figure(glyph, false, LayoutDirection.Rtl)) > 8)
        }
    }

    /**
     * The route form is placed by its own measure: under BoxWithConstraints,
     * a parent asking its intrinsic size threw, as SubcomposeLayout does.
     */
    @Test fun aParentAskingItsIntrinsicSizeStillGetsTheRail() {
        val drawn = draw { modifier ->
            Column(modifier.width(IntrinsicSize.Max)) {
                Box(Modifier.width(300.dp).height(1.dp))
                KozmosRouteProgressRail(0.5f, KozmosDirectionKind.Walking, "Journey", activeLeg = KozmosProgressRange(0f, 1f))
            }
        }
        val marker = assertNotNullAndGet("no marker drawn", drawn.box(0f, 0f, 300f, 48f, KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb(), 3))
        assertEquals(150f, marker.center.x, 1.5f)
        assertEquals(25f, marker.center.y, 1.5f)
    }

    private fun <T : Any> assertNotNullAndGet(message: String, value: T?): T {
        assertNotNull(message, value)
        return value!!
    }
}
