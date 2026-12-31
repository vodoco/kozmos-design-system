import SwiftUI

/// A link's words: medium and underlined, in the type of the text the link is
/// in, as React's, or 16 on 24 where nothing round it says otherwise. The line
/// tells a link from the words round it where its colour does not.
private struct KozmosLinkType: ViewModifier {
    @Environment(\.font) private var font

    func body(content: Content) -> some View {
        if font == nil {
            content.kozmosFont(.body, weight: .medium)
        } else {
            content.fontWeight(.medium)
        }
    }
}

/// How much a `KozmosLink` stands out, React's `variant`.
public enum KozmosLinkVariant: String, CaseIterable, Sendable {
    /// In the theme's colour.
    case `default`
    /// In the muted one, for a link among many or in small print.
    case subtle
}

public struct KozmosLink: View {
    let label: String
    let destination: URL
    let external: Bool
    let externalLabel: String
    let variant: KozmosLinkVariant

    @Environment(\.layoutDirection) private var layoutDirection
    @State private var hovered = false

    /// - Parameters:
    ///   - external: The link leaves the app (GAP-202, decision 122): the
    ///     new-tab icon, Pointr's `link-external-01`, at its end, and
    ///     `externalLabel` as VoiceOver's hint. Opening is still the
    ///     system's, through the environment's `openURL`.
    ///   - externalLabel: What VoiceOver says after the link when
    ///     `external`, as a hint: "Opens in your browser" by default. Pass
    ///     the product's own words; empty, it says nothing more.
    ///   - variant: `.subtle` is muted, foreground/400, and in full ink
    ///     under a pointer (GAP-433). It is underlined too: colour alone does
    ///     not tell a link from the words round it.
    public init(
        _ label: String,
        destination: URL,
        external: Bool = false,
        externalLabel: String = "Opens in your browser",
        variant: KozmosLinkVariant = .default
    ) {
        self.label = label
        self.destination = destination
        self.external = external
        self.externalLabel = externalLabel
        self.variant = variant
    }

    /// Decision 59: theme-coloured text on a surface is theme 600, as
    /// React's; 500 read 3.13:1 on a dark sheet.
    static func ink(_ variant: KozmosLinkVariant, hovered: Bool) -> Color {
        guard variant == .subtle else { return KozmosColors.primitivesColorsTheme600 }
        return hovered ? KozmosInk.default : KozmosColors.primitivesColorsForeground400
    }

    public var body: some View {
        link
            .modifier(KozmosToldLink())
            .foregroundColor(Self.ink(variant, hovered: hovered))
            .onHover { hovered = $0 }
    }

    @ViewBuilder private var link: some View {
        if external {
            Link(destination: destination) {
                // The icon sits beside the label's last line, so it never
                // starts a line alone. SwiftUI never says what size a font
                // is, so two spaces in the link's own font say it: a no-break
                // space, the gap, as React's is; and an em space, one em
                // wide, which is the icon's side, as React's is the text's
                // 1em, whatever `.font(_:)` or text size the link is in.
                // The line is under the label alone, never under the gap.
                HStack(alignment: .lastTextBaseline, spacing: 0) {
                    Text(label).underline()
                    Text(verbatim: "\u{00A0}").hidden()
                    Text(verbatim: "\u{2003}").hidden().overlay { newTabIcon }
                }
                .modifier(KozmosLinkType())
            }
            .accessibilityHint(externalLabel)
        } else {
            Link(destination: destination) { Text(label).underline().modifier(KozmosLinkType()) }
        }
    }

    /// The new-tab icon, a square as wide as its box, centred in the line, so
    /// on the capitals, as React's is.
    private var newTabIcon: some View {
        GeometryReader { box in
            Self.newTabGlyph
                .stroke(style: KozmosPointrGlyph.style(size: box.size.width))
                .frame(width: box.size.width, height: box.size.width)
                // It points to the link's end: mirrored right to left, as
                // SwiftUI's arrow.up.forward is.
                .scaleEffect(x: layoutDirection == .rightToLeft ? -1 : 1, y: 1)
                .frame(height: box.size.height)
        }
        .accessibilityHidden(true)
    }

    /// Pointr's `link-external-01`, as `@kozmos-ds/icons` exports it,
    /// `LinkExternal01`.
    static let newTabGlyph: KozmosPointrGlyph = {
        guard let glyph = KozmosPointrGlyph.part("LinkExternal01") else {
            preconditionFailure("LinkExternal01 is generated into PointrIcons.generated.swift")
        }
        return glyph
    }()
}
