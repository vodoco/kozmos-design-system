package com.kozmos.components.fileupload

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType
import com.figma.code.connect.FigmaVariant
import com.kozmos.components.input.KozmosInputStatus

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=444-12724")
class KozmosFileUploadConnect {
    @FigmaProperty(FigmaType.Text, "Label Text")
    val label: String = "Upload"

    @FigmaProperty(FigmaType.Text, "Helper Text")
    val helperText: String = "PNG, JPG or PDF, up to 8 MB."

    @FigmaProperty(FigmaType.Boolean, "Show Helper Text")
    val showHelperText: Boolean = true

    // GAP-376: the part's status, as React's `status`.
    @FigmaProperty(FigmaType.Enum, "Status")
    val status: KozmosInputStatus = Figma.mapping(
        "Default" to KozmosInputStatus.Default,
        "Error" to KozmosInputStatus.Error,
        "Warning" to KozmosInputStatus.Warning,
        "Success" to KozmosInputStatus.Success
    )

    @Composable
    fun ComponentExample() {
        KozmosFileUpload(
            label = label,
            helperText = if (showHelperText) helperText else null,
            status = status,
            onFileSelected = {}
        )
    }
}

// Content=Preview: one image, shown with Change and Remove (GAP-270).
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=444-12724")
@FigmaVariant("Content", "Preview")
class KozmosFileUploadPreviewConnect {
    @FigmaProperty(FigmaType.Text, "Change Text")
    val changeLabel: String = "Change"

    @FigmaProperty(FigmaType.Text, "Label Text")
    val label: String = "Upload"

    @FigmaProperty(FigmaType.Text, "Helper Text")
    val helperText: String = "PNG, JPG or PDF, up to 8 MB."

    @FigmaProperty(FigmaType.Boolean, "Show Helper Text")
    val showHelperText: Boolean = true

    // GAP-376: the part's status, as React's `status`.
    @FigmaProperty(FigmaType.Enum, "Status")
    val status: KozmosInputStatus = Figma.mapping(
        "Default" to KozmosInputStatus.Default,
        "Error" to KozmosInputStatus.Error,
        "Warning" to KozmosInputStatus.Warning,
        "Success" to KozmosInputStatus.Success
    )

    @Composable
    fun ComponentExample() {
        KozmosFileUpload(
            preview = KozmosFileUploadPreview.Image,
            changeLabel = changeLabel,
            label = label,
            helperText = if (showHelperText) helperText else null,
            status = status,
            onFileSelected = {}
        )
    }
}

// Content=Button: an outline Button-sized trigger in place of the drop area,
// its words Browse Text (GAP-274).
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=444-12724")
@FigmaVariant("Content", "Button")
class KozmosFileUploadButtonConnect {
    @FigmaProperty(FigmaType.Text, "Browse Text")
    val browseLabel: String = "Choose file"

    @FigmaProperty(FigmaType.Text, "Label Text")
    val label: String = "Upload"

    @FigmaProperty(FigmaType.Text, "Helper Text")
    val helperText: String = "PNG, JPG or PDF, up to 8 MB."

    @FigmaProperty(FigmaType.Boolean, "Show Helper Text")
    val showHelperText: Boolean = true

    // GAP-376: the part's status, as React's `status`.
    @FigmaProperty(FigmaType.Enum, "Status")
    val status: KozmosInputStatus = Figma.mapping(
        "Default" to KozmosInputStatus.Default,
        "Error" to KozmosInputStatus.Error,
        "Warning" to KozmosInputStatus.Warning,
        "Success" to KozmosInputStatus.Success
    )

    @Composable
    fun ComponentExample() {
        KozmosFileUpload(
            browseLabel = browseLabel,
            variant = KozmosFileUploadVariant.Button,
            label = label,
            helperText = if (showHelperText) helperText else null,
            status = status,
            onFileSelected = {}
        )
    }
}
