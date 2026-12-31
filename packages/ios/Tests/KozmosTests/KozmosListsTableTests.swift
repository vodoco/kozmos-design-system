#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// How lists, notices and navigation look, held to the one table the web,
/// iPhone and Android share: `scripts/component-looks/lists.json`.
///
/// `KozmosLooksTableTestCase` draws each part and reads its colours, its type
/// and its mark. The table's `measures`, how far one thing stands from another,
/// are read here from the drawing. A new row or a new measure fails until it is
/// read or named. What the table does not say of these parts, and the web
/// draws, is held under "Beside the table".
final class KozmosListsTableTests: KozmosLooksTableTestCase {
    override class var file: String { "lists.json" }
    override class var notDrawn: [String: String] { reasons }
    private static let reasons: [String: String] = {
        var why: [String: String] = [:]
        func name(_ rows: [String], _ reason: String) { for row in rows { why[row] = reason } }

        name(["rest", "disabled", "loading"].map { "Accordion / \($0) / height" }, "a row has no fill: testAnAccordionsRowsAreTheTables reads it")
        name(["width", "height", "corner"].map { "Pagination page / rest / \($0)" }, "a page has no fill: testPagesStandAsTheTableSays reads its size")
        name(["height", "corner"].map { "Pagination previous / rest / \($0)" }, "as a page")
        name(["Timeline / rest", "Timeline / compact", "Timeline / no time"], "testAnEventsPartsStandAsTheTableSays reads them")
        name(["Toast / narrow"], "testAToastStandsAtTheFootOfItsRoom reads it")
        name(["Dialog footer / narrow", "Dialog footer / long labels"], "testADialogsActionsAreARowThatStacksWhenItMust reads them")
        name(["Tabs / narrow"], "testTabsAreOneWidthAndFillTheirRoom reads it")
        name(["Tree row / rest", "Tree row / compact"], "testATreesRowsAreTheTables reads them")
        return why
    }()

    @MainActor func testNoticesAndQuestionsAreTheTables() async throws { try await check(Self.notices) }
    @MainActor func testPagesAreTheTables() async throws { try await check(Self.pages) }
    @MainActor func testStepsAndEventsAreTheTables() async throws { try await check(Self.steps) }

    @MainActor func testEveryRowIsDrawnOrNamed() throws {
        try accountForEveryRow(Self.notices + Self.pages + Self.steps, atLeast: 31)
        // A distance of a part's own is read by a test above, by its name.
        let named = try Set(Self.table().values.flatMap { $0.values.flatMap { ($0.measures ?? [:]).keys } })
        XCTAssertEqual(named.subtracting(Self.readHere).sorted(), [], "distances nothing here reads")
    }

    // MARK: Reading

    private static let readHere: Set = [
        "apart", "between", "bottom", "dot", "dotOffLine", "end", "level", "lineGap", "markToWords", "offCentre", "rows", "start", "under",
        "widestLessNarrowest", "words",
    ]

    /// What the table says of a part, in points.
    private func measure(_ name: String, _ part: String, _ state: String = "rest") throws -> CGFloat {
        XCTAssertTrue(Self.readHere.contains(name), "\(name) is not in the list above")
        return try XCTUnwrap(Self.table()[part]?[state]?.measures?[name], "\(part) / \(state) says no \(name)")
    }

    /// The middle of a text's line, up from its baseline by the font's own
    /// measures, and half its line over and under it.
    private struct Words {
        let text: DrawnText
        let line: CGFloat
        private var lift: CGFloat {
            let font = UIFont.systemFont(ofSize: text.size)
            return (font.ascender + font.descender) / 2
        }
        var middle: CGFloat { text.baselines[0] - lift }
        var top: CGFloat { middle - line / 2 }
        var bottom: CGFloat { text.baselines[text.baselines.count - 1] - lift + line / 2 }
    }

    /// A drawing with its texts and its pixels in the same place, on the page's
    /// own ground.
    private struct Scene {
        let texts: [DrawnText]
        let pixels: DrawnPixels
        let scheme: ColorScheme
        func words(_ said: String, line: CGFloat) throws -> Words {
            Words(text: try XCTUnwrap(texts.first { $0.words == said }, "\"\(said)\" is not drawn: \(texts)"), line: line)
        }
        /// More of the role's colour than of the page's.
        @MainActor private func isInk(_ role: String) throws -> (UInt8, UInt8, UInt8, UInt8) -> Bool {
            let ink = try DrawnPixels.resolved(XCTUnwrap(KozmosLooksTableTestCase.roles[role]), in: scheme)
            let page = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            let far = max(abs(Int(ink.r) - Int(page.r)), abs(Int(ink.g) - Int(page.g)), abs(Int(ink.b) - Int(page.b)))
            return DrawnPixels.matches(ink, tolerance: min(60, far / 2))
        }
        @MainActor func bands(of role: String, in area: CGRect) throws -> [CGRect] {
            try pixels.cropped(to: area).bands(where: isInk(role)).map { $0.offsetBy(dx: area.minX, dy: area.minY) }
        }
        @MainActor func box(of role: String, in area: CGRect) throws -> CGRect? {
            try pixels.boundingBox(in: area, where: isInk(role))
        }
    }

    @MainActor private func scene<V: View>(_ view: V, width: CGFloat, height: CGFloat, scheme: ColorScheme = .light) async throws -> Scene {
        let page = view.frame(width: width, height: height, alignment: .topLeading)
            .background(KozmosColors.primitivesColorsBackground0).ignoresSafeArea().environment(\.colorScheme, scheme)
        let drawn = try await RenderedPixels.render(page, size: CGSize(width: width, height: height))
        return Scene(texts: DrawnTexts.read(page, width: width, height: height),
                     pixels: try DrawnPixels(XCTUnwrap(drawn.image.cgImage), scale: drawn.scale), scheme: scheme)
    }

    // MARK: Notices

