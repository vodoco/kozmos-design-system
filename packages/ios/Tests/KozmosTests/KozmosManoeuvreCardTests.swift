#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// The manoeuvre card on a 390 phone, as MAP-111 asks for it and VoiceOver
/// meets it: the whole instruction (GAP-094), every step of an itinerary
/// taller than the open card's cap (GAP-100), and VoiceOver's focus going
/// with the disclosure (the review's T4).
final class KozmosManoeuvreCardTests: XCTestCase {
    /// US1-DE-Turn: two lines cut it before the turn itself, "rechts ab".
    private let german = "Biegen Sie bei Marlow Apotheke auf der linken Seite rechts ab"
    /// A 390 phone, less the map's 16 on each side.
    private let cardWidth: CGFloat = 358
    /// One line of the instruction's text style.
    private let line = UIFont.preferredFont(forTextStyle: .title3).lineHeight

    /// US1-DE-List: a German itinerary taller than the open card's cap.
    private let germanSteps = [
        KozmosItineraryStep(id: "1", instruction: "Gehen Sie geradeaus am Brunnenhof vorbei", type: .straight),
        KozmosItineraryStep(id: "2", instruction: "Nehmen Sie die Rolltreppe beim Brunnenhof nach oben zu Ebene 1", type: .escalatorUp),
        KozmosItineraryStep(id: "3", instruction: "Biegen Sie bei Marlow Apotheke auf der linken Seite rechts ab", type: .right, isCurrent: true),
        KozmosItineraryStep(id: "4", instruction: "Gehen Sie durch den Verbindungsgang zum Terminal B", type: .transition),
        KozmosItineraryStep(id: "5", instruction: "Biegen Sie hinter dem Informationsschalter links ab", type: .left),
        KozmosItineraryStep(id: "6", instruction: "Nehmen Sie den Aufzug nach unten zur Ankunftsebene", type: .liftDown),
        KozmosItineraryStep(id: "7", instruction: "Gehen Sie geradeaus bis zum Ausgang der Gepäckausgabe", type: .straight),
        KozmosItineraryStep(id: "8", instruction: "Biegen Sie an der Wechselstube rechts ab", type: .right),
        KozmosItineraryStep(id: "9", instruction: "Sie haben Ihr Ziel erreicht", type: .destination),
    ]

    private func germanItinerary() -> KozmosItinerary {
        KozmosItinerary(origin: "Haupteingang", steps: germanSteps, destination: "Flughafen-Shuttles",
                        originLabel: "Von", destinationLabel: "Nach", label: "Wegbeschreibung")
    }

    /// How tall `view` is laid out at the card's width on a 390 phone.
    @MainActor private func height(_ view: some View) -> CGFloat {
        UIHostingController(rootView: view)
            .sizeThatFits(in: CGSize(width: cardWidth, height: .greatestFiniteMagnitude)).height
    }

    /// The closed card, with no detail, so its height is the instruction's.
    private func closedCard(_ instruction: String) -> some View {
        KozmosManoeuvreCard(type: .right, instruction: instruction, isExpanded: false, onToggle: {}) { EmptyView() }
    }

    // MARK: GAP-094, the whole instruction

    /// The German turn takes three lines at 358: the card grows to all of
    /// them. Cut at two, the row is only two thirds of a line taller than a
    /// one-line instruction beside its 32-point arrow; whole, it is more than
    /// a line and a half taller.
    @MainActor func testTheClosedCardShowsTheWholeInstruction() {
        let grown = height(closedCard(german)) - height(closedCard("Turn right"))
        XCTAssertGreaterThan(grown, line * 1.5,
                             "the card is \(grown)pt taller than with a one-line instruction: the instruction is cut before 'rechts ab'")
    }

    /// A product that wants a limit asks for one: `instructionLines`, which
    /// cuts the instruction at that many lines, as React's and Compose's do.
    /// Under one line is no limit.
    @MainActor func testAProductCanStillCutTheInstruction() {
        func grown(_ lines: Int?) -> CGFloat {
            height(KozmosManoeuvreCard(type: .right, instruction: german, instructionLines: lines,
                                       isExpanded: false, onToggle: {}) { EmptyView() })
                - height(closedCard("Turn right"))
        }
        XCTAssertGreaterThan(grown(nil), line * 1.5, "unset, the instruction is cut")
        XCTAssertGreaterThan(grown(0), line * 1.5, "a limit of 0 cuts the instruction")
        let two = grown(2)
        XCTAssertGreaterThan(two, line * 0.3, "cut at two lines, the card is no taller than at one")
        XCTAssertLessThan(two, line * 1.2, "cut at two lines, the card is taller than two lines")
        XCTAssertEqual(grown(1), 0, accuracy: 1, "cut at one line, the card is taller than a one-line instruction")
    }

    func testTheInstructionIsCutAtWholeLinesOrNotAtAll() {
        typealias Card = KozmosManoeuvreCard<EmptyView>
        XCTAssertNil(Card.instructionLineLimit(nil))
        XCTAssertNil(Card.instructionLineLimit(0))
        XCTAssertNil(Card.instructionLineLimit(-2))
        XCTAssertEqual(Card.instructionLineLimit(1), 1)
        XCTAssertEqual(Card.instructionLineLimit(3), 3)
    }

