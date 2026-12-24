import SwiftUI
#if canImport(UIKit)
import UIKit
#else
import AppKit
#endif

/// One place that decides what the design system renders text in.
///
/// Text is the same size on the web, on iPhone and on Android (decision 300):
/// 14 is 14 on all three. Apple's text styles are other sizes, 15 and 17
/// where the others have 14 and 16, so Kozmos draws its own steps, in the
/// platform's own UI font, and grows each as the text styles nearest to it:
/// text still follows the reader's text size setting.
///
/// There are two ways to use it:
///
/// - Kozmos's own parts give a text a step, `Text(title).kozmosFont(.small,
///   weight: .medium)`, which sets its size, its weight and its line, and makes
///   the text's box as tall as its lines, as a line box is on the web.
/// - An app beside them uses `KozmosText`, which does the same, or a `Font`
///   from here: `KozmosTypography.subheadline`. A `Font` holds no line height,
///   so a wrapped text set in one has the font's own, tighter lines.
///
/// Every component used to reach for `.font(.subheadline)` directly, which left
/// the decision spread across ninety-odd call sites with nothing naming it.
/// Nothing here has ever bundled a font file, which is why an App Clip can drop
/// the brand font without the design system noticing.
///
/// A brand font needs its metrics measured against the system font, or the
/// same point size renders visibly different: run
/// `node scripts/measure-font-metrics.mjs <brand> <fallback>` and apply the
/// scale it reports.
public enum KozmosTypography {
    /// The platform's UI font at Kozmos's size for a Dynamic Type style,
    /// growing with the reader's text size.
    ///
    /// | style | Kozmos's size | Apple's |
    /// | --- | --- | --- |
    /// | `largeTitle` | 36 | 34 |
    /// | `title` | 30 | 28 |
    /// | `title2` | 24 | 22 |
    /// | `title3` | 20 | 20 |
    /// | `headline`, semibold | 16 | 17 |
    /// | `body` | 16 | 17 |
    /// | `callout` | 16 | 16 |
    /// | `subheadline` | 14 | 15 |
    /// | `footnote` | 13 | 13 |
    /// | `caption` | 12 | 12 |
    /// | `caption2` | 11 | 11 |
    ///
    /// Where the two sizes are the same this is Apple's own style, with its
    /// line. At Kozmos's own sizes a wrapped text's lines are the font's own
    /// height apart: use `KozmosText`, or add `lineSpacing`.
    public static func font(_ style: Font.TextStyle) -> Font {
        font(style, family: systemFamily, design: .default)
    }

    /// The mono family (Semantics / Typography / Family / Mono): code,
    /// coordinates, IDs, anything that aligns in columns. The platform's
    /// monospaced design at the same sizes as `font(_:)`, growing with the
    /// reader's text size, as Compose's `KozmosTypography.mono` is its
    /// platform's monospace and the web's the token's stack.
    public static func mono(_ style: Font.TextStyle) -> Font {
        font(style, family: systemFamily, design: .monospaced)
    }

