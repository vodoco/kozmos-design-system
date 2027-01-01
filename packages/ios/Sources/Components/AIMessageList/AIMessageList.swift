import SwiftUI

/// The assistant's thread, as React's AIMessageList (decision 70, GAP-141):
/// the turns, `KozmosUserMessage`s and `KozmosAIMessage`s, 16 apart in a
/// scrolling column padded 16 all round, taking the height its container
/// leaves, as React's `flex-1`.
///
/// It is a container VoiceOver names `label`, and React's log: a turn added
/// after the thread first appeared is announced once, politely, after what
/// VoiceOver is saying; a reply again as it completes or times out, never
/// for each word it streams (P07). The turns the thread appears with are not
/// news and are not announced. `live` false quiets it, as React's
/// `aria-live="off"`, while a voice conversation speaks the replies itself
/// (decision 22).
///
/// `followLatest`, on by default, keeps the newest turn in view while the
/// reader is at the end (decision 259): as the thread grows, a turn added or
/// a reply's words growing, it scrolls to the end while the reader is there,
/// within 16 of it, and leaves a reader who has scrolled up exactly where
/// they are, until a scroll down brings them back within 16. The reader
/// leaves the end with any move up, however small. When its own height
/// shrinks (the keyboard opening under the input, a panel resizing), a
/// reader at the end stays there, as far as decision 262 allows. Answered by
/// the owner 17 Dec: a message the visitor sends brings the thread to its
/// end. A `KozmosUserMessage` added below the turns brings it there wherever
/// the reader was, or, where the end would put the message above the top, to
/// the message 16 below the top: the message the visitor just sent is in
/// view, and the reply after it is followed from there. It opens the same
/// way. While the visitor's lowest message is in view, following never moves
/// it above the top, less the thread's top padding, 16 (decision 262): a
/// long reply scrolls up as it grows until its question reaches the top,
/// then grows below the fold. A reader away from the end reads on where they
/// were as the thread changes above them (GAP-393), older turns loaded, one
/// growing or going, the turns rewrapping: the turn at the top of their view
/// stays where it was, at the very top of the thread too. Give each turn an
/// id of its own, not its place in a list, for the thread to know it by.
/// Off, it never scrolls by itself. Nothing it announces depends on the
/// scroll.
///
/// `jumpToLatest`, on by default whatever `followLatest` is, floats a "Jump
/// to latest" control over the thread's bottom while the reader is more than
/// 16 from its end (decision 261): the small `KozmosFloatingActionButton`,
/// its neutral `.secondary` fill, with the Pointr arrow down, centred 16
/// above the bottom. Once a turn has come below the reader, or the last one
/// has grown, at the width they had, it carries FloorSelector's dot
/// (decision 38) and VoiceOver reads `newActivityLabel` as its value:
/// rewrapping taller as the thread narrows is not news, nor are older turns
/// above or an earlier turn growing. Activated, it scrolls to the end, at once under
/// Reduce Motion, and following resumes, to the end itself until the next
/// send: the reader chose the end, so decision 262's hold at the question is
/// released. While its animated scroll is on its way, the thread's growth
/// aims it again at the new end, and nothing else moves the reader (review
/// round 2, fix 1). A hardware keyboard's focus on it goes to the thread as
/// it goes, pressed or not (iOS 17).
public struct KozmosAIMessageList<Content: View>: View {
    let label: String
    let followLatest: Bool
    let jumpToLatest: Bool
    let jumpToLatestLabel: String
    let newActivityLabel: String
    let live: Bool
    let content: Content

    @State private var announcer = KozmosAssistantAnnouncer()
    @State private var seen = KozmosThreadSeen()
    @State private var jump = KozmosThreadJump()
    @State private var scroller = KozmosThreadScroller()
    @FocusState private var keyboard: KozmosThreadFocus?
    @State private var handOff = KozmosThreadHandOff()
    @KozmosReduceMotion private var reduceMotion

