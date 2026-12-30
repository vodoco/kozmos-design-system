package com.kozmos.components.splitbutton

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuDefaults
import androidx.compose.material3.minimumInteractiveComponentSize
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Divider
import com.kozmos.tokens.KozmosThemeTokens
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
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
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.KozmosFillStates
import com.kozmos.components.KozmosFillSurface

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
 * A split button's menu rows (GAP-168): each item Material's
 * DropdownMenuItem, its icon as the leading icon, each separator a divider,
 * then the custom content. [close] closes the menu, after an item runs.
 */
@Composable
internal fun ColumnScope.KozmosSplitButtonMenuRows(
    menuItems: List<KozmosSplitContextMenuEntry>,
    close: () -> Unit,
    menuContent: (@Composable ColumnScope.(close: () -> Unit) -> Unit)? = null
) {
    menuItems.forEach { entry ->
        when (entry) {
            is KozmosSplitContextMenuItem -> DropdownMenuItem(
                text = { Text(entry.label) },
                leadingIcon = entry.icon,
                enabled = entry.enabled,
                colors = MenuDefaults.itemColors(
                    disabledTextColor = KozmosDisabled.Ink,
                    disabledLeadingIconColor = KozmosDisabled.Ink
                ),
                onClick = {
                    entry.onClick()
                    close()
                }
            )
            KozmosSplitContextMenuSeparator -> Divider(
                modifier = Modifier.padding(vertical = KozmosDimensions.primitivesLayoutSpacing50),
                color = KozmosThemeTokens.semanticsBorderSubtle
            )
        }
    }
    menuContent?.invoke(this, close)
}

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
    /**
     * Custom content drawn after [menuItems] (GAP-168): Material's
     * DropdownMenuItem, or anything a column holds. It is given the
     * function that closes the menu. Last, so a call by position still
     * compiles.
     */
    menuContent: (@Composable ColumnScope.(close: () -> Unit) -> Unit)? = null
) {
    var expanded by remember { mutableStateOf(false) }
    // Both halves are a filled Button: the theme fill with the theme
    // foreground on it, the same in both themes (decision 59).
    // background/0 turned black on it in the dark.
    val mainSource = mainInteractionSource ?: remember { MutableInteractionSource() }
    val menuSource = menuInteractionSource ?: remember { MutableInteractionSource() }

    // Each half is Kozmos's own filled surface, as Button's fill is: pressed,
    // focused or hovered it is the tokens' own step with no ripple over the
    // fill, on any Material version, React's ring shows focus, and a quick tap
    // is still drawn pressed.
    // The outer corners are the control radius, 16, as React's
    // rounded-control halves and SwiftUI's are.
    val corner = KozmosDimensions.semanticsRadiusControl
    val square = KozmosDimensions.semanticsRadiusNone
    // Android's 48 is kept round both halves: round each, it would part them.
    SplitHalves(modifier = modifier.minimumInteractiveComponentSize()) {
        KozmosFillSurface(
            onClick = onMainClick,
            modifier = Modifier,
            enabled = enabled,
            shape = RoundedCornerShape(topStart = corner, bottomStart = corner, topEnd = square, bottomEnd = square),
            fill = KozmosFillStates.themed,
            interactionSource = mainSource,
            reservesTarget = false
        ) {
            Row(
                // Button's height and its room round its words; the line is
                // the half's own, after that room.
                modifier = Modifier
                    .splitLine(LocalContentColor.current)
                    .defaultMinSize(minHeight = SplitSide)
                    .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing200, vertical = KozmosDimensions.primitivesLayoutSpacing100)
                    .padding(end = SplitLineWidth),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(label, style = MaterialTheme.typography.labelLarge, textAlign = TextAlign.Center)
            }
        }
        KozmosFillSurface(
            onClick = { expanded = true },
            modifier = Modifier,
            enabled = enabled,
            shape = RoundedCornerShape(topStart = square, bottomStart = square, topEnd = corner, bottomEnd = corner),
            fill = KozmosFillStates.themed,
            interactionSource = menuSource,
            reservesTarget = false
        ) {
            Box(
                Modifier.defaultMinSize(minWidth = SplitSide, minHeight = SplitSide).padding(horizontal = SplitCaretRoom),
                contentAlignment = Alignment.Center
            ) {
                // 16, and larger with the reader's font size as the words
                // are, its half growing round it as theirs does.
                Icon(
                    KozmosPointrIcons.ChevronDown,
                    contentDescription = menuLabel,
                    modifier = Modifier.size(with(LocalDensity.current) { 16.sp.toDp() })
                )
                DropdownMenu(
                    expanded = expanded,
                    onDismissRequest = { expanded = false }
                ) {
                    KozmosSplitButtonMenuRows(menuItems, close = { expanded = false }, menuContent = menuContent)
                }
            }
        }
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
