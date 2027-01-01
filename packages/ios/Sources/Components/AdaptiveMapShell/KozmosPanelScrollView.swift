import os
import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

// The sheet's content and the shell that holds it share four things here: whether
// the content may scroll, how far it has scrolled, where its peek ends, and what
// the panel leaves above the content. The Pointr prototype's rule, driven and
// measured by scripts/measure-prototype-sheet.cjs: the content scrolls
// under a finger only at the largest detent; below it an upward drag grows the
// sheet first; at the largest detent a downward drag empties the scroll before
// the sheet moves.

/// Whether the sheet's content may scroll. The shell sets it false below the
/// largest detent and while the sheet is being dragged; outside a shell it is
/// true and a `KozmosPanelScrollView` is a plain scroll view.
struct KozmosPanelScrollEnabledKey: EnvironmentKey {
    static let defaultValue = true
}

/// Side panels fit short scrolling content but still cap long lists.
struct KozmosPanelFitsContentKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    var kozmosPanelFitsContent: Bool {
        get { self[KozmosPanelFitsContentKey.self] }
        set { self[KozmosPanelFitsContentKey.self] = newValue }
    }

    var kozmosPanelRoom: KozmosPanelRoom? {
        get { self[KozmosPanelRoomKey.self] }
        set { self[KozmosPanelRoomKey.self] = newValue }
    }
}

/// The most a panel fitted to its content can show: what its scroll view was
/// offered, of which it takes only what it holds. An open result group fills
/// it (decision 293). Behind a lock: a `Layout` writes it, and SwiftUI does
/// not promise that one runs on the main thread.
final class KozmosPanelRoom: Sendable {
    private let height = OSAllocatedUnfairLock<CGFloat>(initialState: 0)

    var most: CGFloat { height.withLock { $0 } }

    /// Keeps what was offered, where that has an end.
    func offer(_ offered: CGFloat?) {
        guard let offered, offered.isFinite else { return }
        height.withLock { $0 = offered }
    }
}

private struct KozmosPanelRoomKey: EnvironmentKey {
    static let defaultValue: KozmosPanelRoom? = nil
}

/// Lays its one scroll view out as tall as what it holds, up to the height it
/// was offered, which it keeps. The scroll view is asked for its content's
/// height in the same layout pass: measured by a preference, that came a pass
/// late, and the camera was first told of a sheet over nearly all of the map.
private struct KozmosPanelOffer: Layout {
    let room: KozmosPanelRoom

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let scroller = subviews.first else { return .zero }
        let own = scroller.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil))
        return CGSize(width: proposal.width ?? own.width, height: min(own.height, proposal.height ?? .infinity))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        room.offer(proposal.height)
        // As tall as it was found to be, not as tall as it was offered: a
        // scroll view takes all of that, and would run on under the panel.
        subviews.first?.place(at: bounds.origin, proposal: ProposedViewSize(bounds.size))
    }
}

/// The scroll views inside the panel's own: an open result group's members
/// (decision 293). The shell asks them, by where a drag starts, whether it
/// scrolls one back before it pulls the sheet.
@MainActor
final class KozmosPanelInnerScrolls {
    #if canImport(UIKit)
    private let views = NSHashTable<UIScrollView>.weakObjects()
    /// What a drag's start is measured in: the sheet.
    weak var sheet: UIView?

    func add(_ view: UIScrollView) { views.add(view) }

    /// How far the one under `point` has scrolled; zero with none there.
    func offset(at point: CGPoint) -> CGFloat {
        guard let sheet else { return 0 }
        return views.allObjects.reduce(0) { most, view in
            guard view.window != nil, view.bounds.contains(view.convert(point, from: sheet)) else { return most }
            return max(most, view.contentOffset.y + view.adjustedContentInset.top)
        }
    }

    /// What a finger at `point` is on, whoever put it there: how far the
    /// scroll views there have scrolled, nil with none, and whether it is on
    /// something that takes drags of its own, a wheel or a map. The bottom
    /// sheet asks, which holds an app's own views.
    func under(_ point: CGPoint) -> (scrolled: CGFloat?, dragsItself: Bool) {
        guard let sheet, let window = sheet.window else { return (nil, false) }
        var view = window.hitTest(sheet.convert(point, to: window), with: nil)
        var scrolled: CGFloat?
        // Up to what holds the sheet too.
        while let here = view, !sheet.isDescendant(of: here) {
            if here is UIPickerView { return (scrolled, true) }
            if let scroll = here as? UIScrollView {
                scrolled = max(scrolled ?? 0, scroll.contentOffset.y + scroll.adjustedContentInset.top)
            } else if here.gestureRecognizers?.contains(where: { $0.isEnabled && $0 is UIPanGestureRecognizer }) == true {
                return (scrolled, true)
            }
            view = here.superview
        }
        return (scrolled, false)
    }
    #endif
}

