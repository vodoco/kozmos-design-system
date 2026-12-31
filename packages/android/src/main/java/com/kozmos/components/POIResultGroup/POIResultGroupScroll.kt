package com.kozmos.components.poiresultgroup

import androidx.compose.animation.core.animate
import androidx.compose.foundation.MutatePriority
import androidx.compose.foundation.gestures.animateScrollBy
import androidx.compose.foundation.gestures.scrollBy
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.nestedscroll.NestedScrollDispatcher
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.findRootCoordinates
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.unit.Constraints
import com.kozmos.components.adaptivemapshell.KozmosPanelGroup
import com.kozmos.components.adaptivemapshell.KozmosPanelRoom
import com.kozmos.components.motion.KozmosTransitions
import java.util.IdentityHashMap
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

/**
 * How a group opens, scrolls inside itself and closes (decision 293), as
 * React's `recipes/poi-result-scroll.ts` and SwiftUI's
 * `KozmosPOIResultGroupScroll`.
 *
 * Open, it is at most as tall as what its list scrolls in shows, so its
 * members scroll between its top and its Hide. A group that needs less takes
 * less. Where one whole member and Hide do not fit together (enlarged words, a
 * phone on its side), it is as tall as it needs.
 *
 * It opens and closes on `KozmosTransitions.standard()`, its height and the
 * list's move to it as one: each frame both go the same share of what is left
 * to go, so what is learned on the way about the list bends the movement and
 * never breaks it. Only a change of whether it is open moves it. Its first
 * drawing, and a change of the room it has, are at once.
 *
 * Compose does not say what a part is scrolled in, nor how tall that can be. A
 * list is known here once it has been seen full: the group hangs out of it, or
 * has grown and it has not. Until then the group counts on the shell's panel,
 * or on the window. The list is moved through nested scrolling, as a
 * scrollable moves the one around it, so a finger or a product that is
 * scrolling it wins.
 */
