import SwiftUI
import Figma

// Decision 209, GAP-168: the menu's items are the ones Menu Open shows, an
// item with an icon, a separator and a disabled item. Menu Open itself is
// not mapped: it draws the menu open, which the user does. Nor is State: a
// split button is disabled by SwiftUI's own modifier.
struct KozmosSplitButtonConnect: FigmaConnect {
    let component = KozmosSplitButton.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=383-2332"

    @FigmaString("Label Text")
    var label: String = "Action"

    @FigmaEnum(
        "Variant",
        mapping: [
            "Default": KozmosButtonVariant.`default`,
            "Secondary": KozmosButtonVariant.secondary,
            "Destructive": KozmosButtonVariant.destructive,
            "Outline": KozmosButtonVariant.outline,
            "AI": KozmosButtonVariant.ai
        ]
    )
    var splitVariant: KozmosButtonVariant = .default

    @FigmaEnum(
        "Size",
        mapping: [
            "Small": KozmosButtonSize.sm,
            "Default": KozmosButtonSize.`default`,
            "Large": KozmosButtonSize.lg
        ]
    )
    var size: KozmosButtonSize = .default

    var body: some View {
        KozmosSplitButton(
            label: self.label,
            mainAction: {},
            items: [
                .action("Publish to staging", icon: KozmosIcon.image("download-01"), action: {}),
                .separator,
                .action("Publish to production", disabled: true, action: {})
            ],
            variant: self.splitVariant,
            size: self.size
        )
    }
}