    /// - Parameters:
    ///   - label: What VoiceOver calls the thread.
    ///   - followLatest: Keep the newest turn in view while the reader is
    ///     at the end; a visitor's message brings the thread to its end.
    ///   - jumpToLatest: Float the "Jump to latest" control while the reader
    ///     is away from the end (decision 261). Off for a product that draws
    ///     its own.
    ///   - jumpToLatestLabel: What VoiceOver calls that control.
    ///   - newActivityLabel: What VoiceOver reads as its value once something
    ///     new has arrived below.
    ///   - live: Announce the turns that arrive. Off while a voice
    ///     conversation speaks the replies itself.
    ///   - content: The turns, oldest first.
    public init(
        label: String = "Assistant conversation",
        followLatest: Bool = true,
        jumpToLatest: Bool = true,
        jumpToLatestLabel: String = "Jump to latest",
        newActivityLabel: String = "New messages below",
        live: Bool = true,
        @ViewBuilder content: () -> Content
    ) {
        self.label = label
        self.followLatest = followLatest
        self.jumpToLatest = jumpToLatest
        self.jumpToLatestLabel = jumpToLatestLabel
        self.newActivityLabel = newActivityLabel
        self.live = live
        self.content = content()
    }

    private static var end: String { "kozmos-ai-message-list-end" }
    private static var space: String { "kozmos-ai-message-list" }

    public var body: some View {
        ScrollViewReader { proxy in
            ScrollView(.vertical) {
                // Its own stack, with nothing between the turns and the end
                // mark: a scroll view's puts 8 there, under the turns' 16.
                VStack(spacing: 0) {
                    VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
                        content
                    }
                    .padding(KozmosDimensions.primitivesLayoutSpacing200)
                    .frame(maxWidth: .infinity, alignment: .topLeading)
                    .background(GeometryReader { geometry in
                        Color.clear.preference(
                            key: KozmosThreadGeometryKey.self,
                            value: KozmosThreadReport(top: geometry.frame(in: .named(Self.space)).minY))
                    })
                    .background(KozmosThreadScrollerFinder(scroller: scroller).accessibilityHidden(true))
                    Color.clear.frame(height: 0).id(Self.end)
                        .background(GeometryReader { geometry in
                            Color.clear.preference(
                                key: KozmosThreadGeometryKey.self,
                                value: KozmosThreadReport(bottom: geometry.frame(in: .named(Self.space)).minY))
                        })
                }
            }
            .coordinateSpace(name: Self.space)
            .background(GeometryReader { geometry in
                Color.clear.preference(
                    key: KozmosThreadGeometryKey.self,
                    value: KozmosThreadReport(window: geometry.size.height, width: geometry.size.width))
            })
            .modifier(KozmosThreadFollower(
                followLatest: followLatest, seen: seen, scroller: scroller, jump: $jump, leaving: handToThread
            ) { move, report in
                // At once, in the update that laid the turns out (GAP-522).
                if let distance = move.distance(in: report), scroller.move(by: distance) { return }
                switch move {
                case .end: proxy.scrollTo(Self.end, anchor: .bottom)
                case .aim:
                    // Decision 261's scroll, aimed again at the new end as
                    // the thread grew on its way (review round 2, fix 1).
                    withAnimation(KozmosThreadJump.animation(reduceMotion: reduceMotion)) {
                        proxy.scrollTo(Self.end, anchor: .bottom)
                    }
                case .sent(let mark):
                    // The mark is at the message's top: this puts it 16
                    // below the top of the window.
                    guard let window = report.window else { return }
                    proxy.scrollTo(mark, anchor: UnitPoint(x: 0.5, y: kozmosThreadSentTop / window))
                case .keep, .stay: break
                }
            })
            .environment(\.kozmosAssistantThread, KozmosAssistantThread(
                announcer: announcer, live: live, space: Self.space))
            .modifier(KozmosThreadKeyboardFocus(handing: handOff.handing, focus: $keyboard))
            .onChange(of: keyboard) { now in handOff.focusMoved(to: now) }
            .overlay(alignment: .bottom) {
                if jumpToLatest && jump.shown {
                    KozmosThreadJumpControl(
                        label: jumpToLatestLabel, news: jump.news ? newActivityLabel : nil
                    ) {
                        let animation = KozmosThreadJump.animation(reduceMotion: reduceMotion)
                        seen.following.jumped(animated: animation != nil)
                        jump = seen.following.jump
                        withAnimation(animation) {
                            proxy.scrollTo(Self.end, anchor: .bottom)
                        }
                        handToThread()
                    }
                    .focused($keyboard, equals: .jump)
                    .padding(.bottom, KozmosDimensions.primitivesLayoutSpacing200)
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(label))
        .onAppear {
            // After the turns it appeared with have each heard they were
            // there: a turn that appears after this is news.
            DispatchQueue.main.async { announcer.settled = true }
        }
    }

    /// Decision 261's control going, pressed or not, with a hardware
    /// keyboard's focus on it: the focus goes to the thread, focusable first,
    /// then focused (review round 2, fix 6).
    private func handToThread() {
        guard handOff.controlGoes(focused: keyboard == .jump) else { return }
        DispatchQueue.main.async { keyboard = .thread }
    }
}

/// How near its bottom the reader must be for the thread to be at its end,
/// in points: the thread's own bottom padding, so the last turn is wholly in
/// view there (decision 259). React's and Compose's threads use the same 16.
let kozmosThreadEndSlack: CGFloat = 16

/// How far below the top of the view the visitor's lowest message stops as a
/// long reply is followed, in points: the thread's own top padding, so the
/// question sits where the first turn does (decision 262). React's and
/// Compose's threads use the same 16.
let kozmosThreadSentTop: CGFloat = 16

/// Where the thread scrolls: to its end; to its end as decision 261's
/// animated scroll, aimed again as the thread grew on its way (`aim`); to
/// the visitor's message 16 below the top; as far as a change above the
/// reader moved what they read (GAP-393); or nowhere.
enum KozmosThreadMove: Equatable {
    case end
    case aim
    case sent(KozmosSentMark)
    case keep(CGFloat)
    case stay

