import SwiftUI

/// The phone's own safe areas, read beside the ones the keyboard is counted in.
struct KozmosContainerSafeAreaKey: PreferenceKey {
    static var defaultValue: EdgeInsets? = nil
    static func reduce(value: inout EdgeInsets?, nextValue: () -> EdgeInsets?) {
        value = nextValue() ?? value
    }
}

/// The shell's box with no keyboard in it: the phone's own safe areas, and its
/// size, which the keyboard would make another kind of screen's.
struct KozmosMapShellBox: Equatable {
    var safeArea: EdgeInsets
    var size: CGSize

    /// The whole box, `size` being what the keyboard leaves of it. One of
    /// another width is the box from before the phone was turned.
    func whole(_ size: CGSize) -> CGSize {
        abs(self.size.width - size.width) < 1 ? CGSize(width: size.width, height: max(size.height, self.size.height)) : size
    }
}

struct KozmosMapShellBoxKey: PreferenceKey {
    static var defaultValue: KozmosMapShellBox? = nil
    static func reduce(value: inout KozmosMapShellBox?, nextValue: () -> KozmosMapShellBox?) {
        value = nextValue() ?? value
    }
}

private struct KozmosSidePanelHeightKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}

/// How much of the shell a docked panel takes up.
///
/// The shell's panel is not a modal sheet — the map keeps receiving touches at
/// every detent — so it carries its own detent type rather than reusing
/// SwiftUI's `PresentationDetent`, which only applies to presented sheets.
public enum KozmosMapPanelDetent: Hashable, Sendable {
    /// A peek: a fifth of the shell, or the row marked with
    /// `kozmosPanelPeekAnchor()`; with no row marked, tall enough for the
    /// whole panel header.
    case collapsed
    /// The resting height, where the map and the panel share the shell.
    case medium
    /// Nearly the whole shell, for reading a long panel.
    case large
    /// A share of the shell's height.
    case fraction(Double)
    /// An exact height in points.
    case height(CGFloat)
    /// As tall as the panel's content, between the collapsed and the large
    /// heights: for a sheet that holds a summary and a row of buttons and
    /// nothing to scroll. The shell measures the content; on its own this
    /// detent reads as medium.
    case content

    /// Outside this range there is either no map or no panel worth showing.
    static let usableFractions: ClosedRange<Double> = 0.12...0.94

    /// A collapsed panel still has to fit the grab handle and a header row.
    static let minimumCollapsedHeight: CGFloat = 112

    func height(in shellHeight: CGFloat) -> CGFloat {
        let maximum = shellHeight * CGFloat(Self.usableFractions.upperBound)
        switch self {
        // The Pointr prototype's three detents, driven and measured by
        // scripts/measure-prototype-sheet.cjs: a fifth of the frame, 54 % and 94 %.
        case .collapsed:
            // Proportional on a tall phone, but never so short on a landscape
            // or split-screen shell that the handle and header stop fitting.
            return min(max(shellHeight * 0.2, Self.minimumCollapsedHeight), shellHeight * 0.4)
        case .medium, .content:
            return shellHeight * 0.54
        case .large:
            return shellHeight * 0.94
        case .fraction(let value):
            let clamped = min(
                max(value, Self.usableFractions.lowerBound),
                Self.usableFractions.upperBound
            )
            return shellHeight * CGFloat(clamped)
        case .height(let points):
            return min(max(points, 0), maximum)
        }
    }

    /// The collapsed detent when the sheet's content marks a peek anchor
    /// (`kozmosPanelPeekAnchor()`): the anchor's bottom edge plus a margin,
    /// within a quarter and three quarters of the shell — the prototype's place
    /// card rests on its Go row.
    static func anchoredCollapsedHeight(peekBottom: CGFloat, in shellHeight: CGFloat) -> CGFloat {
        min(
            max(peekBottom + KozmosDimensions.primitivesLayoutSpacing200, shellHeight * 0.24),
            shellHeight * 0.72
        )
    }

    /// The collapsed detent when the sheet has a panel header and no peek
    /// anchor: the plain collapsed height, grown only as far as the header's
    /// bottom edge and the peek margin need, and never over three quarters of
    /// the shell (row 73). A header is not an anchor: an anchored peek's
    /// quarter-of-the-shell floor would grow the prototype's fifth under a
    /// search row that already fits in it.
    static func headerCollapsedHeight(headerBottom: CGFloat, in shellHeight: CGFloat) -> CGFloat {
        max(
            KozmosMapPanelDetent.collapsed.height(in: shellHeight),
            min(headerBottom + KozmosDimensions.primitivesLayoutSpacing200, shellHeight * 0.72)
        )
    }

    var accessibilityDescription: String {
        switch self {
        case .collapsed: return "Collapsed"
        case .content: return "Fitted to content"
        case .medium: return "Half height"
        case .large: return "Expanded"
        case .fraction(let value): return "\(Int((value * 100).rounded())) percent"
        case .height(let points): return "\(Int(points.rounded())) points"
        }
    }
}

/// Movement below this reads as a tap on the panel's grab handle rather than a
/// drag. A generic type cannot hold a static stored property, so it lives here.
private let kozmosMapPanelTapSlop: CGFloat = 6

/// Height of the shell's own top bar, so the floating controls can start below
/// it instead of underneath it.
private struct KozmosMapShellTopBarHeightKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) {
        value = max(value, nextValue())
    }
}

/// Size of the controls cluster, which is part of what the map has to keep
/// clear — its width when it sits in a top corner, its height when it runs
/// along the bottom.
/// The controls column as measured, and the height it was offered then: one
/// that fills its room (a `Spacer`, a `ViewThatFits`) is as tall as it, and is
/// measured a pass after the room changes.
struct KozmosMapShellControlsMeasure: Equatable {
    var size: CGSize = .zero
    var room: CGFloat = 0

    /// Whether the column is drawn in `room`, whole. With half a point to
    /// spare, which a pixel's rounding takes.
    func fits(in room: CGFloat) -> Bool {
        guard room > 0 else { return false }
        return size.height <= room + 0.5 || (self.room != room && abs(size.height - self.room) <= 0.5)
    }
}

private struct KozmosMapShellControlsSizeKey: PreferenceKey {
    static var defaultValue = KozmosMapShellControlsMeasure()
    static func reduce(value: inout KozmosMapShellControlsMeasure, nextValue: () -> KozmosMapShellControlsMeasure) {
        let next = nextValue()
        value.size = CGSize(width: max(value.size.width, next.size.width), height: max(value.size.height, next.size.height))
        value.room = max(value.room, next.room)
    }
}

struct KozmosMapShellContentPanelHeightKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}

/// Adaptive container that layers a map, its controls, and a detail panel.
///
/// Mirrors the React `AdaptiveMapShell`. The shell owns layout, safe areas, and
/// z-ordering only.
///
/// It reports through `onCollisionInsetsChange` how much of the map its own
/// chrome is covering — the top bar, the controls column, and the panel at its
/// settled detent — merged with any `collisionInsets` the caller adds. The map
/// renderer needs those to pad its camera: layout alone cannot move SDK labels,
/// routes, attribution, or marker collision boxes. The reported insets follow
/// the detent the panel has settled on, not the live drag, so the camera does
/// not chase a moving sheet.
///
/// `panelHeader` is drawn under the sheet's grab handle and above the panel,
/// and is not scrolled with it: a search field, the assistant button, or a
/// chosen category stays put while the results under it scroll (row 73).
/// Every detent counts it — a sheet fitted to its content includes it, a peek
/// anchor in it is honoured, and with no anchor a collapsed sheet is tall
/// enough to show all of it. A vertical drag on it moves the sheet, whatever
/// the content has scrolled; a sideways one stays with the header, for a row
/// of chips that scrolls. Under the grabber it starts 4 points below the
/// grabber's row, so its first control keeps the grabber's target clear
/// (WCAG 2.5.8). In a side panel it is the panel's first row.
///
/// The panel's content is told what the panel leaves empty above it, and how
/// far its first control must keep below that — `kozmosPanelInsetTop` and
/// `kozmosPanelClearanceTop` in the environment — so a part with its own top
/// padding and no surface of its own, as `KozmosPOIDetailPanel` and
/// `KozmosBrowseCategoriesPanel` are in their sheet presentations and
/// `KozmosRoutePreviewPanel` is, tops it up rather than adding to it
/// (GAP-083, decision 14). The values describe the panel's top: a part a
/// product places under its own row there is not at the top, and is told so
/// by setting both to zero. The content ends 16 points above the panel's
/// bottom edge, or in the sheet 16 above the bottom safe area, while a
/// `KozmosPanelScrollView` scrolls under that space to the edge (GAP-085);
/// the content is told it is there, `kozmosPanelInsetBottom`, so those parts
/// top their own bottom padding up to it too. The panel's surface is told too,
/// `kozmosPanelSurface`: it is the one surface, and a part that fills its own
/// box standing alone paints no fill on it (decision 43).
///
/// The panel stands where the shell's own box says, never the device's kind or
/// its size class (decisions 336 and 337): on an upright phone a sheet as wide
/// as the map; on a phone on its side a sheet 353 wide, 48 from the map's
/// start edge or at the safe area where that is more; on a tablet, either way
/// up, a sheet 402 wide in the middle. `onLayoutChange` says which, `screen`.
/// A `KozmosManoeuvreCard` in `topBar` stands over the sheet, as wide, on the
/// last two. On a phone on its side a sheet pulled up covers it, and it is then
/// not drawn and not reached. Any other top bar stays across the map.
///
/// `panelPresentation: .side` has the panel beside the map instead, and
/// `.bottom` a sheet; `.auto` gives no side panel. `panelPlacement` is the side
/// a side panel stands at, and the column on a phone on its side: the start
/// unless the product says `.end` (decision 297). The `controls` column stands across from it, over
/// a sheet too.
///
/// `attribution` is the map's logo and credits. It never moves (decision
/// 296): centred on the map with its whole width, 16 above the bottom edge or
/// above the sheet, which alone moves it. On a phone on its side it is centred
/// on the map beside the sheet, pulled up or not (decision 349). The controls and the status are
/// drawn over it and take the presses where they cover it, and each keeps the
/// place it has with no attribution. It pads the camera where it stands.
///
/// `status` is the map's status (GAP-123, decision 119): a
/// `KozmosMapStatusPill` saying "Calculating step-free route", or a route
/// notice (GAP-338), between the bottom corners and level with them, centred
/// on the map and drawn over the attribution. It stays between the corners,
/// as wide as the gap they leave, and never over them; with no readable
/// middle slot it is not drawn and still announces (GAP-338, 1 Dec 2026).
/// With no room above the sheet it is not drawn either, and the pill still
/// announces. It never pads the camera, so a status coming and going does not
/// move the map, and it costs height only to what it reaches: a side panel or
/// a controls column clear of it keeps its own.
///
/// `topBar` is centred at the top of the map, beside a side panel. It holds
/// guidance (the turn, above), or the app's banner. A phone shows no search and no categories
/// over the map (decision 298): the search, or the category field in its
/// place, is the first thing in the sheet, as `panelHeader`, and stays
/// reachable at the lowest detent.
///
/// `controlsTopStart` and `controlsTopEnd` are the logical top corners, 16
/// under the top bar and beside a side panel. A corner takes one view, so two
/// controls are a stack: Exit building above the map's information at the
/// end, their trailing edges level (decision 297). That is a tablet's: a
/// phone shows no Exit building, and its information stands alone (decision
/// 298). The shell draws what it is given, so leaving them out is the
/// product's. In a `KozmosMapInfo` whose `triggerPlacement` is `.shell` its
/// button is the end corner's last, 16 under what the corner holds. The
/// bottom corners stand at the map's foot beside a tablet's sheet where they
/// fit there, and above it where they do not. The top corners share a row, or the start sits above the end when
/// both do not fit, and a `controls` column starts 16 below them. They share one container, `topControlsLabel`. They
/// pad the camera's top only with `controlsPadCamera`. With no room above
/// the sheet they stay in the hierarchy but leave the screen's interaction
/// and VoiceOver, as the bottom corners do.
///
/// `safeAreaInsets` is a strip along an edge that all of the shell keeps out
/// of, the map's own view with it: an app's banner, or a bar of its own. It is
/// besides the device's safe areas, which are kept on its inside, so a banner
/// 60 tall under the status bar is `top: 60`. Physical edges, and the detents
/// are shares of what is left. (SwiftUI's own `safeAreaInset` round the shell
/// is the other choice: the controls and what the panel holds keep out, and
/// the map and the sheet's surface run under.)
///
/// `usableRegions` are the parts of the shell that are whole, either side of a
/// hinge, in the shell's own coordinates: the app gives them, the shell reads
/// no fold. With two of them, each at least 240 by 120, the map stands in one
/// and the panel fills the other: the map above, or the panel at its
/// `panelPlacement`. Otherwise everything keeps to the largest.
///
/// `onLayoutChange` is told where the map and the panel stand, once as the
/// shell is laid out and once for each change. A sheet under a finger tells
/// each step, and one let go tells where it will rest.
public struct KozmosAdaptiveMapShell<Map: View, Controls: View, TopBar: View, Panel: View, MapStatusContent: View>: View {
    public enum PanelPlacement {
        case start
        case end
    }

    /// Where the floating controls sit over the map.
    public enum ControlsPlacement {
        /// In the top corner opposite the panel.
        case top
        /// Across the bottom of the map, above the panel — where a thumb
        /// reaches on a phone.
        case bottom
    }