    @MainActor func testAnAlertsMarkAndWordsStandAsTheTableSays() async throws {
        for status in [KozmosAlert<AnyView>.KozmosAlertVariant.default, .success, .warning, .destructive] {
            let alert = KozmosAlert(variant: status) { AnyView(Group {
                KozmosAlertIcon()
                KozmosAlertContent { KozmosAlertTitle("Heads up"); KozmosAlertDescription("The venue closes at six.") }
            }) }
            let drawn = try await scene(alert, width: 320, height: 120)
            let title = try drawn.words("Heads up", line: 20), description = try drawn.words("The venue closes at six.", line: 20)
            // The icon's box is 16, and starts 16 in.
            let alone = try DrawnPixels.draw(KozmosAlertIcon(variant: status).frame(width: 16, height: 20).background(Color.white)
                .environment(\.colorScheme, .light), scale: 3)
            let isInk: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, g, b, _ in Int(r) + Int(g) + Int(b) < 560 }
            let own = try XCTUnwrap(alone.boundingBox(where: isInk))
            let mark = try XCTUnwrap(drawn.pixels.boundingBox(in: CGRect(x: 4, y: 12, width: 34, height: 32), where: isInk), "no icon")
            let box = CGRect(x: mark.minX - own.minX, y: mark.minY - own.minY, width: 16, height: 20)
            XCTAssertEqual(mark.width, own.width, accuracy: 0.4, "\(status): the icon's size")
            XCTAssertEqual(title.text.x - box.maxX, try measure("markToWords", "Alert"), accuracy: 0.7, "\(status): from the icon to the words")
            XCTAssertEqual(box.midY - title.middle, try measure("level", "Alert"), accuracy: 0.5, "\(status): the icon is level with the title")
            XCTAssertEqual(description.top - title.bottom, try measure("between", "Alert"), accuracy: 0.4, "\(status): title to description")
        }
    }

    /// GAP-561: a tile's icon, title and description stand 4 apart, as the
    /// web's and Android's; the icon stood 8 over the title.
    @MainActor func testATilesIconStandsFourOverItsTitle() async throws {
        let tile = KozmosRadioGroupItem(value: "a", label: "Map view", description: "Rooms and halls", variant: .tile, selection: .constant("")) {
            Rectangle().fill(Color(red: 1, green: 0, blue: 0)).frame(width: 24, height: 24)
        }
        let drawn = try await scene(tile, width: 200, height: 160)
        let icon = try XCTUnwrap(drawn.pixels.boundingBox(where: { r, g, b, _ in r > 200 && g < 60 && b < 60 }), "no icon")
        let title = try drawn.words("Map view", line: 20), description = try drawn.words("Rooms and halls", line: 16)
        XCTAssertEqual(title.top - icon.maxY, 4, accuracy: 0.7, "from the icon to the title")
        XCTAssertEqual(description.top - title.bottom, 4, accuracy: 0.7, "from the title to the description")
        XCTAssertEqual(icon.midX, 100, accuracy: 0.7, "in the middle, as the web's")
    }

    @MainActor func testAnAccordionsRowsAreTheTables() async throws {
        let questions = KozmosAccordion {
            KozmosAccordionItem { Self.question("a", "Where are the lifts?", open: "a"); Self.answer("a", "By the north entrance.") }
            KozmosAccordionItem(disabled: true) { Self.question("b", "Is it free?", open: "a") }
            KozmosAccordionItem { KozmosAccordionTrigger(value: "c", title: "Is it open?", selection: .constant("a"), loading: true) }
        }
        let drawn = try await scene(questions, width: 320, height: 320)
        let rules = try drawn.bands(of: "semantics-border-subtle", in: CGRect(x: 100, y: 0, width: 100, height: 320)).filter { $0.width > 90 }
        XCTAssertEqual(rules.count, 3, "a rule under each question")
        guard rules.count == 3 else { return }
        let answer = try drawn.words("By the north entrance.", line: 20)
        XCTAssertEqual(rules[0].minY - answer.bottom, try measure("under", "Accordion answer"), accuracy: 0.4, "under the answer")
        // A row is as far over its title's middle as under it.
        for (title, state, top) in [("Where are the lifts?", "rest", 0), ("Is it free?", "disabled", rules[0].maxY), ("Is it open?", "loading", rules[1].maxY)] {
            let height = try XCTUnwrap(Self.table()["Accordion"]?[state]?.height?.points)
            XCTAssertEqual(2 * (try drawn.words(title, line: 20).middle - top), height, accuracy: 0.8, "\(state): a row's height")
        }
        XCTAssertEqual(rules[1].minY - rules[0].maxY, 52, accuracy: 0.4, "a closed row")
    }

    /// An answer's grey is for words that name no colour of their own.
    @MainActor func testAnAnswersOwnColourIsKept() async throws {
        let answer = KozmosAccordionContent(value: "a", selection: .constant("a")) {
            Text("Closed today").foregroundColor(KozmosColors.primitivesColorsEmotionalDanger600)
        }
        let drawn = try await scene(answer, width: 320, height: 60)
        XCTAssertNotNil(try drawn.box(of: "primitives-colors-emotional-danger-600", in: CGRect(x: 0, y: 0, width: 320, height: 40)))
    }

    // MARK: Messages

    private final class Shown: ObservableObject {
        @Published var first = false
        @Published var second = false
    }
    private struct Toasts: View {
        @ObservedObject var shown: Shown
        var body: some View {
            ZStack {
                Color(red: 1, green: 0, blue: 1).ignoresSafeArea()
                KozmosToast(isPresented: $shown.first, title: "Place saved", description: "It is on your list.", autoDismissAfter: nil)
                KozmosToast(isPresented: $shown.second, title: "Link copied", autoDismissAfter: nil)
            }
            .environment(\.colorScheme, .light)
        }
    }

    /// The toasts in a window of a phone's size, the lowest first, each with
    /// the title it is drawn under.
    @MainActor private func toasts(in window: UIWindow) throws -> [(title: String, frame: CGRect)] {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 3
        let image = UIGraphicsImageRenderer(bounds: window.bounds, format: format).image { window.layer.render(in: $0.cgContext) }
        let pixels = try DrawnPixels(XCTUnwrap(image.cgImage), scale: 3)
        let edge = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.semanticsBorderSubtle, in: .light), tolerance: 4)
        let isToast: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, g, b, a in (r > 250 && g > 250 && b > 250) || edge(r, g, b, a) }
        let texts = DrawnTexts.read(layersOf: window)
        return pixels.bands(where: isToast).filter { $0.height > 20 }.reversed().map { band in
            (texts.first { $0.baselines[0] > band.minY && $0.baselines[0] < band.maxY }?.words ?? "", band)
        }
    }

    @MainActor func testAToastStandsAtTheFootOfItsRoom() async throws {
        let start = try measure("start", "Toast", "narrow"), end = try measure("end", "Toast", "narrow"), bottom = try measure("bottom", "Toast", "narrow")
        // A phone with a home indicator, and one with none.
        for safe in [CGFloat(34), 0] {
            let shown = Shown()
            let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
            let host = UIHostingController(rootView: Toasts(shown: shown))
            window.rootViewController = host
            window.isHidden = false
            defer { window.isHidden = true; window.rootViewController = nil }
            // What the test's own scene takes is not the phone's.
            host.additionalSafeAreaInsets.bottom = safe - window.safeAreaInsets.bottom
            func settle() async throws { try await Task.sleep(nanoseconds: 700_000_000) }
            func at(_ index: Int, _ all: [(title: String, frame: CGRect)]) throws -> (title: String, frame: CGRect) {
                XCTAssertGreaterThan(all.count, index, "\(all)")
                return try XCTUnwrap(all.dropFirst(index).first)
            }

            shown.first = true
            try await settle()
            let alone = try at(0, toasts(in: window))
            XCTAssertEqual(alone.frame.minX, start, accuracy: 0.4)
            XCTAssertEqual(390 - alone.frame.maxX, end, accuracy: 0.4)
            XCTAssertEqual(844 - safe - alone.frame.maxY, bottom, accuracy: 0.4, "from the safe area, \(safe)")

            shown.second = true
            try await settle()
            var both = try toasts(in: window)
            XCTAssertEqual(try at(0, both).title, "Link copied", "the newest is the lowest")
            XCTAssertEqual(try at(1, both).title, "Place saved")
            XCTAssertEqual(844 - safe - (try at(0, both).frame.maxY), bottom, accuracy: 0.4)
            XCTAssertEqual(try at(0, both).frame.minY - (try at(1, both).frame.maxY), 8, accuracy: 0.4, "from one to the next")

            // The older one goes, and comes again as the newest.
            shown.first = false
            try await settle()
            shown.first = true
            try await settle()
            both = try toasts(in: window)
            XCTAssertEqual(try at(0, both).title, "Place saved", "the newest is the lowest")
            XCTAssertEqual(try at(0, both).frame.minY - (try at(1, both).frame.maxY), 8, accuracy: 0.4, "from one to the next")

            // The newest goes, and the other comes down to its place.
            shown.first = false
            try await settle()
            both = try toasts(in: window)
            XCTAssertEqual(both.count, 1)
            XCTAssertEqual(844 - safe - (try at(0, both).frame.maxY), bottom, accuracy: 0.4, "down to its own place")
        }
    }

    @MainActor func testADialogsActionsAreARowThatStacksWhenItMust() async throws {
        let main = try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, in: .light)
        let other = try DrawnPixels.resolved(KozmosColors.componentsSecondaryButtonsThemedButtonForegroundContentIdle, in: .light)
        for (state, primary, secondary) in [("narrow", "Delete level", "Cancel"), ("long labels", "Delete level and its places", "Keep this level for now")] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let dialog = KozmosDialog<EmptyView>(isPresented: .constant(true), title: "Delete this level?", bodyText: "It holds places.", primaryActionTitle: primary,
                                                     secondaryActionTitle: secondary, onPrimaryAction: {}, onSecondaryAction: {})
                    .environment(\.layoutDirection, direction)
                let drawn = try await scene(dialog, width: 390, height: 844)
                // Under the words: the two buttons are all that is blue.
                let area = CGRect(x: 0, y: 380, width: 390, height: 300)
                let action = try XCTUnwrap(drawn.pixels.boundingBox(in: area, where: DrawnPixels.matches(main, tolerance: 4)), "no main button")
                let cancel = try XCTUnwrap(drawn.pixels.boundingBox(in: area, where: DrawnPixels.matches(other, tolerance: 4)), "no other button")
                let name = "\(state), \(direction)", apart = try measure("apart", "Dialog footer", state), rows = try measure("rows", "Dialog footer", state)
                // The contents end 16 inside the dialog's edge of 1, and the
                // dialog is 16 from the side.
                func fromEnd(_ box: CGRect) -> CGFloat { direction == .leftToRight ? 390 - 33 - box.maxX : box.minX - 33 }
                // The ordinary size, 16 at a label's sides, as the one beside it.
                let alone = UIHostingController(rootView: KozmosButton(primary) {}).sizeThatFits(in: CGSize(width: 390, height: 200)).width
                XCTAssertEqual(action.width, alone, accuracy: 0.6, "\(name): the main one is no larger than the other")
                XCTAssertEqual(fromEnd(action), try measure("end", "Dialog footer", state), accuracy: 0.4, "\(name): the main one is at the end")
                if rows == 1 {
                    XCTAssertEqual(action.midY, cancel.midY, accuracy: 0.4, "\(name): one row")
                    XCTAssertEqual(direction == .leftToRight ? action.minX - cancel.maxX : cancel.minX - action.maxX, apart, accuracy: 0.4, "\(name): apart")
                } else {
                    XCTAssertEqual(cancel.minY - action.maxY, apart, accuracy: 0.4, "\(name): the main one on top")
                    XCTAssertEqual(fromEnd(cancel), try measure("end", "Dialog footer", state), accuracy: 0.4, "\(name): the other at the end too")
                    XCTAssertLessThan(action.width, 324, "\(name): each as wide as its words")
                }
            }
        }
    }

    // MARK: Pages

    @MainActor func testPagesStandAsTheTableSays() async throws {
        let row = try XCTUnwrap(Self.table()["Pagination page"]?["rest"])
        let side = try XCTUnwrap(row.width?.points), tall = try XCTUnwrap(row.height?.points)
        let page = UIHostingController(rootView: KozmosPaginationLink(text: "2") {}).sizeThatFits(in: CGSize(width: 320, height: 200))
        XCTAssertEqual(page.width, side, accuracy: 0.1, "a page")
        XCTAssertEqual(page.height, tall, accuracy: 0.1, "a page")
        let previous = try XCTUnwrap(Self.table()["Pagination previous"]?["rest"]?.height?.points)
        for step in [AnyView(KozmosPaginationPrevious {}), AnyView(KozmosPaginationNext {})] {
            XCTAssertEqual(UIHostingController(rootView: step).sizeThatFits(in: CGSize(width: 320, height: 200)).height, previous, accuracy: 0.1)
        }
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            // Three pages of 44: the current one's edge is in the middle one.
            let pages = KozmosPagination {
                KozmosPaginationLink(text: "1") {}
                KozmosPaginationLink(text: "2", isActive: true) {}
                KozmosPaginationLink(text: "3") {}
            }.environment(\.layoutDirection, direction)
            let drawn = try await scene(pages, width: 360, height: 60)
            let edge = try XCTUnwrap(drawn.box(of: "primitives-colors-theme-600", in: CGRect(x: 0, y: 0, width: 360, height: 60)))
            XCTAssertEqual(edge.midX - 180, try measure("offCentre", "Pagination page"), accuracy: 0.4, "\(direction): in the middle of its room")
            // A digit is in the middle of its page.
            let apart = try measure("apart", "Pagination page")
            let one = try XCTUnwrap(drawn.texts.first { $0.words == "1" }), three = try XCTUnwrap(drawn.texts.first { $0.words == "3" })
            XCTAssertEqual(abs(three.x - one.x), 2 * (side + apart), accuracy: 1, "\(direction): from one page to the next")
        }
    }

    // MARK: Steps

    @MainActor func testAStepsLineIsLevelWithTheCirclesAndRound() async throws {
        let steps = KozmosStepper(steps: ["A", "B\nand so on", "C"], currentStep: 1)
        for scheme in [ColorScheme.light, .dark] {
            let drawn = try await scene(steps, width: 320, height: 100, scheme: scheme)
            // The first circle is a fill, 32 tall.
            let circle = try XCTUnwrap(drawn.box(of: "primitives-colors-theme-600", in: CGRect(x: 0, y: 0, width: 32, height: 40)))
            for (state, role, from) in [("done", "primitives-colors-theme-600", CGFloat(36)), ("rest", "semantics-border-subtle", 184)] {
                let line = try XCTUnwrap(drawn.box(of: role, in: CGRect(x: from, y: 0, width: 100, height: 40)), "\(scheme), \(state): no line")
                XCTAssertEqual(line.midY - 16, try measure("level", "Stepper line", state), accuracy: 0.4, "\(scheme), \(state): level with the circles")
                XCTAssertEqual(circle.midY, 16, accuracy: 0.6, "\(scheme): the circle")
                // A square end is as strong at its corner as at its middle.
                let ink = try DrawnPixels.resolved(XCTUnwrap(Self.roles[role]), in: scheme)
                let corner = drawn.pixels.pixel(at: CGPoint(x: line.minX + 0.1, y: line.minY + 0.1))
                XCTAssertFalse(DrawnPixels.matches(ink, tolerance: 12)(corner.r, corner.g, corner.b, corner.a), "\(scheme), \(state): a square end")
            }
        }
    }

    /// A label keeps to one line while there is a line to shorten beside it.
    @MainActor func testAStepsLabelTakesItsWidthBeforeTheLines() throws {
        let texts = DrawnTexts.read(KozmosStepper(steps: ["Choose destination", "Review route", "Navigate"], currentStep: 1), width: 370, height: 100)
        for label in ["Choose destination", "Review route", "Navigate"] {
            XCTAssertEqual(texts.first { $0.words == label }?.baselines.count, 1, "\"\(label)\": \(texts)")
        }
    }

    @MainActor private static func events(_ density: KozmosTimelineDensity, time: Bool) -> some View {
        KozmosTimeline(density: density) {
            ForEach(0..<3) { index in
                KozmosTimelineItem(isLast: index == 2) {
                    if time { KozmosTimelineTime("0\(index):00") }
                    KozmosTimelineTitle("Site \(index)")
                    KozmosTimelineDescription("Drawn \(index)")
                }
            }
        }
    }

    @MainActor func testAnEventsPartsStandAsTheTableSays() async throws {
        for (state, density, time) in [("rest", KozmosTimelineDensity.default, true), ("compact", .compact, true), ("no time", .default, false)] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let name = "\(state), \(direction)"
                let drawn = try await scene(Self.events(density, time: time).frame(maxWidth: .infinity, alignment: .leading).environment(\.layoutDirection, direction),
                                            width: 320, height: 420)
                // Read as if left to right: a drawing right to left is turned round.
                func fromStart(_ x: CGFloat) -> CGFloat { direction == .leftToRight ? x : 320 - x }
                let marks = direction == .leftToRight ? CGRect(x: 0, y: 0, width: 34, height: 420) : CGRect(x: 286, y: 0, width: 34, height: 420)
                let dots = try drawn.bands(of: "primitives-colors-theme-600", in: marks), lines = try drawn.bands(of: "semantics-border-subtle", in: marks)
                XCTAssertEqual(dots.count, 3, "\(name): a dot an event")
                XCTAssertEqual(lines.count, 2, "\(name): the last event has no line")
                guard dots.count == 3, lines.count == 2 else { continue }
                XCTAssertEqual(dots[0].width, 10, accuracy: 0.4, "\(name): a dot, and nothing round it")
                let first = try (0..<3).map { try time ? drawn.words("0\($0):00", line: 20) : drawn.words("Site \($0)", line: 24) }
                let title = try (0..<3).map { try drawn.words("Site \($0)", line: 24) }, last = try (0..<3).map { try drawn.words("Drawn \($0)", line: 20) }
                for index in 0..<3 {
                    XCTAssertEqual(fromStart(dots[index].midX), try measure("dot", "Timeline", state), accuracy: 0.4, "\(name): a dot's middle")
                    XCTAssertEqual(dots[index].midY - first[index].middle, try measure("dotOffLine", "Timeline", state), accuracy: 0.6, "\(name): on the first line")
                    if direction == .leftToRight {
                        XCTAssertEqual(first[index].text.x, try measure("words", "Timeline", state), accuracy: 0.7, "\(name): the words")
                    }
                    let between = try measure("between", "Timeline", state)
                    if time { XCTAssertEqual(title[index].top - first[index].bottom, between, accuracy: 0.4, "\(name): time to title") }
                    XCTAssertEqual(last[index].top - title[index].bottom, between, accuracy: 0.4, "\(name): title to words")
                    guard index < 2 else { continue }
                    let gap = try measure("lineGap", "Timeline", state)
                    XCTAssertEqual(lines[index].minY - dots[index].maxY, gap, accuracy: 0.7, "\(name): a dot to its line")
                    XCTAssertEqual(dots[index + 1].minY - lines[index].maxY, gap, accuracy: 0.7, "\(name): the line to the next dot")
                    XCTAssertEqual(first[index + 1].top - last[index].bottom, try measure("under", "Timeline", state), accuracy: 0.4, "\(name): to the next event")
                }
            }
        }
    }

    /// The dot stays on its first line's middle when the reader's text grows.
    @MainActor func testADotStaysOnItsLineAtTwiceTheTextSize() async throws {
        let size = DynamicTypeSize.accessibility3
        let view = Self.events(.default, time: true).frame(maxWidth: .infinity, alignment: .leading)
        let page = view.frame(width: 320, height: 900, alignment: .topLeading).background(Color.white).ignoresSafeArea().environment(\.colorScheme, .light)
        let texts = DrawnTexts.read(page, width: 320, height: 900, at: size)
        let drawn = try await RenderedPixels.render(page.dynamicTypeSize(size), size: CGSize(width: 320, height: 900))
        let isBlue: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, _, b, _ in Int(b) > Int(r) + 90 }
        let dots = try DrawnPixels(XCTUnwrap(drawn.image.cgImage), scale: drawn.scale).cropped(to: CGRect(x: 0, y: 0, width: 30, height: 900)).bands(where: isBlue)
        XCTAssertEqual(dots.count, 3)
        for (index, dot) in dots.enumerated() {
            let time = try XCTUnwrap(texts.first { $0.words == "0\(index):00" })
            XCTAssertGreaterThan(time.size, 25, "the text has grown")
            XCTAssertEqual(dot.midY, Words(text: time, line: 0).middle, accuracy: 0.8, "the dot of event \(index)")
        }
    }
}

