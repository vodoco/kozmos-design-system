import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

/// Which side of its target the card prefers, React's `side`. It moves to the
/// other side where there is no room, as React's does.
public enum KozmosTourStepSide: String, CaseIterable, Sendable {
    case top
    case right
    case bottom
    case left

    var opposite: KozmosTourStepSide {
        switch self {
        case .top: return .bottom
        case .bottom: return .top
        case .left: return .right
        case .right: return .left
        }
    }

    var isVertical: Bool { self == .top || self == .bottom }
}

/// Where the card lines up along its target's side, React's `align`: start
/// and end follow the reader's direction above and below a target.
public enum KozmosTourStepAlign: String, CaseIterable, Sendable {
    case start
    case center
    case end
}

/// The instruction's tone, React's `instructionTone`: info points (Pointr's
/// cursor-02), warning keeps its own mark.
public enum KozmosTourStepInstructionTone: String, CaseIterable, Sendable {
    case info
    case warning

    var noticeTone: KozmosNoticeTone { self == .info ? .info : .warning }
}

/// How many steps a tour has and the one shown, as React's `tourStepCount`:
/// no `stepCount` is 0, no position and no progress; a step past the count
/// reads as the last, one before the first as the first.
struct KozmosTourStepCount: Equatable {
    let count: Int
    let shown: Int

    init(stepCount: Int?, step: Int) {
        count = max(0, stepCount ?? 0)
        shown = min(max(step, 1), count)
    }
}

/// Where the card sits, worked out before anything is drawn, so the rules
/// can be tested: beside the anchor on `side`, or on the other side where it
/// runs out of room, lined up by `align`, slid to keep 16 from the region's
/// edges, as React's (Radix's) placement does. With nothing to point at it
/// sits in the middle with no arrow (decision 139).
struct KozmosTourStepPlacement: Equatable {
    /// The card's top left corner, in the region's coordinates.
    var origin: CGPoint
    /// The side of the anchor it is on; nil in the middle, with no arrow.
    var side: KozmosTourStepSide?
    /// The arrow's middle along the card's edge that faces the anchor, from
    /// the card's left or top.
    var arrow: CGFloat

    /// From the region's edges, the card keeps layout.spacing.200.
    static let edge: CGFloat = 16
    /// The card's edge from its anchor: React's offset (the cut-out's 8 and
    /// ring's 2, 3 to the arrow's tip, less the arrow's 1 over the card)
    /// and the arrow's 12.
    static let offset: CGFloat = 24
    static let arrowWidth: CGFloat = 24
    static let arrowDepth: CGFloat = 12

    /// The side the card goes on: the preferred one, else the other where
    /// it runs over less. Beside a target with no room either side, above or
    /// below it instead: a native choice, where React narrows the card.
    static func side(
        for card: CGSize, anchor: CGRect, in bounds: CGRect, preferring side: KozmosTourStepSide
    ) -> KozmosTourStepSide {
        let inner = bounds.insetBy(dx: edge, dy: edge)
        func overflow(_ on: KozmosTourStepSide) -> CGFloat {
            let room: CGFloat
            switch on {
            case .top: room = anchor.minY - inner.minY
            case .bottom: room = inner.maxY - anchor.maxY
            case .left: room = anchor.minX - inner.minX
            case .right: room = inner.maxX - anchor.maxX
            }
            return max(0, (on.isVertical ? card.height : card.width) + offset - room)
        }
        var placed = side
        if overflow(side) > 0, overflow(side.opposite) < overflow(side) { placed = side.opposite }
        if !placed.isVertical, overflow(placed) > 0 {
            placed = overflow(.bottom) <= overflow(.top) ? .bottom : .top
        }
        return placed
    }

    /// The room on a side of the anchor, less the card's offset: as tall as
    /// the card may be above or below it.
    static func room(on side: KozmosTourStepSide, of anchor: CGRect, in bounds: CGRect) -> CGFloat {
        let inner = bounds.insetBy(dx: edge, dy: edge)
        switch side {
        case .top: return anchor.minY - inner.minY - offset
        case .bottom: return inner.maxY - anchor.maxY - offset
        case .left, .right: return inner.height
        }
    }

