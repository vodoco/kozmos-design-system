package com.kozmos.components.tag

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType
import com.kozmos.components.KozmosEmotion

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=728-6184")
class KozmosTagConnect {
    @FigmaProperty(FigmaType.Text, "Label Text")
    val label: String = "Live"

    @FigmaProperty(FigmaType.Enum, "Variant")
    val variant: KozmosTagVariant = Figma.mapping(
        "Default" to KozmosTagVariant.Default,
        "Secondary" to KozmosTagVariant.Secondary,
        "Destructive" to KozmosTagVariant.Destructive,
        "Outline" to KozmosTagVariant.Outline
    )

    // GAP-380: it decides the colour of every filled variant, so Figma draws
    // it on Default and Outline. None is a tag in its variant's colours.
    @FigmaProperty(FigmaType.Enum, "Emotion")
    val emotion: KozmosEmotion? = Figma.mapping(
        "None" to null,
        "Themed" to KozmosEmotion.Themed,
        "Neutral" to KozmosEmotion.Neutral,
        "Success" to KozmosEmotion.Success,
        "Danger" to KozmosEmotion.Danger,
        "Informative" to KozmosEmotion.Informative,
        "Alert" to KozmosEmotion.Alert
    )

    @FigmaProperty(FigmaType.Enum, "Removable")
    val removable: Boolean = Figma.mapping(
        "False" to false,
        "True" to true
    )

    @Composable
    fun ComponentExample() {
        KozmosTag(
            text = label,
            variant = variant,
            emotion = emotion,
            onRemove = if (removable) ({}) else null
        )
    }
}