    private let map: Map
    private let mapLabel: String
    private let mapStatus: KozmosMapReadiness
    private let mapStatusContent: MapStatusContent
    private let controls: Controls
    private let controlsLabel: String
    private let bottomControlsLabel: String
    private let controlsBottomStart: AnyView
    private let controlsBottomEnd: AnyView
    private let hasBottomControls: Bool
    private let bottomControlsPadCamera: Bool
    private let attribution: AnyView?
    /// The map's status between the bottom corners (GAP-123), nil with none.
    private let status: AnyView?
    private let controlsTopStart: AnyView
    private let controlsTopEnd: AnyView
    private let hasTopSlots: Bool
    private let topControlsLabel: String
    private let controlsPadCamera: Bool
    private let panelHandleLabel: String
    private let panelHandleHint: String
    private let panelDetentLabel: ((KozmosMapPanelDetent) -> String)?
    private let panelPresentation: KozmosMapPanelPresentation
    private let safeAreaInsets: KozmosMapCollisionInsets
    private let usableRegions: [CGRect]?
    private let onLayoutChange: ((KozmosAdaptiveMapLayout) -> Void)?
    @State private var layoutReport = KozmosMapShellReport()
    /// How the panel stands in the shell as it is being laid out: set on the
    /// copy that `shell` draws, once the regions are known (`presenting`).
    private var presentation: KozmosAdaptiveMapLayout.Presentation?
    /// The kind of screen the shell is on, and how a sheet stands across its
    /// map: settled with `presentation`, and of use to a sheet alone.
    private var screen = KozmosMapScreen.phone
    private var stand = KozmosMapSheetStand.edge
    /// A tablet's sheet holds less than it would be put away to, so there is
    /// one height and no grip.
    private var holdsLittle = false
    /// The top corners' height, and the status's size, whether or not shown.
    @State private var topControlsHeight: CGFloat = 0
    @State private var statusSize: CGSize = .zero
    /// The attribution's height as drawn: when compact, without its brand
    /// beside a side panel or with no brand drawn, and nothing on a phone
    /// while its brand shows (decision 246).
    @State private var attributionHeight: CGFloat = 0
    /// Its height with the brand: what the panel's sizing reserves, so the
    /// brand giving way never moves it. Measured as drawn while the brand
    /// shows, and from an unseen copy while it has given way, so it follows
    /// a change of size or text either way (GAP-135).
    @State private var attributionFullHeight: CGFloat = 0
    /// True when the credits slot has less room than the full height: the
    /// attribution gives way, the brand first beside a side panel or with no
    /// brand drawn (decision 58), whole on a phone while its brand shows
    /// (decision 246); credits that stay are never clipped (GAP-135).
    @State private var attributionCompact = false
    @State private var bottomControlsHeight: CGFloat = 0
    @State private var cornerWidths: [Int: CGFloat] = [:]
    @State private var sidePanelHeight: CGFloat = 0
    /// True while the panel's content fills the panel, as the assistant does
    /// (GAP-124): the shell then keeps no 16 below it.
    @State private var panelFills = false
    private let topBar: TopBar
    private let panel: Panel
    private let panelHeader: AnyView?
    private let panelLabel: String
    private let panelPlacement: PanelPlacement
    private let controlsPlacement: ControlsPlacement
    private let panelDetentBinding: Binding<KozmosMapPanelDetent>?
    private let panelDetents: [KozmosMapPanelDetent]
    private let panelSurface: KozmosSurfaceStyle
    /// The sheet's height while it is fitted to its content, as measured.
    @State private var contentPanelHeight: CGFloat = 0
    /// Whether a part has a button in the panel's top corner, beside the grip
    /// (decision 316): the grip then takes a press on its own 44 alone.
    @State private var panelHoldsCornerPart = false
    /// The same of the panel header, where it has the corner.
    @State private var headerHoldsCornerPart = false
    /// The bottom edge of the peek anchor — the panel header's, else the
    /// content's — from the sheet's top; zero when neither marks one.
    @State private var peekAnchorBottom: CGFloat = 0
    /// The panel header's bottom edge, from the sheet's top: the handle's row
    /// and the header. Zero with no header, or one that draws nothing.
    @State private var panelHeaderBottom: CGFloat = 0
    /// How far the content's `KozmosPanelScrollView` has scrolled.
    @State private var panelScrollOffset: CGFloat = 0
    /// What scrolls inside that scroll view: an open result group's members.
    @State private var innerScrolls = KozmosPanelInnerScrolls()
    /// What the drag in progress on the sheet's body is doing, from its first
    /// move until the finger lifts.
    @State private var bodyDrag: KozmosPanelDragKind?
    private let collisionInsets: KozmosMapCollisionInsets
    private let onCollisionInsetsChange: ((KozmosMapCollisionInsets) -> Void)?

