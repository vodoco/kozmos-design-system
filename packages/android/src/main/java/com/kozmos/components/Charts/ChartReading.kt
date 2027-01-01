package com.kozmos.components.charts

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.awaitHorizontalTouchSlopOrCancellation
import androidx.compose.foundation.gestures.horizontalDrag
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.isCtrlPressed
import androidx.compose.ui.input.key.isMetaPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.PointerInputScope
import androidx.compose.ui.input.pointer.PointerType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.SemanticsPropertyReceiver
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.PopupPositionProvider
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.components.surface.KozmosTipPopup
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.roundToInt

/** The step a person reads, and whether one is being read. */
@Stable
internal class ChartReading {
    var step by mutableIntStateOf(0)
    var open by mutableStateOf(false)

    /** Reads a step, or none any longer at -1. */
    fun read(next: Int) {
        if (next >= 0) step = next
        open = next >= 0
    }
}

/**
 * How a person reads a chart: a finger on it or across it, a pointer over it,
 * the arrows from one Tab stop, and TalkBack's own gestures, to which it is a
 * value that goes up and down a step at a time and says each one's words.
 *
 * @param said What it is: its name, and its summary after it.
 * @param words What a step says.
 * @param across A finger may be drawn over it sideways. Up and down is the
 * page's, which it scrolls.
 * @param under The step under a point, given how far a finger covers past it.
 * @param ring Where the keyboard's ring goes round.
 */
internal fun Modifier.chartReader(
    reading: ChartReading,
    count: Int,
    along: StepDirection,
    said: String,
    words: (Int) -> String,
    across: Boolean,
    under: (Offset, IntSize, touch: Boolean) -> Int,
    ring: (Size) -> Rect
): Modifier = composed {
    val at = reading.step.coerceAtMost(count - 1)
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val found by rememberUpdatedState(under)
    var focused by remember { mutableStateOf(false) }
    val colour = KozmosThemeTokens.primitivesColorsTheme600
    this
        .drawWithContent {
            drawContent()
            // 2 wide, 4 clear of what it goes round.
            if (focused) ring(size).inflate(5.dp.toPx()).let {
                drawRoundRect(colour, it.topLeft, it.size, CornerRadius(9.dp.toPx()), Stroke(2.dp.toPx()))
            }
        }
        .onFocusChanged {
            if (focused == it.isFocused) return@onFocusChanged
            focused = it.isFocused
            reading.read(if (focused) at else -1)
        }
        .onKeyEvent { event -> reading.key(event, at, count, along, rtl) }
        .focusable()
        // After it: what is before it keeps its own, which is how the focus is asked for.
        .clearAndSetSemantics {
            steps(said, count, at, words) { reading.step = it }
        }
        .pointerInput(reading, across) { press(reading, across) { found(it, size, true) } }
        .pointerInput(reading) { point(reading) { found(it, size, false) } }
}

/** To TalkBack, one value that goes up and down a step at a time and says each step's words. */
internal fun SemanticsPropertyReceiver.steps(said: String, count: Int, at: Int, words: (Int) -> String, onStep: (Int) -> Unit) {
    contentDescription = said
    stateDescription = words(at)
    if (count < 2) return
    progressBarRangeInfo = ProgressBarRangeInfo(at.toFloat(), 0f..(count - 1).toFloat(), count - 2)
    // A step at least, whichever way: TalkBack asks for a twentieth of a range it is given no stops in.
    setProgress { target ->
        val asked = target.roundToInt().let { if (target > at) it.coerceAtLeast(at + 1) else if (target < at) it.coerceAtMost(at - 1) else it }
        val next = asked.coerceIn(0, count - 1)
        (next != at).also { if (it) onStep(next) }
    }
}

private fun ChartReading.key(event: KeyEvent, at: Int, count: Int, along: StepDirection, rtl: Boolean): Boolean {
    if (event.isAltPressed || event.isCtrlPressed || event.isMetaPressed) return false
    if (event.key == Key.Escape) {
        // The first Escape closes what is read, not the dialog the chart is in.
        return open.also { if (it && event.type == KeyEventType.KeyDown) open = false }
    }
    val key = when (event.key) {
        Key.DirectionLeft -> ChartKey.ArrowLeft
        Key.DirectionRight -> ChartKey.ArrowRight
        Key.DirectionUp -> ChartKey.ArrowUp
        Key.DirectionDown -> ChartKey.ArrowDown
        Key.MoveHome -> ChartKey.Home
        Key.MoveEnd -> ChartKey.End
        else -> return false
    }
    val next = stepForKey(key, at, count, along, rtl) ?: return false
    if (event.type == KeyEventType.KeyDown) read(next)
    return true
}

