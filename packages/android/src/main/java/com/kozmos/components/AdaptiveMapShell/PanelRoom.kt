package com.kozmos.components.adaptivemapshell

import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.MutableIntState
import androidx.compose.runtime.Stable
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.referentialEqualityPolicy
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onPlaced
import kotlin.math.roundToInt

/** An open result group in the shell's panel, as the shell needs to know it (decision 293). */
internal interface KozmosPanelGroup {
    /** How far open it is drawn, from 0 to 1. */
    val turned: Float

    /** Whether it is opening or closing now. */
    val moves: Boolean
}

/**
 * The room the panel has for its content, and the open result groups in it
 * (decision 293). A group is at most as tall as what its list shows, and a
 * sheet below its largest detent shows less than its content is laid out in:
 * the rest is under the screen's edge, where the group's Hide would be.
 */
@Stable
internal class KozmosPanelRoom {
    /**
     * How tall the content that shows is or, in a panel as tall as what it
     * holds, the most of it that can. Read while measuring. A collapsed sheet
     * says what its next detent shows: folded away, its list is not read.
     */
    var shows: State<Int> by mutableStateOf(mutableIntStateOf(0), referentialEqualityPolicy())

    /** The content's own box, for where a list in it is. */
    var content: LayoutCoordinates? = null

    /** What [content] holds above and below [list], a scroller in it. */
    fun beside(content: LayoutCoordinates, list: LayoutCoordinates): Int {
        val top = content.localPositionOf(list, Offset.Zero).y.roundToInt()
        return maxOf(0, content.size.height - list.size.height, top)
    }

    private val groups = mutableStateListOf<KozmosPanelGroup>()

    fun enter(group: KozmosPanelGroup) {
        groups += group
    }

    fun leave(group: KozmosPanelGroup) {
        groups -= group
    }

    /** How far open the most open of them is: 0 with none. */
    val turned: Float get() = groups.maxOfOrNull { it.turned } ?: 0f

    val moves: Boolean get() = groups.any { it.moves }
}

internal val LocalKozmosPanelRoom = staticCompositionLocalOf<KozmosPanelRoom?> { null }

/** Counts [group] among the panel's open ones while [open]. */
@Composable
internal fun KozmosPanelGroupEffect(group: KozmosPanelGroup, open: Boolean) {
    val room = LocalKozmosPanelRoom.current ?: return
    if (!open) return
    DisposableEffect(room, group) {
        room.enter(group)
        onDispose { room.leave(group) }
    }
}

/** Says where the panel's content is. */
internal fun Modifier.kozmosPanelRoomPlace(room: KozmosPanelRoom): Modifier = onPlaced { room.content = it }

/** Beside the map the panel is as tall as what it holds, up to the room it is measured in: that room. */
internal fun Modifier.kozmosPanelRoomOffer(offered: MutableIntState): Modifier = layout { measurable, constraints ->
    if (constraints.hasBoundedHeight) offered.intValue = constraints.maxHeight
    val placeable = measurable.measure(constraints)
    layout(placeable.width, placeable.height) { placeable.place(0, 0) }
}