    static func place(
        card: CGSize, anchor: CGRect?, in bounds: CGRect, side: KozmosTourStepSide,
        align: KozmosTourStepAlign, rightToLeft: Bool
    ) -> KozmosTourStepPlacement {
        let inner = bounds.insetBy(dx: edge, dy: edge)
        func clamp(_ value: CGFloat, _ low: CGFloat, _ high: CGFloat) -> CGFloat {
            high < low ? low : min(max(value, low), high)
        }
        guard let anchor else {
            return KozmosTourStepPlacement(
                origin: CGPoint(
                    x: clamp(bounds.midX - card.width / 2, inner.minX, inner.maxX - card.width),
                    y: clamp(bounds.midY - card.height / 2, inner.minY, inner.maxY - card.height)),
                side: nil, arrow: 0)
        }
        let placed = Self.side(for: card, anchor: anchor, in: bounds, preferring: side)
        var x: CGFloat
        var y: CGFloat
        if placed.isVertical {
            y = placed == .top ? anchor.minY - offset - card.height : anchor.maxY + offset
            let start = rightToLeft ? anchor.maxX - card.width : anchor.minX
            let end = rightToLeft ? anchor.minX : anchor.maxX - card.width
            switch align {
            case .start: x = start
            case .center: x = anchor.midX - card.width / 2
            case .end: x = end
            }
        } else {
            x = placed == .left ? anchor.minX - offset - card.width : anchor.maxX + offset
            switch align {
            case .start: y = anchor.minY
            case .center: y = anchor.midY - card.height / 2
            case .end: y = anchor.maxY - card.height
            }
        }
        // Slid to stay inside, across and along: a card with no room covers
        // its anchor rather than leave the region.
        x = clamp(x, inner.minX, inner.maxX - card.width)
        y = clamp(y, inner.minY, inner.maxY - card.height)
        // The arrow points at the anchor's middle, kept off the card's corners.
        let inset = KozmosDimensions.semanticsRadiusControl + arrowWidth / 2
        let arrow = placed.isVertical
            ? clamp(anchor.midX - x, inset, card.width - inset)
            : clamp(anchor.midY - y, inset, card.height - inset)
        return KozmosTourStepPlacement(origin: CGPoint(x: x, y: y), side: placed, arrow: arrow)
    }
}

// MARK: - Targets

/// The views a tour can point at, by the id each was marked with.
struct KozmosTourTargetsKey: PreferenceKey {
    static let defaultValue: [AnyHashable: Anchor<CGRect>] = [:]
    static func reduce(value: inout [AnyHashable: Anchor<CGRect>], nextValue: () -> [AnyHashable: Anchor<CGRect>]) {
        value.merge(nextValue()) { _, next in next }
    }
}

/// A request to move VoiceOver's focus back to a target when a step closes
/// with focus in it, as React's PopoverContent gives focus back.
struct KozmosTourFocusReturn: Equatable {
    var id: AnyHashable?
    var request: Int
}

private struct KozmosTourFocusReturnKey: EnvironmentKey {
    static let defaultValue: KozmosTourFocusReturn? = nil
}

private struct KozmosTourReturnFocusActionKey: EnvironmentKey {
    static let defaultValue: (() -> Void)? = nil
}

/// The lit target and what a press on it reports: it is outside the card,
/// as React's onInteractOutside has it, and the target still takes it.
struct KozmosTourOutside {
    var target: AnyHashable?
    var report: () -> Void
}

private struct KozmosTourOutsideKey: EnvironmentKey {
    static let defaultValue: KozmosTourOutside? = nil
}

/// How the card says what it has to say: VoiceOver's announcement, else a
/// test's ear.
private struct KozmosTourAnnounceKey: EnvironmentKey {
    static let defaultValue: (KozmosNoticeAnnouncement) -> Void = kozmosTourPost
}

/// Says an announcement through VoiceOver, after what it is saying when queued.
func kozmosTourPost(_ announcement: KozmosNoticeAnnouncement) {
    #if canImport(UIKit)
    UIAccessibility.post(
        notification: .announcement,
        argument: NSAttributedString(
            string: announcement.message,
            attributes: [.accessibilitySpeechQueueAnnouncement: announcement.queued]))
    #endif
}

extension EnvironmentValues {
    var kozmosTourFocusReturn: KozmosTourFocusReturn? {
        get { self[KozmosTourFocusReturnKey.self] }
        set { self[KozmosTourFocusReturnKey.self] = newValue }
    }

    var kozmosTourReturnFocus: (() -> Void)? {
        get { self[KozmosTourReturnFocusActionKey.self] }
        set { self[KozmosTourReturnFocusActionKey.self] = newValue }
    }

    var kozmosTourOutside: KozmosTourOutside? {
        get { self[KozmosTourOutsideKey.self] }
        set { self[KozmosTourOutsideKey.self] = newValue }
    }

    var kozmosTourAnnounce: (KozmosNoticeAnnouncement) -> Void {
        get { self[KozmosTourAnnounceKey.self] }
        set { self[KozmosTourAnnounceKey.self] = newValue }
    }
}

private struct KozmosTourTargetModifier: ViewModifier {
    let id: AnyHashable
    @Environment(\.kozmosTourFocusReturn) private var focusReturn
    @Environment(\.kozmosTourOutside) private var outside
    @AccessibilityFocusState private var focused: Bool

