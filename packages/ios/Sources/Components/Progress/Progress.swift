import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

public struct KozmosProgressRange: Hashable, Sendable {
    public let start: Double
    public let end: Double
    public init(start: Double, end: Double) { self.start = start; self.end = end }
    public var isValid: Bool { start.isFinite && end.isFinite && start >= 0 && end <= 1 && start < end }
    public func position(_ value: Double?) -> Double? {
        guard isValid, let value, value.isFinite, value >= start, value <= end else { return nil }
        return value
    }
    public func fill(_ value: Double?, mode: KozmosProgressPositionMode) -> KozmosProgressRange? {
        guard isValid else { return nil }
        if mode == .static { return self }
        guard let value = position(value), value > 0 else { return nil }
        return .init(start: 0, end: value)
    }
    public func flow(_ value: Double?, mode: KozmosProgressPositionMode) -> KozmosProgressRange? {
        guard isValid else { return nil }
        if mode == .static { return self }
        guard let value = position(value), value < end else { return nil }
        return .init(start: value, end: end)
    }
}
public enum KozmosProgressTrackAppearance: Sendable { case theme, gradient }
public enum KozmosProgressPositionMode: Sendable { case `static`, live }
public enum KozmosProgressMotion: Sendable {
    case none, directional
    func isEnabled(reduceMotion: Bool, isActive: Bool, hasRange: Bool) -> Bool {
        self == .directional && !reduceMotion && isActive && hasRange
    }
}

/// Decorative Core track. Its owning control supplies the accessibility semantics.
public struct KozmosProgressTrack: View {
    let activeRange: KozmosProgressRange?
    let value: Double?
    let appearance: KozmosProgressTrackAppearance
    let positionMode: KozmosProgressPositionMode
    let motion: KozmosProgressMotion
    /// How thick the line is: 6, as Progress draws it, or the route rail's 4
    /// (decision 237).
    private(set) var thickness: CGFloat = 6
    @Environment(\.layoutDirection) private var direction
    @KozmosReduceMotion private var reduceMotion
    @Environment(\.scenePhase) private var scenePhase
    public init(activeRange: KozmosProgressRange?, value: Double?, appearance: KozmosProgressTrackAppearance = .theme,
                positionMode: KozmosProgressPositionMode = .live, motion: KozmosProgressMotion = .none) {
        self.activeRange = activeRange; self.value = value; self.appearance = appearance
        self.positionMode = positionMode; self.motion = motion
    }
    init(activeRange: KozmosProgressRange?, value: Double?, appearance: KozmosProgressTrackAppearance,
         positionMode: KozmosProgressPositionMode, motion: KozmosProgressMotion, thickness: CGFloat) {
        self.init(activeRange: activeRange, value: value, appearance: appearance, positionMode: positionMode, motion: motion)
        self.thickness = thickness
    }
    public var body: some View {
        Group {
            if motion.isEnabled(reduceMotion: reduceMotion, isActive: scenePhase == .active, hasRange: activeRange?.flow(value, mode: positionMode) != nil) {
                TimelineView(.animation(minimumInterval: 1 / 30)) { timeline in
                    drawing(phase: timeline.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 1) * 20)
                }
            } else { drawing(phase: 0) }
        }.frame(height: 10).accessibilityHidden(true)
    }
    private func drawing(phase: Double) -> some View {
        GeometryReader { geometry in
            let width = geometry.size.width
            let x: (Double) -> CGFloat = { CGFloat(self.direction == .rightToLeft ? 1 - $0 : $0) * width }
            let line: (Double, Double) -> KozmosProgressTrackLine = { start, end in
                KozmosProgressTrackLine(start: x(start), end: x(end))
            }
            let bar: (Double, Double) -> KozmosProgressTrackBar = { start, end in
                KozmosProgressTrackBar(start: x(start), end: x(end), thickness: self.thickness)
            }
            ZStack {
                bar(0, 1).fill(KozmosColors.primitivesColorsBackground300)
                if let range = activeRange?.fill(value, mode: positionMode) {
                    let gradient = LinearGradient(colors: [KozmosColors.primitivesColorsTheme600,
                        appearance == .gradient ? KozmosColors.primitivesColorsEmotionalSuccess600 : KozmosColors.primitivesColorsTheme600],
                        startPoint: UnitPoint(x: direction == .rightToLeft ? 1 - range.start : range.start, y: 0.5),
                        endPoint: UnitPoint(x: direction == .rightToLeft ? 1 - range.end : range.end, y: 0.5))
                    // Turned above for the direction, and macOS 27 would turn it again.
                    gradient.mask(bar(range.start, range.end)).environment(\.layoutDirection, .leftToRight)
                }
                if motion == .directional, let range = activeRange?.flow(value, mode: positionMode) {
                    line(range.start, range.end)
                        .stroke(positionMode == .static ? Color.white.opacity(0.65) : KozmosColors.primitivesColorsBackground600,
                                style: StrokeStyle(lineWidth: 3, lineCap: .round, dash: [5, 15], dashPhase: -phase))
                        .mask(bar(range.start, range.end))
                }
            }
        }
    }
}

