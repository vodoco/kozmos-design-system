package com.kozmos.components.navigationitem

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.KozmosAIColors
import com.kozmos.components.KozmosAIMark
import com.kozmos.components.counter.kozmosCountPill
import com.kozmos.components.iconbutton.iconButtonCounterStyle
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.onItsLine

enum class KozmosNavigationItemPlacement {
    Top,
    Side,
    Rail
}

/**
 * How roomy a top or side item is. A rail item has one size and draws the
 * same with [Compact] as without it: the 64dp compact tile is retired, and a
 * rail item fills its rail (decision 42).
 */
enum class KozmosNavigationItemDensity {
    Default,
    Compact
}

enum class KozmosNavigationItemContent {
    Label,
    IconLabel,
    IconOnly,
    Badge,
    Trailing
}

enum class KozmosNavigationItemState {
    Default,
    Hover,
    Selected,
    Focus,
    Disabled
}

/** How an item draws its badge, as React's `badgeVariant` (GAP-504). */
enum class KozmosNavigationItemBadgeVariant {
    /** A pill after the label, where `content` is Badge. A rail draws none. */
    Pill,

    /**
     * In a rail, a Counter on the icon's top end corner: "3" or "99+". It
     * grows away from the icon, and over more of it only where a large font
     * size leaves the item no room beside it.
     */
    Count,

    /** In a rail, a dot on the icon's top end corner, which stands for the badge's words. */
    Dot
}

/** What an item is for, as React's `variant` (GAP-529). */
enum class KozmosNavigationItemVariant {
    Default,

    /**
     * The assistant's place: its icon, and the bar of a selected rail item,
     * have the six colours of KozmosAISearchButton's ring. Its words, its
     * badge and its states are every item's.
     */
    Ai
}

/**
 * @param variant [KozmosNavigationItemVariant.Ai] for the assistant's place
 *   (GAP-529). Give it any icon drawn in the content's colour; one with
 *   colours of its own keeps them.
 * @param badgeVariant How [badge] is drawn (GAP-504). Count and Dot draw it on
 *   the icon's corner of a rail item that shows its icon, whatever else
 *   [content] says; elsewhere the badge is the pill. TalkBack reads the badge
 *   after the item's name, "Notifications, 3": a dot is not drawn with words,
 *   so give it what it means, `badge = { Text("New reply") }`. Pass no badge
 *   when there is nothing to show.
 */
