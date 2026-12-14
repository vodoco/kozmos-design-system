import SwiftUI

/// Pointr's `x-close`, the cross every close, remove and clear draws on every
/// platform (decision 253): Figma's close, and the web's `XClose`, where a
/// SwiftUI part drew SF Symbols' `xmark`. Drawn at `size`, the size its web
/// twin draws, stroked 2 × size / 24 with round caps, in the foreground colour
/// round it, so about 7 across at 12 and 9.3 at 16. Hidden from VoiceOver:
/// the button it is drawn in is named.
struct KozmosCloseMark: View {
    let size: CGFloat

    /// Pointr's `x-close`, as `@kozmos-ds/icons` exports it.
    static let glyph: KozmosPointrGlyph = {
        guard let glyph = KozmosPointrGlyph.named("x-close") else {
            preconditionFailure("x-close is generated into PointrIcons.generated.swift")
        }
        return glyph
    }()

    var body: some View {
        Self.glyph
            .painted(size: size)
            .frame(width: size, height: size)
            .accessibilityHidden(true)
    }
}