// MARK: - Tabs, trees, and what the web draws beside the table

extension KozmosListsTableTests {
    /// Tabs share the list's room whatever their words, and none is cut.
    @MainActor func testTabsAreOneWidthAndFillTheirRoom() async throws {
        let names = ["Map", "Saved places", "You"]
        let area = CGRect(x: 0, y: 0, width: 370, height: 60)
        var widths: [CGFloat] = []
        for chosen in names {
            let tabs = KozmosTabsList { ForEach(names, id: \.self) { KozmosTabsTrigger(value: $0, title: $0, selection: .constant(chosen)) } }
            let drawn = try await scene(tabs.background(Color(red: 1, green: 0, blue: 1)), width: 370, height: 60)
            let track = try XCTUnwrap(drawn.pixels.boundingBox(in: area, where: DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground100, in: .light), tolerance: 2)))
            XCTAssertEqual(track.width, area.width, accuracy: 0.4, "the list fills its room")
            // The chosen tab's ground, on a row clear of its words.
            let white: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, g, b, _ in r == 255 && g == 255 && b == 255 }
            widths.append(try XCTUnwrap(drawn.pixels.boundingBox(in: CGRect(x: 0, y: 8, width: 370, height: 2), where: white), "no chosen tab").width)
            for name in names { XCTAssertEqual(drawn.texts.first { $0.words == name }?.baselines.count, 1, "\(name) is whole: \(drawn.texts)") }
        }
        XCTAssertEqual(try XCTUnwrap(widths.max()) - (try XCTUnwrap(widths.min())), try measure("widestLessNarrowest", "Tabs", "narrow"), accuracy: 0.7, "\(widths)")
        XCTAssertEqual(try Self.table()["Tabs"]?["narrow"]?.width, .room)
    }

    /// What stands beside a row's title goes under it, 4 lower, where the two do
    /// not fit in one row, and the third line is 4 under the second.
    @MainActor func testARowsTagGoesUnderALongTitleAndItsThirdLineStandsFour() async throws {
        func row(_ title: String) -> some View {
            KozmosListItem(title, description: "Two", meta: "Three").titleAddon { KozmosTag("Tag", variant: .secondary) }
        }
        func texts(_ title: String) -> [String: DrawnText] {
            Dictionary(DrawnTexts.read(row(title).frame(width: 240, alignment: .leading), width: 240, height: 200).map { ($0.words, $0) }, uniquingKeysWith: { a, _ in a })
        }
        let short = texts("Reception"), long = texts("Reception on the ground floor")
        let name = try XCTUnwrap(short["Reception"]), beside = try XCTUnwrap(short["Tag"])
        XCTAssertGreaterThan(beside.x, name.x + 40, "a tag that fits is beside the title")
        XCTAssertEqual(try XCTUnwrap(beside.baselines.first), try XCTUnwrap(name.baselines.first), accuracy: 2)
        let title = try XCTUnwrap(long["Reception on the ground floor"]), under = try XCTUnwrap(long["Tag"])
        XCTAssertEqual(title.baselines.count, 1, "the title has the row to itself")
        // Title 20 with its baseline 15 down, 4, then a tag of 24.
        XCTAssertEqual(try XCTUnwrap(under.baselines.first) - (try XCTUnwrap(title.baselines.first)), 26, accuracy: 1.5)
        let second = try XCTUnwrap(short["Two"]?.baselines.first), third = try XCTUnwrap(short["Three"]?.baselines.first)
        // Lines of 20 and 16: 5 under the second's baseline, 4 between, 12 down in the third.
        XCTAssertEqual(third - second, 5 + 4 + 12, accuracy: 1)
    }

    /// A tab is never narrower than its words: a long one takes what it needs
    /// and the others share the rest.
    @MainActor func testALongTabKeepsItsWordsAndTheOthersShareTheRest() async throws {
        for names in [["All", "Accessible places and lifts"], ["All", "Accessible places and lifts", "Me"]] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let tabs = KozmosTabsList { ForEach(names, id: \.self) { KozmosTabsTrigger(value: $0, title: $0, selection: .constant("All")) } }
                let drawn = try await scene(tabs.background(Color(red: 1, green: 0, blue: 1)).environment(\.layoutDirection, direction), width: 370, height: 60)
                for name in names {
                    let text = try XCTUnwrap(drawn.texts.first { $0.words == name }, "\(name) is cut: \(drawn.texts)")
                    XCTAssertEqual(text.baselines.count, 1, name)
                }
                let white: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, g, b, _ in r == 255 && g == 255 && b == 255 }
                // Read across its middle, clear of its rounded corners.
                let chosen = try XCTUnwrap(drawn.pixels.boundingBox(in: CGRect(x: 0, y: 21, width: 370, height: 2), where: white))
                let long = UIHostingController(rootView: KozmosTabsTrigger(value: "", title: names[1], selection: .constant("")).fixedSize()).sizeThatFits(in: CGSize(width: 900, height: 90)).width
                XCTAssertEqual(chosen.width, (370 - 8 - long) / CGFloat(names.count - 1), accuracy: 1, "\(names.count), \(direction): a short tab's share")
                XCTAssertEqual(direction == .leftToRight ? chosen.minX : 370 - chosen.maxX, 4, accuracy: 0.4, "\(direction): the first tab is at the start")
            }
        }
    }

    @MainActor func testATreesRowsAreTheTables() async throws {
        // Two levels, the second open, and a file with a note.
        let nodes = [KozmosTreeNode(id: "a", value: "Terminal", children: [KozmosTreeNode(id: "b", value: "Gate", meta: "Draft")]), KozmosTreeNode(id: "c", value: "Annexe")]
        for (state, density) in [("rest", KozmosTreeDensity.default), ("compact", .compact)] {
            let height = try XCTUnwrap(Self.table()["Tree row"]?[state]?.height?.points)
            let drawn = try await scene(KozmosTree(nodes: nodes, density: density, divided: true), width: 320, height: 200)
            let rules = try drawn.bands(of: "semantics-border-subtle", in: CGRect(x: 200, y: 0, width: 20, height: 200))
            XCTAssertEqual(rules.count, 2, "\(state): a rule a row")
            guard rules.count == 2 else { continue }
            XCTAssertEqual(rules[1].minY - rules[0].maxY, height, accuracy: 0.4, "\(state): a row")
            XCTAssertEqual(rules[0].minY, height, accuracy: 0.4, "\(state): the first row")
        }
    }

    // MARK: Beside the table

    /// A tree's folders are the grey its files are, and a note under a name
    /// makes the row no taller than its two lines and 6 over and under them.
    @MainActor func testATreesFoldersAreGreyAndItsNotesStandClose() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let drawn = try await scene(KozmosTree(nodes: [KozmosTreeNode(id: "a", value: "Terminal", children: [KozmosTreeNode(id: "b", value: "Gate")])], divided: false),
                                        width: 320, height: 60, scheme: scheme)
            let folder = CGRect(x: 30, y: 8, width: 20, height: 28)
            XCTAssertNotNil(try drawn.box(of: "primitives-colors-foreground-400", in: folder), "\(scheme): the folder")
            let blue = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: scheme)
            XCTAssertNil(drawn.pixels.boundingBox(in: CGRect(x: 0, y: 0, width: 320, height: 60), where: DrawnPixels.matches(blue, tolerance: 40)), "\(scheme): nothing blue")
        }
        let noted = [KozmosTreeNode(id: "a", value: "Terminal", meta: "Changes awaiting publish"), KozmosTreeNode(id: "b", value: "Annexe", meta: "Draft")]
        for (density, height) in [(KozmosTreeDensity.default, CGFloat(52)), (.compact, 48)] {
            let drawn = try await scene(KozmosTree(nodes: noted, density: density, divided: true, metaPlacement: .below), width: 320, height: 200)
            let rules = try drawn.bands(of: "semantics-border-subtle", in: CGRect(x: 280, y: 0, width: 20, height: 200))
            XCTAssertEqual(rules.count, 2, "\(density)")
            guard rules.count == 2 else { continue }
            XCTAssertEqual(rules[1].minY - rules[0].maxY, height, accuracy: 0.4, "\(density): a row with a note")
        }
    }

    /// The trail goes on to a new row, 8 from a word to its chevron and on to
    /// the next word, each chevron on its row's middle.
    @MainActor func testATrailWrapsWithEightBetween() async throws {
        let trail = ["Venues", "International airport", "Terminal 2", "Gates and lounges", "Gate 14"]
        for size in [DynamicTypeSize.large, .accessibility3] {
            let page = KozmosBreadcrumb(items: trail) { _ in }.frame(width: 300, height: 500, alignment: .topLeading)
                .background(Color.white).ignoresSafeArea().environment(\.colorScheme, .light)
            let texts = DrawnTexts.read(page, width: 300, height: 500, at: size)
            XCTAssertEqual(texts.map(\.words), trail, "\(size): each is drawn, in order")
            XCTAssertGreaterThan(Set(texts.map { $0.baselines[0] }).count, 1, "\(size): on more than one row")
            for text in texts { XCTAssertLessThan(text.x, 300, "\(size): \(text.words) is in the room") }
        }
        // Two words and the chevron between them, in light and right to left.
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let drawn = try await scene(KozmosBreadcrumb(items: ["HHH", "HHH"]) { _ in }.environment(\.layoutDirection, direction), width: 300, height: 40)
            let isInk: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, _, _, _ in r < 170 }
            let columns = Self.columns(of: drawn.pixels, in: CGRect(x: 0, y: 0, width: 300, height: 24), where: isInk)
            // Letters stand closer than 4; the words and the chevron do not.
            XCTAssertEqual(columns.count, 3, "\(direction): \(columns)")
            guard columns.count == 3 else { continue }
            let own = try XCTUnwrap(DrawnPixels.draw(KozmosPartMark("chevron-right", size: 14, mirrored: true).foregroundColor(.black).background(Color.white)
                .environment(\.layoutDirection, direction), scale: 3).boundingBox(where: isInk))
            // How far an H stands in from its word's edges.
            let word = try DrawnPixels.draw(Text("HHH").kozmosFont(.small).foregroundColor(.black).background(Color.white), scale: 3)
            let letters = try XCTUnwrap(word.boundingBox(where: isInk))
            let left = columns[1].minX - own.minX, right = left + 14
            XCTAssertEqual(left - (columns[0].maxX + word.size.width - letters.maxX), 8, accuracy: 0.8, "\(direction): on the chevron's left")
            XCTAssertEqual(columns[2].minX - letters.minX - right, 8, accuracy: 0.8, "\(direction): on the chevron's right")
            let mark = try XCTUnwrap(drawn.pixels.boundingBox(in: CGRect(x: columns[1].minX, y: 0, width: columns[1].width, height: 24), where: isInk))
            XCTAssertEqual(mark.midY, 10, accuracy: 0.6, "\(direction): on the row's middle")
        }
    }

    /// Runs of columns with something in them, those under 4 apart as one.
    @MainActor private static func columns(of pixels: DrawnPixels, in area: CGRect, where isInk: (UInt8, UInt8, UInt8, UInt8) -> Bool) -> [CGRect] {
        var runs: [CGRect] = []
        for x in stride(from: area.minX, to: area.maxX, by: 1 / 3) {
            guard pixels.boundingBox(in: CGRect(x: x, y: area.minY, width: 1 / 3, height: area.height), where: isInk) != nil else { continue }
            if let last = runs.last, x - last.maxX < 4 {
                runs[runs.count - 1].size.width = x + 1 / 3 - last.minX
            } else {
                runs.append(CGRect(x: x, y: area.minY, width: 1 / 3, height: area.height))
            }
        }
        return runs
    }

    /// The bar is as tall as its tiles, 64, or 72 with `inset`, and each tile
    /// takes its share of the width, 4 from the next.
    @MainActor func testTheBarIsAsTallAsItsTilesWhichShareIt() async throws {
        let items: [(icon: String, title: String)] = [("home-line", "Home"), ("search-md", "Search"), ("settings-01", "Settings")]
        func size(_ inset: Bool) -> CGSize {
            UIHostingController(rootView: KozmosBottomNavigation(selection: .constant(1), items: items, inset: inset).ignoresSafeArea())
                .sizeThatFits(in: CGSize(width: 390, height: 400))
        }
        XCTAssertEqual(size(false).height, 64, accuracy: 0.1)
        XCTAssertEqual(size(true).height, 72, accuracy: 0.1)
        let share = (390 - 2 * 8 - 2 * 4) / CGFloat(3)
        for scheme in [ColorScheme.light, .dark] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let drawn = try await scene(KozmosBottomNavigation(selection: .constant(0), items: items).environment(\.layoutDirection, direction), width: 390, height: 64, scheme: scheme)
                let fill = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground100, in: scheme)
                let tile = try XCTUnwrap(drawn.pixels.boundingBox(in: CGRect(x: 0, y: 1, width: 390, height: 63), where: DrawnPixels.matches(fill, tolerance: 1)), "no chosen tile")
                XCTAssertEqual(tile.width, share, accuracy: 0.7, "\(scheme), \(direction): its share")
                XCTAssertEqual(direction == .leftToRight ? tile.minX : 390 - tile.maxX, 8, accuracy: 0.4, "\(scheme), \(direction): 8 from the side")
                XCTAssertEqual(tile.maxY, 64, accuracy: 0.4, "\(scheme), \(direction): to the foot")
                // The icon and its word, as one, in the tile's middle.
                let mark = try XCTUnwrap(drawn.box(of: "primitives-colors-theme-600", in: CGRect(x: tile.minX, y: 2, width: tile.width, height: 34)), "no icon")
                let own = try XCTUnwrap(DrawnPixels.draw(KozmosPartMark("home-line", size: 20).foregroundColor(.black).background(Color.white), scale: 3)
                    .boundingBox(where: { r, _, _, _ in r < 170 }))
                XCTAssertEqual(mark.width, own.width, accuracy: 0.7, "\(scheme), \(direction): an icon of 20")
                XCTAssertEqual(mark.midX, tile.midX, accuracy: 0.7, "\(scheme), \(direction): in the tile's middle")
            }
        }
    }

    /// A tab's icon is 20 whatever size the app gave it, as the web's slot is.
    @MainActor func testATabsIconIsTwentyWhateverItsOwnSize() async throws {
        let isInk: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, _, _, _ in r < 170 }
        let own = try XCTUnwrap(DrawnPixels.draw(KozmosPartMark("home-line", size: 20).foregroundColor(.black).background(Color.white), scale: 3).boundingBox(where: isInk))
        for size in [KozmosIconSize.sm, .md, .lg] {
            let tabs = KozmosTabsList { KozmosTabsTrigger(value: "a", title: "Map", selection: .constant("a")) { KozmosIcon("home-line", size: size) } }
            let drawn = try await scene(tabs, width: 200, height: 80)
            let mark = try XCTUnwrap(drawn.pixels.boundingBox(in: CGRect(x: 60, y: 6, width: 80, height: 28), where: isInk), "no icon")
            XCTAssertEqual(mark.width, own.width, accuracy: 0.5, "\(size)")
            XCTAssertEqual(mark.height, own.height, accuracy: 0.5, "\(size)")
        }
    }

    /// An item's action is on its value's line, at the end, and makes the item
    /// no taller; items side by side are 24 apart.
    @MainActor func testAnActionStandsOnItsValuesLine() async throws {
        let red = Color(.sRGB, red: 1, green: 0, blue: 0, opacity: 1)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let list = KozmosDescriptionList {
                KozmosDescriptionListItem(label: "FID", value: "f-1042") { red.frame(width: 44, height: 44) }
                KozmosDescriptionListItem(label: "Level", value: "2")
            }
            .environment(\.layoutDirection, direction)
            let drawn = try await scene(list.padding(.vertical, 20), width: 320, height: 160)
            let value = try drawn.words("f-1042", line: 20), next = try drawn.words("Level", line: 16)
            let action = try XCTUnwrap(drawn.pixels.boundingBox(in: CGRect(x: 0, y: 0, width: 320, height: 160)) { r, g, b, _ in r > 240 && g < 20 && b < 20 })
            XCTAssertEqual(action.midY, value.middle, accuracy: 0.5, "\(direction): on the value's line")
            XCTAssertEqual(direction == .leftToRight ? action.maxX : 320 - action.minX, 320, accuracy: 0.4, "\(direction): at the end")
            XCTAssertEqual(next.top - value.bottom, 16, accuracy: 0.4, "\(direction): the next item is where it was")
        }
        let row = try await scene(KozmosDescriptionList(layout: .row) {
            KozmosDescriptionListItem(label: "FID") { red.frame(maxWidth: .infinity, minHeight: 10) }
            KozmosDescriptionListItem(label: "Level") { red.frame(maxWidth: .infinity, minHeight: 10) }
        }, width: 370, height: 60)
        let columns = Self.columns(of: row.pixels, in: CGRect(x: 0, y: 0, width: 370, height: 60)) { r, g, b, _ in r > 240 && g < 20 && b < 20 }
        XCTAssertEqual(columns.count, 2, "\(columns)")
        if columns.count == 2 { XCTAssertEqual(columns[1].minX - columns[0].maxX, 24, accuracy: 0.4, "side by side") }
    }
}