@Composable
fun KozmosNavigationItem(
    label: String? = null,
    modifier: Modifier = Modifier,
    placement: KozmosNavigationItemPlacement = KozmosNavigationItemPlacement.Side,
    density: KozmosNavigationItemDensity = KozmosNavigationItemDensity.Default,
    content: KozmosNavigationItemContent = KozmosNavigationItemContent.Label,
    state: KozmosNavigationItemState = KozmosNavigationItemState.Default,
    selected: Boolean = false,
    enabled: Boolean = true,
    focusVisible: Boolean = false,
    onClick: () -> Unit = {},
    icon: (@Composable () -> Unit)? = null,
    badge: (@Composable () -> Unit)? = null,
    badgeVariant: KozmosNavigationItemBadgeVariant = KozmosNavigationItemBadgeVariant.Pill,
    variant: KozmosNavigationItemVariant = KozmosNavigationItemVariant.Default,
    trailing: (@Composable () -> Unit)? = null
) {
    val isSelected = selected || state == KozmosNavigationItemState.Selected
    val isDisabled = !enabled || state == KozmosNavigationItemState.Disabled
    val isFocusVisible = focusVisible || state == KozmosNavigationItemState.Focus
    val isRail = placement == KozmosNavigationItemPlacement.Rail
    // Decision 42: a rail item is the dashboard side menu's. It fills its
    // rail, a 96dp one, and grows with its label, with no size of its own and
    // no compact size (density sizes top and side items only). It is square,
    // so its selected bar runs the whole height of its end edge.
    val shape = if (isRail) RectangleShape else RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    // A side item fills its list, but one that shows only its icon is a 44
    // square, as iOS's is: filling, it pushed the next one out of a row.
    val isSideIcon = placement == KozmosNavigationItemPlacement.Side && content == KozmosNavigationItemContent.IconOnly
    val sizeModifier = when (placement) {
        KozmosNavigationItemPlacement.Side ->
            if (isSideIcon) Modifier.defaultMinSize(44.dp, 44.dp) else Modifier.fillMaxWidth().defaultMinSize(minHeight = 44.dp)
        KozmosNavigationItemPlacement.Rail -> Modifier.fillMaxWidth()
        KozmosNavigationItemPlacement.Top -> Modifier.defaultMinSize(minHeight = 44.dp)
    }
    // Selected, a rail item is theme/600 on theme/0, the lightest theme step:
    // a pair the contrast contract holds at 4.5:1 in both themes. (Theme/500
    // is one colour in both, and on dark theme/0 it would be 2.9:1.) At rest
    // it is foreground/400, the muted foreground.
    val backgroundColor = when {
        isRail && isSelected -> KozmosThemeTokens.primitivesColorsTheme0
        // Selected keeps background/100, as React's does: its theme 600 label
        // reads 3.83:1 on the dark hover fill: the owner's ruling of 9 Nov
        // (decision 173; contrast-contract.json's hoverFillExceptions).
        isSelected || state == KozmosNavigationItemState.Focus ->
            KozmosThemeTokens.primitivesColorsBackground100
        // Hovered, the hover fill: background/100 in light, one step further
        // in dark, where background/100 is 1.19:1 on the page (GAP-228,
        // decision 173).
        state == KozmosNavigationItemState.Hover -> KozmosThemeTokens.semanticsHoverFill
        else -> Color.Transparent
    }
    val contentColor = when {
        // At rest a rail's item is already the disabled ink's grey.
        isDisabled -> if (isRail) KozmosDisabled.QuietInk else KozmosDisabled.Ink
        isRail && isSelected -> KozmosThemeTokens.primitivesColorsTheme600
        isRail -> KozmosThemeTokens.primitivesColorsForeground400
        // Theme-coloured text on a surface is theme/600 (decision 59).
        isSelected -> KozmosThemeTokens.primitivesColorsTheme600
        else -> KozmosInk.Default
    }
    val horizontalPadding = when {
        isRail -> RailSidePadding
        // Half of what 44 leaves round a 20 icon, in either density.
        isSideIcon -> 12.dp
        density == KozmosNavigationItemDensity.Compact -> 10.dp
        else -> 12.dp
    }
    val verticalPadding = if (isRail) RailPadding else 8.dp
    // Disabled, the assistant's place is the disabled grey, as any other.
    val assistants = variant == KozmosNavigationItemVariant.Ai && !isDisabled
    val bar = if (assistants) KozmosAIColors.up(KozmosAIColors.mark) else SolidColor(KozmosThemeTokens.primitivesColorsTheme600)
    val drawnIcon: (@Composable () -> Unit)? = if (assistants && icon != null) ({ KozmosAIMark(icon = icon) }) else icon

    val rootModifier = modifier
        .then(sizeModifier)
        .clip(shape)
        .background(backgroundColor, shape)
        .then(
            // The selected rail item's 2dp bar, down its end edge: the right,
            // and the left right to left.
            if (isRail && isSelected) {
                Modifier.drawWithContent {
                    drawContent()
                    val across = 2.dp.toPx()
                    drawRect(
                        brush = bar,
                        topLeft = Offset(if (layoutDirection == LayoutDirection.Ltr) size.width - across else 0f, 0f),
                        size = Size(across, size.height)
                    )
                }
            } else {
                Modifier
            }
        )
        .then(
            if (isFocusVisible) {
                Modifier.border(2.dp, KozmosThemeTokens.primitivesColorsTheme600, shape)
            } else {
                Modifier
            }
        )
        .clickable(
            enabled = !isDisabled,
            role = Role.Button,
            onClick = onClick
        )
        .semantics {
            if (isSelected) this.selected = true
            if (isDisabled) disabled()
        }
        .padding(horizontal = horizontalPadding, vertical = verticalPadding)

    CompositionLocalProvider(LocalContentColor provides contentColor) {
        if (placement == KozmosNavigationItemPlacement.Rail) {
            RailNavigationItemContent(
                label = label,
                content = content,
                icon = drawnIcon,
                mark = badge?.takeIf { badgeVariant != KozmosNavigationItemBadgeVariant.Pill },
                dot = badgeVariant == KozmosNavigationItemBadgeVariant.Dot,
                disabled = isDisabled,
                modifier = rootModifier
            )
        } else {
            RowNavigationItemContent(
                label = label,
                placement = placement,
                content = content,
                icon = drawnIcon,
                badge = badge,
                trailing = trailing,
                modifier = rootModifier
            )
        }
    }
}

