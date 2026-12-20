import SwiftUI
#if canImport(UIKit)
import UIKit
#else
import AppKit
#endif

/// One place that decides what the design system renders text in.
///
/// Every component used to reach for `.font(.subheadline)` directly, which was
/// not wrong — it is the platform UI font, and that is the intent — but it left
/// the decision spread across ninety-odd call sites with nothing naming it. The
/// same choice was being made three times over: web asked for `"Readex Pro",
/// sans-serif` and, because nothing has ever loaded Readex Pro, rendered generic
/// sans-serif; Android took Roboto by default; this package took SF Pro. Three
/// platforms, three fonts, no decision recorded anywhere.
///
/// System-first is now deliberate. These wrappers resolve to the platform's own
/// UI font and keep Dynamic Type intact, because `Font.system(_:)` scales with
/// the reader's text-size setting exactly as the bare styles did.
///
/// Nothing here has ever bundled a font file, which is why an App Clip can drop
/// the brand font without the design system noticing.
///
/// To render a brand font instead, this is the only file that changes:
///
/// ```swift
/// public static var brandFamily: String?   // e.g. "Readex Pro", once bundled
///
/// public static func font(_ style: Font.TextStyle) -> Font {
///     guard let family = brandFamily else { return .system(style) }
///     // relativeTo keeps Dynamic Type working; size is the style's own.
///     return .custom(family, size: pointSize(for: style), relativeTo: style)
/// }
/// ```
///
/// A brand font also needs its metrics measured against the system font, or the
/// same point size renders visibly different: run
/// `node scripts/measure-font-metrics.mjs <brand> <fallback>` and apply the
/// scale it reports. Guessing that ratio is how text ends up subtly wrong on
/// every screen at once.
public enum KozmosTypography {
    /// The platform UI font at a Dynamic Type style.
    public static func font(_ style: Font.TextStyle) -> Font {
        .system(style)
    }

    /// The mono family (Semantics / Typography / Family / Mono): code,
    /// coordinates, IDs, anything that aligns in columns. The platform's
    /// monospaced design at a Dynamic Type style, so it scales with the
    /// reader's text size, as Compose's `KozmosTypography.mono` is its
    /// platform's monospace and the web's the token's stack.
    public static func mono(_ style: Font.TextStyle) -> Font {
        .system(style, design: .monospaced)
    }

    public static var body: Font { font(.body) }
    public static var headline: Font { font(.headline) }
    public static var subheadline: Font { font(.subheadline) }
    public static var footnote: Font { font(.footnote) }
    public static var caption: Font { font(.caption) }
    public static var caption2: Font { font(.caption2) }
    public static var title2: Font { font(.title2) }
    public static var title3: Font { font(.title3) }

    /// The display size (decision 203, GAP-272): 48pt at the default text
    /// size, for a marketing-style headline such as a sign-in hero, from the
    /// display type tokens. Text's `.display` style and Heading's
    /// `size: .display` draw it, bold, growing with Dynamic Type along the
    /// large title's curve as Heading 1 does.
    public static let displaySize: CGFloat = KozmosDimensions.semanticsTypographyDisplaySize

    /// The display size's line on the web and Compose, 54. SwiftUI sets no
    /// line tighter than the font's own, SF Pro's 57.3pt at 48pt bold (a
    /// negative line spacing is ignored, measured on iOS 26), so a wrapped
    /// display headline's lines are 57.3pt apart there.
    public static let displayLineHeight: CGFloat = KozmosDimensions.semanticsTypographyDisplayLineheight

    /// The display size at the default text size, bold, for a caller drawing
    /// its own `Text`. `KozmosText(style: .display)` also grows with the
    /// reader's text size.
    public static var display: Font { .system(size: displaySize, weight: .bold) }


    /// What SwiftUI adds between lines of `caption2` to set them 14pt apart at
    /// the default text size, as React's 11px labels sit on 14px lines: 14
    /// less caption2's own line, 13.1pt of SF Pro at 11pt. From the next size
    /// up caption2's own line is taller than 14 (18pt for its 13pt) and
    /// SwiftUI sets the lines by it, so the line grows with the text without
    /// this growing too. The rail's labels and BottomNavigation's use it.
    static let caption2On14ptLineSpacing: CGFloat = {
        #if canImport(UIKit)
        let caption2 = UIFont.preferredFont(
            forTextStyle: .caption2,
            compatibleWith: UITraitCollection(preferredContentSizeCategory: .large)
        )
        return max(0, 14 - caption2.lineHeight)
        #else
        let caption2 = NSFont.preferredFont(forTextStyle: .caption2)
        return max(0, 14 - (caption2.ascender - caption2.descender + caption2.leading))
        #endif
    }()

