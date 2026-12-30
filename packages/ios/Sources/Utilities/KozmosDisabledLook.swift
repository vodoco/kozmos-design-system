import SwiftUI

/// How a disabled part looks: grey, at full strength, whatever it was before
/// (decision 301). Its words and icons are one grey, what is filled in it is
/// another, and its edge is the pale line. Nothing disabled keeps a brand or
/// an emotion's colour, and nothing is faded: a part drawn at half, over
/// whatever lies under it, reads differently on every ground.
///
/// This is the one place that says it: every part that can be disabled reads
/// it. `KozmosControlsTableTests` holds what they draw to
/// `scripts/component-looks/controls.json`, which the web and Android share.
enum KozmosDisabledLook {
    /// What is filled: a field, a checkbox that is on, a chosen chip or day.
    static var fill: Color { KozmosColors.semanticsDisabledFill }
    /// Every word, icon and tick.
    static var ink: Color { KozmosColors.semanticsDisabledForeground }
    /// The line round a control, a chip, a tile or a pin. A field keeps its
    /// own, as its edge says where it is.
    static var edge: Color { KozmosColors.semanticsBorderSubtle }
    /// What stands on `fill` and has to be told from it: a switch that is on,
    /// a segmented control's chosen segment, a pressed toggle in a field, the
    /// disc of a chosen tile.
    static var raised: Color { KozmosColors.primitivesColorsBackground200 }
    /// A toggle button that is off: a step lighter than one that is on.
    static var quietFill: Color { KozmosColors.primitivesColorsBackground50 }
    /// A chosen radio's dot, and the words of a tab or a rail's item, which
    /// rest in `ink`'s own grey and so take a lighter one.
    static var quietInk: Color { KozmosColors.primitivesColorsForeground500 }
    /// How far a picture in a disabled part is dimmed: a logo or a photo has
    /// no grey of Kozmos's to take.
    static let picture = 0.5
    /// A result's logo, a step stronger: it is most of what is left of the
    /// place in a result that cannot be chosen.
    static let resultPicture = 0.6
    /// A count on a disabled icon button or tile: its two greys turned round,
    /// so it stands on the part it counts for.
    static var count: KozmosInkedFill { KozmosInkedFill(fill: ink, ink: fill) }
}

/// How a field is filled and what its words are in, enabled, read-only and
/// disabled (decisions 301 and 310). A read-only field has the disabled
/// field's fill and its own black words: they are there to be read. Its edge
/// is the field's own in all three.
enum KozmosFieldLook {
    static func fill(disabled: Bool, readOnly: Bool = false) -> Color {
        if disabled { return KozmosDisabledLook.fill }
        return readOnly ? KozmosColors.primitivesColorsBackground100 : KozmosColors.primitivesColorsBackground0
    }

    static func words(disabled: Bool) -> Color {
        disabled ? KozmosDisabledLook.ink : KozmosInk.default
    }

    /// A mark in the field, its hint and the words under it: muted, or the
    /// disabled grey for a disabled field and for a button in a read-only one
    /// that does nothing there.
    static func muted(disabled: Bool) -> Color {
        disabled ? KozmosDisabledLook.ink : KozmosColors.primitivesColorsForeground400
    }
}

extension View {
    /// A logo or a photo in a part: dimmed while the part is disabled.
    func kozmosPicture(disabled: Bool, at strength: Double = KozmosDisabledLook.picture) -> some View {
        opacity(disabled ? strength : 1)
    }

    /// The colour of a button's words and icons, for a part with no disabled
    /// look of its own to name: grey while it, or anything round it, is
    /// disabled. SwiftUI's plain style, which these buttons were drawn in,
    /// faded them.
    func kozmosInk(_ enabled: Color) -> some View { modifier(KozmosEnabledInk(enabled: enabled)) }
}

private struct KozmosEnabledInk: ViewModifier {
    let enabled: Color
    @Environment(\.isEnabled) private var isEnabled

    func body(content: Content) -> some View {
        let ink = isEnabled ? enabled : KozmosDisabledLook.ink
        content.foregroundColor(ink).environment(\.kozmosIconHostInk, ink)
    }
}