/// A stretch of the track's line, between two points already placed for the
/// layout direction: the track mirrors them itself, so SwiftUI must not
/// mirror the line again. A `Path` mirrors itself in a right-to-left layout
/// in an app that deploys to iOS 17 or later and not in one that deploys to
/// iOS 16, so in the first the fill was drawn from the end, in the gradient's
/// last colour.
private struct KozmosProgressTrackLine: Shape {
    let start: CGFloat
    let end: CGFloat

    func path(in rect: CGRect) -> Path {
        Path { path in path.move(to: CGPoint(x: start, y: 5)); path.addLine(to: CGPoint(x: end, y: 5)) }
    }

    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}

/// A stretch of the track as a pill of its own, from one point to another
/// and no further, as the web's is: a round cap on a line runs half its
/// thickness past each end, out of the track's room, and drew grey before
/// the fill's start. Never mirrored, as the line above.
private struct KozmosProgressTrackBar: Shape {
    let start: CGFloat
    let end: CGFloat
    let thickness: CGFloat

    func path(in rect: CGRect) -> Path {
        let bar = CGRect(x: min(start, end), y: 5 - thickness / 2, width: abs(end - start), height: thickness)
        return Path(roundedRect: bar, cornerRadius: min(thickness, bar.width) / 2)
    }

    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}

/// The two forms of `KozmosProgress`, React's `shape`: `linear`, the bar,
/// and `circular`, a ring with a label in its centre for a count out of a
/// total (decision 131, GAP-038).
public enum KozmosProgressShape: String, CaseIterable, Sendable {
    case linear
    case circular
}

/// A ring's size, React's `size`: the layout spacing tokens 600, 900 and
/// 1000 across (48, 96 and 128) and 50, 100 and 150 thick (4, 8 and 12). A
/// bar has one size.
public enum KozmosProgressSize: String, CaseIterable, Sendable {
    case sm
    case md
    case lg

    public var diameter: CGFloat {
        switch self {
        case .sm: return KozmosDimensions.primitivesLayoutSpacing600
        case .md: return KozmosDimensions.primitivesLayoutSpacing900
        case .lg: return KozmosDimensions.primitivesLayoutSpacing1000
        }
    }

    public var stroke: CGFloat {
        switch self {
        case .sm: return KozmosDimensions.primitivesLayoutSpacing50
        case .md: return KozmosDimensions.primitivesLayoutSpacing100
        case .lg: return KozmosDimensions.primitivesLayoutSpacing150
        }
    }
}

/// Where a ring's label is drawn, React's `labelPlacement`: in the hole, or
/// beside the ring at the inline end, so on its left right to left.
public enum KozmosProgressLabelPlacement: String, CaseIterable, Sendable {
    case center
    case end
}

