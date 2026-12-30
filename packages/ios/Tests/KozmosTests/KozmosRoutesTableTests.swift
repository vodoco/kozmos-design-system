#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// How routes, guidance and the assistant look, held to the one table the web,
/// iPhone and Android share: `scripts/component-looks/routes.json`.
///
/// `KozmosLooksTableTestCase` draws each part that has a shape and reads its
/// size, its colours and its mark. Words and marks on a card, and the table's
/// `measures`, how far one thing stands from another, are read here from the
/// drawing: in light left to right, and in dark right to left. A new row or a
/// new measure fails until it is read or named.
final class KozmosRoutesTableTests: KozmosLooksTableTestCase {
    override class var file: String { "routes.json" }
    override class var notDrawn: [String: String] { reasons }

    /// A row of words or of a mark, with no shape of its own.
    private static func isShapeless(_ row: Row) -> Bool {
        row.width == nil && row.height == nil && row.corner == nil && row.edge == nil && row.fill == nil
    }

    private static let reasons: [String: String] = {
        var why: [String: String] = [:]
        func name(_ rows: [String], _ reason: String) { for row in rows { why[row] = reason } }
        for (part, states) in (try? table()) ?? [:] {
            for (state, row) in states where isShapeless(row) { why["\(part) / \(state)"] = "it has no shape: its part's own test reads its words, its mark and where they stand" }
        }
        name(["RouteProgressRail / rest", "RouteProgressRail route / rest"], "it is the room its parts are in: testARailStandsAsTheTableSays reads it")
        name(["RouteProgressRail bar / rest", "RouteProgressRail travelled / done", "RouteProgressRail route bar / rest", "RouteProgressRail route leg / rest"],
             "its ends are under a dot, the disc or the visitor: testARailStandsAsTheTableSays reads its height and its ends")
        name(["Itinerary Change / rest", "RouteLocationField Clear search / query", "RouteLocationField Clear / chosen, clear", "RouteLocationField Change / chosen, change",
              "RoutingInputGroup add / rest", "RoutingInputGroup add / three points", "RoutingInputGroup remove / three points"],
             "nothing is drawn behind it: its part's own test reads its colour, where it stands and its target")
        name(["RoutePreviewPanel line / rest", "RoutePreviewPanel line / over the foot", "RouteLocationField list line / open", "RouteLocationField list action / open",
              "AICompanionPanel line / rest", "AICompanionPanel line / under the banner", "AIInputBar / rest", "WayfindingCard line / rest"],
             "a line, or a row on its list: its part's own test reads it")
        name(["RoutingInputGroup line / three points"], "there are two of them: testRoutePointsStandAsTheTableSays reads both")
        name(["RoutePreviewPanel option / rest"], "it is an option's card: testAPreviewStandsAsTheTableSays reads its width")
        name(["waiting", "failed", "no route"].map { "RoutePreviewPanel status / \($0) / corner" }, "a dashed line has a gap there: testAPreviewStandsAsTheTableSays reads its fill's")
        name(["waiting", "failed", "no route"].map { "RoutePreviewPanel status / \($0) / width" } + ["RoutePreviewPanel notice / rest / width"],
             "it is as wide as the panel less 16 at either side: testAPreviewStandsAsTheTableSays reads it")
        name(["RoutingInputGroup field / rest", "FeedbackCard comment / rest"], "its fill is the reader's own, a wash: its part's own test reads its size")
        name(["FeedbackCard thanks / sent", "FeedbackCard thanks mark / sent"], "it is drawn once Submit is pressed: testThanksStandAsTheTableSays presses it")
        name(["AIMessageList jump / rest", "AIMessageList jump / news", "AIMessageList jump dot / news"], "it comes once the thread is drawn: testAThreadStandsAsTheTableSays reads it")
        name(["AIInputBar microphone / connecting / markSize"], "a spinner turns: its colour is read, not its size")
        name(["AIMessage / long / share", "UserMessage / long / share"], "testMessagesStandAsTheTableSays reads it")
        name(["AISearchButton / rest"], "its ring is the rainbow: testAnAssistantsButtonIsTheTables reads it")
        name(["AISearchButton disc / disabled / corner"], "its ring, blended with the page, is the disc's own grey: testAnAssistantsButtonIsTheTables reads it all the way round")
        name(["AISearchButton ring / disabled"], "its disc is over it: testAnAssistantsButtonIsTheTables reads it")
        return why
    }()

    @MainActor func testRoutesAreTheTables() async throws { try await check(Self.routes) }
    @MainActor func testGuidanceIsTheTables() async throws { try await check(Self.guidance) }
    @MainActor func testRoutePanelsAreTheTables() async throws { try await check(Self.panels) }
    @MainActor func testTheAssistantIsTheTables() async throws { try await check(Self.assistant) }

    @MainActor func testEveryRowIsDrawnOrNamed() throws {
        try accountForEveryRow(Self.routes + Self.guidance + Self.panels + Self.assistant, atLeast: 176)
    }

    /// Only a route's Start has its type in this table: the text table's.
    @MainActor func testStartsTypeIsTheTextTables() throws {
        let type = try XCTUnwrap(Self.table()["RouteSummary Start"]?["start"]?.type)
        let want = try XCTUnwrap(KozmosTextTableTests.table()["RouteSummary"]?["start"])
        guard case .points(let size) = type.size, case .points(let line)? = type.line else { return XCTFail("Start's type is not in points") }
        XCTAssertEqual([size, line, CGFloat(type.weight)], [want.size, want.line, CGFloat(want.weight)])
    }

    // MARK: The parts

    private static let ground = "primitives-colors-background-0", subtle = "semantics-border-subtle"
    private static let ink = "primitives-colors-foreground-0", muted = "primitives-colors-foreground-400"
    private static let theme500 = "primitives-colors-theme-500", theme600 = "primitives-colors-theme-600"
    private static let onTheme = "components-primary-buttons-themed-button-foreground-content-idle"
    private static let ghost = "components-secondary-buttons-themed-button-foreground-content-idle"
    private static let danger = "components-secondary-buttons-danger-button-foreground-content-idle"
    private static let grey = "semantics-disabled-foreground", greyFill = "semantics-disabled-fill"
    private static let pale = "primitives-colors-background-100", input = "semantics-border-input"
    /// A block of an app's own, found by its colour.
    private static let block = "semantics-emotion-alert-fill"

    private static func own(_ height: CGFloat) -> some View { KozmosColors.semanticsEmotionAlertFill.frame(height: height) }
    private static func turn(_ type: KozmosDirectionKind, _ size: CGFloat) -> AnyView { AnyView(KozmosDirectionGlyph(type: type, size: size)) }
    private static func glyph(_ name: String, _ size: CGFloat, mirrored: Bool = false) -> AnyView { AnyView(KozmosPartMark(name, size: size, mirrored: mirrored)) }
    private static func glyph(part: String, _ size: CGFloat) -> AnyView { AnyView(KozmosPartMark(part: part, size: size)) }

    @ViewBuilder private static func summary(_ state: String) -> some View {
        let mark = { KozmosIcon("navigation-pointer-01", size: .md, color: .primary) }
        switch state {
        case "navigation":
            KozmosRouteSummary(destination: "Gate 12", locationText: "Level 1", durationText: "6 min", distanceText: "420 m", arrivalText: "14:06", onEndRoute: {}, progress: { EmptyView() })
        case "no symbol": KozmosRouteSummary(etaText: "6 min", distanceText: "420 m")
        case "end": KozmosRouteSummary(etaText: "6 min", distanceText: "420 m", onEndRoute: {}, transportModeIcon: mark)
        case "start": KozmosRouteSummary(etaText: "6 min", distanceText: "420 m", state: .preview, onStartNavigation: {}, startNavigationLabel: "Start", transportModeIcon: mark)
        default: KozmosRouteSummary(etaText: "6 min", distanceText: "420 m", transportModeIcon: mark)
        }
    }

    private static func rail(_ state: String) -> some View {
        KozmosRouteProgressRail(progress: state == "no position" ? nil : 0.3, type: .right, label: "Route",
                                waypoints: [.init(id: "l", position: 0.75, type: .liftUp, label: "Lift")], showCompletedTrack: state == "done")
    }
    private static func track(_ state: String) -> some View {
        KozmosRouteProgressRail(progress: state == "still" ? nil : 0.3, type: .straight, label: "Route",
                                waypoints: [.init(id: "l", position: 0.6, type: .liftUp, label: "Lift"), .init(id: "t", position: 0.8, type: .right, label: "Turn")],
                                activeLeg: .init(start: 0, end: 0.6), positionMode: state == "still" ? .static : .live, traveller: state == "wheelchair" ? .wheelchair : .walking)
    }

    private static var itinerary: KozmosItinerary {
        KozmosItinerary(origin: "Entrance", steps: [KozmosItineraryStep(id: "1", instruction: "Go on", type: .straight, distance: "40 m"),
                                                    KozmosItineraryStep(id: "2", instruction: "Lift up", type: .liftUp, isCurrent: true)],
                        destination: "Gate 12", onEditOrigin: {})
    }
    private static func manoeuvre(_ state: String) -> some View {
        KozmosManoeuvreCard(type: .right, instruction: "Turn right", detail: "40 m", isExpanded: state.hasPrefix("open"), onToggle: {},
                            appearance: state.hasSuffix("on the surface") ? .background : .theme) { itinerary }
            .frame(width: state == "compact" ? 336 : 370)
    }
    private static func step(_ state: String) -> some View {
        KozmosDirectionStep(type: .left, instruction: "Turn left", distance: state == "one line" ? nil : "40 m")
    }
    private static func route(_ id: String = "quickest", _ label: String = "Quickest", selected: Bool = false, available: Bool = true, warning: String? = nil) -> KozmosRouteOptionPresentation {
        KozmosRouteOptionPresentation(id: id, label: label, durationSeconds: 240, durationLabel: "4 min", distanceMetres: 250, distanceLabel: "250 m",
                                      preference: .quickest, selected: selected, available: available, warning: warning)
    }
    private static func option(_ state: String) -> some View {
        KozmosRouteOptionCard(option: route(selected: state.hasPrefix("chosen"), available: !state.hasSuffix("unavailable"),
                                            warning: state.hasPrefix("warning") ? "A lift is shut" : nil)) { _ in }
    }

    /// As tall as the preview is with room for all of it.
    private static func previewTall(_ state: String) -> CGFloat { ["waiting", "failed", "no route"].contains(state) ? 260 : 362 }
    @ViewBuilder private static func preview(_ state: String, tall: CGFloat? = nil) -> some View {
        let statuses: [String: KozmosRouteReadiness] = ["waiting": .calculating, "failed": .error, "no route": .noRoute]
        Group {
            if let status = statuses[state] {
                KozmosRoutePreviewPanel(destinationName: "Gate 12", options: [], status: status, backLabel: "Back", continueLabel: "Go", onOptionSelect: { _ in }, onBack: {},
                                        onContinue: { _ in }, statusContent: { Text("One moment") })
            } else {
                KozmosRoutePreviewPanel(destinationName: "Gate 12", options: [route(selected: state != "none chosen"), route("other", "Quiet")], status: .ready,
                                        backLabel: "Back", continueLabel: "Go", optionsCountLabel: "2 routes", onOptionSelect: { _ in }, onBack: {}, onContinue: { _ in },
                                        statusContent: { EmptyView() }, alert: { Text("A lift is shut") })
            }
        }
        .frame(height: tall ?? previewTall(state))
    }

    private static let gate = KozmosListboxOption(value: "gate", label: "Gate 12", description: "Level 1")
    private static func location(_ state: String) -> some View {
        KozmosRouteLocationField(
            label: "From", location: state.hasPrefix("chosen") ? gate : nil, query: ["query", "failed", "open"].contains(state) ? "ga" : "", options: [gate],
            status: state == "failed" ? .error : .idle, statusText: state == "failed" ? "Try again" : nil, disabled: state.hasSuffix("disabled"),
            currentPosition: KozmosListboxOption(value: "me", label: "Here"), onQueryChange: { _ in }, onSelect: { _ in }, onClear: {}, onChooseMap: {},
            onEdit: state == "chosen, change" ? {} : nil)
    }
    private static func setup(_ state: String) -> some View {
        KozmosRouteSetupPanel(ready: state != "not ready", pending: state == "waiting", title: "Set up", description: "Choose a start.", continueLabel: "Go",
                              presentation: .standalone, onContinue: {}, onClose: {}) { own(40) }
    }
    private static func arrival(_ state: String) -> some View {
        KozmosArrivalPanel(destination: "Gate 12", locationText: "Level 1", message: "Boarding soon.", actualDurationText: "6 min", actualDistanceText: "420 m",
                           durationLabel: "Time", distanceLabel: "Distance", pending: state == "waiting", presentation: .standalone) {}
    }
    private static func wayfinding(_ state: String) -> some View {
        KozmosWayfindingCard(title: "Route", onClose: state == "no close" ? nil : {}) {
            KozmosWayfindingInputRow(originValue: .constant("Entrance"), destinationValue: .constant("Gate 12"), onSwap: {})
        }
    }
    private static func routing(_ state: String) -> some View {
        KozmosRoutingInputGroup(points: [KozmosRoutePoint(id: "a", value: "Entrance")] + (state == "three points" ? [KozmosRoutePoint(id: "b", value: "Bakery")] : [])
                                    + [KozmosRoutePoint(id: "c", value: "Gate 12")], onPointChange: { _, _ in }, onSwap: {}, onAddPoint: {}, onRemovePoint: { _ in })
    }
    private static func feedback(_ state: String) -> KozmosFeedbackCard {
        KozmosFeedbackCard(title: "How was it?", description: "Tell us.", isSubmitting: state == "waiting", successMessage: "Thank you",
                           initialRating: state == "rest" ? 0 : 4, initialComment: "It was good")
    }
    @ViewBuilder private static func island(_ state: String) -> some View {
        let words = { (said: String) in Text(said).foregroundColor(KozmosInk.default) }
        KozmosDynamicIsland(state: state == "compact" ? .compact : state == "minimal" ? .minimal : .expanded,
                            expandedContent: { words("Turn right").frame(maxWidth: .infinity, minHeight: 100) },
                            compactLeading: { words("Gate 12") }, compactTrailing: { words("6 min") }, minimalContent: { words("6") })
    }
    private static func reply(_ state: String) -> some View {
        let said = ["waiting": "On it", "long": "The nearest one is on Level 1, beside the gate and the lifts, two minutes from here."]
        return KozmosAIMessage(state == "failed" ? nil : said[state] ?? "Two minutes", status: state == "failed" ? .timedOut : state == "waiting" ? .streaming : .complete,
                               timedOutLabel: "No reply")
            .environment(\.kozmosAssistantMotion, false)
    }
    private static func question(_ state: String) -> some View {
        KozmosUserMessage(state == "long" ? "And is there step-free access to it from the east entrance, near the lifts by the gate?" : "Where is it?")
    }
    private static func bar(_ state: String) -> some View {
        let voices: [String: KozmosAIVoiceState] = ["connecting": .connecting, "listening": .listening, "speaking": .speaking, "unavailable": .unavailable, "failed": .error]
        return KozmosAIInputBar(text: .constant(state == "written" ? "Where is it?" : ""), onSubmit: { _ in }, disabled: state == "disabled", onVoiceStart: {}, onVoiceEnd: {},
                                voiceState: voices[state] ?? .idle)
    }
    private static var companion: some View {
        KozmosAICompanionPanel(title: "Assistant", onClose: {}, banner: { own(40) }) { Color.clear }.frame(height: 300)
    }
    private static func thread(turns: Int) -> some View {
        KozmosAIMessageList(followLatest: false) { ForEach(0..<turns, id: \.self) { KozmosAIMessage("Turn \($0 + 1)") } }.frame(height: 240)
    }

