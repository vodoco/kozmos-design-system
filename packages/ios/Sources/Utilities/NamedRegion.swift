import SwiftUI

extension View {
    /// A region or group VoiceOver can name, as React's `<nav aria-label>`,
    /// `role="group"` and `role="region"` are (decision 271, the owner's
    /// ruling of 20 Dec 2026; GAP-472): one container element named `label`,
    /// whose children stay elements of their own, each with its own actions.
    /// SwiftUI has no landmark or group role: the container is an element of
    /// no type, named, that holds its children, as the accessibility tree and
    /// XCUI read it (InteractionTests). Whether VoiceOver says the name on the
    /// way in is VoiceOver's, and is not proven by a test here. A nil or
    /// empty label leaves the view as it was, with no container.
    @ViewBuilder
    func kozmosNamedRegion(_ label: String?) -> some View {
        if let label, !label.isEmpty {
            accessibilityElement(children: .contain)
                .accessibilityLabel(label)
        } else {
            self
        }
    }
}