/** The signature before `badgeVariant` (GAP-504), kept for a call that passes everything by position. */
@Composable
fun KozmosNavigationItem(
    label: String?,
    modifier: Modifier,
    placement: KozmosNavigationItemPlacement,
    density: KozmosNavigationItemDensity,
    content: KozmosNavigationItemContent,
    state: KozmosNavigationItemState,
    selected: Boolean,
    enabled: Boolean,
    focusVisible: Boolean,
    onClick: () -> Unit,
    icon: (@Composable () -> Unit)?,
    badge: (@Composable () -> Unit)?,
    trailing: (@Composable () -> Unit)?
) = KozmosNavigationItem(
    label, modifier, placement, density, content, state, selected, enabled, focusVisible, onClick, icon, badge,
    badgeVariant = KozmosNavigationItemBadgeVariant.Pill, trailing = trailing
)

/** The signature before `variant` (GAP-529), kept for a call that passes everything by position. */
@Composable
fun KozmosNavigationItem(
    label: String?,
    modifier: Modifier,
    placement: KozmosNavigationItemPlacement,
    density: KozmosNavigationItemDensity,
    content: KozmosNavigationItemContent,
    state: KozmosNavigationItemState,
    selected: Boolean,
    enabled: Boolean,
    focusVisible: Boolean,
    onClick: () -> Unit,
    icon: (@Composable () -> Unit)?,
    badge: (@Composable () -> Unit)?,
    badgeVariant: KozmosNavigationItemBadgeVariant,
    trailing: (@Composable () -> Unit)?
) = KozmosNavigationItem(
    label, modifier, placement, density, content, state, selected, enabled, focusVisible, onClick, icon, badge,
    badgeVariant, variant = KozmosNavigationItemVariant.Default, trailing = trailing
)

@Composable
private fun RowNavigationItemContent(
    label: String?,
    placement: KozmosNavigationItemPlacement,
    content: KozmosNavigationItemContent,
    icon: (@Composable () -> Unit)?,
    badge: (@Composable () -> Unit)?,
    trailing: (@Composable () -> Unit)?,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (shouldRenderIcon(content) && icon != null) {
            Box(
                modifier = Modifier.size(20.dp),
                contentAlignment = Alignment.Center
            ) {
                icon()
            }
        }

        if (shouldRenderLabel(content) && label != null) {
            Text(
                text = label,
                modifier = if (placement == KozmosNavigationItemPlacement.Side) Modifier.weight(1f) else Modifier,
                color = LocalContentColor.current,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Medium
            )
        }

        if (content == KozmosNavigationItemContent.Badge && badge != null) {
            Box(
                modifier = Modifier
                    .defaultMinSize(minHeight = 20.dp)
                    .clip(RoundedCornerShape(999.dp))
                    .background(KozmosThemeTokens.primitivesColorsBackground0)
                    .border(1.dp, KozmosThemeTokens.primitivesColorsBackground200, RoundedCornerShape(999.dp))
                    .padding(horizontal = 6.dp),
                contentAlignment = Alignment.Center
            ) {
                // 12/20 medium, as React's badge slot.
                CompositionLocalProvider(
                    LocalContentColor provides KozmosInk.Default,
                    LocalTextStyle provides MaterialTheme.typography.labelMedium.copy(lineHeight = 20.sp)
                ) {
                    badge()
                }
            }
        }

        if (content == KozmosNavigationItemContent.Trailing && trailing != null) {
            CompositionLocalProvider(LocalContentColor provides KozmosThemeTokens.primitivesColorsForeground400) {
                trailing()
            }
        }
    }
}

