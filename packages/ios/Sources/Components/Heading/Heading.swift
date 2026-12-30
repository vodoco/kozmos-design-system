import SwiftUI

/// Heading rank, mirroring the React `Heading.level` prop.
///
/// Rank drives both the type scale and the accessibility heading level, so
/// VoiceOver's rotor reflects the same document outline the web renders.
public enum KozmosHeadingLevel: Int, CaseIterable, Sendable {
    case h1 = 1
    case h2 = 2
    case h3 = 3
    case h4 = 4
    case h5 = 5
    case h6 = 6

    /// Matches the React type scale (text-4xl … text-base), and grows with
    /// the reader's text size as React's rem and Compose's sp do.
    var step: KozmosTextStep {
        switch self {
        case .h1: return .heading1
        case .h2: return .heading2
        case .h3: return .heading3
        case .h4: return .title
        case .h5: return .large
        case .h6: return .body
        }
    }

    var accessibilityHeadingLevel: AccessibilityHeadingLevel {
        switch self {
        case .h1: return .h1
        case .h2: return .h2
        case .h3: return .h3
        case .h4: return .h4
        case .h5: return .h5
        case .h6: return .h6
        }
    }
}

extension View {
    /// A heading at `level` to VoiceOver, on its headings rotor and heard with
    /// its level; none is no heading at all.
    @ViewBuilder func kozmosHeading(_ level: KozmosHeadingLevel?) -> some View {
        if let level {
            accessibilityAddTraits(.isHeader)
                .accessibilityHeading(level.accessibilityHeadingLevel)
        } else {
            self
        }
    }
}

/// A size a heading takes apart from its rank, as React's `Heading size`.
public enum KozmosHeadingSize: String, CaseIterable, Sendable {
    /// The one display size, 48pt bold (decision 203), for a
    /// marketing-style headline such as a sign-in hero. The level stays the
    /// heading's rank for VoiceOver; only its size changes.
    case display
}

/// A ranked heading.
///
/// Mirrors the React `Heading` API. Unlike `Text`, rank is not styling — it is
/// document structure, so it is expressed as a variant rather than left to the
/// platform type system.
public struct KozmosHeading: View {
    private let text: String
    private let level: KozmosHeadingLevel
    private let size: KozmosHeadingSize?
    private let tone: KozmosTextTone
    private let rank: KozmosHeadingLevel?

    /// - Parameter size: `.display` draws the heading at the display size,
    ///   keeping `level` as its rank. Left out, the level's own size.
    /// - Parameter tone: the heading's colour, as KozmosText's `tone` and
    ///   React's Heading `color` (decision 269): `.muted` is React's muted,
    ///   `.brand` its primary, `.danger` its destructive and `.onEmphasis`
    ///   its white. Left out, the default ink, foreground/0, as React's
    ///   (decision 284).
    /// - Parameter rank: the level VoiceOver hears where it is not the one the
    ///   heading is drawn at, React's `as`: a page's one `.h1` drawn at
    ///   `level: .h3`. Left out, `level` is both.
    public init(
        _ text: String,
        level: KozmosHeadingLevel = .h1,
        size: KozmosHeadingSize? = nil,
        tone: KozmosTextTone = .default,
        rank: KozmosHeadingLevel? = nil
    ) {
        self.text = text
        self.level = level
        self.size = size
        self.tone = tone
        self.rank = rank
    }

    public var body: some View {
        toned(Text(text).kozmosFont(size == .display ? .display : level.step, weight: .bold))
            .kozmosHeading(rank ?? level)
    }

    /// The words in the heading's tone: muted reads the surface it sits on,
    /// as KozmosText's muted does (decision 48); every other tone its colour.
    @ViewBuilder
    private func toned(_ drawn: some View) -> some View {
        if tone == .muted {
            drawn.kozmosMutedText()
        } else {
            drawn.foregroundColor(tone.color)
        }
    }
}

@available(*, deprecated, renamed: "KozmosHeading")
public typealias Heading = KozmosHeading