// MARK: - The parts

extension KozmosListsTableTests {
    private static let page = "primitives-colors-background-0", ink = "primitives-colors-foreground-0", quiet = "primitives-colors-foreground-400"

    @MainActor fileprivate static func question(_ value: String, _ title: String, open: String? = nil) -> KozmosAccordionTrigger {
        KozmosAccordionTrigger(value: value, title: title, selection: .constant(open))
    }
    @MainActor fileprivate static func answer(_ value: String, _ words: String) -> KozmosAccordionContent<Text> {
        KozmosAccordionContent(value: value, selection: .constant(value)) { Text(words) }
    }

    @MainActor static var notices: [Drawing] {
        var all: [Drawing] = []
        let alert = {
            KozmosAlert { KozmosAlertIcon(); KozmosAlertContent { KozmosAlertTitle("Heads up"); KozmosAlertDescription("The venue closes at six.") } }
        }
        all.append(draw("Alert", "rest", width: 300, height: 130, within: CGRect(x: 10, y: 10, width: 25, height: 34), on: page, words: .after,
                        also: ["semantics-border-subtle"], said: "Heads up", glyph: AnyView(KozmosPartMark("info-circle", size: 16)), alert))
        all.append(draw("Alert description", "rest", width: 300, height: 130, within: CGRect(x: 36, y: 38, width: 240, height: 22), on: page,
                        said: "The venue closes at six.", alert))
        // The mark at the end, the words before it.
        let chevron = CGRect(x: 280, y: 8, width: 20, height: 36), glyph = AnyView(KozmosPartMark("chevron-down", size: 16))
        all.append(draw("Accordion", "rest", width: 300, within: chevron, on: page, words: .before, also: ["semantics-border-subtle"], said: "Where are the lifts?",
                        glyph: glyph) { KozmosAccordion { KozmosAccordionItem { question("a", "Where are the lifts?") } } })
        all.append(draw("Accordion", "disabled", width: 300, within: chevron, on: page, words: .before, also: ["semantics-border-subtle"], said: "Where are the lifts?",
                        glyph: glyph) { KozmosAccordion { KozmosAccordionItem(disabled: true) { question("a", "Where are the lifts?") } } })
        all.append(draw("Accordion", "loading", width: 300, within: chevron, on: page, words: .before, also: ["semantics-border-subtle"], said: "Where are the lifts?") {
            KozmosAccordion { KozmosAccordionItem { KozmosAccordionTrigger(value: "a", title: "Where are the lifts?", selection: .constant(nil), loading: true) } }
        })
        all.append(draw("Accordion answer", "rest", width: 300, height: 140, within: CGRect(x: 0, y: 52, width: 300, height: 30), on: page, said: "By the north entrance.") {
            KozmosAccordion { KozmosAccordionItem { question("a", "Where are the lifts?", open: "a"); answer("a", "By the north entrance.") } }
        })
        return all
    }

