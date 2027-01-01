package com.kozmos.components.routinginputgroup

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.input.pointer.PointerInputScope
import androidx.compose.ui.input.pointer.PointerType
import androidx.compose.ui.input.pointer.isPrimaryPressed
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.unit.dp
import kotlin.math.abs

/**
 * A point lifted from its place, [from], and carried along the list; its rows
 * are [heights] tall and [gap] apart, all in pixels. React's `createRouteMove`.
 */
@Stable
internal class RoutePointLift(val order: List<String>, val from: Int, private val heights: List<Float>, private val gap: Float) {
    private val tops = heights.runningFold(0f) { top, height -> top + height + gap }

    /** How far it has been carried, never past the list's ends. */
    var by by mutableFloatStateOf(0f)
        private set

    /** The place it would take, let go now. */
    var to by mutableIntStateOf(from)
        private set

    val id: String get() = order[from]

    /** Carries it [wanted] from where it was. Past the middle of a row, it takes that row's place. */
    fun carry(wanted: Float) {
        val top = tops[from]
        val height = heights[from]
        by = wanted.coerceIn(-top, tops[order.lastIndex] + heights.last() - height - top)
        var place = from
        for (index in order.indices) {
            val middle = tops[index] + heights[index] / 2
            if (index > from && top + by + height > middle) place = index
            if (index < from && top + by < middle) place = minOf(place, index)
        }
        to = place
    }

    /** How far the row at [index] stands aside for it. */
    fun room(index: Int): Float = when (index) {
        from -> 0f
        in from + 1..to -> -(heights[from] + gap)
        in to until from -> heights[from] + gap
        else -> 0f
    }
}

/** The point being carried, and how tall each point's row was last laid out. */
@Stable
internal class RoutePointMoves {
    val heights = mutableMapOf<String, Int>()

    var lift by mutableStateOf<RoutePointLift?>(null)

    /** Lifts [id] from the list that is now [order]; null where there is nowhere to carry it. */
    fun lift(order: List<String>, id: String, gap: Float): RoutePointLift? {
        val tall = order.map { heights[it]?.toFloat() ?: return null }
        val from = order.indexOf(id)
        if (from < 0 || order.size < 2) return null
        return RoutePointLift(order, from, tall, gap).also { lift = it }
    }
}

/** How far a finger goes before its press is a move. */
private val MoveThreshold = 4.dp

/**
 * A handle carries its point: past [MoveThreshold] the press is a move, and
 * every step of it is taken, so no sheet round the list scrolls by it and it
 * never ends as a press. Up and down are read by [place], in the list, which
 * may scroll under the finger. Let go, the point is where it was carried
 * ([put] true); the pointer taken away, it is put back.
 */
internal suspend fun PointerInputScope.carriesAPoint(
    place: (Offset) -> Float?,
    lift: () -> RoutePointLift?,
    carried: () -> RoutePointLift?,
    put: (RoutePointLift, Boolean) -> Unit
) = awaitEachGesture {
    val down = awaitFirstDown(requireUnconsumed = false)
    if (down.type == PointerType.Mouse && !currentEvent.buttons.isPrimaryPressed) return@awaitEachGesture
    val start = place(down.position) ?: return@awaitEachGesture
    var lifted: RoutePointLift? = null
    var letGo = false
    try {
        while (true) {
            val change = awaitPointerEvent().changes.firstOrNull { it.id == down.id } ?: break
            if (!change.pressed) {
                // The system takes a pointer away as one that is up and already taken.
                letGo = !change.isConsumed
                if (lifted != null) change.consume()
                break
            }
            val by = (place(change.position) ?: break) - start
            if (lifted == null) {
                if (abs(by) < MoveThreshold.toPx()) continue
                lifted = lift() ?: break
            }
            // Escape put it back: the rest of the drag moves nothing, and is still no press.
            if (carried() === lifted) lifted.carry(by)
            change.consume()
        }
    } finally {
        lifted?.let { put(it, letGo) }
    }
}
