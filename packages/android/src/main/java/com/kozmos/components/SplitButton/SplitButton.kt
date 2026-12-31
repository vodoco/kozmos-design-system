package com.kozmos.components.splitbutton

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.minimumInteractiveComponentSize
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.ripple.rememberRipple
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.KozmosAIColors
import com.kozmos.components.KozmosAIMark
import com.kozmos.components.KozmosClickableSurface
import com.kozmos.components.KozmosFillStates
import com.kozmos.components.KozmosFillSurface
import com.kozmos.components.button.KozmosButtonSize
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.button.kozmosButtonClick
import com.kozmos.components.menu.KozmosMenuPopup
import com.kozmos.components.menu.KozmosMenuRow
import com.kozmos.components.menu.KozmosMenuSeparator
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosSurfaceDefaults
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosThemeTokens

/** An entry in a split button's menu (GAP-168): an item or a separator. */
sealed interface KozmosSplitContextMenuEntry

/**
 * An action in a split button's menu, as React's `menuItems` (GAP-168):
 * [icon] before its words, which are its name, and [enabled] false to grey
 * it, which TalkBack says is disabled and a click does not run.
 */
data class KozmosSplitContextMenuItem(
    val label: String,
    val icon: (@Composable () -> Unit)? = null,
    val enabled: Boolean = true,
    // Last, so `KozmosSplitContextMenuItem("Save draft") { … }` still compiles.
    val onClick: () -> Unit
) : KozmosSplitContextMenuEntry {
    /** The item as it was before GAP-168: its words and what it runs. */
    constructor(label: String, onClick: () -> Unit) : this(label, null, true, onClick)
}

/** A line between groups of items in a split button's menu (GAP-168). */
data object KozmosSplitContextMenuSeparator : KozmosSplitContextMenuEntry

/**
 * A split button's menu rows (GAP-168), Menu's own: each item with its icon
 * before its words, each separator a line, then the custom content. [close]
 * closes the menu, after an item runs.
 */
@Composable
internal fun ColumnScope.KozmosSplitButtonMenuRows(
    menuItems: List<KozmosSplitContextMenuEntry>,
    close: () -> Unit,
    menuContent: (@Composable ColumnScope.(close: () -> Unit) -> Unit)? = null
) {
    val trackEvent = LocalKozmosAnalytics.current
    menuItems.forEach { entry ->
        when (entry) {
            is KozmosSplitContextMenuItem -> KozmosMenuRow(
                text = entry.label,
                onClick = {
                    // Its menu's item, then its own, as React's.
                    trackEvent(KozmosAnalyticsEvent(component = "Menu", eventName = "menu_item_selected"))
                    trackEvent(KozmosAnalyticsEvent(component = "SplitButton", eventName = "split_button_menu_item_clicked", properties = mapOf("label" to entry.label)))
                    entry.onClick()
                    close()
                },
                enabled = entry.enabled,
                icon = entry.icon
            )
            KozmosSplitContextMenuSeparator -> KozmosMenuSeparator()
        }
    }
    menuContent?.invoke(this, close)
}

/**
 * A button and, beside it, the menu of what else it can do.
 *
 * [variant] and [size] are Button's (GAP-455), and dress both halves: the
 * size is the room beside the words, 16, 12 or 32, and every size is 44 tall.
 * [KozmosButtonSize.Icon] is drawn as the default, since the pair has words.
 * Ghost and Link have no fill, so a thin pale edge goes round the pair
 * (decision 327); Ai has its six colours round the pair, and the arrow in them;
 * Glass is for over a map or a picture.
 */
