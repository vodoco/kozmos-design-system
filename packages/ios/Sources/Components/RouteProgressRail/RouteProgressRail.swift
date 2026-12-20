import SwiftUI

/// A host-owned transition positioned on the same basis as route progress.
public struct KozmosRouteProgressWaypoint: Identifiable, Hashable, Sendable {
    public let id: String
    public let position: Double
    public let type: KozmosDirectionKind
    public let label: String
    public init(id: String, position: Double, type: KozmosDirectionKind, label: String) {
        self.id = id; self.position = position; self.type = type; self.label = label
    }
}

/// Who the route form's marker shows (decision 237): the walking figure,
/// whose walk cycle turns only while the position moves and `motion` is
/// `.directional`, or, on a step-free route, the wheelchair (the Accessible
/// Icon), which stays still. With `motion: .none`, the default, the walker
/// stands on frame 3 as the track's flow stands still. React's `traveller`.
public enum KozmosRouteTraveller: Sendable { case walking, wheelchair }

/// When the route form's walking figure walks, and which of its frames it
/// shows (decision 237). It walks while the position keeps changing, and for
/// a moment after, so steps between fixes read as one walk; a static or
/// paused rail, or no position, stands still. Any change that is not a move
/// (pausing, going static) stops the walk, and it walks again only on the
/// next move, as React's rail does. The cycle starts from frame 3, the one it
/// rests on, so a walk begins without a jump.
struct KozmosRouteWalkClock: Equatable {
    static let frames = 8
    static let frameDuration: TimeInterval = 0.11
    static let linger: TimeInterval = 1.2
    /// Frame 3, mid-stride: frame 1, legs together, reads as a sliver at 20.
    static let restFrame = 3

    /// When the walk ends, 1.2 s after its last change; nil when not walking.
    var walkEnds: Date? { lastChange.map { $0.addingTimeInterval(Self.linger) } }

    private(set) var position: Double?
    /// When this walk began, and when the position last changed in it.
    private(set) var since: Date?
    private(set) var lastChange: Date?

    init(position: Double?) { self.position = position }

    /// Told every change of the position, `positionMode` or `motion`: a
    /// change with the position where it was is not a move, and stops the walk.
    mutating func observe(_ position: Double?, positionMode: KozmosProgressPositionMode, motion: KozmosProgressMotion, at now: Date) {
        let was = self.position
        self.position = position
        guard was != position, was != nil, position != nil, positionMode == .live, motion != .none else {
            since = nil; lastChange = nil
            return
        }
        if !isMoving(at: now) { since = now }
        lastChange = now
    }

    func isMoving(at now: Date) -> Bool {
        guard let lastChange else { return false }
        return now.timeIntervalSince(lastChange) < Self.linger
    }

    /// The generated glyph the marker draws now: the wheelchair, always
    /// still, or the walk cycle's frame, frame 3 when not walking or when
    /// the visitor has asked for less motion.
    func glyph(traveller: KozmosRouteTraveller, reduceMotion: Bool, at now: Date) -> String {
        if traveller == .wheelchair { return "wheelchair-accessible" }
        var frame = Self.restFrame
        if !reduceMotion, isMoving(at: now), let since {
            // A millisecond's grace, so a timeline entry on a frame's boundary
            // is that frame and not the one before.
            let steps = Int((max(0, now.timeIntervalSince(since)) + 0.001) / Self.frameDuration)
            frame = (Self.restFrame - 1 + steps) % Self.frames + 1
        }
        return "wf-walk-cycle-\(frame)"
    }
}

