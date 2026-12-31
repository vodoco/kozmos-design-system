import SwiftUI
import Figma

struct KozmosSearchConnect: FigmaConnect {
    let component = KozmosSearch.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=80-391"

    @FigmaString("Label Text")
    var label: String = "Search"

    @FigmaString("Placeholder Text")
    var placeholder: String = "Search"

    // Status=Error: the field in error, as React's `error` (GAP-375).
    @FigmaEnum("Status", mapping: ["Default": false, "Error": true])
    var error: Bool = false

    // Show Error Text says why under it, in Error Text (GAP-378).
    @FigmaBoolean("Show Error Text")
    var saysWhy: Bool = false

    @FigmaString("Error Text")
    var errorText: String = "Enter what to look for."

    @FigmaBoolean("Show Clear")
    var clearable: Bool = false

    // State=Disabled: the field disabled, as React's `disabled`. Focus and
    // Readonly have no SwiftUI prop: KozmosSearch takes neither.
    @FigmaEnum("State", mapping: ["Default": false, "Focus": false, "Disabled": true, "Readonly": false])
    var disabled: Bool = false

    var body: some View {
        KozmosSearch(
            text: .constant(""),
            placeholder: self.placeholder,
            label: self.label,
            error: self.error,
            errorMessage: self.error && self.saysWhy ? self.errorText : nil,
            clearable: self.clearable
        )
        .disabled(self.disabled)
    }
}