    // MARK: Shapes and colours

    /// A drawing as wide as a phone's screen less 16 at either side.
    @MainActor private static func part<V: View>(
        _ name: String, _ state: String, height: CGFloat, within: CGRect? = nil, on: String? = nil, filled: String? = nil, fillAt: CGFloat = 1.5, also: [String] = [],
        skip: CGRect? = nil, cornerAtEnd: Bool = false, under: [CGFloat] = [2, 6, 10, 14], said: String? = nil, glyph: AnyView? = nil, markIn: CGRect? = nil,
        edged: String? = nil, @ViewBuilder _ view: @escaping @MainActor () -> V
    ) -> Drawing {
        draw(name, state, width: 370, height: height, within: within, on: on, filled: filled, fillAt: fillAt, also: also, skip: skip, cornerAtEnd: cornerAtEnd, under: under, said: said,
             glyph: glyph, markIn: markIn, edged: edged, view)
    }

    @MainActor private static var routes: [Drawing] {
        var all: [Drawing] = []
        let pointer = glyph("navigation-pointer-01", 24)
        for (state, start) in [("rest", CGFloat(12)), ("no symbol", 12), ("end", 8), ("start", 12)] {
            all.append(part("RouteSummary", state, height: 220, also: [muted, danger, "components-primary-buttons-danger-button-background-idle",
                                                                       "components-primary-buttons-danger-button-foreground-content-idle", theme500, onTheme],
                            glyph: pointer, markIn: CGRect(x: start, y: 12, width: 44, height: 58)) { summary(state) })
        }
        all.append(part("RouteSummary", "navigation", height: 220, also: [muted, danger]) { summary("navigation") })
        let end = CGRect(x: 300, y: 4, width: 66, height: 60)
        all.append(part("RouteSummary End", "end", height: 220, within: end, on: ground, under: [2, 5], glyph: glyph("x-close", 20),
                        markIn: CGRect(x: 322, y: 18, width: 32, height: 32)) { summary("end") })
        all.append(part("RouteSummary End", "navigation", height: 220, within: end, on: ground, under: [2, 5], said: "End") { summary("navigation") })
        all.append(part("RouteSummary Start", "start", height: 220, within: CGRect(x: 4, y: 70, width: 362, height: 66), on: ground, also: [onTheme], under: [2, 6, 10],
                        said: "Start", glyph: glyph("navigation-pointer-01", 20), markIn: CGRect(x: 100, y: 84, width: 76, height: 40)) { summary("start") })

        let first = CGRect(x: -2, y: 0, width: 12, height: 34), last = CGRect(x: 360, y: 0, width: 12, height: 34)
        all.append(part("RouteProgressRail start", "rest", height: 80, within: first) { rail("rest") })
        all.append(part("RouteProgressRail start", "no position", height: 80, within: first) { rail("no position") })
        all.append(part("RouteProgressRail end", "rest", height: 80, within: last, cornerAtEnd: true) { rail("rest") })
        // 27 in, 316 from one end's middle to the other's: 0.75 of it is 264.
        all.append(part("RouteProgressRail stop", "rest", height: 80, within: CGRect(x: 250, y: 0, width: 28, height: 34), glyph: turn(.liftUp, 16),
                        markIn: CGRect(x: 255, y: 8, width: 18, height: 18)) { rail("rest") })
        all.append(part("RouteProgressRail disc", "rest", height: 80, within: CGRect(x: 60, y: -2, width: 140, height: 38), glyph: turn(.right, 16),
                        markIn: CGRect(x: 112, y: 7, width: 20, height: 20)) { rail("rest") })
        // 14 in, 342 from one end to the other.
        all.append(part("RouteProgressRail route end", "rest", height: 80, within: CGRect(x: 6, y: 16, width: 16, height: 16)) { track("rest") })
        all.append(part("RouteProgressRail route point", "rest", height: 80, within: CGRect(x: 280, y: 16, width: 16, height: 16)) { track("rest") })
        for state in ["rest", "still"] {
            all.append(part("RouteProgressRail route stop", state, height: 80, within: CGRect(x: 205, y: 10, width: 28, height: 28), glyph: turn(.liftUp, 16),
                            markIn: CGRect(x: 210, y: 15, width: 18, height: 18)) { track(state) })
        }
        for (state, figure) in [("rest", "wf-walk-cycle-3"), ("wheelchair", "wheelchair-accessible")] {
            all.append(part("RouteProgressRail route visitor", state, height: 80, within: CGRect(x: 100, y: 8, width: 34, height: 32),
                            glyph: AnyView(KozmosPointrGlyph.wayfinding(figure).map { $0.painted(size: 20).frame(width: 20, height: 20) }),
                            markIn: CGRect(x: 107, y: 14.4, width: 19.2, height: 19.2)) { track(state) })
        }

        for state in ["rest", "one line"] {
            all.append(part("DirectionStep", state, height: 100, also: [muted], glyph: turn(.left, 24), markIn: CGRect(x: 14, y: 10, width: 32, height: 46)) { step(state) })
        }
        for state in ["rest", "chosen", "unavailable", "chosen, unavailable"] {
            // The words are the ink's; the distance is muted.
            all.append(part("RouteOptionCard", state, height: 130, on: state == "chosen" ? ground : nil, fillAt: state == "chosen" ? 4 : 1.5, also: [muted], glyph: glyph("clock", 16),
                            markIn: CGRect(x: 9, y: 9, width: 24, height: 28)) { option(state) })
        }
        return all
    }

    @MainActor private static var guidance: [Drawing] {
        var all: [Drawing] = []
        for (state, size) in [("large", CGFloat(40)), ("large, on the surface", 40), ("compact", 24)] {
            all.append(draw("ManoeuvreCard", state, width: state == "compact" ? 336 : 370, height: 160, also: [muted, onTheme + " 62%", "primitives-colors-background-300"], glyph: turn(.right, size),
                            markIn: CGRect(x: 14, y: 14, width: 44, height: 48)) { manoeuvre(state) })
        }
        for state in ["open", "open, on the surface"] {
            all.append(part("ManoeuvreCard", state, height: 320, also: [muted, theme600, ghost, "primitives-colors-background-300", onTheme + " 62%"], glyph: turn(.straight, 16),
                            markIn: CGRect(x: 14, y: 60, width: 26, height: 40)) { manoeuvre(state) })
        }
        for (state, height) in [("large", CGFloat(160)), ("large, on the surface", 160), ("open", 320)] {
            all.append(part("ManoeuvreCard grip", state, height: height, within: CGRect(x: 160, y: 78, width: 50, height: height - 80 - 2 * 16),
                            on: state == "large, on the surface" ? ground : theme500) { manoeuvre(state) })
        }
        let words = CGRect(x: 0, y: 0, width: 402, height: 180)
        for (state, tall) in [("compact", CGFloat(80)), ("minimal", 80), ("expanded", 240)] {
            all.append(draw("DynamicIsland", state, width: 402, height: tall, within: words, own: .dark) { island(state) })
        }
        return all
    }

    @MainActor private static var panels: [Drawing] {
        var all: [Drawing] = []
        let lots = [muted, subtle, theme500, theme600, onTheme, ghost, grey, greyFill, ink]
        let tall = previewTall("rest")
        all.append(part("RoutePreviewPanel", "rest", height: tall + 32, also: lots + ["semantics-emotion-alert-surface", "semantics-emotion-alert-on-surface"]) { preview("rest") })
        all.append(part("RoutePreviewPanel notice", "rest", height: tall + 32, within: CGRect(x: 4, y: 90, width: 362, height: 190), on: ground, said: "A lift is shut") { preview("rest") })
        for state in ["waiting", "failed", "no route"] {
            // Between its line's dashes and its words, clear of the foot.
            all.append(part("RoutePreviewPanel status", state, height: previewTall(state) + 32, within: CGRect(x: 4, y: 84, width: 362, height: 96), on: ground, also: [pale + " 40%"], said: "One moment") { preview(state) })
        }
        all.append(part("RoutePreviewPanel Back", "rest", height: tall + 32, within: CGRect(x: 4, y: tall - 70, width: 60, height: 68), on: ground, glyph: glyph("arrow-left", 20),
                        markIn: CGRect(x: 22, y: tall - 54, width: 32, height: 32)) { preview("rest") })
        for state in ["rest", "waiting", "failed", "none chosen"] {
            all.append(part("RoutePreviewPanel Continue", state, height: previewTall(state) + 32, within: CGRect(x: 66, y: previewTall(state) - 70, width: 300, height: 68), on: ground, said: "Go") { preview(state) })
        }

        for state in ["rest", "failed"] {
            all.append(part("RouteLocationField field", state, height: 140, also: [ground, muted, ink, theme600, grey, ghost, "semantics-emotion-danger-text"],
                            edged: input) { location(state) })
        }
        for state in ["chosen, clear", "chosen, change", "chosen, disabled"] {
            all.append(part("RouteLocationField place", state, height: 180, on: ground, also: [muted, ghost, grey, greyFill]) { location(state) })
        }
        all.append(part("RouteLocationField Clear", "chosen, disabled", height: 180, within: CGRect(x: 180, y: 6, width: 186, height: 100), on: ground) { location("chosen, disabled") })

        all.append(part("RouteSetupPanel", "rest", height: 300, also: [muted, block, theme500, onTheme]) { setup("rest") })
        all.append(part("RouteSetupPanel close", "rest", height: 300, within: CGRect(x: 312, y: 8.3, width: 50.3, height: 50), on: ground, glyph: glyph("x-close", 20)) { setup("rest") })
        for state in ["rest", "not ready", "waiting"] {
            all.append(part("RouteSetupPanel Continue", state, height: 300, within: CGRect(x: 8, y: 157, width: 354, height: 52), on: ground, under: [2, 6, 10], said: "Go") { setup(state) })
        }
        all.append(part("ArrivalPanel", "rest", height: 340, also: [muted, theme500, onTheme]) { arrival("rest") })
        for state in ["rest", "waiting"] {
            all.append(part("ArrivalPanel Done", state, height: 340, within: CGRect(x: 12, y: 212, width: 346, height: 58), on: ground, under: [2, 6, 10], said: "Done") { arrival(state) })
        }

        let raised = [pale + " 50%", "primitives-colors-background-200", theme600, ghost, muted, subtle]
        for state in ["rest", "no close"] {
            // A field and the swap cast a shadow of their own on the card.
            all.append(part("WayfindingCard", state, height: 220, also: raised, skip: CGRect(x: 36, y: 40, width: 334, height: 120)) { wayfinding(state) })
        }
        all.append(part("WayfindingCard close", "rest", height: 220, within: CGRect(x: 312, y: 8.3, width: 50.3, height: 50), on: ground, glyph: glyph("x-close", 20)) { wayfinding("rest") })
        all.append(part("WayfindingCard field", "rest", height: 220, within: CGRect(x: 40, y: 50, width: 325, height: 43.4), on: ground, under: [2, 5],
                        said: "Entrance") { wayfinding("no close").padding(.top, 8) })
        all.append(part("WayfindingCard swap", "rest", height: 220, within: CGRect(x: 280, y: 60, width: 76, height: 80), on: "primitives-colors-background-50", under: [2, 5], glyph: glyph("switch-vertical-01", 16),
                        markIn: CGRect(x: 308, y: 80, width: 24, height: 60)) { wayfinding("rest") })
        all.append(part("WayfindingCard start", "rest", height: 220, within: CGRect(x: 12, y: 54, width: 24, height: 40), on: ground) { wayfinding("rest") })

        let washed = [theme600, muted, subtle, "primitives-colors-background-200", ink]
        for state in ["rest", "three points"] {
            all.append(part("RoutingInputGroup", state, height: 240, also: washed + ["primitives-colors-foreground-0 5%", "primitives-colors-foreground-0 10%"]) { routing(state) })
        }
        let marks = CGRect(x: 12, y: 25, width: 24, height: 24)
        all.append(part("RoutingInputGroup start", "rest", height: 240, within: marks, on: ground, fillAt: 3) { routing("rest") })
        all.append(part("RoutingInputGroup stop", "three points", height: 240, within: marks.offsetBy(dx: 0, dy: 54), on: ground) { routing("three points") })
        all.append(part("RoutingInputGroup line", "rest", height: 240, within: CGRect(x: 12, y: 48, width: 24, height: 29), on: ground) { routing("rest") })
        all.append(part("RoutingInputGroup swap", "rest", height: 240, within: CGRect(x: 300, y: 20, width: 66, height: 72), on: ground, glyph: glyph("switch-vertical-01", 16),
                        markIn: CGRect(x: 318, y: 48, width: 26, height: 32)) { routing("rest") })

        all.append(part("FeedbackCard", "rest", height: 420, also: [muted, greyFill, grey, "semantics-data-yellow", "primitives-colors-foreground-0 5%", "primitives-colors-foreground-0 10%", input]) { feedback("rest") })
        for (state, said) in [("rest", "Submit Feedback"), ("rated", "Submit Feedback"), ("waiting", "Submitting...")] {
            all.append(part("FeedbackCard Submit", state, height: 420, within: CGRect(x: 12, y: 270, width: 346, height: 62), on: ground, under: [2, 6, 10], said: said) { feedback(state) })
        }
        return all
    }