/// How far along the route the visitor is, as a rail: a dot where it starts,
/// a disc carrying the current manoeuvre's arrow that travels the track, a dot
/// where it ends. Mirrors the product prototype's rail — 10-point dots, a
/// 34-point theme disc, a 6-point track.
///
/// VoiceOver hears the label the caller gives ("Step 2 of 4") and the
/// progress as a percentage; the rail updates as the route is walked.
///
/// Given an `activeLeg`, it is the route form instead (decision 237): a 4
/// bar with the next waypoint's symbol, the rest ahead as points, and the
/// `traveller` as a marker over them.
///
/// - Parameters:
///   - activeWaypointId: The waypoint the route form draws as the next, with
///     its symbol, while it is ahead of the position, wherever it is on the
///     route; once passed, the first waypoint ahead is next.
///   - motion: `.directional` moves the track's flow and lets the walking
///     figure's cycle turn while the position moves; `.none`, the default,
///     stills both: the walker stands on frame 3. Reduce Motion stills both.
///   - traveller: Who the marker shows: `.walking`, whose cycle turns only
///     while the position moves and `motion` is `.directional`, or
///     `.wheelchair`, always still.
public struct KozmosRouteProgressRail: View {
    let progress: Double?
    let type: KozmosDirectionKind
    let label: String
    let valueText: String?
    let waypoints: [KozmosRouteProgressWaypoint]
    let showCompletedTrack: Bool
    let activeLeg: KozmosProgressRange?
    let activeWaypointId: String?
    let appearance: KozmosProgressTrackAppearance
    let positionMode: KozmosProgressPositionMode
    let motion: KozmosProgressMotion
    let traveller: KozmosRouteTraveller
    @Environment(\.locale) private var locale

    public init(progress: Double?, type: KozmosDirectionKind, label: String, valueText: String? = nil,
                waypoints: [KozmosRouteProgressWaypoint] = [], showCompletedTrack: Bool = false,
                activeLeg: KozmosProgressRange? = nil, appearance: KozmosProgressTrackAppearance = .theme,
                activeWaypointId: String? = nil, positionMode: KozmosProgressPositionMode = .live,
                motion: KozmosProgressMotion = .none, traveller: KozmosRouteTraveller = .walking) {
        self.progress = progress
        self.type = type
        self.label = label
        self.valueText = valueText
        self.waypoints = waypoints
        self.showCompletedTrack = showCompletedTrack
        self.activeLeg = activeLeg
        self.activeWaypointId = activeWaypointId
        self.appearance = appearance
        self.positionMode = positionMode
        self.motion = motion
        self.traveller = traveller
    }

    static let dot: CGFloat = 10
    static let disc: CGFloat = 34
    static let track: CGFloat = 6

    static func validWaypoints(_ points: [KozmosRouteProgressWaypoint]) -> [KozmosRouteProgressWaypoint] {
        let counts = Dictionary(grouping: points, by: \.id).mapValues(\.count)
        return points.enumerated().filter { _, p in
            !p.id.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty &&
            !p.label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && counts[p.id] == 1 &&
            p.position.isFinite && p.position >= 0 && p.position <= 1
        }.sorted { a, b in a.element.position == b.element.position ? a.offset < b.offset : a.element.position < b.element.position }
            .map(\.element)
    }

    static func visibleWaypoints(_ points: [KozmosRouteProgressWaypoint], width: CGFloat, progress: Double?) -> [KozmosRouteProgressWaypoint] {
        guard width >= 54 else { return [] }
        let travel = width - 54
        var last = -CGFloat.infinity
        return validWaypoints(points).filter { point in
            let x = 27 + travel * point.position
            if let progress, abs(27 + travel * progress - x) < 33 { return false }
            if x - last < 28 { return false }
            last = x
            return true
        }
    }

    /// What the route form draws of its waypoints (decision 237): the next
    /// one with its symbol, the rest ahead as points, none it has passed. The
    /// next is the host's active waypoint when it names one still ahead,
    /// otherwise the first ahead; a waypoint the position is at is still
    /// ahead, and the marker draws over it. The bar's ends are plain dots, so
    /// a waypoint at the start or the end is never drawn there. With no
    /// position (no progress, a static rail, or progress outside the leg), a
    /// waypoint at or before `passedThrough`, the active leg's start, is
    /// passed; with no position and no leg, every waypoint is ahead. Every
    /// valid label stays in the rail's accessibility label whatever is drawn.
    /// React's `railWaypoints(points, progress, activeWaypointId, passedThrough)`.
    static func railWaypoints(_ points: [KozmosRouteProgressWaypoint], progress: Double?, activeWaypointId: String?, passedThrough: Double? = nil) -> (next: KozmosRouteProgressWaypoint?, rest: [KozmosRouteProgressWaypoint]) {
        let ahead = validWaypoints(points).filter { point in
            guard point.position > 0, point.position < 1 else { return false }
            if let progress { return point.position >= progress }
            if let passedThrough { return point.position > passedThrough }
            return true
        }
        let next = ahead.first { $0.id == activeWaypointId } ?? ahead.first
        return (next, ahead.filter { $0.id != next?.id })
    }

