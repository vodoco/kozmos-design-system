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

public struct KozmosIcon: View {
    let name: String
    let size: KozmosIconSize
    let color: KozmosIconColor
    let accessibilityLabel: String?
    /// The weight an SF Symbol is drawn at; Pointr's artwork has its own.
    let symbolWeight: Font.Weight
    @Environment(\.kozmosIconHostInk) private var hostInk
    @Environment(\.kozmosIconHostSize) private var hostSize
    private var pointSize: CGFloat { hostSize ?? size.pointSize }

    public init(
        _ name: String = "home-line",
        size: KozmosIconSize = .md,
        color: KozmosIconColor = .default,
        accessibilityLabel: String? = nil
    ) {
        self.init(name, size: size, color: color, accessibilityLabel: accessibilityLabel, symbolWeight: .medium)
    }

    /// A part that drew SF Symbols at another weight before it drew
    /// `KozmosIcon` keeps that weight: a POI detail tag's are regular.
    init(_ name: String, size: KozmosIconSize, color: KozmosIconColor = .default,
         accessibilityLabel: String? = nil, symbolWeight: Font.Weight) {
        self.name = name
        self.size = size
        self.color = color
        self.accessibilityLabel = accessibilityLabel
        self.symbolWeight = symbolWeight
    }

    public var body: some View {
        Group {
            if let glyph = Self.pointrArtwork(for: name) {
                // SF Symbols has nothing for this name: Pointr's own outline,
                // stroked, or its wayfinding artwork, filled.
                glyph.painted(size: pointSize)
                    // These are physical symbols, not logical forward/back arrows.
                    .environment(\.layoutDirection, .leftToRight)
            } else {
                Image(systemName: Self.symbolName(for: name))
                    .font(.system(size: pointSize, weight: symbolWeight))
            }
        }
        .foregroundColor(color == .default ? hostInk ?? color.swiftUIColor : color.swiftUIColor)
        .frame(width: pointSize, height: pointSize)
        .accessibilityHidden(accessibilityLabel == nil)
        .accessibilityLabel(accessibilityLabel ?? "")
    }

    /// Whether a name, or an alias for one, draws its own artwork rather
    /// than the `questionmark.circle` stand-in an unknown name gets. A part
    /// that draws no icon for a name Kozmos does not know, as the web's do,
    /// asks this first.
    static func drawsArtwork(for rawName: String) -> Bool {
        pointrArtwork(for: rawName) != nil || knownSymbolName(for: rawName) != nil
    }

    /// Pointr's outline or wayfinding artwork for a name, which `KozmosIcon`
    /// draws rather than an SF Symbol; nil where it draws a symbol.
    private static func pointrArtwork(for rawName: String) -> KozmosPointrGlyph? {
        let name = resolvedIconName(rawName)
        return KozmosPointrGlyph.named(name) ?? KozmosPointrGlyph.navigationArtwork(name)
    }

    static func symbolName(for rawName: String) -> String {
        knownSymbolName(for: rawName) ?? "questionmark.circle"
    }

    /// The SF Symbol for a name, or nil where SF Symbols has none for it.
    private static func knownSymbolName(for rawName: String) -> String? {
        let name = resolvedIconName(rawName)

        switch name {
        case "activity": return "waveform.path.ecg"
        case "alert-circle": return "exclamationmark.circle"
        case "alert-triangle": return "exclamationmark.triangle"
        case "arrow-left": return "arrow.left"
        case "arrow-right": return "arrow.right"
        case "bell-01": return "bell"
        case "building-01": return "building.2"
        case "bus": return "bus"
        case "calendar": return "calendar"
        case "check": return "checkmark"
        case "chevron-down": return "chevron.down"
        case "chevron-left": return "chevron.left"
        case "chevron-right": return "chevron.right"
        case "chevron-up": return "chevron.up"
        case "clock": return "clock"
        case "download-01": return "arrow.down.to.line"
        case "edit-01": return "pencil"
        case "home-line": return "house"
        case "info-circle": return "info.circle"
        case "lock-01": return "lock"
        case "map-01": return "map"
        case "marker-pin-01": return "mappin"
        case "menu-01": return "line.3.horizontal"
        case "minus": return "minus"
        case "navigation-pointer-01": return "location.north"
        case "plus": return "plus"
        case "qr-code-01": return "qrcode"
        case "route": return "point.topleft.down.curvedto.point.bottomright.up"
        case "scan": return "viewfinder"
        case "search-md": return "magnifyingglass"
        case "settings-01": return "gearshape"
        case "trash-01": return "trash"
        case "upload-01": return "arrow.up.to.line"
        case "user-01": return "person"
        case "users-01": return "person.2"
        case "wifi": return "wifi"
        // No x-close: every close draws Pointr's, as Figma and the web do,
        // not SF Symbols' xmark (decision 253).
        default: return nil
        }
    }

    /// The web registry's aliases are generated, so a platform cannot keep a
    /// list of its own.
    private static func resolvedIconName(_ name: String) -> String {
        KozmosIconAliases.resolve(name)
    }
}

/// The icon's name before decision 274 (the owner's ruling of 20 Dec 2026):
/// every public type takes the Kozmos prefix. Kept for one minor release.
@available(*, deprecated, renamed: "KozmosIcon")
public typealias Icon = KozmosIcon
