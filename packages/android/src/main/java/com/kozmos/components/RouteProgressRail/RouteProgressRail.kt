package com.kozmos.components.routeprogressrail

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.animation.core.withInfiniteAnimationFrameNanos
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.progressSemantics
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import com.kozmos.components.surface.KozmosInk
import com.kozmos.utils.KozmosNavigationGlyphs
import kotlin.math.roundToInt
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.components.directionstep.icon
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.components.progress.KozmosProgressRange
import com.kozmos.components.progress.KozmosProgressTrack
import com.kozmos.components.progress.KozmosProgressTrackAppearance
import com.kozmos.components.progress.KozmosProgressPositionMode
import com.kozmos.components.progress.KozmosProgressMotion

/** A host-owned transition positioned on the same basis as route progress. */
data class KozmosRouteProgressWaypoint(val id: String, val position: Float, val type: KozmosDirectionKind, val label: String)

/**
 * Who the route form's marker shows (decision 237): the walking figure, whose
 * walk cycle turns only while the position moves and `motion` is
 * [KozmosProgressMotion.Directional], or, on a step-free route, the wheelchair
 * (the Accessible Icon), which stays still. With [KozmosProgressMotion.None],
 * the default, the walker stands on frame 3 as the track's flow stands still.
 * React's `traveller`.
 */
enum class KozmosRouteTraveller { Walking, Wheelchair }

/**
 * When the route form's walking figure walks, and which of its frames it
 * shows (decision 237). It walks while the position keeps changing, and for a
 * moment after, so steps between fixes read as one walk; a static or paused
 * rail, or no position, stands still. Any change that is not a move (pausing,
 * going static) stops the walk, and it walks again only on the next move, as
 * React's rail does. The cycle starts from frame 3, the one it rests on, so a
 * walk begins without a jump. Times are in milliseconds.
 */
internal data class KozmosRouteWalkClock(val position: Float?, val since: Long? = null, val lastChange: Long? = null) {
    /**
     * Told every change of the position, [positionMode] or [motion]: a change
     * with the position where it was is not a move, and stops the walk.
     */
    fun observe(position: Float?, positionMode: KozmosProgressPositionMode, motion: KozmosProgressMotion, now: Long): KozmosRouteWalkClock {
        if (position == this.position || this.position == null || position == null || positionMode != KozmosProgressPositionMode.Live || motion == KozmosProgressMotion.None)
            return KozmosRouteWalkClock(position)
        return KozmosRouteWalkClock(position, if (isMoving(now)) since else now, now)
    }

    fun isMoving(now: Long): Boolean = lastChange != null && now - lastChange < LINGER

    /**
     * The generated glyph the marker draws now: the wheelchair, always still,
     * or the walk cycle's frame, frame 3 when not walking or with the
     * system's animations off.
     */
    fun glyph(traveller: KozmosRouteTraveller, animationsOn: Boolean, now: Long): ImageVector =
        if (traveller == KozmosRouteTraveller.Wheelchair) KozmosNavigationGlyphs.WheelchairAccessible else walkFrame(frame(animationsOn, now))

    /** The walk cycle's frame now, 1 to 8: frame 3 when not walking or with animations off. */
    fun frame(animationsOn: Boolean, now: Long): Int {
        val start = since
        return if (animationsOn && isMoving(now) && start != null)
            (REST_FRAME - 1 + ((now - start).coerceAtLeast(0) / FRAME_MILLIS).toInt()) % FRAMES + 1 else REST_FRAME
    }

    companion object {
        const val FRAMES = 8
        const val FRAME_MILLIS = 110L
        const val LINGER = 1_200L
        /** Frame 3, mid-stride: frame 1, legs together, reads as a sliver at 20. */
        const val REST_FRAME = 3
        /** Frame [frame], 1 to 8, of the walk cycle. */
        fun walkFrame(frame: Int): ImageVector = walkCycle[frame - 1]
        private val walkCycle by lazy {
            listOf(KozmosNavigationGlyphs.WalkCycle1, KozmosNavigationGlyphs.WalkCycle2, KozmosNavigationGlyphs.WalkCycle3,
                KozmosNavigationGlyphs.WalkCycle4, KozmosNavigationGlyphs.WalkCycle5, KozmosNavigationGlyphs.WalkCycle6,
                KozmosNavigationGlyphs.WalkCycle7, KozmosNavigationGlyphs.WalkCycle8)
        }
    }
}