/// Where a bar sits, React's `placement` (GAP-159). A ring has one placement.
public enum KozmosProgressPlacement: String, CaseIterable, Sendable {
    /// In the flow: the bar as it is drawn anywhere else.
    case inline
    /// The screen's loading bar: edge to edge, 4 tall (layout spacing 50)
    /// and square. Where it sits is the caller's: put it at the top of the
    /// screen with `.overlay(alignment: .top) { KozmosProgress(placement:
    /// .top) }`, or `.safeAreaInset(edge: .top)` to push the content down.
    case top

    /// The bar's thickness: 8 in the flow, as React's `h-2`, and 4 at the
    /// top, as React's `.kozmos-progress-top` and Pointr Cloud's loading bar.
    public var height: CGFloat {
        switch self {
        case .inline: return KozmosDimensions.primitivesLayoutSpacing100
        case .top: return KozmosDimensions.primitivesLayoutSpacing50
        }
    }
}

/// The indeterminate bar's sweep (GAP-159), React's `kozmos-progress-sweep`:
/// a segment a quarter of the track wide goes from wholly before the inline
/// start to wholly past the inline end every 2 s, linear, for as long as the
/// wait lasts. Under Reduce Motion it stands still in the middle of the
/// track, where it reads as a wait and not as a value. Kept apart from the
/// view so the motion can be tested without drawing.
enum KozmosProgressSweep {
    /// A quarter of the track.
    static let width: Double = 0.25
    /// One sweep, start to end: Pointr Cloud's 2 s.
    static let period: Double = 2
    /// Where the segment's inline start stands under Reduce Motion: centred.
    static let still: Double = (1 - width) / 2

    /// Where the segment's inline start is, as a fraction of the track from
    /// its inline start, at `time` seconds: -0.25 as a sweep begins, 1 as it
    /// ends.
    static func start(at time: Double, reduceMotion: Bool) -> Double {
        guard !reduceMotion, time.isFinite else { return still }
        let phase = time.truncatingRemainder(dividingBy: period) / period
        let wrapped = phase < 0 ? phase + 1 : phase
        return -width + (1 + width) * wrapped
    }

    /// The segment's left edge in a track `trackWidth` across: right to left
    /// the inline start is the right edge, so the sweep runs from the right.
    static func x(start: Double, trackWidth: CGFloat, direction: LayoutDirection) -> CGFloat {
        let left = direction == .rightToLeft ? 1 - start - width : start
        return CGFloat(left) * trackWidth
    }
}

/// When indeterminate bars speak (GAP-159): once per wait, as React's
/// `Progress` does. A wait is the time a bar is indeterminate. It keeps its
/// identity in the bar's own state, so a bar that leaves the screen and
/// comes back while it still waits (a row scrolled out of a List or a
/// LazyVStack and back, a tab switched away and back) is not said again,
/// and its label, read once as the wait starts, is not said again when it
/// changes. Only bars that start together share one announcement: waits
/// starting within `window` of a group's first are that group, and only
/// its first speaks, so five uploads starting together are one "Loading".
/// A wait that starts later speaks, even while an earlier, long wait still
/// runs. A value ends the wait; the next wait is said again.
struct KozmosProgressWaits: Equatable {
    /// How close together waits start to be one group: 500 ms, React's.
    static let window: TimeInterval = 0.5
    /// Waits that have started and not ended: said, or kept quiet because
    /// their group's first spoke. A wait leaves when it ends or its bar
    /// goes for good, so this holds only the bars that still exist.
    private(set) var settled: Set<UUID> = []
    /// When the latest group's first wait started.
    private(set) var groupStart: TimeInterval?

    /// A waiting bar is on screen at `now`. Returns its words if it is to
    /// say them: once per wait, and only for the first of a group.
    mutating func appear(_ wait: UUID, label: String, at now: TimeInterval) -> String? {
        guard !settled.contains(wait) else { return nil }
        settled.insert(wait)
        if let start = groupStart, now - start <= Self.window { return nil }
        groupStart = now
        return label.isEmpty ? nil : label
    }