    /// How far down from where `report` has the reader, within what there is
    /// to scroll. None for a scroll that is animated, SwiftUI's to make.
    func distance(in report: KozmosThreadReport) -> CGFloat? {
        guard let now = report.geometry else { return nil }
        let end = max(0, now.content - now.window)
        switch self {
        case .end: return end - now.scrolled
        case .sent(let mark):
            guard let top = report.sent[mark] else { return nil }
            return min(end, max(0, now.scrolled + top - kozmosThreadSentTop)) - now.scrolled
        case .keep(let by): return min(end, max(0, now.scrolled + by)) - now.scrolled
        case .aim, .stay: return nil
        }
    }
}

/// Where decision 261's control has left the thread (review round 2, fix 1):
/// the reader chose the end, which releases decision 262's hold at the
/// visitor's question until the next send.
enum KozmosThreadChoseEnd: Equatable {
    /// Not since the last send: decision 262 holds.
    case no
    /// The hold is released.
    case released
    /// Released, and the animated scroll to the end is on its way: the
    /// thread's growth aims it again, and nothing else moves the reader,
    /// until it arrives within 16 of the end or the reader moves up.
    case onItsWay
}

/// Where the reader is in the thread, as its layout reports it: how far they
/// have scrolled, how tall the turns are, and how tall the window onto them
/// is. What the reader can scroll to is `content - window`.
struct KozmosThreadGeometry: Equatable {
    var scrolled: CGFloat
    var content: CGFloat
    var window: CGFloat
    /// How wide the window is: the turns rewrap as it changes.
    var width: CGFloat = 0
}

/// What the thread's layout reports, a part at a time: the turns' top and
/// the end mark's place in the window, the window's height and width, the
/// top of each visitor's message in the window (decision 262), and where
/// each turn stands in it (GAP-393). Each is read by a GeometryReader, which SwiftUI updates as the reader scrolls,
/// back to iOS 16.
struct KozmosThreadReport: Equatable {
    var top: CGFloat?
    var bottom: CGFloat?
    var window: CGFloat?
    var width: CGFloat?
    var sent: [KozmosSentMark: CGFloat] = [:]
    var turns: [KozmosTurnMark: KozmosTurnPlace] = [:]