    @ViewBuilder
    func body(content: Content) -> some View {
        let report = outside.flatMap { $0.target == id ? $0.report : nil }
        let marked = content
            .anchorPreference(key: KozmosTourTargetsKey.self, value: .bounds) { [id: $0] }
            // Lit, a press on it is outside the card too, and still its own.
            .simultaneousGesture(TapGesture().onEnded { report?() }, including: report == nil ? .subviews : .all)
        // Only inside a tour's region: a view no tour can point at carries no
        // focus binding.
        if focusReturn != nil {
            marked
                .accessibilityFocused($focused)
                .onChange(of: focusReturn) { request in
                    if let request, request.request > 0, request.id == id { focused = true }
                }
        } else {
            marked
        }
    }
}

// MARK: - The card

/// The step a card shows and its instruction: a new step is read from its
/// top, so only a change within a step is announced.
struct KozmosTourStepSaid: Equatable {
    var step: Int
    var instruction: String?
}

/// What VoiceOver's focus can be on in a step's card: where it starts, and
/// whether it is still in the card when the step closes.
enum KozmosTourStepFocus: Hashable {
    case eyebrow, close, title, body, instruction, progress, dismiss, back, secondary, next
}

/// One step of a product tour (GAP-188), React's `TourStep`: the card. Show it
/// with `.kozmosTourStep(open:target:anchor:side:align:onInteractOutside:)`
/// on the region it is drawn over, which lights the view marked
/// `.kozmosTourTarget(_:)` with that id through Backdrop's cut-out and puts
/// the card beside it, its arrow pointing at it.
///
/// The tour's name and position, Close, a title, a body, what to do now as an
/// info or warning Notice, any content, the progress as a bar, and the footer:
/// a dismiss link at the start, then Back, a secondary action and Next. With no
/// `stepCount` it draws no position and no progress; with no Back and no Next
/// it is a coachmark (GAP-157), a single hint beside a control.
///
/// It is one step and it is controlled: the sequence, pausing and resuming are
/// the product's. Keep one and change its values as the tour moves on.
/// VoiceOver's focus moves to the top of the card as it opens and with each
/// new step, and back to the anchor, else the target, when it closes with
/// focus in it. VoiceOver's escape (a two-finger scrub) and a keyboard's
/// Escape call `onClose`; a tap on the dim or on the lit target calls
/// `onInteractOutside` and leaves the step open, and the target still takes
/// its tap.
public struct KozmosTourStep<Content: View>: View {
    let title: String
    let tourLabel: String?
    let step: Int
    let stepCount: Int?
    let bodyText: String?
    let instruction: String?
    let instructionTone: KozmosTourStepInstructionTone
    let nextDisabled: Bool
    let backLabel: String
    let nextLabel: String
    let secondaryLabel: String
    let dismissLabel: String
    let closeLabel: String
    let progressLabel: String
    let positionLabel: (Int, Int) -> String
    let onBack: (() -> Void)?
    let onNext: (() -> Void)?
    let onSecondary: (() -> Void)?
    let onDismiss: (() -> Void)?
    let onClose: (() -> Void)?
    let content: Content?

    @AccessibilityFocusState private var focus: KozmosTourStepFocus?
    @State private var focusInCard = false
    /// The step and instruction last drawn.
    @State private var said: KozmosTourStepSaid
    @Environment(\.kozmosTourReturnFocus) private var returnFocus
    @Environment(\.kozmosTourAnnounce) private var announce

    /// - Parameters:
    ///   - title: The step's title, its name.
    ///   - tourLabel: The tour's name, before the position: "Map tour".
    ///   - step: This step, from 1.
    ///   - stepCount: How many steps the tour has; nil draws no position and
    ///     no progress.
    ///   - body: What the step says.
    ///   - instruction: What to do now, in a Notice. One that arrives or
    ///     changes while the step is open is read out.
    ///   - instructionTone: Info, with a pointer, or warning.
    ///   - nextDisabled: Next waits for the visitor to do what it asks.
    ///   - positionLabel: The position's words, "2 of 5" by default.
    ///   - onBack: Given, Back is drawn and calls it; so for each action.
    ///   - onDismiss: The "Don't show again" link at the footer's start.
    ///   - onClose: Close at the top end, and Escape.
    ///   - content: Anything more, under the instruction.
    public init(
        title: String,
        tourLabel: String? = nil,
        step: Int = 1,
        stepCount: Int? = nil,
        body: String? = nil,
        instruction: String? = nil,
        instructionTone: KozmosTourStepInstructionTone = .info,
        nextDisabled: Bool = false,
        backLabel: String = "Back",
        nextLabel: String = "Next",
        secondaryLabel: String = "Not now",
        dismissLabel: String = "Don't show again",
        closeLabel: String = "Close",
        progressLabel: String = "Tour progress",
        positionLabel: @escaping (_ step: Int, _ count: Int) -> String = KozmosTourStepWords.position,
        onBack: (() -> Void)? = nil,
        onNext: (() -> Void)? = nil,
        onSecondary: (() -> Void)? = nil,
        onDismiss: (() -> Void)? = nil,
        onClose: (() -> Void)? = nil,
        @ViewBuilder content: () -> Content
    ) {
        self.title = title
        self.tourLabel = tourLabel.flatMap { $0.isEmpty ? nil : $0 }
        self.step = step
        self.stepCount = stepCount
        self.bodyText = body.flatMap { $0.isEmpty ? nil : $0 }
        let instruction = instruction.flatMap { $0.isEmpty ? nil : $0 }
        self.instruction = instruction
        self._said = State(initialValue: KozmosTourStepSaid(step: step, instruction: instruction))
        self.instructionTone = instructionTone
        self.nextDisabled = nextDisabled
        self.backLabel = backLabel
        self.nextLabel = nextLabel
        self.secondaryLabel = secondaryLabel
        self.dismissLabel = dismissLabel
        self.closeLabel = closeLabel
        self.progressLabel = progressLabel
        self.positionLabel = positionLabel
        self.onBack = onBack
        self.onNext = onNext
        self.onSecondary = onSecondary
        self.onDismiss = onDismiss
        self.onClose = onClose
        self.content = Content.self == EmptyView.self ? nil : content()
    }

