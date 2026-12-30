#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// How the content parts sit, held to what the web and Figma draw: an
/// alert's width, an open answer and its rule, a bar with no navigation, the
/// line between two steps, a tree's leaves and notes, and an empty state's
/// words at the reader's text size.
final class KozmosContentLookTests: XCTestCase {
    private typealias Match = (UInt8, UInt8, UInt8) -> Bool
    private static let size = CGSize(width: 370, height: 320)
    private let whole = CGRect(origin: .zero, size: size)
    private let red = Color(.sRGB, red: 1, green: 0, blue: 0, opacity: 1)
    private let isRed: Match = { r, g, b in r > 240 && g < 20 && b < 20 }
    private let isInk: Match = { r, g, b in r < 100 && g < 100 && b < 110 }

    @MainActor private func near(_ colour: Color, _ tolerance: Int = 3) throws -> Match {
        let want = try DrawnPixels.resolved(colour, in: .light)
        return { r, g, b in
            abs(Int(r) - Int(want.r)) <= tolerance && abs(Int(g) - Int(want.g)) <= tolerance && abs(Int(b) - Int(want.b)) <= tolerance
        }
    }

    @MainActor private func draw(_ view: some View, textSize: DynamicTypeSize = .large) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            view.frame(width: Self.size.width, height: Self.size.height, alignment: .top).background(Color.white).ignoresSafeArea()
                .environment(\.colorScheme, .light).environment(\.dynamicTypeSize, textSize), size: Self.size)
    }

    /// A column of alerts has straight sides.
    @MainActor func testAnAlertFillsItsWidth() async throws {
        let drawn = try await draw(KozmosAlert(variant: .info) { KozmosAlertTitle("Hi") })
        let edge = try XCTUnwrap(drawn.boundingBox(in: whole, where: { r, g, b in !(r > 250 && g > 250 && b > 250) }))
        XCTAssertEqual(edge.width, Self.size.width, accuracy: 0.7)
        let words = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 6, y: 6, width: 358, height: 40), where: { r, g, b in !(r > 200 && g > 200 && b > 200) }))
        XCTAssertLessThan(words.minX, 24, "its words are at the start")
    }

    /// The open answer is level with the title, 16 over the rule, and the
    /// rule is under both.
    @MainActor func testAnOpenAnswerIsUnderItsTitleAndOverTheRule() async throws {
        func item(_ open: String?) -> some View {
            KozmosAccordionItem {
                KozmosAccordionTrigger(value: "a", title: "HHH", selection: .constant(open))
                KozmosAccordionContent(value: "a", selection: .constant(open)) { self.red.frame(width: 60, height: 20) }
            }
        }
        let line = try near(KozmosColors.semanticsBorderSubtle)
        let open = try await draw(item("a")), closed = try await draw(item(nil))
        let answer = try XCTUnwrap(open.boundingBox(in: whole, where: isRed), "no answer")
        let title = try XCTUnwrap(open.boundingBox(in: CGRect(x: 0, y: 0, width: 200, height: 60), where: isInk), "no title")
        XCTAssertEqual(answer.minX, 0, accuracy: 0.4, "the answer starts with the row")
        XCTAssertEqual(title.minX, 0, accuracy: 2, "as its title does")
        // Read where no answer is: 200 across.
        let column = CGRect(x: 200, y: 0, width: 4, height: Self.size.height)
        let rule = try XCTUnwrap(open.boundingBox(in: column, where: line), "no rule")
        XCTAssertEqual(rule.height, 1, accuracy: 0.1, "one rule, not one either side of the answer")
        // The room a line of 20 has under its letters' own is the answer's too.
        let room = (20 - UIFont.systemFont(ofSize: 14).lineHeight) / 2
        XCTAssertEqual(rule.minY - answer.maxY, 16 + room, accuracy: 0.7, "the rule is under the answer")
        XCTAssertNotNil(closed.boundingBox(in: column, where: line), "a closed item keeps its rule")
    }

    /// The account is at the bar's end with no navigation, as with one.
    @MainActor func testABarWithNoNavigationKeepsTheAccountAtItsEnd() async throws {
        let drawn = try await draw(KozmosNavbar(
            logo: { Text("Kozmos") }, context: { EmptyView() }, navigation: { EmptyView() }, primaryAction: { EmptyView() },
            actions: { EmptyView() }, utilities: { EmptyView() }, account: { self.red.frame(width: 32, height: 32) }))
        let account = try XCTUnwrap(drawn.boundingBox(in: whole, where: isRed), "no account")
        XCTAssertEqual(account.maxX, Self.size.width - 16, accuracy: 0.7)
    }

    /// The line between two steps is through their circles, and a label of
    /// two lines moves no circle.
    @MainActor func testTheLineBetweenStepsIsThroughTheCircles() async throws {
        let line = try near(KozmosColors.semanticsBorderSubtle), ring = try near(KozmosColors.primitivesColorsTheme600, 30)
        for steps in [["One", "Two"], ["One", "Two and then something longer than its room"]] {
            let drawn = try await draw(KozmosStepper(steps: steps, currentStep: 0).frame(width: 220))
            let circle = try XCTUnwrap(drawn.boundingBox(in: whole, where: ring), "no circle")
            // Beside the circle and clear of the labels, whose letters' edges
            // blend through the line's grey.
            let between = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: circle.maxX + 10, y: circle.minY, width: 12, height: 32), where: line), "no line")
            XCTAssertEqual(circle.height, 32, accuracy: 0.7)
            XCTAssertEqual(between.midY, circle.midY, accuracy: 0.7, "\(steps)")
        }
    }

    /// A leaf's icon is under its parent's icon less the indent, not under
    /// the parent's chevron, and its note is at the row's end.
    @MainActor func testATreesLeavesKeepTheChevronsRoomAndTheirNotesTheEnd() async throws {
        let muted = try near(KozmosColors.primitivesColorsForeground400, 60)
        let drawn = try await draw(KozmosTree(nodes: [KozmosTreeNode(id: "p", value: "", children: [KozmosTreeNode(id: "c", value: "")]),
                                                      KozmosTreeNode(id: "l", value: "", meta: "HH")]))
        // Past the parent's chevron, which is 16 wide, 8 in.
        let folder = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 28, y: 0, width: 24, height: 44), where: muted), "no folder")
        let row = CGRect(x: 0, y: folder.maxY + 12, width: 200, height: 44)
        let file = try XCTUnwrap(drawn.boundingBox(in: row, where: muted), "no file icon")
        XCTAssertEqual(file.midX, folder.midX, accuracy: 1, "the leaf's icon is under its sibling's")
        let note = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 60, y: row.minY, width: 310, height: 44), where: muted), "no note")
        XCTAssertGreaterThan(note.maxX, Self.size.width - 12, "the note stops part of the way across: \(note)")
    }

    /// The words grow with the reader's text size; at the default they are
    /// 16 and 14 on lines of 20.
    @MainActor func testAnEmptyStatesWordsGrowWithTheTextSize() async throws {
        func words(_ lines: String, _ textSize: DynamicTypeSize) async throws -> CGRect {
            let drawn = try await draw(KozmosEmptyState(title: "", description: lines), textSize: textSize)
            return try XCTUnwrap(drawn.boundingBox(in: whole, where: try near(KozmosColors.primitivesColorsForeground400, 70)), "no words")
        }
        let one = try await words("H", .large), two = try await words("H\nH", .large), large = try await words("H", .accessibility2)
        XCTAssertEqual(two.height - one.height, 20, accuracy: 0.7, "a line is 20")
        XCTAssertGreaterThan(large.height, one.height * 1.5, "the words did not grow")
        func title(_ textSize: DynamicTypeSize) async throws -> CGFloat {
            let drawn = try await draw(KozmosEmptyState(title: "H"), textSize: textSize)
            return try XCTUnwrap(drawn.boundingBox(in: whole, where: isInk), "no title").height
        }
        let small = try await title(.large), grown = try await title(.accessibility2)
        XCTAssertGreaterThan(grown, small * 1.4, "the title did not grow")
    }
}
#endif