    /// What SwiftUI adds between lines of `caption` to set them 15pt apart at
    /// the default text size, as the map status pill's words are 12px on 15px
    /// lines on the web and 12sp on 15sp in Compose (GAP-338): 15 less
    /// caption's own line at 12pt. SwiftUI sets caption's lines 16pt apart,
    /// its line and its own leading, so this is less than nothing and brings
    /// them 1pt closer, within the leading it may take away. It is the same at
    /// every text size, so the lines still grow with the text.
    static let captionOn15ptLineSpacing: CGFloat = {
        #if canImport(UIKit)
        let caption = UIFont.preferredFont(
            forTextStyle: .caption1,
            compatibleWith: UITraitCollection(preferredContentSizeCategory: .large)
        )
        return 15 - (caption.lineHeight + caption.leading)
        #else
        let caption = NSFont.preferredFont(forTextStyle: .caption1)
        return 15 - (caption.ascender - caption.descender + caption.leading)
        #endif
    }()

    /// The manoeuvre card's large instruction (decision 235, 2 Dec 2026): 24
    /// points at the default text size, medium, on a 30-point line, as the
    /// web's 24px on 30px and Compose's 24sp on 30sp. Off the type scale,
    /// between title 2's 22 and title 1's 28; the card scales it along title
    /// 3's curve.
    static let manoeuvreLargeInstructionSize: CGFloat = 24

    /// The large instruction at the default text size, for a caller that
    /// measures it.
    static var manoeuvreLargeInstruction: Font { .system(size: manoeuvreLargeInstructionSize, weight: .medium) }

    /// What SwiftUI adds between lines of the manoeuvre card's large
    /// instruction to set them 30 points apart at the default text size: 29
    /// less the system font's own line at 24 points medium, which has no
    /// leading of its own. It is the same at every text size, so the lines
    /// still grow with the text.
    static let manoeuvreLargeInstructionLineSpacing: CGFloat = {
        #if canImport(UIKit)
        let font = UIFont.systemFont(ofSize: manoeuvreLargeInstructionSize, weight: .medium)
        return 30 - (font.lineHeight + font.leading)
        #else
        let font = NSFont.systemFont(ofSize: manoeuvreLargeInstructionSize, weight: .medium)
        return 30 - (font.ascender - font.descender + font.leading)
        #endif
    }()

    /// The manoeuvre card's compact instruction (GAP-339), below 343 wide:
    /// 20 points at the default text size, semibold, on a 25-point line, as
    /// the web's 20px on 25px and Compose's 20sp on 25sp, the component
    /// contract's `compact` block. Title 3's size; the card scales it along
    /// title 3's curve, as it did when it was title 3.
    static let manoeuvreCompactInstructionSize: CGFloat = 20

    /// What SwiftUI adds between lines of the compact instruction to set them
    /// 25 points apart at the default text size: 25 less the system font's
    /// own line at 20 points semibold, which has no leading of its own. The
    /// same at every text size, so the lines still grow with the text.
    static let manoeuvreCompactInstructionLineSpacing: CGFloat = {
        #if canImport(UIKit)
        let font = UIFont.systemFont(ofSize: manoeuvreCompactInstructionSize, weight: .semibold)
        return 25 - (font.lineHeight + font.leading)
        #else
        let font = NSFont.systemFont(ofSize: manoeuvreCompactInstructionSize, weight: .semibold)
        return 25 - (font.ascender - font.descender + font.leading)
        #endif
    }()

    /// The manoeuvre card's compact detail (GAP-339): 14 points on a
    /// 20-point line, as the web's 14px on 20px and Compose's 14sp on 20sp.
    /// Off the type scale, between the footnote's 13 and the subheadline's
    /// 15; the card scales it along the subheadline's curve, as it did when
    /// it was the subheadline.
    static let manoeuvreCompactDetailSize: CGFloat = 14

    /// What SwiftUI adds between lines of the compact detail to set them 20
    /// points apart at the default text size: 20 less the system font's own
    /// line at 14 points.
    static let manoeuvreCompactDetailLineSpacing: CGFloat = {
        #if canImport(UIKit)
        let font = UIFont.systemFont(ofSize: manoeuvreCompactDetailSize, weight: .regular)
        return 20 - (font.lineHeight + font.leading)
        #else
        let font = NSFont.systemFont(ofSize: manoeuvreCompactDetailSize, weight: .regular)
        return 20 - (font.ascender - font.descender + font.leading)
        #endif
    }()

    /// Half of what a 15pt line adds to caption's own line, the font's line
    /// without its leading: CSS splits a line's extra height above and below
    /// the words, and SwiftUI's text box starts and ends at the font's line,
    /// so a box padded by this above and below is 15 tall per line, as the
    /// web's and Compose's are.
    static let captionOn15ptHalfLeading: CGFloat = {
        #if canImport(UIKit)
        let caption = UIFont.preferredFont(
            forTextStyle: .caption1,
            compatibleWith: UITraitCollection(preferredContentSizeCategory: .large)
        )
        return (15 - caption.lineHeight) / 2
        #else
        let caption = NSFont.preferredFont(forTextStyle: .caption1)
        return (15 - (caption.ascender - caption.descender)) / 2
        #endif
    }()
}