@Stable
internal class KozmosPOIResultGroupScroll(
    opened: Boolean,
    private val members: LazyListState,
    private val window: () -> Int
) : KozmosPanelGroup {
    /** Whether it is drawn open while it is still. */
    private var rests by mutableStateOf(opened)

    /** How tall its members are drawn while it moves. Null: as tall as they are. */
    private var height by mutableStateOf<Float?>(null)

    /** The chevron's turn, and how far open the shell counts it. */
    override var turned by mutableFloatStateOf(if (opened) 1f else 0f)
        private set
    override var moves by mutableStateOf(false)
        private set

    /** Whether every member is drawn: until it has closed, too. */
    var unfolded by mutableStateOf(opened)
        private set

    /** False where one whole member and Hide do not fit: nothing scrolls inside it then. */
    var capped by mutableStateOf(true)
        private set

    val dispatcher = NestedScrollDispatcher()
    var panel: KozmosPanelRoom? = null

    /** What a scroller that ends the panel keeps clear at its end, which it has claimed. */
    var panelEnd: () -> Int = { 0 }

    // As it was last laid out: each member's height, Hide's with the line
    // above it, the members' all together and as much of that as was drawn.
    private val rows = HashMap<Int, Int>()

    /**
     * The first member's height, which says whether one fits. State, as it is
     * read before the members are measured: drawn open from the start, only
     * this asks for the measure that knows it.
     */
    private var first by mutableIntStateOf(0)
    private var foot = 0
    private var laid = 0
    private var drawn = 0

    /** The last room one member and Hide fitted. */
    private var room = 0

    private var place: LayoutCoordinates? = null

    /** Where the group is, for the list it is in. */
    val box: LayoutCoordinates? get() = place

    /** Whether its members scroll inside it now, and whether they are on the move. */
    val scrolls: Boolean get() = rests && capped && (members.canScrollForward || members.canScrollBackward)
    val scrolling: Boolean get() = members.isScrollInProgress

    /** Whether the member at [index] is drawn, [count] of them being drawn closed. */
    fun draws(index: Int, count: Int): Boolean = rests || index < count

    /** What the list scrolls in, and how tall it is full. */
    private var list: LayoutCoordinates? = null
    private var full = 0

    /** How tall everything around the group was, the group [tall]. */
    private val around = IdentityHashMap<LayoutCoordinates, Int>()
    private var tall = 0

    /** How much of the list shows, outside a panel. Null: not known yet. */
    private var view by mutableStateOf<Int?>(null)

    /** What the panel holds above and below the list. */
    private var beside by mutableIntStateOf(0)

    /** False once something other than this has moved the list. */
    private var mine = true

    /** Where this left the group in its list, how tall both were, and what it has asked of the list since it was laid out. */
    private var left: Float? = null
    private var leftTall = 0
    private var leftFull = 0
    private var asked = 0f
    private var asking = false

    fun measured(row: Int, height: Int) {
        rows[row] = height
        if (row == 0) first = height
    }

    /** How much of its list there is to fill, the most it is given being [limit]. */
    private fun shows(limit: Int): Int = when {
        // Nothing scrolls it: a box of its own holds it.
        limit != Constraints.Infinity -> limit
        else -> panel?.let { it.shows.value - beside - panelEnd() } ?: view ?: window()
    }

    /** How tall its members may be above a foot [foot] tall. Read while measuring an open one. */
    fun room(foot: Int, limit: Int): Int {
        val shows = shows(limit)
        val needs = first + foot
        val fits = needs <= shows
        if (fits) room = shows - foot
        // A list that is out of sight for now, in a sheet pulled down: the
        // group stays as it was.
        val waits = !fits && room > 0 && limit == Constraints.Infinity && panel == null && needs <= full
        capped = fits || waits
        return max(room, 1)
    }

    /** How tall its members are drawn, [laid] being how tall they are. */
    fun drawn(opened: Boolean, laid: Int, foot: Int): Int {
        this.laid = laid
        this.foot = foot
        // Drawn as it was until the movement starts, in the next frame.
        val now = height?.roundToInt() ?: if (rests == opened) laid else drawn
        drawn = now
        return now
    }

    val lastDrawn: Int get() = drawn

    fun placed(at: LayoutCoordinates) {
        place = at
        if (unfolded) look()
        // A lazy list is laid out again while it is asked.
        if (moves && !asking) hold()
    }

    /**
     * Leaves the list to a finger, or a product, that has moved it: once laid
     * out, it is where that put it. What this asked for in the same frame goes
     * back.
     */
    private fun hold() {
        val at = left ?: return
        val list = list?.takeIf { it.isAttached } ?: return
        val own = place?.takeIf { it.isAttached } ?: return
        val y = list.localPositionOf(own, Offset.Zero).y
        // A list whose content shrinks, or that grows, is put back to its end:
        // that is nobody's scroll.
        val slack = max(0, leftTall - own.size.height) + max(0, list.size.height - leftFull)
        val undo = asked
        asked = 0f
        if (y >= at - 1.5f && y <= at + slack + 1.5f) return
        mine = false
        left = null
        if (abs(undo) >= 0.01f) scrollList(-undo)
    }

    /** Finds what the list scrolls in, and how much of it shows. */
    private fun look() {
        val own = place?.takeIf { it.isAttached } ?: return
        val grew = own.size.height - tall
        val box = panel?.content
        var hangs: LayoutCoordinates? = null
        var lags: LayoutCoordinates? = null
        var child = own
        var above = own.parentCoordinates
        while (above != null && above !== box) {
            val size = above.size.height
            if (hangs == null) {
                val top = above.localPositionOf(child, Offset.Zero).y
                if (top < -1f || top + child.size.height > size + 1f) hangs = above
            }
            val before = around.put(above, size)
            if (lags == null && grew > 1 && before != null && size - before < grew - 1) lags = above
            child = above
            above = above.parentCoordinates
        }
        tall = own.size.height
        val seen = hangs ?: if (list?.isAttached == true) null else lags
        if (seen != null) {
            list = seen
            full = seen.size.height
        }
        val list = list?.takeIf { it.isAttached } ?: return
        full = max(full, list.size.height)
        val panel = panel
        if (panel != null) {
            beside = panel.beside(box?.takeIf { it.isAttached } ?: return, list)
        } else {
            view = if (list.size.height == full) {
                list.findRootCoordinates().localBoundingBoxOf(list, clipBounds = true).height.roundToInt()
            } else {
                min(full, window() - max(0, list.positionInWindow().y.roundToInt()))
            }
        }
    }

    /** The members it shows closed, all [count] of them. */
    private fun kept(count: Int): Int {
        var sum = 0
        for (row in 0 until count) sum += rows[row] ?: return laid
        return sum
    }

    /** Opens or closes it, from what is drawn now. */
    suspend fun follow(opened: Boolean, count: Int, animated: Boolean) {
        if (opened == rests && height == null) return
        moves = true
        height = height ?: drawn.toFloat()
        mine = true
        left = null
        around.clear()
        look()
        if (opened) unfolded = true
        coroutineScope {
            if (!opened) {
                launch {
                    // From its first member; what a finger is flinging stops.
                    members.scroll(MutatePriority.PreventUserInput) {}
                    members.scrollToItem(0)
                }
            }
            if (animated) {
                var eased = 0f
                animate(0f, 1f, animationSpec = KozmosTransitions.standard()) { value, _ ->
                    if (value > eased) go((value - eased) / (1f - eased), opened, count)
                    eased = max(eased, value)
                }
            } else {
                // Once its members are laid out, to know how tall they are.
                withFrameNanos { }
                go(1f, opened, count)
            }
        }
        rests = opened
        unfolded = opened
        height = null
        // The list can go no further than what it held in the frame before.
        repeat(2) { withFrameNanos { moveList(1f, opened, if (opened) laid else kept(count)) } }
        moves = false
    }

    /** Goes [share] of what is left to go. */
    private fun go(share: Float, opened: Boolean, count: Int) {
        val now = height ?: return
        val to = if (opened) laid else kept(count)
        height = now + (to - now) * share
        turned += ((if (opened) 1f else 0f) - turned) * share
        moveList(share, opened, to)
    }

    /**
     * Moves the list [share] of the way to where it is to be with the members
     * [to] tall: the group's top at the list's top opened, and the closed group
     * in view. As far as the list will scroll, and no further.
     */
    private fun moveList(share: Float, opened: Boolean, to: Int) {
        val list = list?.takeIf { it.isAttached } ?: return
        val own = place?.takeIf { it.isAttached } ?: return
        if (!mine) return
        val y = list.localPositionOf(own, Offset.Zero).y
        val shows = shows(Constraints.Infinity)
        val tall = to + foot
        val end = when {
            // One the room cannot hold stays where it is.
            opened -> if (tall <= shows + 1) 0f else y
            y < 0f -> 0f
            y + tall > shows -> max(0f, (shows - tall).toFloat())
            else -> y
        }
        val by = (end - y) * share
        val gone = if (abs(by) < 0.01f) 0f else scrollList(by)
        left = y + gone
        asked = gone
        leftTall = own.size.height
        leftFull = list.size.height
    }

    /** Asks the list to move what it holds down by [by], as a scrollable in it does with what it has left over. */
    private fun scrollList(by: Float): Float {
        asking = true
        return dispatcher.dispatchPostScroll(Offset.Zero, Offset(0f, by), NestedScrollSource.Fling).y.also { asking = false }
    }

    /**
     * Brings the member at [index] into view in the group, and the group in
     * its list, by the least distance. While it opens or closes, that waits.
     */
    suspend fun reveal(index: Int, count: Int, animated: Boolean) {
        // Once it is drawn selected, with the actions that makes room for.
        repeat(2) { withFrameNanos { } }
        snapshotFlow { moves }.first { !it }
        if (!draws(index, count)) return
        coroutineScope {
            if (rests && capped) launch { revealInside(index, animated) }
            revealGroup(animated)
        }
    }

    private suspend fun revealGroup(animated: Boolean) {
        val list = list?.takeIf { it.isAttached } ?: return
        val own = place?.takeIf { it.isAttached } ?: return
        val shows = shows(Constraints.Infinity)
        val y = list.localPositionOf(own, Offset.Zero).y
        val height = own.size.height
        // One taller than the list shows is the list's own to scroll.
        if (height > shows + 1) return
        val by = when {
            y < 0f -> -y
            y + height > shows -> shows - height - y
            else -> return
        }
        if (!animated) {
            scrollList(by)
            return
        }
        var gone = 0f
        animate(0f, by, animationSpec = KozmosTransitions.standard()) { value, _ ->
            scrollList(value - gone)
            gone = value
        }
    }

    suspend fun revealInside(index: Int, animated: Boolean) {
        fun shown() = members.layoutInfo.visibleItemsInfo.firstOrNull { it.index == index }
        fun tall() = members.layoutInfo.run { viewportEndOffset - viewportStartOffset }
        if (shown() == null) {
            // Above, it comes to the top; below, to the foot, by the height of
            // a member until its own is known.
            val below = index > members.firstVisibleItemIndex
            val offset = if (below) (rows[index] ?: rows[0] ?: 0) - tall() else 0
            if (animated) members.animateScrollToItem(index, offset) else members.scrollToItem(index, offset)
        }
        val item = shown() ?: return
        val by = when {
            item.offset < 0 -> item.offset
            item.offset + item.size > tall() -> min(item.offset, item.offset + item.size - tall())
            else -> 0
        }.toFloat()
        if (by == 0f) return
        if (animated) members.animateScrollBy(by, KozmosTransitions.standard()) else members.scrollBy(by)
    }
}