@Composable
private fun RailNavigationItemContent(
    label: String?,
    content: KozmosNavigationItemContent,
    icon: (@Composable () -> Unit)?,
    mark: (@Composable () -> Unit)?,
    dot: Boolean,
    disabled: Boolean,
    modifier: Modifier = Modifier
) {
    val drawnIcon = icon.takeIf { shouldRenderIcon(content) }
    val drawnLabel = label.takeIf { shouldRenderLabel(content) }
    val drawnMark = mark.takeIf { drawnIcon != null }
    // A 24dp icon 6dp above the label, centred both ways, as React and iOS
    // centre theirs: given more height than they need, they sit in the middle
    // rather than at the top.
    Column(
        modifier = modifier,
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(RailIconGap, Alignment.CenterVertically)
    ) {
        if (drawnIcon != null) {
            RailMarked(drawnMark.takeIf { drawnLabel == null }, dot, disabled, iconUp = 0.dp) {
                Box(
                    modifier = Modifier.size(RailIconSize),
                    contentAlignment = Alignment.Center
                ) {
                    drawnIcon()
                }
            }
        }

        if (drawnLabel != null) {
            // Every rail item's label is labelSmall at regular weight, 11sp,
            // on 14sp lines and up to two of them, as React's is 11px on 14px;
            // a third line is cut at the end of the second. The lines are set
            // as CSS sets them, the leading split evenly above and below each
            // (onItsLine), under any theme's scale: two lines are 28.
            RailMarked(drawnMark, dot, disabled, iconUp = RailIconSize + RailIconGap) {
                Text(
                    text = drawnLabel,
                    color = LocalContentColor.current,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                    textAlign = TextAlign.Center,
                    lineHeight = 14.sp,
                    style = MaterialTheme.typography.labelSmall.onItsLine(),
                    fontWeight = FontWeight.Normal
                )
            }
        }
    }
}

/**
 * The last of a rail item's icon and label, and with it the badge on the
 * icon's corner (GAP-504), the icon's top being [iconUp] over this one's. The
 * badge is laid out under it and drawn up on the icon, so that TalkBack, which
 * reads an item's words from the top down, reads the badge after the name.
 */
@Composable
private fun RailMarked(
    mark: (@Composable () -> Unit)?,
    dot: Boolean,
    disabled: Boolean,
    iconUp: Dp,
    content: @Composable () -> Unit
) {
    if (mark == null) return content()
    var up by remember { mutableIntStateOf(0) }
    Layout(content = {
        content()
        Box(Modifier.drawWithContent { translate(top = -up.toFloat()) { this@drawWithContent.drawContent() } }) {
            if (dot) RailDot(disabled, mark) else RailCount(disabled, mark)
        }
    }) { measurables, constraints ->
        val held = measurables[0].measure(constraints)
        val hung = measurables[1].measure(Constraints())
        // A count hangs from its start edge, 16 across the icon and 8 down it,
        // and one grown by a large font size goes up, to the item's own top,
        // before it goes further down, and one too wide for what is left of the
        // item comes in from its end. A dot is 2 past the corner.
        val fromTop = if (dot) (-2).dp.roundToPx() else maxOf(8.dp.roundToPx() - hung.height, -RailPadding.roundToPx())
        val room = if (constraints.hasBoundedWidth) constraints.maxWidth / 2 + RailSidePadding.roundToPx() else Constraints.Infinity
        val fromCentre = minOf((if (dot) 6.dp else 4.dp).roundToPx(), room - hung.width)
        up = held.height + iconUp.roundToPx() - fromTop
        layout(held.width, held.height) {
            held.place(0, 0)
            hung.placeRelative(held.width / 2 + fromCentre, held.height)
        }
    }
}

/** Counter's Brand pill at Sm, as IconButton's count is; disabled, the disabled grey. */
@Composable
private fun RailCount(disabled: Boolean, badge: @Composable () -> Unit) {
    val fill = if (disabled) KozmosDisabled.Fill else KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle
    val ink = if (disabled) KozmosDisabled.Ink else KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle
    Box(
        modifier = Modifier.kozmosCountPill(18.dp).background(fill, CircleShape).padding(horizontal = 5.dp),
        contentAlignment = Alignment.Center
    ) {
        CompositionLocalProvider(LocalContentColor provides ink, LocalTextStyle provides iconButtonCounterStyle(), content = badge)
    }
}

/** A dot of 8. The words it stands for are there for TalkBack, and not drawn. */
@Composable
private fun RailDot(disabled: Boolean, badge: @Composable () -> Unit) {
    val fill = if (disabled) LocalContentColor.current else KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle
    Box(Modifier.size(8.dp).background(fill, CircleShape).drawWithContent { }) { badge() }
}

/** A rail item's icon, what stands between it and the label, and over it. */
private val RailIconSize = 24.dp
private val RailIconGap = 6.dp
private val RailPadding = 16.dp
private val RailSidePadding = 8.dp

private fun shouldRenderIcon(content: KozmosNavigationItemContent): Boolean {
    return content != KozmosNavigationItemContent.Label
}

private fun shouldRenderLabel(content: KozmosNavigationItemContent): Boolean {
    return content != KozmosNavigationItemContent.IconOnly
}