@Composable
fun KozmosSplitButton(
    label: String,
    onMainClick: () -> Unit,
    menuItems: List<KozmosSplitContextMenuEntry>,
    modifier: Modifier = Modifier,
    // The presses, focus and hover each half answers, as Material's own
    // parameter. Last, so a call by position still compiles.
    mainInteractionSource: MutableInteractionSource? = null,
    menuInteractionSource: MutableInteractionSource? = null,
    /**
     * What TalkBack calls the menu half, which shows only an arrow. "More
     * options" by default, as React's `menuLabel`; a product that translates
     * passes its own. Last, so a call by position still compiles.
     */
    menuLabel: String = "More options",
    // Last, so a call by position still compiles.
    enabled: Boolean = true,
    // Before the menu's content, so a trailing lambda is still that.
    variant: KozmosButtonVariant = KozmosButtonVariant.Default,
    size: KozmosButtonSize = KozmosButtonSize.Default,
    /**
     * Custom content drawn after [menuItems] (GAP-168): Material's
     * DropdownMenuItem, or anything a column holds. It is given the
     * function that closes the menu.
     */
    menuContent: (@Composable ColumnScope.(close: () -> Unit) -> Unit)? = null
) {
    val trackEvent = LocalKozmosAnalytics.current
    var expanded by remember { mutableStateOf(false) }
    val mainSource = mainInteractionSource ?: remember { MutableInteractionSource() }
    val menuSource = menuInteractionSource ?: remember { MutableInteractionSource() }

    val beside = when (size) {
        KozmosButtonSize.Sm -> KozmosDimensions.primitivesLayoutSpacing150
        KozmosButtonSize.Lg -> KozmosDimensions.primitivesLayoutSpacing400
        else -> KozmosDimensions.primitivesLayoutSpacing200
    }
    // The outer corners are the control radius, 16, as React's
    // rounded-control halves and SwiftUI's are.
    val corner = KozmosDimensions.semanticsRadiusControl
    val square = KozmosDimensions.semanticsRadiusNone
    // The assistant's edge goes once round the two halves; disabled, there is none.
    val assistants = variant == KozmosButtonVariant.Ai && enabled
    val round = if (assistants) Modifier.border(KozmosAIColors.EdgeWidth, KozmosAIColors.edge, RoundedCornerShape(corner)) else Modifier
    // Android's 48 is kept round both halves: round each, it would part them.
    SplitHalves(modifier = modifier.minimumInteractiveComponentSize().then(round)) {
        SplitHalf(
            variant = variant,
            main = true,
            onClick = {
                trackEvent(KozmosAnalyticsEvent(component = "SplitButton", eventName = "split_button_main_clicked"))
                onMainClick()
            },
            enabled = enabled,
            shape = RoundedCornerShape(topStart = corner, bottomStart = corner, topEnd = square, bottomEnd = square),
            source = mainSource
        ) {
            Row(
                // Button's height and its room round its words; the line is
                // the half's own, after that room.
                modifier = Modifier
                    .splitLine(LocalContentColor.current)
                    .defaultMinSize(minHeight = SplitSide)
                    .padding(horizontal = beside, vertical = KozmosDimensions.primitivesLayoutSpacing100)
                    .padding(end = SplitLineWidth),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(label, style = MaterialTheme.typography.labelLarge, textAlign = TextAlign.Center)
            }
        }
        // Its menu opens under the half that opens it, from its end, as React's.
        Box(propagateMinConstraints = true) {
            SplitHalf(
                variant = variant,
                main = false,
                onClick = kozmosButtonClick(variant.name.lowercase(), enabled = enabled) { expanded = true },
                enabled = enabled,
                shape = RoundedCornerShape(topStart = square, bottomStart = square, topEnd = corner, bottomEnd = corner),
                source = menuSource
            ) {
                Box(
                    Modifier.defaultMinSize(minWidth = SplitSide, minHeight = SplitSide).padding(horizontal = SplitCaretRoom),
                    contentAlignment = Alignment.Center
                ) {
                    // 16, and larger with the reader's font size as the words
                    // are, its half growing round it as theirs does.
                    val caret: @Composable () -> Unit = {
                        Icon(
                            KozmosPointrIcons.ChevronDown,
                            contentDescription = menuLabel,
                            modifier = Modifier.size(with(LocalDensity.current) { 16.sp.toDp() })
                        )
                    }
                    if (assistants) KozmosAIMark(icon = caret) else caret()
                }
            }
            KozmosMenuPopup(expanded, onDismissRequest = { expanded = false }, fromEnd = true) {
                KozmosSplitButtonMenuRows(menuItems, close = { expanded = false }, menuContent = menuContent)
            }
        }
    }
}

