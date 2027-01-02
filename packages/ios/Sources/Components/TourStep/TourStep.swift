import SwiftUI
#if os(iOS)
import GameController
#endif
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

/// Where the card goes, `side`, or the middle (nil), and the most room it
/// may take there.
struct KozmosTourStepFit: Equatable {
    var side: KozmosTourStepSide?
    var size: CGSize
}

/// Where the card sits, worked out before anything is drawn, so the rules
/// can be tested: beside the anchor on `side`, or on the other side where it
/// runs out of room, lined up by `align`, slid along its side to keep 16
/// from the region's edges, and narrowed or shortened to the room it has
/// there, never below the floor (`fit`), as React's (Radix's) placement
/// does. With nothing to point at, or no room to point at it, it sits in the
/// middle with no arrow (decision 139, GAP-382).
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
    /// The least room a side of what the card points at must give for the
    /// card to go there (GAP-382): 240 across (or the card's own width, where
    /// less), which the widest two-action footer (Back and Next, or a
    /// secondary action and Next) fits at the default text size, and 120
    /// down. Where no side gives that, the card is drawn in the middle, so
    /// it can always be seen and closed. It is room, not the card's size.
    static let cardFloor = CGSize(width: 240, height: 120)

    /// The side the card goes on, as React's (floating-ui's flip, with its
    /// best fit): the preferred one where the card fits, else the other where
    /// it fits there, else the one where it runs over less, the preferred on
    /// a tie. It never leaves the axis: beside a target with no room either
    /// side, the card stays beside it and is narrowed to the room (`fit`),
    /// as React's, down to the floor, below which `fit` moves it to the
    /// other axis or the middle.
    static func side(
        for card: CGSize, anchor: CGRect, in bounds: CGRect, preferring side: KozmosTourStepSide
    ) -> KozmosTourStepSide {
        func overflow(_ on: KozmosTourStepSide) -> CGFloat {
            max(0, (on.isVertical ? card.height : card.width) - room(on: on, of: anchor, in: bounds))
        }
        return overflow(side) > 0 && overflow(side.opposite) < overflow(side) ? side.opposite : side
    }

    /// The room for the card on a side of its anchor, past the offset and
    /// short of the edge: as wide as it may be beside it, as tall above or
    /// below it. React's available width and height (floating-ui's size),
    /// which its card's inline-size and max-block-size take. Less than
    /// nothing where the anchor runs into the edge.
    static func room(on side: KozmosTourStepSide, of anchor: CGRect, in bounds: CGRect) -> CGFloat {
        let inner = bounds.insetBy(dx: edge, dy: edge)
        switch side {
        case .top: return anchor.minY - inner.minY - offset
        case .bottom: return inner.maxY - anchor.maxY - offset
        case .left: return anchor.minX - inner.minX - offset
        case .right: return inner.maxX - anchor.maxX - offset
        }
    }

    /// Whether `anchor` is wholly outside `bounds`: scrolled away, or off the
    /// screen.
    static func outside(_ anchor: CGRect, of bounds: CGRect) -> Bool {
        anchor.maxX <= bounds.minX || anchor.minX >= bounds.maxX
            || anchor.maxY <= bounds.minY || anchor.minY >= bounds.maxY
    }

    /// Where the card goes and the most room it may take, as React sizes it,
    /// with a floor (GAP-382). On `side`'s axis first, as React's flip:
    /// beside its anchor no wider than the room on the side it goes to and
    /// as tall as the region inside its edges; above or below it the inner
    /// width wide and as tall as the roomier side. Where that axis cannot
    /// give `floor`, the roomier side of the other axis; where neither can,
    /// or the anchor is wholly outside the region, in the middle, `centred`
    /// wide, as with nothing to point at. `wants` is its width beside an
    /// anchor.
    static func fit(
        wants: CGFloat, centred: CGFloat, anchor: CGRect?, in bounds: CGRect,
        preferring side: KozmosTourStepSide, floor: CGSize = cardFloor
    ) -> KozmosTourStepFit {
        let inner = bounds.insetBy(dx: edge, dy: edge)
        let innerWidth = max(0, inner.width)
        let innerHeight = max(0, inner.height)
        let middle = KozmosTourStepFit(side: nil, size: CGSize(width: min(centred, innerWidth), height: innerHeight))
        guard let anchor, !outside(anchor, of: bounds) else { return middle }
        let narrowest = min(floor.width, wants)
        func room(_ on: KozmosTourStepSide) -> CGFloat { self.room(on: on, of: anchor, in: bounds) }
        func beside(_ on: KozmosTourStepSide) -> KozmosTourStepFit? {
            let width = min(wants, room(on), innerWidth)
            return width >= narrowest && innerHeight >= floor.height
                ? KozmosTourStepFit(side: on, size: CGSize(width: width, height: innerHeight)) : nil
        }
        func aboveOrBelow(_ on: KozmosTourStepSide, tall: CGFloat) -> KozmosTourStepFit? {
            let width = min(wants, innerWidth)
            return width >= narrowest && tall >= floor.height
                ? KozmosTourStepFit(side: on, size: CGSize(width: width, height: min(innerHeight, tall))) : nil
        }
        func roomier(_ one: KozmosTourStepSide, _ other: KozmosTourStepSide) -> KozmosTourStepSide {
            room(other) > room(one) ? other : one
        }
        if side.isVertical {
            // React's flip picks top or bottom by the card's height as it is
            // placed: it is no taller than the roomier side.
            return aboveOrBelow(side, tall: max(room(.top), room(.bottom)))
                ?? beside(roomier(.right, .left))
                ?? middle
        }
        let on = self.side(for: CGSize(width: wants, height: 0), anchor: anchor, in: bounds, preferring: side)
        let other = roomier(.bottom, .top)
        return beside(on) ?? aboveOrBelow(other, tall: room(other)) ?? middle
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
            // Slid along its side to stay inside, never off its anchor
            // (floating-ui's shift with its limiter, as Radix sets it).
            x = min(max(clamp(x, inner.minX, inner.maxX - card.width), anchor.minX - card.width), anchor.maxX)
        } else {
            x = placed == .left ? anchor.minX - offset - card.width : anchor.maxX + offset
            switch align {
            case .start: y = anchor.minY
            case .center: y = anchor.midY - card.height / 2
            case .end: y = anchor.maxY - card.height
            }
            y = min(max(clamp(y, inner.minY, inner.maxY - card.height), anchor.minY - card.height), anchor.maxY)
        }
        // The arrow points at the anchor's middle, kept off the card's corners.
        let inset = KozmosCorner.card + arrowWidth / 2
        let arrow = placed.isVertical
            ? clamp(anchor.midX - x, inset, card.width - inset)
            : clamp(anchor.midY - y, inset, card.height - inset)
        return KozmosTourStepPlacement(origin: CGPoint(x: x, y: y), side: placed, arrow: arrow)
    }
}

