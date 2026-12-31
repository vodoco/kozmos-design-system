package com.kozmos.components.slider

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=80-473")
class KozmosSliderConnect {
    @FigmaProperty(FigmaType.Text, "Label Text")
    val label: String = "Value"

    @FigmaProperty(FigmaType.Boolean, "Show Value")
    val showValue: Boolean = false

    @FigmaProperty(FigmaType.Enum, "State")
    val state: String = Figma.mapping(
        "Default" to "default",
        "Focus" to "focus",
        "Disabled" to "disabled"
    )

    // Status=Error: the slider in error, as React's `error` (GAP-375).
    @FigmaProperty(FigmaType.Enum, "Status")
    val error: Boolean = Figma.mapping(
        "Default" to false,
        "Error" to true
    )

    // Show Error Text says why under it, in Error Text (GAP-378).
    @FigmaProperty(FigmaType.Boolean, "Show Error Text")
    val saysWhy: Boolean = false

    @FigmaProperty(FigmaType.Text, "Error Text")
    val errorText: String = "Choose 40% or less."

    @Composable
    fun ComponentExample() {
        KozmosSlider(
            value = 0.5f,
            onValueChange = {},
            enabled = state != "disabled",
            showValue = showValue,
            label = label,
            error = error,
            errorMessage = if (error && saysWhy) errorText else null
        )
    }
}
