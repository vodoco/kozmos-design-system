import SwiftUI

/// How `KozmosAdaptiveMapShell` places its panel.
public enum KozmosMapPanelPresentation: String, Sendable, Hashable, CaseIterable {
    /// A sheet, where the screen has room for it: as wide as the map on a
    /// phone held upright, in a column at its side on a phone on its side, and
    /// in the middle of a tablet. With two `usableRegions`, in one of them with
    /// the map in the other.
    case auto
    /// The same sheet, and never in a region of its own.
    case bottom
    /// Beside the map, at any width: 42% of it, and at most 416.
    case side
}

/// The kind of screen a map is on, by the shell's own box: never the device,
/// nor its size class. A phone on its side is still a phone. The web tells two
/// more apart, a desktop and a kiosk.
public enum KozmosMapScreen: String, Sendable, Hashable, CaseIterable {
    /// Under 600 wide, or on its side under 480 tall and under 1024 wide.
    case phone
    case tablet

    init(_ box: CGSize) {
        self = box.width < 600 || (box.height < 480 && box.width < 1024) ? .phone : .tablet
    }
}

/// Where the shell has put its map and its panel, as `onLayoutChange` is told:
/// in points from the shell's own top left corner. The shell runs under the
/// device's safe areas, so on a whole screen that is the screen's corner.
public struct KozmosAdaptiveMapLayout: Sendable, Equatable {
    /// How the panel stands to the map.
    public enum Presentation: String, Sendable, Hashable, CaseIterable {
        /// A sheet over the bottom of the map.
        case bottom
        /// A panel over one side of the map.
        case side
        /// Each in a region of its own, either side of a hinge.
        case separated
    }

    /// What is left for the map: the shell less `safeAreaInsets`, or the one
    /// of the `usableRegions` it has. The panel may stand over it.
    public let mapBounds: CGRect
    /// The panel as it stands, a sheet under a finger included; nil with none.
    public let panelBounds: CGRect?
    public let presentation: Presentation
    /// The kind of screen the shell is on, for what an app shows on one and
    /// not on another, as a language switcher.
    public let screen: KozmosMapScreen

    public init(mapBounds: CGRect, panelBounds: CGRect?, presentation: Presentation) {
        self.init(mapBounds: mapBounds, panelBounds: panelBounds, presentation: presentation, screen: KozmosMapScreen(mapBounds.size))
    }

    public init(mapBounds: CGRect, panelBounds: CGRect?, presentation: Presentation, screen: KozmosMapScreen) {
        self.mapBounds = mapBounds
        self.panelBounds = panelBounds
        self.presentation = presentation
        self.screen = screen
    }
}

/// How a sheet stands across the map, and the turn and the logo with it, by the
/// web's rules (`resolveSheetStand` and `resolveSheetAcross`).
enum KozmosMapSheetStand: Equatable {
    /// As wide as the map: on a phone held upright, and in any map too narrow
    /// for the others.
    case edge
    /// 353 wide and 48 from its side of the map, which keeps the rest: on a
    /// phone on its side (decision 336).
    case column
    /// 402 wide, in the middle: on a tablet, either way up (decision 337).
    case centre

    static let columnInset: CGFloat = 48, columnWidth: CGFloat = 353
    /// A phone's width: the sheet's on a tablet, and the turn's over it.
    static let phoneWidth: CGFloat = 402
    private static let leastMap: CGFloat = 560, leastUpright: CGFloat = 480

    /// - Parameter height: the whole shell's, as `screen` is.
    init(screen: KozmosMapScreen, height: CGFloat, mapWidth: CGFloat) {
        self = mapWidth < Self.leastMap ? .edge : screen == .tablet ? .centre : height < Self.leastUpright ? .column : .edge
    }

    /// Where such a sheet is across a map `width` wide, from the reading
    /// direction's start. A column starts where the device's own edge ends,
    /// where that is more than its 48.
    func across(_ width: CGFloat, safeArea: EdgeInsets, atEnd: Bool) -> KozmosMapSheetAcross {
        switch self {
        case .edge:
            return KozmosMapSheetAcross(start: 0, width: width)
        case .column:
            let inset = max(Self.columnInset, atEnd ? safeArea.trailing : safeArea.leading)
            return KozmosMapSheetAcross(start: atEnd ? width - inset - Self.columnWidth : inset, width: Self.columnWidth)
        case .centre:
            return KozmosMapSheetAcross(start: (width - Self.phoneWidth) / 2, width: Self.phoneWidth)
        }
    }
}

/// A sheet's place across its map, from the reading direction's start.
struct KozmosMapSheetAcross: Equatable {
    let start: CGFloat, width: CGFloat
    var end: CGFloat { start + width }
}

/// Whether the shell's top bar holds a turn, as `KozmosManoeuvreCard` says of
/// itself: it goes with the sheet, where any other bar is across the map.
struct KozmosMapShellTurnKey: PreferenceKey {
    static var defaultValue = false
    static func reduce(value: inout Bool, nextValue: () -> Bool) { value = value || nextValue() }
}

/// A region of the shell that something is laid out in: its size, and where it
/// is on the screen, for what is placed outside the shell.
struct KozmosMapShellSpace {
    let size: CGSize
    let global: CGRect
}

/// The shell divided before anything is laid out in it, by the web's rules
/// (`resolveAdaptiveMapLayout`): what `safeAreaInsets` and `usableRegions`
/// leave the map, and the panel's own region when it has one. Rectangles are
/// physical, from the shell's top left; safe areas follow the reading
/// direction, as SwiftUI's do.
struct KozmosMapShellRegions: Equatable {
    /// Both map and panel need this much for one each.
    static let leastSeparate = CGSize(width: 240, height: 120)
    /// The least map with a panel beside it. With no panel, one this large on a
    /// tablet says it is beside none, rather than over one's foot.
    static let leastSide = CGSize(width: 720, height: 160)

