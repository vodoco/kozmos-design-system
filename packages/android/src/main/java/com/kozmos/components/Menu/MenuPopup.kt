package com.kozmos.components.menu

import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.updateTransition
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.SemanticsPropertyReceiver
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.PopupPositionProvider
import com.kozmos.components.motion.KozmosTransitions
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosShadowPopup
import com.kozmos.components.surface.insideShadowRoom
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.components.surface.shadowRoom
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle

private val MenuShadow = KozmosShadowRole.Overlay

/** A menu's window, Menu's, ContextMenu's and SplitButton's (decision 307), round Kozmos's panel: see [KozmosPanelPopup]. */
@Composable
internal fun KozmosMenuPopup(
    expanded: Boolean,
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier,
    fromEnd: Boolean = false,
    gap: Dp = KozmosDimensions.primitivesLayoutSpacing50,
    level: KozmosMenuLevel? = null,
    content: @Composable ColumnScope.() -> Unit
) = KozmosPanelPopup(expanded, onDismissRequest, fromEnd, gap, level = level) { surface ->
    KozmosMenuPanel(modifier = modifier, surface = surface, scroll = level?.scroll ?: rememberScrollState(), content = content)
}

/**
 * The window of what pops up from a part, a menu's rows or a select's
 * options: Android's own popup, which takes the focus, closes on Back and on a
 * press outside, and is read by TalkBack as one, round a [panel] of Kozmos's,
 * which it fades and grows by the modifier it hands it. Material's
 * DropdownMenu has no parameter for its shadow, its corner or its line.
 *
 * It opens [gap] under what it is composed in, or under [anchor] where that is
 * known, from its start, or from its end where [fromEnd], and goes where
 * Material's would when that has no room, [margin] clear of the window's top
 * and bottom, and 16 of its sides ([KozmosPanelSideMargin]): the panel is given
 * no more width than that leaves, so its words take another line there.
 *
 * Where the panel shows a list of a menu's in place of another, which [level]
 * holds, Back goes back to the first, and the panel stays at the corner it
 * opened at, whatever the size of the one that comes.
 */
@Composable
internal fun KozmosPanelPopup(
    expanded: Boolean,
    onDismissRequest: () -> Unit,
    fromEnd: Boolean = false,
    gap: Dp = KozmosDimensions.primitivesLayoutSpacing50,
    margin: Dp = KozmosPanelWindowMargin,
    anchor: () -> IntRect? = { null },
    level: KozmosMenuLevel? = null,
    panel: @Composable (surface: Modifier) -> Unit
) {
    // Still here while it fades away.
    val open = remember { MutableTransitionState(false) }
    open.targetState = expanded
    if (!open.currentState && !open.targetState) return

    var corner by remember { mutableStateOf(TransformOrigin.Center) }
    val density = LocalDensity.current
    val position = remember(density, fromEnd, gap, margin, anchor, level) {
        with(density) {
            KozmosMenuPosition(gap.roundToPx(), margin.roundToPx(), KozmosPanelSideMargin.roundToPx(), fromEnd, anchor, { level?.changed == true }) { corner = it }
        }
    }
    val animationsOn = rememberKozmosAnimationsOn()
    KozmosShadowPopup(MenuShadow, position, onDismissRequest, onBack = level?.let { it::back }) {
        val shown by updateTransition(open, label = "menu").animateFloat(
            transitionSpec = { if (animationsOn) KozmosTransitions.quick() else snap() },
            label = "shown"
        ) { if (it) 1f else 0f }
        Box(Modifier.insideWindowsSides()) {
            panel(
                // The fade's layer has room for the shadow, which it cut.
                Modifier
                    .shadowRoom(MenuShadow)
                    .graphicsLayer {
                        alpha = shown
                        scaleX = 0.95f + 0.05f * shown
                        scaleY = scaleX
                        transformOrigin = corner
                    }
                    .insideShadowRoom(MenuShadow)
            )
        }
    }
}

/**
 * The panel a menu's rows are in, as React's and Figma's: background/0 on the
 * control's corner with a subtle line, 12 round its rows, 128 wide at least
 * and as wide as the widest of them. Taller than its window, it scrolls.
 */
