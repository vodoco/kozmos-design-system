// DescriptionList.mdx's SwiftUI snippet ("A long value"), word for word below
// this comment: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

struct UnitNotes: View {
    let notes: String

    var body: some View {
        KozmosDescriptionListItem(label: "Notes", value: notes, maxLines: 3)
    }
}
