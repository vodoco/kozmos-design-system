// A place, and the way there, from Kozmos parts alone: the web's Wayfinding
// example (apps/docs/stories/examples) in SwiftUI. The UI test host runs it
// (scenario "wayfinding"), and KozmosWayfindingExampleTests draws it.
import SwiftUI
import Kozmos

/// From a place to the way there, on a phone either way up and on a tablet.
/// With a blue dot the way starts where the visitor is: Go shows it at once,
/// and the turn follows them. With none, as on a phone that is offline or hears
/// no beacon, Go asks From and To first, and the visitor goes through the turns
/// with Previous and Next. The map is the product's; the rest is Kozmos's.
struct Wayfinding: View {
    enum Page { case browse, place, ends, route }
    struct Now {
        var page = Page.browse
        var query = ""
        var from: String?, to: String?
        /// The end being searched for, "from" or "to".
        var editing: String?
        var level = 0
        /// The part of the way a visitor with no blue dot is at.
        var step = 0
        var stepsOpen = false, stepFree = false
    }

    /// Whether the visitor's position is known.
    let blueDot: Bool
    @State private var now: Now
    @State private var informed: Bool
    @State private var resting = KozmosMapPanelDetent.content
    @State private var layout: KozmosAdaptiveMapLayout?
    @State private var insets = KozmosMapCollisionInsets.zero

    init(blueDot: Bool = false, start: Now = Now(), informed: Bool = false) {
        self.blueDot = blueDot
        _now = State(initialValue: start)
        _informed = State(initialValue: informed)
    }

    private var onTablet: Bool { layout?.screen == .tablet }
    private var onItsSide: Bool {
        layout.map { $0.screen == .phone && $0.mapBounds.width > $0.mapBounds.height } ?? false
    }
    private var to: Campus.Place? { Campus.place(now.to) }
    private var from: Campus.Place? { Campus.place(now.from) }
    private var way: Campus.Way? {
        guard now.page == .route, let to, from != nil || blueDot else { return nil }
        return Campus.way(to: to, stepFree: now.stepFree, from: from)
    }
    private func step(of way: Campus.Way) -> Campus.Step { way.steps[min(now.step, way.steps.count - 1)] }

    var body: some View {
        KozmosMapInfo(
            isOpen: $informed,
            content: KozmosMapInfoContent(
                title: "About this map", introduction: "Find a place, and see the way there.",
                credits: [.init(id: "map", label: "Map data © Northfield Campus 2027")]),
            triggerPlacement: .shell
        ) {
            KozmosAdaptiveMapShell(
                mapLabel: "Map of Northfield Campus",
                panelLabel: panelLabel,
                panelDetent: detent,
                panelDetents: detents,
                panelSurface: now.page == .route ? .glass : .solid,
                onCollisionInsetsChange: { insets = $0 },
                attribution: AnyView(KozmosMapAttribution(credits: [.init(id: "map", label: "Map data © Northfield Campus 2027")])),
                onLayoutChange: { layout = $0 },
                controlsBottomStart: { startControls },
                controlsBottomEnd: { endControls },
                map: { map },
                mapStatusContent: { EmptyView() },
                controls: { EmptyView() },
                topBar: { if let way { turn(of: way) } },
                panel: { panel },
                panelHeader: {
                    if pullsUp, let way, let to {
                        VStack(spacing: 0) { summary(of: way, to: to) }.padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
                    }
                }
            )
        }
    }

    // MARK: The sheet

    private var panelLabel: String {
        switch now.page {
        case .browse: return "Places"
        case .place: return "Place details"
        case .ends: return "Directions"
        case .route: return "Route"
        }
    }