    // MARK: T4, VoiceOver's focus through the disclosure

    /// Where VoiceOver goes as the card opens or closes, from the part it was
    /// on — React's rule for keyboard focus. VoiceOver itself does not run in
    /// the Simulator: this is the rule the card applies, through
    /// `@AccessibilityFocusState` as FloorSelector's column does.
    func testVoiceOverFocusGoesWithTheDisclosure() {
        typealias Card = KozmosManoeuvreCard<EmptyView>
        // Opening takes the instruction away: focus on it follows to the itinerary.
        XCTAssertEqual(Card.voiceOverFocus(afterExpanding: true, from: .instruction), .itinerary)
        // Closing takes the itinerary away and silences the grab bar: focus
        // on either goes back to the instruction.
        XCTAssertEqual(Card.voiceOverFocus(afterExpanding: false, from: .bar), .instruction)
        XCTAssertEqual(Card.voiceOverFocus(afterExpanding: false, from: .itinerary), .instruction)
        // Focus elsewhere, or on a part that stays, is left where it is: a
        // tap with VoiceOver off, or the product opening the card while
        // VoiceOver is on its own controls, moves nothing.
        XCTAssertNil(Card.voiceOverFocus(afterExpanding: true, from: nil))
        XCTAssertNil(Card.voiceOverFocus(afterExpanding: false, from: nil))
        XCTAssertNil(Card.voiceOverFocus(afterExpanding: true, from: .bar))
        XCTAssertNil(Card.voiceOverFocus(afterExpanding: true, from: .itinerary))
        XCTAssertNil(Card.voiceOverFocus(afterExpanding: false, from: .instruction))
    }

    // MARK: GAP-100, every step reachable

    /// SwiftUI hands its elements to UIKit only while the accessibility
    /// runtime is on, as it is under VoiceOver: without it a hosting view
    /// reports none (measured on iOS 26.5, 2026-09-29: none before, every
    /// element after). The switch is libAccessibility's automation flag,
    /// the one Cash App's AccessibilitySnapshot sets to read SwiftUI in
    /// process. Each test that reads the tree turns it on and puts back
    /// what it found.
    private var automationWas: Int32?

    private static let accessibility = dlopen("/usr/lib/libAccessibility.dylib", RTLD_NOW)

    private func setAutomation(_ on: Int32) -> Int32? {
        typealias Get = @convention(c) () -> Int32
        typealias Set = @convention(c) (Int32) -> Void
        guard let library = Self.accessibility,
              let get = dlsym(library, "_AXSAutomationEnabled"),
              let set = dlsym(library, "_AXSSetAutomationEnabled") else { return nil }
        let was = unsafeBitCast(get, to: Get.self)()
        unsafeBitCast(set, to: Set.self)(on)
        return was
    }

    /// Turns the accessibility runtime on for this test, as VoiceOver does.
    private func readAsVoiceOverDoes() throws {
        automationWas = try XCTUnwrap(setAutomation(1), "libAccessibility has no automation switch here")
    }

    override func tearDown() {
        if let was = automationWas { _ = setAutomation(was) }
        automationWas = nil
        super.tearDown()
    }

    /// No safe areas, as the snapshot strategy's own window has none.
    private final class Window: UIWindow {
        override var safeAreaInsets: UIEdgeInsets { .zero }
    }

