import SwiftUI

extension View {
    /// Refuses a presentation's interactive dismissal when `refuses` is true
    /// (decision 273's `dismissible: false`), and otherwise writes nothing:
    /// `interactiveDismissDisabled(false)` written over a caller's content
    /// would replace the caller's own `interactiveDismissDisabled(true)`, as
    /// an outer preference replaces an inner one.
    @ViewBuilder
    func kozmosRefusesInteractiveDismiss(_ refuses: Bool) -> some View {
        if refuses {
            interactiveDismissDisabled(true)
        } else {
            self
        }
    }
}