// MARK: - Targets

/// The views a tour can point at, by the id each was marked with: several
/// views marked with one id are all kept, and lit as one box round them.
struct KozmosTourTargetsKey: PreferenceKey {
    static let defaultValue: [AnyHashable: [Anchor<CGRect>]] = [:]
    static func reduce(value: inout [AnyHashable: [Anchor<CGRect>]], nextValue: () -> [AnyHashable: [Anchor<CGRect>]]) {
        value.merge(nextValue()) { marked, next in marked + next }
    }
}

/// The views marked with a target that are drawn: one laid out with no size
/// is no box, as React drops an element's empty box (`display: none`), and
/// as Compose does. A `KozmosBackdrop`'s own rects are not views: one of no
/// size is a point, as React lights a rect.
enum KozmosTourTargets {
    static func drawn(_ marked: [CGRect]) -> [CGRect] {
        marked.filter { $0.width > 0 || $0.height > 0 }
    }

    /// The one box round the drawn ones; nil when none is drawn.
    static func box(_ marked: [CGRect]) -> CGRect? {
        KozmosBackdrop.union(drawn(marked))
    }
}

/// What the cut-out glides on, as React's and Compose's: a new target, or a
/// view marked with it coming or going. A view that moves, or changes size,
/// is followed.
struct KozmosTourGlideKey: Hashable {
    var target: AnyHashable?
    var views: Int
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

/// Whether a step moves at all: on, unless the reader asks for less motion.
/// A snapshot turns it off, to draw the step arrived.
private struct KozmosTourMotionKey: EnvironmentKey {
    static let defaultValue = true
}

/// Told how far the card has arrived each time it is placed: a test's eye.
private struct KozmosTourArrivalProbeKey: EnvironmentKey {
    static let defaultValue: ((CGFloat) -> Void)? = nil
}

/// Told where the card is placed, in the region, each time: a test's eye.
private struct KozmosTourCardProbeKey: EnvironmentKey {
    static let defaultValue: ((CGRect) -> Void)? = nil
}

/// Told the cut-out each time it is drawn: a test's eye.
private struct KozmosTourCutoutProbeKey: EnvironmentKey {
    static let defaultValue: (@Sendable (CGRect) -> Void)? = nil
}

/// Told a keyboard's focus in the step, and whether the card takes it, each
/// time either changes: a test's eye.
private struct KozmosTourKeyFocusProbeKey: EnvironmentKey {
    static let defaultValue: ((KozmosTourStepFocus?, Bool) -> Void)? = nil
}

/// Whether a hardware keyboard is attached, where a test says so; nil asks
/// the system.
private struct KozmosTourKeyboardKey: EnvironmentKey {
    static let defaultValue: Bool? = nil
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