    /// `view` alone in a 390 × 844 window, as a phone holds the card.
    @MainActor private func host(_ view: some View) async -> UIWindow {
        let window = Window(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
        window.rootViewController = UIHostingController(
            rootView: VStack { view; Spacer(minLength: 0) }
                .padding(16)
                .frame(width: 390, height: 844, alignment: .top)
                .background(Color.white)
        )
        window.makeKeyAndVisible()
        await settle()
        return window
    }

    @MainActor private func settle() async {
        for _ in 0..<10 {
            RunLoop.main.run(until: Date().addingTimeInterval(0.03))
            await Task.yield()
        }
    }

    /// The elements VoiceOver can land on under `node`, in its order: a
    /// container is opened, an element is not, and a hidden subtree is
    /// skipped — as UIKit hands SwiftUI's elements to VoiceOver.
    @MainActor private func voiceOverElements(in node: NSObject) -> [NSObject] {
        if node.accessibilityElementsHidden { return [] }
        if let view = node as? UIView, view.isHidden || view.alpha == 0 { return [] }
        if node.isAccessibilityElement { return [node] }
        let children: [NSObject]
        if let elements = node.accessibilityElements as? [NSObject], !elements.isEmpty {
            children = elements
        } else if case let count = node.accessibilityElementCount(), count != NSNotFound, count > 0 {
            children = (0..<count).compactMap { node.accessibilityElement(at: $0) as? NSObject }
        } else if let view = node as? UIView {
            children = view.subviews
        } else {
            children = []
        }
        return children.flatMap { voiceOverElements(in: $0) }
    }

    /// The first scroll view under `view`, depth first.
    private func scrollView(in view: UIView) -> UIScrollView? {
        if let scroll = view as? UIScrollView { return scroll }
        for subview in view.subviews {
            if let found = scrollView(in: subview) { return found }
        }
        return nil
    }

    /// VoiceOver moves by element, so what it needs of the open card is each
    /// part of the itinerary as an element of its own, in order, then the
    /// way to close the card. A short German itinerary, one that fits under
    /// the cap.
    @MainActor func testVoiceOverHearsEachPartOfTheItineraryInOrder() async throws {
        try readAsVoiceOverDoes()
        let steps = Array(germanSteps.prefix(2)) + [germanSteps[8]]
        let window = await host(
            KozmosManoeuvreCard(type: .right, instruction: german, isExpanded: true, onToggle: {},
                                collapseLabel: "Wegbeschreibung ausblenden") {
                KozmosItinerary(origin: "Haupteingang", steps: steps, destination: "Flughafen-Shuttles",
                                originLabel: "Von", destinationLabel: "Nach", label: "Wegbeschreibung")
            }
        )
        defer { window.isHidden = true }
        XCTAssertEqual(
            voiceOverElements(in: window).compactMap(\.accessibilityLabel),
            ["Von, Haupteingang"] + steps.map(\.instruction) + ["Nach, Flughafen-Shuttles", "Wegbeschreibung ausblenden"]
        )
    }

    /// Past the cap the itinerary scrolls, so VoiceOver can reach its every
    /// step: it sits in a scroll view (VoiceOver scrolls one to the element
    /// it moves to, and with three fingers) that is taller inside than the
    /// 320 it shows, and that scroll view is in VoiceOver's tree, before the
    /// way to close the card. An in-process walk cannot read the elements
    /// inside a SwiftUI scroll view, even a bare one (measured on iOS 26.5,
    /// 2026-09-29), so the steps themselves were read from outside the app,
    /// as VoiceOver reads them, with XCUITest that day: all nine steps and
    /// both endpoints are in the tree, and the destination, below the cap,
    /// scrolls into view — before this change and after it.
    @MainActor func testTheItineraryPastTheCapScrollsInVoiceOversTree() async throws {
        try readAsVoiceOverDoes()
        let window = await host(
            KozmosManoeuvreCard(type: .right, instruction: german, isExpanded: true, onToggle: {},
                                collapseLabel: "Wegbeschreibung ausblenden") { germanItinerary() }
        )
        defer { window.isHidden = true }
        let scroll = try XCTUnwrap(scrollView(in: window), "the itinerary taller than the cap is in no scroll view")
        XCTAssertEqual(scroll.bounds.height, 320, accuracy: 1, "the itinerary is not capped at 320")
        XCTAssertGreaterThan(scroll.contentSize.height, scroll.bounds.height + 40,
                             "the German itinerary fits under the cap: this proves nothing")
        let tree = voiceOverTree(in: window)
        let scrollAt = try XCTUnwrap(tree.firstIndex { $0 === scroll }, "the scrolling itinerary is not in VoiceOver's tree")
        let closeAt = try XCTUnwrap(tree.firstIndex { $0.accessibilityLabel == "Wegbeschreibung ausblenden" },
                                    "VoiceOver finds no way to close the card")
        XCTAssertLessThan(scrollAt, closeAt, "VoiceOver reaches the way to close the card before the itinerary")
        scroll.setContentOffset(CGPoint(x: 0, y: scroll.contentSize.height - scroll.bounds.height), animated: false)
        await settle()
        XCTAssertGreaterThan(scroll.contentOffset.y, 40, "the itinerary does not scroll to its end")
    }

    /// Every node VoiceOver visits under `node`, containers included, in its order.
    @MainActor private func voiceOverTree(in node: NSObject) -> [NSObject] {
        if node.accessibilityElementsHidden { return [] }
        if let view = node as? UIView, view.isHidden || view.alpha == 0 { return [] }
        if node.isAccessibilityElement { return [node] }
        let children: [NSObject]
        if let elements = node.accessibilityElements as? [NSObject], !elements.isEmpty {
            children = elements
        } else if case let count = node.accessibilityElementCount(), count != NSNotFound, count > 0 {
            children = (0..<count).compactMap { node.accessibilityElement(at: $0) as? NSObject }
        } else if let view = node as? UIView {
            children = view.subviews
        } else {
            children = []
        }
        return [node] + children.flatMap { voiceOverTree(in: $0) }
    }

    /// Closed, the grab bar is silent: the instruction row is the one way in,
    /// a button VoiceOver hears as the whole instruction.
    @MainActor func testTheClosedCardIsOneButtonThatReadsTheWholeInstruction() async throws {
        try readAsVoiceOverDoes()
        let window = await host(
            KozmosManoeuvreCard(type: .right, instruction: german, detail: "40 m · Ebene 1", isExpanded: false, onToggle: {},
                                expandLabel: "Wegbeschreibung zeigen") { germanItinerary() }
        )
        defer { window.isHidden = true }
        let elements = voiceOverElements(in: window)
        let labels = elements.compactMap(\.accessibilityLabel)
        XCTAssertFalse(labels.contains("Wegbeschreibung zeigen"), "the closed grab bar is not silent: \(labels)")
        let row = try XCTUnwrap(elements.first { $0.accessibilityLabel == "\(german), 40 m · Ebene 1" },
                                "VoiceOver does not hear the whole instruction among \(labels)")
        XCTAssertTrue(row.accessibilityTraits.contains(.button))
        XCTAssertFalse(labels.contains("Gehen Sie geradeaus am Brunnenhof vorbei"), "the closed card shows its itinerary")
    }

    // MARK: GAP-140, the grab bar (decision 74)

    private typealias RGB = (r: UInt8, g: UInt8, b: UInt8)

    private static func luminance(_ c: RGB) -> Double {
        func channel(_ v: UInt8) -> Double {
            let c = Double(v) / 255
            return c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4)
        }
        return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b)
    }

    private static func contrast(_ a: RGB, _ b: RGB) -> Double {
        let (la, lb) = (luminance(a), luminance(b))
        return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)
    }

    private static func near(_ a: RGB, _ b: (r: UInt8, g: UInt8, b: UInt8, a: UInt8), _ tolerance: Int = 3) -> Bool {
        abs(Int(a.r) - Int(b.r)) <= tolerance && abs(Int(a.g) - Int(b.g)) <= tolerance && abs(Int(a.b) - Int(b.b)) <= tolerance
    }

    /// The card drawn on a page, and where its edge and its grab bar are, in
    /// points. On the theme appearance the card is the theme fill on white,
    /// and the bar whatever in its bottom 16 is lighter than the fill; on the
    /// background appearance the card is the solid surface on black, and the
    /// bar is background/300. The instruction, or the itinerary, ends 21
    /// above the card's edge, so nothing else is drawn there.
    @MainActor private func grabBar(appearance: KozmosManoeuvreAppearance, expanded: Bool) async throws
        -> (card: CGRect, bar: CGRect, barColour: RGB, fill: RGB) {
        let themed = appearance == .theme
        let size = CGSize(width: 360, height: 260)
        let view = KozmosManoeuvreCard(type: .right, instruction: "Turn right", detail: "40 m",
                                       isExpanded: expanded, onToggle: {}, appearance: appearance) {
            Text("Continue to the gate")
        }
        .frame(width: 320)
        .padding(20)
        .frame(width: size.width, height: size.height, alignment: .top)
        .background(themed ? Color.white : Color.black)
        .environment(\.colorScheme, .light)
        let pixels = try await RenderedPixels.render(view, size: size)
        let attachment = XCTAttachment(image: pixels.image)
        attachment.name = "grab-bar-\(appearance)-\(expanded ? "open" : "closed")"
        attachment.lifetime = .keepAlways
        add(attachment)
        let whole = CGRect(origin: .zero, size: size)
        let theme = try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, in: .light)
        let grey = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground300, in: .light)
        let card = try XCTUnwrap(themed
            ? pixels.boundingBox(in: whole) { r, g, b in Self.near((r, g, b), theme) }
            : pixels.boundingBox(in: whole) { r, g, b in max(r, g, b) > 60 }, "no card drawn")
        let bottom = CGRect(x: card.midX - 40, y: card.maxY - 16, width: 80, height: 16)
        let bar = try XCTUnwrap(themed
            ? pixels.boundingBox(in: bottom) { r, _, _ in Int(r) > Int(theme.r) + 60 }
            : pixels.boundingBox(in: bottom) { r, g, b in Self.near((r, g, b), grey) }, "no grab bar drawn")
        let fill = pixels.color(at: CGPoint(x: card.minX + 30, y: card.maxY - 2))
        return (card, bar, pixels.color(at: CGPoint(x: bar.midX, y: bar.midY)), (fill.r, fill.g, fill.b))
    }

    /// The bar sits 4 above the card's bottom edge, as an iOS sheet's
    /// grabber does, open and closed and on either appearance. It sat in the
    /// middle of its 44-point target, about 23 above the edge.
    @MainActor func testTheGrabBarSitsFourAboveTheCardsBottomEdge() async throws {
        for appearance in [KozmosManoeuvreAppearance.theme, .background] {
            for expanded in [false, true] {
                let name = "\(appearance), \(expanded ? "open" : "closed")"
                let (card, bar, _, _) = try await grabBar(appearance: appearance, expanded: expanded)
                XCTAssertEqual(bar.width, 36, accuracy: 1, "\(name): not the 36 × 5 bar: \(bar)")
                XCTAssertEqual(bar.height, 5, accuracy: 1, "\(name): not the 36 × 5 bar: \(bar)")
                XCTAssertEqual(card.maxY - bar.maxY, 4, accuracy: 1,
                               "\(name): the bar ends \(card.maxY - bar.maxY) above the card's bottom edge")
                XCTAssertEqual(bar.midX, card.midX, accuracy: 1, "\(name): the bar is not centred")
            }
        }
    }

    /// On the theme fill the bar is the guidance foreground at 62%: quieter
    /// than the instruction's white (5.6:1 on #135BEC) and still 3:1 on the
    /// fill, WCAG 1.4.11's floor for a control's only visual. On the
    /// background appearance it is background/300 at full strength, as it
    /// was: already quiet, and dimming it would only lower its contrast.
    @MainActor func testTheGrabBarIsQuieterOnTheThemeFillAndUnchangedOnTheBackground() async throws {
        for expanded in [false, true] {
            let themed = try await grabBar(appearance: .theme, expanded: expanded)
            let ratio = Self.contrast(themed.barColour, themed.fill)
            XCTAssertGreaterThanOrEqual(ratio, 3, "open \(expanded): the bar reads \(ratio):1 on the fill \(themed.fill)")
            XCTAssertLessThan(ratio, 3.5, "open \(expanded): the bar is as loud as the instruction, \(ratio):1")
            let background = try await grabBar(appearance: .background, expanded: expanded)
            let grey = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground300, in: .light)
            XCTAssertTrue(Self.near(background.barColour, grey, 2),
                          "open \(expanded): the background bar is \(background.barColour), not background/300 \(grey)")
        }
    }

    /// The bar's target is 44 tall, reaching up from the card's bottom edge,
    /// or from its line on the background appearance, which has one,
    /// over the 4 below the grip, the grip, the 12 above it and the content's
    /// bottom 23, with its name. It sat on a 44-point row of its own, 4
    /// above the edge.
    @MainActor func testTheGrabBarsTargetReachesFortyFourUpFromTheCardsBottomEdge() async throws {
        try readAsVoiceOverDoes()
        for appearance in [KozmosManoeuvreAppearance.theme, .background] {
            let window = await host(
                KozmosManoeuvreCard(type: .right, instruction: "Turn right", isExpanded: true, onToggle: {},
                                    collapseLabel: "Hide itinerary", appearance: appearance) { Text("Continue to the gate") }
            )
            defer { window.isHidden = true }
            let elements = voiceOverElements(in: window)
            let bar = try XCTUnwrap(elements.first { $0.accessibilityLabel == "Hide itinerary" },
                                    "\(appearance): the open bar has lost its name")
            XCTAssertGreaterThanOrEqual(bar.accessibilityFrame.height, 44, "\(appearance): \(bar.accessibilityFrame)")
            let card = try XCTUnwrap(voiceOverTree(in: window).first { $0.accessibilityLabel == "Current manoeuvre" },
                                     "\(appearance): the card is not named")
            let line: CGFloat = appearance == .background ? 1 : 0
            XCTAssertEqual(card.accessibilityFrame.maxY - bar.accessibilityFrame.maxY, line, accuracy: 0.5,
                           "\(appearance): the target ends \(card.accessibilityFrame.maxY - bar.accessibilityFrame.maxY) above the card's edge")
            XCTAssertEqual(card.accessibilityFrame.maxY - bar.accessibilityFrame.minY, 44 + line, accuracy: 0.5,
                           "\(appearance): the target does not reach 44 up from the card's edge")
        }
    }

    /// Closed, below the instruction row: the card's 12, the 5-point grip
    /// and 4 to the card's edge, 21 in all; the bar's row is the grip alone.
    /// It was 44 tall, and the content ended 60 above the edge with about 50
    /// empty above the grip. Open, a fixed 23 lies between the itinerary and
    /// the 12, outside its scroll view, so the itinerary ends 44 above the
    /// edge, where the bar's activation area ends: the area never covers any
    /// of it, a destination's Change button (`onEditDestination`) included.
    /// On either appearance.
    ///
    /// The card's edge is its frame, as VoiceOver reads it. Closed, the
    /// content is the instruction row, VoiceOver's element; open, it is a
    /// short magenta itinerary, one that does not scroll, found where it is
    /// drawn in the same window (a plain view inside the itinerary reaches
    /// no element in process).
    @MainActor func testTheInstructionEndsTwentyOneAboveTheCardsEdgeAndTheItineraryFortyFour() async throws {
        try readAsVoiceOverDoes()
        let magenta = Color(red: 1, green: 0, blue: 1)
        for appearance in [KozmosManoeuvreAppearance.theme, .background] {
            for expanded in [false, true] {
                let name = "\(appearance), \(expanded ? "open" : "closed")"
                let window = await host(
                    KozmosManoeuvreCard(type: .right, instruction: "Turn right", isExpanded: expanded, onToggle: {},
                                        appearance: appearance) { magenta.frame(height: 60) }
                    .environment(\.colorScheme, .light)
                )
                defer { window.isHidden = true }
                let card = try XCTUnwrap(voiceOverTree(in: window).first { $0.accessibilityLabel == "Current manoeuvre" },
                                         "\(name): the card is not named").accessibilityFrame
                let contentBottom: CGFloat
                if expanded {
                    let image = UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) }
                    let pixels = try RenderedPixels(image, pointWidth: window.bounds.width)
                    let itinerary = try XCTUnwrap(pixels.boundingBox(in: window.bounds) { r, g, b in r > 200 && g < 80 && b > 200 },
                                                  "\(name): the itinerary is not drawn")
                    XCTAssertEqual(itinerary.height, 60, accuracy: 1, "\(name): the itinerary is cut: \(itinerary)")
                    contentBottom = itinerary.maxY
                } else {
                    let elements = voiceOverElements(in: window)
                    contentBottom = try XCTUnwrap(elements.first { $0.accessibilityLabel == "Turn right" },
                                                  "\(name): the instruction row is not found").accessibilityFrame.maxY
                }
                // Open, the itinerary clears the bar's 44-point activation area.
                let expected: CGFloat = expanded ? 44 : 21
                XCTAssertEqual(card.maxY - contentBottom, expected, accuracy: 1,
                               "\(name): the content ends \(card.maxY - contentBottom) above the card's edge, not \(expected)")
            }
        }
    }

    /// Open, a long itinerary scrolls in a viewport that ends 44 above the
    /// card's edge, so the bar's activation area, 44 up from the edge, never
    /// covers it: scrolled to its middle, every row in view, the lowest
    /// included, takes its own taps and drags. Padding inside the scroll
    /// content would clear the last row only at the end, and the viewport
    /// ran to 21 above the edge. On either appearance.
    @MainActor func testMidScrollTheItinerarysViewportEndsClearOfTheBarsTarget() async throws {
        try readAsVoiceOverDoes()
        for appearance in [KozmosManoeuvreAppearance.theme, .background] {
            let window = await host(
                KozmosManoeuvreCard(type: .right, instruction: "Turn right", isExpanded: true, onToggle: {},
                                    appearance: appearance) { Color.green.frame(height: 1200) }
                .environment(\.colorScheme, .light)
            )
            defer { window.isHidden = true }
            let card = try XCTUnwrap(voiceOverTree(in: window).first { $0.accessibilityLabel == "Current manoeuvre" },
                                     "\(appearance): the card is not named").accessibilityFrame
            let scroll = try XCTUnwrap(scrollView(in: window), "\(appearance): the itinerary past the cap does not scroll")
            let end = scroll.contentSize.height + scroll.adjustedContentInset.bottom - scroll.bounds.height
            scroll.setContentOffset(CGPoint(x: 0, y: (end / 2).rounded()), animated: false)
            await settle()
            XCTAssertGreaterThan(scroll.contentOffset.y, 100, "\(appearance): the itinerary did not scroll")
            let image = UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) }
            let pixels = try RenderedPixels(image, pointWidth: window.bounds.width)
            let attachment = XCTAttachment(image: pixels.image)
            attachment.name = "grab-bar-itinerary-mid-scroll-\(appearance)"
            attachment.lifetime = .keepAlways
            add(attachment)
            let viewport = try XCTUnwrap(pixels.boundingBox(in: window.bounds) { r, g, b in g > 150 && r < 120 && b < 140 },
                                         "\(appearance): the itinerary is not drawn")
            XCTAssertEqual(viewport.height, 320, accuracy: 1, "\(appearance): not the capped viewport: \(viewport)")
            XCTAssertEqual(card.maxY - viewport.maxY, 44, accuracy: 1,
                           "\(appearance): the viewport ends \(card.maxY - viewport.maxY) above the card's edge, under the bar's 44")
        }
    }

    // MARK: Decision 235, the card's size by its own width

    /// The sizes a card drew, measured: how far apart two lines of its
    /// instruction and of its detail are, how tall a capital of its
    /// instruction is, how wide its arrow is drawn, how far from the card's
    /// leading edge the instruction starts (16, the arrow's box, 12), and how
    /// wide a detail of ten capital Ds is drawn.
    private struct DrawnSizes {
        let instructionPitch: CGFloat
        let detailPitch: CGFloat
        let capHeight: CGFloat
        let glyphWidth: CGFloat
        let instructionInset: CGFloat
        let detailWidth: CGFloat
    }

    /// Ten capital Ds, the detail whose drawn width says its size.
    private static let measuredDetail = "DDDDDDDDDD"

    /// How wide the system font draws `measuredDetail` at `size` points.
    private static func detailWidth(at size: CGFloat) -> CGFloat {
        (measuredDetail as NSString).size(withAttributes: [.font: UIFont.systemFont(ofSize: size)]).width
    }

    /// `card` alone, `width` wide, 16 in from the edges of a window of its
    /// own on white, in light: the card's background appearance, so its
    /// arrow is theme 600 and its instruction the default ink on the surface.
    @MainActor private func hosted(width: CGFloat, _ card: some View) async -> UIWindow {
        let size = CGSize(width: width + 32, height: 400)
        let window = Window(frame: CGRect(origin: .zero, size: size))
        window.rootViewController = UIHostingController(
            rootView: VStack { card.frame(width: width); Spacer(minLength: 0) }
                .padding(16)
                .frame(width: size.width, height: size.height, alignment: .top)
                .background(Color.white)
                .environment(\.colorScheme, .light)
                .environment(\.dynamicTypeSize, .large)
        )
        window.makeKeyAndVisible()
        await settle()
        return window
    }

    /// The card's frame, as VoiceOver reads it.
    @MainActor private func cardFrame(width: CGFloat, instruction: String, detail: String? = nil) async throws -> CGRect {
        let window = await hosted(width: width, KozmosManoeuvreCard(
            type: .right, instruction: instruction, detail: detail, isExpanded: false, onToggle: {},
            appearance: .background) { EmptyView() })
        defer { window.isHidden = true }
        return try XCTUnwrap(voiceOverTree(in: window).first { $0.accessibilityLabel == "Current manoeuvre" },
                             "\(width): the card is not named").accessibilityFrame
    }

    /// Everything `DrawnSizes` holds, for a card `width` wide.
    @MainActor private func drawnSizes(width: CGFloat) async throws -> DrawnSizes {
        try readAsVoiceOverDoes()
        let twoLines = try await cardFrame(width: width, instruction: "H\nH")
        let threeLines = try await cardFrame(width: width, instruction: "H\nH\nH")
        let twoDetail = try await cardFrame(width: width, instruction: "H", detail: "D\nD")
        let threeDetail = try await cardFrame(width: width, instruction: "H", detail: "D\nD\nD")
        XCTAssertEqual(twoLines.width, width, accuracy: 0.5, "the card is not \(width) wide: \(twoLines)")

        let window = await hosted(width: width, KozmosManoeuvreCard(
            type: .right, instruction: "H", detail: Self.measuredDetail, isExpanded: false, onToggle: {},
            appearance: .background) { EmptyView() })
        defer { window.isHidden = true }
        let card = try XCTUnwrap(voiceOverTree(in: window).first { $0.accessibilityLabel == "Current manoeuvre" },
                                 "\(width): the card is not named").accessibilityFrame
        let image = UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) }
        let pixels = try RenderedPixels(image, pointWidth: window.bounds.width)
        let attachment = XCTAttachment(image: image)
        attachment.name = "manoeuvre-card-\(Int(width))"
        attachment.lifetime = .keepAlways
        add(attachment)
        let theme = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: .light)
        let glyph = try XCTUnwrap(pixels.boundingBox(in: card) { r, g, b in
            abs(Int(r) - Int(theme.r)) < 40 && abs(Int(g) - Int(theme.g)) < 40 && abs(Int(b) - Int(theme.b)) < 40
        }, "\(width): no arrow drawn")
        // The instruction is the near-black after the arrow's box.
        let words = CGRect(x: glyph.maxX + 1, y: card.minY, width: card.maxX - glyph.maxX - 1, height: card.height)
        let capital = try XCTUnwrap(pixels.boundingBox(in: words) { r, g, b in max(r, g, b) < 90 },
                                    "\(width): no instruction drawn")
        // The detail is the muted ink on the line under the instruction's
        // baseline, above the grab bar, which sits 12 under the content.
        let detailLine = CGRect(x: words.minX, y: capital.maxY + 3, width: words.width, height: 25)
        let detail = try XCTUnwrap(pixels.boundingBox(in: detailLine) { r, g, b in max(r, g, b) < 200 },
                                   "\(width): no detail drawn")
        return DrawnSizes(
            instructionPitch: threeLines.height - twoLines.height,
            detailPitch: threeDetail.height - twoDetail.height,
            capHeight: capital.height,
            glyphWidth: glyph.width,
            instructionInset: capital.minX - card.minX,
            detailWidth: detail.width
        )
    }

    /// Under 343 wide — 288, a 320 phone's card — the card is the compact
    /// one, the web's and Compose's (GAP-339): the instruction 20 semibold on
    /// a 25-point line, the detail 14 on 20, and the 24 arrow in a 32 box, so
    /// the instruction starts 61 in, the card's line being the first of them. The detail was the subheadline's 15,
    /// and the arrow 22.
    @MainActor func testANarrowCardKeepsTheCompactSizes() async throws {
        let drawn = try await drawnSizes(width: 288)
        let compact = UIFont.systemFont(ofSize: 20, weight: .semibold)
        XCTAssertEqual(drawn.instructionPitch, 25, accuracy: 0.5, "288: the instruction's lines are \(drawn.instructionPitch) apart")
        XCTAssertEqual(drawn.detailPitch, 20, accuracy: 0.5, "288: the detail's lines are \(drawn.detailPitch) apart")
        XCTAssertEqual(drawn.capHeight, compact.capHeight, accuracy: 1,
                       "288: the instruction's capital is \(drawn.capHeight) tall, not 20 points' \(compact.capHeight)")
        XCTAssertEqual(drawn.instructionInset, 1 + 16 + 32 + 12, accuracy: 2,
                       "288: the instruction starts \(drawn.instructionInset) in: not after a 32 box")
        // The arrow is the 24 glyph, bounded on both sides: the hard right's
        // artwork is inset on its grid, so at 24 its ink is some 22 wide, and
        // at 22, the glyph's size before, some 20. Three quarters of a point
        // either side of the 24 glyph's own ink, some two pixels on the
        // simulator's 3x screen, take the edges the colour match leaves out.
        let ink = try XCTUnwrap(KozmosPointrGlyph.wayfinding("wf-hard-right"), "no hard right")
            .path(in: CGRect(x: 0, y: 0, width: 24, height: 24)).cgPath.boundingBoxOfPath.width
        XCTAssertEqual(drawn.glyphWidth, ink, accuracy: 0.75,
                       "288: the arrow is drawn \(drawn.glyphWidth) wide, not the 24 glyph's \(ink)")
        // Ten Ds are some 7 points wider at 15 than at 14: the drawn detail
        // is nearer 14's width.
        let at14 = Self.detailWidth(at: 14), at15 = Self.detailWidth(at: 15)
        XCTAssertLessThan(abs(drawn.detailWidth - at14), abs(drawn.detailWidth - at15),
                          "288: the detail is drawn \(drawn.detailWidth) wide, nearer 15 points' \(at15) than 14's \(at14)")
    }

    /// From 343 wide — 408, a large phone's card — the card is the large
    /// one: the instruction 24 medium on a 30 line, the detail 17 on 22, and
    /// the arrow 40 in a 40 box, so the instruction starts 69 in.
    @MainActor func testAWideCardTakesTheLargeSizes() async throws {
        let drawn = try await drawnSizes(width: 408)
        let compact = try await drawnSizes(width: 288)
        let large = UIFont.systemFont(ofSize: 24, weight: .medium)
        XCTAssertEqual(drawn.instructionPitch, 30, accuracy: 0.5, "408: the instruction's lines are \(drawn.instructionPitch) apart")
        XCTAssertEqual(drawn.detailPitch, 22, accuracy: 0.5, "408: the detail's lines are \(drawn.detailPitch) apart")
        XCTAssertEqual(drawn.capHeight, large.capHeight, accuracy: 1,
                       "408: the instruction's capital is \(drawn.capHeight) tall, not 24 points' \(large.capHeight)")
        XCTAssertEqual(drawn.instructionInset, 1 + 16 + 40 + 12, accuracy: 2,
                       "408: the instruction starts \(drawn.instructionInset) in: not after a 40 box")
        XCTAssertEqual(drawn.glyphWidth / compact.glyphWidth, 40 / 24, accuracy: 0.1,
                       "408: the arrow is \(drawn.glyphWidth) wide to the compact card's \(compact.glyphWidth), not 40 to 24")
    }

    /// The switch is the card's own width of 343, a 375-point phone's card:
    /// 343 is large, 342 compact.
    @MainActor func testTheCardIsLargeFromExactlyThreeFortyThree() async throws {
        try readAsVoiceOverDoes()
        func pitch(_ width: CGFloat) async throws -> CGFloat {
            let three = try await cardFrame(width: width, instruction: "H\nH\nH")
            let two = try await cardFrame(width: width, instruction: "H\nH")
            return three.height - two.height
        }
        let at = try await pitch(343)
        let under = try await pitch(342)
        XCTAssertEqual(at, 30, accuracy: 0.5, "343: the instruction's lines are \(at) apart, not the large card's 29")
        XCTAssertEqual(under, 25, accuracy: 0.5, "342: the instruction's lines are \(under) apart, not the compact card's 25")
    }

    /// A phone's card is large from its first layout: before it is in a
    /// window, the card is what the app's window makes it, the window less
    /// the shell's 16 at each side, and its own width only puts that right.
    /// Started compact, a card 343 or wider was laid out compact, then grew
    /// a frame later, and the shell's top bar with it. Measured in one
    /// layout pass of a hosting controller with no window, where no read of
    /// the card's own width has come back.
    @MainActor func testAPhonesCardIsLargeFromItsFirstLayout() throws {
        let window = try XCTUnwrap(KozmosManoeuvreCard<EmptyView>.windowWidth(), "no app window to start from")
        XCTAssertGreaterThanOrEqual(window, 375, "the simulator's window is \(window) wide: not the phone this is about")
        let width = window - 32
        func height(_ instruction: String) -> CGFloat {
            UIHostingController(rootView: KozmosManoeuvreCard(type: .right, instruction: instruction,
                                                              isExpanded: false, onToggle: {}) { EmptyView() }
                .environment(\.dynamicTypeSize, .large))
                .sizeThatFits(in: CGSize(width: width, height: .greatestFiniteMagnitude)).height
        }
        let pitch = height("H\nH\nH") - height("H\nH")
        XCTAssertEqual(pitch, 30, accuracy: 0.5,
                       "\(width) wide, the first layout's instruction lines are \(pitch) apart, not the large card's 29")
    }

    /// Before it is laid out, the card is large at full width in a window
    /// 375 wide or more, compact under it, and compact with no window.
    func testTheCardsSizeBeforeLayoutFollowsTheWindow() {
        XCTAssertTrue(KozmosManoeuvreCard<EmptyView>.isLargeBeforeLayout(windowWidth: 375))
        XCTAssertTrue(KozmosManoeuvreCard<EmptyView>.isLargeBeforeLayout(windowWidth: 402))
        XCTAssertFalse(KozmosManoeuvreCard<EmptyView>.isLargeBeforeLayout(windowWidth: 374))
        XCTAssertFalse(KozmosManoeuvreCard<EmptyView>.isLargeBeforeLayout(windowWidth: 320))
        XCTAssertFalse(KozmosManoeuvreCard<EmptyView>.isLargeBeforeLayout(windowWidth: nil))
    }
}
#endif