private struct KozmosPanelInnerScrollsKey: EnvironmentKey {
    static let defaultValue: KozmosPanelInnerScrolls? = nil
}

extension EnvironmentValues {
    var kozmosPanelInnerScrolls: KozmosPanelInnerScrolls? {
        get { self[KozmosPanelInnerScrollsKey.self] }
        set { self[KozmosPanelInnerScrollsKey.self] = newValue }
    }
}

public extension EnvironmentValues {
    var kozmosPanelScrollEnabled: Bool {
        get { self[KozmosPanelScrollEnabledKey.self] }
        set { self[KozmosPanelScrollEnabledKey.self] = newValue }
    }
}

struct KozmosPanelInsetTopKey: EnvironmentKey {
    static let defaultValue: CGFloat = 0
}

struct KozmosPanelClearanceTopKey: EnvironmentKey {
    static let defaultValue: CGFloat = 0
}

struct KozmosPanelInsetBottomKey: EnvironmentKey {
    static let defaultValue: CGFloat = 0
}

public extension EnvironmentValues {
    /// What the shell's panel leaves empty above its content (GAP-083): the
    /// grabber's 16-point row, the 16-point gap below a `panelHeader`, or
    /// the shell's 16-point top inset when neither is present (including
    /// beside the map). A part with its own top padding and no
    /// surface of its own tops it up to what it needs rather than adding to
    /// it, as `KozmosPOIDetailPanel` and `KozmosBrowseCategoriesPanel` do in
    /// their sheet presentations and `KozmosRoutePreviewPanel` does; a part
    /// that draws its own bordered surface keeps its padding inside the
    /// border, since this space lies outside it. A part with a button in the
    /// panel's corner, a place's card, a route's setup and a route's summary,
    /// has that button reach into this space, 8 from the panel's top and its
    /// side (decision 316). Zero outside a shell. It
    /// describes the panel's top: a product that puts such a part under a row
    /// of its own sets this and `kozmosPanelClearanceTop` to zero for it, or
    /// the part tops up to a space that is not above it.
    var kozmosPanelInsetTop: CGFloat {
        get { self[KozmosPanelInsetTopKey.self] }
        set { self[KozmosPanelInsetTopKey.self] = newValue }
    }

    /// How far the panel content's first control must still sit below
    /// `kozmosPanelInsetTop` (GAP-083): 4 points under a grabber — half of
    /// what its 16-point row falls short of 24 — so the grabber's target keeps
    /// its WCAG 2.5.8 spacing; zero everywhere else. The grabber takes a press
    /// that far below its row, on the 44 points in the panel's middle. A part
    /// with a button in the panel's corner stands beside the grabber and keeps
    /// it only where it has to stand under it (decision 316).
    var kozmosPanelClearanceTop: CGFloat {
        get { self[KozmosPanelClearanceTopKey.self] }
        set { self[KozmosPanelClearanceTopKey.self] = newValue }
    }

    /// What the shell's panel leaves empty below its content (GAP-085): 16
    /// points, above a side panel's bottom edge or above a sheet's bottom
    /// safe area, the space it leaves above the content. Zero outside a
    /// shell, and zero while a part fills the panel (the assistant,
    /// GAP-124), which ends itself, as React's `--kozmos-panel-inset-bottom`.
    /// A part with its own bottom padding and no surface of its own
    /// tops it up to what it needs rather than adding to it, as
    /// `KozmosPOIDetailPanel` and `KozmosBrowseCategoriesPanel` do in their
    /// sheet presentations and `KozmosRoutePreviewPanel` does: the
    /// `kozmosPanelInsetTop` rule, at the other end. A product that puts such
    /// a part above a row of its own sets this to zero for it.
    var kozmosPanelInsetBottom: CGFloat {
        get { self[KozmosPanelInsetBottomKey.self] }
        set { self[KozmosPanelInsetBottomKey.self] = newValue }
    }
}