    private(set) var map: CGRect
    private(set) var panel: CGRect?
    /// The device's safe areas, as far as each region meets them.
    private(set) var mapSafeArea = EdgeInsets()
    private(set) var panelSafeArea = EdgeInsets()

    init(
        size: CGSize, safeArea: EdgeInsets, layoutDirection: LayoutDirection,
        keepingOutOf strip: KozmosMapCollisionInsets, usable: [CGRect]?,
        separates: Bool, panelAtEnd: Bool
    ) {
        let left = min(size.width, Self.length(strip.left)), top = min(size.height, Self.length(strip.top))
        // What is left once the strip is taken. The device's safe areas are
        // kept inside it as well, as SwiftUI's own `safeAreaInset` keeps them.
        let bounds = CGRect(
            x: left, y: top,
            width: max(0, size.width - left - Self.length(strip.right)),
            height: max(0, size.height - top - Self.length(strip.bottom)))
        let regions = (usable ?? [bounds])
            .filter { [$0.origin.x, $0.origin.y, $0.size.width, $0.size.height].allSatisfy(\.isFinite) }
            .map { $0.intersection(bounds) }
            .filter { !$0.isNull && $0.width > 0 && $0.height > 0 }
            .sorted {
                let one = $0.width * $0.height, other = $1.width * $1.height
                if one != other { return one > other }
                return $0.minY != $1.minY ? $0.minY < $1.minY : $0.minX < $1.minX
            }
        map = regions.first ?? CGRect(origin: bounds.origin, size: .zero)
        if separates, Self.isRoomy(map),
           let other = regions.dropFirst().first(where: { Self.isRoomy($0) && !Self.meet($0, map) }) {
            // One above the other, the map is above; side by side, the panel
            // is at its own side.
            let stacked = min(map.maxY, other.maxY) <= max(map.minY, other.minY)
            let panelOnRight = panelAtEnd == (layoutDirection == .leftToRight)
            let panelFirst = stacked ? map.minY > other.minY : panelOnRight ? map.minX > other.minX : map.minX < other.minX
            panel = panelFirst ? map : other
            map = panelFirst ? other : map
        }
        func kept(by region: CGRect) -> EdgeInsets {
            let rtl = layoutDirection == .rightToLeft
            let left = max(0, (rtl ? safeArea.trailing : safeArea.leading) - (region.minX - bounds.minX))
            let right = max(0, (rtl ? safeArea.leading : safeArea.trailing) - (bounds.maxX - region.maxX))
            return EdgeInsets(
                top: max(0, safeArea.top - (region.minY - bounds.minY)), leading: rtl ? right : left,
                bottom: max(0, safeArea.bottom - (bounds.maxY - region.maxY)), trailing: rtl ? left : right)
        }
        mapSafeArea = kept(by: map)
        panelSafeArea = panel.map(kept(by:)) ?? EdgeInsets()
    }

    /// Nothing the shell may use: an empty list, or none that is left.
    var isEmpty: Bool { map.width <= 0 || map.height <= 0 }

    private static func isRoomy(_ region: CGRect) -> Bool {
        region.width >= leastSeparate.width && region.height >= leastSeparate.height
    }

    private static func meet(_ one: CGRect, _ other: CGRect) -> Bool {
        let both = one.intersection(other)
        return !both.isNull && both.width > 0 && both.height > 0
    }

    private static func length(_ value: Double) -> CGFloat { value.isFinite ? CGFloat(max(0, value)) : 0 }
}

/// A slot whose builder is an `if`: it holds nothing while that is false, and
/// is then no slot, as React's undefined one is.
protocol KozmosMapShellMaybe { var isNothing: Bool { get } }
extension Optional: KozmosMapShellMaybe where Wrapped: View {
    var isNothing: Bool { self == nil }
}

/// What the turn over a sheet stands in: itself, or, taller than the room the
/// sheet leaves it, a scroll view that is as tall as the room.
struct KozmosMapShellTurnRoom: ViewModifier {
    let room: CGFloat?

    func body(content: Content) -> some View {
        if let room {
            ScrollView(showsIndicators: false) { content }.frame(height: room)
        } else {
            content
        }
    }
}

/// Stands what it holds in `region` of a shell `size` big. By padding, which is
/// logical: SwiftUI lays the shell out from the reading direction's start.
struct KozmosMapShellPlace: ViewModifier {
    let region: CGRect
    let size: CGSize
    @Environment(\.layoutDirection) private var layoutDirection

    func body(content: Content) -> some View {
        content
            .frame(width: region.width, height: region.height)
            .padding(.leading, layoutDirection == .leftToRight ? region.minX : size.width - region.maxX)
            .padding(.top, region.minY)
            .frame(width: size.width, height: size.height, alignment: .topLeading)
    }
}

/// Tells the app the shell's layout: once in a turn of the run loop, so that
/// what the shell measures in its first passes is one layout and not three,
/// and never the same one twice.
@MainActor
final class KozmosMapShellReport {
    private var told: KozmosAdaptiveMapLayout?
    private var next: (layout: KozmosAdaptiveMapLayout, tell: (KozmosAdaptiveMapLayout) -> Void)?

    func tell(_ layout: KozmosAdaptiveMapLayout, to tell: @escaping (KozmosAdaptiveMapLayout) -> Void) {
        let waits = next != nil
        next = (layout, tell)
        guard !waits else { return }
        DispatchQueue.main.async { [weak self] in
            guard let self, let last = next else { return }
            next = nil
            guard last.layout != told else { return }
            told = last.layout
            last.tell(last.layout)
        }
    }
}
