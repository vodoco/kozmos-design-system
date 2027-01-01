#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// The assistant's header with the product's buttons in it (GAP-501) and
/// headed as a product's own side panel (GAP-506), as the web lays them out:
/// read from the drawing and from the frames VoiceOver is given.
final class KozmosAICompanionPanelHeaderTests: XCTestCase {
    private static let long = "Assistant for the whole of the northern campus"

    private struct Panel: View {
        var title = KozmosAICompanionPanelHeaderTests.long
        var words: [String] = []
        var closes = true

        var body: some View {
            KozmosAICompanionPanel(title: title, onClose: closes ? {} : nil, onOpenAutoFocus: { true }) {
                Text("In the thread")
            } actions: {
                ForEach(words, id: \.self) { KozmosButton($0, variant: .ghost, size: .sm) {} }
                KozmosIconButton(iconName: "plus") {}.accessibilityLabel("Start again")
            }
        }
    }

    /// A header's parts by name, each as far from the reading side as it starts
    /// and ends, and how far down.
    private struct Part { let name: String; let start: CGFloat; let end: CGFloat; let frame: CGRect }

    @MainActor private func parts(of view: some View, width: CGFloat, height: CGFloat = 400, rtl: Bool = false) async throws -> [Part] {
        var parts: [Part] = []
        let drawn = view.environment(\.layoutDirection, rtl ? .rightToLeft : .leftToRight)
        try await inspectAccessibility(drawn, size: CGSize(width: width, height: height)) { window in
            parts = self.accessibilityElements(window).map { element in
                let frame = element.accessibilityFrame
                return Part(name: element.accessibilityLabel ?? "", start: rtl ? width - frame.maxX : frame.minX,
                            end: rtl ? width - frame.minX : frame.maxX, frame: frame)
            }
        }
        return parts
    }

    private func part(_ name: String, in parts: [Part]) throws -> Part {
        try XCTUnwrap(parts.first { $0.name == name }, "no \(name) in \(parts.map(\.name))")
    }

    // MARK: actions

    /// 8 between two of them, the title cut short before the first, the close
    /// where it was, and nothing past the panel's sides or over the mark.
    @MainActor func testActionsStandBetweenTheTitleAndTheClose() async throws {
        for (width, words) in [(CGFloat(320), []), (375, []), (375, ["New conversation"])] as [(CGFloat, [String])] {
            for rtl in [false, true] {
                let say = "\(width), \(rtl ? "RTL" : "LTR"), \(words)"
                let drawn = try await parts(of: Panel(words: words), width: width, rtl: rtl)
                XCTAssertEqual(drawn.map(\.name), [Self.long] + words + ["Start again", "Close assistant", "In the thread"], say)
                let title = try part(Self.long, in: drawn), close = try part("Close assistant", in: drawn)
                let actions = try (words + ["Start again"]).map { try part($0, in: drawn) }
                XCTAssertEqual(close.end, width - 16, accuracy: 0.5, say)
                XCTAssertEqual(actions[actions.count - 1].end, close.start - 8, accuracy: 0.5, say)
                if actions.count > 1 { XCTAssertEqual(actions[1].start - actions[0].end, 8, accuracy: 0.5, say) }
                XCTAssertLessThanOrEqual(title.end, actions[0].start - 7.5, say)
                XCTAssertGreaterThan(actions[0].start, 48, "\(say): over the assistant's mark")
                for one in actions { XCTAssertEqual(one.frame.midY, close.frame.midY, accuracy: 0.5, say) }
            }
        }
    }