    /// On a phone on its side the route's sheet is pulled up to its steps, over
    /// the turn (decision 336). Any other is as tall as what it holds, and can
    /// be put away where the map is small beside it or large under it.
    private var pullsUp: Bool { now.page == .route && onItsSide }
    private var detents: [KozmosMapPanelDetent] {
        if pullsUp { return [.collapsed, .large] }
        return onItsSide || onTablet ? [.collapsed, .content] : [.content]
    }
    private var detent: Binding<KozmosMapPanelDetent> {
        Binding {
            pullsUp ? (now.stepsOpen ? .large : .collapsed) : resting
        } set: {
            if pullsUp { now.stepsOpen = $0 == .large } else { resting = $0 }
        }
    }

    @ViewBuilder private var panel: some View {
        switch now.page {
        case .browse: browse
        case .place: if let to { details(of: to) }
        case .ends: ends
        case .route: if let way, let to { route(way, to: to) }
        }
    }

    private func show(_ page: Page) {
        resting = .content
        now.page = page
        now.query = ""
    }

    // MARK: Places

    private static let categories: [(id: String, label: String, icon: String, tint: KozmosCategoryTint)] = [
        ("food", "Food & drink", "utensils", .init(accent: KozmosColors.semanticsCategoryAccentOrange, fill: .init(fill: KozmosColors.semanticsCategoryFillOrange, ink: KozmosColors.semanticsCategoryOnfillOrange))),
        ("shops", "Shops", "shopping-bag-02", .init(accent: KozmosColors.semanticsCategoryAccentBlue, fill: .init(fill: KozmosColors.semanticsCategoryFillBlue, ink: KozmosColors.semanticsCategoryOnfillBlue))),
        ("elevators", "Elevators", "elevator-up-and-down", .init(accent: KozmosColors.semanticsCategoryAccentNavy, fill: .init(fill: KozmosColors.semanticsCategoryFillNavy, ink: KozmosColors.semanticsCategoryOnfillNavy))),
        ("study", "Study", "education-space", .init(accent: KozmosColors.semanticsCategoryAccentPink, fill: .init(fill: KozmosColors.semanticsCategoryFillPink, ink: KozmosColors.semanticsCategoryOnfillPink))),
    ]

    private var browse: some View {
        KozmosPanelScrollView {
            VStack(spacing: KozmosDimensions.primitivesLayoutSpacing200) {
                KozmosSearchBar(text: $now.query, placeholder: "Search")
                    .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
                let found = Campus.places(matching: now.query)
                if found.isEmpty {
                    KozmosBrowseCategoriesPanel(
                        categories: Self.categories.map { KozmosCategoryPresentation(id: $0.id, label: $0.label) },
                        label: "Quick access",
                        onSelect: { id in Campus.nearest.first { $0.category == id }.map { open($0.id) } },
                        renderIcon: { category in KozmosIcon(Self.categories.first { $0.id == category.id }?.icon ?? "") },
                        tint: { category in Self.categories.first { $0.id == category.id }?.tint },
                        search: { EmptyView() }, actions: { EmptyView() }, emptyState: { EmptyView() })
                } else {
                    KozmosPOIResultList(
                        items: found.enumerated().map { index, place in
                            KozmosPOIResultListItem(
                                poi: place.presentation,
                                result: KozmosPOIResultPresentation(poiId: place.id, resultIndex: index + 1))
                        },
                        resultCountLabel: found.count == 1 ? "1 result" : "\(found.count) results",
                        onSelect: open,
                        emptyState: { EmptyView() })
                        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
                }
            }
        }
    }

    private func open(_ id: String) {
        show(.place)
        now.to = id
        now.level = Campus.place(id)?.level ?? 0
    }

    private func details(of place: Campus.Place) -> some View {
        // How far it is, once there is somewhere to measure from.
        let away = blueDot ? Campus.way(to: place, stepFree: now.stepFree) : nil
        return KozmosPOIDetailPanel(
            poi: place.presentation,
            actionLabels: [.navigate: "Go"],
            onAction: { _, _ in go() },
            onClose: { show(.browse); now.to = nil; now.level = 0 },
            presentation: .sheet,
            details: KozmosPOIDetailsPresentation(travelEstimate: away.map {
                KozmosTravelEstimatePresentation(durationSeconds: Double($0.minutes * 60), durationLabel: "\($0.minutes) min", distanceLabel: "\($0.metres) m")
            }))
    }