    /// The whole of it, once every part has been reported.
    var geometry: KozmosThreadGeometry? {
        guard let top, let bottom, let window else { return nil }
        return KozmosThreadGeometry(scrolled: -top, content: bottom - top, window: window, width: width ?? 0)
    }

    /// The same turns with the reader `distance` further down.
    func scrolled(by distance: CGFloat) -> KozmosThreadReport {
        var report = self
        report.top = top.map { $0 - distance }
        report.bottom = bottom.map { $0 - distance }
        report.sent = sent.mapValues { $0 - distance }
        report.turns = turns.mapValues { KozmosTurnPlace(top: $0.top - distance, bottom: $0.bottom - distance) }
        return report
    }
}

struct KozmosThreadGeometryKey: PreferenceKey {
    static var defaultValue = KozmosThreadReport()
    static func reduce(value: inout KozmosThreadReport, nextValue: () -> KozmosThreadReport) {
        let next = nextValue()
        value.top = next.top ?? value.top
        value.bottom = next.bottom ?? value.bottom
        value.window = next.window ?? value.window
        value.width = next.width ?? value.width
        value.sent.merge(next.sent) { _, new in new }
        value.turns.merge(next.turns) { _, new in new }
    }
}

/// What the thread knows of its reader, kept between its layout's reports,
/// and what it does with each (decisions 259 and 262). Pure: the tests drive
/// it with reports.
struct KozmosThreadFollowing {
    /// The geometry of the last report.
    var geometry: KozmosThreadGeometry?
    /// Every visitor's message the thread has had: each is judged a send
    /// once, as it is first reported.
    var known: Set<KozmosSentMark> = []
    /// Whether the reader is at the end. Kept, not measured as the thread
    /// grows: by then the growth has moved the end away from a reader who
    /// was at it. They leave it the moment they scroll up, by any amount:
    /// the thread's growth never moves the scroll position, so a smaller one
    /// is theirs. They rejoin it when a scroll that does not move up brings
    /// them within 16 of the bottom.
    var atEnd = true
    /// Where a move up is judged from (round 6): at the end, the furthest
    /// down the reader has been since the thread last moved them, or the
    /// content clamped them at its very end; away from it, the last report.
    /// A slow drag moves less than half a point a report (under 60 points a
    /// second at 120 Hz), so judged from the report before, it never left.
    var held: CGFloat?
    /// Whether the reader is, or is being moved to, more than 16 from the
    /// end: decision 261's control shows.
    var away = false
    /// Whether something new has arrived below the reader since they left
    /// the end: the control's dot.
    var news = false
    /// Whether the reader chose the end with decision 261's control since
    /// the last send, and whether the scroll there is on its way.
    var choseEnd = KozmosThreadChoseEnd.no
    /// The turns, first to last, and where each stood among them as last
    /// reported: how far a change above what the reader reads has moved it
    /// (GAP-393).
    var turns: [(mark: KozmosTurnMark, place: KozmosTurnPlace)] = []

    /// Decision 261's control as this leaves it.
    var jump: KozmosThreadJump { KozmosThreadJump(shown: away, news: away && news) }