    /// The title has what is left: all it needs where there is room.
    @MainActor func testAShortTitleKeepsItsWordsAndItsPlace() throws {
        let with = DrawnTexts.read(Panel(title: "Assistant"), width: 375), without = DrawnTexts.read(
            KozmosAICompanionPanel(onClose: {}, onOpenAutoFocus: { true }) { Text("In the thread") }, width: 375)
        XCTAssertEqual(with[0].words, "Assistant")
        XCTAssertEqual(with[0].x, without[0].x, accuracy: 0.1)
        XCTAssertEqual(with[0].baselines[0], without[0].baselines[0], accuracy: 0.1)
        XCTAssertEqual(with[1].baselines[0], without[1].baselines[0], accuracy: 0.1, "the header is no taller")
    }

    /// Too many for a narrow panel: they wrap in their own room, each row at the
    /// header's end, and none leaves the panel.
    @MainActor func testActionsThatDoNotFitWrapAtTheHeadersEnd() async throws {
        for rtl in [false, true] {
            let words = ["New conversation", "Conversations"]
            let drawn = try await parts(of: Panel(words: words), width: 320, rtl: rtl)
            let actions = try (words + ["Start again"]).map { try part($0, in: drawn) }
            let close = try part("Close assistant", in: drawn)
            XCTAssertGreaterThan(actions[2].frame.minY, actions[0].frame.maxY, "they did not wrap")
            for one in actions {
                XCTAssertGreaterThanOrEqual(one.start, 56 - 0.5, "\(one.name) lies over the mark")
                XCTAssertLessThanOrEqual(one.end, close.start - 7.5, "\(one.name) lies over the close")
            }
            XCTAssertEqual(actions[0].end, close.start - 8, accuracy: 0.5, "the first row does not end at the header's end")
            XCTAssertEqual(actions[2].end, close.start - 8, accuracy: 0.5)
            XCTAssertGreaterThanOrEqual(try part("In the thread", in: drawn).frame.minY, actions[2].frame.maxY, "the header did not grow")
        }
    }

    /// At the accessibility sizes the title takes every line it needs, so the
    /// actions have a line under it and take none of its width. They are still
    /// reached before the close.
    @MainActor func testAtTheLargestTextTheActionsHaveALineOfTheirOwn() async throws {
        let big = try await parts(of: Panel(title: "Assistant", words: ["Restart"]).dynamicTypeSize(.accessibility5), width: 320, height: 900)
        XCTAssertEqual(big.map(\.name), ["Assistant", "Restart", "Start again", "Close assistant", "In the thread"])
        let title = try part("Assistant", in: big), close = try part("Close assistant", in: big)
        let plain = KozmosAICompanionPanel(onClose: {}, onOpenAutoFocus: { true }) { Text("In the thread") }
        let without = try await parts(of: plain.dynamicTypeSize(.accessibility5), width: 320, height: 900)
        XCTAssertEqual(title.frame, try part("Assistant", in: without).frame, "the actions took room from the title")
        XCTAssertEqual(close.frame, try part("Close assistant", in: without).frame)
        for name in ["Restart", "Start again"] {
            let action = try part(name, in: big)
            XCTAssertGreaterThanOrEqual(action.frame.minY, max(title.frame.maxY, close.frame.maxY) + 7.5, "\(name) is not under the title")
            XCTAssertLessThanOrEqual(action.end, 304.5); XCTAssertGreaterThanOrEqual(action.start, 15.5)
        }
        XCTAssertEqual(try part("Start again", in: big).end, 304, accuracy: 0.5, "the actions do not end at the header's end")
    }

    /// Actions that draw nothing, and a panel that is given none, are the header
    /// as it was.
    @MainActor func testActionsThatDrawNothingLeaveTheHeaderAsItWas() async throws {
        let start = false
        for size in [DynamicTypeSize.large, .accessibility3] {
            // Hosted: ImageRenderer draws no words that can take VoiceOver's focus.
            func draw(_ panel: some View) async throws -> DrawnPixels {
                let drawn = try await RenderedPixels.render(panel.dynamicTypeSize(size), size: CGSize(width: 360, height: 300))
                return try DrawnPixels(XCTUnwrap(drawn.image.cgImage), scale: drawn.scale)
            }
            let none = try await draw(KozmosAICompanionPanel(title: "Assistant", onClose: {}, content: { Color.clear }, actions: { if start { Text("New") } }))
            let was = try await draw(KozmosAICompanionPanel(title: "Assistant", onClose: {}) { Color.clear })
            let ink = was.count(in: CGRect(x: 56, y: 12, width: 230, height: 44)) { r, _, _, _ in r < 60 }
            XCTAssertGreaterThan(ink, 40, "\(size): the title is not drawn")
            assertDrawnAlike(none, was, "\(size)")
        }
    }

