import SwiftUI
#if os(iOS)
import UIKit
#endif

/// The side of the view a tooltip opens on.
///
/// `top`, `right`, `bottom` and `left` are the view's own sides, the same in
/// every language, as React's Radix `side` and Figma's Side are: `.right` is
/// the view's right left to right and right to left. `leading` and `trailing`
/// follow the reading direction: `.trailing` is the view's right left to
/// right and its left right to left. Until 2026-10-21 `.left` and `.right`
/// followed the reading direction, as `.leading` and `.trailing` do now.
public enum KozmosTooltipSide: Sendable {
    case top
    case right
    case bottom
    case left
    /// Before the view in the reading direction: its left left to right, its
    /// right right to left.
    case leading
    /// After the view in the reading direction: its right left to right, its
    /// left right to left.
    case trailing

    /// The side as drawn, in a layout direction.
    func edge(in direction: LayoutDirection) -> KozmosTooltipEdge {
        let rightToLeft = direction == .rightToLeft
        switch self {
        case .top: return .top
        case .right: return .right
        case .bottom: return .bottom
        case .left: return .left
        case .leading: return rightToLeft ? .right : .left
        case .trailing: return rightToLeft ? .left : .right
        }
    }
}

/// A side of the view as drawn, which the bubble and its tip are laid out by.
enum KozmosTooltipEdge: Sendable {
    case top, right, bottom, left

    var isSide: Bool { self == .left || self == .right }
}

/// How a tooltip reads (decision 192, GAP-210). Mirrors React's
/// `TooltipContent.tone`.
public enum KozmosTooltipTone: Sendable {
    /// The popover surface under the popover's words, with its edge: what a
    /// tooltip has always drawn.
    case `default`
    /// Dark on a light page and light on a dark one, Pointr Cloud's info and
    /// guidance tooltips: the bubble and its tip are Semantics.Inverse's
    /// surface and the words its onSurface. The edge takes the surface, so
    /// the bubble is the size the default one is.
    case inverse
}

extension KozmosTooltipTone {
    /// The bubble and its tip.
    var surface: Color {
        switch self {
        case .default: return KozmosColors.primitivesColorsBackground0
        case .inverse: return KozmosColors.semanticsInverseSurface
        }
    }

    /// The words.
    var words: Color {
        switch self {
        case .default: return KozmosInk.default
        case .inverse: return KozmosColors.semanticsInverseOnsurface
        }
    }

    /// The bubble's 1 of edge: the inverse bubble's is its surface, so it is
    /// drawn as the default one is and is the same size.
    var edge: Color {
        switch self {
        case .default: return KozmosColors.primitivesColorsBackground200
        case .inverse: return KozmosColors.semanticsInverseSurface
        }
    }
}

public struct KozmosTooltip: ViewModifier {
    let text: String
    let side: KozmosTooltipSide
    let tone: KozmosTooltipTone
    /// Whether assistive technology hears the text as the view's hint, as it
    /// does by default. Pass `false` where the text repeats the view's own
    /// label, or VoiceOver reads it twice; the bubble still shows.
    let isAccessibilityHint: Bool
    let isPresented: Binding<Bool>?
    let accessibilityLabel: String?
    let onOpenChange: ((Bool) -> Void)?

    @State private var ownPresented: Bool
    /// A finger is held on the view.
    @GestureState private var held = false
    @Environment(\.layoutDirection) private var layoutDirection
    @KozmosReduceMotion private var reduceMotion

    /// - Parameters:
    ///   - isPresented: React's `open` (GAP-466): the app shows the bubble,
    ///     and hides it. A hover or a hold still opens it, through the
    ///     binding. While it is shown a press anywhere else closes it, as
    ///     does Escape on a keyboard.
    ///   - accessibilityLabel: What VoiceOver reads in place of `text`, for
    ///     words that read badly: React's `TooltipContent` `aria-label`.
    ///   - onOpenChange: Told as the reader opens it and closes it, once
    ///     each; not of what the app does through `isPresented` itself.
    public init(text: String, side: KozmosTooltipSide = .top, tone: KozmosTooltipTone = .default, isAccessibilityHint: Bool = true,
                isPresented: Binding<Bool>? = nil, accessibilityLabel: String? = nil, onOpenChange: ((Bool) -> Void)? = nil) {
        self.text = text
        self.side = side
        self.tone = tone
        self.isAccessibilityHint = isAccessibilityHint
        self.isPresented = isPresented
        self.accessibilityLabel = accessibilityLabel
        self.onOpenChange = onOpenChange
        _ownPresented = State(initialValue: false)
    }