    /// A wait ended: the bar got a value, or went for good.
    mutating func end(_ wait: UUID) {
        settled.remove(wait)
    }
}

/// The app's waits, shared by every bar on screen, and the clock a wait's
/// start is read from (replaced in tests).
@MainActor
enum KozmosProgressWaitRegistry {
    static var waits = KozmosProgressWaits()
    static var now: () -> TimeInterval = { ProcessInfo.processInfo.systemUptime }
}

/// A bar's wait, owned by the bar for as long as SwiftUI keeps the bar: it
/// outlives the bar leaving the screen and coming back, and when the bar
/// goes for good its wait leaves the registry, so the registry never grows
/// past the bars that exist.
final class KozmosProgressWaitToken: ObservableObject {
    var wait: UUID?

    deinit {
        guard let wait else { return }
        Task { @MainActor in KozmosProgressWaitRegistry.waits.end(wait) }
    }
}

public struct KozmosProgress: View {
    let value: Double
    let total: Double
    let shape: KozmosProgressShape
    let size: KozmosProgressSize
    let tone: KozmosEmotion
    let labelPlacement: KozmosProgressLabelPlacement
    let label: AnyView?
    let placement: KozmosProgressPlacement
    let indeterminate: Bool
    let spokenLabel: String
    let accessibilityName: String
    let getValueLabel: ((Double, Double) -> String)?
    @KozmosReduceMotion private var reduceMotion
    /// This bar's wait, while it is indeterminate: kept in the bar's own
    /// state object, so it outlives the bar leaving the screen and coming
    /// back, and leaves the registry when the bar goes for good.
    @StateObject private var token = KozmosProgressWaitToken()

    /// The indeterminate bar (GAP-159): a segment sweeping from the inline
    /// start to the inline end every 2 s, theme 600 on the bar's track, for
    /// as long as the wait lasts; still and centred under Reduce Motion.
    /// `placement: .top` is the screen's 4 tall loading bar.
    ///
    /// VoiceOver reads it as `label`, with no value, and it is announced
    /// once per wait, politely, as the wait starts: not again when the bar
    /// comes back on screen while it still waits, nor when the label
    /// changes, and only by the first of several bars waiting at once.
    ///
    /// At the top, put it in an overlay of the screen's content,
    /// `.overlay(alignment: .top)`: an overlay is laid out in the content's
    /// frame, inside the safe area, so the bar sits under the status bar,
    /// the notch or the navigation bar, never behind them.
    public init(placement: KozmosProgressPlacement = .inline, label: String = "Loading") {
        self.value = 0
        self.total = 1.0
        self.shape = .linear
        self.size = .md
        self.tone = .themed
        self.labelPlacement = .center
        self.label = nil
        self.placement = placement
        self.indeterminate = true
        self.spokenLabel = label
        self.accessibilityName = label
        self.getValueLabel = nil
    }

    /// A bar, or with `shape: .circular` a ring of `size` whose arc is
    /// `tone`'s colour: Tag's and Button's emotions, `.themed` (the bar's
    /// own theme 600) by default.
    /// A bar takes `placement: .top` to be the screen's 4 tall loading bar
    /// (GAP-159); a ring ignores it. The top bar is a progress bar to
    /// VoiceOver, as the inline one is: named `accessibilityName`
    /// ("Progress" unless given), with its value as a percentage.
    ///
    /// `getValueLabel`, React's own (GAP-445), says the value in your words
    /// in place of the percentage: `{ value, total in "\(Int(value)) of
    /// \(Int(total))" }`, "11 of 15". It is given the value as it is drawn,
    /// so never one past the total, and is drawn nowhere.
    public init(
        value: Double,
        total: Double = 1.0,
        shape: KozmosProgressShape = .linear,
        size: KozmosProgressSize = .md,
        tone: KozmosEmotion = .themed,
        placement: KozmosProgressPlacement = .inline,
        accessibilityName: String = "Progress",
        getValueLabel: ((Double, Double) -> String)? = nil
    ) {
        self.value = value
        self.total = total
        self.shape = shape
        self.size = size
        self.tone = tone
        self.labelPlacement = .center
        self.label = nil
        self.placement = placement
        self.indeterminate = false
        self.spokenLabel = ""
        self.accessibilityName = accessibilityName
        self.getValueLabel = getValueLabel
    }