    var counted: KozmosTourStepCount { KozmosTourStepCount(stepCount: stepCount, step: step) }

    /// The position's words, nil with no count.
    var position: String? {
        let counted = counted
        return counted.count > 0 ? positionLabel(counted.shown, counted.count) : nil
    }

    var hasActions: Bool { onBack != nil || onSecondary != nil || onNext != nil }

    /// The eyebrow's words for VoiceOver: the tour, then the position.
    var eyebrowLabel: String? {
        let parts = [tourLabel, position].compactMap { $0 }
        return parts.isEmpty ? nil : parts.joined(separator: ", ")
    }

    /// Where VoiceOver's focus starts: the top of the card.
    var firstFocus: KozmosTourStepFocus { eyebrowLabel == nil ? .title : .eyebrow }

    /// The dismiss link's three actions need the width (React's 432).
    var isWide: Bool { onDismiss != nil }

    public var body: some View {
        // The sections scroll inside the card when the room beside the target
        // is shorter than the step.
        ViewThatFits(in: .vertical) {
            sections
            ScrollView { sections }
        }
        .background(KozmosColors.semanticsSurface0)
        .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)
                .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1)
        )
        .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
        .accessibilityElement(children: .contain)
        .modifier(KozmosTourStepEscape(onClose: onClose))
        .task(id: step) {
            // A new step is read from its top, as React's card is drawn anew.
            try? await Task.sleep(nanoseconds: 150_000_000)
            focus = firstFocus
        }
        .onChange(of: focus) { focusInCard = $0 != nil }
        .onChange(of: KozmosTourStepSaid(step: step, instruction: instruction)) { now in
            if let announcement = Self.announcement(from: said, to: now) { announce(announcement) }
            said = now
        }
        .onDisappear {
            if focusInCard { returnFocus?() }
        }
    }

    private var sections: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            header
            if let bodyText {
                KozmosText(bodyText, style: .subheadline, tone: .muted)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityFocused($focus, equals: .body)
            }
            if let instruction {
                KozmosNotice(
                    instruction, tone: instructionTone.noticeTone, iconAlign: .center,
                    collapsible: false, live: .off
                )
                // What to do points; a warning keeps its own mark.
                .partMark(instructionTone == .info ? "Cursor02" : nil)
                .accessibilityFocused($focus, equals: .instruction)
            }
            if let content {
                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                    content
                }
            }
            if let position {
                progress(position)
            }
            if onDismiss != nil || hasActions {
                footer
            }
        }
        .padding(KozmosDimensions.primitivesLayoutSpacing200)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// The tour's name and position, 8 over the title, and Close in the top
    /// end corner, out of the flow: the words wrap 8 before it, and its icon
    /// ends 16 in, on the words' first line. Read eyebrow, Close, title.
    private var header: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            if let tourLabel, let position {
                (Text(tourLabel) + Text(" · ") + Text(position)).modifier(KozmosTourStepEyebrow())
                    .accessibilityLabel(eyebrowLabel ?? "")
                    .accessibilityFocused($focus, equals: .eyebrow)
                    .accessibilitySortPriority(3)
            } else if let eyebrow = tourLabel ?? position {
                Text(eyebrow).modifier(KozmosTourStepEyebrow())
                    .accessibilityFocused($focus, equals: .eyebrow)
                    .accessibilitySortPriority(3)
            }
            KozmosHeading(title, level: .h4)
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityFocused($focus, equals: .title)
                .accessibilitySortPriority(1)
        }
        .padding(.trailing, onClose == nil ? 0 : Self.closeRoom)
        .frame(maxWidth: .infinity, alignment: .leading)
        .overlay(alignment: .topTrailing) {
            if let onClose {
                // Pointr's x-close at 16, as React's XClose (decision 253).
                KozmosIconButton(closeMarkSize: 16, variant: .ghost, action: onClose)
                    .accessibilityLabel(closeLabel)
                    .keyboardShortcut(.cancelAction)
                    .padding(.top, eyebrowLabel == nil ? Self.closeTopBesideTitle : Self.closeTopBesideEyebrow)
                    .padding(.trailing, Self.closeOutset)
                    .accessibilityFocused($focus, equals: .close)
                    .accessibilitySortPriority(2)
            }
        }
        .accessibilityElement(children: .contain)
    }

    /// Close's 44 ends 2 inside the card's edge, its icon on the sections' 16.
    static var closeOutset: CGFloat { (KozmosDimensions.primitivesLayoutSpacing200 - 2) * -1 }
    /// The words end 8 before Close's 44: 2 + 44 + 8, less the sections' 16.
    static var closeRoom: CGFloat { 2 + 44 + KozmosDimensions.primitivesLayoutSpacing100 - KozmosDimensions.primitivesLayoutSpacing200 }
    /// Close centred on the title's first 28 line: 8 from the card's top.
    static var closeTopBesideTitle: CGFloat { (28 - 44) / 2 }
    /// On the eyebrow's 16 line: 2 from the card's top.
    static var closeTopBesideEyebrow: CGFloat { (16 - 44) / 2 }

    /// The bar fills the row, the position beside it, 12 apart. VoiceOver
    /// reads the bar as the position, "2 of 5", not as a percentage; the
    /// words beside it are not read again.
    private func progress(_ position: String) -> some View {
        let counted = counted
        let fraction = counted.count > 0 ? CGFloat(counted.shown) / CGFloat(counted.count) : 0
        return HStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            Capsule()
                .fill(KozmosColors.primitivesColorsBackground200)
                .overlay(alignment: .leading) {
                    GeometryReader { proxy in
                        Capsule()
                            .fill(KozmosColors.primitivesColorsTheme600)
                            .frame(width: proxy.size.width * fraction)
                    }
                }
                .frame(height: 8)
                .accessibilityElement()
                .accessibilityLabel(progressLabel)
                .accessibilityValue(position)
                .accessibilityFocused($focus, equals: .progress)
            KozmosText(position, style: .caption, tone: .muted)
                .fixedSize()
                .accessibilityHidden(true)
        }
    }

    /// The dismiss link at the start; Back, the secondary action and Next at
    /// the end. Where they don't fit on one line, the actions go under the
    /// link, still at the end, and then one under another.
    private var footer: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                dismiss
                Spacer(minLength: 0)
                actions(HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) { actionButtons })
            }
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                dismiss
                actions(HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) { actionButtons })
                    .frame(maxWidth: .infinity, alignment: .trailing)
            }
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                dismiss
                actions(VStack(alignment: .trailing, spacing: KozmosDimensions.primitivesLayoutSpacing100) { actionButtons })
                    .frame(maxWidth: .infinity, alignment: .trailing)
            }
        }
    }

    @ViewBuilder
    private var dismiss: some View {
        if let onDismiss {
            KozmosButton(dismissLabel, variant: .link, size: .sm, action: onDismiss)
                .accessibilityFocused($focus, equals: .dismiss)
        }
    }

    @ViewBuilder
    private func actions<Stack: View>(_ stack: Stack) -> some View {
        if hasActions { stack }
    }

    @ViewBuilder
    private var actionButtons: some View {
        if let onBack {
            KozmosButton(backLabel, variant: .ghost, size: .sm, action: onBack)
                .accessibilityFocused($focus, equals: .back)
        }
        if let onSecondary {
            KozmosButton(secondaryLabel, variant: .outline, size: .sm, action: onSecondary)
                .accessibilityFocused($focus, equals: .secondary)
        }
        if let onNext {
            KozmosButton(nextLabel, size: .sm, isDisabled: nextDisabled, action: onNext)
                .accessibilityFocused($focus, equals: .next)
        }
    }

    /// An instruction that arrives or changes within a step is read out
    /// after what VoiceOver is saying, as React's status region is; a new
    /// step's is read with the step, as React draws its card anew.
    static func announcement(from old: KozmosTourStepSaid, to new: KozmosTourStepSaid) -> KozmosNoticeAnnouncement? {
        guard new.step == old.step, let text = new.instruction, !text.isEmpty, text != old.instruction else { return nil }
        return KozmosNoticeAnnouncement(message: text, queued: true)
    }
}