    /// Shown from the start, so a test can draw it without pressing anything.
    init(text: String, side: KozmosTooltipSide, tone: KozmosTooltipTone = .default, isAccessibilityHint: Bool, isPresented: Bool) {
        self.init(text: text, side: side, tone: tone, isAccessibilityHint: isAccessibilityHint)
        _ownPresented = State(initialValue: isPresented)
    }

    /// Whether the bubble is shown, whoever holds it.
    private var shown: Binding<Bool> {
        KozmosOpenState(open: isPresented, own: $ownPresented, onOpenChange: onOpenChange).binding
    }

    private func show(_ next: Bool) {
        withAnimation(KozmosPartMotion.tooltip(reduceMotion: reduceMotion)) { shown.wrappedValue = next }
    }

    /// Where the bubble goes in the layout: the side as drawn, which is the
    /// layout's leading or trailing side by the reading direction.
    private var placement: KozmosTooltipPlacement {
        switch side.edge(in: layoutDirection) {
        case .top: return .top
        case .bottom: return .bottom
        case .right: return layoutDirection == .rightToLeft ? .leading : .trailing
        case .left: return layoutDirection == .rightToLeft ? .trailing : .leading
        }
    }

    public func body(content: Content) -> some View {
        content
            .overlay(alignment: overlayAlignment) {
                // The guides that put the bubble beside the view are set on a
                // container round the conditional bubble: set on the bubble
                // inside it they were lost, and the bubble was drawn over
                // the view, against its edge, until 2026-10-21.
                ZStack {
                    if shown.wrappedValue {
                        KozmosTooltipBubble(text: text, side: side, tone: tone)
                            .fixedSize()
                            .transition(.opacity.combined(with: .scale(scale: 0.95)))
                    }
                }
                .modifier(KozmosTooltipPosition(placement: placement))
                .allowsHitTesting(false)
            }
            .background {
                if isPresented != nil, shown.wrappedValue { KozmosTooltipDismiss { show(false) } }
            }
            .onHover { show($0) }
            // A finger that stays on it, until it lifts; a tap is the view's
            // own, and opened the bubble only to close it (GAP-627).
            .simultaneousGesture(
                LongPressGesture(minimumDuration: 0.45)
                    .sequenced(before: DragGesture(minimumDistance: 0))
                    .updating($held) { value, held, _ in
                        if case .second = value { held = true }
                    }
                    .onEnded { _ in show(false) }
            )
            // Closed here too, where the press is taken away and never ends.
            .onChange(of: held) { show($0) }
            .simultaneousGesture(TapGesture().onEnded { show(false) })
            .modifier(KozmosTooltipHint(text: text, spoken: spoken, isActive: isAccessibilityHint))
    }

    /// What VoiceOver reads for the bubble: its words, unless it was given others.
    private var spoken: String {
        guard let accessibilityLabel, !accessibilityLabel.isEmpty else { return text }
        return accessibilityLabel
    }

    private var overlayAlignment: Alignment {
        switch placement {
        case .top: return .top
        case .trailing: return .trailing
        case .bottom: return .bottom
        case .leading: return .leading
        }
    }

}

/// The text as the view's hint. `help` sets that hint as well (measured on
/// iOS 26.5), so a tooltip that is not the hint leaves out both. On a Mac
/// that drops the system's help tag too; the bubble still shows.
private struct KozmosTooltipHint: ViewModifier {
    let text: String
    let spoken: String
    let isActive: Bool

    @ViewBuilder
    func body(content: Content) -> some View {
        if isActive {
            #if os(macOS)
            // The help tag is seen, and the hint heard.
            content
                .help(text)
                .accessibilityHint(spoken)
            #else
            content
                .accessibilityHint(spoken)
                .help(spoken)
            #endif
        } else {
            content
        }
    }
}