    /// A ring with `label` in its centre, or beside it with
    /// `labelPlacement: .end`: "11 Levels Added in total", or a percentage.
    /// It is the caption step, 12 on 16, unless its content says otherwise.
    /// The label's words name the ring for VoiceOver, with its value; an
    /// `accessibilityLabel` of the caller's replaces them. A bar draws no
    /// label. `getValueLabel` says the value in your words, as above.
    public init<Label: View>(
        value: Double,
        total: Double = 1.0,
        shape: KozmosProgressShape,
        size: KozmosProgressSize = .md,
        tone: KozmosEmotion = .themed,
        labelPlacement: KozmosProgressLabelPlacement = .center,
        getValueLabel: ((Double, Double) -> String)? = nil,
        @ViewBuilder label: () -> Label
    ) {
        self.value = value
        self.total = total
        self.shape = shape
        self.size = size
        self.tone = tone
        self.labelPlacement = labelPlacement
        self.label = AnyView(label())
        self.placement = .inline
        self.indeterminate = false
        self.spokenLabel = ""
        self.accessibilityName = ""
        self.getValueLabel = getValueLabel
    }

    /// How much of the turn is done, from 0 to 1, as `ProgressView` clamps
    /// it; a value that is not a number, or a total of none, is none done.
    var fraction: Double {
        guard total > 0, value.isFinite, total.isFinite else { return 0 }
        return min(max(value / total, 0), 1)
    }

    /// What VoiceOver says for a ring's value: its percentage, as the bar's,
    /// unless the product has words of its own.
    var spokenValue: String { ownSpokenValue ?? "\(Int((fraction * 100).rounded()))%" }

    /// The value in the product's words, given what is drawn: never past the
    /// total, and none done where `fraction` is none.
    var ownSpokenValue: String? {
        guard let getValueLabel else { return nil }
        guard total > 0, value.isFinite, total.isFinite else { return getValueLabel(0, total) }
        return getValueLabel(min(max(value, 0), total), total)
    }

    /// "100%" is 31.8 wide at 12, in the 28.28 square an `.sm` hole holds
    /// (owner, 2 Nov), so a whole `.sm` ring with no label of the product's
    /// draws a check. Over the total is whole too, as `fraction` clamps it.
    var drawsCheck: Bool { size == .sm && label == nil && fraction >= 1 }

    /// A new value sweeps the arc round, over the standard duration; under
    /// Reduce Motion it is drawn there at once.
    static func sweep(reduceMotion: Bool) -> Animation? {
        reduceMotion ? nil : KozmosMotion.standard
    }

    /// Where a bar sits: a ring is always in the flow.
    var resolvedPlacement: KozmosProgressPlacement {
        shape == .circular ? .inline : placement
    }

    public var body: some View {
        if shape == .circular {
            ring
        } else if indeterminate {
            KozmosIndeterminateBar(placement: resolvedPlacement)
                // To VoiceOver it is the system's indeterminate progress
                // indicator, named by its words, as React's is a progressbar
                // with no value and Compose's an Indeterminate range.
                .accessibilityRepresentation {
                    ProgressView { Text(spokenLabel) }
                }
                .onAppear { appear() }
        } else {
            KozmosValueBar(placement: resolvedPlacement, fraction: fraction, accessibilityName: accessibilityName,
                           spokenValue: ownSpokenValue)
                .onAppear { endWait() }
        }
    }

