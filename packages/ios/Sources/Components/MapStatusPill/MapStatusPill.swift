import SwiftUI
import os
#if canImport(UIKit)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

/// How a map status reads (decision 39). Mirrors React's `MapStatusPill.tone`.
///
/// The product chooses the tone and when the pill shows; Kozmos draws it.
public enum KozmosMapStatusPillTone: String, CaseIterable, Sendable {
    /// The words alone, for a status with nothing to mark.
    case neutral
    /// The system's arc, turning in the theme's blue: "Calculating Precise
    /// Position", "Preparing Content", "Calculating step-free route";
    /// "Walking improves accuracy" puts a walking figure in its place.
    case progress
    /// A check, and the words, in the success colour: "Established",
    /// "Up-to-date".
    case success
    /// A warning triangle in the danger colour; the words stay ink: "Failed
    /// to Calculate Precise Position".
    case danger
    /// The surface fills with Emotion/alert/fill, the SDK's bright amber, under
    /// its ink, Emotion/alert/onFill, and the mark is the `turn-back`
    /// direction glyph: "Turn Back".
    case warning
    /// A route notice while navigating (GAP-338): the surface fills with
    /// Emotion/informative/surface under its ink, informative/onSurface, with
    /// an info circle — "Phone Pod 2.14 might be unavailable now. You can keep
    /// going." Keep a notice to `KozmosMapStatusPill.maxCharacters` in English.
    case info
}

/// How loudly a change of words is announced. Mirrors React's
/// `MapStatusPill.live`, Alert's and Notice's three values.
public enum KozmosMapStatusPillLive: String, CaseIterable, Sendable {
    /// Nothing is announced, for words said somewhere else.
    case off
    /// Queued behind what VoiceOver is saying, as `role="status"` waits for a
    /// pause. The default, and right for every tone: none is an emergency.
    case polite
    /// Said at once, over what VoiceOver is saying, for a state that cannot
    /// wait.
    case assertive
}

/// What a tone resolves to, before any colour is chosen: kept apart from the
/// view so the ruling — decision 39's board — can be tested without drawing.
struct KozmosMapStatusPillAppearance: Equatable {
    enum Surface: Equatable { case page, warning, informative }
    /// `ink` is the SDK's words, foreground/300; the others are Kozmos's
    /// emotion roles for text and glyphs on the page, `onWarning` the alert
    /// fill's own ink, Emotion/alert/onFill, and `onInformative` the
    /// informative surface's, informative/onSurface.
    enum Ink: Equatable { case ink, themed, success, danger, onWarning, onInformative }
    /// The tone's own mark: Kozmos's `check`, `alert-triangle`, `turn-back`
    /// and `info-circle`, or the system's arc.
    enum Mark: Equatable { case none, spinner, check, triangle, turnBack, infoCircle }

    let surface: Surface
    let words: Ink
    let mark: Ink
    let ownMark: Mark

    init(surface: Surface, words: Ink, mark: Ink, ownMark: Mark) {
        self.surface = surface
        self.words = words
        self.mark = mark
        self.ownMark = ownMark
    }

    init(tone: KozmosMapStatusPillTone) {
        switch tone {
        case .neutral: self.init(surface: .page, words: .ink, mark: .ink, ownMark: .none)
        case .progress: self.init(surface: .page, words: .ink, mark: .themed, ownMark: .spinner)
        case .success: self.init(surface: .page, words: .success, mark: .success, ownMark: .check)
        case .danger: self.init(surface: .page, words: .ink, mark: .danger, ownMark: .triangle)
        case .warning: self.init(surface: .warning, words: .onWarning, mark: .onWarning, ownMark: .turnBack)
        case .info:
            self.init(surface: .informative, words: .onInformative, mark: .onInformative, ownMark: .infoCircle)
        }
    }
}

/// What VoiceOver is told when the words change.
struct KozmosMapStatusPillAnnouncement: Equatable {
    let message: String
    /// Queued behind current speech (polite), or said over it (assertive).
    let queued: Bool
}

/// Proposes at most `cap` across to its one child and takes the child's size,
/// so the pill is as wide as its words up to the cap and never wider: a
/// `frame(maxWidth:)` would stretch it to the cap wherever more was offered.
struct KozmosCappedWidthLayout: Layout {
    let cap: CGFloat

    private func proposal(_ proposal: ProposedViewSize) -> ProposedViewSize {
        ProposedViewSize(width: min(proposal.width ?? cap, cap), height: proposal.height)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        subviews.first?.sizeThatFits(self.proposal(proposal)) ?? .zero
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: bounds.origin, anchor: .topLeading, proposal: self.proposal(proposal))
    }
}

