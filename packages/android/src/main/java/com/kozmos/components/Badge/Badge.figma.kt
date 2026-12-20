package com.kozmos.components.badge

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=78-246")
class KozmosBadgeConnect {
    @FigmaProperty(FigmaType.Text, "Label Text")
    val label: String = "Badge"

    @FigmaProperty(FigmaType.Enum, "Variant")
    val variant: KozmosBadgeVariant = Figma.mapping(
        "Default" to KozmosBadgeVariant.Default,
        "Destructive" to KozmosBadgeVariant.Destructive,
        "Outline" to KozmosBadgeVariant.Outline,
        "Secondary" to KozmosBadgeVariant.Secondary,
        "Ghost" to KozmosBadgeVariant.Ghost,
        "Link" to KozmosBadgeVariant.Link
    )

    @FigmaProperty(FigmaType.Enum, "Size")
    val size: KozmosBadgeSize = Figma.mapping(
        "Default" to KozmosBadgeSize.Default,
        "Small" to KozmosBadgeSize.Sm,
        "Large" to KozmosBadgeSize.Lg,
        "Icon" to KozmosBadgeSize.Icon
    )

    // Decision 238: a Badge with its counter is its own variant, Counter=True,
    // whose end sits the counter concentric with the round end.
    @FigmaProperty(FigmaType.Enum, "Counter")
    val showCounter: Boolean = Figma.mapping(
        "False" to false,
        "True" to true
    )

    @Composable
    fun ComponentExample() {
        KozmosBadge(
            text = label,
            variant = variant,
            size = size,
            counter = "12",
            showCounter = showCounter
        )
    }
}