    /// The dial, and its label beside it at the inline end when asked: an
    /// HStack, so right to left the label is on its left. One element: the
    /// label's words, and how far it has got. The label is the caption step
    /// on either path, 12 on 16 as React's ring sets it, until its content
    /// says otherwise: at body's 17, "75%" broke over two lines in an `.sm`
    /// ring. Its colour is `.primary`, foreground 0's black and white.
    private var ring: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            dial
            if labelPlacement == .end, let label {
                label.multilineTextAlignment(.leading)
                    .kozmosFont(.caption)
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityValue(spokenValue)
        .accessibilityAddTraits(.updatesFrequently)
    }

    /// The track and the arc are one circle's strokes, drawn inside the
    /// dial's frame: the arc is the tone's emotion text colour, `.themed`'s
    /// theme 600 by default, as the bar's fill, on background 100: 4.8:1 or
    /// more for every tone, light and dark. It starts at 12 o'clock and runs
    /// clockwise. A progress ring does not mirror, so it is drawn in a
    /// left-to-right environment: right to left SwiftUI turns a rotation, and
    /// a shape, the other way. The check is Kozmos's `check` at 24 in the arc's
    /// colour, as React's, inside the 28.28 square the hole
    /// holds. It says the percentage rather than its own name, so a ring with
    /// no other name says 100%, and a name of the caller's replaces that.
    private var dial: some View {
        ZStack {
            ZStack {
                Circle()
                    .strokeBorder(KozmosColors.primitivesColorsBackground100, lineWidth: size.stroke)
                Circle()
                    .inset(by: size.stroke / 2)
                    .trim(from: 0, to: fraction)
                    .stroke(
                        tone.text,
                        style: StrokeStyle(lineWidth: size.stroke, lineCap: .butt)
                    )
                    .rotationEffect(.degrees(-90))
                    .animation(Self.sweep(reduceMotion: reduceMotion), value: fraction)
            }
            .environment(\.layoutDirection, .leftToRight)
            if labelPlacement == .center, let label {
                // Inside the square the hole holds, centred, in the reading
                // direction's own order.
                // Larger with the reader's text size as far as the hole, which
                // does not grow, holds it.
                let hole = (size.diameter - 2 * size.stroke) * 0.7071
                label
                    .multilineTextAlignment(.center)
                    .kozmosFont(.caption, shrinksToFit: true)
                    .frame(maxWidth: hole, maxHeight: hole)
            }
            if drawsCheck {
                KozmosPartMark("check", size: 24)
                    .foregroundColor(tone.text)
                    .accessibilityElement()
                    .accessibilityAddTraits(.isImage)
                    .accessibilityLabel(spokenValue)
            }
        }
        .frame(width: size.diameter, height: size.diameter)
    }
}

extension KozmosProgress {
    /// A waiting bar is on screen: it starts its wait, or goes on with the
    /// one it has, and says the words if the wait is to be said.
    fileprivate func appear() {
        let wait = token.wait ?? UUID()
        if token.wait == nil { token.wait = wait }
        guard let message = KozmosProgressWaitRegistry.waits.appear(
            wait, label: spokenLabel, at: KozmosProgressWaitRegistry.now()) else { return }
        #if canImport(UIKit)
        UIAccessibility.post(
            notification: .announcement,
            argument: NSAttributedString(
                string: message,
                attributes: [.accessibilitySpeechQueueAnnouncement: true]
            )
        )
        #endif
    }

    /// The bar has a value: its wait, if it had one, is over.
    fileprivate func endWait() {
        guard let wait = token.wait else { return }
        KozmosProgressWaitRegistry.waits.end(wait)
        token.wait = nil
    }
}