/// One status on the map: a compact pill in one of six tones (decision 39).
///
/// Mirrors React's `MapStatusPill`. The SDK draws three parts for this —
/// PositionStatus, Downloading Content and the Turn Back indicator — and the
/// step-free route being calculated is a fourth (GAP-102), and a route notice
/// while navigating a fifth (GAP-338); this draws them all. The words, the
/// tone and when it shows are the product's.
///
/// It wears the map controls' surface (decision 40): the page's own, opaque,
/// the Control corner, no edge in either theme (decision 47) and the map
/// controls' three shadows, at least 48 tall, 12 at the sides and 8 above and
/// below, a 20 mark 8 from the words. The words are 12 on 15pt lines, as the
/// web's 12px on 15px and Compose's 12sp on 15sp are (GAP-338, 1 Dec 2026),
/// growing with the reader's text size as the caption style does, in
/// foreground/300. They wrap at a map control's longest, 256, to three lines
/// at most, the last ending in "…".
///
/// VoiceOver reads it as all of its words, however many are drawn; the mark
/// is hidden. When the words change
/// it announces them, politely unless `live` says otherwise. With no words it
/// draws nothing and announces nothing, so a product can keep it where it
/// shows and change only its words.
public struct KozmosMapStatusPill: View {
    /// A map control's longest, as `KozmosMapControlButton`'s labelled width.
    static let maxWidth: CGFloat = 256
    /// 20 square, to sit with the 12/15 words (GAP-338; it was the icons' 24).
    /// A literal, as the web's and Compose's are: no size token is 20.
    static let markSize: CGFloat = 20
    /// The words' size and line at the default text size, 12 on 15: literals,
    /// as Counter's 12 is, smaller than the type scale's 13/16 so a route
    /// notice fits between a phone's bottom corners.
    static let fontSize: CGFloat = 12
    static let lineHeight: CGFloat = 15
    /// The most lines the words take; the last ends in "…".
    static let lineLimit = 3

    /// The most a status should say, in characters of its English source
    /// (GAP-338, 1 Dec 2026), React's `MAP_STATUS_PILL_MAX_CHARACTERS`: three
    /// lines of the 12/15 words between a 360pt phone's bottom corners hold
    /// about 66, and translations run longer. Past it the pill still draws,
    /// cut to three lines, and VoiceOver still hears every word; a debug
    /// build logs it once.
    public static let maxCharacters = 60

    /// What a debug build logs for words past `maxCharacters`, or nil.
    static func lengthWarning(_ text: String) -> String? {
        guard text.count > maxCharacters else { return nil }
        return "KozmosMapStatusPill: \(text.count) characters is more than the \(maxCharacters) a status should say; it is cut to three lines on screen."
    }

    #if DEBUG
    private static let warnedLength = KozmosOnceFlag()
    #endif

    /// Logs `lengthWarning` once per run, in a debug build only: a log, never
    /// an assertion, since a translation may run long through no fault of the
    /// product's.
    private static func warnIfLong(_ text: String) {
        #if DEBUG
        guard let message = lengthWarning(text), warnedLength.claim() else { return }
        Logger(subsystem: "com.kozmos", category: "content").debug("\(message, privacy: .public)")
        #endif
    }

    @ScaledMetric(relativeTo: .caption) private var scaledFontSize: CGFloat = KozmosMapStatusPill.fontSize
    @ScaledMetric(relativeTo: .caption) private var scaledLineHeight: CGFloat = KozmosMapStatusPill.lineHeight

    private let text: String
    private let tone: KozmosMapStatusPillTone
    private let live: KozmosMapStatusPillLive
    private let showsIcon: Bool
    private let icon: AnyView?

    /// - Parameters:
    ///   - text: The product's words, in the visitor's language.
    ///   - tone: How the status reads. The product chooses it.
    ///   - showsIcon: Draw the tone's own mark. Off, the words stand alone.
    ///   - live: How loudly a change of words is announced.
    public init(
        _ text: String,
        tone: KozmosMapStatusPillTone = .neutral,
        showsIcon: Bool = true,
        live: KozmosMapStatusPillLive = .polite
    ) {
        self.text = text
        self.tone = tone
        self.live = live
        self.showsIcon = showsIcon
        self.icon = nil
    }

    /// The product's own mark in place of the tone's — "No Bluetooth" draws
    /// `KozmosIcon("bluetooth-off")`, and "Walking improves accuracy"
    /// `KozmosIcon("walking")`. It is framed at 20 in the tone's colour, which a
    /// `KozmosIcon` at its default colour takes too, and hidden from
    /// VoiceOver: the words say it.
    public init<Icon: View>(
        _ text: String,
        tone: KozmosMapStatusPillTone = .neutral,
        live: KozmosMapStatusPillLive = .polite,
        @ViewBuilder icon: () -> Icon
    ) {
        self.text = text
        self.tone = tone
        self.live = live
        self.showsIcon = true
        self.icon = AnyView(icon())
    }

    /// What is said when the words become `text`: nothing when off, and
    /// nothing for no words.
    static func announcement(_ text: String, live: KozmosMapStatusPillLive) -> KozmosMapStatusPillAnnouncement? {
        guard !text.isEmpty, live != .off else { return nil }
        return KozmosMapStatusPillAnnouncement(message: text, queued: live == .polite)
    }

    private var appearance: KozmosMapStatusPillAppearance { KozmosMapStatusPillAppearance(tone: tone) }