extension KozmosTourStep where Content == EmptyView {
    /// A step with nothing more under its instruction.
    public init(
        title: String,
        tourLabel: String? = nil,
        step: Int = 1,
        stepCount: Int? = nil,
        body: String? = nil,
        instruction: String? = nil,
        instructionTone: KozmosTourStepInstructionTone = .info,
        nextDisabled: Bool = false,
        backLabel: String = "Back",
        nextLabel: String = "Next",
        secondaryLabel: String = "Not now",
        dismissLabel: String = "Don't show again",
        closeLabel: String = "Close",
        progressLabel: String = "Tour progress",
        positionLabel: @escaping (_ step: Int, _ count: Int) -> String = KozmosTourStepWords.position,
        onBack: (() -> Void)? = nil,
        onNext: (() -> Void)? = nil,
        onSecondary: (() -> Void)? = nil,
        onDismiss: (() -> Void)? = nil,
        onClose: (() -> Void)? = nil
    ) {
        self.init(
            title: title, tourLabel: tourLabel, step: step, stepCount: stepCount, body: body,
            instruction: instruction, instructionTone: instructionTone, nextDisabled: nextDisabled,
            backLabel: backLabel, nextLabel: nextLabel, secondaryLabel: secondaryLabel,
            dismissLabel: dismissLabel, closeLabel: closeLabel, progressLabel: progressLabel,
            positionLabel: positionLabel, onBack: onBack, onNext: onNext, onSecondary: onSecondary,
            onDismiss: onDismiss, onClose: onClose
        ) { EmptyView() }
    }
}