    /// The panel is named by its title alone.
    @MainActor func testTheActionsAreNotInThePanelsName() async throws {
        try await inspectAccessibility(Panel(title: "Assistant", words: ["New conversation"])) { window in
            let names = self.accessibilityNodes(window).filter { !$0.isAccessibilityElement }.compactMap(\.accessibilityLabel)
            XCTAssertEqual(names.filter { !$0.isEmpty }, ["Assistant"])
        }
    }

    /// `.kozmosAICompanionPanel(open:)` takes them too, with a banner and
    /// without one, and without a close they end the header.
    @MainActor func testTheOtherFormsTakeActionsToo() async throws {
        let close = { KozmosIconButton(iconName: "plus") {}.accessibilityLabel("Start again") }
        let over = try await parts(of: Color.clear.kozmosAICompanionPanel(open: .constant(true), onClose: {}, content: { Text("In the thread") }, actions: close), width: 375)
        XCTAssertEqual(over.map(\.name), ["Assistant", "Start again", "Close assistant", "In the thread"])
        let banner = try await parts(of: Color.clear.kozmosAICompanionPanel(
            open: .constant(true), onClose: {}, banner: { Text("Answers can be wrong") }, content: { Text("In the thread") }, actions: close), width: 375)
        XCTAssertEqual(banner.map(\.name), ["Assistant", "Start again", "Close assistant", "Answers can be wrong", "In the thread"])
        let last = try await parts(of: Panel(title: "Assistant", closes: false), width: 375)
        XCTAssertEqual(try part("Start again", in: last).end, 359, accuracy: 0.5)
    }

    // MARK: headerVariant

    private struct Beside: View {
        let product: Bool
        var title = "Assets"

        var body: some View {
            if product {
                KozmosContainer(inset: .panel, block: .init(start: .sm)) {
                    HStack(spacing: 8) {
                        KozmosHeading(title, level: .h5).frame(maxWidth: .infinity, alignment: .leading)
                        KozmosIconButton(iconName: "plus") {}.accessibilityLabel("Add")
                        KozmosIconButton(iconName: "x-close", variant: .outline) {}.accessibilityLabel("Collapse")
                    }
                }
                .frame(maxHeight: .infinity, alignment: .top)
            } else {
                KozmosAICompanionPanel(title: title, onClose: {}, closeLabel: "Collapse", onOpenAutoFocus: { true }, headerVariant: .panel) {
                    Color.clear
                } actions: {
                    KozmosIconButton(iconName: "plus") {}.accessibilityLabel("Add")
                }
            }
        }
    }