/** The call as it was before `variant` and `size`: one that passes all of it by position still compiles. */
@Composable
fun KozmosSplitButton(
    label: String,
    onMainClick: () -> Unit,
    menuItems: List<KozmosSplitContextMenuEntry>,
    modifier: Modifier,
    mainInteractionSource: MutableInteractionSource?,
    menuInteractionSource: MutableInteractionSource?,
    menuLabel: String,
    enabled: Boolean,
    menuContent: (@Composable ColumnScope.(close: () -> Unit) -> Unit)?
) = KozmosSplitButton(
    label, onMainClick, menuItems, modifier, mainInteractionSource, menuInteractionSource, menuLabel, enabled,
    KozmosButtonVariant.Default, KozmosButtonSize.Default, menuContent
)

/**
 * One half in Button's own look for its [variant]. A fill is Kozmos's own
 * surface, as Button's is: pressed, focused or hovered it is the tokens' own
 * step with no ripple over it, on any Material version, React's ring shows
 * focus, and a quick tap is still drawn pressed. The theme fill has the theme
 * foreground on it, the same in both themes (decision 59). The others answer
 * with a ripple. Disabled, it is the disabled pair (decision 197).
 */
@Composable
private fun SplitHalf(
    variant: KozmosButtonVariant,
    main: Boolean,
    onClick: () -> Unit,
    enabled: Boolean,
    shape: Shape,
    source: MutableInteractionSource,
    content: @Composable () -> Unit
) {
    val fill = when (variant) {
        KozmosButtonVariant.Default -> KozmosFillStates.themed
        KozmosButtonVariant.Destructive -> KozmosFillStates.danger
        KozmosButtonVariant.Secondary -> KozmosFillStates.neutral
        KozmosButtonVariant.Subtle -> KozmosFillStates.subtleThemed
        KozmosButtonVariant.Outline, KozmosButtonVariant.Ghost, KozmosButtonVariant.Link, KozmosButtonVariant.Glass, KozmosButtonVariant.Ai -> null
    }
    if (fill != null) {
        KozmosFillSurface(
            onClick = onClick,
            modifier = Modifier,
            enabled = enabled,
            shape = shape,
            fill = fill,
            interactionSource = source,
            reservesTarget = false,
            content = content
        )
        return
    }
    val ink = when {
        !enabled -> KozmosThemeTokens.semanticsDisabledForeground
        variant == KozmosButtonVariant.Glass || variant == KozmosButtonVariant.Ai -> KozmosInk.Default
        else -> KozmosThemeTokens.componentsSecondaryButtonsThemedButtonForegroundContentIdle
    }
    val edge = when (variant) {
        KozmosButtonVariant.Outline -> BorderStroke(1.dp, ink)
        KozmosButtonVariant.Glass -> KozmosSurfaceDefaults.border(KozmosSurfaceStyle.Glass)
        // Neither has a fill, so the line between the halves stood alone: one
        // thin pale edge round the pair, but for a disabled ghost, which has
        // the disabled fill (decision 327).
        KozmosButtonVariant.Ghost, KozmosButtonVariant.Link ->
            if (variant == KozmosButtonVariant.Ghost && !enabled) null else BorderStroke(1.dp, KozmosThemeTokens.semanticsBorderSubtle)
        else -> null
    }
    KozmosClickableSurface(
        onClick = onClick,
        modifier = Modifier,
        enabled = enabled,
        shape = shape,
        color = when {
            variant == KozmosButtonVariant.Outline -> KozmosThemeTokens.primitivesColorsBackground0
            variant == KozmosButtonVariant.Glass -> KozmosSurfaceDefaults.tint(KozmosSurfaceStyle.Glass)
            (variant == KozmosButtonVariant.Ghost || variant == KozmosButtonVariant.Ai) && !enabled -> KozmosThemeTokens.semanticsDisabledFill
            else -> Color.Transparent
        },
        contentColor = ink,
        interactionSource = source,
        indication = rememberRipple(),
        focusRing = false,
        reservesTarget = false
    ) {
        Box(if (edge == null) Modifier else Modifier.splitEdge(edge, main), propagateMinConstraints = true) { content() }
    }
}