    private func go() {
        if blueDot {
            now.from = nil
            walk(from: 0)
        } else {
            show(.ends)
            now.editing = now.from == nil ? "from" : nil
        }
    }

    // MARK: From and To

    private func walk(from level: Int) {
        show(.route)
        now.step = 0
        now.stepsOpen = false
        now.level = level
    }

    private func leave() {
        show(.place)
        now.level = to?.level ?? 0
    }

    private var ends: some View {
        let offered = Campus.offered(now.query, not: now.editing == "from" ? now.to : now.from)
        return KozmosPanelScrollView {
            KozmosRouteSetupPanel(
                ready: from != nil && to != nil && now.editing == nil,
                title: "Directions",
                description: now.editing == "from" ? "Your position isn’t available here. Choose where you start." : nil,
                continueLabel: "Show route", closeLabel: "Close directions",
                onContinue: now.editing == nil ? { walk(from: from?.level ?? 0) } : nil,
                onClose: leave
            ) {
                KozmosRoutingInputGroup(
                    points: [
                        KozmosRoutePoint(id: "from", value: from?.name ?? "", placeholder: "Where do you start?", description: from?.whereabouts),
                        KozmosRoutePoint(id: "to", value: to?.name ?? "", placeholder: "Where do you go?", description: to?.whereabouts),
                    ],
                    presentation: .hosted,
                    editingPointId: now.editing,
                    query: now.query,
                    options: offered,
                    statusText: offered.isEmpty ? "No place has that name." : nil,
                    onPointChange: { _, words in now.query = words },
                    onEditPoint: { now.editing = $0; now.query = "" },
                    onSelectPlace: { end, place in
                        if end == "from" { now.from = place.value } else { now.to = place.value }
                        now.editing = nil
                        now.query = ""
                    },
                    onCancelEdit: { _ in now.editing = nil; now.query = "" },
                    onSwap: from != nil && to != nil ? { (now.from, now.to) = (now.to, now.from) } : nil)
            }
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
        }
    }

    // MARK: The route

    private func go(to index: Int, of way: Campus.Way) {
        now.step = index
        now.level = way.steps[index].level
    }

    private func itinerary(_ way: Campus.Way) -> some View {
        let current = step(of: way).id
        return KozmosItinerary(
            origin: from?.name ?? "Your location",
            steps: way.steps.map {
                KozmosItineraryStep(id: $0.id, instruction: $0.instruction, type: $0.type, isCurrent: $0.id == current, distance: $0.distance)
            },
            destination: to?.name ?? "")
    }

    private func turn(of way: Campus.Way) -> some View {
        let step = step(of: way)
        return KozmosManoeuvreCard(
            type: step.type, instruction: step.instruction,
            detail: [step.distance, Campus.floorLabel(step.level)].compactMap { $0 }.joined(separator: " · "),
            isExpanded: now.stepsOpen && !onItsSide,
            onToggle: { now.stepsOpen.toggle() }
        ) { itinerary(way) }
    }

