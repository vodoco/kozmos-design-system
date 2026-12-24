import SwiftUI

public struct KozmosLabel: View {
    let text: String
    let required: Bool
    let optionalText: String?
    let disabled: Bool

    public init(
        _ text: String = "Label",
        required: Bool = false,
        optionalText: String? = nil,
        disabled: Bool = false
    ) {
        self.text = text
        self.required = required
        self.optionalText = optionalText
        self.disabled = disabled
    }
    
    public var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 4) {
            Text(text)
                .kozmosFont(.small, weight: .medium)
                .foregroundColor(disabled ? KozmosColors.primitivesColorsForeground500 : KozmosInk.default)

            if required {
                Text("*")
                    .kozmosFont(.small, weight: .semibold)
                    .foregroundColor(KozmosColors.semanticsEmotionDangerText)
                    .accessibilityHidden(true)
            } else if let optionalText {
                // Muted; disabled, the disabled label's colour, never darker than it.
                Text(optionalText)
                    .kozmosFont(.caption)
                    .foregroundColor(disabled ? KozmosColors.primitivesColorsForeground500 : KozmosColors.primitivesColorsForeground400)
            }
        }
        .accessibilityElement(children: .combine)
    }
}