    /// What the thread does with `report`: nothing while it does not follow
    /// (`following` false), though it keeps count of where the reader is.
    ///
    /// - As it opens, it goes where a send would.
    /// - A visitor's message first reported at or below where the turns
    ///   ended before (the last content height, less the bottom padding) was
    ///   sent: the thread goes to its end, or to the message 16 below the
    ///   top, whichever is higher up. A message inserted above that line
    ///   (older history), or mounted again where one was, was not.
    /// - Otherwise, if it grew or its window changed size and the reader is
    ///   at the end, it follows, as far as `stop` says, or to the end once
    ///   the reader has jumped there, until the next send; while the jump's
    ///   animated scroll is on its way, it aims it again.
    /// - A reader it does not follow goes with what they read, as far as a
    ///   change above it has moved it (GAP-393).
    mutating func next(_ report: KozmosThreadReport, following: Bool) -> KozmosThreadMove {
        guard let now = report.geometry, let top = report.top else { return .stay }
        let before = geometry
        geometry = now
        let fresh = report.sent.filter { !known.contains($0.key) }
        known.formUnion(report.sent.keys)
        let were = turns
        turns = report.turns
            .map { ($0.key, KozmosTurnPlace(top: $0.value.top - top, bottom: $0.value.bottom - top)) }
            .sorted { $0.1.top < $1.1.top }
        let move = decide(report, now, before, top, fresh, were, following)
        // Decision 261: where the move leaves the reader, not where they
        // were, so the control never shows for the frame before a follow.
        // Nor on the thread's own way there: SwiftUI reports its scroll to
        // the end over two reports or more, the first short of it (529 of
        // 560 as a thread opens, round 5), and a reader it keeps at the end
        // who has not moved up, with nothing else changed, is on that way.
        // An animated jump's way shows the control until it arrives.
        let measured = now.content - now.window - now.scrolled > kozmosThreadEndSlack
        switch move {
        case .end: away = false
        case .sent: away = !atEnd
        case .aim, .keep: away = measured
        case .stay: away = measured && !(following && atEnd && choseEnd != .onItsWay)
        }
        if !away { news = false }
        return move
    }

    /// Decision 261's control activated: the reader is at the end from now,
    /// so following resumes, to the end itself until the next send (review
    /// round 2, fix 1), and the dot clears. The thread scrolls there,
    /// `animated` or at once.
    mutating func jumped(animated: Bool = false) {
        atEnd = true
        news = false
        choseEnd = animated ? .onItsWay : .released
        // The thread moves the reader from here: its way down raises it.
        held = geometry?.scrolled
    }

    private mutating func decide(
        _ report: KozmosThreadReport, _ now: KozmosThreadGeometry, _ before: KozmosThreadGeometry?,
        _ top: CGFloat, _ fresh: [KozmosSentMark: CGFloat],
        _ were: [(mark: KozmosTurnMark, place: KozmosTurnPlace)], _ following: Bool
    ) -> KozmosThreadMove {
        guard let before else {
            held = now.scrolled
            return following ? land(report) : .stay
        }
        // Where the reader is once they have gone with what they read, for
        // one the thread does not have at its end (GAP-393).
        let kept = following && !atEnd ? keep(now, before, were) : 0
        let fromEnd = now.content - now.window - now.scrolled - kept
        // A move up that ends at the very bottom is the thread clamping the
        // scroll as it shrank, not the reader.
        if kept == 0, now.scrolled < (held ?? before.scrolled) - 0.5 && fromEnd > 0.5 {
            atEnd = false
            // The reader took over from the jump's scroll.
            if choseEnd == .onItsWay { choseEnd = .released }
        } else if fromEnd <= kozmosThreadEndSlack {
            atEnd = true
            // The jump's scroll arrived.
            if choseEnd == .onItsWay { choseEnd = .released }
        }
        // Raised as the reader, or an animated jump, goes down at the end;
        // where the content clamps them at its very end, and away from it,
        // where they are.
        let at = now.scrolled + kept
        held = atEnd && fromEnd > 0.5 ? max(held ?? at, at) : at
        // Decision 261: the thread grew from its last turn down, by more
        // than any scroll down since, under a reader it does not follow, at
        // the width it had (review round 2, fix 4): rewrapping taller as the
        // thread narrows is not news, and neither is what comes above that
        // turn, older history or an earlier turn growing (GAP-393). A thread
        // with none of Kozmos's turns has only its height to tell by.
        let last = moved(were.reversed())
        if !atEnd || !following, now.width == before.width,
            now.content - before.content - last > max(0, now.scrolled - before.scrolled) + 0.5 {
            news = true
        }
        guard following else { return .stay }
        // History above has moved where the turns ended by as much.
        let line = before.content + last - kozmosThreadEndSlack - 0.5
        if fresh.contains(where: { $0.value - top >= line }) { return land(report) }
        if kept != 0 {
            geometry?.scrolled = at
            return .keep(kept)
        }
        guard atEnd else { return .stay }
        guard now.content != before.content || now.window != before.window else { return .stay }
        switch choseEnd {
        case .onItsWay: return .aim
        case .released: return settle(.end, report)
        case .no:
            return settle(Self.stop(at: now, sent: Self.lowest(report)?.top, seen: max(before.window, now.window)), report)
        }
    }