    /// Pulled up, the sheet has the steps under the summary, its header.
    private func route(_ way: Campus.Way, to place: Campus.Place) -> some View {
        KozmosPanelScrollView {
            VStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                if pullsUp {
                    KozmosSeparator()
                    itinerary(way)
                } else {
                    summary(of: way, to: place)
                }
            }
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing200)
        }
    }

    @ViewBuilder private func summary(of way: Campus.Way, to place: Campus.Place) -> some View {
        let count = way.steps.count, index = min(now.step, count - 1)
        let rail = KozmosRouteProgressRail(
            progress: Double(index) / Double(count), type: way.steps[index].type, label: "Step \(index + 1) of \(count)",
            waypoints: way.steps.dropFirst().enumerated().map {
                KozmosRouteProgressWaypoint(id: $1.id, position: Double($0 + 1) / Double(count), type: $1.type, label: $1.instruction)
            },
            positionMode: blueDot ? .live : .static)
        if blueDot {
            KozmosRouteSummary(destination: place.name, durationText: "\(way.minutes) min", distanceText: "\(way.metres) m",
                               presentation: .hosted, onEndRoute: leave) { rail }
        } else {
            KozmosRouteSummary(destination: place.name, durationText: "\(way.minutes) min", distanceText: "\(way.metres) m",
                               presentation: .hosted, onEndRoute: leave) { rail } actions: {
                KozmosButton("Previous", variant: .outline, emotion: .neutral, isDisabled: index == 0) { go(to: index - 1, of: way) }
                KozmosButton("Next", isDisabled: index == count - 1) { go(to: index + 1, of: way) }
            }
            KozmosNavigationAnnouncer(message: way.steps[index].instruction)
        }
    }

    // MARK: The corners

    /// Step-free takes the location button's place during a route.
    @ViewBuilder private var startControls: some View {
        if now.page == .route {
            KozmosMapControlsGroup(
                onStepFreeChange: { now.stepFree = $0; now.step = 0; now.level = from?.level ?? 0 },
                stepFree: now.stepFree, label: "Route options")
        } else {
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
                if blueDot {
                    KozmosMapControlsGroup(onMyLocation: {}, locationState: .following, label: "Your location")
                }
                if onTablet {
                    KozmosLanguageSwitcher(languages: [.init(id: "en", label: "English"), .init(id: "de", label: "Deutsch")],
                                           selectedLocale: "en", onLocaleRequest: { _ in })
                }
            }
        }
    }

    private var endControls: some View {
        VStack(alignment: .trailing, spacing: KozmosDimensions.primitivesLayoutSpacing200) {
            KozmosFloorSelector(
                floors: [1, 0].map { KozmosFloorPresentation(id: "\($0)", label: Campus.floorLabel($0), shortLabel: $0 == 1 ? "2" : "G") },
                selectedFloor: Binding { "\(now.level)" } set: { now.level = Int($0) ?? 0 },
                variant: .collapsible, userFloor: blueDot ? "0" : nil)
            if onTablet {
                KozmosMapControlsGroup(onZoomIn: {}, onZoomOut: {}, label: "Zoom")
            }
        }
    }

    // MARK: The map

    @ViewBuilder private var map: some View {
        if let layout {
            CampusMap(
                size: layout.mapBounds.size, insets: insets, level: now.level, here: blueDot,
                to: to, chosen: now.page != .route, way: way, from: now.page == .route ? from : nil,
                leg: blueDot ? nil : way.map { step(of: $0).line })
        }
    }
}

// MARK: - The product's map

/// The example's map: the plan, moved so that what matters is in the room the
/// sheet leaves. A product gives the shell its own map engine here.
private struct CampusMap: View {
    let size: CGSize
    /// What the shell's sheet and controls cover, as it says.
    let insets: KozmosMapCollisionInsets
    let level: Int
    let here: Bool
    let to: Campus.Place?
    /// The place on its own, its details open, before there is a way to it.
    let chosen: Bool
    let way: Campus.Way?
    let from: Campus.Place?
    /// The part of the way to look at; without one, all of it on this floor.
    let leg: [CGPoint]?

    private static let paper = KozmosColors.primitivesColorsBackground0
    private static let wall = KozmosColors.primitivesColorsBackground200
    private static let outside = KozmosColors.primitivesColorsBackground100
    private static let route = KozmosColors.primitivesColorsTheme500
    private static let rooms = [
        KozmosColors.semanticsCategoryAccentNavy, KozmosColors.semanticsCategoryAccentBlue,
        KozmosColors.semanticsCategoryAccentOrange, KozmosColors.semanticsCategoryAccentGreen,
        KozmosColors.semanticsCategoryAccentPink, KozmosColors.semanticsCategoryAccentNavy,
        KozmosColors.semanticsCategoryAccentNavy,
    ]