@Composable
internal fun KozmosMenuPanel(
    modifier: Modifier = Modifier,
    surface: Modifier = Modifier,
    scroll: ScrollState = rememberScrollState(),
    content: @Composable ColumnScope.() -> Unit
) = KozmosMenuSurface(surface) {
    Column(
        modifier = modifier
            .widthIn(min = KozmosPanelMinWidth)
            .kozmosInsideEdge()
            .width(IntrinsicSize.Max)
            .verticalScroll(scroll)
            .padding(KozmosDimensions.primitivesLayoutSpacing150),
        content = content
    )
}

/** What a menu's panel is drawn on, its line and its shadow, on the control's [corner], or a panel's where it holds a field. */
@Composable
internal fun KozmosMenuSurface(
    modifier: Modifier = Modifier,
    corner: Dp = KozmosDimensions.semanticsRadiusControl,
    content: @Composable () -> Unit
) {
    val shape = RoundedCornerShape(corner)
    Surface(
        modifier = modifier.kozmosShadow(MenuShadow, shape),
        shape = shape,
        color = KozmosThemeTokens.primitivesColorsBackground0,
        contentColor = KozmosInk.Default,
        border = BorderStroke(1.dp, KozmosThemeTokens.semanticsBorderSubtle),
        content = content
    )
}

/**
 * One row of a menu: its words 8 in on a marker's corner, 48 tall, Android's
 * target, where the web's is 44. [mark] stands in the 14 before the words of a
 * menu whose rows can be ticked, with 8 before it and 10 after; [icon] takes
 * 16 with 8 after it; [end] is at the row's end, 8 after the words or more.
 * [state] is what TalkBack hears of a row that is ticked or not, as its mark
 * is drawn and says nothing; [name] is what it hears for the words, where
 * they say less than what is drawn.
 */
@Composable
internal fun KozmosMenuRow(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    clickLabel: String? = null,
    mark: (@Composable () -> Unit)? = null,
    icon: (@Composable () -> Unit)? = null,
    end: (@Composable () -> Unit)? = null,
    state: (SemanticsPropertyReceiver.() -> Unit)? = null,
    name: String? = null
) {
    val gap = KozmosDimensions.primitivesLayoutSpacing100
    CompositionLocalProvider(LocalContentColor provides if (enabled) KozmosInk.Default else KozmosDisabled.Ink) {
        Row(
            modifier = modifier
                .clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusMarker))
                // Guarded too: in Compose 1.6 a disabled node's semantics
                // click still runs its handler.
                .clickable(enabled = enabled, onClickLabel = clickLabel) { if (enabled) onClick() }
                .then(if (state == null) Modifier else Modifier.semantics(properties = state))
                .fillMaxWidth()
                .heightIn(min = 48.dp)
                .padding(horizontal = gap, vertical = KozmosDimensions.primitivesLayoutSpacing75),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (mark != null) {
                Box(Modifier.padding(end = MenuMarkGap).size(MenuMarkRoom), contentAlignment = Alignment.Center) { mark() }
            }
            if (icon != null) {
                // Whatever the icon's own size, it is drawn 16.
                Box(Modifier.padding(end = gap).size(16.dp), propagateMinConstraints = true) { icon() }
            }
            // On the words, not the row, whose name Compose 1.6 has read and then the words.
            val named = if (name == null) Modifier else Modifier.semantics { contentDescription = name }
            Text(text, modifier = Modifier.weight(1f).then(named), style = kozmosTextStyle(14.sp, weight = FontWeight.Normal))
            if (end != null) {
                Row(
                    modifier = Modifier.padding(start = gap),
                    horizontalArrangement = Arrangement.spacedBy(gap),
                    verticalAlignment = Alignment.CenterVertically
                ) { end() }
            }
        }
    }
}

/** What a row's mark stands in, and what is between it and the words: they start 32 in. */
private val MenuMarkRoom = 14.dp
private val MenuMarkGap = 10.dp

/** The name of a menu's rows, over them: words, which take no press. [inset], they start where a ticked row's do. */
@Composable
internal fun KozmosMenuLabel(text: String, inset: Boolean = false) = Text(
    text,
    modifier = Modifier
        .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing100, vertical = KozmosDimensions.primitivesLayoutSpacing75)
        .padding(start = if (inset) MenuMarkRoom + MenuMarkGap else 0.dp),
    style = kozmosTextStyle(14.sp, weight = FontWeight.SemiBold),
    color = KozmosInk.Default
)

