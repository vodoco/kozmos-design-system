package com.kozmos.components.search

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=80-391")
class KozmosSearchConnect {
    @FigmaProperty(FigmaType.Text, "Label Text")
    val label: String = "Search"

    @FigmaProperty(FigmaType.Text, "Placeholder Text")
    val placeholder: String = "Search"

    // Status=Error: the field in error, as React's `error` (GAP-375).
    @FigmaProperty(FigmaType.Enum, "Status")
    val error: Boolean = Figma.mapping(
        "Default" to false,
        "Error" to true
    )

    // Show Error Text says why under it, in Error Text (GAP-378).
    @FigmaProperty(FigmaType.Boolean, "Show Error Text")
    val saysWhy: Boolean = false

    @FigmaProperty(FigmaType.Text, "Error Text")
    val errorText: String = "Enter what to look for."

    @FigmaProperty(FigmaType.Boolean, "Show Clear")
    val clearable: Boolean = false

    // State=Disabled: the field disabled, as React's `disabled`.
    @FigmaProperty(FigmaType.Enum, "State")
    val enabled: Boolean = Figma.mapping(
        "Default" to true,
        "Focus" to true,
        "Disabled" to false,
        "Readonly" to true
    )

    @Composable
    fun ComponentExample() {
        KozmosSearch(
            value = "",
            onValueChange = {},
            placeholder = placeholder,
            label = label,
            error = error,
            errorMessage = if (error && saysWhy) errorText else null,
            enabled = enabled,
            clearable = clearable
        )
    }
}
