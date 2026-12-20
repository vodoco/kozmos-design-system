package com.kozmos.components.counter

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=149-13430")
class KozmosCounterConnect {
    @FigmaProperty(FigmaType.Text, "Counter Text")
    val text: String = "12"

    @FigmaProperty(FigmaType.Enum, "Tone")
    val tone: KozmosCounterTone = Figma.mapping(
        "Neutral" to KozmosCounterTone.Neutral,
        "Brand" to KozmosCounterTone.Brand,
        "Destructive" to KozmosCounterTone.Destructive,
        "Inverse" to KozmosCounterTone.Inverse
    )

    @FigmaProperty(FigmaType.Enum, "Size")
    val size: KozmosCounterSize = Figma.mapping(
        "Default" to KozmosCounterSize.Default,
        "Small" to KozmosCounterSize.Sm
    )

    @Composable
    fun ComponentExample() {
        KozmosCounter(
            text = text,
            tone = tone,
            size = size
        )
    }
}
