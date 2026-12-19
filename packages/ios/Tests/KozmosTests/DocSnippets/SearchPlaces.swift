// Search.mdx's SwiftUI snippet ("Implementation"), word for word below this comment: compiled
// here, so a renamed or removed parameter fails in this target rather than
// in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// A field with a magnifying glass. A label, drawn over it, names it, as
// React's label does. With none, as here, the placeholder is the field's
// title, so it is the name VoiceOver says: React's aria-label has no
// counterpart. Given words, as React's error="...", it is in error: the edge
// is danger 600, the words are drawn under it in the danger text role, and
// VoiceOver says them after the field.
struct SearchPlaces: View {
    @Binding var query: String
    let noMatch: String?

    var body: some View {
        KozmosSearch(text: $query, placeholder: "Search places", errorMessage: noMatch)
    }
}