    /// How far down the first of `were` still in the thread has moved among
    /// the turns: none for one that is where it was, or for none.
    private func moved(_ were: [(mark: KozmosTurnMark, place: KozmosTurnPlace)]) -> CGFloat {
        let now = Dictionary(turns.map { ($0.mark, $0.place.top) }) { first, _ in first }
        for was in were {
            if let top = now[was.mark] { return top - was.place.top }
        }
        return 0
    }

    /// How far the reader goes, with the first turn that was in view and
    /// still is in the thread, as what changed above moved it (GAP-393): a thread
    /// that shrank may have clamped the reader at its end first: they are
    /// moved from where they were. A pixel is no change, as on the web. A
    /// jump on its way is aimed again instead.
    private func keep(
        _ now: KozmosThreadGeometry, _ before: KozmosThreadGeometry, _ were: [(mark: KozmosTurnMark, place: KozmosTurnPlace)]
    ) -> CGFloat {
        let by = moved(were.filter { $0.place.bottom > before.scrolled })
        guard abs(by) > 1, choseEnd != .onItsWay else { return 0 }
        let end = max(0, now.content - now.window)
        let from = by < 0 && end - now.scrolled < 0.5 ? before.scrolled : now.scrolled
        return min(end, max(0, from + by)) - now.scrolled
    }

    /// Where following takes the thread (decision 262), given where the top
    /// of the visitor's lowest message is in the window (`sent`, nil for
    /// none): to its end; or, where that would move the message from in view
    /// to above the top less 16, to the message 16 below the top; or nowhere,
    /// a message already nearer the top than 16 never moving. In view is
    /// judged in the larger of the window before and after it changed size
    /// (`seen`), so a window shrinking under a question in view holds it at
    /// the top too. A message out of view leaves decision 259 alone.
    static func stop(at geometry: KozmosThreadGeometry, sent: CGFloat?, seen window: CGFloat? = nil) -> KozmosThreadStop {
        guard let sent, sent >= 0, sent < max(geometry.window, window ?? 0) else { return .end }
        let end = geometry.content - geometry.window
        let held = geometry.scrolled + sent - kozmosThreadSentTop
        if held >= end { return .end }
        return held > geometry.scrolled ? .sent : .stay
    }

    /// Where a send, and opening, take the thread (decision 262): to its
    /// end, or to the visitor's lowest message 16 below the top, whichever
    /// is higher up. A message taller than the window lands with its top
    /// there. It may move up: never up is following's rule, not a send's.
    static func land(at geometry: KozmosThreadGeometry, sent: CGFloat?) -> KozmosThreadStop {
        guard let sent else { return .end }
        return geometry.scrolled + sent - kozmosThreadSentTop >= geometry.content - geometry.window ? .end : .sent
    }

    /// The visitor's lowest message in the report, the last in the thread's
    /// order, and where its top is in the window.
    static func lowest(_ report: KozmosThreadReport) -> (mark: KozmosSentMark, top: CGFloat)? {
        report.sent.max { $0.value < $1.value }.map { ($0.key, $0.value) }
    }

    /// A send, or opening: decision 262 holds again.
    private mutating func land(_ report: KozmosThreadReport) -> KozmosThreadMove {
        guard let geometry = report.geometry else { return .stay }
        choseEnd = .no
        return settle(Self.land(at: geometry, sent: Self.lowest(report)?.top), report)
    }