/**
 * A finger, or a button held. What it read stays when it lifts, until the next
 * press; a drag the page takes to scroll reads nothing.
 */
private suspend fun PointerInputScope.press(reading: ChartReading, across: Boolean, under: (Offset) -> Int) = awaitEachGesture {
    val down = awaitFirstDown()
    reading.read(under(down.position))
    val kept = if (across) {
        val drag = awaitHorizontalTouchSlopOrCancellation(down.id) { change, _ -> change.consume() }
        if (drag == null) currentEvent.changes.none { it.pressed } else {
            reading.read(under(drag.position))
            horizontalDrag(drag.id) {
                it.consume()
                reading.read(under(it.position))
            }
        }
    } else waitForUpOrCancellation() != null
    if (!kept) reading.read(-1)
}

/** A pointer over it, with nothing pressed. */
private suspend fun PointerInputScope.point(reading: ChartReading, under: (Offset) -> Int) = awaitPointerEventScope {
    while (true) {
        val event = awaitPointerEvent()
        val pointer = event.changes.first()
        if (pointer.type == PointerType.Touch || pointer.pressed) continue
        when (event.type) {
            PointerEventType.Enter, PointerEventType.Move -> reading.read(under(pointer.position))
            PointerEventType.Exit -> reading.read(-1)
        }
    }
}

/** A line of what a step says: a value, the name it is of, and its sign. */
internal class TipLine(val value: String, val name: String, val ink: SeriesInk?, val marked: Boolean = true)

/**
 * What the step being read says, in a window of its own over the page, so
 * nothing the chart is in cuts it. [place] gives its corner from the chart's
 * start and top, for its size and the chart's, and [most] its greatest width.
 * A press past [within] ends it.
 */
@Composable
internal fun ChartTip(
    title: String,
    lines: List<TipLine>,
    shape: MarkShape,
    within: () -> IntRect?,
    onEnd: () -> Unit,
    most: () -> Int,
    place: (tip: IntSize, chart: IntSize) -> IntOffset
) {
    KozmosTipPopup(KozmosShadowRole.Floating, remember(place) { TipPosition(place) }, within, onEnd) {
        ChartTipPanel(title, lines, shape, Modifier.layout { measurable, constraints ->
            val tip = measurable.measure(constraints.copy(minWidth = 0, maxWidth = most().coerceIn(0, constraints.maxWidth)))
            layout(tip.width, tip.height) { tip.place(0, 0) }
        })
    }
}

/** The tip as it is drawn. The chart says its words, so TalkBack does not meet them here. */
@Composable
internal fun ChartTipPanel(title: String, lines: List<TipLine>, shape: MarkShape, modifier: Modifier = Modifier) {
    val round = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    // 12, as every word of a chart, on 20: its lines are read one by one.
    val style = ChartText.figures(12, 20).copy(color = KozmosThemeTokens.primitivesColorsForeground400)
    Surface(
        shape = round,
        color = KozmosThemeTokens.primitivesColorsBackground0,
        border = BorderStroke(1.dp, KozmosThemeTokens.semanticsBorderSubtle),
        modifier = modifier.clearAndSetSemantics { }.kozmosShadow(KozmosShadowRole.Floating, round)
    ) {
        Column(Modifier.padding(horizontal = grown(12) + 1.dp, vertical = grown(8) + 1.dp)) {
            Text(title, style = style)
            lines.forEach { line ->
                Row(horizontalArrangement = Arrangement.spacedBy(grown(6)), verticalAlignment = Alignment.CenterVertically) {
                    line.ink?.let { if (line.marked) ChartMark(it, shape) else Spacer(Modifier.markSize(it, shape)) }
                    Text(line.value, style = ChartText.figures(12, 20, FontWeight.SemiBold).amount())
                    Text(line.name, style = style)
                }
            }
        }
    }
}

/** Places a tip from the chart's start and top, its right and top right to left. */
internal class TipPosition(private val place: (tip: IntSize, chart: IntSize) -> IntOffset) : PopupPositionProvider {
    override fun calculatePosition(anchorBounds: IntRect, windowSize: IntSize, layoutDirection: LayoutDirection, popupContentSize: IntSize): IntOffset {
        val at = place(popupContentSize, anchorBounds.size)
        val left = if (layoutDirection == LayoutDirection.Rtl) anchorBounds.width - at.x - popupContentSize.width else at.x
        return IntOffset(anchorBounds.left + left, anchorBounds.top + at.y)
    }
}