    /// `family` is nil where the system font does not answer to its own name.
    static func font(_ style: Font.TextStyle, family: String?, design: Font.Design) -> Font {
        switch style {
        case .largeTitle, .title, .title2, .headline, .body, .subheadline:
            guard let family else { return .system(style, design: design) }
            var font = Font.custom(family, size: KozmosTextStep(style).size, relativeTo: style)
            // The monospaced font's own name does not give, through
            // `Font.custom`, what `.system(design: .monospaced)` draws.
            if design == .monospaced { font = font.monospaced() }
            return style == .headline ? font.weight(.semibold) : font
        default:
            return .system(style, design: design)
        }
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

    // MARK: - The system font by name

    /// `Font.system(size:)` never grows with the reader's text size and
    /// `Font.system(_:)` has Apple's sizes only. `Font.custom` takes a size and
    /// a style to grow along, but wants a family's name; the system font has
    /// one, which the system itself gives. Asked for by that name it must be
    /// the same font, or `font(_:)` falls back to Apple's own styles.
    static let systemFamily: String? = {
        #if canImport(UIKit)
        let system = UIFont.systemFont(ofSize: 14)
        let name = system.familyName
        guard let named = UIFont(name: name, size: 14), named.fontName == system.fontName,
              abs(named.lineHeight - system.lineHeight) < 0.01 else { return nil }
        #else
        let system = NSFont.systemFont(ofSize: 14)
        guard let name = system.familyName, let named = NSFont(name: name, size: 14), named.fontName == system.fontName,
              abs(named.ascender - system.ascender) < 0.01 else { return nil }
        #endif
        return name
    }()

    /// The height of the system font's own line at a size, which SwiftUI sets
    /// no line tighter than. The font has no leading of its own.
    static func ownLine(at size: CGFloat, monospaced: Bool = false) -> CGFloat {
        #if canImport(UIKit)
        let font = monospaced ? UIFont.monospacedSystemFont(ofSize: size, weight: .regular) : UIFont.systemFont(ofSize: size)
        return font.lineHeight + font.leading
        #else
        let font = monospaced ? NSFont.monospacedSystemFont(ofSize: size, weight: .regular) : NSFont.systemFont(ofSize: size)
        return font.ascender - font.descender + font.leading
        #endif
    }
}

/// One size of Kozmos's text: its font's size and the height of its line at the
/// default text size, and the Dynamic Type style whose line its own grows with.
///
/// The names up to `display` are the scale, the same steps as the web's and
/// Compose's. Under them are the few sizes one part has of its own, each the
/// web's. A part names a step here and never a number of its own:
/// `pnpm ios:line-spacing:check` refuses one, and `KozmosTextStepTests` draws
/// every step in `all`.
struct KozmosTextStep: Equatable {
    let name: String
    let size: CGFloat
    let line: CGFloat
    let curve: Font.TextStyle

    init(_ name: String, _ size: CGFloat, _ line: CGFloat, _ curve: Font.TextStyle) {
        self.name = name
        self.size = size
        self.line = line
        self.curve = curve
    }

    // MARK: The scale

    /// 11 on 14: a label under an icon, a small count.
    static let tiny = KozmosTextStep("tiny", 11, 14, .caption2)
    /// 12 on 16: a caption, a tag, a small chip.
    static let caption = KozmosTextStep("caption", 12, 16, .caption)
    /// 14 on 20: a control's label, a field's words, a description.
    static let small = KozmosTextStep("small", 14, 20, .subheadline)
    /// 16 on 24: running text, a small title.
    static let body = KozmosTextStep("body", 16, 24, .body)
    /// 18 on 28: Heading 5.
    static let large = KozmosTextStep("large", 18, 28, .headline)
    /// 20 on 28: a panel's title, Heading 4.
    static let title = KozmosTextStep("title", 20, 28, .title3)
    /// 24 on 32: Heading 3.
    static let heading3 = KozmosTextStep("heading3", 24, 32, .title2)
    /// 30 on 36: Heading 2.
    static let heading2 = KozmosTextStep("heading2", 30, 36, .title)
    /// 36 on 40: Heading 1.
    static let heading1 = KozmosTextStep("heading1", 36, 40, .largeTitle)
    /// 48 on 54: the display size (decision 203).
    static let display = KozmosTextStep("display", KozmosTypography.displaySize, KozmosTypography.displayLineHeight, .largeTitle)

    // MARK: One part's own