/// Whether a part fills the shell's panel, as React's
/// `MapShellPanelFillContext` (GAP-124): the assistant, whose header and
/// input stay put while only its thread scrolls. The part sets it while it is
/// shown; the shell then keeps no 16 below the content, since the part ends
/// itself, and tells the content so (`kozmosPanelInsetBottom` zero). Beside
/// the map the panel takes its whole cap, as the part asks for all the height
/// it is offered.
struct KozmosPanelFillsKey: PreferenceKey {
    static var defaultValue = false
    static func reduce(value: inout Bool, nextValue: () -> Bool) { value = value || nextValue() }
}

struct KozmosPanelSurfaceKey: EnvironmentKey {
    static let defaultValue: KozmosSurfaceStyle? = nil
}

public extension EnvironmentValues {
    /// The surface of the shell's panel under what it hosts, a sheet's or a
    /// side panel's, solid or glass; nil outside a shell. The panel's surface
    /// is the one surface (decision 43): a part that fills its own box
    /// standing alone, as `KozmosRoutePreviewPanel` does, paints no fill on
    /// it, so a glass panel shows through it and a solid one looks as it
    /// did, its fill being the same background colour. A part that draws a
    /// bordered card of its own, as `KozmosPOIDetailPanel`'s panel
    /// presentation does, keeps it. Set for the panel's header and its
    /// content alike.
    var kozmosPanelSurface: KozmosSurfaceStyle? {
        get { self[KozmosPanelSurfaceKey.self] }
        set { self[KozmosPanelSurfaceKey.self] = newValue }
    }
}

struct KozmosMapAttributionCompactKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// True when the map shell's credits slot has less room than the
    /// attribution's full height: `KozmosMapAttribution` then gives way, never
    /// clipped into a scroll region (GAP-135). Beside a side panel, and with
    /// no brand drawn, the brand gives way first and the credits stay
    /// (decision 58); on a phone, where the logo never gives way to the
    /// credits (decision 246), the whole attribution leaves while its brand
    /// shows. Set by the shell; never a product's.
    var kozmosMapAttributionCompact: Bool {
        get { self[KozmosMapAttributionCompactKey.self] }
        set { self[KozmosMapAttributionCompactKey.self] = newValue }
    }
}

struct KozmosMapShellBottomSheetKey: EnvironmentKey {
    static let defaultValue: Bool? = nil
}

extension EnvironmentValues {
    /// The map shell's layout, for what it hosts: true over a sheet, a
    /// tablet's too, and on any phone; false beside a tablet's side panel and
    /// on its map with no panel; nil outside a shell. `KozmosMapAttribution`
    /// reads it to know whether the credits are the Information panel's
    /// (decision 246). Set by the shell; never a product's.
    var kozmosMapShellBottomSheet: Bool? {
        get { self[KozmosMapShellBottomSheetKey.self] }
        set { self[KozmosMapShellBottomSheetKey.self] = newValue }
    }
}

/// How far the sheet's content has scrolled from its top, in points; zero at
/// the top. The shell reads it to decide whether a downward drag scrolls the
/// content back or moves the sheet.
struct KozmosPanelScrollOffsetKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}

/// What the sheet's smallest detent reads, as anchors the shell resolves in
/// the sheet's own space: the row the content marks, the row the panel header
/// marks, and the panel header's own box (row 73).
struct KozmosPanelPeekAnchors {
    var content: Anchor<CGRect>?
    var header: Anchor<CGRect>?
    var headerBounds: Anchor<CGRect>?
}

/// The rows the sheet's smallest detent rests on. Of two rows in one part,
/// the later wins.
struct KozmosMapShellPeekAnchorKey: PreferenceKey {
    static var defaultValue = KozmosPanelPeekAnchors()
    static func reduce(value: inout KozmosPanelPeekAnchors, nextValue: () -> KozmosPanelPeekAnchors) {
        let next = nextValue()
        value = KozmosPanelPeekAnchors(
            content: next.content ?? value.content,
            header: next.header ?? value.header,
            headerBounds: next.headerBounds ?? value.headerBounds
        )
    }
}

/// The resolved peek edge, in points from the sheet's top.
struct KozmosMapShellPeekBottomKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}

/// The panel header's bottom edge, in points from the sheet's top; zero with
/// no header, or one that draws nothing.
struct KozmosMapShellPanelHeaderBottomKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}

