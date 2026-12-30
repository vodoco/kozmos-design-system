// Heading.mdx's SwiftUI snippet ("Implementation"), word for word below this comment: compiled
// here, so a renamed or removed parameter fails in this target rather than
// in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// A level-1 heading unless level says otherwise: the level sets its size and
// the heading level VoiceOver's rotor reads. rank: gives VoiceOver another,
// as React's `as` does. Its text is a String.
struct VenueHeading: View {
    var body: some View {
        KozmosHeading("Venue overview")
    }
}