    private let hasControls: Bool
    private let hasTopBar: Bool
    private let hasPanel: Bool
    private let hasMapStatusContent: Bool

    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.kozmosMapInfoTrigger) private var informationTrigger
    @State private var topBarHeight: CGFloat = 0
    /// The top bar holds a turn (`KozmosManoeuvreCard`).
    @State private var barIsTurn = false
    @State private var topCornerWidths: [Int: CGFloat] = [:]
    @State private var controlsMeasure = KozmosMapShellControlsMeasure()
    private var controlsSize: CGSize { controlsMeasure.size }
    @State private var box: KozmosMapShellBox?
    @State private var uncontrolledDetent: KozmosMapPanelDetent?
    @State private var dragTranslation: CGFloat = 0

    /// Deliberately shallow. The handle is an affordance at the very top edge
    /// of the sheet, not a row of chrome the content has to be pushed past:
    /// the content is told the row is there (`kozmosPanelInsetTop`), so a
    /// part with its own top padding tops it up rather than stacking its
    /// padding on top of this (GAP-083).
    private static var grabberRowHeight: CGFloat { KozmosDimensions.primitivesLayoutSpacing200 }
    private static var panelContentSpacing: CGFloat { KozmosDimensions.primitivesLayoutSpacing200 }

    /// WCAG 2.5.8: a target smaller than 24 points keeps a 24-point circle on
    /// its centre clear of every other target. The grabber's row is one.
    private static var minimumTargetSpacing: CGFloat { 24 }

    /// How far the first control under the grabber's row keeps below it: half
    /// of what the row falls short of a 24-point target, 4.
    private static var grabberClearance: CGFloat { (minimumTargetSpacing - grabberRowHeight) / 2 }

    public init<PanelHeader: View, BottomStart: View, BottomEnd: View, Status: View, TopStart: View, TopEnd: View>(
        mapLabel: String = "Map",
        mapStatus: KozmosMapReadiness = .ready,
        panelLabel: String = "Map details",
        panelPlacement: PanelPlacement = .start,
        controlsPlacement: ControlsPlacement = .top,
        panelDetent: Binding<KozmosMapPanelDetent>? = nil,
        panelDetents: [KozmosMapPanelDetent] = [.collapsed, .medium, .large],
        panelSurface: KozmosSurfaceStyle = .solid,
        collisionInsets: KozmosMapCollisionInsets = .zero,
        onCollisionInsetsChange: ((KozmosMapCollisionInsets) -> Void)? = nil,
        bottomControlsPadCamera: Bool = false,
        attribution: AnyView? = nil,
        controlsLabel: String = "Map controls",
        bottomControlsLabel: String = "Map corner controls",
        topControlsLabel: String = "Map top corner controls",
        controlsPadCamera: Bool = false,
        panelHandleLabel: String = "Panel height",
        panelDetentLabel: ((KozmosMapPanelDetent) -> String)? = nil,
        panelHandleHint: String = "Swipe up or down to resize the panel",
        panelPresentation: KozmosMapPanelPresentation = .auto,
        safeAreaInsets: KozmosMapCollisionInsets = .zero,
        usableRegions: [CGRect]? = nil,
        onLayoutChange: ((KozmosAdaptiveMapLayout) -> Void)? = nil,
        @ViewBuilder controlsBottomStart: () -> BottomStart = { EmptyView() },
        @ViewBuilder controlsBottomEnd: () -> BottomEnd = { EmptyView() },
        @ViewBuilder status: () -> Status = { EmptyView() },
        @ViewBuilder controlsTopStart: () -> TopStart = { EmptyView() },
        @ViewBuilder controlsTopEnd: () -> TopEnd = { EmptyView() },
        @ViewBuilder map: () -> Map,
        @ViewBuilder mapStatusContent: () -> MapStatusContent,
        @ViewBuilder controls: () -> Controls,
        @ViewBuilder topBar: () -> TopBar,
        @ViewBuilder panel: () -> Panel,
        @ViewBuilder panelHeader: () -> PanelHeader = { EmptyView() }
    ) {
        self.mapLabel = mapLabel
        self.mapStatus = mapStatus
        self.panelLabel = panelLabel
        self.panelPlacement = panelPlacement
        self.controlsPlacement = controlsPlacement
        self.panelDetentBinding = panelDetent
        self.panelDetents = panelDetents.isEmpty ? [.medium] : panelDetents
        self.panelSurface = panelSurface
        self.collisionInsets = collisionInsets
        self.onCollisionInsetsChange = onCollisionInsetsChange
        self.map = map()
        self.mapStatusContent = mapStatusContent()
        self.controls = controls()
        self.controlsLabel = controlsLabel
        self.bottomControlsLabel = bottomControlsLabel
        self.bottomControlsPadCamera = bottomControlsPadCamera
        self.attribution = attribution
        self.controlsBottomStart = AnyView(controlsBottomStart())
        self.controlsBottomEnd = AnyView(controlsBottomEnd())
        self.hasBottomControls = BottomStart.self != EmptyView.self || BottomEnd.self != EmptyView.self
        self.status = Status.self == EmptyView.self ? nil : AnyView(status())
        self.controlsTopStart = AnyView(controlsTopStart())
        self.controlsTopEnd = AnyView(controlsTopEnd())
        self.hasTopSlots = TopStart.self != EmptyView.self || TopEnd.self != EmptyView.self
        self.topControlsLabel = topControlsLabel
        self.controlsPadCamera = controlsPadCamera
        self.panelHandleLabel = panelHandleLabel
        self.panelHandleHint = panelHandleHint
        self.panelDetentLabel = panelDetentLabel
        self.panelPresentation = panelPresentation
        self.safeAreaInsets = safeAreaInsets
        self.usableRegions = usableRegions
        self.onLayoutChange = onLayoutChange
        self.topBar = topBar()
        self.panel = panel()
        let header = panelHeader()
        self.panelHeader = header is EmptyView || (header as? KozmosMapShellMaybe)?.isNothing == true ? nil : AnyView(header)
        self.hasControls = Controls.self != EmptyView.self
        self.hasTopBar = TopBar.self != EmptyView.self
        self.hasPanel = Panel.self != EmptyView.self
        self.hasMapStatusContent = MapStatusContent.self != EmptyView.self
    }

    /// The panel stands beside the map, and is no sheet: only where the app
    /// asks for it, or in a region of its own.
    private var isRegularWidth: Bool {
        presentation.map { $0 != .bottom } ?? (panelPresentation == .side)
    }

    /// Whether the panel has a region of its own, and takes none of the map's.
    private var isSeparated: Bool { presentation == .separated }

    /// The shell as it is drawn in `regions` of a box `box` big: which way the
    /// panel stands is settled once, here, for everything that asks.
    private func presenting(_ regions: KozmosMapShellRegions, box: CGSize) -> Self {
        var drawn = self
        drawn.screen = KozmosMapScreen(box)
        guard regions.panel == nil else {
            drawn.presentation = .separated
            return drawn
        }
        let least = KozmosMapShellRegions.leastSide
        let besideNothing = panelPresentation == .auto && !hasPanel && drawn.screen == .tablet
            && regions.map.width >= least.width && regions.map.height >= least.height
        drawn.presentation = panelPresentation == .side || besideNothing ? .side : .bottom
        // With no panel the turn and the logo stand where they do with a sheet.
        if drawn.presentation == .bottom || !hasPanel {
            drawn.stand = KozmosMapSheetStand(screen: drawn.screen, height: box.height, mapWidth: regions.map.width)
        }
        drawn.holdsLittle = drawn.hugsContent && drawn.orderedDetents(in: regions.map.height).count == 1
        return drawn
    }

    // MARK: - Where a sheet stands

    /// The sheet across its map, or where one would be.
    private func sheetAcross(in size: CGSize, safeArea: EdgeInsets) -> KozmosMapSheetAcross {
        stand.across(size.width, safeArea: safeArea, atEnd: panelPlacement == .end)
    }

    /// Its box in `map`, from top to bottom: physical, as `map` is.
    private func sheetRegion(of map: CGRect, safeArea: EdgeInsets) -> CGRect {
        let across = sheetAcross(in: map.size, safeArea: safeArea)
        let x = layoutDirection == .leftToRight ? across.start : map.width - across.end
        return CGRect(x: map.minX + x, y: map.minY, width: across.width, height: map.height)
    }

    /// The side the panel is at: what the product says, but for a sheet in the
    /// middle, which has none.
    private var panelSide: PanelPlacement {
        stand == .centre && panelPresentation != .side ? .start : panelPlacement
    }

    /// What is over the map keeps these sides clear: the device's own, and a
    /// column with the sheet in it. The logo keeps clear of the column with no
    /// sheet in it too (decision 349).
    private func clearSides(in size: CGSize, safeArea: EdgeInsets, ofAnEmptyColumn: Bool = false) -> EdgeInsets {
        guard stand == .column, hasPanel || ofAnEmptyColumn else { return safeArea }
        let across = sheetAcross(in: size, safeArea: safeArea)
        var sides = safeArea
        if panelPlacement == .end { sides.trailing = size.width - across.start } else { sides.leading = across.end }
        return sides
    }

    /// Whether the corners and the controls stand at the map's own corners with
    /// a sheet in the middle between them: while the widest of them is 16 clear
    /// of it. Else they stand above it, as on an upright phone.
    private func standsBesideSheet(in size: CGSize, safeArea: EdgeInsets) -> Bool {
        guard stand == .centre, !(hasControls && controlsPlacement == .bottom) else { return false }
        let across = sheetAcross(in: size, safeArea: safeArea)
        let widest = (Array(cornerWidths.values) + Array(topCornerWidths.values) + [hasControls ? controlsSize.width : 0]).max() ?? 0
        return min(across.start - safeArea.leading, size.width - safeArea.trailing - across.end)
            >= widest + KozmosDimensions.primitivesLayoutSpacing200 * 2
    }

    /// What a sheet takes of the map's foot under the corners and the controls.
    private func cornersFoot(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        standsBesideSheet(in: size, safeArea: safeArea) ? 0 : logoFoot(in: size, safeArea: safeArea)
    }

    /// The same under the logo and the status, which stand on a sheet in the
    /// middle, and beside one in a column.
    private func logoFoot(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        stand == .column ? 0 : dockedPanelHeight(in: size, isRegularWidth: isRegularWidth, safeArea: safeArea)
    }

    // MARK: - The turn over the sheet

    /// On a phone on its side the turn stands in the sheet's column, over it.
    private var turnOverSheet: Bool { hasTopBar && barIsTurn && stand == .column }

    /// What the sheet leaves the turn of the column, 16 clear of both.
    private func turnRoom(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        size.height - dockedPanelHeight(in: size, isRegularWidth: isRegularWidth, safeArea: safeArea)
            - safeArea.top - KozmosDimensions.primitivesLayoutSpacing200 * 2
    }

    private var isDragged: Bool { dragTranslation != 0 || bodyDrag == .sheet }

    /// Pulled up, the sheet slides over the turn, and the steps in it say what
    /// the turn did. Covered, it is not drawn, rather than left behind the sheet
    /// where VoiceOver would still reach it.
    private func turnCovered(in size: CGSize, safeArea: EdgeInsets) -> Bool {
        turnOverSheet && hasPanel && !isDragged && turnRoom(in: size, safeArea: safeArea) < min(topBarHeight, 96)
    }

    // MARK: - Detents

    /// A detent's height: the content-fitted one from the sheet as measured,
    /// between the collapsed and the large heights, or medium until measured;
    /// the collapsed one from a peek anchor, else from the panel header; every
    /// other detent from its own arithmetic.
    func detentHeight(_ detent: KozmosMapPanelDetent, in shellHeight: CGFloat) -> CGFloat {
        switch detent {
        case .collapsed:
            let putAway = putAwayHeight(in: shellHeight)
            return hugsContent && contentPanelHeight > 0 ? min(contentPanelHeight, putAway) : putAway
        case .content where contentPanelHeight > 0:
            return min(
                hugsContent ? contentPanelHeight : max(contentPanelHeight, putAwayHeight(in: shellHeight)),
                KozmosMapPanelDetent.large.height(in: shellHeight)
            )
        default:
            return detent.height(in: shellHeight)
        }
    }

    private func putAwayHeight(in shellHeight: CGFloat) -> CGFloat {
        if peekAnchorBottom > 0 {
            return KozmosMapPanelDetent.anchoredCollapsedHeight(peekBottom: peekAnchorBottom, in: shellHeight)
        }
        if panelHeaderBottom > 0 {
            return KozmosMapPanelDetent.headerCollapsedHeight(headerBottom: panelHeaderBottom, in: shellHeight)
        }
        return KozmosMapPanelDetent.collapsed.height(in: shellHeight)
    }

    /// A tablet's sheet that can be as tall as its content is never taller, put
    /// away or not: a fifth of a tablet is more than a place needs at rest.
    private var hugsContent: Bool { stand == .centre && !isRegularWidth && panelDetents.contains(.content) }

    /// Whether the panel has settled on the tallest detent on offer: the only
    /// place the content is allowed to scroll under a finger.
    func isAtLargestDetent(in shellHeight: CGFloat) -> Bool {
        guard let largest = orderedDetents(in: shellHeight).last else { return true }
        return settledPanelHeight(in: shellHeight) >= detentHeight(largest, in: shellHeight) - 0.5
    }

    /// Whether the sheet's content may scroll right now: beside the map it
    /// always may; docked, only at the largest detent and with no drag moving
    /// the sheet. Mid-drag the change cancels the content's own pan, so one
    /// finger never scrolls the list and moves the sheet at once.
    func panelScrollEnabled(in shellHeight: CGFloat, docked: Bool, safeArea: EdgeInsets = EdgeInsets()) -> Bool {
        guard docked else { return true }
        let footerCapReached = (attribution != nil && attributionHeight > 0 || stand == .centre) &&
            settledPanelHeight(in: shellHeight) >= maximumPanelHeight(
                in: CGSize(width: 0, height: shellHeight), safeArea: safeArea) - 0.5
        return (isAtLargestDetent(in: shellHeight) || footerCapReached) && dragTranslation == 0 && bodyDrag != .sheet
    }

    /// The detent set in ascending height order, with duplicates removed.
    func orderedDetents(in shellHeight: CGFloat) -> [KozmosMapPanelDetent] { stops(in: shellHeight).detents }

    private func stops(in shellHeight: CGFloat) -> KozmosSheetStops<KozmosMapPanelDetent> {
        // Of two as tall as the content it is the content's own, which lays the
        // content out at its height whatever that becomes.
        KozmosSheetStops(panelDetents, keeping: hugsContent ? .content : nil) {
            detentHeight($0, in: shellHeight)
        }
    }

    /// The detent the panel has settled on — the caller's if it is controlling
    /// the panel, otherwise the shell's own.
    ///
    /// One past the ends of what is on offer is the end it is past: a phone that
    /// turns can take a detent away with the sheet at it, and a sheet left there
    /// stopped following its content. One between them stands as asked.
    func activeDetent(in shellHeight: CGFloat) -> KozmosMapPanelDetent {
        let ordered = orderedDetents(in: shellHeight)
        if let asked = panelDetentBinding?.wrappedValue ?? uncontrolledDetent {
            guard !panelDetents.contains(asked), let smallest = ordered.first, let largest = ordered.last else { return asked }
            let height = detentHeight(asked, in: shellHeight)
            if height <= detentHeight(smallest, in: shellHeight) { return smallest }
            return height >= detentHeight(largest, in: shellHeight) ? largest : asked
        }
        if ordered.contains(.medium) { return .medium }
        return ordered.isEmpty ? .medium : ordered[ordered.count / 2]
    }

    private func setDetent(_ detent: KozmosMapPanelDetent) {
        if let panelDetentBinding {
            panelDetentBinding.wrappedValue = detent
        } else {
            uncontrolledDetent = detent
        }
    }

    /// The height the panel rests at, ignoring any drag in progress.
    func settledPanelHeight(in shellHeight: CGFloat) -> CGFloat {
        let ordered = orderedDetents(in: shellHeight)
        let height = detentHeight(activeDetent(in: shellHeight), in: shellHeight)
        guard let first = ordered.first, let last = ordered.last else { return height }
        return min(max(height, detentHeight(first, in: shellHeight)), detentHeight(last, in: shellHeight))
    }

    /// The height to draw right now, following the finger between detents.
    private func livePanelHeight(in shellHeight: CGFloat) -> CGFloat {
        let ordered = orderedDetents(in: shellHeight)
        let smallest = ordered.first.map { detentHeight($0, in: shellHeight) } ?? settledPanelHeight(in: shellHeight)
        let largest = ordered.last.map { detentHeight($0, in: shellHeight) } ?? settledPanelHeight(in: shellHeight)
        // Dragging up is a negative translation, and makes the panel taller.
        return min(max(settledPanelHeight(in: shellHeight) - dragTranslation, smallest), largest)
    }

    /// The detent closest to a height, used to snap a drag once it ends.
    func nearestDetent(to height: CGFloat, in shellHeight: CGFloat) -> KozmosMapPanelDetent? {
        stops(in: shellHeight).nearest(to: height)
    }

    private var controlsAlignment: Alignment {
        switch controlsPlacement {
        case .top:
            return panelSide == .end ? .topLeading : .topTrailing
        case .bottom:
            // Full width, bottom aligned: the caller decides which corner each
            // control sits in, or spreads them across both.
            return .bottom
        }
    }

    private var showsGrabber: Bool { drawsGrabber(isRegularWidth: isRegularWidth) }

    /// Whether the docked sheet draws its grabber: by the detents on offer —
    /// one offers nothing to move between — not by their heights. The width
    /// class is an argument so the rule can be tested, as the insets' is.
    func drawsGrabber(isRegularWidth: Bool) -> Bool {
        hasPanel && !isRegularWidth && panelDetents.count > 1 && !holdsLittle
    }

    /// What the panel leaves empty above its content, and how far the
    /// content's first control must still sit below that (GAP-083): handed to
    /// the content as `kozmosPanelInsetTop` and `kozmosPanelClearanceTop`, so a
    /// part with its own top padding tops it up rather than adding to it.
    /// The shell supplies 16 points: the grabber's row, the header's bottom
    /// gap, or gripless top padding. Only a directly preceding grabber also
    /// requires its 4-point target clearance.
    func panelContentTop(isRegularWidth: Bool) -> (inset: CGFloat, clearance: CGFloat) {
        let underGrabber = drawsGrabber(isRegularWidth: isRegularWidth) && panelHeader == nil
        return (underGrabber ? Self.grabberRowHeight : Self.panelContentSpacing, underGrabber ? Self.grabberClearance : 0)
    }

    /// How far the panel header starts below the grabber's row: the
    /// grabber's clearance, so the search field a header usually starts with
    /// keeps the grabber's target its WCAG 2.5.8 spacing — as the web's header
    /// has since #109, and as the panel's content keeps it when no header sits
    /// there (decision 14). It sat flush under the row, 8 from the grabber's
    /// centre. Without a grabber, including beside the map, the header keeps
    /// the same 16-point top inset as the panel's content.
    func panelHeaderTop(isRegularWidth: Bool) -> CGFloat {
        guard panelHeader != nil, !headerHasCornerPart else { return 0 }
        return drawsGrabber(isRegularWidth: isRegularWidth) ? Self.grabberClearance : Self.panelContentSpacing
    }

    /// A header at the top of a sheet in a column or in the middle has the
    /// sheet's corner, as the content has with no header (decision 316). On an
    /// upright phone, and beside the map, it starts under it as it did.
    private var headerCorner: KozmosPanelCorner? {
        stand == .edge ? nil : KozmosPanelCorner(grip: drawsGrabber(isRegularWidth: isRegularWidth))
    }
    private var headerHasCornerPart: Bool { headerCorner != nil && headerHoldsCornerPart }
    /// Whether a button stands beside the grip, which then has its own 44 alone.
    private var gripHasCompany: Bool { panelHeader == nil ? panelHoldsCornerPart : headerHasCornerPart }

    /// What the panel leaves below its content (GAP-085): 16 points, as
    /// above it. In a side panel it is above the panel's bottom edge; in the
    /// sheet, above the bottom safe area, which the sheet adds to it. Handed
    /// to the content as `kozmosPanelInsetBottom`, so a part with its own
    /// bottom padding tops it up rather than adding to it.
    static var panelContentBottom: CGFloat { panelContentSpacing }

    /// What the panel leaves below content that fills it: nothing, as
    /// React's `panelFills`, since the part ends itself (GAP-124).
    private var contentBottom: CGFloat { panelFills ? 0 : Self.panelContentBottom }

    /// The panel's content, told what the panel leaves above and below it.
    /// Whether it fills the panel is read here, from the panel's own content
    /// alone, and goes no further: an assistant in the map slot, or in any
    /// other slot, is not the panel's.
    private var hostedPanel: some View {
        let top = panelContentTop(isRegularWidth: isRegularWidth)
        return panel
            .onPreferenceChange(KozmosPanelFillsKey.self) { panelFills = $0 }
            .transformPreference(KozmosPanelFillsKey.self) { $0 = false }
            .onPreferenceChange(KozmosPanelCornerPartKey.self) { panelHoldsCornerPart = $0 }
            .transformPreference(KozmosPanelCornerPartKey.self) { $0 = false }
            .environment(\.kozmosPanelCorner, panelHeader == nil ? KozmosPanelCorner(grip: drawsGrabber(isRegularWidth: isRegularWidth)) : nil)
            .environment(\.kozmosPanelInsetTop, top.inset)
            .environment(\.kozmosPanelClearanceTop, top.clearance)
            .environment(\.kozmosPanelInsetBottom, contentBottom)
            .environment(\.kozmosPanelInnerScrolls, innerScrolls)
            .padding(.top, !drawsGrabber(isRegularWidth: isRegularWidth) && panelHeader == nil ? Self.panelContentSpacing : 0)
    }

    // MARK: - Collision insets

    /// What the shell's own chrome is covering, merged with the caller's own
    /// insets. Each edge takes whichever is larger.
    ///
    /// `KozmosMapCollisionInsets` names physical edges, because that is what a
    /// map camera's padding is — so the panel's placement has to be resolved
    /// against the reading direction before it becomes a left or a right. In a
    /// right-to-left layout a panel at `.end` sits on the physical left, and
    /// the controls opposite it on the physical right.
    ///
    /// The width class is an argument for the same reason the size and the
    /// direction are: so the geometry can be tested. `swift test` runs on
    /// macOS, where the environment reports no size class and the shell would
    /// float the panel beside the map — every test would see the side-docked
    /// layout, with the bottom inset at 0 where the docked panel's height was
    /// expected. The body passes `isRegularWidth`; the tests pin compact.
    func resolvedCollisionInsets(
        in size: CGSize,
        layoutDirection: LayoutDirection,
        isRegularWidth: Bool,
        safeArea: EdgeInsets = EdgeInsets()
    ) -> KozmosMapCollisionInsets {
        let edgePadding = KozmosDimensions.primitivesLayoutSpacing200
        let sidePanelWidth = floatingPanelOccupancy(in: size, isRegularWidth: isRegularWidth)
        let dockedPanel = stand == .column ? 0 : dockedPanelHeight(in: size, isRegularWidth: isRegularWidth, safeArea: safeArea)
        // The corners stand at the map's foot beside a sheet in its middle.
        let underCorners = standsBesideSheet(in: size, safeArea: safeArea) ? 0 : dockedPanel
        let inCorner = hasControls && controlsPlacement == .top
        let controlsColumn = inCorner ? controlsSize.width + edgePadding * 2 : 0
        let cornerHeight = visibleBottomControlsHeight(in: size, safeArea: safeArea)
        let controlsBand = hasControls && controlsPlacement == .bottom
            ? controlsSize.height + edgePadding * 2 + (cornerHeight > 0 ? cornerHeight + edgePadding : 0)
            : 0
        let panelOnPhysicalRight = (panelSide == .end) == (layoutDirection == .leftToRight)

        // The map runs under the safe areas; the camera keeps out of them.
        let safeLeft = layoutDirection == .leftToRight ? safeArea.leading : safeArea.trailing
        let safeRight = layoutDirection == .leftToRight ? safeArea.trailing : safeArea.leading
        // The top corners pad the camera's top only when asked; the status
        // never pads it, so the map does not move as a status comes and goes.
        let topCorners = controlsPadCamera && topControlsShown(in: size, safeArea: safeArea)
            ? topControlsTop(in: size, safeArea: safeArea) + topControlsHeight : 0
        // The turn over a sheet pads the side the sheet does, and with no sheet
        // the top, as any other bar.
        let bar = turnOverSheet && !hasPanel ? barInset : topBarInset
        let top = max(collisionInsets.top, Double(max(bar + safeArea.top, topCorners)))
        // A sheet in its column takes the whole side of the map, from its edge.
        let column = stand == .column && hasPanel ? sheetAcross(in: size, safeArea: safeArea) : nil
        let atPanel = column.map { panelSide == .end ? size.width - $0.start : $0.end }
        let right = max(
            collisionInsets.right,
            Double(panelOnPhysicalRight ? atPanel ?? sidePanelWidth + safeRight : controlsColumn + safeRight)
        )
        let cornerPadding = bottomControlsPadCamera && cornerHeight > 0
            ? Double(underCorners + cornerHeight + edgePadding + (underCorners > 0 ? 0 : safeArea.bottom)) : 0
        // The attribution where it rests, whatever is drawn over it.
        let creditHeight = visibleAttributionHeight
        let attributionPadding = creditHeight > 0
            ? Double(dockedPanel + creditHeight + edgePadding + (dockedPanel > 0 ? 0 : safeArea.bottom)) : 0
        let bottom = max(
            max(collisionInsets.bottom, cornerPadding, attributionPadding),
            Double(dockedPanel > 0 ? dockedPanel + controlsBand : controlsBand + safeArea.bottom)
        )
        let left = max(
            collisionInsets.left,
            Double(panelOnPhysicalRight ? controlsColumn + safeLeft : atPanel ?? sidePanelWidth + safeLeft)
        )

        // Opposing edges saturate at the map's size, as React's
        // `resolveMapInsets` does: a map covered from edge to edge has no
        // usable camera area, not a negative one. Without this, a tall
        // detent under bottom controls reported more bottom and top inset
        // than the map had height, and a camera centred in that viewport
        // lands above the map.
        let width = Double(max(size.width, 0))
        let height = Double(max(size.height, 0))
        let clampedLeft = min(left, width)
        let clampedTop = min(top, height)
        return KozmosMapCollisionInsets(
            top: clampedTop,
            right: min(right, width - clampedLeft),
            bottom: min(bottom, height - clampedTop),
            left: clampedLeft
        )
    }

    /// How much of the shell the docked panel is covering, at its settled
    /// detent — zero when the panel floats beside the map instead.
    /// What the panel's sizing leaves the attribution: its full height, but
    /// at most half the band between the top bar and the bottom edge, so very
    /// long or localized credits never take the panel's place.
    private func reservedAttributionHeight(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        guard attribution != nil else { return 0 }
        return min(attributionFullHeight, attributionCap(in: size, safeArea: safeArea))
    }

    /// What stands clear round the attribution over the tallest sheet, as on
    /// the web: 16 over it and 16 under it, and 16 more under a top bar.
    private var attributionGaps: CGFloat {
        KozmosDimensions.primitivesLayoutSpacing200 * (topBarInset > 0 ? 3 : 2)
    }

    private func attributionCap(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        max(0, size.height - topBarInset - safeArea.top - safeArea.bottom - attributionGaps) / 2
    }

    /// The attribution as drawn: never clipped into a scroll region (GAP-135).
    private var visibleAttributionHeight: CGFloat { attribution == nil ? 0 : attributionHeight }

    private func maximumPanelHeight(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        // In its column a sheet pulled up covers the turn, and the logo is not
        // over it.
        guard stand != .column else { return size.height }
        guard attribution != nil, attributionFullHeight > 0 else {
            // In the middle it keeps clear of the turn.
            return stand == .centre && topBarInset > 0
                ? max(0, size.height - topBarInset - safeArea.top - KozmosDimensions.primitivesLayoutSpacing200) : size.height
        }
        return max(0, size.height - topBarInset - safeArea.top - reservedAttributionHeight(in: size, safeArea: safeArea) - attributionGaps)
    }

    private func dockedPanelHeight(in size: CGSize, isRegularWidth: Bool, safeArea: EdgeInsets = EdgeInsets()) -> CGFloat {
        guard hasPanel, !isRegularWidth else { return 0 }
        return min(attribution == nil ? settledPanelHeight(in: size.height) : livePanelHeight(in: size.height),
                   maximumPanelHeight(in: size, safeArea: safeArea))
    }

    /// The width a floating panel takes from its side of the shell, gutters
    /// included — zero when the panel is docked to the bottom.
    func floatingPanelOccupancy(in size: CGSize, isRegularWidth: Bool) -> CGFloat {
        guard hasPanel, isRegularWidth, !isSeparated else { return 0 }
        return Self.sidePanelWidth(in: size) + KozmosDimensions.primitivesLayoutSpacing200 * 2
    }

    private static func sidePanelWidth(in size: CGSize) -> CGFloat { min(416, size.width * 0.42) }

    /// A side panel's left edge, physical: 16 inside the safe area at its side.
    private func sidePanelX(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        let gap = KozmosDimensions.primitivesLayoutSpacing200
        let safeLeft = layoutDirection == .leftToRight ? safeArea.leading : safeArea.trailing
        let safeRight = layoutDirection == .leftToRight ? safeArea.trailing : safeArea.leading
        return (panelPlacement == .start) == (layoutDirection == .leftToRight)
            ? safeLeft + gap : size.width - safeRight - gap - Self.sidePanelWidth(in: size)
    }

    /// The width the top bar and the controls are laid out in: the map beside
    /// a floating panel, or the whole shell when the panel is docked. Chrome
    /// laid out across the whole shell went under a floating panel, which is
    /// above it — a trailing-anchored control cluster vanished on an iPad, and
    /// a centred top bar lost its trailing third. React's shell lays both out
    /// in the map area beside the panel; this is that area's width.
    func chromeWidth(in size: CGSize, isRegularWidth: Bool) -> CGFloat {
        max(size.width - floatingPanelOccupancy(in: size, isRegularWidth: isRegularWidth), 0)
    }

    /// Which side of the shell the chrome keeps when a panel floats: the side
    /// the panel is not on. Logical, so it mirrors with the panel.
    private var chromeSide: Alignment {
        panelSide == .end ? .leading : .trailing
    }

    /// How far down the top bar pushes anything sharing the top edge. Zero when
    /// the slot renders nothing, so a caller passing a conditional top bar does
    /// not permanently reserve the shell's padding for an empty view.
    /// Nor does a turn in the sheet's column, which is over none of them.
    private var topBarInset: CGFloat { turnOverSheet ? 0 : barInset }

    private var barInset: CGFloat {
        guard hasTopBar, topBarHeight > 0 else { return 0 }
        return topBarHeight + KozmosDimensions.primitivesLayoutSpacing200
    }

    /// The same for the corners and the controls: beside a sheet in the middle
    /// they are beside the turn over it too.
    private func cornersBarInset(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        barIsTurn && standsBesideSheet(in: size, safeArea: safeArea) ? 0 : topBarInset
    }

    /// The bottom corners' height while their band holds them, else zero: the
    /// attribution under them costs them nothing (decision 296).
    private func visibleBottomControlsHeight(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        hasBottomControls && bottomControlsHeight <= bottomBand(in: size, safeArea: safeArea) ? bottomControlsHeight : 0
    }

    /// The band the status has: from the top chrome to 16 above the docked
    /// panel, or above the bottom edge.
    private func statusBand(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        let gap = KozmosDimensions.primitivesLayoutSpacing200
        let bottom = logoFoot(in: size, safeArea: safeArea)
        let corners = standsBesideSheet(in: size, safeArea: safeArea) ? 0 : topControlsInset(in: size, safeArea: safeArea)
        return max(0, size.height - bottom - topBarInset - safeArea.top - gap * 2 - (bottom > 0 ? 0 : safeArea.bottom)
            - corners - statusLift(in: size, safeArea: safeArea))
    }

    private func bottomBand(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        let gap = KozmosDimensions.primitivesLayoutSpacing200
        let bottom = cornersFoot(in: size, safeArea: safeArea)
        let legacy = hasControls ? controlsSize.height + gap * 2 : 0
        return max(0, size.height - bottom - cornersBarInset(in: size, safeArea: safeArea) - safeArea.top
            - (bottom > 0 ? 0 : safeArea.bottom) - legacy - gap * 2
            - topControlsInset(in: size, safeArea: safeArea))
    }

    // MARK: - Status and top corners (GAP-123)

    /// The bottom edge of the band the bottom chrome keeps, from the shell's
    /// top: 16 above the docked sheet, or above the bottom safe area.
    private func footerBottom(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        let bottom = cornersFoot(in: size, safeArea: safeArea)
        return size.height - bottom - KozmosDimensions.primitivesLayoutSpacing200 - (bottom > 0 ? 0 : safeArea.bottom)
    }

    private var hasTopControls: Bool { hasTopSlots || informationTrigger != nil }

    /// Where the top corners start, from the shell's top: 16 under the top
    /// bar, or under the top safe area with none.
    func topControlsTop(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        safeArea.top + cornersBarInset(in: size, safeArea: safeArea) + KozmosDimensions.primitivesLayoutSpacing200
    }

    /// The top corners are drawn when they fit above the sheet, the
    /// attribution under them or not (decision 296); otherwise they stay in
    /// the hierarchy and leave the screen.
    func topControlsShown(in size: CGSize, safeArea: EdgeInsets) -> Bool {
        hasTopControls && topControlsHeight > 0 &&
            topControlsTop(in: size, safeArea: safeArea) + topControlsHeight <= footerBottom(in: size, safeArea: safeArea)
    }

    /// How far down the top corners push the controls column and the band
    /// the bottom chrome has: their height and a gap, while drawn.
    private func topControlsInset(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        topControlsShown(in: size, safeArea: safeArea) ? topControlsHeight + KozmosDimensions.primitivesLayoutSpacing200 : 0
    }

    /// The status is drawn when it fits the band under the top chrome, between
    /// the bottom corners and over the attribution (decision 296); without
    /// room it is not drawn and the pill still announces.
    func statusShown(in size: CGSize, safeArea: EdgeInsets) -> Bool {
        status != nil && statusSize.height > 0 &&
            (statusBetweenCorners(in: size, safeArea: safeArea) || statusLift(in: size, safeArea: safeArea) > 0) &&
            statusSize.height <= statusBand(in: size, safeArea: safeArea)
    }

    /// How far over the corners a status stands. A small phone on its side has
    /// no middle slot beside its sheet, and room over them for what a status
    /// says of the route.
    private func statusLift(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        guard stand == .column, !statusBetweenCorners(in: size, safeArea: safeArea) else { return 0 }
        return bottomControlsHeight + KozmosDimensions.primitivesLayoutSpacing200
    }

    /// Whether the bottom corners leave the status a middle slot (GAP-338): it
    /// never goes over them, so where they leave less than 128 it is not drawn.
    /// Read from the corners' widths alone, whether or not they fit, so it
    /// settles in one pass, as React's does.
    /// With the corners beside a sheet in the middle it is over the sheet, and
    /// they are not in its row.
    func statusBetweenCorners(in size: CGSize, safeArea: EdgeInsets) -> Bool {
        guard hasBottomControls, bottomControlsHeight > 0, !standsBesideSheet(in: size, safeArea: safeArea) else { return true }
        let gap = KozmosDimensions.primitivesLayoutSpacing200
        let start = (cornerWidths[0] ?? 0) > 0 ? (cornerWidths[0] ?? 0) + gap : 0
        let end = (cornerWidths[1] ?? 0) > 0 ? (cornerWidths[1] ?? 0) + gap : 0
        let sides = clearSides(in: size, safeArea: safeArea)
        let innerWidth = max(0, size.width - sides.leading - sides.trailing - gap * 2)
        return innerWidth - max(start, end) * 2 >= 128
    }

    /// What a drawn status costs a box at `x`, `width` across the shell: its
    /// height and a gap when the box reaches it, centred on the map, and
    /// nothing when the box is clear of it, so a side panel or a controls
    /// column the status never touches keeps its height.
    private func statusCost(reaching x: CGFloat, width: CGFloat, in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        guard statusShown(in: size, safeArea: safeArea) else { return 0 }
        let gap = KozmosDimensions.primitivesLayoutSpacing200
        let sides = clearSides(in: size, safeArea: safeArea)
        let clearLeft = layoutDirection == .leftToRight ? sides.leading : sides.trailing
        let innerWidth = max(0, size.width - sides.leading - sides.trailing - gap * 2)
        let centre = clearLeft + gap + innerWidth / 2
        return abs(x + width / 2 - centre) < (width + statusSize.width) / 2 + gap
            ? statusSize.height + gap + statusLift(in: size, safeArea: safeArea) : 0
    }

    /// The controls column's physical x and width, for what a status reaches.
    private func controlsColumnSpan(in size: CGSize, safeArea: EdgeInsets) -> (x: CGFloat, width: CGFloat) {
        let gap = KozmosDimensions.primitivesLayoutSpacing200
        let sides = clearSides(in: size, safeArea: safeArea)
        let clearLeft = layoutDirection == .leftToRight ? sides.leading : sides.trailing
        let clearRight = layoutDirection == .leftToRight ? sides.trailing : sides.leading
        if controlsPlacement == .bottom {
            return (clearLeft + gap, max(0, size.width - sides.leading - sides.trailing - gap * 2))
        }
        let chromeOnLeft = (panelSide == .end) == (layoutDirection == .leftToRight)
        return chromeOnLeft
            ? (clearLeft + gap, controlsSize.width)
            : (size.width - clearRight - gap - controlsSize.width, controlsSize.width)
    }

    /// What a status costs the controls column.
    private func controlsStatusCost(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        let span = controlsColumnSpan(in: size, safeArea: safeArea)
        return statusCost(reaching: span.x, width: span.width, in: size, safeArea: safeArea)
    }

    // MARK: - Body

    public var body: some View {
        // Edge to edge, as the prototype's screen: the map runs under the
        // status bar and the home indicator and the sheet's surface reaches
        // the bottom edge, while the chrome and the sheet's content keep the
        // safe areas the outer reader saw. The detents are shares of the
        // whole height, as the prototype's are of its frame.
        GeometryReader { outer in
            shell(safeArea: box?.safeArea ?? outer.safeAreaInsets)
                // The container's safe areas only: the keyboard's region still
                // insets the shell, so the sheet rises above the keyboard and
                // a picker's rows stay reachable while a field is focused.
                .ignoresSafeArea(.container)
        }
        // Measure container insets independently of keyboard avoidance. The
        // shell's proposal already shrinks above a docked keyboard; subtracting
        // outer.safeAreaInsets.bottom again collapsed regular-width panels.
        .background {
            GeometryReader { probe in
                let safe = probe.safeAreaInsets
                Color.clear.preference(key: KozmosMapShellBoxKey.self, value: KozmosMapShellBox(safeArea: safe, size: CGSize(
                    width: probe.size.width + safe.leading + safe.trailing, height: probe.size.height + safe.top + safe.bottom)))
            }
            .ignoresSafeArea(.keyboard)
        }
        .onPreferenceChange(KozmosMapShellBoxKey.self) { box = $0 }
    }

    private func shell(safeArea: EdgeInsets) -> some View {
        GeometryReader { host in
            let regions = KozmosMapShellRegions(
                size: host.size, safeArea: safeArea, layoutDirection: layoutDirection,
                keepingOutOf: safeAreaInsets, usable: usableRegions,
                separates: hasPanel && panelPresentation == .auto, panelAtEnd: panelPlacement == .end)
            presenting(regions, box: box?.whole(host.size) ?? host.size).content(in: host, regions: regions)
        }
        .background(KozmosColors.primitivesColorsBackground100)
        .clipped()
    }

    /// Where a region stands on the screen: physical, as `host`'s frame is.
    private func space(_ region: CGRect, in host: GeometryProxy) -> KozmosMapShellSpace {
        let shell = host.frame(in: .global)
        return KozmosMapShellSpace(size: region.size, global: region.offsetBy(dx: shell.minX, dy: shell.minY))
    }

    @ViewBuilder
    private func content(in host: GeometryProxy, regions: KozmosMapShellRegions) -> some View {
        let geometry = space(regions.map, in: host)
        let safeArea = regions.mapSafeArea
        let sides = clearSides(in: geometry.size, safeArea: safeArea)
        let across = sheetAcross(in: geometry.size, safeArea: safeArea)
        let isUnmeasured = hasPanel && !isRegularWidth && contentPanelHeight == 0 && activeDetent(in: geometry.size.height) == .content
        let insets = resolvedCollisionInsets(
            in: geometry.size,
            layoutDirection: layoutDirection,
            isRegularWidth: isRegularWidth,
            safeArea: safeArea
        )
        let layout = reportedLayout(regions)

        ZStack(alignment: .topLeading) {
            ZStack(alignment: .topLeading) {
                map
                    // Where KozmosMapHeaderScrim's height starts.
                    .environment(\.kozmosMapTopInset, safeArea.top)
                    .frame(width: geometry.size.width, height: geometry.size.height)
                    .clipped()
                    .accessibilityElement(children: .contain)
                    .accessibilityLabel(mapLabel)

                if mapStatus != .ready, hasMapStatusContent {
                    mapStatusContent
                        .frame(width: geometry.size.width, height: geometry.size.height)
                        .background(KozmosColors.primitivesColorsBackground0.opacity(0.8))
                        .accessibilityAddTraits(.updatesFrequently)
                        .zIndex(2)
                }

                let chromeWidth = chromeWidth(in: geometry.size, isRegularWidth: isRegularWidth)

                if hasTopBar {
                    // 16 from either side, as every other thing over the map;
                    // left out where it draws nothing.
                    let gap = topBarHeight > 0 ? KozmosDimensions.primitivesLayoutSpacing200 : 0
                    let column = turnOverSheet ? across : nil
                    let covered = turnCovered(in: geometry.size, safeArea: safeArea)
                    let room = turnRoom(in: geometry.size, safeArea: safeArea)
                    topBar
                        .onPreferenceChange(KozmosMapShellTurnKey.self) { barIsTurn = $0 }
                        .transformPreference(KozmosMapShellTurnKey.self) { $0 = false }
                        .frame(maxWidth: barIsTurn && stand == .centre ? KozmosMapSheetStand.phoneWidth : 672)
                        .frame(width: column?.width ?? max(0, chromeWidth - sides.leading - sides.trailing - gap * 2), alignment: .center)
                        // Measured before the padding, so a slot that renders
                        // nothing measures nothing.
                        .background(
                            GeometryReader { proxy in
                                Color.clear.preference(
                                    key: KozmosMapShellTopBarHeightKey.self,
                                    value: proxy.size.height
                                )
                            }
                        )
                        .modifier(KozmosMapShellTurnRoom(
                            room: column != nil && hasPanel && !isDragged && !covered && topBarHeight > room + 0.5 ? room : nil))
                        // It goes once the sheet has slid over it, and is back
                        // before the sheet has gone down.
                        .opacity(covered ? 0 : 1)
                        .animation(covered ? .linear(duration: 0.01).delay(KozmosMotion.semanticsMotionDurationStandard) : nil, value: covered)
                        .allowsHitTesting(!covered)
                        .padding(.top, topBarHeight > 0 ? KozmosDimensions.primitivesLayoutSpacing200 + safeArea.top : 0)
                        .padding(.leading, column?.start ?? sides.leading + gap)
                        .padding(.trailing, column == nil ? sides.trailing + gap : 0)
                        .frame(width: geometry.size.width, alignment: column == nil ? chromeSide : .leading)
                        .zIndex(3)
                }

                if hasTopControls {
                    // Beside the turn's column with no sheet in it too: the
                    // foot is then theirs, and the top is not.
                    topControlsView(in: geometry, chromeWidth: chromeWidth, safeArea: safeArea,
                                    sides: clearSides(in: geometry.size, safeArea: safeArea, ofAnEmptyColumn: turnOverSheet))
                }

                if hasControls {
                    let gap = KozmosDimensions.primitivesLayoutSpacing200
                    let bottom = cornersFoot(in: geometry.size, safeArea: safeArea)
                    let bar = cornersBarInset(in: geometry.size, safeArea: safeArea)
                    let onSheet = hasPanel && !isRegularWidth && stand != .column && !standsBesideSheet(in: geometry.size, safeArea: safeArea)
                    let cornerHeight = visibleBottomControlsHeight(in: geometry.size, safeArea: safeArea)
                    let topCorners = topControlsInset(in: geometry.size, safeArea: safeArea)
                    let statusCost = controlsStatusCost(in: geometry.size, safeArea: safeArea)
                    let controlBand = max(0, geometry.size.height - bottom - statusCost
                        - bar - topCorners - safeArea.top - (bottom > 0 ? 0 : safeArea.bottom) - gap * 2
                        - (controlsPlacement == .bottom && cornerHeight > 0 ? cornerHeight + gap : 0))
                    // A column too tall for its band is not drawn, with an
                    // attribution or without: it ran past the 16 at the map's
                    // edge, and over what stands there (GAP-548).
                    let controlsFit = controlsMeasure.fits(in: controlBand)
                    controls
                        .accessibilityElement(children: .contain)
                        .accessibilityLabel(controlsLabel)
                        .background(
                            GeometryReader { proxy in
                                Color.clear.preference(
                                    key: KozmosMapShellControlsSizeKey.self,
                                    value: KozmosMapShellControlsMeasure(size: proxy.size, room: controlBand)
                                )
                            }
                        )
                        .opacity(controlsFit ? 1 : 0)
                        .allowsHitTesting(controlsFit)
                        .accessibilityHidden(!controlsFit)
                        .padding(KozmosDimensions.primitivesLayoutSpacing200)
                        // The top bar shares this edge, so the controls clear
                        // whatever it occupies rather than sitting under it;
                        // the status bar likewise.
                        // Under the top corners too, 16 below them (GAP-123).
                        .padding(.top, bar + topCorners + safeArea.top)
                        .padding(.leading, sides.leading)
                        .padding(.trailing, sides.trailing)
                        .padding(.bottom, onSheet ? 0 : safeArea.bottom)
                        // Bounded by the band left above the panel rather than
                        // the whole shell. Controls that overflowed used to
                        // disappear behind the panel with no way for the caller
                        // to know; the slot is proposed the space it really
                        // has, so a `ViewThatFits` in it can adapt.
                        .frame(
                            width: chromeWidth,
                            height: max(
                                geometry.size.height - bottom - statusCost
                                    - (controlsPlacement == .bottom ? visibleBottomControlsHeight(in: geometry.size, safeArea: safeArea) + (visibleBottomControlsHeight(in: geometry.size, safeArea: safeArea) > 0 ? KozmosDimensions.primitivesLayoutSpacing200 : 0) : 0),
                                0
                            ),
                            alignment: controlsAlignment
                        )
                        .frame(width: geometry.size.width, alignment: chromeSide)
                        .zIndex(3)
                }

                if hasBottomControls {
                    let gap = KozmosDimensions.primitivesLayoutSpacing200
                    let bottom = cornersFoot(in: geometry.size, safeArea: safeArea)
                    let band = bottomBand(in: geometry.size, safeArea: safeArea)
                    let shellFrame = geometry.global
                    let chromeOnLeft = (panelSide == .end) == (layoutDirection == .leftToRight)
                    let safeLeft = layoutDirection == .leftToRight ? sides.leading : sides.trailing
                    let popupBounds = CGRect(
                        x: shellFrame.minX + (chromeOnLeft ? 0 : geometry.size.width - chromeWidth) + safeLeft + gap,
                        y: shellFrame.maxY - bottom - gap - (bottom > 0 ? 0 : safeArea.bottom) - band,
                        width: max(0, chromeWidth - sides.leading - sides.trailing - gap * 2), height: band)
                    let belowPanelTop = shellFrame.minY + safeArea.top + gap * 2 + sidePanelHeight
                    let belowPanelBounds = CGRect(
                        x: shellFrame.minX + safeLeft + gap, y: belowPanelTop,
                        width: max(0, geometry.size.width - safeArea.leading - safeArea.trailing - gap * 2),
                        height: max(0, shellFrame.maxY - safeArea.bottom - gap - belowPanelTop))
                    let cornersShown = bottomControlsHeight <= band && band > 0
                    let popupFitsBelowPanel = !isSeparated && belowPanelBounds.height >= bottomControlsHeight + gap * 10
                    KozmosBottomControlsLayout {
                        // A stack per corner, as Compose has a Box: the layout
                        // tells the corners apart by place, and a corner with
                        // nothing in it (`EmptyView`, an `if` that is false) is
                        // no subview on its own. A stack is one whatever it
                        // holds, and measures nothing when it holds nothing.
                        ZStack {
                            controlsBottomStart
                                .environment(\.kozmosMapPopupRegion, KozmosMapPopupRegion(
                                    bounds: hasPanel && isRegularWidth && panelPlacement == .start && popupFitsBelowPanel ? belowPanelBounds : popupBounds,
                                    available: cornersShown))
                                .background(GeometryReader { p in Color.clear.preference(key: KozmosBottomCornerWidthsKey.self, value: [0: p.size.width]) })
                        }
                        ZStack {
                            controlsBottomEnd
                                .environment(\.kozmosMapPopupRegion, KozmosMapPopupRegion(
                                    bounds: hasPanel && isRegularWidth && panelPlacement == .end && popupFitsBelowPanel ? belowPanelBounds : popupBounds,
                                    available: cornersShown))
                                .background(GeometryReader { p in Color.clear.preference(key: KozmosBottomCornerWidthsKey.self, value: [1: p.size.width]) })
                        }
                    }
                    .frame(width: max(0, geometry.size.width - sides.leading - sides.trailing - gap * 2))
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityElement(children: .contain)
                    .accessibilityLabel(bottomControlsLabel)
                    .environment(\.kozmosMapPopupRegion, KozmosMapPopupRegion(bounds: popupBounds, available: cornersShown))
                    .background(GeometryReader { proxy in
                        Color.clear.preference(key: KozmosBottomControlsHeightKey.self, value: proxy.size.height)
                    })
                    .opacity(cornersShown ? 1 : 0)
                    .allowsHitTesting(cornersShown)
                    .accessibilityHidden(!cornersShown)
                    .padding(.horizontal, gap)
                    .padding(.leading, sides.leading)
                    .padding(.trailing, sides.trailing)
                    .padding(.bottom, bottom + gap + (bottom > 0 ? 0 : safeArea.bottom))
                    .frame(width: geometry.size.width, height: geometry.size.height, alignment: .bottom)
                    .zIndex(3)
                }

                if let attribution {
                    let gap = KozmosDimensions.primitivesLayoutSpacing200
                    let bottom = logoFoot(in: geometry.size, safeArea: safeArea)
                    let sides = clearSides(in: geometry.size, safeArea: safeArea, ofAnEmptyColumn: true)
                    let innerWidth = max(0, geometry.size.width - sides.leading - sides.trailing - gap * 2)
                    // It keeps its place whatever is drawn over it (decision
                    // 296): centred on the map, with its whole width. It gives
                    // way for one cause, a map too short for its full height,
                    // which the sheet's largest detent leaves clear. Beside a
                    // side panel, and with no brand drawn, the brand goes
                    // first and the credits keep their height, never clipped
                    // (decision 58); in the bottom-sheet layout, a phone's, the
                    // logo never gives way to the credits, and the whole
                    // attribution gives way while its brand shows (decision
                    // 246). The attribution is told which layout it is in.
                    // Once given way it comes back with a point to spare, so a
                    // height that settles a pixel apart cannot flip it.
                    let compact = attributionFullHeight + (attributionCompact ? 1 : 0)
                        > attributionCap(in: geometry.size, safeArea: safeArea)
                    let bottomSheet = !isRegularWidth || screen == .phone
                    ZStack(alignment: .bottom) {
                        // Given way, the whole attribution is still measured:
                        // an unseen, unreachable copy, laid out at the width it
                        // would be drawn, so the shell knows when it fits
                        // again. It hangs from a holder that is always there,
                        // not from the attribution: one that has given way
                        // whole (a logo alone, or on a phone the logo with its
                        // credits, decision 246) draws nothing, and nothing
                        // carries no background and sees no change.
                        Color.clear
                            .frame(maxWidth: .infinity)
                            .frame(height: 0)
                            .background(alignment: .bottom) {
                                if attributionCompact {
                                    attribution
                                        .environment(\.kozmosMapAttributionCompact, false)
                                        .environment(\.kozmosMapShellBottomSheet, bottomSheet)
                                        .frame(maxWidth: .infinity)
                                        .fixedSize(horizontal: false, vertical: true)
                                        .background(GeometryReader { proxy in
                                            Color.clear.preference(key: KozmosAttributionFullHeightKey.self, value: proxy.size.height)
                                        })
                                        .hidden()
                                        .accessibilityHidden(true)
                                }
                            }
                        attribution
                            .environment(\.kozmosMapAttributionCompact, attributionCompact)
                            .environment(\.kozmosMapShellBottomSheet, bottomSheet)
                            .frame(maxWidth: .infinity)
                            .fixedSize(horizontal: false, vertical: true)
                            .background(GeometryReader { proxy in
                                Color.clear.preference(key: KozmosAttributionHeightKey.self, value: proxy.size.height)
                            })
                    }
                    .onAppear { attributionCompact = compact }
                    .onChange(of: compact) { attributionCompact = $0 }
                    .frame(width: innerWidth)
                    .padding(.horizontal, gap)
                    .padding(.leading, sides.leading)
                    .padding(.trailing, sides.trailing)
                    .padding(.bottom, bottom + gap + (bottom > 0 ? 0 : safeArea.bottom))
                    .frame(width: geometry.size.width, height: geometry.size.height, alignment: .bottom)
                    // Over the map and what stands in for it while it loads,
                    // and under every control and the status, which are at 3.
                    .zIndex(2)
                }
                if let status {
                    statusView(status, in: geometry, safeArea: safeArea, sides: sides)
                }
                if showsGrabber {
                    grabberReach(in: geometry, safeArea: safeArea, across: across)
                }
            }
            .modifier(KozmosMapShellPlace(region: regions.map, size: host.size))
            if hasPanel {
                // A sheet that is not as wide as the map keeps clear of the
                // device's sides by where it stands.
                let inMiddle = regions.panel == nil && !isRegularWidth && stand != .edge
                let own = regions.panel ?? (inMiddle ? sheetRegion(of: regions.map, safeArea: safeArea) : regions.map)
                panelContainer(in: space(own, in: host), safeArea: regions.panel != nil ? regions.panelSafeArea
                    : inMiddle ? EdgeInsets(top: safeArea.top, leading: 0, bottom: safeArea.bottom, trailing: 0) : safeArea)
                    // What the panel hosts, its header and its content,
                    // sits on its surface: the one surface (decision 43).
                    .environment(\.kozmosPanelSurface, panelSurface)
                    .modifier(KozmosMapShellPlace(region: own, size: host.size))
                    .zIndex(4)
            }
        }
        .frame(width: host.size.width, height: host.size.height)
        // With no region left the shell draws nothing, and keeps what it holds.
        // What is clear VoiceOver leaves out too. No `accessibilityHidden`: a
        // false one here would bring back the controls hidden inside.
        .opacity(regions.isEmpty ? 0 : 1)
        .allowsHitTesting(!regions.isEmpty)
        .onPreferenceChange(KozmosMapShellTopBarHeightKey.self) { topBarHeight = $0 }
        .onPreferenceChange(KozmosMapShellControlsSizeKey.self) { controlsMeasure = $0 }
        .onPreferenceChange(KozmosBottomControlsHeightKey.self) { bottomControlsHeight = $0 }
        .onPreferenceChange(KozmosBottomCornerWidthsKey.self) { cornerWidths = $0 }
        .onPreferenceChange(KozmosTopControlsHeightKey.self) { topControlsHeight = $0 }
        .onPreferenceChange(KozmosTopCornerWidthsKey.self) { topCornerWidths = $0 }
        .onPreferenceChange(KozmosMapShellStatusSizeKey.self) { statusSize = $0 }
        .onPreferenceChange(KozmosSidePanelHeightKey.self) { sidePanelHeight = $0 }
        .onPreferenceChange(KozmosAttributionHeightKey.self) {
            attributionHeight = $0
            if !attributionCompact { attributionFullHeight = $0 }
        }
        .onPreferenceChange(KozmosAttributionFullHeightKey.self) {
            if attributionCompact, $0 > 0 { attributionFullHeight = $0 }
        }
        .onPreferenceChange(KozmosMapShellContentPanelHeightKey.self) {
            // What the sheet was measured at stands while it is put away or
            // dragged, when nothing measures it: a finger on a sheet as tall as
            // its content found it at medium, and it jumped there.
            if $0 > 0 { contentPanelHeight = $0 }
        }
        // Both are measured in the sheet they set the height of, whose place is
        // rounded to a pixel, so a change within one is the sheet's own move.
        .onPreferenceChange(KozmosMapShellPeekBottomKey.self) {
            if abs($0 - peekAnchorBottom) > 0.5 { peekAnchorBottom = $0 }
        }
        .onPreferenceChange(KozmosMapShellPanelHeaderBottomKey.self) {
            if abs($0 - panelHeaderBottom) > 0.5 { panelHeaderBottom = $0 }
        }
        .onPreferenceChange(KozmosPanelScrollOffsetKey.self) { panelScrollOffset = $0 }
        .onAppear {
            // A sheet fitted to its content has no height before it is laid
            // out. The camera is told that one, not a guess before it.
            guard isUnmeasured else { onCollisionInsetsChange?(insets); return }
            DispatchQueue.main.async { if contentPanelHeight == 0 { onCollisionInsetsChange?(insets) } }
        }
        .onChange(of: insets) { onCollisionInsetsChange?($0) }
        .onAppear { report(layout, in: host.size) }
        .onChange(of: layout) { report($0, in: host.size) }
    }

    /// Where the map and the panel stand, for `onLayoutChange`.
    private func reportedLayout(_ regions: KozmosMapShellRegions) -> KozmosAdaptiveMapLayout {
        let map = regions.map, safeArea = regions.mapSafeArea
        let gap = KozmosDimensions.primitivesLayoutSpacing200
        var panel: CGRect?
        if regions.isEmpty || !hasPanel {
            panel = nil
        } else if let own = regions.panel {
            panel = own
        } else if isRegularWidth {
            panel = CGRect(x: map.minX + sidePanelX(in: map.size, safeArea: safeArea), y: map.minY + safeArea.top + gap,
                           width: Self.sidePanelWidth(in: map.size), height: sidePanelHeight)
        } else {
            let height = drawnSheetHeight(in: map.size, safeArea: safeArea)
            let own = sheetRegion(of: map, safeArea: safeArea)
            panel = CGRect(x: own.minX, y: own.maxY - height, width: own.width, height: height)
        }
        return KozmosAdaptiveMapLayout(
            mapBounds: map, panelBounds: panel.flatMap { $0.width > 0 && $0.height > 0 ? $0 : nil },
            presentation: presentation ?? .bottom, screen: screen)
    }

    private func report(_ layout: KozmosAdaptiveMapLayout, in size: CGSize) {
        guard let onLayoutChange, size.width > 0, size.height > 0 else { return }
        layoutReport.tell(layout, to: onLayoutChange)
    }

    // MARK: - Top corners and status (GAP-123)

    /// The logical top corners, 16 under the top bar, in the map beside a
    /// side panel: one row, or the start above the end, in one container.
    @ViewBuilder
    private func topControlsView(in geometry: KozmosMapShellSpace, chromeWidth: CGFloat, safeArea: EdgeInsets, sides: EdgeInsets) -> some View {
        let gap = KozmosDimensions.primitivesLayoutSpacing200
        let shown = topControlsShown(in: geometry.size, safeArea: safeArea)
        KozmosBottomControlsLayout(alignsTop: true) {
            // A stack per corner, as the bottom corners have: an empty corner
            // is otherwise no subview at all.
            ZStack { controlsTopStart }.modifier(KozmosTopCornerWidth(corner: 0))
            ZStack {
                if let informationTrigger {
                    VStack(alignment: .trailing, spacing: gap) {
                        controlsTopEnd
                        informationTrigger
                    }
                } else {
                    controlsTopEnd
                }
            }
            .modifier(KozmosTopCornerWidth(corner: 1))
        }
        .frame(width: max(0, chromeWidth - sides.leading - sides.trailing - gap * 2))
        .fixedSize(horizontal: false, vertical: true)
        .background(GeometryReader { proxy in
            Color.clear.preference(key: KozmosTopControlsHeightKey.self, value: proxy.size.height)
        })
        .accessibilityElement(children: .contain)
        .accessibilityLabel(topControlsLabel)
        .opacity(shown ? 1 : 0)
        .allowsHitTesting(shown)
        .accessibilityHidden(!shown)
        .padding(.horizontal, gap)
        .padding(.leading, sides.leading)
        .padding(.trailing, sides.trailing)
        .padding(.top, topControlsTop(in: geometry.size, safeArea: safeArea))
        .frame(width: geometry.size.width, height: geometry.size.height,
               alignment: chromeSide == .leading ? .topLeading : .topTrailing)
        .zIndex(3)
    }

    /// The status, level with the bottom corners, in the credits' slot and
    /// centred on the map, never over the corners (GAP-338): with no middle
    /// slot it is not drawn, and keeps the map's width so it still lays out.
    @ViewBuilder
    private func statusView(_ status: AnyView, in geometry: KozmosMapShellSpace, safeArea: EdgeInsets, sides: EdgeInsets) -> some View {
        let gap = KozmosDimensions.primitivesLayoutSpacing200
        let size = geometry.size
        let bottom = logoFoot(in: size, safeArea: safeArea)
        let corners = visibleBottomControlsHeight(in: size, safeArea: safeArea)
        let start = corners > 0 && (cornerWidths[0] ?? 0) > 0 ? (cornerWidths[0] ?? 0) + gap : 0
        let end = corners > 0 && (cornerWidths[1] ?? 0) > 0 ? (cornerWidths[1] ?? 0) + gap : 0
        let innerWidth = max(0, size.width - sides.leading - sides.trailing - gap * 2)
        let between = statusBetweenCorners(in: size, safeArea: safeArea) && !standsBesideSheet(in: size, safeArea: safeArea)
        let reserve = between ? max(start, end) : 0
        let shown = statusShown(in: size, safeArea: safeArea)
        status
            .fixedSize(horizontal: false, vertical: true)
            .background(GeometryReader { proxy in
                Color.clear.preference(key: KozmosMapShellStatusSizeKey.self, value: proxy.size)
            })
            // All of what it draws keeps its presses, over a credit's link and
            // the map: SwiftUI lets one through the pill's surface, beside its
            // words, to whatever has a gesture under it. This one never fires,
            // and the row beside the status is no part of it.
            .gesture(DragGesture(minimumDistance: .infinity))
            .frame(width: max(0, innerWidth - reserve * 2))
            // Not drawn without room or without a middle slot, and still in
            // VoiceOver's tree, as the web's clipped status is: masked out,
            // not made transparent, since SwiftUI drops a view at opacity 0
            // from the tree. The mask reaches far past a status that is drawn,
            // so it never cuts its shadow.
            .mask { (shown ? Color.black : Color.clear).padding(-size.height) }
            .allowsHitTesting(shown)
            .padding(.horizontal, reserve)
            .padding(.horizontal, gap)
            .padding(.leading, sides.leading)
            .padding(.trailing, sides.trailing)
            .padding(.bottom, bottom + gap + statusLift(in: size, safeArea: safeArea) + (bottom > 0 ? 0 : safeArea.bottom))
            .frame(width: size.width, height: size.height, alignment: .bottom)
            .zIndex(3)
    }

    // MARK: - Panel

    @ViewBuilder
    private func panelContainer(in geometry: KozmosMapShellSpace, safeArea: EdgeInsets) -> some View {
        // In a region of its own it is still the sheet's view, so a screen that
        // bends keeps what the panel holds.
        if isRegularWidth && !isSeparated {
            let gap = KozmosDimensions.primitivesLayoutSpacing200
            let corners = visibleBottomControlsHeight(in: geometry.size, safeArea: safeArea)
            let credits = visibleAttributionHeight
            // The panel ends above the attribution, and above a status only
            // where the status reaches it: a panel clear of it keeps its
            // height (GAP-123).
            let panelWidth = Self.sidePanelWidth(in: geometry.size)
            let statusCost = statusCost(reaching: sidePanelX(in: geometry.size, safeArea: safeArea), width: panelWidth, in: geometry.size, safeArea: safeArea)
            let cap = max(0, geometry.size.height - safeArea.top - safeArea.bottom - gap * 2
                - max(corners > 0 ? corners + gap : 0, credits > 0 ? credits + gap : 0, statusCost))
            KozmosCappedHeightLayout(cap: cap) {
                VStack(spacing: 0) {
                    if let panelHeader {
                        panelHeader.fixedSize(horizontal: false, vertical: true)
                            .padding(.vertical, Self.panelContentSpacing)
                    }
                    // 16 below the content, as above it: an inset, so a
                    // `KozmosPanelScrollView` runs to the panel's edge while
                    // it scrolls and its last row stops 16 above it.
                    hostedPanel
                        .modifier(KozmosPanelBottomInset(height: contentBottom))
                }
            }
            .environment(\.kozmosPanelFitsContent, true)
            .frame(width: panelWidth, alignment: .top)
            .background(GeometryReader { p in
                Color.clear.preference(key: KozmosSidePanelHeightKey.self, value: p.size.height)
            })
            .modifier(KozmosShellPanelSurface(
                shape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusPanel, style: .continuous),
                style: panelSurface
            ))
            .padding(gap)
            .padding(safeArea)
            .frame(
                width: geometry.size.width,
                height: geometry.size.height,
                alignment: panelPlacement == .end ? .topTrailing : .topLeading
            )
            .accessibilityElement(children: .contain)
            .accessibilityLabel(panelLabel)
        } else {
            // A tablet's sheet put away is still no taller than its content, so
            // it is laid out by it, with less to be as tall as.
            let putAway = hugsContent && activeDetent(in: geometry.size.height) == .collapsed
            let fitted = (putAway || activeDetent(in: geometry.size.height) == .content) && dragTranslation == 0
            let tallest = putAway && !holdsLittle ? putAwayHeight(in: geometry.size.height) : KozmosMapPanelDetent.large.height(in: geometry.size.height)
            // A region of its own it fills, from edge to edge as a sheet's
            // surface goes, and what it holds keeps the device's safe areas.
            let whole = isSeparated ? geometry.size.height : nil
            let top = isSeparated ? safeArea.top : 0
            let scrolls = panelScrollEnabled(in: geometry.size.height, docked: !isSeparated, safeArea: safeArea)
            let cap = whole ?? min(tallest, maximumPanelHeight(in: geometry.size, safeArea: safeArea))
            // One view to all that is put on it, whichever of the two it draws: a
            // group gives each its own, and the drag's pan went with the first.
            ZStack(alignment: .top) {
                if fitted {
                    // Fitted to its content in one layout pass: the layout
                    // proposes the large height and takes what the content
                    // needs. The measured height feeds the detent maths — the
                    // insets, the snapping — a frame later.
                    KozmosCappedHeightLayout(cap: cap) {
                        VStack(spacing: 0) {
                            if showsGrabber {
                                grabber(in: geometry.size.height)
                                    .zIndex(1)
                            }
                            sheetHeader(safeArea: safeArea)
                            hostedPanel
                                // A scrolling part takes what it holds, as in
                                // the side panel, not all the room there is.
                                .environment(\.kozmosPanelFitsContent, !isSeparated)
                                .environment(\.kozmosPanelScrollEnabled, scrolls)
                                // Fitted content never scrolls, so the safe
                                // areas are plain padding here: a safe-area
                                // inset would take the whole proposal and the
                                // sheet would stop fitting. The content ends
                                // 16 above the bottom safe area (GAP-085).
                                .padding(.bottom, safeArea.bottom + contentBottom)
                                .padding(.leading, safeArea.leading)
                                .padding(.trailing, safeArea.trailing)
                                .frame(maxWidth: .infinity, alignment: .top)
                        }
                        .padding(.top, top)
                    }
                    .frame(width: geometry.size.width, height: whole, alignment: .top)
                    .background(
                        GeometryReader { proxy in
                            // As tall as it may be when put away, it does
                            // not say how tall the content is.
                            Color.clear.preference(key: KozmosMapShellContentPanelHeightKey.self,
                                                   value: isSeparated || putAway && !holdsLittle && proxy.size.height >= cap - 0.5 ? 0 : proxy.size.height)
                        }
                    )
                } else {
                    VStack(spacing: 0) {
                        if showsGrabber {
                            grabber(in: geometry.size.height)
                                .zIndex(1)
                        }
                        sheetHeader(safeArea: safeArea)

                        hostedPanel
                            .environment(\.kozmosPanelScrollEnabled, scrolls)
                            .modifier(KozmosSheetSafeArea(safeArea: safeArea, contentBottom: contentBottom))
                            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
                    }
                    .padding(.top, top)
                    // An explicit height rather than a cap: the panel is laid
                    // out at whatever the detent gives it, so a footer stays on
                    // the sheet's bottom edge at every detent instead of
                    // falling off the screen.
                    .frame(
                        width: geometry.size.width,
                        height: whole ?? min(livePanelHeight(in: geometry.size.height), maximumPanelHeight(in: geometry.size, safeArea: safeArea)),
                        alignment: .top
                    )
                    // A detent the host sets — the field's focus opening the
                    // sheet — moves on the standard motion like a snap does.
                    // Keyed on the detent, not its height: a measurement
                    // refining the same detent (an anchor, a content height)
                    // lands at once, so the render tests and the peek see the
                    // settled height in their first frame.
                    .animation(KozmosMotion.standard, value: activeDetent(in: geometry.size.height))
                }
            }
            // The peek anchor, resolved where the sheet's top is zero: its
            // bottom edge becomes the collapsed detent (`anchoredCollapsedHeight`).
            // An anchor in the panel header outranks one in the content, as
            // React's `measurePeekBottom` has it. The header's own bottom edge
            // is not an anchor: it sets the least the collapsed detent may be
            // (`headerCollapsedHeight`) and where a drag is the header's.
            .overlayPreferenceValue(KozmosMapShellPeekAnchorKey.self) { anchors in
                GeometryReader { proxy in
                    let header = anchors.headerBounds.map { proxy[$0] }
                    Color.clear
                        .preference(
                            key: KozmosMapShellPeekBottomKey.self,
                            value: (anchors.header ?? anchors.content).map { proxy[$0].maxY } ?? 0
                        )
                        // A header that draws nothing — a builder whose `if`
                        // came out false — is no header.
                        .preference(
                            key: KozmosMapShellPanelHeaderBottomKey.self,
                            value: header.map { $0.height > 0 ? $0.maxY : 0 } ?? 0
                        )
                }
                .allowsHitTesting(false)
            }
            .modifier(KozmosShellPanelSurface(
                shape: KozmosPanelShape(radius: KozmosDimensions.semanticsRadiusPanel, roundsBottom: isSeparated),
                style: panelSurface
            ))
            // The whole sheet drags, not only its handle: the prototype's
            // rule, with the content's scroll handed off by `KozmosPanelDragKind`.
            // On iOS a UIKit pan recogniser, which can fail for a drag the
            // content keeps and cancel the touches of a tile the sheet's drag
            // started on; elsewhere SwiftUI's drag, simultaneous with the
            // content's own gestures.
            .background(bodyDragCatcher(in: geometry))
            .simultaneousGesture(bodyDragGesture(in: geometry), including: Self.usesUIKitPan ? .subviews : .all)
            .frame(
                width: geometry.size.width,
                height: geometry.size.height,
                alignment: .bottom
            )
            .accessibilityElement(children: .contain)
            .accessibilityLabel(panelLabel)
        }
    }

    #if canImport(UIKit)
    private static var usesUIKitPan: Bool { true }

    @ViewBuilder private func bodyDragCatcher(in geometry: KozmosMapShellSpace) -> some View {
        let shellHeight = geometry.size.height
        KozmosSheetPanCatcher(
            inner: innerScrolls,
            reach: showsGrabber ? CGSize(width: KozmosPanelCorner.target, height: KozmosPanelCorner.over) : .zero,
            shouldBegin: { start, translation in
                let kind = sheetDragKind(startingAt: start.y, fromMiddle: start.x - geometry.size.width / 2,
                                         translation: translation, in: shellHeight,
                                         scrolled: innerScrolls.offset(at: start))
                guard kind != .content, !isSeparated else { return false }
                bodyDrag = .sheet
                return true
            },
            changed: { translation in
                dragTranslation = translation
            },
            ended: { translation, velocity in
                bodyDrag = nil
                withAnimation(KozmosMotion.standard) {
                    dragTranslation = 0
                    let target = KozmosSheetStops<KozmosMapPanelDetent>.landing(
                        from: settledPanelHeight(in: shellHeight), translation: translation, velocity: velocity)
                    if let nearest = nearestDetent(to: target, in: shellHeight) {
                        setDetent(nearest)
                    }
                }
            }
        )
    }
    #else
    private static var usesUIKitPan: Bool { false }

    @ViewBuilder private func bodyDragCatcher(in geometry: KozmosMapShellSpace) -> some View { EmptyView() }
    #endif

    /// What a drag that starts `startY` points below the sheet's top does:
    /// the prototype's rule, with the handle's row and the panel header
    /// placed. The header does not scroll, so a drag that starts on it is the
    /// sheet's whatever the content under it has scrolled — at the largest
    /// detent a scrolled list used to claim it (row 73) — while a sideways one
    /// stays with the header, for a row of chips that scrolls. `scrolled` is
    /// how far what scrolls inside the content, under the start, has: an open
    /// result group is scrolled back before the sheet is pulled, though the
    /// list around it is at its top (decision 293). `fromMiddle` is how far from
    /// the sheet's middle it starts: the grip has its own 44 there, 4 deeper
    /// than its row, and the rest of the row while no button stands in it.
    func sheetDragKind(startingAt startY: CGFloat, fromMiddle: CGFloat = .infinity, translation: CGSize, in shellHeight: CGFloat,
                       scrolled: CGFloat = 0) -> KozmosPanelDragKind {
        let onGrip = abs(fromMiddle) <= KozmosPanelCorner.target / 2
        return KozmosPanelDragKind.decide(
            startsInHandle: showsGrabber && (onGrip ? startY < Self.grabberRowHeight + KozmosPanelCorner.under
                                                : !gripHasCompany && startY < Self.grabberRowHeight),
            translation: translation,
            atLargestDetent: isAtLargestDetent(in: shellHeight),
            scrollOffset: startY < panelHeaderBottom ? 0 : max(panelScrollOffset, scrolled)
        )
    }

    /// A drag anywhere on the sheet. What it does is decided at its first move
    /// and held until the finger lifts: the handle's own gesture keeps a drag
    /// that starts on the handle; a sideways move, or a scroll at the largest
    /// detent, is the content's; anything else moves the sheet and snaps it,
    /// as the handle's drag does.
    private func bodyDragGesture(in geometry: KozmosMapShellSpace) -> some Gesture {
        let shellHeight = geometry.size.height
        // The sheet's top when the drag begins, in the global space the
        // translation is measured in — the settled height, not the live one,
        // because the live one moves with the drag it is deciding about.
        let sheetTop = geometry.global.minY + shellHeight - settledPanelHeight(in: shellHeight)
        return DragGesture(minimumDistance: kozmosMapPanelTapSlop, coordinateSpace: .global)
            .onChanged { value in
                guard !isSeparated else { return }
                if bodyDrag == nil {
                    bodyDrag = sheetDragKind(
                        startingAt: value.startLocation.y - sheetTop,
                        fromMiddle: value.startLocation.x - geometry.global.midX,
                        translation: value.translation,
                        in: shellHeight
                    )
                }
                guard bodyDrag == .sheet else { return }
                dragTranslation = value.translation.height
            }
            .onEnded { value in
                let kind = bodyDrag
                bodyDrag = nil
                guard kind == .sheet else { return }
                withAnimation(KozmosMotion.standard) {
                    dragTranslation = 0
                    let target = settledPanelHeight(in: shellHeight) - value.predictedEndTranslation.height
                    if let nearest = nearestDetent(to: target, in: shellHeight) {
                        setDetent(nearest)
                    }
                }
            }
    }

    /// The panel header in the docked sheet: under the handle, above the
    /// panel, and outside whatever the panel scrolls. It keeps its own height
    /// at every detent — a short sheet clips it rather than squashing it —
    /// and the side safe areas, as the panel does. Its box, and a peek anchor
    /// marked in it, are handed up as the header's. Under the grabber it
    /// starts the grabber's clearance below the grabber's row
    /// (`panelHeaderTop`); the clearance lies outside the box it hands up,
    /// so a header that draws nothing is still no header to the detents, and
    /// the box's bottom edge is measured where the clearance puts it.
    @ViewBuilder
    private func sheetHeader(safeArea: EdgeInsets) -> some View {
        if let panelHeader {
            panelHeader
                .onPreferenceChange(KozmosPanelCornerPartKey.self) { headerHoldsCornerPart = $0 }
                .transformPreference(KozmosPanelCornerPartKey.self) { $0 = false }
                .environment(\.kozmosPanelCorner, headerCorner)
                .environment(\.kozmosPanelInsetTop, headerCorner == nil ? 0 : Self.panelContentSpacing)
                .padding(.leading, safeArea.leading)
                .padding(.trailing, safeArea.trailing)
                .frame(maxWidth: .infinity)
                .fixedSize(horizontal: false, vertical: true)
                .transformAnchorPreference(key: KozmosMapShellPeekAnchorKey.self, value: .bounds) { anchors, bounds in
                    anchors = KozmosPanelPeekAnchors(header: anchors.content, headerBounds: bounds)
                }
                .padding(.bottom, Self.panelContentSpacing)
                .padding(.top, panelHeaderTop(isRegularWidth: isRegularWidth))
        }
    }

    private func grabber(in shellHeight: CGFloat) -> some View {
        let detent = activeDetent(in: shellHeight)

        return Capsule()
            // A background-scale grey: the handle is a passive affordance, and
            // a foreground grey reads as content.
            .fill(KozmosColors.primitivesColorsBackground300)
            .frame(width: KozmosDimensions.primitivesLayoutSizing500, height: 4)
            .padding(.top, KozmosDimensions.primitivesLayoutSpacing75)
            .frame(maxWidth: .infinity)
            .frame(height: Self.grabberRowHeight, alignment: .top)
            // The whole row is the target, and 4 under it on the 44 in its
            // middle: a 5pt capsule is not a hit area. With a button beside it
            // in the row, only the 44 is (decision 316).
            .contentShape(KozmosGrabberTarget(wholeRow: !gripHasCompany))
            .gesture(grabberGesture(in: shellHeight))
            .accessibilityElement()
            .accessibilityLabel(panelHandleLabel)
            .accessibilityValue(panelDetentLabel?(detent) ?? detent.accessibilityDescription)
            .accessibilityHint(panelHandleHint)
            .accessibilityAdjustableAction { direction in
                let step = direction == .increment ? 1 : -1
                withAnimation(KozmosMotion.standard) {
                    setDetent(steppedDetent(from: detent, by: step, in: shellHeight))
                }
            }
    }

    /// The sheet as it stands: under a finger, or fitted to what it holds.
    private func drawnSheetHeight(in size: CGSize, safeArea: EdgeInsets) -> CGFloat {
        let sheet = activeDetent(in: size.height) == .content && dragTranslation == 0 && contentPanelHeight > 0
            ? contentPanelHeight : livePanelHeight(in: size.height)
        return min(sheet, maximumPanelHeight(in: size, safeArea: safeArea))
    }

    /// The rest of the grabber's target, the 24 over the sheet's edge, as every
    /// Kozmos sheet's reaches (GAP-543): with the 16 of its row and the 4 under
    /// it, 44 by 44. It stands over the map and under the attribution and the
    /// controls, so a credit's link or a control there keeps its press.
    private func grabberReach(in geometry: KozmosMapShellSpace, safeArea: EdgeInsets, across: KozmosMapSheetAcross) -> some View {
        Color.clear
            .frame(width: KozmosPanelCorner.target, height: KozmosPanelCorner.over)
            .contentShape(Rectangle())
            .gesture(grabberGesture(in: geometry.size.height))
            .accessibilityHidden(true)
            .padding(.bottom, drawnSheetHeight(in: geometry.size, safeArea: safeArea))
            .frame(width: across.width, height: geometry.size.height, alignment: .bottom)
            .padding(.leading, across.start)
            .frame(width: geometry.size.width, alignment: .leading)
            .zIndex(1)
    }

    /// One gesture handles both the drag and the tap. Two separate recognisers
    /// on the same view fight, and the tap wins.
    ///
    /// The coordinate space has to be global: the handle is inside the panel it
    /// resizes, so a local space would move with every frame of the drag and
    /// feed back into the translation it is measuring.
    /// The handle's tap, and, where there is no UIKit, its drag. On iOS the
    /// sheet's pan has the drag, from the 24 over the sheet's edge too: a sheet
    /// as tall as its content is drawn anew as it starts to move, the handle
    /// with it, which ended a drag of its own at the first move, and a finger
    /// the system takes left it where it was.
    private func grabberGesture(in shellHeight: CGFloat) -> some Gesture {
        DragGesture(minimumDistance: 0, coordinateSpace: .global)
            .onChanged { value in
                guard !Self.usesUIKitPan else { return }
                dragTranslation = value.translation.height
            }
            .onEnded { value in
                guard !Self.usesUIKitPan || abs(value.translation.height) < kozmosMapPanelTapSlop else { return }
                withAnimation(KozmosMotion.standard) {
                    dragTranslation = 0

                    if abs(value.translation.height) < kozmosMapPanelTapSlop {
                        setDetent(cycledDetent(from: activeDetent(in: shellHeight), in: shellHeight))
                        return
                    }

                    // Predicted translation carries the flick's velocity, so a
                    // fast short drag still lands on the detent the visitor was
                    // aiming for.
                    let target = settledPanelHeight(in: shellHeight)
                        - value.predictedEndTranslation.height
                    if let nearest = nearestDetent(to: target, in: shellHeight) {
                        setDetent(nearest)
                    }
                }
            }
    }

    /// Tapping the handle walks up the detents and wraps back to the shortest.
    private func cycledDetent(
        from detent: KozmosMapPanelDetent,
        in shellHeight: CGFloat
    ) -> KozmosMapPanelDetent {
        stops(in: shellHeight).cycled(from: detent, height: detentHeight(detent, in: shellHeight))
    }

    /// VoiceOver's increment and decrement move one detent without wrapping.
    private func steppedDetent(
        from detent: KozmosMapPanelDetent,
        by step: Int,
        in shellHeight: CGFloat
    ) -> KozmosMapPanelDetent {
        stops(in: shellHeight).stepped(from: detent, height: detentHeight(detent, in: shellHeight), by: step)
    }
}