    /// The move, and whether it leaves the reader at the end: a move that
    /// stops short of it, more than 16 away, does not.
    private mutating func settle(_ stop: KozmosThreadStop, _ report: KozmosThreadReport) -> KozmosThreadMove {
        guard let geometry = report.geometry else { return .stay }
        let end = geometry.content - geometry.window
        // The thread moves the reader from where they are to `to`: whichever
        // is higher up is where a move up is judged from, as SwiftUI reports
        // the scroll there over two reports or more.
        switch stop {
        case .end:
            atEnd = true
            held = min(geometry.scrolled, end)
            return .end
        case .sent:
            guard let lowest = Self.lowest(report) else { return .stay }
            let to = min(end, max(0, geometry.scrolled + lowest.top - kozmosThreadSentTop))
            atEnd = end - to <= kozmosThreadEndSlack
            held = min(geometry.scrolled, to)
            return .sent(lowest.mark)
        case .stay:
            atEnd = end - geometry.scrolled <= kozmosThreadEndSlack
            return .stay
        }
    }
}

/// Decision 261's control, as the thread's reports leave it: shown while the
/// reader is, or is being moved to, more than 16 from the end; with its dot
/// once something new has arrived below them.
struct KozmosThreadJump: Equatable {
    var shown = false
    var news = false

    /// The scroll to the end: none under Reduce Motion, else the standard.
    static func animation(reduceMotion: Bool) -> Animation? {
        reduceMotion ? nil : KozmosMotion.standard
    }
}

/// Where a hardware keyboard's focus is: on the jump control, or handed to
/// the thread as the control goes.
enum KozmosThreadFocus: Hashable {
    case jump, thread
}

/// Where a hardware keyboard's focus goes as decision 261's control goes,
/// pressed or not: to the thread, which is focusable from then until the
/// focus has been there and gone on (review round 2, fix 6). The control's
/// own focus going as it goes leaves the hand-off on its way, so the focus
/// it sends after can never be refused. Pure: the tests drive it.
struct KozmosThreadHandOff: Equatable {
    /// Whether the thread is focusable: a hand-off is on its way, or holds.
    private(set) var handing = false
    /// Whether the focus has arrived at the thread.
    private var arrived = false

    /// The control goes, with a keyboard's focus on it or not (`focused`):
    /// whether to send the focus to the thread.
    mutating func controlGoes(focused: Bool) -> Bool {
        guard focused else { return false }
        handing = true
        arrived = false
        return true
    }

    /// The keyboard's focus is now on `now`.
    mutating func focusMoved(to now: KozmosThreadFocus?) {
        if now == .thread {
            arrived = true
        } else if arrived || now == .jump {
            handing = false
            arrived = false
        }
    }

    /// Whether decision 261's control goes as the thread's reports change
    /// it from `before` to `now`: by a press, or by the reader at the end by
    /// any other means.
    static func controlGoes(from before: KozmosThreadJump, to now: KozmosThreadJump) -> Bool {
        before.shown && !now.shown
    }
}

/// The thread takes a hardware keyboard's focus only while the jump control
/// hands it over (`handing`), and is no stop of its own otherwise, where
/// React's log is one (review round 2, fix 2, React's). `focusable` is
/// iOS 17's.
private struct KozmosThreadKeyboardFocus: ViewModifier {
    let handing: Bool
    let focus: FocusState<KozmosThreadFocus?>.Binding

    func body(content: Content) -> some View {
        if #available(iOS 17, macCatalyst 17, *) {
            content
                .focusable(handing)
                .focused(focus, equals: .thread)
        } else {
            content
        }
    }
}

/// "Jump to latest" (decision 261): the small FloatingActionButton in its
/// neutral fill, the Pointr arrow down, and, with `news`, FloorSelector's
/// dot (decision 38) at its top trailing corner and `news` as its value.
struct KozmosThreadJumpControl: View {
    let label: String
    let news: String?
    let action: () -> Void