    @MainActor private static var assistant: [Drawing] {
        var all: [Drawing] = []
        for state in ["rest", "failed", "waiting", "long"] {
            all.append(part("AIMessage", state, height: 120, also: [theme600]) { reply(state) })
        }
        all.append(part("AIMessage dot", "waiting", height: 80, within: CGRect(x: 14, y: 14, width: 10.4, height: 20)) { reply("waiting") })
        for state in ["rest", "long"] { all.append(part("UserMessage", state, height: 120) { question(state) }) }

        // The bar is the screen's own width.
        func barPart(_ name: String, _ state: String, _ within: CGRect, glyph: AnyView? = nil) -> Drawing {
            draw(name, state, width: 402, height: 110, within: within, on: ground, also: [muted, subtle], glyph: glyph,
                 markIn: glyph == nil ? nil : within.insetBy(dx: 13, dy: 16)) { bar(state) }
        }
        let field = CGRect(x: 10, y: 4, width: 277, height: 64)
        for state in ["rest", "written", "disabled"] { all.append(barPart("AIInputBar field", state, field)) }
        let send = CGRect(x: 338, y: 6, width: 52, height: 58), microphone = CGRect(x: 286, y: 6, width: 52, height: 58)
        for state in ["rest", "written", "disabled"] { all.append(barPart("AIInputBar send", state, send, glyph: glyph(part: "Send01", 20))) }
        for (state, mark) in [("rest", "Microphone01"), ("connecting", "Microphone01"), ("listening", "Microphone01"), ("speaking", "VolumeMax"),
                              ("unavailable", "MicrophoneOff01"), ("failed", "MicrophoneOff01"), ("disabled", "MicrophoneOff01")] {
            all.append(barPart("AIInputBar microphone", state, microphone, glyph: glyph(part: mark, 20)))
        }

        all.append(draw("AICompanionPanel", "rest", width: 402, height: 332, also: [subtle, block, theme600, muted, ink]) { companion })
        all.append(draw("AICompanionPanel mark", "rest", width: 402, height: 332, within: CGRect(x: 10, y: 8, width: 42, height: 54), on: ground, glyph: glyph("stars-01", 16),
                        markIn: CGRect(x: 21, y: 22, width: 22, height: 26)) { companion })
        all.append(draw("AICompanionPanel close", "rest", width: 402, height: 332, within: CGRect(x: 336, y: 6, width: 60, height: 56), on: ground, glyph: glyph("x-close", 20),
                        markIn: CGRect(x: 354, y: 24, width: 20, height: 20)) { companion })
        for state in ["rest", "disabled"] {
            all.append(draw("AISearchButton disc", state, width: 48, height: 80, also: [theme600, grey]) { KozmosAISearchButton {}.disabled(state == "disabled") })
        }
        all.append(draw("AISearchButton", "disabled", width: 48, height: 80, filled: subtle, also: [greyFill], glyph: glyph("stars-01", 16), markIn: CGRect(x: 14, y: 14, width: 20, height: 20)) {
            KozmosAISearchButton {}.disabled(true)
        })
        return all
    }

    // MARK: Where things stand

    /// One drawing of a part on the page, read from its start to its end
    /// whichever way it runs.
    @MainActor private struct Look {
        let scene: PlaceScene
        let width: CGFloat
        let direction: LayoutDirection

        var all: CGRect { CGRect(origin: .zero, size: scene.pixels.size) }
        func turned(_ area: CGRect) -> CGRect {
            direction == .leftToRight ? area : CGRect(x: width - area.maxX, y: area.minY, width: area.width, height: area.height)
        }
        private func matches(_ role: String, on ground: String, _ tolerance: Int) throws -> (UInt8, UInt8, UInt8, UInt8) -> Bool {
            try DrawnPixels.matches(KozmosLooksTableTestCase.resolve(role, on: ground, in: scene.scheme), tolerance: tolerance)
        }
        /// Where a colour is drawn.
        func box(_ role: String, on ground: String = KozmosRoutesTableTests.ground, in area: CGRect? = nil, tolerance: Int = 4) throws -> CGRect {
            let found = try scene.pixels.boundingBox(in: turned(area ?? all), where: matches(role, on: ground, tolerance))
            return turned(try XCTUnwrap(found, "no \(role) in \(area ?? all)"))
        }
        /// A button's box, found by a slice down it and one across it: where a
        /// card's pale line is blended with the page round its corner, it is
        /// the grey of a button that cannot be used.
        func block(_ role: String, on ground: String = KozmosRoutesTableTests.ground, in area: CGRect, tolerance: Int = 4) throws -> CGRect {
            let down = try box(role, on: ground, in: CGRect(x: area.minX + min(60, area.width * 0.4), y: area.minY, width: 2, height: area.height), tolerance: tolerance)
            let across = try box(role, on: ground, in: CGRect(x: area.minX, y: down.midY - 1, width: area.width, height: 2), tolerance: tolerance)
            return CGRect(x: across.minX, y: down.minY, width: across.width, height: down.height)
        }
        func has(_ role: String, on ground: String = KozmosRoutesTableTests.ground, in area: CGRect) throws -> Bool {
            try scene.pixels.boundingBox(in: turned(area), where: matches(role, on: ground, 4)) != nil
        }
        /// Inside the line round the part.
        func inside(_ role: String = "semantics-border-subtle", in area: CGRect? = nil, line: CGFloat = 1) throws -> CGRect { try box(role, in: area).insetBy(dx: line, dy: line) }
        /// The line of a role right across `area`, whose own height is no more than 3.
        func line(_ role: String = "semantics-border-subtle", in area: CGRect) throws -> CGRect {
            let runs = try scene.bands(of: role, tolerance: 4, in: turned(area)).filter { $0.height < 3 }
            return turned(try XCTUnwrap(runs.first, "no line in \(area)"))
        }

        /// A text's lines: as wide as its words, over and under them by its line.
        func text(_ said: String) throws -> CGRect {
            let found = try XCTUnwrap(scene.texts.first { $0.words == said }, "\"\(said)\" is not drawn: \(scene.texts)")
            let weights: [Int: UIFont.Weight] = [400: .regular, 500: .medium, 600: .semibold, 700: .bold]
            let wide = (said as NSString).size(withAttributes: [.font: UIFont.systemFont(ofSize: found.size, weight: weights[found.weight] ?? .regular)]).width
            let words = PlaceScene.Words(text: found, line: try XCTUnwrap(Self.lines[found.size], "a line for \(found)"))
            return turned(CGRect(x: found.x, y: words.top, width: wide, height: words.bottom - words.top))
        }
        /// The type scale's lines, and those of the parts that have their own.
        private static let lines: [CGFloat: CGFloat] = [12: 16, 14: 20, 15: 22.5, 16: 24, 17: 22, 18: 28, 20: 28, 24: 30]
        /// The same text on a line of its own height.
        func text(_ said: String, line: CGFloat) throws -> CGRect {
            let box = try text(said)
            return CGRect(x: box.minX, y: box.midY - line / 2, width: box.width, height: line)
        }

        /// A mark's own box, found by where its glyph is in it when it is
        /// drawn alone.
        func mark(_ glyph: AnyView, _ side: CGFloat, _ role: String, on ground: String = KozmosRoutesTableTests.ground, in area: CGRect) throws -> CGRect {
            let ink = try KozmosLooksTableTestCase.resolve(role, on: ground, in: scene.scheme), under = try KozmosLooksTableTestCase.resolve(ground, on: KozmosRoutesTableTests.ground, in: scene.scheme)
            let far = max(abs(Int(ink.r) - Int(under.r)), abs(Int(ink.g) - Int(under.g)), abs(Int(ink.b) - Int(under.b)))
            let isInk = DrawnPixels.matches(ink, tolerance: far / 2)
            @MainActor func color(_ p: KozmosLooksTableTestCase.Pixel) -> Color { Color(.sRGB, red: Double(p.r) / 255, green: Double(p.g) / 255, blue: Double(p.b) / 255) }
            let alone = try DrawnPixels.draw(glyph.foregroundColor(color(ink)).environment(\.kozmosIconHostInk, color(ink)).frame(width: side, height: side).background(color(under))
                .environment(\.colorScheme, scene.scheme).environment(\.layoutDirection, direction), scale: scene.pixels.scale)
            let own = try XCTUnwrap(alone.boundingBox(where: isInk), "the glyph alone")
            let drawn = try XCTUnwrap(scene.pixels.boundingBox(in: turned(area), where: isInk), "no mark of \(role) in \(area)")
            let scale = drawn.width / own.width
            return turned(CGRect(x: drawn.minX - own.minX * scale, y: drawn.minY - own.minY * scale, width: side * scale, height: side * scale))
        }

        /// A field's words, on the field's own ground, where they start:
        /// `text` reads a field's words from the field's start, not its own.
        func typed(_ said: String, _ role: String, on ground: String = KozmosRoutesTableTests.ground, in area: CGRect) throws -> CGRect {
            let ink = try KozmosLooksTableTestCase.resolve(role, on: ground, in: scene.scheme), under = try KozmosLooksTableTestCase.resolve(ground, on: KozmosRoutesTableTests.ground, in: scene.scheme)
            let far = max(abs(Int(ink.r) - Int(under.r)), abs(Int(ink.g) - Int(under.g)), abs(Int(ink.b) - Int(under.b)))
            let isInk = DrawnPixels.matches(ink, tolerance: far / 2)
            func color(_ p: KozmosLooksTableTestCase.Pixel) -> Color { Color(.sRGB, red: Double(p.r) / 255, green: Double(p.g) / 255, blue: Double(p.b) / 255) }
            let alone = try DrawnPixels.draw(Text(verbatim: said).font(.system(size: 14)).foregroundColor(color(ink)).fixedSize().background(color(under)), scale: scene.pixels.scale)
            let own = try XCTUnwrap(alone.boundingBox(where: isInk), "\"\(said)\" alone")
            let drawn = try XCTUnwrap(scene.pixels.boundingBox(in: turned(area), where: isInk), "no \"\(said)\" in \(role) in \(area)")
            XCTAssertEqual(drawn.width, own.width, accuracy: 1.1, "\"\(said)\"")
            return turned(CGRect(x: drawn.minX - own.minX, y: drawn.minY - own.minY, width: alone.size.width, height: alone.size.height))
        }

        /// How far a field's words are in it. A text field keeps its words at
        /// the app's own start, and a test's app runs left to right.
        /// `room` is what more the field keeps clear at its end.
        func start(of words: CGRect, in field: CGRect, room: CGFloat = 0) -> CGFloat {
            direction == .leftToRight ? words.minX - field.minX : field.maxX - words.maxX - room
        }

        /// A button with nothing behind its words: the size it has alone, round them.
        func ghost(_ said: String, _ button: KozmosButton) throws -> CGRect {
            let words = try text(said)
            let size = UIHostingController(rootView: button.environment(\.dynamicTypeSize, .large)).sizeThatFits(in: CGSize(width: 400, height: 200))
            return CGRect(x: words.midX - size.width / 2, y: words.midY - size.height / 2, width: size.width, height: size.height)
        }
    }

    /// What a part's test has read of its rows.
    @MainActor private final class Reading {
        let test: KozmosRoutesTableTests, part: String, scheme: ColorScheme, direction: LayoutDirection
        var read: Set<String> = []
        init(_ test: KozmosRoutesTableTests, _ part: String, _ scheme: ColorScheme, _ direction: LayoutDirection) {
            (self.test, self.part, self.scheme, self.direction) = (test, part, scheme, direction)
        }