public extension KozmosAdaptiveMapShell where TopBar == EmptyView {
    init<PanelHeader: View, BottomStart: View, BottomEnd: View, Status: View, TopStart: View, TopEnd: View>(
        mapLabel: String = "Map",
        mapStatus: KozmosMapReadiness = .ready,
        panelLabel: String = "Map details",
        panelPlacement: PanelPlacement = .start,
        controlsPlacement: ControlsPlacement = .top,
        panelDetent: Binding<KozmosMapPanelDetent>? = nil,
        panelDetents: [KozmosMapPanelDetent] = [.collapsed, .medium, .large],
        panelSurface: KozmosSurfaceStyle = .solid,
        collisionInsets: KozmosMapCollisionInsets = .zero,
        onCollisionInsetsChange: ((KozmosMapCollisionInsets) -> Void)? = nil,
        bottomControlsPadCamera: Bool = false,
        attribution: AnyView? = nil,
        controlsLabel: String = "Map controls",
        bottomControlsLabel: String = "Map corner controls",
        topControlsLabel: String = "Map top corner controls",
        controlsPadCamera: Bool = false,
        panelHandleLabel: String = "Panel height",
        panelDetentLabel: ((KozmosMapPanelDetent) -> String)? = nil,
        panelHandleHint: String = "Swipe up or down to resize the panel",
        panelPresentation: KozmosMapPanelPresentation = .auto,
        safeAreaInsets: KozmosMapCollisionInsets = .zero,
        usableRegions: [CGRect]? = nil,
        onLayoutChange: ((KozmosAdaptiveMapLayout) -> Void)? = nil,
        @ViewBuilder controlsBottomStart: () -> BottomStart = { EmptyView() },
        @ViewBuilder controlsBottomEnd: () -> BottomEnd = { EmptyView() },
        @ViewBuilder status: () -> Status = { EmptyView() },
        @ViewBuilder controlsTopStart: () -> TopStart = { EmptyView() },
        @ViewBuilder controlsTopEnd: () -> TopEnd = { EmptyView() },
        @ViewBuilder map: () -> Map,
        @ViewBuilder mapStatusContent: () -> MapStatusContent,
        @ViewBuilder controls: () -> Controls,
        @ViewBuilder panel: () -> Panel,
        @ViewBuilder panelHeader: () -> PanelHeader = { EmptyView() }
    ) {
        self.init(
            mapLabel: mapLabel,
            mapStatus: mapStatus,
            panelLabel: panelLabel,
            panelPlacement: panelPlacement,
            controlsPlacement: controlsPlacement,
            panelDetent: panelDetent,
            panelDetents: panelDetents,
            panelSurface: panelSurface,
            collisionInsets: collisionInsets,
            onCollisionInsetsChange: onCollisionInsetsChange,
            bottomControlsPadCamera: bottomControlsPadCamera,
            attribution: attribution,
            controlsLabel: controlsLabel,
            bottomControlsLabel: bottomControlsLabel,
            topControlsLabel: topControlsLabel,
            controlsPadCamera: controlsPadCamera,
            panelHandleLabel: panelHandleLabel,
            panelDetentLabel: panelDetentLabel,
            panelHandleHint: panelHandleHint,
            panelPresentation: panelPresentation,
            safeAreaInsets: safeAreaInsets,
            usableRegions: usableRegions,
            onLayoutChange: onLayoutChange,
            controlsBottomStart: controlsBottomStart,
            controlsBottomEnd: controlsBottomEnd,
            status: status,
            controlsTopStart: controlsTopStart,
            controlsTopEnd: controlsTopEnd,
            map: map,
            mapStatusContent: mapStatusContent,
            controls: controls,
            topBar: { EmptyView() },
            panel: panel,
            panelHeader: panelHeader
        )
    }
}

