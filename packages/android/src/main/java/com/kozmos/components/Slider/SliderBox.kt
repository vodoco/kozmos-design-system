package com.kozmos.components.slider

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.awaitHorizontalTouchSlopOrCancellation
import androidx.compose.foundation.gestures.horizontalDrag
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.DragInteraction
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.ripple.rememberRipple
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerInputScope
import androidx.compose.ui.input.pointer.changedToUp
import androidx.compose.ui.input.pointer.isOutOfBounds
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.SemanticsPropertyReceiver
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import kotlin.math.abs
import kotlin.math.roundToInt

private val ThumbSize = 20.dp
private val TrackHeight = 8.dp

/** What answers a press, centred on the thumb. */
private val SliderTarget = 48.dp

/** The same of a painted one, React's 44: ColorPicker's stand close over what has a 44 of its own. */
private val PaintedTarget = 44.dp

/** A drag that begins this near a thumb's middle is of that thumb, and keeps its distance from the finger. */
private val SliderHold = 22.dp

/** From the thumb's top to the bubble over it: React's 8, less the thumb's ring, which it counts from inside. */
private val BubbleGap = 6.dp

/**
 * Laid out as tall as its thumb, 20, so a label over it and a message under it
 * stand 6 from what is drawn, as every field's do. What answers a press keeps
 * its 48, 14 past the layout above and below: over the label, which takes no
 * press, and into the room below. A taller height the caller sets is kept.
 */
internal fun Modifier.asTallAsItsThumb(): Modifier = layout { slider, constraints ->
    val target = SliderTarget.roundToPx()
    val drawn = slider.measure(constraints.copy(maxHeight = constraints.maxHeight.coerceAtLeast(target)))
    val height = constraints.constrainHeight(ThumbSize.roundToPx())
    layout(drawn.width, height) { drawn.place(0, (height - drawn.height) / 2) }
}

/**
 * The slider itself, 48 tall, or painted 44: its track, a thumb for each of
 * [values] and, while one is touched, dragged, pointed at or has the keyboard,
 * its [bubble].
 *
 * It is Kozmos's own and not Material's, whose slider has one thumb and whose
 * range has two, takes its steps as a count, draws them as dots, and hears no
 * key. The box is the slider's node, which TalkBack adjusts and the keyboard
 * reaches; with [thumbSemantics] it is a group's, and each thumb is a node of
 * its own.
 */
@Composable
internal fun SliderBox(
    values: List<Float>,
    scale: SliderScale,
    enabled: Boolean,
    inError: Boolean,
    inverted: Boolean,
    paint: List<Color>?,
    bubble: ((Float) -> String)?,
    modifier: Modifier,
    thumbSemantics: (SemanticsPropertyReceiver.(Int) -> Unit)?,
    onMove: (List<Float>) -> Unit,
    onCommit: (List<Float>) -> Unit,
    /** Follows every press, moved or not. */
    onRelease: () -> Unit = {}
) {
    val sources = remember(values.size) { List(values.size) { MutableInteractionSource() } }
    val moves = remember { SliderMoves() }
    moves.values = values
    moves.scale = scale
    moves.enabled = enabled
    moves.fromTheRight = inverted != (LocalLayoutDirection.current == LayoutDirection.Rtl)
    moves.sources = sources
    moves.onMove = onMove
    moves.onCommit = onCommit
    moves.onRelease = onRelease

    val status = if (inError) KozmosThemeTokens.primitivesColorsEmotionalDanger600 else null
    val range = status ?: KozmosThemeTokens.primitivesColorsTheme600
    val shares = values.map(scale::share)
    val shown = if (bubble == null) emptyList() else sources.mapIndexedNotNull { index, source ->
        val pointed by source.collectIsHoveredAsState()
        val focused by source.collectIsFocusedAsState()
        index.takeIf { enabled && (pointed || focused || moves.held == index) }
    }
    val fromTheRight = moves.fromTheRight
    val target = if (paint == null) SliderTarget else PaintedTarget

    Layout(
        modifier = modifier
            .then(if (paint == null) Modifier.minimumInteractiveComponentSize() else Modifier)
            .then(if (thumbSemantics == null && values.isNotEmpty()) Modifier.sliderThumb(moves, 0, sources[0]) else Modifier)
            .pointerInput(moves) { slide(moves) },
        content = {
            SliderTrack(shares, fromTheRight, range, status, enabled, paint)
            shares.forEachIndexed { index, _ ->
                key(index) {
                    Box(
                        if (thumbSemantics == null) Modifier else Modifier
                            .size(SliderTarget)
                            .semantics { thumbSemantics(index) }
                            .sliderThumb(moves, index, sources[index]),
                        contentAlignment = Alignment.Center
                    ) { SliderThumb(range, enabled, sources[index]) }
                }
            }
            shown.forEach { index -> key(index) { SliderBubble(checkNotNull(bubble)(values[index])) } }
        }
    ) { measurables, constraints ->
        val thumb = ThumbSize.roundToPx()
        val width = if (constraints.hasBoundedWidth) constraints.maxWidth else constraints.minWidth.coerceAtLeast(thumb)
        val height = target.roundToPx().coerceIn(constraints.minHeight, constraints.maxHeight.coerceAtLeast(constraints.minHeight))
        val track = measurables[0].measure(Constraints.fixed(width, TrackHeight.roundToPx()))
        val thumbs = shares.indices.map { measurables[1 + it].measure(Constraints()) }
        val bubbles = shown.indices.map { measurables[1 + shares.size + it].measure(Constraints()) }
        fun middle(index: Int): Int {
            val along = ((width - thumb) * shares[index]).roundToInt() + thumb / 2
            return if (fromTheRight) width - along else along
        }
        layout(width, height) {
            track.place(0, (height - track.height) / 2)
            thumbs.forEachIndexed { index, placeable -> placeable.place(middle(index) - placeable.width / 2, (height - placeable.height) / 2) }
            bubbles.forEachIndexed { at, placeable ->
                val top = (height - thumb) / 2 - BubbleGap.roundToPx() - placeable.height
                placeable.place(middle(shown[at]) - placeable.width / 2, top, zIndex = 1f)
            }
        }
    }
}