    /// Beside a product's side panel of the same width the title, its type, the
    /// action and the close are where they are in it.
    @MainActor func testAPanelsHeaderStandsWhereAProductPanelsStands() async throws {
        for width in [CGFloat(320), 375] {
            for rtl in [false, true] {
                let say = "\(width), \(rtl ? "RTL" : "LTR")"
                let direction = rtl ? LayoutDirection.rightToLeft : .leftToRight
                func title(_ product: Bool) throws -> DrawnText {
                    let texts = DrawnTexts.read(Beside(product: product).environment(\.layoutDirection, direction), width: width)
                    return try XCTUnwrap(texts.first { $0.words == "Assets" }, "\(texts)")
                }
                let theirs = try title(true), ours = try title(false)
                XCTAssertEqual(theirs.size, 18, say); XCTAssertEqual(theirs.weight, 700, say)
                XCTAssertEqual([ours.size, CGFloat(ours.weight)], [theirs.size, CGFloat(theirs.weight)], say)
                XCTAssertEqual(ours.x, theirs.x, accuracy: 0.5, say)
                XCTAssertEqual(ours.baselines[0], theirs.baselines[0], accuracy: 0.5, say)
                let product = try await parts(of: Beside(product: true), width: width, rtl: rtl)
                let assistant = try await parts(of: Beside(product: false), width: width, rtl: rtl)
                for name in ["Add", "Collapse"] {
                    let one = try part(name, in: assistant).frame, other = try part(name, in: product).frame
                    XCTAssertEqual(one.minX, other.minX, accuracy: 0.5, "\(say): \(name)")
                    XCTAssertEqual(one.minY, other.minY, accuracy: 0.5, "\(say): \(name)")
                }
            }
        }
    }

    /// No mark, no line: under and before the title there is only the ground.
    @MainActor func testAPanelsHeaderHasNoMarkAndNoLine() throws {
        for scheme in [ColorScheme.light, .dark] {
            func draw(_ variant: KozmosAICompanionPanelHeaderVariant) throws -> DrawnPixels {
                try DrawnPixels.draw(KozmosAICompanionPanel(title: " ", headerVariant: variant) { Color.clear }
                    .frame(width: 320, height: 200).environment(\.colorScheme, scheme))
            }
            let ground = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            let isGround = DrawnPixels.matches(ground, tolerance: 2)
            let panel = try draw(.panel), was = try draw(.default)
            XCTAssertNil(panel.boundingBox { !isGround($0, $1, $2, $3) }, "something is drawn in the header, \(scheme)")
            XCTAssertNotNil(was.boundingBox { !isGround($0, $1, $2, $3) }, "the assistant's header has lost its mark, \(scheme)")
        }
    }

    /// The title is a heading at the level it is given, whatever its type, and
    /// names the panel.
    @MainActor func testAPanelsTitleKeepsItsLevel() async throws {
        try await inspectAccessibility(KozmosAICompanionPanel(titleLevel: .h3, onOpenAutoFocus: { true }, headerVariant: .panel) { Color.clear }) { window in
            XCTAssertEqual(self.accessibilityHeadings(window), ["Assistant h3"])
        }
    }

    /// In a map shell's panel it tops 16 up to what the shell leaves, as the
    /// default tops 12.
    func testAPanelsHeaderTopsUpWhatTheShellLeavesToSixteen() {
        typealias P = KozmosAICompanionPanel<EmptyView, EmptyView>
        XCTAssertEqual(P.headerTop(insetTop: 0, clearanceTop: 0, variant: .panel), 16)
        XCTAssertEqual(P.headerTop(insetTop: 8, clearanceTop: 0, variant: .panel), 8)
        XCTAssertEqual(P.headerTop(insetTop: 16, clearanceTop: 0, variant: .panel), 0)
        XCTAssertEqual(P.headerTop(insetTop: 16, clearanceTop: 20, variant: .panel), 20)
        XCTAssertEqual(P.headerTop(insetTop: 0, clearanceTop: 0), 12, "the default has moved")
    }

    /// Left out, or `.default`, the header is what it was.
    @MainActor func testTheDefaultHeaderIsAsItWas() throws {
        func draw(_ panel: some View) throws -> DrawnPixels { try DrawnPixels.draw(panel.frame(width: 360, height: 200)) }
        try assertDrawnAlike(draw(KozmosAICompanionPanel(onClose: {}, headerVariant: .default) { Color.clear }),
                             draw(KozmosAICompanionPanel(onClose: {}) { Color.clear }))
        XCTAssertEqual(KozmosAICompanionPanel { EmptyView() }.headerVariant, .default)
    }
}
#endif