/// The position's words by default, as React's "{step} of {count}".
public enum KozmosTourStepWords {
    public static func position(_ step: Int, _ count: Int) -> String { "\(step) of \(count)" }
}

/// The tour's name and position: Text xs semibold in the theme's 600.
private struct KozmosTourStepEyebrow: ViewModifier {
    func body(content: Content) -> some View {
        content
            .font(KozmosTypography.caption.weight(.semibold))
            .foregroundColor(KozmosColors.primitivesColorsTheme600)
            .fixedSize(horizontal: false, vertical: true)
    }
}

/// VoiceOver's escape calls `onClose`; with none, the step stays as it is.
private struct KozmosTourStepEscape: ViewModifier {
    let onClose: (() -> Void)?

    @ViewBuilder
    func body(content: Content) -> some View {
        if let onClose {
            content.accessibilityAction(.escape) { onClose() }
        } else {
            content
        }
    }
}

// MARK: - Placing the card

/// The arrow, 24 across and 12 deep, its tip pointing `toward` the anchor;
/// it overlaps the card by 1, over its edge.
struct KozmosTourStepArrow: Shape {
    var toward: KozmosTourStepSide

    func path(in rect: CGRect) -> Path {
        var path = Path()
        switch toward {
        case .top:
            path.move(to: CGPoint(x: rect.minX, y: rect.maxY))
            path.addLine(to: CGPoint(x: rect.midX, y: rect.minY))
            path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
        case .bottom:
            path.move(to: CGPoint(x: rect.minX, y: rect.minY))
            path.addLine(to: CGPoint(x: rect.midX, y: rect.maxY))
            path.addLine(to: CGPoint(x: rect.maxX, y: rect.minY))
        case .left:
            path.move(to: CGPoint(x: rect.maxX, y: rect.minY))
            path.addLine(to: CGPoint(x: rect.minX, y: rect.midY))
            path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
        case .right:
            path.move(to: CGPoint(x: rect.minX, y: rect.minY))
            path.addLine(to: CGPoint(x: rect.maxX, y: rect.midY))
            path.addLine(to: CGPoint(x: rect.minX, y: rect.maxY))
        }
        path.closeSubpath()
        return path
    }

    /// `toward` is a side on the screen, and the layer it is drawn in is left
    /// to right whatever the reader's direction: never mirrored again.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}

/// Places the card, then the one arrow that points at the anchor: subview 0
/// is the card, 1 to 4 the arrows pointing up, down, left and right. Laid out
/// left to right; the card's own content keeps the reader's direction.
struct KozmosTourStepLayout: Layout {
    var anchor: CGRect?
    var bounds: CGRect
    var side: KozmosTourStepSide
    var align: KozmosTourStepAlign
    var rightToLeft: Bool
    var width: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        proposal.replacingUnspecifiedDimensions()
    }

    /// The card's size and where it goes.
    func placement(for card: LayoutSubview) -> (size: CGSize, placement: KozmosTourStepPlacement) {
        let inner = bounds.insetBy(dx: KozmosTourStepPlacement.edge, dy: KozmosTourStepPlacement.edge)
        let cardWidth = max(0, min(width, inner.width))
        let ideal = card.sizeThatFits(ProposedViewSize(width: cardWidth, height: nil)).height
        var height = min(ideal, inner.height)
        if let anchor {
            let placed = KozmosTourStepPlacement.side(
                for: CGSize(width: cardWidth, height: height), anchor: anchor, in: bounds, preferring: side)
            // As tall as the room on its side, where the sections scroll.
            let room = KozmosTourStepPlacement.room(on: placed, of: anchor, in: bounds)
            height = min(height, max(room, min(ideal, 120)))
            let size = card.sizeThatFits(ProposedViewSize(width: cardWidth, height: height))
            let fitted = CGSize(width: cardWidth, height: min(size.height, height))
            return (fitted, KozmosTourStepPlacement.place(
                card: fitted, anchor: anchor, in: bounds, side: placed, align: align, rightToLeft: rightToLeft))
        }
        let fitted = CGSize(width: cardWidth, height: height)
        return (fitted, KozmosTourStepPlacement.place(
            card: fitted, anchor: nil, in: bounds, side: side, align: align, rightToLeft: rightToLeft))
    }