        /// The part 16 in from the page's corner, as wide as a phone's screen.
        func draw(_ view: some View, height: CGFloat, inset: CGFloat = 16) async throws -> Look {
            let placed = view.frame(width: 402 - 2 * inset).padding(inset)
            return Look(scene: try await PlaceScene.draw(placed, width: 402, height: height, scheme: scheme, direction: direction), width: 402, direction: direction)
        }
        /// The same in a window, once it has settled and `press` is pressed.
        func settled(_ view: some View, height: CGFloat, inset: CGFloat = 16, press: String? = nil) async throws -> Look {
            let size = CGSize(width: 402, height: height)
            let whole = view.frame(width: 402 - 2 * inset).padding(inset).frame(width: size.width, height: size.height, alignment: .topLeading)
                .background(KozmosColors.primitivesColorsBackground0).ignoresSafeArea().environment(\.colorScheme, scheme).environment(\.layoutDirection, direction)
            var look: Look?
            try await test.inspectAccessibility(whole, size: size) { window in
                if let press {
                    let button = try XCTUnwrap(test.accessibilityElements(window).first { $0.accessibilityLabel == press }, "no \(press): \(test.describeAccessibility(window))")
                    XCTAssertTrue(button.accessibilityActivate(), press)
                    try await Task.sleep(nanoseconds: 500_000_000)
                }
                let format = UIGraphicsImageRendererFormat()
                format.scale = 3
                format.preferredRange = .standard
                let image = UIGraphicsImageRenderer(bounds: window.bounds, format: format).image { window.layer.render(in: $0.cgContext) }
                look = Look(scene: PlaceScene(texts: DrawnTexts.read(layersOf: window), pixels: try DrawnPixels(XCTUnwrap(image.cgImage), scale: 3), scheme: scheme), width: 402, direction: direction)
            }
            return try XCTUnwrap(look)
        }

        /// Holds what was read to the row's `measures`, its words' colour to
        /// its `words` and its mark to its `mark` and its `markSize`.
        func hold(_ name: String, in look: Look, words: CGRect? = nil, mark: CGRect? = nil, _ got: [String: CGFloat] = [:], within: CGFloat = 0.6) throws {
            let parts = name.components(separatedBy: " / ")
            let row = try XCTUnwrap(KozmosRoutesTableTests.table()[parts[0]]?[parts[1]], "\(name) is not in the table")
            let place = "\(name), \(scheme), \(direction == .leftToRight ? "left to right" : "right to left")"
            for (key, value) in got {
                guard let want = row.measures?[key] else { XCTFail("\(name) says no \(key)"); continue }
                XCTAssertEqual(value, want, accuracy: within, "\(place): \(key)")
                read.insert("\(name) / \(key)")
            }
            if let words, let role = row.words {
                let isInk = try DrawnPixels.matches(KozmosLooksTableTestCase.resolve(role, on: nil, in: look.scene.scheme), tolerance: 4)
                XCTAssertGreaterThan(look.scene.pixels.count(in: look.turned(words), where: isInk), 11, "\(place): no words in \(role)")
                read.insert("\(name) / words")
            }
            if let mark, let role = row.mark {
                let isInk = try DrawnPixels.matches(KozmosLooksTableTestCase.resolve(role, on: nil, in: look.scene.scheme), tolerance: 4)
                XCTAssertGreaterThan(look.scene.pixels.count(in: look.turned(mark), where: isInk), 11, "\(place): no mark in \(role)")
                if let size = row.markSize { XCTAssertEqual(mark.width, size, accuracy: 0.6, "\(place): its mark") }
                read.insert("\(name) / mark")
            }
        }
        /// Holds a box to the row's width, height, corner and line.
        func size(_ name: String, _ box: CGRect, line: CGRect? = nil) throws {
            let parts = name.components(separatedBy: " / ")
            let row = try XCTUnwrap(KozmosRoutesTableTests.table()[parts[0]]?[parts[1]], "\(name) is not in the table")
            if let width = row.width?.points { XCTAssertEqual(box.width, width, accuracy: 0.6, "\(name), \(scheme): wide") }
            if row.width == .room { XCTAssertEqual(box.width, 370, accuracy: 0.6, "\(name), \(scheme): wide") }
            if let height = row.height?.points { XCTAssertEqual(box.height, height, accuracy: 0.6, "\(name), \(scheme): tall") }
        }
    }

    /// Reads a component's rows both ways, and fails for what was not read of them.
    @MainActor private func reads(_ component: String, _ read: (Reading) async throws -> Void) async throws {
        for (scheme, direction) in [(ColorScheme.light, LayoutDirection.leftToRight), (.dark, .rightToLeft)] {
            let reading = Reading(self, component, scheme, direction)
            try await read(reading)
            for (part, states) in try Self.table() where part.split(separator: " ").first.map(String.init) == component {
                for (state, row) in states {
                    var named = (row.measures ?? [:]).keys.map { "\(part) / \(state) / \($0)" }
                    if Self.isShapeless(row) || Self.reasons["\(part) / \(state)"] != nil {
                        if row.words != nil { named.append("\(part) / \(state) / words") }
                        if row.mark != nil { named.append("\(part) / \(state) / mark") }
                    }
                    XCTAssertEqual(named.filter { !reading.read.contains($0) }.sorted(), [], "\(scheme): what the table says and nothing here read")
                }
            }
        }
    }

    /// What of an element a finger can press.
    @MainActor private func target(_ label: String, in view: some View) async throws -> CGSize {
        var size = CGSize.zero
        try await inspectAccessibility(view.frame(width: 370), size: CGSize(width: 402, height: 500)) { window in
            // A busy computer builds the tree late.
            for _ in 0..<30 where !accessibilityElements(window).contains(where: { $0.accessibilityLabel == label }) { try await Task.sleep(nanoseconds: 100_000_000) }
            size = try accessibilityElement(named: label, in: window).accessibilityFrame.size
        }
        return size
    }

    @MainActor func testASummaryStandsAsTheTableSays() async throws {
        let pointer = Self.glyph("navigation-pointer-01", 24)
        try await reads("RouteSummary") { r in
            for state in ["rest", "end", "start", "no symbol"] {
                let look = try await r.draw(Self.summary(state), height: 200)
                let card = try look.inside(), time = try look.text("6 min"), distance = try look.text("420 m")
                let lines = time.union(distance)
                if state == "no symbol" {
                    try r.hold("RouteSummary / no symbol", in: look, words: time, ["words": time.minX - card.minX])
                    continue
                }
                let symbol = try look.mark(pointer, 24, Self.theme600, in: CGRect(x: card.minX + 2, y: lines.minY, width: 54, height: lines.height))
                try r.hold("RouteSummary / \(state)", in: look, words: time, mark: symbol,
                           ["symbol": symbol.minX - card.minX, "words": time.minX - card.minX, "level": symbol.midY - lines.midY])
                if state == "rest" { try r.hold("RouteSummary distance / rest", in: look, words: distance, ["under": distance.minY - time.maxY]) }
                if state == "end" {
                    let end = try look.box("components-primary-buttons-danger-button-background-idle", in: card)
                    try r.hold("RouteSummary End / end", in: look, ["over": end.minY - card.minY, "end": card.maxX - end.maxX, "under": card.maxY - end.maxY])
                }
                if state == "start" {
                    let start = try look.box(Self.theme500, in: card), words = try look.text("Start")
                    let mark = try look.mark(Self.glyph("navigation-pointer-01", 20), 20, Self.onTheme, on: Self.theme500, in: CGRect(x: words.minX - 40, y: start.minY + 4, width: 38, height: start.height - 8))
                    try r.hold("RouteSummary Start / start", in: look, ["start": start.minX - card.minX, "end": card.maxX - start.maxX, "over": start.minY - lines.maxY,
                                                                        "under": card.maxY - start.maxY, "between": words.minX - mark.maxX])
                }
            }
            let look = try await r.draw(Self.summary("navigation"), height: 200)
            let card = try look.inside(), name = try look.text("Gate 12", line: 25), end = try look.box(Self.danger, in: card)
            try r.hold("RouteSummary / navigation", in: look, words: name, ["words": name.minX - card.minX])
            try r.hold("RouteSummary End / navigation", in: look, ["over": end.minY - card.minY, "end": card.maxX - end.maxX, "level": end.midY - name.midY])
            let time = try look.text("6 min"), distance = try look.text("420 m"), arrival = try look.text("14:06")
            try r.hold("RouteSummary distance / navigation", in: look, words: distance, ["after": distance.minX - time.maxX])
            let place = try look.text("Level 1")
            try r.hold("RouteSummary place / navigation", in: look, words: place)
            XCTAssertEqual(place.minY, name.maxY, accuracy: 0.6, "its lines stand one under the other")
            try r.hold("RouteSummary arrival / navigation", in: look, words: arrival, ["end": card.maxX - arrival.maxX])
        }
    }

    @MainActor func testARailStandsAsTheTableSays() async throws {
        let host = UIHostingController(rootView: Self.rail("rest"))
        XCTAssertEqual(host.sizeThatFits(in: CGSize(width: 370, height: 200)).height, try XCTUnwrap(Self.table()["RouteProgressRail"]?["rest"]?.height?.points))
        let track = UIHostingController(rootView: Self.track("rest"))
        XCTAssertEqual(track.sizeThatFits(in: CGSize(width: 370, height: 200)).height, try XCTUnwrap(Self.table()["RouteProgressRail route"]?["rest"]?.height?.points))
        try await reads("RouteProgressRail") { r in
            let look = try await r.draw(Self.rail("rest"), height: 70)
            let room = CGRect(x: 16, y: 16, width: 370, height: 34)
            // Half way up a dot of 10 it is 8.66 wide, and the bar starts 1.34
            // in: they do not touch there, as they do in the middle.
            @MainActor func ends(_ look: Look, _ role: String) throws -> CGRect {
                try look.box(role, in: CGRect(x: room.minX + 9.8, y: room.midY - 2.7, width: 350.4, height: 0.5))
            }
            let bar = try look.box(Self.pale, in: CGRect(x: 240, y: 16, width: 10, height: 34)), whole = try ends(look, Self.pale)
            try r.size("RouteProgressRail bar / rest", bar)
            try r.hold("RouteProgressRail bar / rest", in: look, ["start": whole.minX - 1.34 - room.minX, "end": room.maxX - whole.maxX - 1.34, "level": bar.midY - room.midY])
            let done = try await r.draw(Self.rail("done"), height: 70)
            let travelled = try done.box(Self.theme600, in: CGRect(x: 50, y: 16, width: 20, height: 34))
            try r.size("RouteProgressRail travelled / done", travelled)
            try r.hold("RouteProgressRail travelled / done", in: done, ["start": try ends(done, Self.theme600).minX - 1.34 - room.minX, "level": travelled.midY - room.midY])
            let first = CGRect(x: 14, y: 16, width: 12, height: 34), last = CGRect(x: 376, y: 16, width: 12, height: 34)
            let start = try look.box(Self.theme600, in: first), end = try look.box(Self.pale, in: last)
            try r.hold("RouteProgressRail start / rest", in: look, ["start": start.minX - room.minX, "level": start.midY - room.midY])
            try r.hold("RouteProgressRail end / rest", in: look, ["end": room.maxX - end.maxX, "level": end.midY - room.midY])
            let unknown = try await r.draw(Self.rail("no position"), height: 70), none = try unknown.box(Self.pale, in: first)
            try r.hold("RouteProgressRail start / no position", in: unknown, ["start": none.minX - room.minX, "level": none.midY - room.midY])
            let stop = try look.box(Self.subtle, in: CGRect(x: 262, y: 16, width: 36, height: 34)), disc = try look.box(Self.theme600, in: CGRect(x: 90, y: 14, width: 120, height: 38))
            try r.hold("RouteProgressRail stop / rest", in: look, ["level": stop.midY - room.midY])
            try r.hold("RouteProgressRail disc / rest", in: look, ["level": disc.midY - room.midY])

            let route = CGRect(x: 16, y: 16, width: 370, height: 48)
            for (state, leg) in [("rest", CGFloat(70)), ("wheelchair", 70), ("still", 70)] {
                let look = try await r.draw(Self.track(state), height: 90)
                let slice = CGRect(x: leg, y: 16, width: 8, height: 48)
                let next = try look.box("primitives-colors-background-400", in: CGRect(x: 218, y: 16, width: 34, height: 48))
                if state != "wheelchair" { try r.hold("RouteProgressRail route stop / \(state)", in: look, ["level": next.midY - route.midY]) }
                guard state != "still" else { continue }
                let visitor = try look.box(Self.theme500, in: CGRect(x: 112, y: 16, width: 40, height: 48))
                try r.hold("RouteProgressRail route visitor / \(state)", in: look, ["level": visitor.midY - route.midY])
                guard state == "rest" else { continue }
                let ends = "primitives-colors-background-500"
                let one = try look.box(ends, in: CGRect(x: 22, y: 30, width: 18, height: 20)), other = try look.box(ends, in: CGRect(x: 362, y: 30, width: 18, height: 20))
                let bar = try look.box("primitives-colors-background-300", in: CGRect(x: 262, y: 16, width: 20, height: 48)), active = try look.box(Self.theme600, in: slice)
                try r.size("RouteProgressRail route bar / rest", bar)
                try r.size("RouteProgressRail route leg / rest", active)
                // The bar's ends are under the dots, at their middles.
                try r.hold("RouteProgressRail route bar / rest", in: look, ["start": one.midX - route.minX, "end": route.maxX - other.midX, "level": bar.midY - route.midY])
                try r.hold("RouteProgressRail route leg / rest", in: look, ["level": active.midY - route.midY])
                try r.hold("RouteProgressRail route end / rest", in: look, ["level": one.midY - route.midY])
                try r.hold("RouteProgressRail route point / rest", in: look, ["level": try look.box(ends, in: CGRect(x: 296, y: 30, width: 16, height: 20)).midY - route.midY])
            }
        }
    }

