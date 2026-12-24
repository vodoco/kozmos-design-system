import SwiftUI

public enum KozmosIconSize {
    case xs
    case sm
    case md
    case lg
    case xl

    var pointSize: CGFloat {
        switch self {
        case .xs: return 12
        case .sm: return 16
        case .md: return 20
        case .lg: return 24
        case .xl: return 32
        }
    }
}

public enum KozmosIconColor {
    case `default`
    case muted
    case primary
    case destructive

    var swiftUIColor: Color {
        switch self {
        case .default: return KozmosInk.default
        case .muted: return KozmosColors.primitivesColorsForeground400
        // A theme-coloured icon on a surface: theme 600 (decision 59).
        case .primary: return KozmosColors.primitivesColorsTheme600
        // The danger role, React's `text-destructive-text` (decision 256):
        // a glyph on a surface, where danger 600 is the fill.
        case .destructive: return KozmosColors.semanticsEmotionDangerText
        }
    }
}

/// The colour a `KozmosIcon` at `.default` takes inside a part that sets it:
/// the map status pill's mark takes its tone's, as a Compose icon takes
/// `LocalContentColor`. Unset, `.default` is the default ink, foreground/0
/// (decision 284).
struct KozmosIconHostInkKey: EnvironmentKey {
    static let defaultValue: Color? = nil
}

extension EnvironmentValues {
    var kozmosIconHostInk: Color? {
        get { self[KozmosIconHostInkKey.self] }
        set { self[KozmosIconHostInkKey.self] = newValue }
    }
}

/// The size a `KozmosIcon` takes inside a part that sets it, whatever size it
/// was asked for: the map status pill's mark box is 20, and a product's
/// `.lg` icon is drawn at 20 there, as the web's CSS and Compose's box
/// constrain it. Unset, an icon is its own size.
struct KozmosIconHostSizeKey: EnvironmentKey {
    static let defaultValue: CGFloat? = nil
}

extension EnvironmentValues {
    var kozmosIconHostSize: CGFloat? {
        get { self[KozmosIconHostSizeKey.self] }
        set { self[KozmosIconHostSizeKey.self] = newValue }
    }
}

/// Kozmos's own icons, by name: the glyph the web draws under the same name,
/// from the same paths (decision 299), an outline stroked 2 × size / 24 or a
/// solid shape. A name is one the web's registry knows, `home-line`, or an
/// alias for one, `home`.
///
/// None is an SF Symbol, so none thickens under Bold Text, grows with the text
/// size, or turns round right to left: an arrow points where it is drawn to in
/// every language. A part that needs one turned turns it round itself.
public struct KozmosIcon: View {
    let name: String
    let size: KozmosIconSize
    let color: KozmosIconColor
    let accessibilityLabel: String?
    @Environment(\.kozmosIconHostInk) private var hostInk
    @Environment(\.kozmosIconHostSize) private var hostSize
    private var pointSize: CGFloat { hostSize ?? size.pointSize }

    public init(
        _ name: String = "home-line",
        size: KozmosIconSize = .md,
        color: KozmosIconColor = .default,
        accessibilityLabel: String? = nil
    ) {
        self.name = name
        self.size = size
        self.color = color
        self.accessibilityLabel = accessibilityLabel
    }

    public var body: some View {
        Group {
            if let glyph = Self.glyph(for: name) {
                glyph.painted(size: pointSize)
                    // These are physical symbols, not logical forward/back arrows.
                    .environment(\.layoutDirection, .leftToRight)
            } else {
                // A name nobody knows: the system's question mark, so a
                // mistake is seen rather than left out.
                Self.standIn
                    .font(.system(size: pointSize, weight: .medium))
            }
        }
        .foregroundColor(color == .default ? hostInk ?? color.swiftUIColor : color.swiftUIColor)
        .frame(width: pointSize, height: pointSize)
        .accessibilityHidden(accessibilityLabel == nil)
        .accessibilityLabel(accessibilityLabel ?? "")
    }

    /// What an unknown name draws.
    private static var standIn: Image { Image(systemName: "questionmark.circle") }

    /// Whether a name, or an alias for one, draws its own artwork rather
    /// than the stand-in an unknown name gets. A part that draws no icon for
    /// a name Kozmos does not know, as the web's do, asks this first.
    static func drawsArtwork(for name: String) -> Bool { glyph(for: name) != nil }

    /// The glyph a name, or an alias for one, draws; nil for a name the web's
    /// registry does not know. The aliases are generated with the names, so a
    /// platform cannot keep a list of its own.
    static func glyph(for rawName: String) -> KozmosPointrGlyph? {
        let name = KozmosIconAliases.resolve(rawName)
        return KozmosPointrGlyph.named(name) ?? KozmosPointrGlyph.navigationArtwork(name)
    }

    /// The glyph a part's public `iconName:` draws: a Kozmos name's, or nil
    /// where the app names an SF Symbol. `location` stays the symbol: to
    /// SF Symbols it is the arrow for where you are, and to Kozmos an alias
    /// for the pin of a place.
    static func glyph(forIconName name: String) -> KozmosPointrGlyph? {
        name == "location" ? nil : glyph(for: name)
    }

    /// A Kozmos icon as an `Image`, for a parameter that takes one:
    /// `icon: KozmosIcon.image("download-01")`. A template, so it takes the
    /// colour the part draws its icon in, at `size`, which neither the text
    /// size nor a font changes. An unknown name draws the stand-in
    /// `KozmosIcon` draws for one.
    public static func image(_ name: String, size: KozmosIconSize = .sm) -> Image {
        // 3 is the finest screen there is; a coarser one draws it down.
        glyph(for: name).flatMap { KozmosGlyphImage.image($0, side: size.pointSize, scale: 3) }
            ?? standIn
    }
}

/// The icon's name before decision 274 (the owner's ruling of 20 Dec 2026):
/// every public type takes the Kozmos prefix. Kept for one minor release.
@available(*, deprecated, renamed: "KozmosIcon")
public typealias Icon = KozmosIcon