    /// Where the disc's leading edge sits for a progress, in a rail `width`
    /// wide: from just after the start dot to just before the end dot.
    static func discLeading(progress: Double, width: CGFloat) -> CGFloat {
        let clamped = CGFloat(normalizedProgress(progress))
        let inset = min(dot, max(width, 0) * 0.2)
        let diameter = min(disc, max(width, 0) * 0.6)
        let travel = max(width - inset * 2 - diameter, 0)
        return inset + travel * clamped
    }

    static func normalizedProgress(_ progress: Double) -> Double {
        progress.isFinite ? min(max(progress, 0), 1) : 0
    }

    private var clamped: Double { Self.normalizedProgress(progress ?? 0) }
    private var knownPosition: Double? { activeLeg == nil ? (progress == nil ? nil : clamped) : positionMode == .static ? nil : activeLeg?.position(progress) }

    public var body: some View {
        Group {
        if let activeLeg {
            KozmosRouteTrack(activeLeg: activeLeg, progress: knownPosition, appearance: appearance, waypoints: waypoints, activeWaypointId: activeWaypointId, positionMode: positionMode, motion: motion, traveller: traveller)
        } else {
        GeometryReader { geometry in
            let width = geometry.size.width
            let dot = min(Self.dot, max(width, 0) * 0.2)
            let disc = min(Self.disc, max(width, 0) * 0.6)
            ZStack(alignment: .leading) {
                Capsule()
                    .fill(KozmosColors.primitivesColorsBackground300)
                    .frame(width: max(width - dot * 2, 0), height: Self.track)
                    .offset(x: dot)
                // The travelled part, its start dot and the disc are theme
                // 600, as Progress and React's are (decision 59); the disc's
                // glyph stays background/0, the ink 600 takes.
                if showCompletedTrack && progress != nil && clamped > 0 {
                    Capsule().fill(KozmosColors.primitivesColorsTheme600)
                        .frame(width: disc / 2 + max(width - dot * 2 - disc, 0) * clamped, height: Self.track)
                        .offset(x: dot)
                }
                Circle()
                    .fill(progress == nil ? KozmosColors.primitivesColorsBackground300 : KozmosColors.primitivesColorsTheme600)
                    .frame(width: dot, height: dot)
                Circle()
                    .fill(KozmosColors.primitivesColorsBackground300)
                    .frame(width: dot, height: dot)
                    .offset(x: max(width - dot, 0))
                ForEach(Self.visibleWaypoints(waypoints, width: width, progress: progress == nil ? nil : clamped)) { point in
                    Circle().fill(KozmosColors.primitivesColorsBackground300)
                        .overlay(Circle().stroke(KozmosColors.primitivesColorsBackground400, lineWidth: 1))
                        .frame(width: 24, height: 24)
                        .overlay(KozmosDirectionGlyph(type: point.type, size: 14)
                            .foregroundColor(KozmosColors.primitivesColorsForeground100))
                        .offset(x: 15 + max(width - 54, 0) * point.position)
                }
                if progress != nil { Circle()
                    .fill(KozmosColors.primitivesColorsTheme600)
                    .frame(width: disc, height: disc)
                    .overlay(
                        KozmosDirectionGlyph(type: type, size: min(15, disc * 0.47))
                            .foregroundColor(KozmosColors.primitivesColorsBackground0)
                    )
                    .offset(x: Self.discLeading(progress: clamped, width: width))
                }
            }
            // Leading, not centred: the stack is only as wide as its widest
            // child, the track, and centring it would shift the rail by a dot.
            .frame(width: width, height: Self.disc, alignment: .leading)
        }
        .frame(height: Self.disc)
        }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(([label] + Self.validWaypoints(waypoints).map(\.label)).joined(separator: "; "))
        .accessibilityValue(valueText ?? (knownPosition.map { $0.formatted(.percent.precision(.fractionLength(0)).locale(locale)) } ?? ""))
        .accessibilityAddTraits(activeLeg != nil && positionMode == .static ? [] : .updatesFrequently)
    }
}

/// SDK placement only: Core owns the track. Decision 237 (3 Dec 2026): a 4
/// bar centred in the rail's 48, every landmark on the bar itself: a plain
/// dot at each end, the next waypoint as its symbol in a 24 disc, the rest
/// ahead as 6 points, none passed, and the visitor as a 28 theme disc drawn
/// over all of them.
private struct KozmosRouteTrack: View {
    let activeLeg: KozmosProgressRange
    let progress: Double?
    let appearance: KozmosProgressTrackAppearance
    let waypoints: [KozmosRouteProgressWaypoint]
    let activeWaypointId: String?
    let positionMode: KozmosProgressPositionMode
    let motion: KozmosProgressMotion
    let traveller: KozmosRouteTraveller
    @State private var clock: KozmosRouteWalkClock

