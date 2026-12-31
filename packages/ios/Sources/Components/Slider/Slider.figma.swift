import SwiftUI
import Figma

struct KozmosSliderConnect: FigmaConnect {
    let component = KozmosSlider.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=80-473"

    @FigmaString("Label Text")
    var label: String = "Value"

    @FigmaBoolean("Show Value")
    var showValue: Bool = false

    @FigmaEnum(
        "State",
        mapping: [
            "Default": "default",
            "Focus": "focus",
            "Disabled": "disabled"
        ]
    )
    var state: String = "default"

    // Status=Error: the slider in error, as React's `error` (GAP-375).
    @FigmaEnum("Status", mapping: ["Default": false, "Error": true])
    var error: Bool = false

    // Show Error Text says why under it, in Error Text (GAP-378).
    @FigmaBoolean("Show Error Text")
    var saysWhy: Bool = false

    @FigmaString("Error Text")
    var errorText: String = "Choose 40% or less."

    var body: some View {
        KozmosSlider(
            value: .constant(0.5),
            showValue: self.showValue,
            label: self.label,
            error: self.error,
            errorMessage: self.error && self.saysWhy ? self.errorText : nil
        )
        .disabled(self.state == "disabled")
    }
}