    private var line: [CGPoint] { way?.lines[level] ?? [] }

    private var placing: CGAffineTransform {
        let shown: [CGPoint]
        if way != nil { shown = leg ?? line } else if let to { shown = [to.at] } else {
            shown = [CGPoint(x: 60, y: 230), CGPoint(x: size.width > size.height ? 1500 : 1020, y: 690)]
        }
        let xs = shown.map(\.x), ys = shown.map(\.y)
        let left = xs.min() ?? 0, right = xs.max() ?? 0, top = ys.min() ?? 0, foot = ys.max() ?? 0
        let room = CGSize(width: size.width - insets.left - insets.right, height: size.height - insets.top - insets.bottom)
        let scale = max(0.42, min(way != nil ? 1.3 : to != nil ? 0.95 : 0.72,
                                  (room.width - 150) / max(right - left, 1), (room.height - 130) / max(foot - top, 1)))
        return CGAffineTransform(translationX: insets.left + room.width / 2 - (left + right) / 2 * scale,
                                 y: insets.top + room.height / 2 - (top + foot) / 2 * scale).scaledBy(x: scale, y: scale)
    }

    var body: some View {
        let place = placing
        ZStack {
            Canvas { context, _ in draw(in: context, place) }
                .accessibilityHidden(true)
            if let way, !way.lines[0].isEmpty, !way.lines[1].isEmpty {
                KozmosIcon(way.stepFree ? "elevator-up-and-down" : "stairs-up", size: .sm, color: .primary)
                    .frame(width: 34, height: 34)
                    .background(Self.paper, in: RoundedRectangle(cornerRadius: 12))
                    .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(Self.route, lineWidth: 2))
                    .kozmosLocationPinAt(Campus.stairs.applying(place))
                    .accessibilityHidden(true)
            }
            if here, level == 0 {
                KozmosUserLocationMarker(showHeading: false, label: "You are here", compact: true)
                    .kozmosLocationPinAt(Campus.here.applying(place))
            }
            if let from, from.level == level, let start = line.first {
                KozmosLocationPin(label: "Start, \(from.name)", route: .start, externalLabel: from.name, labelPlacement: .left)
                    .kozmosLocationPinAt(start.applying(place))
            }
            if let to, to.level == level {
                if chosen {
                    KozmosLocationPin(label: to.name, externalLabel: to.name, selected: true)
                        .kozmosLocationPinAt(to.at.applying(place))
                } else if let end = line.last {
                    KozmosLocationPin(label: to.name, route: .end, externalLabel: to.name, labelPlacement: .right)
                        .kozmosLocationPinAt(end.applying(place))
                }
            }
        }
        .frame(width: size.width, height: size.height)
        .background(Self.outside)
        .clipped()
    }

    private func draw(in context: GraphicsContext, _ place: CGAffineTransform) {
        let scale = place.a
        let plan = Path(roundedRect: Campus.plan.applying(place), cornerRadius: 6 * scale)
        context.fill(plan, with: .color(Self.paper))
        context.stroke(plan, with: .color(Self.wall), lineWidth: 3 * scale)
        for room in Campus.rooms[level] {
            let box = Path(room.box.insetBy(dx: 2, dy: 2).applying(place))
            context.fill(box, with: .color(Self.rooms[room.colour].opacity(0.09)))
            context.stroke(box, with: .color(Self.wall), lineWidth: scale)
        }
        for y in [CGFloat(180), 560] {
            let box = Path(CGRect(x: 690, y: y, width: 80, height: 60).applying(place))
            context.fill(box, with: .color(Self.outside))
            context.stroke(box, with: .color(Self.wall), lineWidth: 1)
        }
        for each in Campus.places where each.level == level && each.id != to?.id && each.id != from?.id {
            guard each.id != "elevator" || scale > 0.56 else { continue }
            let at = each.at.applying(place), lines = each.name.split(separator: " ")
            for (index, word) in lines.enumerated() {
                let y = at.y + (CGFloat(index) - CGFloat(lines.count - 1) / 2) * 13
                func name(_ colour: Color) -> Text {
                    Text(String(word)).font(.system(size: 11, weight: .semibold)).foregroundColor(colour)
                }
                for turn in 0..<8 {
                    let angle = Double(turn) * .pi / 4
                    context.draw(name(Self.paper), at: CGPoint(x: at.x + cos(angle) * 1.4, y: y + sin(angle) * 1.4))
                }
                context.draw(name(KozmosColors.primitivesColorsForeground400), at: CGPoint(x: at.x, y: y))
            }
        }
        guard line.count > 1 else { return }
        var path = Path()
        path.addLines(line.map { $0.applying(place) })
        for (colour, width) in [(Self.paper, CGFloat(11)), (Self.route, 7)] {
            context.stroke(path, with: .color(colour), style: StrokeStyle(lineWidth: width, lineCap: .round, lineJoin: .round))
        }
    }
}