    init(activeLeg: KozmosProgressRange, progress: Double?, appearance: KozmosProgressTrackAppearance,
         waypoints: [KozmosRouteProgressWaypoint], activeWaypointId: String?, positionMode: KozmosProgressPositionMode,
         motion: KozmosProgressMotion, traveller: KozmosRouteTraveller) {
        self.activeLeg = activeLeg; self.progress = progress; self.appearance = appearance; self.waypoints = waypoints
        self.activeWaypointId = activeWaypointId; self.positionMode = positionMode; self.motion = motion; self.traveller = traveller
        _clock = State(initialValue: KozmosRouteWalkClock(position: progress))
    }

    var body: some View {
        GeometryReader { geometry in
            let width = geometry.size.width
            let inset = min(14, width / 2)
            let travel = max(0, width - inset * 2)
            // Leading-based: SwiftUI mirrors `.position` in right-to-left itself.
            // Only the track's own path, which nothing mirrors, flips by hand.
            let x: (Double) -> CGFloat = { inset + travel * $0 }
            let drawn = KozmosRouteProgressRail.railWaypoints(waypoints, progress: progress, activeWaypointId: activeWaypointId, passedThrough: activeLeg.isValid ? activeLeg.start : nil)
            ZStack(alignment: .topLeading) {
                KozmosProgressTrack(activeRange: activeLeg, value: progress, appearance: appearance, positionMode: positionMode,
                                    motion: motion, thickness: KozmosDimensions.primitivesLayoutSpacing50)
                    .frame(width: travel).position(x: width / 2, y: 24)
                ForEach([0.0, 1.0], id: \.self) { position in
                    Circle().fill(KozmosColors.primitivesColorsBackground500).frame(width: 10, height: 10)
                        .position(x: x(position), y: 24)
                }
                ForEach(drawn.rest) { point in
                    Circle().fill(KozmosColors.primitivesColorsBackground500).frame(width: 6, height: 6)
                        .position(x: x(point.position), y: 24)
                }
                if let next = drawn.next {
                    Circle().fill(KozmosColors.primitivesColorsBackground0)
                        .overlay(Circle().strokeBorder(KozmosColors.primitivesColorsBackground400, lineWidth: 1))
                        .overlay(KozmosDirectionGlyph(type: next.type, size: 16).foregroundColor(KozmosColors.primitivesColorsForeground100))
                        .frame(width: 24, height: 24).position(x: x(next.position), y: 24)
                        .zIndex(1)
                }
                if let progress {
                    KozmosRouteTravellerMarker(traveller: traveller, clock: clock, paused: positionMode != .live || motion == .none)
                        .position(x: x(progress), y: 24)
                        .zIndex(2)
                }
            }
        }
        .frame(height: 48)
        .accessibilityHidden(true)
        // One value for all three, so the closure reads what changed, not
        // what it captured: a change of mode or motion alone stops the walk.
        .onChange(of: KozmosRouteWalkInputs(position: progress, positionMode: positionMode, motion: motion)) { inputs in
            clock.observe(inputs.position, positionMode: inputs.positionMode, motion: inputs.motion, at: Date())
        }
    }
}

private struct KozmosRouteWalkInputs: Equatable {
    let position: Double?
    let positionMode: KozmosProgressPositionMode
    let motion: KozmosProgressMotion
}

/// The walk's timeline: an entry on each 0.11 s frame boundary from the walk's
/// start, and one at its end, when the figure rests; a single entry, so the
/// timeline stands still, when not walking.
private struct KozmosRouteWalkSchedule: TimelineSchedule {
    let since: Date?
    let ends: Date?