    /// 10 on 12: the map's credits.
    static let credit = KozmosTextStep("credit", 10, 12, .caption2)
    /// 10 on 16: a floor's count.
    static let floorCount = KozmosTextStep("floorCount", 10, 16, .caption2)
    /// 12 on 12: a tree section's count.
    static let sectionCount = KozmosTextStep("sectionCount", 12, 12, .caption)
    /// 12 on 15: the map status pill's words.
    static let pill = KozmosTextStep("pill", 12, 15, .caption)
    /// 12 on 20: a small word on a label's own line, "Optional" and a file
    /// field's limits.
    static let captionOnLabel = KozmosTextStep("captionOnLabel", 12, 20, .caption)
    /// 13 on 16: a place card's chips.
    static let placeChip = KozmosTextStep("placeChip", 13, 16, .footnote)
    /// 13 on 17.5: the boxed Accordion's titles, and `KozmosText`'s footnote.
    static let footnote = KozmosTextStep("footnote", 13, 17.5, .footnote)
    /// 14 on 14: a card's small title and a timeline's time.
    static let smallTight = KozmosTextStep("smallTight", 14, 14, .subheadline)
    /// 14 on 16: the level in the floor button's marker.
    static let marker = KozmosTextStep("marker", 14, 16, .subheadline)
    /// 14 on 19.25: a notice's words.
    static let notice = KozmosTextStep("notice", 14, 19.25, .subheadline)
    /// 14 on 22.75: a dialog's description and a POI card's.
    static let relaxed = KozmosTextStep("relaxed", 14, 22.75, .subheadline)
    /// 15 on 22.5: a route's steps and times, a category field's label.
    static let route = KozmosTextStep("route", 15, 22.5, .subheadline)
    /// 16 on 16: an alert's title and a map button's label.
    static let bodyTight = KozmosTextStep("bodyTight", 16, 16, .callout)
    /// 16 on 20: a place card's price.
    static let price = KozmosTextStep("price", 16, 20, .callout)
    /// 17 on 22: the manoeuvre card's detail.
    static let manoeuvreDetail = KozmosTextStep("manoeuvreDetail", 17, 22, .body)
    /// 18 on 18: a card's medium title.
    static let largeTight = KozmosTextStep("largeTight", 18, 18, .headline)
    /// 18 on 22.5: a place's name in a result list.
    static let resultName = KozmosTextStep("resultName", 18, 22.5, .headline)
    /// 18 on 24: a dialog's, a drawer's and a bottom sheet's title.
    static let overlayTitle = KozmosTextStep("overlayTitle", 18, 24, .headline)
    /// 20 on 20: a route option's time.
    static let titleTight = KozmosTextStep("titleTight", 20, 20, .title3)
    /// 20 on 25: the compact manoeuvre card's instruction (GAP-339) and a
    /// route summary's destination.
    static let compactInstruction = KozmosTextStep("compactInstruction", 20, 25, .title3)
    /// 24 on 24: a card's large title.
    static let heading3Tight = KozmosTextStep("heading3Tight", 24, 24, .title2)
    /// 24 on 30: the manoeuvre card's instruction (decision 235).
    static let instruction = KozmosTextStep("instruction", 24, 30, .title3)

    static let all: [KozmosTextStep] = [
        .tiny, .caption, .small, .body, .large, .title, .heading3, .heading2, .heading1, .display,
        .credit, .floorCount, .sectionCount, .pill, .captionOnLabel, .placeChip, .footnote, .smallTight, .marker, .notice,
        .relaxed, .route, .bodyTight, .price, .manoeuvreDetail, .largeTight, .resultName, .overlayTitle, .titleTight,
        .compactInstruction, .heading3Tight, .instruction,
    ]

    /// Kozmos's step for a Dynamic Type style: its size, its line and the
    /// style's own curve.
    init(_ style: Font.TextStyle) {
        let step: KozmosTextStep
        switch style {
        case .largeTitle: step = .heading1
        case .title: step = .heading2
        case .title2: step = .heading3
        case .title3: step = .title
        case .headline, .body, .callout: step = .body
        case .subheadline: step = .small
        case .footnote: step = .footnote
        case .caption: step = .caption
        case .caption2: step = .tiny
        default: step = .body
        }
        self.init(step.name, step.size, step.line, style)
    }

    /// The step's size at a text size.
    ///
    /// It grows as Apple's styles on either side of it do: 14, between the
    /// footnote's 13 and the subheadline's 15, is 46.5 on the largest setting,
    /// where those are 44 and 49. So a larger step is never drawn smaller than
    /// a smaller one, and none shrinks below Apple's own smallest.
    ///
    /// `ScaledMetric` and `UIFontMetrics` grow a size as a style's *line* does,
    /// which is another thing: 14 would stop at 40.7, a caption of 12 would
    /// shrink to 9.7 one notch under the default, where Apple's is 11, and 11
    /// would outgrow 12.
    func size(at dynamicTypeSize: DynamicTypeSize) -> CGFloat {
        #if canImport(UIKit)
        let traits = UITraitCollection(preferredContentSizeCategory: UIContentSizeCategory(dynamicTypeSize))
        func grown(_ style: UIFont.TextStyle) -> CGFloat {
            UIFont.preferredFont(forTextStyle: style, compatibleWith: traits).pointSize
        }
        let styles = Self.appleStyles
        guard let above = styles.firstIndex(where: { $0.size >= size }) else {
            return size * grown(styles[styles.count - 1].style) / styles[styles.count - 1].size
        }
        guard styles[above].size > size else { return grown(styles[above].style) }
        guard above > 0 else { return size * grown(styles[0].style) / styles[0].size }
        let lower = styles[above - 1], upper = styles[above]
        let share = (size - lower.size) / (upper.size - lower.size)
        return grown(lower.style) + share * (grown(upper.style) - grown(lower.style))
        #else
        return size
        #endif
    }