/** The rail's geometry: the end dots, the travelling disc, the track. */
object KozmosRouteProgressRailGeometry {
    val dot = 10.dp
    val disc = 34.dp
    val track = KozmosDimensions.primitivesLayoutSpacing75

    fun clamp(progress: Float): Float = if (progress.isFinite()) progress.coerceIn(0f, 1f) else 0f

    fun validWaypoints(points: List<KozmosRouteProgressWaypoint>): List<KozmosRouteProgressWaypoint> {
        val counts = points.groupingBy { it.id }.eachCount()
        return points.filter { it.id.isNotBlank() && it.label.isNotBlank() && counts[it.id] == 1 &&
            it.position.isFinite() && it.position in 0f..1f }.sortedBy { it.position }
    }

    fun visibleWaypoints(points: List<KozmosRouteProgressWaypoint>, width: Dp, progress: Float?): List<KozmosRouteProgressWaypoint> {
        if (width < 54.dp) return emptyList()
        val travel = width.value - 54
        var last = Float.NEGATIVE_INFINITY
        return validWaypoints(points).filter { point ->
            val x = 27 + travel * point.position
            if ((progress != null && kotlin.math.abs(27 + travel * progress - x) < 33) || x - last < 28) false
            else { last = x; true }
        }
    }

    /** The route form's waypoints before decision 237, which it no longer draws: see [railWaypoints]. */
    // No ReplaceWith: railWaypoints takes the position, not the leg's end,
    // and splits the next waypoint from the rest, so no rewrite is exact.
    @Deprecated(
        "Unused since decision 237; the route form draws railWaypoints(points, progress, activeWaypointId, passedThrough)"
    )
    fun visibleRouteWaypoints(points: List<KozmosRouteProgressWaypoint>, width: Dp, activeEnd: Float?, activeWaypointId: String? = null): List<KozmosRouteProgressWaypoint> {
        if (width < 24.dp) return emptyList()
        val selected = mutableListOf<KozmosRouteProgressWaypoint>()
        validWaypoints(points).sortedBy { if (it.position != activeEnd) 2 else if (it.id == activeWaypointId) 0 else 1 }.forEach { point ->
            if (selected.all { kotlin.math.abs(it.position - point.position) * (width.value - 24).coerceAtLeast(0f) >= 28 }) selected.add(point)
        }
        return selected.sortedBy { it.position }
    }

    /**
     * What the route form draws of its waypoints (decision 237): the next one
     * with its symbol, the rest ahead as points, none it has passed. The next
     * is the host's active waypoint when it names one still ahead, otherwise
     * the first ahead; a waypoint the position is at is still ahead, and the
     * marker draws over it. The bar's ends are plain dots, so a waypoint at
     * the start or the end is never drawn there. With no position (no
     * progress, a static rail, or progress outside the leg), a waypoint at or
     * before [passedThrough], the active leg's start, is passed; with no
     * position and no leg, every waypoint is ahead. Every valid label stays in
     * the rail's description whatever is drawn. React's
     * `railWaypoints(points, progress, activeWaypointId, passedThrough)`.
     */
    fun railWaypoints(points: List<KozmosRouteProgressWaypoint>, progress: Float?, activeWaypointId: String? = null, passedThrough: Float? = null): Pair<KozmosRouteProgressWaypoint?, List<KozmosRouteProgressWaypoint>> {
        val ahead = validWaypoints(points).filter {
            it.position > 0f && it.position < 1f && when {
                progress != null -> it.position >= progress
                passedThrough != null -> it.position > passedThrough
                else -> true
            }
        }
        val next = ahead.firstOrNull { it.id == activeWaypointId } ?: ahead.firstOrNull()
        return next to ahead.filter { it !== next }
    }

    /**
     * Where the disc's leading edge sits for a progress, in a rail `width`
     * wide: from just after the start dot to just before the end dot.
     */
    fun discLeading(progress: Float, width: Dp): Dp {
        val inset = minOf(dot, width.coerceAtLeast(0.dp) * 0.2f)
        val diameter = minOf(disc, width.coerceAtLeast(0.dp) * 0.6f)
        val travel = (width - inset * 2 - diameter).coerceAtLeast(0.dp)
        return inset + travel * clamp(progress)
    }
}