    var kozmosTourMotion: Bool {
        get { self[KozmosTourMotionKey.self] }
        set { self[KozmosTourMotionKey.self] = newValue }
    }

    var kozmosTourArrivalProbe: ((CGFloat) -> Void)? {
        get { self[KozmosTourArrivalProbeKey.self] }
        set { self[KozmosTourArrivalProbeKey.self] = newValue }
    }

    var kozmosTourCardProbe: ((CGRect) -> Void)? {
        get { self[KozmosTourCardProbeKey.self] }
        set { self[KozmosTourCardProbeKey.self] = newValue }
    }

    var kozmosTourCutoutProbe: (@Sendable (CGRect) -> Void)? {
        get { self[KozmosTourCutoutProbeKey.self] }
        set { self[KozmosTourCutoutProbeKey.self] = newValue }
    }

    var kozmosTourKeyFocusProbe: ((KozmosTourStepFocus?, Bool) -> Void)? {
        get { self[KozmosTourKeyFocusProbeKey.self] }
        set { self[KozmosTourKeyFocusProbeKey.self] = newValue }
    }

    var kozmosTourKeyboard: Bool? {
        get { self[KozmosTourKeyboardKey.self] }
        set { self[KozmosTourKeyboardKey.self] = newValue }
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
            .anchorPreference(key: KozmosTourTargetsKey.self, value: .bounds) { [id: [$0]] }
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
    /// The card itself, for a keyboard's focus when Next takes none.
    case card
}

/// Whether a hardware keyboard is attached, which Full Keyboard Access needs
/// too: iOS gives no flag for Full Keyboard Access itself.
func kozmosHardwareKeyboard() -> Bool {
    #if os(iOS)
    return GCKeyboard.coalesced != nil
    #else
    return false
    #endif
}

/// A keyboard's focus on one of the card's parts, from iOS 17, where a view
/// can be made to take it; on iOS 16 nothing. The card takes focus only
/// while `cardTakesFocus`: given focus, as React's card (`tabindex="-1"`),
/// never a stop on the way with Tab.
private struct KozmosTourStepKeyFocus: ViewModifier {
    let focus: FocusState<KozmosTourStepFocus?>.Binding
    let part: KozmosTourStepFocus
    var cardTakesFocus = false