/// Behind the view while the app's own tooltip shows, or a chart what a step
/// says: closes it at a press anywhere but on the view, whose own gestures close
/// it, and at Escape.
struct KozmosTooltipDismiss: View {
    let dismiss: () -> Void

    var body: some View {
        ZStack {
            #if os(iOS)
            KozmosPressOutside(onPress: dismiss)
            #endif
            // No element of its own, as the floor switcher's.
            Button(action: dismiss) { EmptyView() }
                .kozmosBorderlessButtonStyle()
                .keyboardShortcut(.cancelAction)
                .opacity(0)
                .accessibilityRepresentation { EmptyView() }
        }
        .accessibilityHidden(true)
    }
}

#if os(iOS)
/// Tells of a press anywhere in its window but on itself, as it lands, and
/// takes none: what is pressed is pressed all the same.
private struct KozmosPressOutside: UIViewRepresentable {
    let onPress: () -> Void

    func makeUIView(context: Context) -> KozmosPressOutsideView { KozmosPressOutsideView() }
    func updateUIView(_ view: KozmosPressOutsideView, context: Context) { view.onPress = onPress }
}

final class KozmosPressOutsideView: UIView, UIGestureRecognizerDelegate {
    var onPress: () -> Void = {}
    private let presses = UITapGestureRecognizer()

    override init(frame: CGRect) {
        super.init(frame: frame)
        isUserInteractionEnabled = false
        presses.delegate = self
        presses.cancelsTouchesInView = false
    }

    required init?(coder: NSCoder) { nil }

    override func willMove(toWindow window: UIWindow?) {
        super.willMove(toWindow: window)
        presses.view?.removeGestureRecognizer(presses)
        window?.addGestureRecognizer(presses)
    }

    func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
        pressed(at: touch.location(in: self))
        return false
    }

    func pressed(at point: CGPoint) {
        if !bounds.contains(point) { onPress() }
    }
}
#endif

/// Where the bubble sits round the view, in the layout's own terms.
enum KozmosTooltipPlacement {
    case top, bottom, leading, trailing
}

/// Puts the bubble beside the view, 4 from it, on its placement's side. Every
/// guide is set, each for its own placement, as the location pin's label
/// sets them: a guide set inside a `switch` is lost, as one set inside the
/// conditional bubble is.
private struct KozmosTooltipPosition: ViewModifier {
    let placement: KozmosTooltipPlacement

    func body(content: Content) -> some View {
        let gap = KozmosDimensions.primitivesLayoutSpacing50
        return content
            .alignmentGuide(.top) { placement == .top ? $0[.bottom] + gap : $0[.top] }
            .alignmentGuide(.bottom) { placement == .bottom ? $0[.top] - gap : $0[.bottom] }
            .alignmentGuide(.leading) { placement == .leading ? $0[.trailing] + gap : $0[.leading] }
            .alignmentGuide(.trailing) { placement == .trailing ? $0[.leading] - gap : $0[.trailing] }
    }
}

/// The bubble the tooltip shows, with its tip toward the view it explains.
/// Internal so a test can draw it without pressing anything.
///
/// Laid out left to right, so the tip is on the side of the bubble the view
/// is on, as drawn, in every language; its text keeps the reading direction
/// it was given.
struct KozmosTooltipBubble: View {
    let text: String
    let side: KozmosTooltipSide
    var tone: KozmosTooltipTone = .default
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.dynamicTypeSize) private var textSize

    /// One line at the default text size, as the web's. Its words grow with
    /// the reader's, and there they wrap: a line of them ran off the screen.
    static func maxWidth(at textSize: DynamicTypeSize) -> CGFloat { textSize > .large ? 280 : .infinity }

    var body: some View {
        let edge = side.edge(in: layoutDirection)
        Group {
            switch edge {
            case .top:
                VStack(spacing: 0) {
                    content
                    KozmosTooltipTip(edge: edge, tone: tone)
                }
            case .bottom:
                VStack(spacing: 0) {
                    KozmosTooltipTip(edge: edge, tone: tone)
                    content
                }
            case .right:
                HStack(spacing: 0) {
                    KozmosTooltipTip(edge: edge, tone: tone)
                    content
                }
            case .left:
                HStack(spacing: 0) {
                    content
                    KozmosTooltipTip(edge: edge, tone: tone)
                }
            }
        }
        .environment(\.layoutDirection, .leftToRight)
    }

    private var content: some View {
        KozmosCappedWidthLayout(cap: Self.maxWidth(at: textSize)) {
            Text(text)
                .environment(\.layoutDirection, layoutDirection)
                .kozmosFont(.small)
                .lineLimit(textSize > .large ? nil : 1)
                .foregroundColor(tone.words)
        }
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
            .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing75)
            .background(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .fill(tone.surface)
            )
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .strokeBorder(tone.edge, lineWidth: 1)
            )
            .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
    }
}

