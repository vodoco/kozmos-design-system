import SwiftUI

/// A place's buttons are neutral: black words and icons on the page's ground,
/// in the subtle edge, so Go is the one coloured button (decision 303).
/// Pressed, a toggle takes Go's fill. Disabled, it is the one grey, on the
/// disabled fill (decision 301).
///
/// This is the one place that says it, as the rule in `owned-poi-detail.css`
/// is on the web: a place card's header, its Share, Book and Call, a quick
/// card's and a result's actions, the gallery's arrows, a saved place's Remove
/// and a route setup's close read it. An app's own neutral Button elsewhere
/// keeps its grey.
enum KozmosPlaceButtonLook {
    static func ink(disabled: Bool) -> Color { disabled ? KozmosDisabledLook.ink : KozmosInk.default }
    static func fill(disabled: Bool) -> Color { disabled ? KozmosDisabledLook.fill : KozmosColors.primitivesColorsBackground0 }
    static func edge(disabled: Bool) -> Color { disabled ? KozmosDisabledLook.edge : KozmosColors.semanticsBorderSubtle }
}

private struct KozmosPlaceButtonsKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// Set by a place's part round its actions: a KozmosButton there that is a
    /// neutral outline takes `KozmosPlaceButtonLook`, an app's own included.
    var kozmosPlaceButtons: Bool {
        get { self[KozmosPlaceButtonsKey.self] }
        set { self[KozmosPlaceButtonsKey.self] = newValue }
    }
}