/// The vertical scroll view for content that lives in the shell's sheet.
///
/// A plain `ScrollView` scrolls at every detent and never tells the shell
/// where it is, so a finger on a list can only ever scroll the list. This one
/// yields to the shell: it scrolls only when the shell allows it (at the
/// largest detent, with no drag in progress) and reports its offset, so the
/// shell can grow the sheet under an upward drag and hand a downward drag to
/// the content until the content is back at its top. Outside a shell it is a
/// plain scroll view.
///
/// It starts under the 16 the panel leaves above its content, the grip's row
/// in a sheet. Where it holds a part whose button stands in the panel's corner,
/// a route's setup or its summary (decision 316), it reaches up to the panel's
/// top instead, or it would cut that button; what it holds stays where it was.
public struct KozmosPanelScrollView<Content: View>: View {
    @Environment(\.kozmosPanelScrollEnabled) private var scrollEnabled
    @Environment(\.kozmosPanelFitsContent) private var fitsContent
    @Environment(\.kozmosPanelInsetTop) private var insetTop
    @Environment(\.kozmosIsAtPanelTop) private var isAtPanelTop
    @State private var room = KozmosPanelRoom()
    @State private var holdsCornerPart = false
    private let showsIndicators: Bool
    private let reachesTop: Bool
    private let content: Content

    public init(showsIndicators: Bool = true, @ViewBuilder content: () -> Content) {
        self.showsIndicators = showsIndicators
        self.reachesTop = false
        self.content = content()
    }

    /// `reachesTop` for a part that knows it is at the panel's top, so that its
    /// first frame is right too.
    init(reachesTop: Bool, @ViewBuilder content: () -> Content) {
        self.showsIndicators = true
        self.reachesTop = reachesTop
        self.content = content()
    }

    private var reach: CGFloat { isAtPanelTop && (reachesTop || holdsCornerPart) ? insetTop : 0 }

    public var body: some View {
        Group {
            if fitsContent {
                KozmosPanelOffer(room: room) { scroller }
                    .environment(\.kozmosPanelRoom, room)
            } else {
                scroller
            }
        }
        .padding(.top, -reach)
        .onPreferenceChange(KozmosPanelCornerPartKey.self) { holdsCornerPart = $0 }
    }

    private var scroller: some View {
        ScrollView(.vertical, showsIndicators: showsIndicators) {
            content
                .padding(.top, reach)
                .background(
                    GeometryReader { proxy in
                        Color.clear.preference(
                            key: KozmosPanelScrollOffsetKey.self,
                            value: max(-proxy.frame(in: .named(KozmosPanelScrollView.spaceName)).minY, 0)
                        )
                    }
                )
        }
        .coordinateSpace(name: Self.spaceName)
        .scrollDisabled(!scrollEnabled)
        // The sheet's scrolling content runs under the home indicator, so a
        // peek shows what the prototype's shows, not 34 points less, and
        // under the 16 the panel leaves below its content (GAP-085): a scroll
        // view does that by itself for the safe area the shell gives the
        // content, with its content inset, so scrolled to its end the last
        // row stops 16 above the indicator, or above a side panel's edge. It
        // ignored that safe area, which took the inset away with it: the
        // last row stopped on the home indicator.
    }

    private static var spaceName: String { "kozmosPanelScroll" }
}

public extension View {
    /// Marks the row the sheet's smallest detent rests on: `.collapsed` then
    /// resolves to this view's bottom edge plus a margin, within a quarter and
    /// three quarters of the shell — the prototype's place card peeks at its
    /// Go row. Without an anchor `.collapsed` is a fifth of the shell, or as
    /// much more as the whole panel header needs. A row in the panel header
    /// counts as one in the content does, and outranks it.
    func kozmosPanelPeekAnchor() -> some View {
        anchorPreference(key: KozmosMapShellPeekAnchorKey.self, value: .bounds) { KozmosPanelPeekAnchors(content: $0) }
    }
}

/// What a drag that starts on the sheet does, decided once at its first move.
/// Pure, so the rule can be tested without a finger.
public enum KozmosPanelDragKind: Equatable, Sendable {
    /// Started on the grab handle, which moves the sheet whichever way it goes.
    case handle
    /// Left to the content: a sideways move, or a scroll at the largest detent.
    case content
    /// Moves the sheet between its detents.
    case sheet

    /// The prototype's rule: a sideways move is the content's, and so is, at the
    /// largest detent, an upward drag or any drag once the content has scrolled.
    /// Everything else moves the sheet.
    public static func decide(
        startsInHandle: Bool,
        translation: CGSize,
        atLargestDetent: Bool,
        scrollOffset: CGFloat
    ) -> KozmosPanelDragKind {
        if startsInHandle { return .handle }
        if abs(translation.width) > abs(translation.height) { return .content }
        if atLargestDetent, translation.height < 0 || scrollOffset > 0 { return .content }
        return .sheet
    }
}