// MARK: - The product's data

/// An invented campus of two floors: its rooms, its places and the ways between
/// them. A product has all of it from its map and its routing.
enum Campus {
    struct Room { let box: CGRect, colour: Int }
    struct Place: Identifiable {
        let id: String, name: String, category: String, kind: String, level: Int
        var at: CGPoint
        let hours: String, about: String

        /// What a visitor can tell a place by: two of them may share a name.
        var whereabouts: String { "\(kind) · \(Campus.floorLabel(level))" }
        var presentation: KozmosPOIPresentation {
            KozmosPOIPresentation(
                id: id, name: name, categoryLabel: kind, floorId: "\(level)", floorLabel: Campus.floorLabel(level),
                availability: hours.hasPrefix("Opens") ? .closed : .open, availabilityLabel: hours,
                description: about, actions: [.navigate])
        }
    }
    struct Step {
        let id: String, type: KozmosDirectionKind, instruction: String
        var distance: String?
        /// The floor it is walked on, and the part of its line.
        let level: Int, line: [CGPoint]
    }
    struct Way {
        /// The line on each floor it goes over.
        let lines: [[CGPoint]], metres: Int, minutes: Int, stepFree: Bool, steps: [Step]
    }

    static let plan = CGRect(x: 20, y: 20, width: 1560, height: 1010)
    /// Where the visitor stands, in the ground floor's corridor.
    static let here = CGPoint(x: 180, y: 465)
    /// Where the stairs and the elevators meet it.
    static let stairs = CGPoint(x: 730, y: 465)
    static func floorLabel(_ level: Int) -> String { level == 1 ? "Level 2" : "Ground floor" }

    /// Two halls of rooms along the corridors, the same each time they are made.
    static let rooms: [[Room]] = [0, 1].map { level in
        var seed = 11 + level * 5
        func next() -> Double {
            seed = seed * 16807 % 2_147_483_647
            return Double(seed) / 2_147_483_647
        }
        var rooms: [Room] = []
        for (top, foot) in [(40, 170), (170, 410), (520, 700), (700, 800), (880, 1010)] {
            for (start, end) in [(40, 660), (800, 1560)] {
                var x = start
                while x < end {
                    var width = 70 + Int((next() * 9).rounded()) * 10
                    if end - x - width < 70 { width = end - x }
                    rooms.append(Room(box: CGRect(x: x, y: top, width: width, height: foot - top), colour: Int(next() * 7)))
                    x += width
                }
            }
        }
        return rooms
    }