/// The indeterminate bar's drawing: the track, the bar's own background 200
/// (React's `bg-secondary`), and the theme 600 segment, clipped to it. In the
/// flow its ends are round; at the top it is square. The clock runs only
/// while the scene is active and motion is allowed.
struct KozmosIndeterminateBar: View {
    let placement: KozmosProgressPlacement
    @Environment(\.layoutDirection) private var direction
    @KozmosReduceMotion private var reduceMotion
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        Group {
            if reduceMotion {
                drawing(start: KozmosProgressSweep.still)
            } else {
                TimelineView(.animation(minimumInterval: 1 / 60, paused: scenePhase != .active)) { timeline in
                    drawing(start: KozmosProgressSweep.start(
                        at: timeline.date.timeIntervalSinceReferenceDate, reduceMotion: false))
                }
            }
        }
        .frame(maxWidth: .infinity)
        .frame(height: placement.height)
    }

    /// The segment's outline: the track's own, a capsule in the flow and a
    /// rectangle at the top.
    static func segmentShape(_ placement: KozmosProgressPlacement) -> KozmosProgressBarShape {
        KozmosProgressBarShape(placement: placement)
    }

    private func drawing(start: Double) -> some View {
        GeometryReader { geometry in
            let width = geometry.size.width
            ZStack(alignment: .topLeading) {
                Rectangle().fill(KozmosColors.primitivesColorsBackground200)
                // The segment takes the track's corners, as React's does
                // (border-radius: inherit): a capsule on the rounded bar,
                // square at the top. The track's clip only rounds the bar's
                // ends, so a segment in the middle drew square ends.
                Self.segmentShape(placement)
                    .fill(KozmosColors.primitivesColorsTheme600)
                    .frame(width: width * CGFloat(KozmosProgressSweep.width), height: geometry.size.height)
                    .offset(x: KozmosProgressSweep.x(start: start, trackWidth: width, direction: direction))
            }
            // Placed in physical points already: SwiftUI must not mirror it again.
            .environment(\.layoutDirection, .leftToRight)
            .clipShape(KozmosProgressBarShape(placement: placement))
        }
    }
}

/// A determinate bar, as wide as its room and filled from the inline start as
/// far as the value, theme 600 on background 200: in the flow 8 tall with
/// round ends, the fill's too, and at the top (GAP-159) 4 tall and square. The
/// system's bar was 4 tall in the flow, on a grey of the system's own. To
/// VoiceOver it is still the system's progress bar: named, with its value as
/// a percentage, or in the product's words. It moves to a new value as the web's.
struct KozmosValueBar: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    /// The fill where no tone says otherwise: the theme's.
    static let themed = KozmosColors.primitivesColorsTheme600

    /// The way to a new value, as long as the web's takes; none, and there at
    /// once, where motion is reduced.
    static func motion(reduced: Bool) -> Animation? { reduced ? nil : KozmosMotion.quick }

    let placement: KozmosProgressPlacement
    let fraction: Double
    /// What fills it: `KozmosSignalMeter`'s tone, else the theme's.
    var fill: Color = KozmosValueBar.themed
    var accessibilityName: String = "Progress"
    var spokenValue: String?

    var body: some View {
        GeometryReader { geometry in
            ZStack(alignment: .leading) {
                Rectangle().fill(KozmosColors.primitivesColorsBackground200)
                // Round where it ends: its start is under the bar's own.
                KozmosProgressBarShape(placement: placement)
                    .fill(fill)
                    .frame(width: geometry.size.width * CGFloat(fraction) + placement.height / 2)
                    .padding(.leading, -placement.height / 2)
            }
            .clipShape(KozmosProgressBarShape(placement: placement))
        }
        .frame(maxWidth: .infinity)
        .frame(height: placement.height)
        .animation(Self.motion(reduced: reduceMotion), value: fraction)
        .accessibilityRepresentation {
            let bar = ProgressView(value: fraction) { Text(accessibilityName) }
            if let spokenValue { bar.accessibilityValue(spokenValue) } else { bar }
        }
    }
}

/// The bar's outline: a capsule in the flow, a rectangle at the top.
struct KozmosProgressBarShape: Shape {
    let placement: KozmosProgressPlacement
    func path(in rect: CGRect) -> Path {
        placement == .top ? Rectangle().path(in: rect) : Capsule().path(in: rect)
    }

    /// Symmetric either way, so nothing to mirror: fixed, as the track's
    /// line is, so no deployment target mirrors it differently.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}