public extension KozmosAdaptiveMapShell
where TopBar == EmptyView, MapStatusContent == EmptyView, Controls == EmptyView {
    init<PanelHeader: View, BottomStart: View, BottomEnd: View, Status: View, TopStart: View, TopEnd: View>(
        mapLabel: String = "Map",
        panelLabel: String = "Map details",
        panelPlacement: PanelPlacement = .start,
        controlsPlacement: ControlsPlacement = .top,
        panelDetent: Binding<KozmosMapPanelDetent>? = nil,
        panelDetents: [KozmosMapPanelDetent] = [.collapsed, .medium, .large],
        panelSurface: KozmosSurfaceStyle = .solid,
        collisionInsets: KozmosMapCollisionInsets = .zero,
        onCollisionInsetsChange: ((KozmosMapCollisionInsets) -> Void)? = nil,
        bottomControlsPadCamera: Bool = false,
        attribution: AnyView? = nil,
        controlsLabel: String = "Map controls",
        bottomControlsLabel: String = "Map corner controls",
        topControlsLabel: String = "Map top corner controls",
        controlsPadCamera: Bool = false,
        panelHandleLabel: String = "Panel height",
        panelDetentLabel: ((KozmosMapPanelDetent) -> String)? = nil,
        panelHandleHint: String = "Swipe up or down to resize the panel",
        panelPresentation: KozmosMapPanelPresentation = .auto,
        safeAreaInsets: KozmosMapCollisionInsets = .zero,
        usableRegions: [CGRect]? = nil,
        onLayoutChange: ((KozmosAdaptiveMapLayout) -> Void)? = nil,
        @ViewBuilder controlsBottomStart: () -> BottomStart = { EmptyView() },
        @ViewBuilder controlsBottomEnd: () -> BottomEnd = { EmptyView() },
        @ViewBuilder status: () -> Status = { EmptyView() },
        @ViewBuilder controlsTopStart: () -> TopStart = { EmptyView() },
        @ViewBuilder controlsTopEnd: () -> TopEnd = { EmptyView() },
        @ViewBuilder map: () -> Map,
        @ViewBuilder panel: () -> Panel,
        @ViewBuilder panelHeader: () -> PanelHeader = { EmptyView() }
    ) {
        self.init(
            mapLabel: mapLabel,
            mapStatus: .ready,
            panelLabel: panelLabel,
            panelPlacement: panelPlacement,
            controlsPlacement: controlsPlacement,
            panelDetent: panelDetent,
            panelDetents: panelDetents,
            panelSurface: panelSurface,
            collisionInsets: collisionInsets,
            onCollisionInsetsChange: onCollisionInsetsChange,
            bottomControlsPadCamera: bottomControlsPadCamera,
            attribution: attribution,
            controlsLabel: controlsLabel,
            bottomControlsLabel: bottomControlsLabel,
            topControlsLabel: topControlsLabel,
            controlsPadCamera: controlsPadCamera,
            panelHandleLabel: panelHandleLabel,
            panelDetentLabel: panelDetentLabel,
            panelHandleHint: panelHandleHint,
            panelPresentation: panelPresentation,
            safeAreaInsets: safeAreaInsets,
            usableRegions: usableRegions,
            onLayoutChange: onLayoutChange,
            controlsBottomStart: controlsBottomStart,
            controlsBottomEnd: controlsBottomEnd,
            status: status,
            controlsTopStart: controlsTopStart,
            controlsTopEnd: controlsTopEnd,
            map: map,
            mapStatusContent: { EmptyView() },
            controls: { EmptyView() },
            topBar: { EmptyView() },
            panel: panel,
            panelHeader: panelHeader
        )
    }
}

