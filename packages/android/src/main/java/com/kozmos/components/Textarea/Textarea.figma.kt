package com.kozmos.components.textarea

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=80-328")
class KozmosTextareaConnect {
    @FigmaProperty(FigmaType.Text, "Label Text")
    val label: String = "Label"

    @FigmaProperty(FigmaType.Text, "Placeholder Text")
    val placeholder: String = "Placeholder"

    // Status=Error: the text area in error, as React's `error` (GAP-375).
    @FigmaProperty(FigmaType.Enum, "Status")
    val error: Boolean = Figma.mapping(
        "Default" to false,
        "Error" to true
    )

    // Show Error Text says why under it, in Error Text (GAP-378).
    @FigmaProperty(FigmaType.Boolean, "Show Error Text")
    val saysWhy: Boolean = false

    @FigmaProperty(FigmaType.Text, "Error Text")
    val errorText: String = "Message cannot be empty."

    @Composable
    fun ComponentExample() {
        KozmosTextarea(
            value = "",
            onValueChange = {},
            placeholder = placeholder,
            label = label,
            error = error,
            errorMessage = if (error && saysWhy) errorText else null
        )
    }
}