    @MainActor func testAnItineraryStandsAsTheTableSays() async throws {
        let change = try await target("Change From", in: Self.itinerary)
        XCTAssertEqual(change.height, try XCTUnwrap(Self.table()["Itinerary Change"]?["rest"]?.height?.points), accuracy: 0.5)
        try await reads("Itinerary") { r in
            let look = try await r.draw(Self.itinerary, height: 320)
            let list = CGRect(x: 16, y: 16, width: 370, height: 0)
            let step = try look.text("Go on"), metres = try look.text("40 m"), current = try look.text("Lift up")
            @MainActor func mark(_ type: KozmosDirectionKind, _ role: String, _ step: CGRect) throws -> CGRect {
                try look.mark(Self.turn(type, 16), 16, role, in: CGRect(x: list.minX - 2, y: step.minY - 2, width: 40, height: 28))
            }
            let arrow = try mark(.straight, Self.muted, step)
            try r.hold("Itinerary / rest", in: look, words: step, mark: arrow, ["words": step.minX - list.minX, "between": current.minY - metres.maxY, "over": arrow.minY - step.minY])
            try r.hold("Itinerary current step / rest", in: look, words: current, mark: try mark(.liftUp, Self.theme600, current), ["words": current.minX - list.minX])
            try r.hold("Itinerary distance / rest", in: look, words: metres, ["under": metres.minY - step.maxY])
            let caption = try look.text("FROM"), origin = try look.text("Entrance"), end = try look.text("Gate 12")
            try r.hold("Itinerary caption / rest", in: look, words: caption, ["words": caption.minX - list.minX])
            try r.hold("Itinerary origin / rest", in: look, words: origin, ["words": origin.minX - list.minX])
            try r.hold("Itinerary destination / rest", in: look, words: end, ["words": end.minX - list.minX])
            let button = try look.ghost("Change", KozmosButton("Change", variant: .ghost, size: .sm) {})
            try r.hold("Itinerary Change / rest", in: look, words: try look.text("Change"), ["end": list.maxX - button.maxX])
        }
    }

    @MainActor func testAManoeuvreStandsAsTheTableSays() async throws {
        try await reads("ManoeuvreCard") { r in
            for state in ["large", "large, on the surface", "compact"] {
                let onSurface = state.hasSuffix("surface"), large = state != "compact"
                let look = try await r.draw(Self.manoeuvre(state).frame(maxWidth: .infinity, alignment: .leading), height: 150)
                let card = onSurface ? try look.inside() : try look.box(Self.theme500), ground = onSurface ? Self.ground : Self.theme500
                let words = try look.text("Turn right", line: large ? 30 : 25), detail = try look.text("40 m")
                let mark = try look.mark(Self.turn(.right, large ? 40 : 24), large ? 40 : 24, onSurface ? Self.theme600 : Self.onTheme, on: ground,
                                         in: CGRect(x: card.minX + 10, y: card.minY + 10, width: words.minX - card.minX - 12, height: 54))
                try r.hold("ManoeuvreCard / \(state)", in: look, words: words, mark: mark,
                           ["over": mark.minY - card.minY, "start": mark.minX - card.minX, "between": words.minX - mark.maxX, "foot": card.maxY - detail.maxY])
                try r.hold("ManoeuvreCard detail / \(state)", in: look, words: detail, ["under": detail.minY - words.maxY])
                if large { try grip(r, look, state, card) }
            }
            for state in ["open", "open, on the surface"] {
                let look = try await r.draw(Self.manoeuvre(state), height: 330)
                let onSurface = state.hasSuffix("surface")
                let card = onSurface ? try look.inside() : try look.box(Self.theme500)
                // Its first row is as tall as the button in it.
                let first = try look.text("FROM").union(look.ghost("Change", KozmosButton("Change", variant: .ghost, size: .sm) {}))
                let step = try look.text("Go on")
                let mark = try look.mark(Self.turn(.straight, 16), 16, onSurface ? Self.muted : Self.onTheme, on: onSurface ? Self.ground : Self.theme500,
                                         in: CGRect(x: card.minX + 14, y: step.minY - 2, width: 40, height: 28))
                try r.hold("ManoeuvreCard / \(state)", in: look, words: step, mark: mark, ["over": first.minY - card.minY, "start": first.minX - card.minX])
                if !onSurface { try grip(r, look, state, card) }
            }
        }
    }
    @MainActor private func grip(_ r: Reading, _ look: Look, _ state: String, _ card: CGRect) throws {
        let foot = CGRect(x: card.midX - 30, y: card.maxY - 14, width: 60, height: 14)
        let grip = state.hasSuffix("surface") ? try look.box("primitives-colors-background-300", in: foot) : try look.box(Self.onTheme + " 62%", on: Self.theme500, in: foot)
        try r.hold("ManoeuvreCard grip / \(state)", in: look, ["under": card.maxY - grip.maxY, "offCentre": grip.midX - card.midX])
    }

    @MainActor func testADirectionStepStandsAsTheTableSays() async throws {
        try await reads("DirectionStep") { r in
            for state in ["rest", "one line"] {
                let look = try await r.draw(Self.step(state), height: 110)
                // 12 stands at the corner's end, clear of its curve, when no line is found.
                let card = try look.inside(), words = try look.text("Turn left")
                let symbol = try look.mark(Self.turn(.left, 24), 24, Self.theme600, in: CGRect(x: card.minX + 2, y: card.minY + 4, width: 50, height: card.height - 8))
                try r.hold("DirectionStep / \(state)", in: look, words: words, mark: symbol,
                           ["symbol": symbol.minX - card.minX, "words": words.minX - card.minX, "level": symbol.midY - card.midY])
                if state == "rest" {
                    let metres = try look.text("40 m")
                    try r.hold("DirectionStep distance / rest", in: look, words: metres, ["under": metres.minY - words.maxY])
                }
            }
        }
    }

    @MainActor func testAnOptionStandsAsTheTableSays() async throws {
        try await reads("RouteOptionCard") { r in
            for state in ["rest", "chosen", "chosen, unavailable", "warning", "warning, unavailable"] {
                let look = try await r.draw(Self.option(state), height: 160)
                // Chosen, its second line is inside the first: nothing in it moves.
                let card = try look.inside(state == "chosen" ? Self.theme600 : Self.subtle)
                let label = try look.text("Quickest"), time = try look.text("4 min", line: 20), distance = try look.text("250 m")
                if state == "rest" || state == "chosen" {
                    let mark = try look.mark(Self.glyph("clock", 16), 16, Self.theme600, in: CGRect(x: card.minX + 4, y: label.minY - 1, width: label.minX - card.minX - 5, height: 22))
                    try r.hold("RouteOptionCard / \(state)", in: look, words: label, mark: mark,
                               ["over": label.minY - card.minY, "start": mark.minX - card.minX, "between": label.minX - mark.maxX])
                    try r.hold("RouteOptionCard time / \(state)", in: look, words: time, ["start": time.minX - card.minX, "under": card.maxY - time.maxY])
                    try r.hold("RouteOptionCard distance / \(state)", in: look, words: distance, ["end": card.maxX - distance.maxX])
                } else if state == "chosen, unavailable" {
                    try r.hold("RouteOptionCard time / \(state)", in: look, words: time)
                    try r.hold("RouteOptionCard distance / \(state)", in: look, words: distance)
                } else {
                    let warning = try look.text("A lift is shut")
                    try r.hold("RouteOptionCard warning / \(state)", in: look, words: warning,
                               ["over": warning.minY - time.maxY, "start": warning.minX - card.minX, "under": card.maxY - warning.maxY])
                }
            }
        }
    }

    @MainActor func testAPreviewStandsAsTheTableSays() async throws {
        let panel = CGRect(x: 16, y: 16, width: 370, height: Self.previewTall("rest"))
        try await reads("RoutePreviewPanel") { r in
            let look = try await r.draw(Self.preview("rest"), height: panel.height + 32)
            let caption = try look.text("TO"), name = try look.text("Gate 12")
            let across = CGRect(x: 150, y: name.maxY + 2, width: 20, height: 40)
            let line = try look.line(in: across), foot = try look.line(in: CGRect(x: 150, y: panel.maxY - 90, width: 20, height: 80))
            for (state, line) in [("rest", line), ("over the foot", foot)] {
                let edge = try XCTUnwrap(Self.table()["RoutePreviewPanel line"]?[state]?.edge)
                XCTAssertEqual(line.height, edge.width, accuracy: 0.3, state)
            }
            try r.hold("RoutePreviewPanel / rest", in: look, words: name, ["words": name.minX - panel.minX])
            try r.hold("RoutePreviewPanel caption / rest", in: look, words: caption, ["over": caption.minY - panel.minY, "start": caption.minX - panel.minX, "between": name.minY - caption.maxY])
            try r.hold("RoutePreviewPanel line / rest", in: look, ["under": line.minY - name.maxY])

            let label = try look.text("Quickest"), cards = CGRect(x: panel.minX, y: line.maxY + 1, width: panel.width, height: 140)
            let one = try look.box(Self.theme600, in: CGRect(x: cards.minX, y: cards.minY, width: 246, height: 130))
            let next = try look.box(Self.subtle, in: CGRect(x: one.maxX + 2, y: cards.minY, width: cards.maxX - one.maxX - 2, height: 130))
            try r.size("RoutePreviewPanel option / rest", one)
            try r.hold("RoutePreviewPanel option / rest", in: look, ["start": one.minX - panel.minX, "over": one.minY - line.maxY, "between": next.minX - one.maxX])
            XCTAssertLessThan(label.maxX, one.maxX)
            let count = try look.text("2 routes"), notice = try look.box("semantics-emotion-alert-surface", in: panel), alert = try look.text("A lift is shut")
            try r.hold("RoutePreviewPanel count / rest", in: look, words: count, ["start": count.minX - panel.minX])
            XCTAssertEqual(notice.minX - panel.minX, 16, accuracy: 0.6)
            XCTAssertEqual(panel.maxX - notice.maxX, 16, accuracy: 0.6)
            try r.hold("RoutePreviewPanel notice / rest", in: look, ["start": alert.minX - notice.minX, "over": notice.minY - count.maxY])

            let back = try look.box(Self.subtle, in: CGRect(x: panel.minX, y: foot.maxY + 1, width: 66, height: panel.maxY - foot.maxY - 1))
            try r.hold("RoutePreviewPanel Back / rest", in: look, ["start": back.minX - panel.minX, "over": back.minY - foot.maxY, "under": panel.maxY - back.maxY])
            for state in ["rest", "waiting", "failed", "none chosen"] {
                let look = try await r.draw(Self.preview(state), height: Self.previewTall(state) + 32)
                let go = try look.block(state == "rest" ? Self.theme500 : Self.greyFill, in: CGRect(x: back.maxX + 2, y: 16 + Self.previewTall(state) - 74, width: panel.maxX - back.maxX, height: 74))
                try r.hold("RoutePreviewPanel Continue / \(state)", in: look, ["after": go.minX - back.maxX, "end": panel.maxX - go.maxX])
            }
            for state in ["waiting", "failed", "no route"] {
                let look = try await r.draw(Self.preview(state), height: Self.previewTall(state) + 32)
                let words = try look.text("One moment")
                let box = try look.box(Self.subtle, in: CGRect(x: panel.minX + 2, y: line.maxY + 4, width: panel.width - 4, height: 92))
                XCTAssertEqual(box.minX - panel.minX, 16, accuracy: 0.6, state)
                XCTAssertEqual(panel.maxX - box.maxX, 16, accuracy: 0.6, state)
                try r.hold("RoutePreviewPanel status / \(state)", in: look, words: words, ["over": words.minY - box.minY - 1, "offCentre": words.midX - box.midX])
                // Its fill's corner: what of the diagonal is outside it.
                var gone: CGFloat = 0
                while gone < 20, try !look.has(Self.pale + " 40%", in: CGRect(x: box.minX + gone, y: box.minY + gone, width: 0.4, height: 0.4)) { gone += 1.0 / 3 }
                let corner = try XCTUnwrap(Self.table()["RoutePreviewPanel status"]?[state]?.corner)
                guard case .points(let want) = corner else { return XCTFail("a corner in points") }
                XCTAssertEqual(gone / 0.293, want, accuracy: 2.8, "\(state), \(r.scheme): its corner")
            }
        }
    }

    /// In a panel taller than all of it, the preview's buttons stay under its
    /// content, as the web's do: they went to the panel's foot.
    @MainActor func testAPreviewsButtonsStayUnderItsContent() async throws {
        let reading = Reading(self, "RoutePreviewPanel", .light, .leftToRight)
        for state in ["rest", "waiting"] {
            let tall = Self.previewTall(state)
            let look = try await reading.draw(Self.preview(state, tall: 500), height: 540)
            let back = try look.box(Self.subtle, in: CGRect(x: 26, y: 200, width: 40, height: 320))
            XCTAssertEqual(back.maxY, 16 + tall - 16, accuracy: 0.7, state)
        }
    }

    /// The options are as tall as the tallest of them, and in a narrow panel
    /// narrower, so the next one still shows.
    @MainActor func testAPreviewsOptionsShareTheirRow() async throws {
        for (width, wide) in [(CGFloat(370), CGFloat(224)), (280, 248 * 0.78)] {
            let panel = KozmosRoutePreviewPanel(
                destinationName: "Gate 12", options: [Self.route(selected: true, warning: "A lift is shut on the way"), Self.route("other", "Quiet")], status: .ready,
                backLabel: "Back", continueLabel: "Go", onOptionSelect: { _ in }, onBack: {}, onContinue: { _ in }
            ).frame(width: width, height: 360)
            let scene = try await PlaceScene.draw(panel, width: width, height: 360)
            let look = Look(scene: scene, width: width, direction: .leftToRight)
            let row = CGRect(x: 0, y: 84, width: width, height: 190)
            let one = try look.box(Self.theme600, in: CGRect(x: 0, y: row.minY, width: 16 + wide + 4, height: row.height))
            let next = try look.box(Self.subtle, in: CGRect(x: one.maxX + 4, y: one.minY - 10, width: width - one.maxX - 4, height: one.height + 20))
            XCTAssertEqual(one.width, wide, accuracy: 0.7, "\(width) wide")
            XCTAssertGreaterThan(one.height, 100, "the warning makes it taller")
            XCTAssertEqual(next.height, one.height, accuracy: 0.7, "\(width) wide")
            // The quiet one's time is at its own foot.
            let times = scene.texts.filter { $0.words == "4 min" }.compactMap(\.baselines.last)
            XCTAssertEqual(times.count, 2)
            XCTAssertGreaterThan(times.max() ?? 0, one.maxY - 24)
        }
    }

