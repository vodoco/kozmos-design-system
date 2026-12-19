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

    @FigmaBoolean("Show Clear")
    var clearable: Bool = false

    var body: some View {
        KozmosSearch(
            text: .constant(""),
            placeholder: self.placeholder,
            label: self.label,
            error: self.error,
            clearable: self.clearable
        )
    }
}