/** What moves a slider's thumbs: the app's latest word on it, for a gesture that outlives many of them. */
private class SliderMoves {
    var values: List<Float> = emptyList()
    var scale = SliderScale(0f..1f, null, 0)
    var enabled = true
    var fromTheRight = false
    var sources: List<MutableInteractionSource> = emptyList()
    var onMove: (List<Float>) -> Unit = {}
    var onCommit: (List<Float>) -> Unit = {}
    var onRelease: () -> Unit = {}

    /** The thumb a finger or a pointer holds. */
    var held by mutableStateOf<Int?>(null)

    /** [values] with the thumb at [index] at [value]: the others as the app gave them. */
    fun with(index: Int, value: Float): List<Float> = values.toMutableList().also { it[index] = value }

    /** Moves a thumb in one go, as a key and TalkBack do. False where it is there already. */
    fun moveOnce(index: Int, value: Float): Boolean {
        if (!enabled || value == values[index]) return false
        val moved = with(index, value)
        onMove(moved)
        onCommit(moved)
        return true
    }
}

/** A thumb as TalkBack and the keyboard meet it: a value they can read, set and step. */
private fun Modifier.sliderThumb(moves: SliderMoves, index: Int, source: MutableInteractionSource): Modifier = this
    .semantics(mergeDescendants = true) {
        val scale = moves.scale
        if (!moves.enabled) disabled()
        progressBarRangeInfo = ProgressBarRangeInfo(scale.said(moves.values[index]), scale.start..scale.end, scale.stops)
        setProgress { target -> moves.moveOnce(index, moves.scale.asked(moves.values, index, target)) }
    }
    .onKeyEvent { moves.key(index, it) }
    .focusable(moves.enabled, source)

/**
 * The arrows, Page Up and Page Down by ten, Home and End, as React's: left
 * and right the way they point, up always more. Each is told as it ends.
 */
private fun SliderMoves.key(index: Int, event: KeyEvent): Boolean {
    if (!enabled) return false
    val by = if (event.isShiftPressed) 10 else 1
    val value = when (event.key) {
        Key.DirectionUp -> scale.moved(values, index, by)
        Key.DirectionDown -> scale.moved(values, index, -by)
        Key.DirectionRight -> scale.moved(values, index, if (fromTheRight) -by else by)
        Key.DirectionLeft -> scale.moved(values, index, if (fromTheRight) by else -by)
        Key.PageUp -> scale.moved(values, index, 10)
        Key.PageDown -> scale.moved(values, index, -10)
        Key.MoveHome -> scale.settled(values, index, scale.start)
        Key.MoveEnd -> scale.settled(values, index, scale.end)
        else -> return false
    }
    if (event.type == KeyEventType.KeyDown) moveOnce(index, value)
    return true
}

/**
 * A press and a drag. The page keeps what is not the slider's: a drag up or
 * down, which it takes before the slider has moved.
 */