    /// The label's buttons share its line where there is room, and go under it
    /// together where there is none, with the field 8 under either.
    @MainActor func testALabelsButtonsWrapTogether() async throws {
        func field(_ label: String) -> some View {
            KozmosRouteLocationField(label: label, location: nil, query: "ga", options: [], onQueryChange: { _ in }, onSelect: { _ in }, onClear: {},
                                     onEdit: nil, onCancelEdit: {})
        }
        let reading = Reading(self, "RouteLocationField", .light, .leftToRight)
        let clear = KozmosButton("Clear search", variant: .ghost) {}, cancel = KozmosButton("Cancel", variant: .ghost) {}
        for (label, together) in [("From", true), ("Where your visit to the hospital starts", false)] {
            let look = try await reading.draw(field(label), height: 240)
            let words = try look.text(label), one = try look.ghost("Clear search", clear), other = try look.ghost("Cancel", cancel)
            let said = try look.text("Clear search"), box = try look.box(Self.input, in: CGRect(x: 100, y: said.maxY, width: 40, height: 60))
            XCTAssertEqual(box.minY - max(words.maxY, said.maxY), 8, accuracy: 0.7, "\(label): the field")
            XCTAssertEqual(one.midY, other.midY, accuracy: 0.6, label)
            XCTAssertEqual(other.minX - one.maxX, 8, accuracy: 0.7, label)
            if together {
                XCTAssertEqual(one.midY, words.midY, accuracy: 0.6)
                XCTAssertEqual(other.maxX, 386, accuracy: 0.7)
            } else {
                XCTAssertEqual(said.minY, words.maxY + 8, accuracy: 0.7)
                XCTAssertEqual(one.minX, 16, accuracy: 0.7)
            }
        }
    }

    /// The field stays where it was when typing starts and Clear and Cancel
    /// come (decision 321): it went down by 24. Each of the two still takes a
    /// press in 44 by 44, from 16 over the label's line to the field's edge.
    @MainActor func testTheFieldStaysWhereItWasWhenTypingStarts() async throws {
        final class Typed: ObservableObject { @Published var words = "" ; @Published var editing = false }
        struct Page: View {
            @ObservedObject var typed: Typed
            var body: some View {
                VStack(spacing: 0) {
                    KozmosRouteLocationField(label: "From", location: nil, query: typed.words, options: [], onQueryChange: { _ in }, onSelect: { _ in }, onClear: {},
                                             onEdit: nil, onCancelEdit: typed.editing ? {} : nil)
                    Spacer()
                }.frame(width: 370).padding(16)
            }
        }
        for (size, direction, cancels) in [(DynamicTypeSize.large, LayoutDirection.leftToRight, true), (.large, .rightToLeft, true), (.accessibility2, .leftToRight, false)] {
            let typed = Typed(), at = "\(size), \(direction)"
            let page = Page(typed: typed).dynamicTypeSize(size).environment(\.layoutDirection, direction)
            try await inspectAccessibility(page, size: CGSize(width: 402, height: 400)) { window in
                func field() throws -> CGRect {
                    func find(_ view: UIView) -> UITextField? { view as? UITextField ?? view.subviews.lazy.compactMap(find).first }
                    let found = try XCTUnwrap(find(window), "no field")
                    return found.convert(found.bounds, to: window)
                }
                let rest = try field()
                typed.words = "ga"
                typed.editing = cancels
                let names = ["Clear search"] + (cancels ? ["Cancel"] : [])
                for _ in 0..<30 where !names.allSatisfy({ name in accessibilityElements(window).contains { $0.accessibilityLabel == name } }) { try await Task.sleep(nanoseconds: 100_000_000) }
                window.layoutIfNeeded()
                XCTAssertEqual(try field().midY, rest.midY, accuracy: 0.4, at)
                // A field of 44 round its words; one taller than that at the larger size.
                let box = try XCTUnwrap(accessibilityElements(window).first { $0.accessibilityLabel == "Open options" }).accessibilityFrame
                for name in names {
                    let button = try accessibilityElement(named: name, in: window).accessibilityFrame
                    XCTAssertGreaterThanOrEqual(min(button.width, button.height), 43.9, "\(name), \(at)")
                    XCTAssertLessThanOrEqual(button.maxY, box.midY - 22 + 0.4, "\(name) is over the field, \(at)")
                    XCTAssertGreaterThanOrEqual(button.maxY, box.midY - box.height / 2 - 1, "\(name) ends at the field's edge, \(at)")
                }
            }
        }
    }

    @MainActor func testAPlaceToStartFromStandsAsTheTableSays() async throws {
        let clear = KozmosButton("Clear location", variant: .ghost) {}, clearSearch = KozmosButton("Clear search", variant: .ghost) {}
        try await reads("RouteLocationField") { r in
            @MainActor func field(_ look: Look, under row: CGRect, _ state: String = "rest") throws -> CGRect {
                let edge = state == "failed" ? try XCTUnwrap(Self.table()["RouteLocationField field"]?[state]?.edge?.role) : Self.input
                return try look.box(edge, in: CGRect(x: 100, y: row.maxY, width: 40, height: 60))
            }
            let rest = try await r.draw(Self.location("rest"), height: 160)
            let label = try rest.text("From")
            try r.hold("RouteLocationField label / rest", in: rest, words: label, ["under": try field(rest, under: label).minY - label.maxY])
            let off = try await r.draw(Self.location("disabled"), height: 160)
            try r.hold("RouteLocationField label / disabled", in: off, words: try off.text("From"))
            for state in ["query", "failed"] {
                let look = try await r.draw(Self.location(state), height: 200)
                let button = try look.ghost("Clear search", clearSearch), label = try look.text("From")
                try r.hold("RouteLocationField label / \(state)", in: look, words: label, ["under": try field(look, under: label, state).minY - label.maxY, "level": label.midY - button.midY])
                if state == "query" {
                    try r.hold("RouteLocationField Clear search / query", in: look, words: try look.text("Clear search"), ["end": 386 - button.maxX])
                } else {
                    try r.hold("RouteLocationField message / failed", in: look, words: try look.text("Try again"))
                }
            }
            for state in ["chosen, clear", "chosen, change", "chosen, disabled"] {
                let look = try await r.draw(Self.location(state), height: 200)
                let place = try look.inside(), label = try look.text("From"), name = try look.text("Gate 12"), more = try look.text("Level 1")
                try r.hold("RouteLocationField place / \(state)", in: look, words: name, ["words": name.minX - place.minX])
                if state != "chosen, disabled" { try r.hold("RouteLocationField place label / \(state)", in: look, words: label, ["start": label.minX - place.minX]) }
                if state == "chosen, clear" {
                    let button = try look.ghost("Clear location", clear)
                    try r.hold("RouteLocationField place description / chosen, clear", in: look, words: more, ["under": more.minY - name.maxY])
                    try r.hold("RouteLocationField Clear / chosen, clear", in: look, words: try look.text("Clear location"),
                               ["over": button.minY - place.minY, "end": place.maxX - button.maxX, "level": button.midY - label.midY])
                }
                if state == "chosen, change" {
                    let button = try look.ghost("Change", KozmosButton("Change", variant: .ghost) {})
                    try r.hold("RouteLocationField Change / chosen, change", in: look, words: try look.text("Change"), ["end": place.maxX - button.maxX, "offMiddle": button.midY - place.midY])
                }
            }

            // Its list: "ga" finds the gate, and two actions stand under it.
            let open = try await r.settled(Self.location("open"), height: 420, press: "Open options")
            let map = try open.text("Select from the map"), here = try open.text("Current position")
            XCTAssertEqual(map.midY - here.midY, 46, accuracy: 0.6, "one row of 44 to the next, 2 apart")
            let line = try open.line(in: CGRect(x: 150, y: here.minY - 30, width: 20, height: 28))
            XCTAssertEqual(line.height, 1, accuracy: 0.3)
            XCTAssertEqual(here.midY - line.minY, 22, accuracy: 0.6, "the line is over the first action")
            let list = try open.box(Self.subtle, in: CGRect(x: 14, y: map.minY - 8, width: 374, height: 20))
            let pin = try open.mark(Self.glyph("marker-pin-01", 16), 16, Self.ink, in: CGRect(x: list.minX + 4, y: map.minY - 2, width: map.minX - list.minX - 6, height: 24))
            try r.hold("RouteLocationField list action / open", in: open, words: map, mark: pin, ["mark": pin.minX - list.minX - KozmosOptionPanel.inset, "between": map.minX - pin.maxX])
        }
        for (label, state) in [("Clear search", "query"), ("Clear location", "chosen, clear"), ("Change From", "chosen, change")] {
            let size = try await target(label, in: Self.location(state))
            XCTAssertGreaterThanOrEqual(size.height, 43.9, "\(label), \(state)")
            XCTAssertGreaterThanOrEqual(size.width, 43.9, "\(label), \(state)")
        }
    }

    @MainActor func testASetupStandsAsTheTableSays() async throws {
        try await reads("RouteSetupPanel") { r in
            let look = try await r.draw(Self.setup("rest"), height: 300)
            let card = try look.inside(), title = try look.text("Set up"), words = try look.text("Choose a start.")
            try r.hold("RouteSetupPanel / rest", in: look, words: title, ["words": title.minX - card.minX])
            try r.hold("RouteSetupPanel description / rest", in: look, words: words, ["start": words.minX - card.minX])
            // Clear of the card's own corner, whose line is the same.
            let close = try look.box(Self.subtle, in: CGRect(x: card.maxX - 62, y: card.minY + 7.2, width: 54.8, height: 54))
            try r.size("RouteSetupPanel close / rest", close)
            try r.hold("RouteSetupPanel close / rest", in: look, ["over": close.minY - card.minY, "end": card.maxX - close.maxX, "level": close.midY - title.midY])
            for state in ["rest", "not ready", "waiting"] {
                let look = try await r.draw(Self.setup(state), height: 300)
                let own = try look.box(Self.block), go = try look.block(state == "rest" ? Self.theme500 : Self.greyFill, in: CGRect(x: card.minX, y: own.maxY + 1, width: card.width, height: card.maxY - own.maxY - 1))
                try r.hold("RouteSetupPanel Continue / \(state)", in: look,
                           ["start": go.minX - card.minX, "end": card.maxX - go.maxX, "over": go.minY - own.maxY, "under": card.maxY - go.maxY])
            }
        }
    }

    @MainActor func testAnArrivalStandsAsTheTableSays() async throws {
        try await reads("ArrivalPanel") { r in
            for state in ["rest", "waiting"] {
                let look = try await r.draw(Self.arrival(state), height: 340)
                let card = try look.inside(), title = try look.text("You've arrived"), gate = try look.text("Gate 12"), level = try look.text("Level 1"), message = try look.text("Boarding soon.")
                let time = try look.text("Time"), minutes = try look.text("6 min"), distance = try look.text("Distance")
                let done = try look.block(state == "rest" ? Self.theme500 : Self.greyFill, in: CGRect(x: card.minX, y: minutes.maxY + 1, width: card.width, height: card.maxY - minutes.maxY - 1))
                try r.hold("ArrivalPanel Done / \(state)", in: look,
                           ["start": done.minX - card.minX, "end": card.maxX - done.maxX, "over": done.minY - minutes.maxY, "under": card.maxY - done.maxY])
                guard state == "rest" else { continue }
                try r.hold("ArrivalPanel / rest", in: look, words: title, ["over": title.minY - card.minY, "words": title.minX - card.minX])
                try r.hold("ArrivalPanel destination / rest", in: look, words: gate, ["over": gate.minY - title.maxY])
                try r.hold("ArrivalPanel place / rest", in: look, words: level, ["under": level.minY - gate.maxY])
                try r.hold("ArrivalPanel message / rest", in: look, words: message, ["over": message.minY - level.maxY])
                try r.hold("ArrivalPanel fact label / rest", in: look, words: time, ["over": time.minY - message.maxY])
                try r.hold("ArrivalPanel fact / rest", in: look, words: minutes, ["under": minutes.minY - time.maxY, "between": distance.minX - max(time.maxX, minutes.maxX)])
            }
        }
    }