/**
 * How far along the route the visitor is, as a rail: a dot where it starts,
 * a disc carrying the current manoeuvre's arrow that travels the track, a
 * dot where it ends. TalkBack hears the label and the progress.
 */
@Composable
fun KozmosRouteProgressRail(
    progress: Float,
    type: KozmosDirectionKind,
    label: String,
    modifier: Modifier = Modifier
) = KozmosRouteProgressRail(progress, type, label, modifier, valueText = null)

/**
 * Null progress is unavailable, not zero; the host supplies its localized
 * description. Given an [activeLeg], it is the route form instead (decision
 * 237): a 4dp bar with the next waypoint's symbol, the rest ahead as points,
 * and the [traveller] as a marker over them.
 *
 * @param activeWaypointId The waypoint the route form draws as the next, with
 *   its symbol, while it is ahead of the position, wherever it is on the
 *   route; once passed, the first waypoint ahead is next.
 * @param motion [KozmosProgressMotion.Directional] moves the track's flow and
 *   lets the walking figure's cycle turn while the position moves;
 *   [KozmosProgressMotion.None], the default, stills both: the walker stands
 *   on frame 3. The system's animations off stills both.
 * @param traveller Who the marker shows: [KozmosRouteTraveller.Walking], whose
 *   cycle turns only while the position moves and [motion] is
 *   [KozmosProgressMotion.Directional], or [KozmosRouteTraveller.Wheelchair],
 *   always still.
 */
@Composable
fun KozmosRouteProgressRail(
    progress: Float?,
    type: KozmosDirectionKind,
    label: String,
    modifier: Modifier = Modifier,
    valueText: String? = null,
    waypoints: List<KozmosRouteProgressWaypoint> = emptyList(),
    showCompletedTrack: Boolean = false,
    activeLeg: KozmosProgressRange? = null,
    appearance: KozmosProgressTrackAppearance = KozmosProgressTrackAppearance.Theme,
    activeWaypointId: String? = null,
    positionMode: KozmosProgressPositionMode = KozmosProgressPositionMode.Live,
    motion: KozmosProgressMotion = KozmosProgressMotion.None,
    traveller: KozmosRouteTraveller = KozmosRouteTraveller.Walking
) {
    val clamped = KozmosRouteProgressRailGeometry.clamp(progress ?: 0f)
    val position = if (activeLeg != null) { if (positionMode == KozmosProgressPositionMode.Static) null else activeLeg.position(progress) } else if (progress == null) null else clamped
    val rail = modifier
        .fillMaxWidth()
        .height(if (activeLeg != null) 48.dp else KozmosRouteProgressRailGeometry.disc)
        .then(if (activeLeg != null && positionMode == KozmosProgressPositionMode.Static) Modifier else if (position == null) Modifier.progressSemantics() else Modifier.progressSemantics(position))
        .semantics {
            contentDescription = (listOf(label) + KozmosRouteProgressRailGeometry.validWaypoints(waypoints).map { it.label }).joinToString("; ")
            if (valueText != null) stateDescription = valueText
        }
    // The route form places its parts along the rail by its own measure, not
    // by BoxWithConstraints, so a parent asking its intrinsic size gets one.
    if (activeLeg != null) {
        Box(rail) {
            KozmosRouteTrack(activeLeg, position, appearance, waypoints, activeWaypointId, positionMode, motion, traveller)
        }
        return
    }
    BoxWithConstraints(rail) {
        val dot = minOf(KozmosRouteProgressRailGeometry.dot, maxWidth.coerceAtLeast(0.dp) * 0.2f)
        val disc = minOf(KozmosRouteProgressRailGeometry.disc, maxWidth.coerceAtLeast(0.dp) * 0.6f)
        Box(
            modifier = Modifier
                .align(Alignment.CenterStart)
                .padding(horizontal = dot)
                .fillMaxWidth()
                .height(KozmosRouteProgressRailGeometry.track)
                // Background/100, as the web's and Figma's: it was background/300.
                .background(KozmosThemeTokens.primitivesColorsBackground100, CircleShape)
        )
        if (showCompletedTrack && progress != null && clamped > 0f) Box(
            Modifier.align(Alignment.CenterStart).offset(x = dot)
                .width(disc / 2 + (maxWidth - dot * 2 - disc).coerceAtLeast(0.dp) * clamped)
                .height(KozmosRouteProgressRailGeometry.track)
                // The travelled part is a line, as Progress is: theme/600,
                // as React and Figma draw it (decision 59).
                .background(KozmosThemeTokens.primitivesColorsTheme600, CircleShape)
        )
        Box(
            modifier = Modifier
                .align(Alignment.CenterStart)
                .size(dot)
                .background(if (progress == null) KozmosThemeTokens.primitivesColorsBackground100 else KozmosThemeTokens.primitivesColorsTheme600, CircleShape)
        )
        Box(
            modifier = Modifier
                .align(Alignment.CenterEnd)
                .size(dot)
                .background(KozmosThemeTokens.primitivesColorsBackground100, CircleShape)
        )
        KozmosRouteProgressRailGeometry.visibleWaypoints(waypoints, maxWidth, if (progress == null) null else clamped).forEach { point ->
            Box(Modifier.align(Alignment.CenterStart).offset(x = 15.dp + (maxWidth - 54.dp).coerceAtLeast(0.dp) * point.position)
                .size(24.dp).background(KozmosThemeTokens.primitivesColorsBackground100, CircleShape)
                .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, CircleShape), contentAlignment = Alignment.Center) {
                Icon(point.type.icon(), contentDescription = null, tint = KozmosInk.Default, modifier = Modifier.size(16.dp))
            }
        }
        if (progress != null) Box(
            modifier = Modifier
                .align(Alignment.CenterStart)
                .offset(x = KozmosRouteProgressRailGeometry.discLeading(clamped, maxWidth))
                .size(disc)
                .background(KozmosThemeTokens.primitivesColorsTheme600, CircleShape),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = type.icon(),
                contentDescription = null,
                tint = KozmosThemeTokens.primitivesColorsForeground1000,
                // 16, as the web's and Figma's; a rail too narrow for its
                // disc keeps the two in step.
                modifier = Modifier.size(minOf(16.dp, disc * (16f / 34f)))
            )
        }
    }
}