    @MainActor static var pages: [Drawing] {
        var all: [Drawing] = []
        all.append(draw("Pagination page", "rest", width: 44, within: CGRect(x: 2, y: 2, width: 40, height: 40), on: page, said: "2") { KozmosPaginationLink(text: "2") {} })
        all.append(draw("Pagination page", "current", width: 44, said: "2") { KozmosPaginationLink(text: "2", isActive: true) {} })
        all.append(draw("Pagination page", "disabled", width: 44, filled: "semantics-disabled-fill", said: "2") { KozmosPaginationLink(text: "2") {}.disabled(true) })
        let chevron = CGRect(x: 6, y: 6, width: 22, height: 32), glyph = AnyView(KozmosPartMark("chevron-left", size: 16))
        all.append(draw("Pagination previous", "rest", width: 140, within: chevron, on: page, words: .after, said: "Previous", glyph: glyph) {
            HStack { KozmosPaginationPrevious {}; Spacer(minLength: 0) }
        })
        all.append(draw("Pagination previous", "disabled", width: 140, filled: "semantics-disabled-fill", said: "Previous") {
            HStack { KozmosPaginationPrevious {}.disabled(true); Spacer(minLength: 0) }
        })
        all.append(draw("Pagination more pages", "rest", width: 36, within: CGRect(x: 0, y: 0, width: 36, height: 36), on: page,
                        glyph: AnyView(KozmosPartMark(part: "DotsHorizontal", size: 16))) { KozmosPaginationEllipsis() })
        return all
    }

