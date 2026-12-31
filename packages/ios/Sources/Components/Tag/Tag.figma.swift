import SwiftUI
import Figma

struct KozmosTagConnect: FigmaConnect {
    let component = KozmosTag.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=728-6184"

    @FigmaString("Label Text")
    var label: String = "Live"

    @FigmaEnum(
        "Variant",
        mapping: [
            "Default": KozmosTag.KozmosTagVariant.default,
            "Secondary": KozmosTag.KozmosTagVariant.secondary,
            "Destructive": KozmosTag.KozmosTagVariant.destructive,
            "Outline": KozmosTag.KozmosTagVariant.outline
        ]
    )
    var tagVariant: KozmosTag.KozmosTagVariant = .default

    // GAP-380: it decides the colour of every filled variant, so Figma draws
    // it on Default and Outline. None is a tag in its variant's colours.
    @FigmaEnum(
        "Emotion",
        mapping: [
            "None": nil,
            "Themed": KozmosEmotion.themed,
            "Neutral": KozmosEmotion.neutral,
            "Success": KozmosEmotion.success,
            "Danger": KozmosEmotion.danger,
            "Informative": KozmosEmotion.informative,
            "Alert": KozmosEmotion.alert
        ]
    )
    var emotion: KozmosEmotion? = nil

    @FigmaEnum(
        "Removable",
        mapping: [
            "False": false,
            "True": true
        ]
    )
    var removable: Bool = false

    var body: some View {
        KozmosTag(
            self.label,
            variant: self.tagVariant,
            emotion: self.emotion,
            onRemove: self.removable ? {} : nil
        )
    }
}