    var body: some View {
        KozmosFloatingActionButton(
            iconName: "arrow-down", accessibilityLabel: label, variant: .secondary, size: .sm, action: action)
            .overlay(alignment: .topTrailing) {
                if news != nil {
                    Circle()
                        .fill(KozmosColors.primitivesColorsTheme600)
                        .padding(2)
                        .background(KozmosColors.primitivesColorsBackground0, in: Circle())
                        .frame(width: 10, height: 10)
                        .padding(KozmosDimensions.primitivesLayoutSpacing50)
                        .accessibilityHidden(true)
                        .allowsHitTesting(false)
                }
            }
            .accessibilityValue(Text(news ?? ""))
    }
}

/// Where following takes the thread: see `KozmosThreadFollowing.stop`.
enum KozmosThreadStop: Equatable {
    case end, sent, stay
}

/// The thread's following, and its last report. A reference, so keeping
/// them as the reader scrolls draws nothing again.
final class KozmosThreadSeen {
    var following = KozmosThreadFollowing()
    var report: KozmosThreadReport?
}

/// Follows the thread as `KozmosThreadFollowing` says, handing each move
/// and the report it answers to `move`, and keeps decision 261's control in
/// `jump`, drawing again only when it changes. As the control goes, by any
/// means, `leaving` is told first, to hand a keyboard's focus on.
private struct KozmosThreadFollower: ViewModifier {
    let followLatest: Bool
    let seen: KozmosThreadSeen
    let scroller: KozmosThreadScroller
    @Binding var jump: KozmosThreadJump
    let leaving: () -> Void
    let move: (KozmosThreadMove, KozmosThreadReport) -> Void

    func body(content: Content) -> some View {
        content
            .onPreferenceChange(KozmosThreadGeometryKey.self) { laidOut in
                let report = scroller.caughtUp(laidOut)
                seen.report = report
                act(seen.following.next(report, following: followLatest), report)
            }
            .onChange(of: followLatest) { on in
                // Turned on, it goes where it would as it opens.
                guard on, let report = seen.report else { return }
                seen.following.geometry = nil
                act(seen.following.next(report, following: true), report)
            }
    }

    private func act(_ next: KozmosThreadMove, _ report: KozmosThreadReport) {
        let now = seen.following.jump
        if KozmosThreadHandOff.controlGoes(from: jump, to: now) { leaving() }
        if jump != now { jump = now }
        guard next != .stay else { return }
        move(next, report)
    }
}

#if DEBUG
#Preview("A conversation") {
    KozmosAIMessageList {
        KozmosUserMessage("Where is the nearest pharmacy?")
        KozmosAIMessage("Boots is on Level 1, about 2 minutes' walk.")
        KozmosUserMessage("Is it open now?")
        KozmosAIMessage(status: .streaming, activity: "Checking the opening hours")
    }
    .frame(height: 420)
}

#Preview("Right to left") {
    KozmosAIMessageList(label: "محادثة المساعد") {
        KozmosUserMessage("أين أقرب صيدلية؟", speakerLabel: "قلت")
        KozmosAIMessage("صيدلية بوتس في الطابق الأول.", speakerLabel: "قال المساعد")
    }
    .frame(height: 320)
    .environment(\.layoutDirection, .rightToLeft)
}

#Preview("Jump to latest, new activity") {
    KozmosAIMessageList(followLatest: false) {
        KozmosUserMessage("Where is the nearest pharmacy?")
        ForEach(0..<6) { turn in
            KozmosAIMessage("Turn \(turn): Boots is on Level 1, about 2 minutes' walk.")
        }
    }
    .frame(height: 320)
}

#Preview("Dark, largest text") {
    KozmosAIMessageList {
        KozmosUserMessage("Where is the nearest pharmacy?")
        KozmosAIMessage("Boots is on Level 1, about 2 minutes' walk.")
    }
    .frame(height: 420)
    .background(KozmosColors.primitivesColorsBackground0)
    // The subtree's scheme, not the window's (tokens:theme).
    .environment(\.colorScheme, .dark)
    .dynamicTypeSize(.accessibility3)
}
#endif