    func placeSubviews(in rect: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard let card = subviews.first else { return }
        let (size, placed) = placement(for: card)
        let origin = CGPoint(x: rect.minX + placed.origin.x, y: rect.minY + placed.origin.y)
        card.place(at: origin, anchor: .topLeading, proposal: ProposedViewSize(size))
        let arrows: [KozmosTourStepSide] = [.top, .bottom, .left, .right]
        let width = KozmosTourStepPlacement.arrowWidth
        let depth = KozmosTourStepPlacement.arrowDepth
        for (index, toward) in arrows.enumerated() where index + 1 < subviews.count {
            let arrow = subviews[index + 1]
            // The arrow points back at the anchor from the card's side.
            guard let side = placed.side, side.opposite == toward else {
                arrow.place(at: origin, anchor: .topLeading, proposal: .zero)
                continue
            }
            let frame: CGRect
            switch side {
            case .bottom:
                frame = CGRect(x: origin.x + placed.arrow - width / 2, y: origin.y - depth + 1, width: width, height: depth)
            case .top:
                frame = CGRect(x: origin.x + placed.arrow - width / 2, y: origin.y + size.height - 1, width: width, height: depth)
            case .right:
                frame = CGRect(x: origin.x - depth + 1, y: origin.y + placed.arrow - width / 2, width: depth, height: width)
            case .left:
                frame = CGRect(x: origin.x + size.width - 1, y: origin.y + placed.arrow - width / 2, width: depth, height: width)
            }
            arrow.place(at: frame.origin, anchor: .topLeading, proposal: ProposedViewSize(frame.size))
        }
    }
}

private struct KozmosTourStepModifier<Card: View>: ViewModifier {
    let open: Bool
    let target: AnyHashable?
    let anchor: AnyHashable?
    let side: KozmosTourStepSide
    let align: KozmosTourStepAlign
    let onInteractOutside: (() -> Void)?
    let card: KozmosTourStep<Card>

    @State private var focusReturn = KozmosTourFocusReturn(id: nil, request: 0)
    @Environment(\.layoutDirection) private var direction
    /// The card's widths follow the reader's text size, as React's rem do:
    /// 372, the design's step card; 420 with nothing to point at (decision
    /// 139); 432 with the dismiss link, wherever it sits.
    @ScaledMetric(relativeTo: .body) private var stepWidth: CGFloat = 372
    @ScaledMetric(relativeTo: .body) private var centredWidth: CGFloat = 420
    @ScaledMetric(relativeTo: .body) private var wideWidth: CGFloat = 432

    func body(content: Content) -> some View {
        content
            .environment(\.kozmosTourFocusReturn, focusReturn)
            .environment(\.kozmosTourOutside, open ? onInteractOutside.map { KozmosTourOutside(target: target, report: $0) } : nil)
            .overlayPreferenceValue(KozmosTourTargetsKey.self) { anchors in
                if open {
                    GeometryReader { proxy in
                        layer(anchors: anchors, proxy: proxy)
                    }
                    .environment(\.layoutDirection, .leftToRight)
                }
            }
    }

    private func layer(anchors: [AnyHashable: Anchor<CGRect>], proxy: GeometryProxy) -> some View {
        let lit = target.flatMap { anchors[$0] }.map { proxy[$0] }
        // The card sits by its anchor, else by what is lit (GAP-220).
        let placedBy = anchor.flatMap { anchors[$0] }.map { proxy[$0] } ?? lit
        let insets = proxy.safeAreaInsets
        let bounds = CGRect(
            x: insets.leading, y: insets.top,
            width: max(0, proxy.size.width - insets.leading - insets.trailing),
            height: max(0, proxy.size.height - insets.top - insets.bottom))
        let width = card.isWide ? wideWidth : (placedBy == nil ? centredWidth : stepWidth)
        let returnTo = anchor ?? target
        return ZStack(alignment: .topLeading) {
            KozmosBackdrop(target: lit, onTap: { onInteractOutside?() })
            KozmosTourStepLayout(
                anchor: placedBy, bounds: bounds, side: side, align: align,
                rightToLeft: direction == .rightToLeft, width: width
            ) {
                card
                    .environment(\.layoutDirection, direction)
                    .environment(\.kozmosTourReturnFocus) {
                        focusReturn = KozmosTourFocusReturn(id: returnTo, request: focusReturn.request + 1)
                    }
                ForEach([KozmosTourStepSide.top, .bottom, .left, .right], id: \.self) { toward in
                    KozmosTourStepArrow(toward: toward)
                        .fill(KozmosColors.semanticsSurface0)
                        .shadow(color: KozmosColors.primitivesBorderBevelBottom, radius: 1, x: 0, y: 1)
                        .accessibilityHidden(true)
                        .allowsHitTesting(false)
                }
            }
        }
        .frame(width: proxy.size.width, height: proxy.size.height, alignment: .topLeading)
    }
}