/// The panel's surface, beside the map or docked. What it holds is cut to the
/// panel's shape, as the web's `overflow-hidden` cuts it, inside the edge and
/// the shadow: content taller than the panel was drawn over the map. Clipping
/// leaves the touches of what it hides, so the content shape bounds those too,
/// or the map under the panel took none there. (A UIKit view in the content
/// keeps its own.)
private struct KozmosShellPanelSurface<S: InsettableShape>: ViewModifier {
    let shape: S
    let style: KozmosSurfaceStyle

    func body(content: Content) -> some View {
        content
            .clipShape(shape)
            .contentShape(shape)
            .kozmosSurface(shape, style: style)
            .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
    }
}

/// Where the grabber takes a press in the sheet: on the 44 in the middle of its
/// row and 4 under that, and on the rest of the row while nothing else is there.
private struct KozmosGrabberTarget: Shape {
    let wholeRow: Bool
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }

    func path(in rect: CGRect) -> Path {
        let width = min(KozmosPanelCorner.target, rect.width)
        var path = Path(CGRect(x: rect.midX - width / 2, y: rect.minY, width: width, height: rect.height + KozmosPanelCorner.under))
        if wholeRow { path.addRect(rect) }
        return path
    }
}

/// How wide a top corner is, whether or not it is shown.
private struct KozmosTopCornerWidth: ViewModifier {
    let corner: Int