/**
 * SDK placement only: Core owns the track. Decision 237 (3 Dec 2026): a 4 bar
 * centred in the rail's 48, every landmark on the bar itself: a plain dot at
 * each end, the next waypoint as its symbol in a 24 disc, the rest ahead as 6
 * points, none passed, and the visitor as a 28 theme disc drawn over all of
 * them. Drawn in that order, so each is over the one before.
 */
@Composable
private fun BoxScope.KozmosRouteTrack(
    activeLeg: KozmosProgressRange,
    position: Float?,
    appearance: KozmosProgressTrackAppearance,
    waypoints: List<KozmosRouteProgressWaypoint>,
    activeWaypointId: String?,
    positionMode: KozmosProgressPositionMode,
    motion: KozmosProgressMotion,
    traveller: KozmosRouteTraveller
) {
    val (next, rest) = KozmosRouteProgressRailGeometry.railWaypoints(waypoints, position, activeWaypointId,
        passedThrough = if (activeLeg.isValid) activeLeg.start else null)
    Box(Modifier.matchParentSize().clearAndSetSemantics { }) {
        KozmosProgressTrack(activeLeg, position, Modifier.align(Alignment.CenterStart).padding(horizontal = RouteInset),
            appearance, positionMode, motion, thickness = KozmosDimensions.primitivesLayoutSpacing50)
        listOf(0f, 1f).forEach { end ->
            Box(Modifier.align(Alignment.CenterStart).alongRoute(end).size(10.dp)
                .background(KozmosThemeTokens.primitivesColorsBackground500, CircleShape))
        }
        rest.forEach { point ->
            Box(Modifier.align(Alignment.CenterStart).alongRoute(point.position).size(6.dp)
                .background(KozmosThemeTokens.primitivesColorsBackground500, CircleShape))
        }
        if (next != null) Box(Modifier.align(Alignment.CenterStart).alongRoute(next.position).size(24.dp)
            .background(KozmosThemeTokens.primitivesColorsBackground0, CircleShape)
            .border(1.dp, KozmosThemeTokens.primitivesColorsBackground400, CircleShape), contentAlignment = Alignment.Center) {
            Icon(next.type.icon(), contentDescription = null, tint = KozmosThemeTokens.primitivesColorsForeground100, modifier = Modifier.size(16.dp))
        }
        KozmosRouteTravellerMarker(position, positionMode, motion, traveller, Modifier.align(Alignment.CenterStart))
    }
}

