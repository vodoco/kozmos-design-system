package com.kozmos.components.colorpicker

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.absoluteOffset
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.AbsoluteAlignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerInputScope
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.kozmos.components.kozmosFocusRing
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.roundToInt

/**
 * What TalkBack is told of [KozmosColorPicker]'s square, in the product's
 * language: its name, what it says of a saturation and a lightness, each a
 * whole percentage, and the names of its actions, which move the colour ten
 * at a time. An adjust, which goes one way, moves the saturation.
 */
@Immutable
data class KozmosColorPickerLabels(
    val area: String = "Choose saturation and lightness",
    val areaValue: (saturation: Int, lightness: Int) -> String = ::kozmosColorPickerAreaValue,
    val lighter: String = "Lighter",
    val darker: String = "Darker",
    val moreSaturated: String = "More saturated",
    val lessSaturated: String = "Less saturated"
)

private fun kozmosColorPickerAreaValue(saturation: Int, lightness: Int): String =
    "$saturation percent saturation, $lightness percent lightness"

private val AreaHandle = 20.dp

/** How far TalkBack moves the square at a time. */
private const val AreaPace = 10

/**
 * The hue at every saturation, left to right, and every lightness, top to
 * bottom, with a ring round the colour chosen: 2 of the page's own surface and
 * 1 of the input's edge round that, so one stands clear of a dark colour and
 * the other of a light one, and the colour shows inside it.
 *
 * A press moves the ring there at once and a drag moves it on, held to the
 * edges; the arrows move it by 1, with Shift by 10. [onMove] is told each new
 * place, and [onMoved] follows once: as the finger lifts, moved or not, or at
 * each key's and each of TalkBack's moves.
 */
@Composable
internal fun ColorArea(
    hsl: HslColor,
    enabled: Boolean,
    labels: KozmosColorPickerLabels,
    onMove: (HslColor) -> Unit,
    onMoved: () -> Unit
) {
    val moves = remember { AreaMoves() }
    moves.hsl = hsl
    moves.enabled = enabled
    moves.onMove = onMove
    moves.onMoved = onMoved
    val source = remember { MutableInteractionSource() }
    val focused by source.collectIsFocusedAsState()
    // The keyboard's alone, as the web's `focus-visible`.
    val ringed = focused && LocalInputModeManager.current.inputMode == InputMode.Keyboard
    val hue = colorFromHex(rgbToHex(hslToRgb(HslColor(hsl.h, 100, 50))))
    // The panel's corner less the 12 and the line it stands in from the edge,
    // so the two curves share a centre, as the web's.
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl - KozmosDimensions.primitivesLayoutSpacing150 - 1.dp)
    BoxWithConstraints(
        modifier = Modifier
            .fillMaxWidth()
            .height(144.dp)
            .semantics {
                contentDescription = labels.area
                stateDescription = labels.areaValue(hsl.s, hsl.l)
                // TalkBack steps by the range over one more than its stops.
                progressBarRangeInfo = ProgressBarRangeInfo(hsl.s.toFloat(), 0f..100f, steps = 100 / AreaPace - 1)
                if (enabled) {
                    setProgress { moves.once(it.roundToInt(), moves.hsl.l) }
                    customActions = listOf(
                        CustomAccessibilityAction(labels.lighter) { moves.by(0, AreaPace) },
                        CustomAccessibilityAction(labels.darker) { moves.by(0, -AreaPace) },
                        CustomAccessibilityAction(labels.moreSaturated) { moves.by(AreaPace, 0) },
                        CustomAccessibilityAction(labels.lessSaturated) { moves.by(-AreaPace, 0) }
                    )
                } else {
                    disabled()
                }
            }
            .onKeyEvent(moves::key)
            .focusable(enabled, source)
            .pointerInput(moves) { point(moves) }
            .kozmosFocusRing(ringed, shape)
            .clip(shape)
            .background(Brush.horizontalGradient(listOf(Color.White, hue)))
            .background(Brush.verticalGradient(listOf(Color.Transparent, Color.Black)))
            .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, shape)
            .padding(1.dp)
    ) {
        // The square is drawn physically, as React draws it: white at the
        // left and the hue at the right in either reading direction, since
        // horizontalGradient runs left to right. The ring is placed from the
        // left too, its middle on the colour, and cut where that is an edge.
        val ring = AreaHandle + 2.dp
        Box(
            modifier = Modifier
                .align(AbsoluteAlignment.TopLeft)
                .absoluteOffset(
                    x = maxWidth * (hsl.s / 100f) - ring / 2,
                    y = maxHeight * (1f - hsl.l / 100f) - ring / 2
                )
                .size(ring)
                .border(1.dp, KozmosThemeTokens.semanticsBorderInput, CircleShape)
                .padding(1.dp)
                .border(2.dp, KozmosThemeTokens.primitivesColorsBackground0, CircleShape)
        )
    }
}

/** What moves the square's ring: the app's latest word on it, for a drag that outlives many of them. */
private class AreaMoves {
    var hsl = HslColor(0, 0, 0)
    var enabled = true
    var onMove: (HslColor) -> Unit = {}
    var onMoved: () -> Unit = {}

    /** Moves the ring in one go, as a key and TalkBack do. False where it is there already. */
    fun once(s: Int, l: Int): Boolean {
        val after = HslColor(hsl.h, s.coerceIn(0, 100), l.coerceIn(0, 100))
        if (!enabled || after == hsl) return false
        onMove(after)
        onMoved()
        return true
    }

    fun by(s: Int, l: Int): Boolean = once(hsl.s + s, hsl.l + l)

    /** The arrows the way they point, in either reading direction, as React's: the square does not turn. */
    fun key(event: KeyEvent): Boolean {
        if (!enabled) return false
        val pace = if (event.isShiftPressed) 10 else 1
        val (s, l) = when (event.key) {
            Key.DirectionRight -> pace to 0
            Key.DirectionLeft -> -pace to 0
            Key.DirectionUp -> 0 to pace
            Key.DirectionDown -> 0 to -pace
            else -> return false
        }
        if (event.type == KeyEventType.KeyDown) by(s, l)
        return true
    }
}

/**
 * A press and all of its drag, which are the square's from the first touch:
 * the page and the sheet round it are left nothing of them to scroll by.
 */
private suspend fun PointerInputScope.point(moves: AreaMoves) = awaitEachGesture {
    val down = awaitFirstDown()
    if (!moves.enabled) return@awaitEachGesture
    var last = moves.hsl
    fun to(at: Offset) {
        // The app may have taken it away as it moved.
        if (!moves.enabled) return
        val next = colorAreaPoint(at, size, moves.hsl.h)
        if (next == last) return
        last = next
        moves.onMove(next)
    }
    try {
        down.consume()
        to(down.position)
        while (true) {
            // Another finger's are not looked at.
            val change = awaitPointerEvent().changes.firstOrNull { it.id == down.id } ?: break
            change.consume()
            if (!change.pressed) break
            to(change.position)
        }
    } finally {
        moves.onMoved()
    }
}

/** The saturation and the lightness at a point of the square's box, React's `colorPickerAreaPoint`: past an edge, that edge's. */
internal fun colorAreaPoint(at: Offset, size: IntSize, hue: Int): HslColor = HslColor(
    h = hue,
    s = (at.x.toDouble() / size.width * 100).coerceIn(0.0, 100.0).roundToInt(),
    l = (100 - at.y.toDouble() / size.height * 100).coerceIn(0.0, 100.0).roundToInt()
)