private struct KozmosTooltipTip: View {
    let edge: KozmosTooltipEdge
    let tone: KozmosTooltipTone

    var body: some View {
        ZStack {
            KozmosTooltipTipShape(edge: edge).fill(tone.edge)
            KozmosTooltipTipShape(edge: edge, line: 1).fill(tone.surface)
        }
        .frame(width: edge.isSide ? 4 : 8, height: edge.isSide ? 8 : 4)
        // 1 over the bubble's edge, as the web's tip and Figma's (site
        // GAP-74), so the edge does not run across where the two meet. It is
        // drawn over the bubble and its shadow on every side.
        .offset(x: edge == .right ? 1 : edge == .left ? -1 : 0, y: edge == .bottom ? 1 : edge == .top ? -1 : 0)
        .zIndex(1)
    }
}

/// The tip, pointing at the view the bubble explains, as drawn: from a bubble
/// on the view's right it points left. SwiftUI must not mirror it: unset, a
/// shape mirrors itself right to left in an app that deploys to iOS 17 or
/// later and not in one that deploys to iOS 16.
struct KozmosTooltipTipShape: Shape {
    let edge: KozmosTooltipEdge
    /// How far in from its free sides, leaving the bubble's edge round it.
    var line: CGFloat = 0

    func path(in rect: CGRect) -> Path {
        switch edge {
        case .top:
            return kozmosBubblePointer(from: CGPoint(x: rect.minX, y: rect.minY), to: CGPoint(x: rect.maxX, y: rect.minY),
                                       tip: CGPoint(x: rect.midX, y: rect.maxY), line: line)
        case .bottom:
            return kozmosBubblePointer(from: CGPoint(x: rect.minX, y: rect.maxY), to: CGPoint(x: rect.maxX, y: rect.maxY),
                                       tip: CGPoint(x: rect.midX, y: rect.minY), line: line)
        case .right:
            return kozmosBubblePointer(from: CGPoint(x: rect.maxX, y: rect.minY), to: CGPoint(x: rect.maxX, y: rect.maxY),
                                       tip: CGPoint(x: rect.minX, y: rect.midY), line: line)
        case .left:
            return kozmosBubblePointer(from: CGPoint(x: rect.minX, y: rect.minY), to: CGPoint(x: rect.minX, y: rect.maxY),
                                       tip: CGPoint(x: rect.maxX, y: rect.midY), line: line)
        }
    }

    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}

public extension View {
    /// Shows `text` in a bubble on hover, or while a finger holds the view. Pass
    /// `isAccessibilityHint: false` where the text repeats the view's label,
    /// and `tone: .inverse` for the dark bubble (decision 192).
    ///
    /// `isPresented` is for an app that shows the bubble itself, and closes it
    /// at a press anywhere else or Escape; `onOpenChange` is told as the
    /// reader opens it and closes it; and `accessibilityLabel` is what
    /// VoiceOver reads in place of `text`.
    func kozmosTooltip(_ text: String, side: KozmosTooltipSide = .top, tone: KozmosTooltipTone = .default,
                       isAccessibilityHint: Bool = true, isPresented: Binding<Bool>? = nil,
                       accessibilityLabel: String? = nil, onOpenChange: ((Bool) -> Void)? = nil) -> some View {
        modifier(KozmosTooltip(text: text, side: side, tone: tone, isAccessibilityHint: isAccessibilityHint,
                               isPresented: isPresented, accessibilityLabel: accessibilityLabel, onOpenChange: onOpenChange))
    }
}