/** Where the route's axis starts and ends inside the rail: 14 from each side. */
private val RouteInset = 14.dp

/**
 * Centres a part on the route's axis at [position], from the inline start: the
 * axis runs from 14 to 14 short of the end, and right to left it runs from the
 * right, as `placeRelative` places it. The part takes the rail's width, so it
 * is placed by the rail's measure and not by BoxWithConstraints.
 */
private fun Modifier.alongRoute(position: Float): Modifier = layout { measurable, constraints ->
    val placeable = measurable.measure(constraints.copy(minWidth = 0, minHeight = 0))
    val width = if (constraints.hasBoundedWidth) constraints.maxWidth else placeable.width
    val inset = minOf(RouteInset.roundToPx(), width / 2)
    val x = inset + (width - inset * 2) * position - placeable.width / 2f
    layout(width, placeable.height) { placeable.placeRelative(x.roundToInt(), 0) }
}

/**
 * The visitor on the route rail: the walking figure or the wheelchair, 20 in
 * a 28 disc, with a 2 ring of the surface round it. The disc is the themed
 * primary button's fill under its foreground, white in both themes (decision
 * 59). The figure faces the way the route runs: right, or left right to left.
 */
@Composable
private fun KozmosRouteTravellerMarker(
    position: Float?,
    positionMode: KozmosProgressPositionMode,
    motion: KozmosProgressMotion,
    traveller: KozmosRouteTraveller,
    modifier: Modifier
) {
    val frame = rememberKozmosRouteWalkFrame(position, positionMode, motion, traveller, rememberKozmosAnimationsOn())
    if (position == null) return
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    Box(modifier.alongRoute(position).size(32.dp)
        .background(KozmosThemeTokens.primitivesColorsBackground0, CircleShape)
        .padding(2.dp)
        .background(KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle, CircleShape),
        contentAlignment = Alignment.Center) {
        Icon(if (traveller == KozmosRouteTraveller.Wheelchair) KozmosNavigationGlyphs.WheelchairAccessible else KozmosRouteWalkClock.walkFrame(frame), contentDescription = null,
            tint = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle,
            modifier = Modifier.size(20.dp).graphicsLayer { scaleX = if (rtl) -1f else 1f })
    }
}

/**
 * The walk cycle's frame the route form's marker draws now, 1 to 8: frame 3
 * at rest. Internal, so a test can watch the walk switch itself.
 */
@Composable
internal fun rememberKozmosRouteWalkFrame(
    position: Float?,
    positionMode: KozmosProgressPositionMode,
    motion: KozmosProgressMotion,
    traveller: KozmosRouteTraveller,
    animationsOn: Boolean
): Int {
    // The clock lives while the rail does, so a position that comes and goes
    // starts a new walk only from a known one.
    var clock by remember { mutableStateOf(KozmosRouteWalkClock(position)) }
    // Every change of the three: one of mode or motion alone is not a move,
    // and stops the walk until the next.
    LaunchedEffect(position, positionMode, motion) {
        val now = withFrameMillis { it }
        clock = clock.observe(position, positionMode, motion, now)
    }
    val walking = traveller == KozmosRouteTraveller.Walking && animationsOn &&
        positionMode == KozmosProgressPositionMode.Live && motion != KozmosProgressMotion.None
    // The frame, not the frame time, is what composition reads: it changes
    // every 110 ms, so the marker recomposes about nine times a second, not
    // on every display frame.
    val frame = remember { mutableIntStateOf(KozmosRouteWalkClock.REST_FRAME) }
    LaunchedEffect(clock, walking) {
        frame.intValue = KozmosRouteWalkClock.REST_FRAME
        // An infinite animation, as Compose's UI tests know one, and only
        // while the walk lasts: 1.2 s after the last change it rests.
        if (walking) do {
            val now = withInfiniteAnimationFrameNanos { it / 1_000_000 }
            frame.intValue = clock.frame(true, now)
        } while (clock.isMoving(now))
    }
    return if (walking) frame.intValue else KozmosRouteWalkClock.REST_FRAME
}