/** A line between rows, 4 over it and under it, and 4 past them at each end: 8 in from the panel's own line. */
@Composable
internal fun KozmosMenuSeparator() {
    val color = KozmosThemeTokens.semanticsBorderSubtle
    Box(
        Modifier
            .padding(vertical = KozmosDimensions.primitivesLayoutSpacing50)
            .fillMaxWidth()
            .height(1.dp)
            .drawBehind {
                val past = KozmosDimensions.primitivesLayoutSpacing50.toPx()
                drawRect(color, Offset(-past, 0f), Size(size.width + 2 * past, size.height))
            }
    )
}

/** What pops up is this wide at least, as the web's `min-w-32`. */
internal val KozmosPanelMinWidth = 128.dp

/** What a menu keeps between itself and the window's top and bottom, as Material's does. */
internal val KozmosPanelWindowMargin = 48.dp

/** What a panel keeps between itself and the window's sides, as a page's own contents do. */
internal val KozmosPanelSideMargin = KozmosDimensions.primitivesLayoutSpacing200

/** No wider than the window less [KozmosPanelSideMargin] at each side. */
private fun Modifier.insideWindowsSides(): Modifier = layout { measurable, constraints ->
    val room = (constraints.maxWidth - 2 * KozmosPanelSideMargin.roundToPx()).coerceAtLeast(0)
    val panel = measurable.measure(if (constraints.hasBoundedWidth) constraints.copy(minWidth = minOf(constraints.minWidth, room), maxWidth = room) else constraints)
    layout(panel.width, panel.height) { panel.place(0, 0) }
}

/**
 * Where a menu opens: under its [anchor], or what it is composed in where that
 * is not known, from the anchor's start, or its end where [fromEnd]; from the
 * other side where that passes the window; and over the anchor where there is
 * no room under it. The order, and the [margin] kept over and under, are
 * Material's own menu's. Nearer the window's sides than [side], it comes in
 * from them. [onPlaced] hears which of its corners is at the anchor, from
 * which it grows.
 *
 * Once [keepsCorner], a menu whose contents change its size stays on the side
 * of the anchor it was put, though another has room now, and moves only as
 * far as the window makes it.
 */
internal class KozmosMenuPosition(
    private val gap: Int,
    private val margin: Int,
    private val side: Int,
    private val fromEnd: Boolean,
    private val anchor: () -> IntRect? = { null },
    private val keepsCorner: () -> Boolean = { false },
    private val onPlaced: (TransformOrigin) -> Unit = {}
) : PopupPositionProvider {
    /** Where it was put for this anchor and window: at which side, and by which of the places under and over, or at none, [y]. */
    private class Place(val from: IntRect, val window: IntSize, val atRight: Boolean, val row: Int, val y: Int)

    private var place: Place? = null

    override fun calculatePosition(
        anchorBounds: IntRect,
        windowSize: IntSize,
        layoutDirection: LayoutDirection,
        popupContentSize: IntSize
    ): IntOffset {
        val from = anchor() ?: anchorBounds
        val fromLeft = from.left
        val fromRight = from.right - popupContentSize.width
        val startsLeft = (layoutDirection == LayoutDirection.Ltr) != fromEnd
        val starts = if (startsLeft) listOf(fromLeft, fromRight) else listOf(fromRight, fromLeft)
        val kept = place?.takeIf { keepsCorner() && it.from == from && it.window == windowSize }
        val at = if (kept != null) { if (kept.atRight) fromRight else fromLeft }
        else starts.firstOrNull { it >= 0 && it + popupContentSize.width <= windowSize.width } ?: starts.first()
        // In from the side it is too near: moved to the anchor's other side
        // instead, a list would leave its field's start for a few points.
        val x = at.coerceIn(side, maxOf(side, windowSize.width - side - popupContentSize.width))

        val under = maxOf(from.bottom + gap, margin)
        val over = from.top - gap - popupContentSize.height
        val lowest = windowSize.height - popupContentSize.height - margin
        val rows = listOf(under, over, from.top - popupContentSize.height / 2, lowest)
        val row = kept?.row ?: rows.indexOfFirst { it in margin..lowest }
        val y = when {
            row == -1 -> kept?.y ?: over
            kept != null -> rows[row].coerceIn(margin, maxOf(margin, lowest))
            else -> rows[row]
        }
        // As wide as the anchor, it is at both its sides: it grows from its start.
        if (kept == null) place = Place(from, windowSize, if (fromLeft == fromRight) !startsLeft else at == fromRight, row, y)

        onPlaced(TransformOrigin(if (at == fromRight && at != fromLeft) 1f else 0f, if (row == 1 || row == -1) 1f else 0f))
        return IntOffset(x, y)
    }
}