/**
 * A half's edge, open where it meets the other: the pair has one edge round
 * it, and the line between the halves is [splitLine]'s.
 */
private fun Modifier.splitEdge(edge: BorderStroke, main: Boolean): Modifier = drawBehind {
    val width = edge.width.toPx()
    val corner = KozmosDimensions.semanticsRadiusControl.toPx()
    // Drawn on past the end that is open, and cut there.
    val past = 2 * corner
    val opensRight = main == (layoutDirection == LayoutDirection.Ltr)
    clipRect {
        drawRoundRect(
            brush = edge.brush,
            topLeft = Offset(width / 2 - if (opensRight) 0f else past, width / 2),
            size = Size(size.width - width + past, size.height - width),
            cornerRadius = CornerRadius(corner - width / 2),
            style = Stroke(width)
        )
    }
}

/** How tall both halves are, and how wide the menu's is: Button's height, a square target. */
private val SplitSide = 44.dp

/** Either side of the caret: 44 less its 16. */
private val SplitCaretRoom = 14.dp

private val SplitLineWidth = 1.dp

/**
 * The words' half and the menu's, meeting, at the height of the taller one
 * whatever the reader's font size makes the words. The menu's keeps its width,
 * and words too long for what is left wrap; in a row that scrolls sideways,
 * which has no width to share out, they take their own (a weight gave them
 * none, and they were not drawn).
 */
@Composable
private fun SplitHalves(modifier: Modifier, content: @Composable () -> Unit) = Layout(content, modifier) { (words, menu), constraints ->
    val menuWidth = menu.maxIntrinsicWidth(Constraints.Infinity)
    val room = if (constraints.hasBoundedWidth) (constraints.maxWidth - menuWidth).coerceAtLeast(0) else Constraints.Infinity
    val wordsWidth = words.maxIntrinsicWidth(Constraints.Infinity).coerceAtMost(room)
    val height = constraints.constrainHeight(maxOf(words.minIntrinsicHeight(wordsWidth), menu.minIntrinsicHeight(menuWidth)))
    val wordsHalf = words.measure(Constraints.fixed(wordsWidth, height))
    val menuHalf = menu.measure(Constraints.fixed(menuWidth, height))
    layout(constraints.constrainWidth(wordsHalf.width + menuHalf.width), height) {
        wordsHalf.placeRelative(0, 0)
        menuHalf.placeRelative(wordsHalf.width, 0)
    }
}

/**
 * The line between the halves: the main half's last dp, on its fill, in the
 * colour of its words at .32, so it follows the fill it is on, pressed or
 * disabled. A gap there showed the page.
 */
private fun Modifier.splitLine(ink: Color): Modifier = drawBehind {
    val width = SplitLineWidth.toPx()
    drawRect(
        color = ink.copy(alpha = 0.32f),
        topLeft = Offset(if (layoutDirection == LayoutDirection.Rtl) 0f else size.width - width, 0f),
        size = Size(width, size.height)
    )
}

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@Deprecated("Renamed KozmosSplitContextMenuEntry (decision 274)", ReplaceWith("KozmosSplitContextMenuEntry"))
typealias SplitContextMenuEntry = KozmosSplitContextMenuEntry

@Deprecated("Renamed KozmosSplitContextMenuItem (decision 274)", ReplaceWith("KozmosSplitContextMenuItem"))
typealias SplitContextMenuItem = KozmosSplitContextMenuItem

@Deprecated("Renamed KozmosSplitContextMenuSeparator (decision 274)", ReplaceWith("KozmosSplitContextMenuSeparator"))
typealias SplitContextMenuSeparator = KozmosSplitContextMenuSeparator