    func body(content: Content) -> some View {
        #if os(iOS)
        if #available(iOS 17.0, *) {
            if part == .card {
                content.focusable(cardTakesFocus).focused(focus, equals: part)
            } else {
                content.focused(focus, equals: part)
            }
        } else {
            content
        }
        #else
        content
        #endif
    }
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
    /// A keyboard's focus, moved into the step as React's is.
    @FocusState private var keyboardFocus: KozmosTourStepFocus?
    /// Whether the card itself takes a keyboard's focus: only from when it is
    /// given it until focus moves on, so Tab never stops on it.
    @State private var cardTakesFocus = false
    @State private var focusInCard = false
    /// The step and instruction last drawn.
    @State private var said: KozmosTourStepSaid
    @Environment(\.kozmosTourReturnFocus) private var returnFocus
    @Environment(\.kozmosTourAnnounce) private var announce
    @Environment(\.kozmosTourKeyFocusProbe) private var keyFocusProbe
    @Environment(\.kozmosTourKeyboard) private var keyboardSaid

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
        .clipShape(RoundedRectangle(cornerRadius: KozmosCorner.card, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: KozmosCorner.card, style: .continuous)
                .strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1)
        )
        .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
        .accessibilityElement(children: .contain)
        .modifier(KozmosTourStepKeyFocus(focus: $keyboardFocus, part: .card, cardTakesFocus: cardTakesFocus))
        .modifier(KozmosTourStepEscape(onClose: onClose))
        .task(id: step) {
            // A new step is read from its top, as React's card is drawn anew.
            try? await Task.sleep(nanoseconds: 150_000_000)
            focus = firstFocus
            // A keyboard's focus goes to Next, else the card, as React's.
            if #available(iOS 17.0, macOS 14.0, *),
               let into = Self.keyboardFocus(keyboard: keyboardSaid ?? kozmosHardwareKeyboard(),
                                             nextTakesFocus: onNext != nil && !nextDisabled) {
                if into == .next {
                    keyboardFocus = .next
                    // A button takes a keyboard's focus only where the system
                    // lets it (Full Keyboard Access): else the card has it.
                    try? await Task.sleep(nanoseconds: 50_000_000)
                    if keyboardFocus == nil { await giveTheCardFocus() }
                } else {
                    await giveTheCardFocus()
                }
            }
        }
        .onChange(of: keyboardFocus) { now in
            let takes = Self.cardKeepsTakingFocus(now: now)
            cardTakesFocus = takes
            keyFocusProbe?(now, takes)
        }
        .onChange(of: cardTakesFocus) { takes in
            // Asked for once the card can take it: this runs after the update
            // that made it focusable.
            if takes, keyboardFocus != .card { keyboardFocus = .card }
            keyFocusProbe?(keyboardFocus, takes)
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
        .padding(KozmosCorner.padding)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// The tour's name and position, 8 over the title, and Close in the
    /// card's corner (decision 313), out of the flow: the words wrap 12
    /// before it, their first line level with it. Read eyebrow, Close, title.
    private var header: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            if let tourLabel, let position {
                (Text(tourLabel) + Text(" · ") + Text(position)).modifier(KozmosTourStepEyebrow(besideClose: onClose != nil))
                    .accessibilityLabel(eyebrowLabel ?? "")
                    .accessibilityFocused($focus, equals: .eyebrow)
                    .accessibilitySortPriority(3)
            } else if let eyebrow = tourLabel ?? position {
                Text(eyebrow).modifier(KozmosTourStepEyebrow(besideClose: onClose != nil))
                    .accessibilityFocused($focus, equals: .eyebrow)
                    .accessibilitySortPriority(3)
            }
            KozmosHeading(title, level: .h4)
                .fixedSize(horizontal: false, vertical: true)
                .kozmosCornerTitle(.title, level: eyebrowLabel == nil)
                .accessibilityFocused($focus, equals: .title)
                .accessibilitySortPriority(1)
        }
        .padding(.trailing, onClose == nil ? 0 : KozmosCorner.room)
        .frame(maxWidth: .infinity, alignment: .leading)
        .overlay(alignment: .topTrailing) {
            if let onClose {
                // Pointr's x-close at 16, as React's XClose (decision 253).
                KozmosIconButton(closeMarkSize: 16, variant: .ghost, action: onClose)
                    .accessibilityLabel(closeLabel)
                    .keyboardShortcut(.cancelAction)
                    // Beside the title, or the eyebrow over it.
                    .kozmosCornerButton(beside: eyebrowLabel == nil ? .title : .caption)
                    .accessibilityFocused($focus, equals: .close)
                    .accessibilitySortPriority(2)
            }
        }
        .accessibilityElement(children: .contain)
    }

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
            HStack(spacing: 0) {
                dismiss
                // 8 at the least, as the web's gap: spacing round a spacer
                // counts twice.
                Spacer(minLength: KozmosDimensions.primitivesLayoutSpacing100)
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
                .startsWithText()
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
                .modifier(KozmosTourStepKeyFocus(focus: $keyboardFocus, part: .next))
        }
    }

    /// Where a keyboard's focus goes as a step opens, as React's: Next, else
    /// (none, or disabled) the card. Nothing without a keyboard.
    static func keyboardFocus(keyboard: Bool, nextTakesFocus: Bool) -> KozmosTourStepFocus? {
        guard keyboard else { return nil }
        return nextTakesFocus ? .next : .card
    }

    /// Whether the card still takes a keyboard's focus once focus is `now`:
    /// while it holds it; once focus moves on, it leaves the Tab order, as
    /// React's card is no Tab stop.
    static func cardKeepsTakingFocus(now: KozmosTourStepFocus?) -> Bool { now == .card }

    /// Makes the card take a keyboard's focus; the change asks for it once
    /// the card can take it (`onChange(of: cardTakesFocus)`). Then waits for
    /// it to land, a frame at a time, up to `focusWait`: where the system
    /// gives none (no Full Keyboard Access), the card takes none.
    @MainActor private func giveTheCardFocus() async {
        cardTakesFocus = true
        let frame: UInt64 = 16_000_000
        for _ in 0..<Int(Self.focusWait * 1_000_000_000 / Double(frame)) where keyboardFocus != .card {
            try? await Task.sleep(nanoseconds: frame)
        }
        if keyboardFocus != .card { cardTakesFocus = false }
    }

    /// How long the card waits for a keyboard's focus it asked for, in
    /// seconds, before it gives up on it.
    static var focusWait: Double { 0.5 }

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
    /// Level with Close, where there is one (decision 313).
    let besideClose: Bool

    func body(content: Content) -> some View {
        content
            .kozmosFont(.caption, weight: .semibold)
            .foregroundColor(KozmosColors.primitivesColorsTheme600)
            .fixedSize(horizontal: false, vertical: true)
            .kozmosCornerTitle(.caption, level: besideClose)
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
    /// How far in from its free sides, leaving the card's edge round it.
    var line: CGFloat = 0

    func path(in rect: CGRect) -> Path {
        switch toward {
        case .top:
            return kozmosBubblePointer(from: CGPoint(x: rect.minX, y: rect.maxY), to: CGPoint(x: rect.maxX, y: rect.maxY),
                                       tip: CGPoint(x: rect.midX, y: rect.minY), line: line)
        case .bottom:
            return kozmosBubblePointer(from: CGPoint(x: rect.minX, y: rect.minY), to: CGPoint(x: rect.maxX, y: rect.minY),
                                       tip: CGPoint(x: rect.midX, y: rect.maxY), line: line)
        case .left:
            return kozmosBubblePointer(from: CGPoint(x: rect.maxX, y: rect.minY), to: CGPoint(x: rect.maxX, y: rect.maxY),
                                       tip: CGPoint(x: rect.minX, y: rect.midY), line: line)
        case .right:
            return kozmosBubblePointer(from: CGPoint(x: rect.minX, y: rect.minY), to: CGPoint(x: rect.minX, y: rect.maxY),
                                       tip: CGPoint(x: rect.maxX, y: rect.midY), line: line)
        }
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
    /// Its width beside what it points at.
    var width: CGFloat
    /// Its width in the middle: with nothing to point at, or no room to.
    var centredWidth: CGFloat
    /// How far the card has arrived, 0 to 1: it comes 8 from its anchor's
    /// side, as React's popover slides in from its side.
    var arrival: CGFloat = 1
    var probe: ((CGFloat) -> Void)? = nil
    var cardProbe: ((CGRect) -> Void)? = nil

    /// The card's way in, 8, as React's slide-in-from-{side}-2.
    static let arrivalSlide: CGFloat = 8

    var animatableData: CGFloat {
        get { arrival }
        set { arrival = newValue }
    }

    /// Where the card is drawn as it arrives: `arrival` short of its place,
    /// moved back toward its anchor's side (the middle's card comes from
    /// above, as React's centred card is on the bottom side).
    static func arriving(_ origin: CGPoint, side: KozmosTourStepSide?, arrival: CGFloat) -> CGPoint {
        let slide = (1 - min(max(arrival, 0), 1)) * arrivalSlide
        switch side ?? .bottom {
        case .bottom: return CGPoint(x: origin.x, y: origin.y - slide)
        case .top: return CGPoint(x: origin.x, y: origin.y + slide)
        case .right: return CGPoint(x: origin.x - slide, y: origin.y)
        case .left: return CGPoint(x: origin.x + slide, y: origin.y)
        }
    }

    /// The card's scale as it arrives, as React's zoom-in-95.
    static func scale(_ arrival: CGFloat) -> CGFloat { 0.95 + 0.05 * min(max(arrival, 0), 1) }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        proposal.replacingUnspecifiedDimensions()
    }

    /// The card's size and where it goes: as wide as it wants up to the room
    /// it has, as tall as it is up to the room, where the sections scroll;
    /// in the middle where there is no room by its anchor (GAP-382).
    func placement(for card: LayoutSubview) -> (size: CGSize, placement: KozmosTourStepPlacement) {
        let fits = KozmosTourStepPlacement.fit(
            wants: width, centred: centredWidth, anchor: anchor, in: bounds, preferring: side)
        let room = fits.size
        let by = fits.side == nil ? nil : anchor
        let ideal = card.sizeThatFits(ProposedViewSize(width: room.width, height: nil)).height
        var height = min(ideal, room.height)
        if by != nil {
            height = min(card.sizeThatFits(ProposedViewSize(width: room.width, height: height)).height, height)
        }
        let fitted = CGSize(width: room.width, height: height)
        return (fitted, KozmosTourStepPlacement.place(
            card: fitted, anchor: by, in: bounds, side: fits.side ?? side, align: align, rightToLeft: rightToLeft))
    }

    func placeSubviews(in rect: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard let card = subviews.first else { return }
        probe?(arrival)
        let (size, placed) = placement(for: card)
        let arrived = arrival >= 1
        let origin = arrived
            ? CGPoint(x: rect.minX + placed.origin.x, y: rect.minY + placed.origin.y)
            : Self.arriving(CGPoint(x: rect.minX + placed.origin.x, y: rect.minY + placed.origin.y), side: placed.side, arrival: arrival)
        card.place(at: origin, anchor: .topLeading, proposal: ProposedViewSize(size))
        cardProbe?(CGRect(origin: origin, size: size))
        // The arrow is the card's: scaled with it, round the card's middle.
        let scale = Self.scale(arrival)
        let middle = CGPoint(x: origin.x + size.width / 2, y: origin.y + size.height / 2)
        func scaled(_ frame: CGRect) -> CGRect {
            arrived ? frame : CGRect(
                x: middle.x + (frame.minX - middle.x) * scale, y: middle.y + (frame.minY - middle.y) * scale,
                width: frame.width * scale, height: frame.height * scale)
        }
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
            let drawn = scaled(frame)
            arrow.place(at: drawn.origin, anchor: .topLeading, proposal: ProposedViewSize(drawn.size))
        }
    }
}