private suspend fun PointerInputScope.slide(moves: SliderMoves) = awaitEachGesture {
    val down = awaitFirstDown()
    if (!moves.enabled || moves.values.isEmpty()) return@awaitEachGesture
    down.consume()

    val half = ThumbSize.toPx() / 2
    val length = (size.width - 2 * half).coerceAtLeast(1f)
    fun along(x: Float) = (if (moves.fromTheRight) size.width - x else x) - half
    val from = along(down.position.x)
    val places = moves.values.map { moves.scale.share(it) * length }
    val nearest = places.minOf { abs(it - from) }
    val near = places.indices.filter { abs(places[it] - from) <= nearest + 0.5f }
    val held = nearest <= SliderHold.toPx()

    /** Of thumbs as near as each other, the one that can go to [to]: the last of a stack going up, else the first. */
    fun taken(to: Float) = if (to > places[near.last()]) near.last() else near.first()

    try {
        if (held) moves.held = near.first()
        var along = from
        val drag = awaitHorizontalTouchSlopOrCancellation(down.id) { change, _ ->
            along = along(change.position.x)
            change.consume()
        }
        if (drag == null) {
            val up = currentEvent.changes.firstOrNull { it.id == down.id } ?: return@awaitEachGesture
            // Lifted where it was pressed. On the thumb as drawn, nothing moves.
            if (!up.changedToUp() || up.isOutOfBounds(size, extendedTouchPadding) || nearest <= half) return@awaitEachGesture
            up.consume()
            val index = taken(from)
            moves.moveOnce(index, moves.scale.settled(moves.values, index, moves.scale.at(from / length)))
            return@awaitEachGesture
        }

        val index = if (along > from) taken(Float.MAX_VALUE) else near.first()
        val hold = if (held) places[index] - from else 0f
        val before = moves.values[index]
        var last = before
        val source = moves.sources[index]
        val start = DragInteraction.Start()
        moves.held = index
        source.tryEmit(start)
        fun to(x: Float) {
            // The app may have taken it away, or another count of thumbs, as it moved.
            if (!moves.enabled || index > moves.values.lastIndex) return
            val value = moves.scale.settled(moves.values, index, moves.scale.at((along(x) + hold) / length))
            if (value == last) return
            last = value
            moves.onMove(moves.with(index, value))
        }
        to(drag.position.x)
        horizontalDrag(drag.id) { change ->
            to(change.position.x)
            change.consume()
        }
        source.tryEmit(DragInteraction.Stop(start))
        if (last != before && index <= moves.values.lastIndex) moves.onCommit(moves.with(index, last))
    } finally {
        moves.held = null
        moves.onRelease()
    }
}

/** The page's own, 20, ringed 2 in the range's colour; off, in an input's edge. */
@Composable
private fun SliderThumb(range: Color, enabled: Boolean, interaction: MutableInteractionSource) {
    Box(
        Modifier
            .size(ThumbSize)
            // What Material's thumb answers a press, a hover and the keyboard with.
            .indication(interaction, rememberRipple(bounded = false, radius = ThumbSize))
            .hoverable(interaction, enabled = enabled)
            .background(KozmosThemeTokens.primitivesColorsBackground0, CircleShape)
            .border(2.dp, if (enabled) range else KozmosThemeTokens.semanticsBorderInput, CircleShape)
    )
}

/**
 * The track: 8 thick, its line 1, or in error [status], filled with [range]
 * to the thumb, or from the first of several to the last. A thumb stands
 * wholly on it at either end, so an end's value is half a thumb in: with
 * [paint] in place of the fill, its first and its last colour lie there.
 */
@Composable
private fun SliderTrack(shares: List<Float>, fromTheRight: Boolean, range: Color, status: Color?, enabled: Boolean, paint: List<Color>?) {
    val rest = if (paint != null) KozmosThemeTokens.primitivesColorsBackground0 else if (enabled) KozmosThemeTokens.primitivesColorsBackground200 else KozmosDisabled.Fill
    val edge = if (enabled) status ?: KozmosThemeTokens.semanticsBorderInput else KozmosDisabled.Edge
    val filled = if (enabled) range else KozmosDisabled.FillOnFill
    Canvas(Modifier) {
        val half = ThumbSize.toPx() / 2
        val line = 1.dp.toPx()
        drawRoundRect(rest, cornerRadius = CornerRadius(size.height / 2))
        // Inside the line, to the thumb's middle.
        val inside = Path().apply {
            addRoundRect(RoundRect(line, line, size.width - line, size.height - line, CornerRadius(size.height / 2 - line)))
        }
        fun along(share: Float) = half + (size.width - 2 * half) * share
        val from = if (shares.size > 1) along(shares.min()) else 0f
        val to = if (shares.isEmpty()) 0f else along(shares.max())
        if (paint != null) clipPath(inside) {
            val colors = if (fromTheRight) paint.reversed() else paint
            drawRect(Brush.horizontalGradient(colors, startX = half, endX = size.width - half))
        } else clipPath(inside) {
            drawRect(filled, Offset(if (fromTheRight) size.width - to else from, 0f), Size(to - from, size.height))
        }
        drawRoundRect(
            edge,
            Offset(line / 2, line / 2),
            Size(size.width - line, size.height - line),
            CornerRadius((size.height - line) / 2),
            style = Stroke(line)
        )
    }
}

/** The value over a thumb, for the eye: TalkBack hears it from the thumb. It takes no press, so it never ends a drag. */
@Composable
private fun SliderBubble(words: String) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    Text(
        text = words,
        style = kozmosTextStyle(12.sp),
        color = KozmosInk.Default,
        softWrap = false,
        maxLines = 1,
        modifier = Modifier
            .clearAndSetSemantics { }
            .kozmosShadow(KozmosShadowRole.Overlay, shape)
            .background(KozmosThemeTokens.primitivesColorsBackground0, shape)
            .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, shape)
            .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing100 + 1.dp, vertical = KozmosDimensions.primitivesLayoutSpacing50 + 1.dp)
    )
}