    @MainActor func testAWayfindingCardStandsAsTheTableSays() async throws {
        let close = try await target("Close navigation", in: Self.wayfinding("rest"))
        XCTAssertGreaterThanOrEqual(min(close.width, close.height), 43.9)
        try await reads("WayfindingCard") { r in
            let look = try await r.draw(Self.wayfinding("rest"), height: 230)
            let card = try look.inside(), title = try look.text("Route")
            try r.hold("WayfindingCard / rest", in: look, words: title, ["words": title.minX - card.minX])
            let bare = try await r.draw(Self.wayfinding("no close"), height: 230), alone = try bare.text("Route")
            let its = try bare.inside()
            let under = try bare.scene.bands(of: Self.pale + " 50%", tolerance: 2, in: bare.turned(CGRect(x: 180, y: alone.maxY + 4, width: 4, height: 60))).first
            XCTAssertEqual(try XCTUnwrap(under).minY - alone.maxY, 8, accuracy: 0.6, "under its title")
            try r.hold("WayfindingCard / no close", in: bare, words: alone, ["over": alone.minY - its.minY, "words": alone.minX - its.minX])
            // Clear of the card's own corner, whose line is the same.
            let button = try look.box(Self.subtle, in: CGRect(x: card.maxX - 62, y: card.minY + 7.2, width: 54.8, height: 54))
            try r.size("WayfindingCard close / rest", button)
            try r.hold("WayfindingCard close / rest", in: look, ["over": button.minY - card.minY, "end": card.maxX - button.maxX, "level": button.midY - title.midY])

            let wash = Self.pale + " 50%"
            let fields = CGRect(x: card.minX + 40, y: title.maxY + 4, width: card.width - 40, height: 110)
            let runs = try look.scene.bands(of: wash, tolerance: 2, in: look.turned(CGRect(x: 180, y: fields.minY, width: 4, height: fields.height))).filter { $0.height > 30 }
            guard runs.count == 2 else { return XCTFail("\(runs.count) fields: \(runs)") }
            XCTAssertEqual(runs[0].height, try XCTUnwrap(Self.table()["WayfindingCard field"]?["rest"]?.height?.points), accuracy: 0.6)
            let first = try look.box(wash, in: CGRect(x: fields.minX, y: runs[0].minY, width: fields.width, height: runs[0].height), tolerance: 2)
            let words = try look.typed("Entrance", Self.ink, on: wash, in: CGRect(x: first.minX + 6, y: first.minY + 6, width: 236, height: 28))
            try r.hold("WayfindingCard field / rest", in: look, ["end": card.maxX - first.maxX, "between": runs[1].minY - runs[0].maxY, "words": look.start(of: words, in: first, room: 52)], within: 0.7)
            let swap = try look.block("primitives-colors-background-200", in: CGRect(x: 304, y: fields.minY, width: 64, height: 100))
            try r.hold("WayfindingCard swap / rest", in: look, ["end": first.maxX - swap.maxX, "level": swap.midY - (runs[0].minY + runs[1].maxY) / 2])

            // The marks' own column, 16 wide.
            let column = CGRect(x: card.minX + 16, y: first.minY, width: 16, height: 88)
            let ring = try look.box(Self.theme600, in: CGRect(x: column.minX - 2, y: column.minY, width: 20, height: 30))
            let line = try look.box(Self.subtle, in: CGRect(x: column.minX - 2, y: ring.maxY + 4, width: 20, height: 20))
            let pin = try look.mark(Self.glyph("marker-pin-01", 16), 16, Self.theme600, in: CGRect(x: column.minX - 2, y: column.midY + 6, width: 20, height: 40))
            XCTAssertEqual(line.width, try XCTUnwrap(Self.table()["WayfindingCard line"]?["rest"]?.width?.points), accuracy: 0.3)
            try r.hold("WayfindingCard start / rest", in: look, ["offLine": ring.midX - column.midX])
            try r.hold("WayfindingCard line / rest", in: look, ["offLine": line.midX - column.midX])
            try r.hold("WayfindingCard pin / rest", in: look, mark: pin, ["offLine": pin.midX - column.midX, "start": pin.minX - card.minX, "between": first.minX - pin.maxX])
        }
    }

    @MainActor func testRoutePointsStandAsTheTableSays() async throws {
        for label in ["Add route point", "Remove Bakery"] {
            let size = try await target(label, in: Self.routing("three points"))
            XCTAssertGreaterThanOrEqual(min(size.width, size.height), 43.9, label)
        }
        try await reads("RoutingInputGroup") { r in
            for state in ["rest", "three points"] {
                let look = try await r.draw(Self.routing(state), height: 260)
                let card = try look.inside(), words = try look.text("Entrance"), last = try look.text("Gate 12")
                // A field's wash is the ink at 5 %, and at 10 % in dark.
                let wash = Self.ink + (r.scheme == .dark ? " 10%" : " 5%")
                let across = (from: card.minX + 34, wide: card.width - 52)
                let first = try look.box(wash, in: CGRect(x: across.from, y: words.midY - 24, width: across.wide, height: 48), tolerance: 2)
                let second = state == "rest" ? last : try look.text("Bakery")
                let next = try look.box(wash, in: CGRect(x: across.from, y: second.midY - 24, width: across.wide, height: 48), tolerance: 2)
                let plus = try look.mark(Self.glyph("plus", 16), 16, Self.muted, in: CGRect(x: card.maxX - 54, y: state == "rest" ? card.minY + 90 : card.minY + 14, width: 40, height: 60))
                try r.hold("RoutingInputGroup add / \(state)", in: look, mark: plus, ["end": card.maxX - (plus.midX + 22)])
                let end = state == "rest" ? next : try look.box(wash, in: CGRect(x: across.from, y: last.midY - 24, width: across.wide, height: 48), tolerance: 2)
                XCTAssertEqual(card.maxY - end.maxY, state == "rest" ? 64 : 16, accuracy: 0.6, "\(state): the card is as tall as its fields, or its buttons")
                // Each mark in the middle of its own field, and what is between two of them.
                let column = CGRect(x: card.minX + 14, y: 0, width: 20, height: 0)
                func beside(_ field: CGRect) -> CGRect { CGRect(x: column.minX, y: field.midY - 16, width: 20, height: 32) }
                let ring = try look.box(Self.theme600, in: beside(first), tolerance: 60)
                let pin = try look.mark(Self.glyph("marker-pin-01", 16), 16, Self.theme600, in: beside(end))
                @MainActor func between(_ above: CGRect, _ below: CGRect) throws -> CGRect { try look.box(Self.subtle, in: CGRect(x: column.minX, y: above.maxY + 2, width: 20, height: below.minY - above.maxY - 4)) }
                if state == "rest" {
                    try r.size("RoutingInputGroup field / rest", first)
                    let line = try between(ring, pin)
                    let said = try look.typed("Entrance", Self.ink, on: wash, in: first.insetBy(dx: 6, dy: 6))
                    try r.hold("RoutingInputGroup field / rest", in: look, words: said,
                               ["over": first.minY - card.minY, "after": first.minX - pin.maxX, "between": next.minY - first.maxY, "words": look.start(of: said, in: first)])
                    try r.hold("RoutingInputGroup start / rest", in: look, ["offLine": ring.midX - pin.midX, "level": ring.midY - first.midY])
                    try r.hold("RoutingInputGroup line / rest", in: look, ["over": line.minY - ring.maxY, "under": pin.minY - line.maxY])
                    try r.hold("RoutingInputGroup pin / rest", in: look, mark: pin, ["start": pin.minX - card.minX, "level": pin.midY - end.midY])
                    // Clear of the card's own corner, whose line is the same.
                    let swap = try look.block("primitives-colors-background-200", in: CGRect(x: card.maxX - 66, y: card.minY + 10, width: 60, height: 90))
                    try r.hold("RoutingInputGroup swap / rest", in: look, ["end": card.maxX - swap.maxX, "offMiddle": swap.midY - (first.minY + next.maxY) / 2])
                } else {
                    let stop = try look.box(Self.muted, in: beside(next), tolerance: 60)
                    try r.hold("RoutingInputGroup stop / three points", in: look, ["offLine": stop.midX - ring.midX, "level": stop.midY - next.midY])
                    try r.hold("RoutingInputGroup pin / three points", in: look, mark: pin, ["level": pin.midY - end.midY])
                    XCTAssertEqual(ring.midY, first.midY, accuracy: 0.6)
                    let one = try between(ring, stop), two = try between(stop, pin)
                    try r.size("RoutingInputGroup line / three points", one)
                    try r.size("RoutingInputGroup line / three points", two)
                    try r.hold("RoutingInputGroup line / three points", in: look, ["over": one.minY - ring.maxY, "under": pin.minY - two.maxY])
                    XCTAssertEqual(stop.minY - one.maxY, 8, accuracy: 0.6)
                    XCTAssertEqual(two.minY - stop.maxY, 8, accuracy: 0.6)
                    let cross = try look.mark(Self.glyph("x-close", 16), 16, Self.muted, in: CGRect(x: next.maxX + 12, y: next.minY, width: 36, height: next.height))
                    try r.hold("RoutingInputGroup remove / three points", in: look, mark: cross, ["after": cross.midX - 22 - next.maxX, "level": cross.midY - next.midY])
                }
            }
        }
    }

    /// At a larger text size the fields grow, and each mark is still in the
    /// middle of its own (decision 320), with a line 8 clear of the two it joins.
    @MainActor func testARoutesMarksFollowTheirFields() async throws {
        for size in [DynamicTypeSize.large, .accessibility2, .accessibility5] {
            let scene = try await PlaceScene.draw(Self.routing("three points").frame(width: 370).padding(16), width: 402, height: 420, textSize: size)
            let look = Look(scene: scene, width: 402, direction: .leftToRight)
            // Past the fields' words, in what each keeps clear at its end.
            let fields = try scene.bands(of: Self.ink + " 5%", tolerance: 2, in: CGRect(x: 250, y: 20, width: 3, height: 380)).filter { $0.height > 30 }
            guard fields.count == 3 else { XCTFail("\(size): \(fields.count) fields: \(fields)"); continue }
            if size == .accessibility5 { XCTAssertGreaterThan(fields[0].height, 41, "the fields grow") }
            func beside(_ field: CGRect) -> CGRect { CGRect(x: 31, y: field.midY - 12, width: 20, height: 24) }
            let marks = [try look.box(Self.theme600, in: beside(fields[0]), tolerance: 60), try look.box(Self.muted, in: beside(fields[1]), tolerance: 60),
                         try look.mark(Self.glyph("marker-pin-01", 16), 16, Self.theme600, in: beside(fields[2]))]
            for (mark, field) in zip(marks, fields) { XCTAssertEqual(mark.midY, field.midY, accuracy: 0.6, "\(size)") }
            for (above, below) in zip(marks, marks.dropFirst()) {
                let line = try look.box(Self.subtle, in: CGRect(x: 31, y: above.maxY + 2, width: 20, height: below.minY - above.maxY - 4))
                XCTAssertEqual(line.minY - above.maxY, 8, accuracy: 0.6, "\(size)")
                XCTAssertEqual(below.minY - line.maxY, 8, accuracy: 0.6, "\(size)")
            }
        }
    }

    /// The three buttons that are black in the pale edge (decision 319) are
    /// the one grey in the same edge when they cannot be used.
    @MainActor func testABlackButtonThatIsOffIsTheOneGrey() async throws {
        let tall = Self.previewTall("rest")
        for (name, view, height, area) in [
            ("the preview's Back", AnyView(Self.preview("rest")), tall + 32, CGRect(x: 28, y: 16 + tall - 64, width: 52, height: 52)),
            ("the assistant's close", AnyView(Self.companion), 340, CGRect(x: 322, y: 24, width: 52, height: 52)),
            ("wayfinding's close", AnyView(Self.wayfinding("rest")), 230, CGRect(x: 329, y: 21, width: 52, height: 52)),
        ] {
            for scheme in [ColorScheme.light, .dark] {
                let look = try await Reading(self, name, scheme, .leftToRight).draw(view.disabled(true), height: height)
                let fill = try look.block(Self.greyFill, in: area)
                XCTAssertEqual(fill.width, 42, accuracy: 0.7, "\(name), \(scheme): inside its line")
                XCTAssertEqual(fill.height, 42, accuracy: 0.7, "\(name), \(scheme): inside its line")
                XCTAssertTrue(try look.has(Self.grey, in: fill.insetBy(dx: 10, dy: 10)), "\(name), \(scheme): its mark")
                XCTAssertTrue(try look.has(Self.subtle, in: CGRect(x: fill.midX - 4, y: fill.minY - 1.2, width: 8, height: 1.4)), "\(name), \(scheme): its edge")
            }
        }
    }

    @MainActor func testFeedbackStandsAsTheTableSays() async throws {
        try await reads("FeedbackCard") { r in
            for state in ["rest", "rated", "waiting"] {
                let look = try await r.draw(Self.feedback(state), height: 420)
                let card = try look.inside(), title = try look.text("How was it?"), question = try look.text("Tell us."), comment = try look.text("It was good")
                let wash = Self.ink + (r.scheme == .dark ? " 10%" : " 5%")
                let field = try look.block(wash, in: CGRect(x: card.minX + 8, y: comment.minY - 20, width: card.width - 16, height: 110), tolerance: 2)
                let submit = try look.block(state == "rated" ? Self.theme500 : Self.greyFill, in: CGRect(x: card.minX, y: field.maxY + 2, width: card.width, height: 90))
                try r.hold("FeedbackCard Submit / \(state)", in: look,
                           ["start": submit.minX - card.minX, "end": card.maxX - submit.maxX, "over": submit.minY - field.maxY, "under": card.maxY - submit.maxY])
                guard state == "rated" else { continue }
                let written = try look.typed("It was good", Self.ink, on: wash, in: field.insetBy(dx: 8, dy: 4))
                XCTAssertEqual(written.midY - field.minY, 19, accuracy: 0.7, "the comment's first line is 20 tall and starts 9 in")
                try r.hold("FeedbackCard / rest", in: look, words: title, ["over": title.minY - card.minY, "offCentre": title.midX - card.midX])
                try r.hold("FeedbackCard question / rest", in: look, words: question, ["under": question.minY - title.maxY, "offCentre": question.midX - card.midX])
                try r.hold("FeedbackCard comment / rest", in: look, words: comment, ["start": field.minX - card.minX, "end": card.maxX - field.maxX])
                // The stars' row is 44 tall and its stars are in its middle.
                let tall = UIHostingController(rootView: KozmosRating(value: .constant(4))).sizeThatFits(in: CGSize(width: 370, height: 200)).height
                let yellow = try look.box("semantics-data-yellow", in: CGRect(x: card.minX, y: question.maxY, width: card.width, height: field.minY - question.maxY), tolerance: 30)
                try r.hold("FeedbackCard stars / rest", in: look,
                           ["over": yellow.midY - tall / 2 - question.maxY, "under": field.minY - yellow.midY - tall / 2, "offCentre": try starsMiddle(look, yellow) - card.midX], within: 1.1)
            }
            let look = try await r.settled(Self.feedback("rated"), height: 420, press: "Submit Feedback")
            let card = try look.inside(), thanks = try look.text("Thank you")
            let disc = try look.box("primitives-colors-emotional-success-800 10%", in: CGRect(x: card.midX - 40, y: card.minY + 2, width: 80, height: thanks.minY - card.minY - 4), tolerance: 2)
            let mark = try look.mark(Self.glyph(part: "CheckCircle", 24), 24, "semantics-emotion-success-text", in: disc.insetBy(dx: 6, dy: 6))
            try r.size("FeedbackCard thanks / sent", card.insetBy(dx: -1, dy: -1))
            try r.size("FeedbackCard thanks mark / sent", disc)
            try r.hold("FeedbackCard thanks / sent", in: look, words: thanks, ["offCentre": thanks.midX - card.midX])
            try r.hold("FeedbackCard thanks mark / sent", in: look, mark: mark, ["over": disc.minY - card.minY, "under": thanks.minY - disc.maxY])
        }
    }
    /// The middle of five stars of which the first four are yellow.
    @MainActor private func starsMiddle(_ look: Look, _ yellow: CGRect) throws -> CGFloat {
        let apart = (yellow.width - yellow.height) / 3
        return yellow.minX + yellow.height / 2 + 2 * apart
    }