    #if canImport(UIKit)
    /// Apple's text styles from the smallest up, each at the default text size.
    private static let appleStyles: [(style: UIFont.TextStyle, size: CGFloat)] = {
        let standard = UITraitCollection(preferredContentSizeCategory: .large)
        let styles: [UIFont.TextStyle] = [
            .caption2, .caption1, .footnote, .subheadline, .callout, .body, .title3, .title2, .title1, .largeTitle,
        ]
        return styles.map { ($0, UIFont.preferredFont(forTextStyle: $0, compatibleWith: standard).pointSize) }
    }()
    #endif

    /// The step as a `Font` at a text size, where a view cannot take
    /// `kozmosFont`: a word joined to others with `+`.
    func font(weight: Font.Weight = .regular, monospaced: Bool = false, at dynamicTypeSize: DynamicTypeSize) -> Font {
        .system(size: size(at: dynamicTypeSize), weight: weight, design: monospaced ? .monospaced : .default)
    }
}

/// A text's size, line and weight together, at the reader's text size.
///
/// SwiftUI's text box is as tall as the font's own lines, 16.7 for 14 points,
/// and its lines are that far apart. The web's are as tall as the line the
/// design gives, 20, with the difference shared above and below the words.
/// This adds the difference between two lines, and half of it above the first
/// and below the last, so a text takes the room it takes on the web.
///
/// A line shorter than the font's own cannot be drawn: SwiftUI sets no lines
/// closer. The box of a one-line text is still the step's line; a wrapped
/// one's lines stay the font's own apart.
private struct KozmosFontModifier: ViewModifier {
    /// The line grows as the style's own does: 20 along `.subheadline`, whose
    /// lines are 20 apart, is that style's line at every text size.
    @ScaledMetric private var line: CGFloat
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    @Environment(\.displayScale) private var displayScale
    private let step: KozmosTextStep
    private let weight: Font.Weight
    private let monospaced: Bool
    private let lineBox: Bool

    init(_ step: KozmosTextStep, weight: Font.Weight, monospaced: Bool, lineBox: Bool) {
        self.step = step
        _line = ScaledMetric(wrappedValue: step.line, relativeTo: step.curve)
        self.weight = weight
        self.monospaced = monospaced
        self.lineBox = lineBox
    }

    func body(content: Content) -> some View {
        let size = step.size(at: dynamicTypeSize)
        let own = KozmosTypography.ownLine(at: size, monospaced: monospaced)
        // SwiftUI rounds a text's height up to a pixel; the padding takes that
        // back, so that one line is the step's line and not a third more.
        let drawn = (own * displayScale).rounded(.up) / displayScale
        content
            .font(.system(size: size, weight: weight, design: monospaced ? .monospaced : .default))
            .lineSpacing(max(0, line - own))
            .padding(.vertical, lineBox ? (line - drawn) / 2 : 0)
    }
}

extension View {
    /// Draws a text at one of Kozmos's steps: its size, its weight and its
    /// line, all growing with the reader's text size.
    ///
    /// Put it on the text itself. On a row, the space above and below would go
    /// round everything in the row.
    ///
    /// - Parameter lineBox: `false` leaves the box as tall as the font's own
    ///   lines, for a text whose container gives it its height: a text field in
    ///   its frame, a menu's row.
    func kozmosFont(
        _ step: KozmosTextStep, weight: Font.Weight = .regular, monospaced: Bool = false, lineBox: Bool = true
    ) -> some View {
        modifier(KozmosFontModifier(step, weight: weight, monospaced: monospaced, lineBox: lineBox))
    }
}

// The line spacings the parts below used before they took a step.
extension KozmosTypography {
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