    /// Each place in the middle of the room it is in.
    static let places: [Place] = [
        Place(id: "coffee", name: "Coffee House", category: "food", kind: "Café", level: 0, at: .init(x: 430, y: 610), hours: "Open until 20:00",
              about: "Coffee, tea and fresh pastries. Seats for forty, and a window to the garden."),
        Place(id: "juice", name: "Juice Bar", category: "food", kind: "Drinks", level: 0, at: .init(x: 560, y: 300), hours: "Open until 18:00",
              about: "Juices and smoothies, made while you wait."),
        Place(id: "dining", name: "Dining Hall", category: "food", kind: "Restaurant", level: 1, at: .init(x: 1080, y: 300), hours: "Open until 21:00",
              about: "Hot meals all day, a salad bar, and long tables for groups. The quiet room is at the back."),
        Place(id: "noodle", name: "Noodle Bar", category: "food", kind: "Restaurant", level: 1, at: .init(x: 900, y: 610), hours: "Open until 21:00",
              about: "Noodles and broth, cooked to order."),
        Place(id: "terrace", name: "Terrace", category: "food", kind: "Bar", level: 1, at: .init(x: 1330, y: 610), hours: "Opens at 17:00",
              about: "Drinks and small plates on the roof."),
        Place(id: "books", name: "Books", category: "shops", kind: "Shop", level: 0, at: .init(x: 200, y: 300), hours: "Open until 19:00",
              about: "Course books, novels and paper."),
        Place(id: "flowers", name: "Dina’s Flowers", category: "shops", kind: "Shop", level: 0, at: .init(x: 960, y: 610), hours: "Open until 18:00",
              about: "Cut flowers and plants."),
        Place(id: "pharmacy", name: "Pharmacy", category: "shops", kind: "Shop", level: 0, at: .init(x: 930, y: 300), hours: "Open until 22:00",
              about: "Medicine, and advice without an appointment."),
        Place(id: "restrooms-ground", name: "Restrooms", category: "restrooms", kind: "Step-free", level: 0, at: .init(x: 620, y: 610), hours: "Always open",
              about: "Step-free, with a changing table."),
        Place(id: "restrooms-level-2", name: "Restrooms", category: "restrooms", kind: "Step-free", level: 1, at: .init(x: 560, y: 300), hours: "Always open",
              about: "Step-free."),
        Place(id: "cash", name: "Cash machine", category: "cash", kind: "Bank", level: 0, at: .init(x: 430, y: 300), hours: "Always open",
              about: "Takes every card."),
        Place(id: "first-aid", name: "First aid", category: "first-aid", kind: "Help", level: 0, at: .init(x: 1200, y: 300), hours: "Always open",
              about: "A nurse is here day and night."),
        Place(id: "elevator", name: "Elevator B", category: "elevators", kind: "To Level 2", level: 0, at: .init(x: 730, y: 590), hours: "Always open",
              about: "To every floor."),
        Place(id: "library", name: "Library", category: "study", kind: "Study", level: 1, at: .init(x: 420, y: 300), hours: "Open until 23:00",
              about: "Quiet rooms, group rooms and desks with power."),
        Place(id: "studio", name: "Studio", category: "study", kind: "Study", level: 1, at: .init(x: 300, y: 610), hours: "Open until 22:00",
              about: "Drawing tables and printers."),
        Place(id: "door-1", name: "Door 1", category: "exits", kind: "Main street", level: 0, at: .init(x: 1500, y: 610), hours: "Always open",
              about: "To the main street and the buses."),
    ].map { place in
        var place = place
        if let room = rooms[place.level].first(where: { $0.box.contains(place.at) }) {
            place.at = CGPoint(x: room.box.midX, y: room.box.midY)
        }
        return place
    }
    static let nearest = places.sorted { way(to: $0, stepFree: false).metres < way(to: $1, stepFree: false).metres }

    static func place(_ id: String?) -> Place? { places.first { $0.id == id } }
    static func places(matching query: String) -> [Place] {
        let letters = query.trimmingCharacters(in: .whitespaces).lowercased()
        return letters.isEmpty ? [] : nearest.filter { "\($0.name) \($0.kind)".lowercased().contains(letters) }
    }