extension View {
    /// Marks a view a tour step can light and point at, by an id the step's
    /// `target` or `anchor` names: a control, a row, a region of the map.
    public func kozmosTourTarget(_ id: AnyHashable) -> some View {
        modifier(KozmosTourTargetModifier(id: id))
    }

    /// Draws a tour step over this view, the region it is drawn in (the
    /// screen, or a sheet): React's `TourStep`.
    ///
    /// Backdrop dims the region and its cut-out lights the view marked
    /// `.kozmosTourTarget(target)`, which still takes taps; the card sits
    /// beside it on `side`, lined up by `align`, its arrow pointing at it.
    /// With `anchor`, the card sits beside that view instead while the target
    /// stays lit (GAP-220). With no target, or one not on screen, the whole
    /// region is dimmed and the card sits in its middle.
    ///
    /// - Parameters:
    ///   - open: Whether the step is drawn.
    ///   - onInteractOutside: Called on a tap on the dim or on the lit target,
    ///     which still takes it. The step stays open.
    ///   - step: The card, a `KozmosTourStep`.
    public func kozmosTourStep<Content: View>(
        open: Bool = true,
        target: AnyHashable? = nil,
        anchor: AnyHashable? = nil,
        side: KozmosTourStepSide = .bottom,
        align: KozmosTourStepAlign = .center,
        onInteractOutside: (() -> Void)? = nil,
        step: () -> KozmosTourStep<Content>
    ) -> some View {
        modifier(KozmosTourStepModifier(
            open: open, target: target, anchor: anchor, side: side, align: align,
            onInteractOutside: onInteractOutside, card: step()))
    }
}

// MARK: - Previews

private struct KozmosTourStepPreviewScreen: View {
    var target: String? = "layers"
    var side: KozmosTourStepSide = .bottom

    var body: some View {
        VStack(alignment: .leading, spacing: 24) {
            HStack {
                KozmosButton("Layers", variant: .outline) {}
                    .kozmosTourTarget("layers")
                Spacer()
                KozmosButton("Search", variant: .outline) {}
                    .kozmosTourTarget("search")
            }
            KozmosText("Floor plan", style: .headline)
            Spacer()
        }
        .padding(24)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(KozmosColors.primitivesColorsBackground0)
    }
}

#Preview("Step") {
    KozmosTourStepPreviewScreen()
        .kozmosTourStep(target: "layers", align: .start) {
            KozmosTourStep(
                title: "Change what the map shows", tourLabel: "Map tour", step: 2, stepCount: 5,
                body: "Layers turns the map's labels, routes and heat on and off.",
                instruction: "Tap Layers to open it.",
                onBack: {}, onNext: {}, onClose: {})
        }
}

#Preview("Next waits, warning") {
    KozmosTourStepPreviewScreen()
        .kozmosTourStep(target: "search", align: .end) {
            KozmosTourStep(
                title: "Find a place", tourLabel: "Map tour", step: 3, stepCount: 5,
                instruction: "Search needs a connection.", instructionTone: .warning,
                nextDisabled: true, onBack: {}, onNext: {}, onClose: {})
        }
}

#Preview("Welcome, centred") {
    KozmosTourStepPreviewScreen()
        .kozmosTourStep(target: nil) {
            KozmosTourStep(
                title: "Welcome to the map", tourLabel: "Map tour", step: 1, stepCount: 5,
                body: "A short tour of what the map can do.",
                onSecondary: {}, onDismiss: {}, onClose: {})
        }
}

#Preview("Coachmark") {
    KozmosTourStepPreviewScreen()
        .kozmosTourStep(target: "layers", align: .start) {
            KozmosTourStep(title: "New: map layers", body: "Turn the heat map on here.", onClose: {})
        }
}

#Preview("Right to left, dark, largest text") {
    KozmosTourStepPreviewScreen()
        .kozmosTourStep(target: "layers", align: .start) {
            KozmosTourStep(
                title: "Change what the map shows", tourLabel: "Map tour", step: 2, stepCount: 5,
                body: "Layers turns the map's labels, routes and heat on and off.",
                onBack: {}, onNext: {}, onClose: {})
        }
        .environment(\.layoutDirection, .rightToLeft)
        .environment(\.dynamicTypeSize, .accessibility3)
        // The subtree's scheme, not the window's (tokens:theme).
        .environment(\.colorScheme, .dark)
}