    func entries(from start: Date, mode: TimelineScheduleMode) -> AnyIterator<Date> {
        guard let since, let ends, start < ends else { return AnyIterator([start].makeIterator()) }
        let frame = KozmosRouteWalkClock.frameDuration
        var step = Int(floor(max(0, start.timeIntervalSince(since)) / frame)) + 1
        var first: Date? = start
        var done = false
        return AnyIterator {
            if let entry = first { first = nil; return entry }
            if done { return nil }
            let next = since.addingTimeInterval(Double(step) * frame)
            step += 1
            if next < ends { return next }
            done = true
            return ends
        }
    }
}

/// The visitor on the route rail: the walking figure or the wheelchair, 20
/// in a 28 disc, with a 2 ring of the surface round it. The disc is the
/// themed primary button's fill under its foreground, white in both themes
/// (decision 59).
private struct KozmosRouteTravellerMarker: View {
    let traveller: KozmosRouteTraveller
    let clock: KozmosRouteWalkClock
    /// A static rail, or guidance paused: the figure stands still whatever
    /// the clock last saw.
    let paused: Bool
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.layoutDirection) private var direction
    @Environment(\.kozmosRouteWalkProbe) private var probe

    var body: some View {
        // Stepped exactly on the clock's 0.11 s frames, and ended with the
        // walk, so the figure rests on frame 3 then; still when not walking.
        let walking = traveller == .walking && !paused && !reduceMotion && clock.isMoving(at: Date())
        TimelineView(KozmosRouteWalkSchedule(since: walking ? clock.since : nil, ends: walking ? clock.walkEnds : nil)) { timeline in
            let kind = clock.glyph(traveller: traveller, reduceMotion: !walking, at: timeline.date)
            figure(kind)
                .onAppear { probe?(kind) }
                .onChange(of: kind) { probe?($0) }
        }
        .frame(width: 28, height: 28)
        .background(Circle().fill(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle))
        .background(Circle().fill(KozmosColors.primitivesColorsBackground0).frame(width: 32, height: 32))
    }

    /// The figure faces the way the route runs: right, or left right to left.
    /// It is drawn left to right and mirrored here, so SwiftUI's own
    /// mirroring of a path in a right-to-left layout cannot turn it twice.
    private func figure(_ kind: String) -> some View {
        KozmosPointrGlyph.wayfinding(kind).map {
            $0.painted(size: 20).frame(width: 20, height: 20)
                .foregroundColor(KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle)
                .environment(\.layoutDirection, .leftToRight)
                .scaleEffect(x: direction == .rightToLeft ? -1 : 1, y: 1)
        }
    }
}

/// For tests only: told each glyph the route form's marker draws, as it
/// changes, so a hosted test can see whether the figure walks.
private struct KozmosRouteWalkProbeKey: EnvironmentKey {
    static let defaultValue: ((String) -> Void)? = nil
}

extension EnvironmentValues {
    var kozmosRouteWalkProbe: ((String) -> Void)? {
        get { self[KozmosRouteWalkProbeKey.self] }
        set { self[KozmosRouteWalkProbeKey.self] = newValue }
    }
}
