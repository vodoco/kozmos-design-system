package com.kozmos.components.navigationitem

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType
import com.figma.code.connect.FigmaVariant
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconSize

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=861-7297")
class KozmosNavigationItemConnect {
    @FigmaProperty(FigmaType.Text, "Label Text")
    val label: String = "Overview"

    @FigmaProperty(FigmaType.Enum, "Placement")
    val placement: KozmosNavigationItemPlacement = Figma.mapping(
        "Top" to KozmosNavigationItemPlacement.Top,
        "Side" to KozmosNavigationItemPlacement.Side,
        "Rail" to KozmosNavigationItemPlacement.Rail
    )

    @FigmaProperty(FigmaType.Enum, "Density")
    val density: KozmosNavigationItemDensity = Figma.mapping(
        "Default" to KozmosNavigationItemDensity.Default,
        "Compact" to KozmosNavigationItemDensity.Compact
    )

    @FigmaProperty(FigmaType.Enum, "Content")
    val content: KozmosNavigationItemContent = Figma.mapping(
        "Label" to KozmosNavigationItemContent.Label,
        "Icon Label" to KozmosNavigationItemContent.IconLabel,
        "Icon Only" to KozmosNavigationItemContent.IconOnly,
        "Badge" to KozmosNavigationItemContent.Badge,
        "Trailing" to KozmosNavigationItemContent.Trailing
    )

    @FigmaProperty(FigmaType.Enum, "State")
    val state: KozmosNavigationItemState = Figma.mapping(
        "Default" to KozmosNavigationItemState.Default,
        "Hover" to KozmosNavigationItemState.Hover,
        "Selected" to KozmosNavigationItemState.Selected,
        "Focus" to KozmosNavigationItemState.Focus,
        "Disabled" to KozmosNavigationItemState.Disabled
    )

    @FigmaProperty(FigmaType.Boolean, "Focus Visible")
    val focusVisible: Boolean = false

    @Composable
    fun ComponentExample() {
        val iconSlot: (@Composable () -> Unit)? =
            if (content != KozmosNavigationItemContent.Label) {
                { KozmosIcon("home-line") }
            } else {
                null
            }
        val badgeSlot: (@Composable () -> Unit)? =
            if (content == KozmosNavigationItemContent.Badge) {
                { Text("3") }
            } else {
                null
            }
        val trailingSlot: (@Composable () -> Unit)? =
            if (content == KozmosNavigationItemContent.Trailing) {
                {
                    KozmosIcon("chevron-right", size = KozmosIconSize.Sm)
                }
            } else {
                null
            }

        KozmosNavigationItem(
            label = if (content == KozmosNavigationItemContent.IconOnly) null else label,
            placement = placement,
            density = density,
            content = content,
            state = state,
            selected = state == KozmosNavigationItemState.Selected,
            enabled = state != KozmosNavigationItemState.Disabled,
            focusVisible = focusVisible,
            icon = iconSlot,
            badge = badgeSlot,
            trailing = trailingSlot
        )
    }
}

// GAP-504: on a rail the badge is a count at the icon's end.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=861-7297")
@FigmaVariant("Rail Count", "true")
class KozmosNavigationItemRailCountConnect {
    @FigmaProperty(FigmaType.Text, "Label Text")
    val label: String = "Overview"

    @FigmaProperty(FigmaType.Enum, "Density")
    val density: KozmosNavigationItemDensity = Figma.mapping(
        "Default" to KozmosNavigationItemDensity.Default,
        "Compact" to KozmosNavigationItemDensity.Compact
    )

    @FigmaProperty(FigmaType.Enum, "State")
    val selected: Boolean = Figma.mapping(
        "Default" to false,
        "Hover" to false,
        "Selected" to true,
        "Focus" to false,
        "Disabled" to false
    )

    @FigmaProperty(FigmaType.Enum, "State")
    val enabled: Boolean = Figma.mapping(
        "Default" to true,
        "Hover" to true,
        "Selected" to true,
        "Focus" to true,
        "Disabled" to false
    )

    @FigmaProperty(FigmaType.Text, "Rail Count Text")
    val count: String = "3"

    @Composable
    fun ComponentExample() {
        KozmosNavigationItem(
            label = label,
            placement = KozmosNavigationItemPlacement.Rail,
            density = density,
            content = KozmosNavigationItemContent.Badge,
            selected = selected,
            enabled = enabled,
            icon = { KozmosIcon("home-line") },
            badge = { Text(count) },
            badgeVariant = KozmosNavigationItemBadgeVariant.Count
        )
    }
}

// Or a dot, which draws no words: the badge in it is what TalkBack reads.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=861-7297")
@FigmaVariant("Rail Dot", "true")
class KozmosNavigationItemRailDotConnect {
    @FigmaProperty(FigmaType.Text, "Label Text")
    val label: String = "Overview"

    @FigmaProperty(FigmaType.Enum, "Density")
    val density: KozmosNavigationItemDensity = Figma.mapping(
        "Default" to KozmosNavigationItemDensity.Default,
        "Compact" to KozmosNavigationItemDensity.Compact
    )

    @FigmaProperty(FigmaType.Enum, "State")
    val selected: Boolean = Figma.mapping(
        "Default" to false,
        "Hover" to false,
        "Selected" to true,
        "Focus" to false,
        "Disabled" to false
    )

    @FigmaProperty(FigmaType.Enum, "State")
    val enabled: Boolean = Figma.mapping(
        "Default" to true,
        "Hover" to true,
        "Selected" to true,
        "Focus" to true,
        "Disabled" to false
    )

    @Composable
    fun ComponentExample() {
        KozmosNavigationItem(
            label = label,
            placement = KozmosNavigationItemPlacement.Rail,
            density = density,
            content = KozmosNavigationItemContent.Badge,
            selected = selected,
            enabled = enabled,
            icon = { KozmosIcon("home-line") },
            badge = { Text("3 new") },
            badgeVariant = KozmosNavigationItemBadgeVariant.Dot
        )
    }
}