/// How a step moves, as React's: none when the reader asks for less motion.
enum KozmosTourStepMotionRules {
    /// How the card arrives: React's popover enter, the quick duration on
    /// CSS's `ease`.
    static func arrival(reduceMotion: Bool, motion: Bool) -> Animation? {
        reduceMotion || !motion ? nil : .timingCurve(0.25, 0.1, 0.25, 1, duration: KozmosMotion.semanticsMotionDurationQuick)
    }

    /// How the cut-out moves to a new target: React's glide, the standard
    /// duration and curve.
    static func glide(reduceMotion: Bool, motion: Bool) -> Animation? {
        reduceMotion || !motion ? nil : KozmosMotion.standard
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
    /// How far the card has arrived: it arrives as the step opens and with
    /// each new step, as React draws its card anew.
    @State private var arrival: CGFloat = 1
    @Environment(\.layoutDirection) private var direction
    @KozmosReduceMotion private var reduceMotion
    @Environment(\.kozmosTourMotion) private var motion
    @Environment(\.kozmosTourArrivalProbe) private var arrivalProbe
    @Environment(\.kozmosTourCutoutProbe) private var cutoutProbe
    @Environment(\.kozmosTourCardProbe) private var cardProbe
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
            .onAppear { if open { arrive() } }
            .onChange(of: open) { if $0 { arrive() } }
            .onChange(of: card.step) { _ in if open { arrive() } }
    }

