import SwiftUI
#if canImport(UIKit)
import UIKit
#else
import AppKit
#endif

/// The mark a Kozmos part draws: the glyph the web's same part draws in the
/// same place, at the web's size, from the same paths (decision 299), where a
/// SwiftUI part drew an SF Symbol of its own choosing. An outline is stroked
/// 2 × size / 24 with round caps and joins, in the foreground colour round it.
///
/// Hidden from VoiceOver: the control it is drawn in is named. A mark that
/// says something by itself says it with a label on the mark's own container.
///
/// It does not thicken under Bold Text, as an SF Symbol did: it is artwork,
/// not type, as every mark on the web is.
struct KozmosPartMark: View {
    private let glyph: KozmosPointrGlyph?
    private let isFilled: Bool
    private let isMirrored: Bool
    private let limit: CGFloat
    private let grows: Bool
    private let fixed: CGFloat
    @ScaledMetric private var scaled: CGFloat

    /// The largest a mark that grows is drawn in a 44 box that does not: 8
    /// clear all round.
    static let boxLimit: CGFloat = 28

    /// A glyph by the name the web registry gives it: `chevron-down`.
    ///
    /// - Parameters:
    ///   - size: The size the web's part draws it at.
    ///   - style: The text style it grows with, for a mark that stands beside
    ///     words of that style. Nil, it keeps its size at every text size, as
    ///     a mark in a box of a set size does.
    ///   - limit: The largest it grows to, where its box does not grow.
    ///   - mirrored: Turned round right to left, where the web's is: a chevron
    ///     that points on, not an arrow that points at a place.
    ///   - filled: Its inside filled as well as its line drawn: a star given.
    init(_ name: String, size: CGFloat, growsWith style: Font.TextStyle? = nil, upTo limit: CGFloat = .infinity,
         mirrored: Bool = false, filled: Bool = false) {
        self.init(glyph: KozmosIcon.glyph(for: name), size: size, growsWith: style, upTo: limit,
                  mirrored: mirrored, filled: filled)
        assert(glyph != nil, "\(name) is not a name the web's registry knows")
    }

    /// A glyph the web's part imports by its export's name, under no name
    /// `KozmosIcon` takes (decision 121): `Copy01`.
    init(part component: String, size: CGFloat, growsWith style: Font.TextStyle? = nil, upTo limit: CGFloat = .infinity,
         mirrored: Bool = false, filled: Bool = false) {
        self.init(glyph: KozmosPointrGlyph.part(component), size: size, growsWith: style, upTo: limit,
                  mirrored: mirrored, filled: filled)
        assert(glyph != nil, "\(component) is not in PART_EXPORTS of scripts/generate-native-icons.mjs")
    }

    private init(glyph: KozmosPointrGlyph?, size: CGFloat, growsWith style: Font.TextStyle?, upTo limit: CGFloat,
                 mirrored: Bool, filled: Bool) {
        self.glyph = glyph
        self.isFilled = filled
        self.isMirrored = mirrored
        self.limit = limit
        self.grows = style != nil
        self.fixed = size
        _scaled = ScaledMetric(wrappedValue: size, relativeTo: style ?? .body)
    }

    /// In whole points: a fraction made a row it stands in a pixel wider than
    /// the width it was offered.
    private var size: CGFloat { grows ? min(scaled.rounded(), max(limit, fixed)) : fixed }

    var body: some View {
        ZStack {
            if isFilled { glyph?.fill() }
            glyph?.painted(size: size)
        }
        .frame(width: size, height: size)
        // The artwork is physical; a part says where it is not.
        .environment(\.layoutDirection, .leftToRight)
        .flipsForRightToLeftLayoutDirection(isMirrored)
        .accessibilityHidden(true)
    }
}

/// The copy of a field's or a code block's text, and the check it is for a
/// moment once copied: 16, as the web's.
struct KozmosCopyMark: View {
    let copied: Bool

    var body: some View {
        if copied {
            KozmosPartMark("check", size: 16)
        } else {
            KozmosPartMark(part: "Copy01", size: 16)
        }
    }
}

/// What a part's public `iconName:` draws: Kozmos's icon where Kozmos knows
/// the name, `settings-01`, and the SF Symbol of that name where it does not,
/// for an app's own.
///
/// An SF Symbol gives a control with no other name one, "Add" for a plus, in
/// the phone's language. Where the system has a symbol of the same name, its
/// word is kept: the artwork is Kozmos's, and what VoiceOver says is not less.
struct KozmosGivenMark: View {
    private let name: String
    private let size: CGFloat
    private let style: Font.TextStyle?
    private let limit: CGFloat
    private let symbolFont: Font?

    /// - Parameters:
    ///   - size: Kozmos's icon's size; the rest are `KozmosPartMark`'s.
    ///   - symbolFont: An app's symbol's font, or that of the words round it.
    init(_ name: String, size: CGFloat, growsWith style: Font.TextStyle? = nil, upTo limit: CGFloat = .infinity,
         symbolFont: Font? = nil) {
        self.name = name
        self.size = size
        self.style = style
        self.limit = limit
        self.symbolFont = symbolFont
    }

    var body: some View {
        if KozmosIcon.glyph(forIconName: name) == nil {
            symbol
        } else if Self.systemHasSymbol(name) {
            KozmosPartMark(name, size: size, growsWith: style, upTo: limit)
                .accessibilityRepresentation { symbol }
        } else {
            KozmosPartMark(name, size: size, growsWith: style, upTo: limit)
        }
    }

    @ViewBuilder private var symbol: some View {
        if let symbolFont {
            Image(systemName: name).font(symbolFont)
        } else {
            Image(systemName: name)
        }
    }

    private static func systemHasSymbol(_ name: String) -> Bool {
        #if canImport(UIKit)
        return UIImage(systemName: name) != nil
        #else
        return NSImage(systemSymbolName: name, accessibilityDescription: nil) != nil
        #endif
    }
}
