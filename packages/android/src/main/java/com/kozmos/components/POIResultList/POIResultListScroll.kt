package com.kozmos.components.poiresultlist

import androidx.compose.animation.core.animate
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollDispatcher
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.findRootCoordinates
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import com.kozmos.components.adaptivemapshell.KozmosPanelRoom
import com.kozmos.components.motion.KozmosTransitions
import com.kozmos.components.poiresultgroup.KozmosPOIResultGroupScroll
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

/** A group's member that is the one selected, and what its group scrolls it by. */
internal class KozmosPOIResultGroupPlace(val poiId: String, val index: Int, val count: Int, val scroll: KozmosPOIResultGroupScroll)

/** The list a group is in, where that list brings its selected result into view: the group leaves its own to it. */
internal val LocalKozmosPOIResultListScroll = staticCompositionLocalOf<KozmosPOIResultListScroll?> { null }

/**
 * How a list brings its selected result into view, as React's `revealWithin`:
 * in the nearest thing round it that scrolls, by the least distance, and
 * nothing further out moves. It waits for a finger to leave the list, and for
 * a scroll that is under way, and a finger that comes down ends it.
 *
 * Compose does not say what a part is scrolled in, so that is found by who is
 * laid out taller than what holds it, and moved through nested scrolling, as
 * [KozmosPOIResultGroupScroll] does.
 */
@Stable
internal class KozmosPOIResultListScroll {
    private val dispatcher = NestedScrollDispatcher()
    var panel: KozmosPanelRoom? = null
    var panelEnd: () -> Int = { 0 }

    /** Left beside a result brought into view, in pixels: the gap between two. */
    var gap = 0f

    /** The selected result, or a member of a group, where it was last laid out. */
    private var card: LayoutCoordinates? = null

    /** Its place in the group that holds it. Another result's is passed over by its id. */
    var member: KozmosPOIResultGroupPlace? = null

    private var pressed by mutableStateOf(false)

    /** On the list's own box: a way to ask what scrolls it to move, and word of a finger on it. It takes nothing from either. */
    val listening: Modifier = Modifier
        .nestedScroll(object : NestedScrollConnection {}, dispatcher)
        .pointerInput(this) {
            awaitPointerEventScope {
                while (true) pressed = awaitPointerEvent(PointerEventPass.Initial).changes.any { it.pressed }
            }
        }

    /** On the selected result. */
    val chosen: Modifier = Modifier.onGloballyPositioned { card = it }

    /** Brings [poiId]'s result into view. */
    suspend fun reveal(poiId: String, animated: Boolean) {
        // Once it is drawn selected, with the actions that makes room for.
        repeat(2) { withFrameNanos { } }
        val place = member?.takeIf { it.poiId == poiId }
        val group = place?.scroll
        if (group != null) snapshotFlow { group.moves }.first { !it }
        still(group)
        when {
            // Folded away, its group is brought in.
            group != null && !group.draws(place.index, place.count) -> move(animated, gap) { group.box }
            // One that scrolls inside itself shows its member, and the list the whole of it.
            group != null && group.scrolls -> coroutineScope {
                launch { group.revealInside(place.index, animated) }
                move(animated, 0f) { group.box }
            }
            else -> move(animated, gap) { card }
        }
    }

    /** Waits until no finger is on the list and it has stood still for two frames. */
    private suspend fun still(group: KozmosPOIResultGroupScroll?) {
        var last = Float.NaN
        var quiet = 0
        while (quiet < 2) {
            snapshotFlow { pressed }.first { !it }
            withFrameNanos { }
            val now = (group?.box ?: card)?.takeIf { it.isAttached }?.positionInRoot()?.y ?: return
            quiet = if (now == last && !pressed && group?.scrolling != true) quiet + 1 else 0
            last = now
        }
    }

    /** Moves what scrolls [target] until it is in view, [beside] dp clear of the edge, or a finger comes down. */
    private suspend fun move(animated: Boolean, beside: Float, target: () -> LayoutCoordinates?) {
        val start = target()?.takeIf { it.isAttached } ?: return
        val scroller = scrollerOf(start) ?: return
        val by = distance(scroller, start, beside)
        if (abs(by) < 1f) return
        if (!animated) {
            scrollBy(by)
            return
        }
        fun place() = target()?.takeIf { it.isAttached && scroller.isAttached }?.let { scroller.localPositionOf(it, Offset.Zero).y }
        val end = (place() ?: return) - by
        var eased = 0f
        // Where this left it: anywhere else, a finger or the product has moved it.
        var mine: Float? = null
        var held = false
        animate(0f, 1f, animationSpec = KozmosTransitions.standard()) { value, _ ->
            if (held || value <= eased) return@animate
            val now = place() ?: return@animate
            held = pressed || mine?.let { abs(now - it) > 1.5f } == true
            if (held) return@animate
            mine = now + scrollBy((now - end) * (value - eased) / (1f - eased))
            eased = value
        }
    }

    /**
     * The least distance down that brings [target] into view. One taller than
     * the view comes in by its top, where its name is. What stands [beside] it
     * is asked for only where there is something there to scroll to.
     */
    private fun distance(scroller: LayoutCoordinates, target: LayoutCoordinates, beside: Float): Float {
        val view = viewOf(scroller)
        val y = scroller.localPositionOf(target, Offset.Zero).y
        val end = y + target.size.height
        val held = held(scroller, target)
        val toTop = y - view.start - min(beside, max(0f, y - held.start))
        return when {
            y < view.start -> toTop
            end > view.endInclusive -> min(end - view.endInclusive + min(beside, max(0f, held.endInclusive - end)), toTop)
            else -> 0f
        }
    }

    /** What the scroller holds [target] in, from its top to its end: all of a column, a lazy list's one item. */
    private fun held(scroller: LayoutCoordinates, target: LayoutCoordinates): ClosedFloatingPointRange<Float> {
        var child = target
        while (true) {
            val above = child.parentCoordinates ?: break
            if (above === scroller) break
            child = above
        }
        val y = scroller.localPositionOf(child, Offset.Zero).y
        return y..y + child.size.height
    }

    /** How much of the scroller shows, from its own top. */
    private fun viewOf(scroller: LayoutCoordinates): ClosedFloatingPointRange<Float> {
        val panel = panel
        val content = panel?.content?.takeIf { it.isAttached }
        if (panel != null && content != null) return 0f..max(0, panel.shows.value - panel.beside(content, scroller) - panelEnd()).toFloat()
        val seen = scroller.findRootCoordinates().localBoundingBoxOf(scroller, clipBounds = true)
        val top = seen.top - scroller.positionInRoot().y
        return top..top + seen.height
    }

    /** The nearest box round [target] that holds more than it is tall. */
    private fun scrollerOf(target: LayoutCoordinates): LayoutCoordinates? {
        val end = panel?.content
        var child = target
        while (true) {
            val above = child.parentCoordinates ?: return null
            val y = above.localPositionOf(child, Offset.Zero).y
            if (y < -1f || y + child.size.height > above.size.height + 1f) return above
            if (above === end) return null
            child = above
        }
    }

    /** Asks what scrolls it to go [by] further down, as a scrollable in it does with what it has left over. What it holds moves by what this returns. */
    private fun scrollBy(by: Float): Float =
        if (abs(by) < 0.01f) 0f else dispatcher.dispatchPostScroll(Offset.Zero, Offset(0f, -by), NestedScrollSource.Fling).y
}