    @MainActor static var steps: [Drawing] {
        var all: [Drawing] = []
        // Between two circles of 32: A's ends at 32 and B's starts at 104.
        let line = CGRect(x: 33, y: 0, width: 70, height: 32)
        all.append(draw("Stepper line", "done", within: line, on: page) { KozmosStepper(steps: ["A", "B", "C"], currentStep: 1) })
        all.append(draw("Stepper line", "rest", within: line, on: page) { KozmosStepper(steps: ["A", "B", "C"], currentStep: 0) })
        for (state, density) in [("rest", KozmosTimelineDensity.default), ("compact", .compact)] {
            let gap: CGFloat = density == .compact ? 2 : 4
            let event = { KozmosTimeline(density: density) {
                KozmosTimelineItem { KozmosTimelineTime("09:00"); KozmosTimelineTitle("Site created"); KozmosTimelineDescription("Boston was added") }
                KozmosTimelineItem(isLast: true) { KozmosTimelineTime("10:00"); KozmosTimelineTitle("Published"); KozmosTimelineDescription("Now live") }
            } }
            all.append(draw("Timeline time", state, height: 200, within: CGRect(x: 32, y: 0, width: 200, height: 20), on: page, said: "09:00", event))
            all.append(draw("Timeline title", state, height: 200, within: CGRect(x: 32, y: 20 + gap, width: 200, height: 24), on: page, said: "Site created", event))
            all.append(draw("Timeline description", state, height: 200, within: CGRect(x: 32, y: 44 + 2 * gap, width: 200, height: 20), on: page, said: "Boston was added", event))
            guard density == .default else { continue }
            all.append(draw("Timeline dot", state, height: 200, within: CGRect(x: 0, y: 0, width: 30, height: 18), on: page, event))
            all.append(draw("Timeline line", state, height: 200, within: CGRect(x: 0, y: 17, width: 30, height: 70), on: page, event))
        }
        return all
    }
}
#endif