    private func arrive() {
        guard let animation = KozmosTourStepMotionRules.arrival(reduceMotion: reduceMotion, motion: motion) else {
            arrival = 1
            return
        }
        var still = Transaction()
        still.disablesAnimations = true
        withTransaction(still) { arrival = 0 }
        DispatchQueue.main.async {
            withAnimation(animation) { arrival = 1 }
        }
    }

    private func layer(anchors: [AnyHashable: [Anchor<CGRect>]], proxy: GeometryProxy) -> some View {
        let marked = target.flatMap { anchors[$0] } ?? []
        let lit = KozmosTourTargets.box(marked.map { proxy[$0] })
        // The card sits by its anchor, else by what is lit (GAP-220).
        let placedBy = anchor.flatMap { anchors[$0] }.flatMap { KozmosTourTargets.box($0.map { proxy[$0] }) } ?? lit
        // The region, which a reader measures clear of the safe area already.
        let bounds = CGRect(origin: .zero, size: proxy.size)
        // Beside what it points at 372, with the dismiss link 432; with
        // nothing to point at, or no room to point at it, 420.
        let width = card.isWide ? wideWidth : stepWidth
        let centred = card.isWide ? wideWidth : centredWidth
        let returnTo = anchor ?? target
        var backdrop = KozmosBackdrop(target: lit, onTap: { onInteractOutside?() })
        // A new target, or a view marked with it coming or going, glides; a
        // moving one is followed.
        backdrop.glide = KozmosTourStepMotionRules.glide(reduceMotion: reduceMotion, motion: motion)
        backdrop.glideKey = KozmosTourGlideKey(target: target, views: marked.count)
        backdrop.drawn = cutoutProbe
        return ZStack(alignment: .topLeading) {
            backdrop
            KozmosTourStepLayout(
                anchor: placedBy, bounds: bounds, side: side, align: align,
                rightToLeft: direction == .rightToLeft, width: width, centredWidth: centred,
                arrival: arrival, probe: arrivalProbe, cardProbe: cardProbe
            ) {
                card
                    .environment(\.layoutDirection, direction)
                    .environment(\.kozmosTourReturnFocus) {
                        focusReturn = KozmosTourFocusReturn(id: returnTo, request: focusReturn.request + 1)
                    }
                    // Over a hotspot on what it points at, which its dim is under.
                    .kozmosOverHotspotCover()
                    .kozmosCoversHotspots(corner: KozmosCorner.card)
                    // React's zoom-in-95 and fade-in, round the card's middle.
                    .scaleEffect(KozmosTourStepLayout.scale(arrival))
                    .opacity(arrival)
                ForEach([KozmosTourStepSide.top, .bottom, .left, .right], id: \.self) { toward in
                    ZStack {
                        // A soft shade toward the tip, as React's. None of it
                        // falls on the card: a faint line ran across the root.
                        KozmosTourStepArrow(toward: toward)
                            .fill(KozmosColors.semanticsBorderSubtle)
                            .shadow(color: KozmosColors.primitivesBorderBevelBottom, radius: 1,
                                    x: toward == .left ? -1 : toward == .right ? 1 : 0,
                                    y: toward == .top ? -1 : toward == .bottom ? 1 : 0)
                            .mask(Rectangle().padding(EdgeInsets(
                                top: toward == .bottom ? 0 : -4, leading: toward == .right ? 0 : -4,
                                bottom: toward == .top ? 0 : -4, trailing: toward == .left ? 0 : -4)))
                        KozmosTourStepArrow(toward: toward, line: 1)
                            .fill(KozmosColors.semanticsSurface0)
                    }
                        .compositingGroup()
                        .opacity(arrival)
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
    /// Several views marked with one id are lit and pointed at as one box
    /// round them all, as React lights an element drawn by several boxes.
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
    /// Where the card goes is React's: on `side`, else the other side where
    /// it fits better; beside a target no wider than the room on that side,
    /// above or below one no taller than the room there, where its sections
    /// scroll. A side is used only where it has room for the card 240 across
    /// (or the card's own width, where less) and 120 down (GAP-382); else the
    /// roomier side of the other axis; and where neither axis has that room,
    /// or the target is wholly outside the region, the middle with no arrow,
    /// at most the region less its 16 edges, so it can always be seen and
    /// closed. The card is as tall as its content, up to the room: a
    /// coachmark with a title alone is shorter than 120.
    ///
    /// It moves as React's: the cut-out glides when what is lit changes (a
    /// new target, or a view marked with it coming or going) over the
    /// standard duration and curve, a moving target is followed, and the
    /// card arrives with each step as the popover does (from 95 % and clear,
    /// 8 from its anchor's side, over the quick duration). Neither moves when
    /// the reader asks for less motion. On iOS 17 with a hardware keyboard
    /// (which Full Keyboard Access uses), the keyboard's focus goes to Next,
    /// else the card, as React's does, and the card takes it only while it is
    /// given it, so Tab never stops on it; iOS 16 leaves it where it was.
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
