package com.kozmos.components.segmentedcontrol

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=309-5165")
class KozmosSegmentedControlConnect {
    @FigmaProperty(FigmaType.Text, "Item 1 Text")
    val item1Text: String = "Overview"

    @FigmaProperty(FigmaType.Text, "Item 2 Text")
    val item2Text: String = "Details"

    @FigmaProperty(FigmaType.Text, "Item 3 Text")
    val item3Text: String = "Activity"

    @FigmaProperty(FigmaType.Enum, "Size")
    val size: KozmosSegmentedControlSize = Figma.mapping(
        "Small" to KozmosSegmentedControlSize.Sm,
        "Default" to KozmosSegmentedControlSize.Default,
        "Large" to KozmosSegmentedControlSize.Lg
    )

    @FigmaProperty(FigmaType.Enum, "Active")
    val activeIndex: Int = Figma.mapping(
        "One" to 0,
        "Two" to 1,
        "Three" to 2
    )

    @FigmaProperty(FigmaType.Enum, "State")
    val state: String = Figma.mapping(
        "Default" to "default",
        "Focus" to "focus",
        "Disabled" to "disabled",
        "Error" to "error",
        "Mixed" to "mixed"
    )

    // State=Error: the control in error, as React's `error` (GAP-375).
    @FigmaProperty(FigmaType.Enum, "State")
    val error: Boolean = Figma.mapping(
        "Default" to false,
        "Focus" to false,
        "Disabled" to false,
        "Error" to true,
        "Mixed" to false
    )

    // Show Error Text says why under it, in Error Text (GAP-378).
    @FigmaProperty(FigmaType.Boolean, "Show Error Text")
    val saysWhy: Boolean = false

    @FigmaProperty(FigmaType.Text, "Error Text")
    val errorText: String = "Choose a section before continuing."

    // Decision 191: no option chosen, and the "Multiple values" line.
    @FigmaProperty(FigmaType.Text, "Mixed Text")
    val mixedLabel: String = "Multiple values"

    @Composable
    fun ComponentExample() {
        KozmosSegmentedControl(
            options = listOf(item1Text, item2Text, item3Text),
            selectedIndex = activeIndex,
            onOptionSelected = {},
            size = size,
            enabled = state != "disabled",
            error = error,
            errorMessage = if (error && saysWhy) errorText else null,
            mixed = state == "mixed",
            mixedLabel = mixedLabel
        )
    }
}