    @MainActor func testTheIslandStandsAsTheTableSays() async throws {
        try await reads("DynamicIsland") { r in
            guard r.scheme == .light else { r.read.formUnion(["start", "end"].map { "DynamicIsland / expanded / \($0)" }); return }
            let look = try await r.draw(Self.island("expanded"), height: 220, inset: 0)
            let black = try XCTUnwrap(look.scene.pixels.boundingBox { r, g, b, _ in Int(r) + Int(g) + Int(b) < 12 })
            try r.hold("DynamicIsland / expanded", in: look, ["start": black.minX, "end": 402 - black.maxX])
        }
    }

    @MainActor func testMessagesStandAsTheTableSays() async throws {
        let room = CGRect(x: 16, y: 16, width: 370, height: 0)
        try await reads("AIMessage") { r in
            for (state, said) in [("rest", "Two minutes"), ("failed", "No reply"), ("waiting", "On it"), ("long", "")] {
                let look = try await r.draw(Self.reply(state), height: 140)
                let bubble = try look.inside()
                var got = ["start": bubble.minX - 1 - room.minX]
                if state == "long" {
                    // It takes a second line at the share, and is as wide as its longest line.
                    let share = try XCTUnwrap(Self.table()["AIMessage"]?["long"]?.share) * room.width
                    XCTAssertLessThanOrEqual(bubble.width + 2, share + 0.6)
                    XCTAssertGreaterThan(bubble.width + 2, share - 70)
                } else { got["words"] = try look.text(said).minX - bubble.minX }
                if state == "waiting" {
                    let words = try look.text(said), one = CGRect(x: bubble.minX + 14, y: bubble.minY, width: 10, height: bubble.height)
                    let first = try look.box(Self.theme600, in: one), second = try look.box(Self.theme600, in: CGRect(x: first.maxX + 1, y: one.minY, width: 10, height: one.height))
                    let dots = try look.box(Self.theme600, in: CGRect(x: bubble.minX, y: one.minY, width: words.minX - bubble.minX - 1, height: one.height))
                    got["dots"] = first.minX - bubble.minX
                    try r.hold("AIMessage dot / waiting", in: look, ["between": second.minX - first.maxX, "last": words.minX - dots.maxX], within: 0.7)
                }
                try r.hold("AIMessage / \(state)", in: look, got)
            }
        }
        try await reads("UserMessage") { r in
            for state in ["rest", "long"] {
                let look = try await r.draw(Self.question(state), height: 140)
                let bubble = try look.box(Self.theme500)
                var got = ["end": room.maxX - bubble.maxX]
                if state == "long" {
                    let share = try XCTUnwrap(Self.table()["UserMessage"]?["long"]?.share) * room.width
                    XCTAssertLessThanOrEqual(bubble.width, share + 0.6)
                    XCTAssertGreaterThan(bubble.width, share - 70)
                } else { got["words"] = try look.text("Where is it?").minX - bubble.minX }
                try r.hold("UserMessage / \(state)", in: look, got)
            }
        }
    }

    @MainActor func testABarStandsAsTheTableSays() async throws {
        let tall = try XCTUnwrap(Self.table()["AIInputBar"]?["rest"]?.height?.points)
        XCTAssertEqual(UIHostingController(rootView: Self.bar("rest")).sizeThatFits(in: CGSize(width: 402, height: 300)).height, tall, accuracy: 0.4)
        try await reads("AIInputBar") { r in
            for state in ["rest", "written", "disabled", "connecting", "listening", "speaking", "unavailable", "failed"] {
                let look = try await r.draw(Self.bar(state), height: 100, inset: 0)
                let line = try look.line(in: CGRect(x: 2, y: 0, width: 8, height: 6))
                XCTAssertEqual(line.minY, 0, accuracy: 0.3, "\(state): its line is over it")
                XCTAssertEqual(line.height, try XCTUnwrap(Self.table()["AIInputBar"]?["rest"]?.edge?.width), accuracy: 0.3, state)
                let body = CGRect(x: 0, y: line.maxY + 3, width: 402, height: 70)
                let field = try look.box(Self.subtle, in: CGRect(x: 0, y: body.minY, width: 288, height: body.height))
                let edges = ["connecting": Self.theme600, "listening": Self.theme600, "speaking": Self.theme600, "failed": "semantics-emotion-danger-text"]
                let microphone = try look.box(edges[state] ?? Self.subtle, in: CGRect(x: field.maxX + 2, y: body.minY, width: 50, height: body.height))
                try r.hold("AIInputBar microphone / \(state == "written" ? "rest" : state)", in: look, ["after": microphone.minX - field.maxX])
                guard let (words, ink, ground) = ["rest": ("Ask anything", Self.muted, Self.ground), "written": ("Where is it?", Self.ink, Self.ground), "disabled": ("Ask anything", Self.grey, Self.greyFill)][state] else { continue }
                let typed = try look.typed(words, ink, on: ground, in: field.insetBy(dx: 12, dy: 4))
                let send = try look.box(state == "written" ? Self.theme500 : Self.greyFill, in: CGRect(x: microphone.maxX + 1, y: body.minY, width: 402 - microphone.maxX - 1, height: body.height))
                try r.hold("AIInputBar field / \(state)", in: look,
                           ["over": field.minY - line.maxY, "start": field.minX, "words": look.start(of: typed, in: field) - 1])
                try r.hold("AIInputBar send / \(state)", in: look, ["end": 402 - send.maxX, "after": send.minX - microphone.maxX])
            }
        }
    }

    @MainActor func testTheAssistantsPanelStandsAsTheTableSays() async throws {
        try await reads("AICompanionPanel") { r in
            let look = try await r.draw(Self.companion, height: 320, inset: 0)
            let title = try look.text("Assistant"), own = try look.box(Self.block)
            let close = try look.box(Self.subtle, in: CGRect(x: 336, y: 2, width: 64, height: 60))
            let circle = try look.box(Self.subtle, in: CGRect(x: 8, y: 4, width: 44, height: title.maxY + 6))
            let first = try look.line(in: CGRect(x: 100, y: title.maxY + 2, width: 20, height: own.minY - title.maxY - 3))
            let second = try look.line(in: CGRect(x: 100, y: own.maxY + 2, width: 20, height: 40))
            try r.hold("AICompanionPanel / rest", in: look, words: title, ["over": close.minY, "words": title.minX])
            try r.hold("AICompanionPanel line / rest", in: look, ["under": first.minY - close.maxY])
            try r.hold("AICompanionPanel line / under the banner", in: look, ["over": own.minY - first.maxY, "under": second.minY - own.maxY])
            try r.hold("AICompanionPanel mark / rest", in: look, ["start": circle.minX, "level": circle.midY - close.midY])
            try r.hold("AICompanionPanel close / rest", in: look, ["end": 402 - close.maxX, "level": close.midY - title.midY])
        }
    }

    @MainActor func testAThreadStandsAsTheTableSays() async throws {
        let fill = "components-primary-buttons-neutral-button-background-idle", mark = "components-primary-buttons-neutral-button-foreground-content-idle"
        try await reads("AIMessageList") { r in
            let look = try await r.settled(Self.thread(turns: 6), height: 240, inset: 0)
            let first = try look.text("Turn 1"), next = try look.text("Turn 2")
            @MainActor func bubble(_ words: CGRect) throws -> CGRect { try look.box(Self.subtle, in: CGRect(x: 0, y: words.midY - 26, width: words.maxX + 30, height: 52)) }
            let one = try bubble(first), two = try bubble(next)
            try r.hold("AIMessageList / rest", in: look, ["start": one.minX, "over": one.minY, "between": two.minY - one.maxY])
            let jump = try look.box(fill, in: CGRect(x: 170, y: 170, width: 62, height: 68))
            try r.size("AIMessageList jump / rest", jump)
            let arrow = try look.mark(Self.glyph("arrow-down", 24), 24, mark, on: fill, in: jump.insetBy(dx: 9, dy: 9))
            try r.hold("AIMessageList jump / rest", in: look, mark: arrow, ["under": 240 - jump.maxY, "offCentre": jump.midX - 201])

            // Something new under it: its dot, on the same button.
            let news = try await r.draw(KozmosThreadJumpControl(label: "Jump to latest", news: "New", action: {}).padding(.top, 176).frame(maxWidth: .infinity).frame(height: 240, alignment: .top),
                                        height: 240, inset: 0)
            let same = try news.box(fill, in: CGRect(x: 170, y: 170, width: 62, height: 68))
            try r.size("AIMessageList jump / news", same)
            let its = try news.mark(Self.glyph("arrow-down", 24), 24, mark, on: fill, in: same.insetBy(dx: 9, dy: 9))
            try r.hold("AIMessageList jump / news", in: news, mark: its, ["under": 240 - same.maxY, "offCentre": same.midX - 201])
            let dot = try news.box(Self.theme600, in: CGRect(x: same.midX + 4, y: same.minY, width: 24, height: 24), tolerance: 60)
            let ring = dot.insetBy(dx: -2, dy: -2)
            try r.size("AIMessageList jump dot / news", ring)
            XCTAssertTrue(try news.has(Self.ground, in: CGRect(x: ring.minX + 0.5, y: ring.midY - 0.5, width: 1, height: 1)), "a ring of the page round it")
            try r.hold("AIMessageList jump dot / news", in: news, ["over": ring.minY - same.minY, "end": same.maxX - ring.maxX])
        }
    }

    @MainActor func testAnAssistantsButtonIsTheTables() async throws {
        for scheme in [ColorScheme.light, .dark] {
            for state in ["rest", "disabled"] {
                let scene = try await PlaceScene.draw(KozmosAISearchButton {}.disabled(state == "disabled").padding(20), width: 88, height: 88, scheme: scheme)
                let page = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
                let isPage = DrawnPixels.matches(page, tolerance: 3)
                let whole = try XCTUnwrap(scene.pixels.boundingBox { !isPage($0, $1, $2, $3) }, state)
                let row = try XCTUnwrap(Self.table()["AISearchButton"]?[state])
                XCTAssertEqual(whole.width, try XCTUnwrap(row.width?.points), accuracy: 0.7, "\(state), \(scheme)")
                XCTAssertEqual(whole.height, try XCTUnwrap(row.height?.points), accuracy: 0.7, "\(state), \(scheme)")
                XCTAssertTrue(isPage(scene.pixels.pixel(at: CGPoint(x: 23, y: 23)).r, scene.pixels.pixel(at: CGPoint(x: 23, y: 23)).g, scene.pixels.pixel(at: CGPoint(x: 23, y: 23)).b, 255), "round")
                XCTAssertGreaterThan(try scene.pixels.count(in: whole.insetBy(dx: 14, dy: 14), where: DrawnPixels.matches(Self.resolve(XCTUnwrap(row.mark), on: nil, in: scheme), tolerance: 4)), 11, "\(state): its mark")
                guard state == "disabled" else { continue }
                let inside = try XCTUnwrap(Self.table()["AISearchButton disc"]?["disabled"]?.fill)
                let isDisc = try DrawnPixels.matches(Self.resolve(inside, on: nil, in: scheme), tolerance: 4)
                // Its ring, half way across the 2.5 of it round the disc, all the way round.
                let ring = try XCTUnwrap(Self.table()["AISearchButton ring"]?["disabled"]?.fill)
                let isGrey = try DrawnPixels.matches(Self.resolve(ring, on: nil, in: scheme), tolerance: 4)
                for turn in stride(from: 0.0, to: 360, by: 30) {
                    let at = CGPoint(x: 44 + 22.8 * cos(turn * .pi / 180), y: 44 + 22.8 * sin(turn * .pi / 180)), drawn = scene.pixels.pixel(at: at)
                    XCTAssertTrue(isGrey(drawn.r, drawn.g, drawn.b, 255), "\(scheme): \(drawn) at \(turn), not \(ring)")
                    let under = scene.pixels.pixel(at: CGPoint(x: 44 + 20.5 * cos(turn * .pi / 180), y: 44 + 20.5 * sin(turn * .pi / 180)))
                    XCTAssertTrue(isDisc(under.r, under.g, under.b, 255), "\(scheme): \(under) at \(turn), not \(inside)")
                }
            }
        }
    }
}
#endif
