import SwiftUI
import Figma

struct KozmosTextareaConnect: FigmaConnect {
    let component = KozmosTextarea.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=80-328"

    @FigmaString("Label Text")
    var label: String = "Label"

    @FigmaString("Placeholder Text")
    var placeholder: String = "Placeholder"

    // Status=Error: the text area in error, as React's `error` (GAP-375).
    @FigmaEnum("Status", mapping: ["Default": false, "Error": true])
    var error: Bool = false

    // Show Error Text says why under it, in Error Text (GAP-378).
    @FigmaBoolean("Show Error Text")
    var saysWhy: Bool = false

    @FigmaString("Error Text")
    var errorText: String = "Message cannot be empty."

    var body: some View {
        KozmosTextarea(
            text: .constant(""),
            placeholder: self.placeholder,
            label: self.label,
            error: self.error,
            errorMessage: self.error && self.saysWhy ? self.errorText : nil
        )
    }
}