    func body(content: Content) -> some View {
        content.background(GeometryReader { proxy in
            Color.clear.preference(key: KozmosTopCornerWidthsKey.self, value: [corner: proxy.size.width])
        })
    }
}

/// The docked sheet's content keeps the bottom and side safe areas as its own,
/// and `contentBottom` above the bottom one (GAP-085), so a summary sits 16
/// above the home indicator while a `KozmosPanelScrollView` runs under it with
/// its content inset — the sheet's surface itself reaches the edge.
private struct KozmosSheetSafeArea: ViewModifier {
    let safeArea: EdgeInsets
    let contentBottom: CGFloat

    func body(content: Content) -> some View {
        content
            // Content shorter than the sheet is at its top: the insets below
            // centre what does not fill them.
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .modifier(KozmosPanelBottomInset(height: safeArea.bottom + contentBottom))
            .safeAreaInset(edge: .leading, spacing: 0) { Color.clear.frame(width: safeArea.leading) }
            .safeAreaInset(edge: .trailing, spacing: 0) { Color.clear.frame(width: safeArea.trailing) }
    }
}

/// Space below the panel's content that the content keeps clear but a
/// `KozmosPanelScrollView` scrolls under (GAP-085): plain content stops above
/// it, and a scrolling list runs to the panel's edge with its content inset
/// so its last row stops above it, as the web's scroller pads its end.
private struct KozmosPanelBottomInset: ViewModifier {
    let height: CGFloat

    func body(content: Content) -> some View {
        content.safeAreaInset(edge: .bottom, spacing: 0) { Color.clear.frame(height: height) }
    }
}
