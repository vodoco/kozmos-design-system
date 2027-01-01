package com.kozmos.components.splitbutton

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType
import com.kozmos.components.button.KozmosButtonSize
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.icon.KozmosIcon

// Decision 209, GAP-168: the menu's items are the ones Menu Open shows, an
// item with an icon, a separator and a disabled item. Menu Open itself is
// not mapped: it draws the menu open, which the user does.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=383-2332")
class KozmosSplitButtonConnect {
    @FigmaProperty(FigmaType.Text, "Label Text")
    val label: String = "Action"

    @FigmaProperty(FigmaType.Enum, "Variant")
    val variant: KozmosButtonVariant = Figma.mapping(
        "Default" to KozmosButtonVariant.Default,
        "Secondary" to KozmosButtonVariant.Secondary,
        "Destructive" to KozmosButtonVariant.Destructive,
        "Outline" to KozmosButtonVariant.Outline,
        "AI" to KozmosButtonVariant.Ai
    )

    @FigmaProperty(FigmaType.Enum, "Size")
    val size: KozmosButtonSize = Figma.mapping(
        "Small" to KozmosButtonSize.Sm,
        "Default" to KozmosButtonSize.Default,
        "Large" to KozmosButtonSize.Lg
    )

    @FigmaProperty(FigmaType.Enum, "State")
    val enabled: Boolean = Figma.mapping(
        "Default" to true,
        "Disabled" to false,
        "Focus" to true
    )

    @Composable
    fun ComponentExample() {
        KozmosSplitButton(
            label = label,
            onMainClick = {},
            menuItems = listOf(
                KozmosSplitContextMenuItem("Publish to staging", icon = { KozmosIcon(name = "download-01") }) {},
                KozmosSplitContextMenuSeparator,
                KozmosSplitContextMenuItem("Publish to production", enabled = false) {}
            ),
            enabled = enabled,
            variant = variant,
            size = size
        )
    }
}