    private func color(_ ink: KozmosMapStatusPillAppearance.Ink) -> Color {
        switch ink {
        case .ink: return KozmosColors.primitivesColorsForeground300
        case .themed: return KozmosColors.semanticsEmotionThemedText
        case .success: return KozmosColors.semanticsEmotionSuccessText
        case .danger: return KozmosColors.semanticsEmotionDangerText
        // Black on the amber in both themes: the named pair's ink.
        case .onWarning: return KozmosColors.semanticsEmotionAlertOnfill
        // The informative surface's own ink, for the words and the mark.
        case .onInformative: return KozmosColors.semanticsEmotionInformativeOnsurface
        }
    }

    /// The page's own surface, as the map controls'; Turn Back's is the named
    /// pair's fill, the SDK's bright amber in both themes, and a route
    /// notice's the informative surface.
    static func surfaceColor(_ surface: KozmosMapStatusPillAppearance.Surface) -> Color {
        switch surface {
        case .page: return KozmosColors.primitivesColorsBackground0
        case .warning: return KozmosColors.semanticsEmotionAlertFill
        case .informative: return KozmosColors.semanticsEmotionInformativeSurface
        }
    }

    @ViewBuilder
    private var mark: some View {
        if let icon {
            icon
        } else if showsIcon {
            switch appearance.ownMark {
            case .none:
                EmptyView()
            case .spinner:
                // The system's arc, as a loading Button turns it; it rests
                // under Reduce Motion, at the mark's 20.
                KozmosSpinner(diameter: Self.markSize, color: color(appearance.mark))
            case .check:
                symbol("check")
            case .triangle:
                symbol("alert-triangle")
            case .turnBack:
                // Pointr's direction glyph, as the directions draw it.
                symbol("turn-back")
            case .infoCircle:
                // Notice's info mark.
                symbol("info-circle")
            }
        }
    }

    private var drawsMark: Bool {
        icon != nil || (showsIcon && appearance.ownMark != .none)
    }

    /// A Kozmos icon name at `.md`, the mark's 20, in the tone's colour: an
    /// SF Symbol, or Pointr's own artwork where SF Symbols has none, as
    /// `turn-back`.
    private func symbol(_ name: String) -> some View {
        KozmosIcon(name, size: .md)
    }

    /// What SwiftUI adds between lines to set them `scaledLineHeight` apart:
    /// the line less the system font's own at the scaled size.
    private var lineSpacing: CGFloat {
        #if canImport(UIKit)
        let font = UIFont.systemFont(ofSize: scaledFontSize)
        return max(0, scaledLineHeight - (font.lineHeight + font.leading))
        #else
        let font = NSFont.systemFont(ofSize: scaledFontSize)
        return max(0, scaledLineHeight - (font.ascender - font.descender + font.leading))
        #endif
    }

    private var pill: some View {
        let shape = RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)
        let surface = Self.surfaceColor(appearance.surface)
        return KozmosCappedWidthLayout(cap: Self.maxWidth) {
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                if drawsMark {
                    mark
                        .frame(width: Self.markSize, height: Self.markSize)
                        .foregroundColor(color(appearance.mark))
                        // A KozmosIcon passed at its default colour, such as
                        // No Bluetooth's bluetooth-off, takes the tone's too.
                        .environment(\.kozmosIconHostInk, color(appearance.mark))
                        .accessibilityHidden(true)
                }
                Text(text)
                    .font(.system(size: scaledFontSize))
                    // 12 on 15, as the web's and Compose's words.
                    .lineSpacing(lineSpacing)
                    // And half of it above the first line and below the
                    // last, as CSS splits a line's leading, so each line is
                    // 15 tall and three make the pill 8 + 45 + 8.
                    .padding(.vertical, lineSpacing / 2)
                    .foregroundColor(color(appearance.words))
                    .multilineTextAlignment(.leading)
                    // Three lines at most, the last ending in "…": the
                    // accessibility label below still carries every word.
                    .lineLimit(Self.lineLimit)
                    .truncationMode(.tail)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
            .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing100)
            .frame(minHeight: KozmosDimensions.primitivesLayoutSizing600)
        }
        .background(surface)
        .clipShape(shape)
        // No edge, and the map controls' one lift.
        .kozmosElevation(KozmosShadows.semanticsElevationMapControl, in: shape, fill: surface)
        // One element named by all of the words, not by what is drawn of
        // them: a status cut to three lines is still heard whole.
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(text))
    }

    public var body: some View {
        ZStack {
            if !text.isEmpty {
                pill
            }
        }
        .onAppear {
            Self.warnIfLong(text)
            post(Self.announcement(text, live: live))
        }
        .onChange(of: text) {
            Self.warnIfLong($0)
            post(Self.announcement($0, live: live))
        }
    }

    private func post(_ announcement: KozmosMapStatusPillAnnouncement?) {
        #if canImport(UIKit)
        guard let announcement else { return }
        UIAccessibility.post(
            notification: .announcement,
            argument: NSAttributedString(
                string: announcement.message,
                attributes: [.accessibilitySpeechQueueAnnouncement: announcement.queued]
            )
        )
        #endif
    }
}