    /// Places with these letters; with none, where people know themselves to
    /// be, the doors first.
    static func offered(_ query: String, not other: String?) -> [KozmosListboxOption] {
        let landmarks = query.trimmingCharacters(in: .whitespaces).isEmpty
        let found = landmarks
            ? ["exits", "elevators", "shops"].flatMap { category in nearest.filter { $0.category == category } } : places(matching: query)
        return found.filter { $0.id != other }.prefix(5).map {
            KozmosListboxOption(value: $0.id, label: $0.name, description: $0.whereabouts, group: landmarks ? "Doors, elevators and shops" : nil)
        }
    }

    /// From where the visitor is, or from a place, to another: along the
    /// corridor, and up or down when it is on the other floor.
    static func way(to place: Place, stepFree: Bool, from: Place? = nil) -> Way {
        let level = from?.level ?? 0, start = from?.at ?? here, end = place.at, corridor = here.y
        func metres(_ one: CGFloat, _ other: CGFloat) -> Int { Int((abs(one - other) * 0.105).rounded()) }
        /// The side a room is on, and the side to turn out of it, going `along`.
        func side(_ along: CGFloat, _ y: CGFloat) -> String { (along > 0) == (y < corridor) ? "left" : "right" }
        func door(_ at: CGPoint) -> CGPoint { CGPoint(x: at.x, y: at.y < corridor ? 410 : 520) }
        func kind(_ side: String) -> KozmosDirectionKind { side == "left" ? .left : .right }
        func follow(_ x: CGFloat, _ whereTo: String = "") -> (type: KozmosDirectionKind, words: String) {
            guard from != nil else { return (.walking, "Follow the corridor\(whereTo)") }
            let side = side(x - start.x, start.y)
            return (kind(side), "Turn \(side) and follow the corridor\(whereTo)")
        }
        let out = (from == nil ? [] : [door(start)]) + [CGPoint(x: start.x, y: corridor)]
        let last = [CGPoint(x: end.x, y: corridor), door(end)]

        if place.level == level {
            let along = metres(start.x, end.x), side = side(end.x - start.x, end.y), line = out + last, first = follow(end.x)
            return Way(
                lines: level == 0 ? [line, []] : [[], line], metres: along + 6, minutes: max(1, Int((Double(along + 6) / 60 - 0.2).rounded(.up))), stepFree: true,
                steps: [
                    Step(id: "corridor", type: first.type, instruction: first.words, distance: "\(along) m", level: level, line: line.dropLast()),
                    Step(id: "door", type: kind(side), instruction: "It is on your \(side)", level: level, line: last),
                ])
        }
        let before = metres(start.x, stairs.x), after = metres(stairs.x, end.x), total = before + after + 18
        // Out of the elevator a visitor faces the other way than off the stairs.
        let turn = (end.x > stairs.x) == stepFree ? "right" : "left"
        let up = place.level == 1, first = follow(stairs.x, " to the \(stepFree ? "elevator" : "stairs")")
        let there = out + [stairs], then = [stairs] + last
        return Way(
            lines: level == 0 ? [there, then] : [then, there], metres: total, minutes: Int((Double(total) / 60 + (stepFree ? 1.5 : 0.6)).rounded(.up)), stepFree: stepFree,
            steps: [
                Step(id: "corridor", type: first.type, instruction: first.words, distance: "\(before) m", level: level, line: there),
                Step(id: "floor", type: stepFree ? (up ? .liftUp : .liftDown) : (up ? .stairsUp : .stairsDown),
                     instruction: "\(stepFree ? "Take the elevator" : "Go \(up ? "up" : "down") the stairs") to \(up ? "Level 2" : "the ground floor")", level: level, line: [stairs]),
                Step(id: "turn", type: kind(turn), instruction: "Turn \(turn). It is on your \(side(end.x - stairs.x, end.y))", distance: "\(after) m", level: place.level, line: then),
            ])
    }
}

struct Wayfinding_Previews: PreviewProvider {
    static var previews: some View {
        KozmosThemeProvider {
            Wayfinding(start: .init(page: .place, to: "dining", level: 1))
        }
    }
}
