#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-502: a list of words, numbered or bulleted, drawn as the web's, and an
/// assistant's reply that holds one. The places are read from the drawing and
/// the words from what VoiceOver is given.
final class KozmosListOfWordsTests: XCTestCase {
    private typealias Look = KozmosListOfWordsLook

    /// How wide words are drawn, in the list's own type.
    private func wide(_ words: String, _ size: CGFloat = 14) -> CGFloat {
        (words as NSString).size(withAttributes: [.font: UIFont.systemFont(ofSize: size)]).width
    }

    private func text(_ words: String, in texts: [DrawnText]) throws -> DrawnText {
        try XCTUnwrap(texts.first { $0.words == words }, "\"\(words)\" is not drawn: \(texts)")
    }

    // MARK: Where the marks stand

    /// Every number ends 4 before its words, whatever its length, and the
    /// words 28 in from the list's start: dot under dot. A third digit reaches
    /// back past the start, as the web's does, and moves nothing.
    @MainActor func testNumbersStandDotUnderDotFromTheStartTheyAreGiven() throws {
        for (start, numbers) in [(1, ["1.", "2.", "3."]), (9, ["9.", "10.", "11."]), (99, ["99.", "100.", "101."])] {
            let words = ["Harbour", "Ferry", "Quay"]
            let texts = DrawnTexts.read(
                KozmosList(marker: .number, start: start) { ForEach(words, id: \.self) { KozmosListItem($0) } }
                    .padding(.leading, 40))
            let items = try words.map { try text($0, in: texts) }
            let marks = try numbers.map { try text($0, in: texts) }
            for (mark, item) in zip(marks, items) {
                XCTAssertEqual(item.x, 68, accuracy: 0.6, "\(item) does not start 28 in")
                XCTAssertEqual(mark.x + wide(mark.words), 64, accuracy: 0.6, "\(mark) does not end 4 before its words")
                XCTAssertEqual(mark.baselines[0], item.baselines[0], accuracy: 0.1, "\(mark) is not on its words' line")
                XCTAssertEqual([mark.size, item.size], [14, 14])
                XCTAssertEqual([mark.weight, item.weight], [400, 400])
            }
            XCTAssertEqual(items[1].baselines[0] - items[0].baselines[0], 24, accuracy: 0.1, "4 between two items of 20")
            XCTAssertEqual(items[2].baselines[0] - items[1].baselines[0], 24, accuracy: 0.1)
        }
    }

    /// A bullet of 5, its middle on the small letters', 20 before the words
    /// start. `start` is nothing to it.
    @MainActor func testBulletsStandBeforeTheirWords() throws {
        let list = KozmosList(marker: .bullet, start: 4) { KozmosListItem("Harbour"); KozmosListItem("Ferry") }
        let texts = DrawnTexts.read(list)
        XCTAssertEqual(texts.map(\.words), ["Harbour", "Ferry"], "a bullet is drawn, not written")
        XCTAssertEqual(texts.map(\.x)[0], 20, accuracy: 0.6)
        let drawn = try DrawnPixels.draw(list.foregroundColor(.black), scale: 4)
        XCTAssertEqual(drawn.size.height, 44, accuracy: 0.3, "two lines of 20, 4 apart, and no row or frame round them")
        for (item, baseline) in texts.map({ $0.baselines[0] }).enumerated() {
            let line = CGRect(x: 0, y: CGFloat(item) * 24, width: 18, height: 20)
            let bullet = try XCTUnwrap(drawn.boundingBox(in: line) { _, _, _, a in a > 100 }, "no bullet before item \(item)")
            XCTAssertEqual(bullet.minX, 4, accuracy: 0.3)
            XCTAssertEqual(bullet.width, 5, accuracy: 0.3)
            XCTAssertEqual(bullet.height, 5, accuracy: 0.3)
            XCTAssertEqual(baseline - bullet.midY, 4, accuracy: 0.4, "the bullet's middle over the line")
        }
    }

    /// A list inside an item stands 4 under the item's words, from where they
    /// start, and numbers itself. The item after it goes on counting.
    @MainActor func testAListInsideAnItemStandsUnderItsWords() throws {
        let texts = DrawnTexts.read(KozmosList(marker: .number) {
            KozmosListItem("Harbour")
            KozmosListItem("Ferry") {
                KozmosList(marker: .bullet) { KozmosListItem("Deck"); KozmosListItem("Cabin") }
                KozmosList(marker: .number, start: 7) { KozmosListItem("Bow") }
            }
            KozmosListItem("Quay")
        })
        XCTAssertEqual(texts.filter { $0.words.hasSuffix(".") }.map(\.words), ["1.", "2.", "7.", "3."])
        XCTAssertEqual(try text("Deck", in: texts).x, 48, accuracy: 0.6, "28, and the bullets' 20")
        XCTAssertEqual(try text("Bow", in: texts).x, 56, accuracy: 0.6, "28, and the numbers' 28")
        XCTAssertEqual(try text("Quay", in: texts).x, 28, accuracy: 0.6)
        let lines = try ["Harbour", "Ferry", "Deck", "Cabin", "Bow", "Quay"].map { try text($0, in: texts).baselines[0] }
        for (above, under) in zip(lines, lines.dropFirst()) { XCTAssertEqual(under - above, 24, accuracy: 0.1) }
    }

    /// A wrapped line hangs under its words, not under the number.
    @MainActor func testAWrappedLineHangsUnderItsWords() throws {
        let words = "Press a desk that is free, and it turns blue on the map of the floor."
        let list = KozmosList(marker: .number) { KozmosListItem(words) }.frame(width: 200, alignment: .leading)
        let item = try text(words, in: DrawnTexts.read(list))
        XCTAssertGreaterThan(item.baselines.count, 1, "the words did not wrap")
        XCTAssertEqual(try XCTUnwrap(item.pitch), 20, accuracy: 0.1)
        let drawn = try DrawnPixels.draw(list.foregroundColor(.black), scale: 2)
        let below = CGRect(x: 0, y: 21, width: 27, height: 200)
        XCTAssertNil(drawn.boundingBox(in: below) { _, _, _, a in a > 60 }, "something is drawn under the number")
    }

    /// The marks are at the right, and a number's dot is at its left, where the
    /// words are.
    @MainActor func testRightToLeftTheMarksAreAtTheRight() throws {
        let list = KozmosList(marker: .number, start: 9) { KozmosListItem("مقهى"); KozmosListItem("مصعد") }
            .frame(width: 200, alignment: .leading)
            .environment(\.layoutDirection, .rightToLeft)
        let drawn = try DrawnPixels.draw(list.foregroundColor(.black), scale: 4)
        func ink(_ x: CGFloat, _ width: CGFloat, _ line: CGFloat) -> CGRect? {
            drawn.boundingBox(in: CGRect(x: x, y: line * 24, width: width, height: 20)) { _, _, _, a in a > 100 }
        }
        for line in [CGFloat(0), 1] {
            let words = try XCTUnwrap(ink(0, 173, line), "no words left of the numbers")
            XCTAssertGreaterThan(words.maxX, 165, "the words do not start 28 in from the right")
            // The dot: low on the line, the first ink after the words' end.
            let dot = try XCTUnwrap(ink(173, 7, line), "no dot beside the words on line \(line)")
            XCTAssertLessThan(dot.height, 3, "a digit, not the dot, is beside the words")
        }
        let nine = try XCTUnwrap(ink(180, 20, 0)), ten = try XCTUnwrap(ink(180, 20, 1))
        XCTAssertGreaterThan(nine.height, 8); XCTAssertGreaterThan(ten.width, nine.width + 5)
    }

    /// At the largest text the room grows with the numbers: they still end on
    /// one line, inside the list, and no word is cut.
    @MainActor func testTheMarksGrowWithTheWords() throws {
        let words = "Choose the second floor on the map."
        let texts = DrawnTexts.read(
            KozmosList(marker: .number, start: 98) { KozmosListItem(words); KozmosListItem("Ferry") }.frame(width: 390, alignment: .leading),
            height: 1600, at: .accessibility5)
        let size = KozmosTextStep.small.size(at: .accessibility5), grown = size / 14
        let item = try text(words, in: texts), mark = try text("98.", in: texts), next = try text("99.", in: texts)
        XCTAssertEqual(mark.size, size, accuracy: 0.1)
        XCTAssertEqual(item.x, 28 * grown, accuracy: 0.6)
        for number in [mark, next] {
            XCTAssertGreaterThanOrEqual(number.x, 0, "\(number) leaves the list")
            XCTAssertEqual(number.x + wide(number.words, size), item.x - 4 * grown, accuracy: 1)
        }
        XCTAssertGreaterThan(item.baselines.count, 2, "the words are not all drawn")
    }

    // MARK: Its look

    /// No colour, no frame and no ground of its own: it is read as the words
    /// it stands among.
    @MainActor func testItTakesTheColourOfTheTextAroundIt() throws {
        for (name, list) in [("number", KozmosListMarker.number), ("bullet", .bullet)] {
            let drawn = try DrawnPixels.draw(
                KozmosList(marker: list) { KozmosListItem("Harbour") }.foregroundColor(Color(.sRGB, red: 1, green: 0, blue: 0)), scale: 3)
            XCTAssertEqual(drawn.size.height, 20, accuracy: 0.4, name)
            let other = drawn.boundingBox { r, g, b, a in a > 60 && (Int(r) < Int(a) - 6 || g > 6 || b > 6) }
            XCTAssertNil(other, "\(name): something is drawn in a colour of its own")
            XCTAssertGreaterThan(drawn.size.width, wide("Harbour") + 19, "\(name): no room for a mark")
            let mark = CGRect(x: 0, y: 0, width: 19, height: 20)
            XCTAssertNotNil(drawn.boundingBox(in: mark) { r, _, _, _ in r > 100 }, "\(name): the mark is not in the words' colour")
        }
    }

    /// A list of rows is what it was: no marks in it, with a frame or without,
    /// and a list of words in one of its rows is marked alone.
    @MainActor func testAListOfRowsHasNoMarks() throws {
        for scrolls in [true, false] {
            let texts = DrawnTexts.read(KozmosList(scrolls: scrolls) {
                KozmosListItem("Harbour", description: "By the sea")
                KozmosListItem("Ferry") { KozmosList(marker: .number) { KozmosListItem("Deck") } }
                KozmosListItem("Quay")
            })
            XCTAssertEqual(texts.map(\.words).sorted(), ["1.", "By the sea", "Deck", "Ferry", "Harbour", "Quay"], "scrolls: \(scrolls)")
        }
        let words = KozmosList(marker: .bullet) { KozmosListItem("Harbour") { KozmosList(scrolls: false) { KozmosListItem("Ferry") } } }
        let row = try text("Ferry", in: DrawnTexts.read(words)), item = try text("Harbour", in: DrawnTexts.read(words))
        XCTAssertGreaterThan(row.baselines[0] - item.baselines[0], 34, "a framed row in an item is not 48 tall")
    }

    // MARK: What VoiceOver reads

    /// The number is heard with its words, a bullet is not, and each item is a
    /// stop of its own, a list inside one too.
    @MainActor func testTheNumberIsHeardWithItsWords() async throws {
        try await inspectAccessibility(KozmosList(marker: .number, start: 9) {
            KozmosListItem("Open the map.")
            KozmosListItem("You can ask for:") {
                KozmosList(marker: .bullet) { KozmosListItem("a window seat;"); KozmosListItem("two screens.") }
            }
            KozmosListItem("Press Book.")
        }) { window in
            XCTAssertEqual(self.accessibilityElements(window).map { $0.accessibilityLabel ?? "" },
                           ["9. Open the map.", "10. You can ask for:", "a window seat;", "two screens.", "11. Press Book."])
        }
    }

    // MARK: In the assistant's reply

    private struct Steps: View {
        var status: KozmosAIMessageStatus = .complete
        var steps = ["Open the map.", "Press Book."]
        var opens = true

        var body: some View {
            KozmosAIMessage(status: status, content: {
                if opens { "To book a desk:" }
                KozmosList(marker: .number) { ForEach(steps, id: \.self) { KozmosListItem($0) } }
                if status == .complete { "It is held for a while" }
            })
            .environment(\.kozmosAssistantMotion, false)
        }
    }

    /// 8 between the words and the list on either side, 12 inside the bubble's
    /// line over the first and under the last.
    @MainActor func testAReplysListStandsEightFromItsWords() throws {
        let texts = DrawnTexts.read(Steps())
        XCTAssertEqual(texts.map(\.words), ["To book a desk:", "1.", "Open the map.", "2.", "Press Book.", "It is held for a while"])
        let lines = try ["To book a desk:", "Open the map.", "Press Book.", "It is held for a while"].map { try text($0, in: texts) }
        XCTAssertEqual(lines.map(\.x)[0], 17, accuracy: 0.6)
        XCTAssertEqual(lines.map(\.x)[1], 45, accuracy: 0.6, "17, and the numbers' 28")
        let apart = zip(lines, lines.dropFirst()).map { $1.baselines[0] - $0.baselines[0] }
        for (got, want) in zip(apart, [CGFloat(28), 24, 28]) { XCTAssertEqual(got, want, accuracy: 0.1) }
        let one = DrawnTexts.read(KozmosAIMessage("To book a desk:"))
        XCTAssertEqual(lines[0].baselines[0], one[0].baselines[0], accuracy: 0.1, "the first words are not where a reply's are")
        let tall: CGFloat = try DrawnPixels.draw(Steps().frame(width: 390)).size.height
        XCTAssertEqual(tall, 126, accuracy: 0.6, "13 at each end, four lines of 20, and 8, 4 and 8 between them")
    }

    /// Each paragraph and each item is a stop, and the first says who speaks,
    /// whether it is words or a list.
    @MainActor func testAReplysPartsAreHeardInOrderAfterTheSpeaker() async throws {
        func heard(_ view: some View) async throws -> [String] {
            var labels: [String] = []
            try await inspectAccessibility(view) { window in
                labels = self.accessibilityElements(window).map { $0.accessibilityLabel ?? "" }
            }
            return labels
        }
        let whole = try await heard(Steps())
        XCTAssertEqual(whole, ["Assistant said, To book a desk:", "1. Open the map.", "2. Press Book.", "It is held for a while"])
        let streaming = try await heard(Steps(status: .streaming, steps: ["Open the map."]))
        XCTAssertEqual(streaming, ["Assistant said, Assistant is replying, To book a desk:", "1. Open the map."])
        let list = try await heard(Steps(status: .streaming, opens: false))
        XCTAssertEqual(list, ["Assistant said, Assistant is replying, 1. Open the map.", "2. Press Book."])
        let one = try await heard(KozmosAIMessage("Boots is on Level 1."))
        XCTAssertEqual(one, ["Assistant said, Boots is on Level 1."], "a reply of one text is one stop, as it was")
    }

    /// While it streams nothing is added to it: its words and its list are where
    /// they will be when it is done, over the line that comes last.
    @MainActor func testAStreamingReplyStandsAsItWillWhenItIsDone() throws {
        for opens in [true, false] {
            let streaming = DrawnTexts.read(Steps(status: .streaming, opens: opens)), done = DrawnTexts.read(Steps(opens: opens))
            XCTAssertEqual(streaming.map(\.words) + ["It is held for a while"], done.map(\.words))
            for (one, other) in zip(streaming, done) {
                XCTAssertEqual(one.x, other.x, accuracy: 0.1, one.words)
                XCTAssertEqual(one.baselines[0], other.baselines[0], accuracy: 0.1, one.words)
            }
        }
    }

    @MainActor private final class Reply: ObservableObject {
        @Published var steps: [String]?
        @Published var status = KozmosAIMessageStatus.streaming
    }

    private struct Thread: View {
        @ObservedObject var reply: Reply
        let say: (String) -> Void

        var body: some View {
            KozmosAIMessageList {
                KozmosUserMessage("How do I book a desk?")
                if let steps = reply.steps { Steps(status: reply.status, steps: steps) }
            }
            .environment(\.kozmosAssistantSay, say)
        }
    }

    /// The thread says the whole reply once, as it completes, its numbers too,
    /// and nothing for an item it grows by.
    @MainActor func testTheThreadSaysTheWholeReplyOnceWithItsNumbers() async throws {
        let ear = KozmosAssistantEar(), reply = Reply()
        let close = await kozmosAssistantHost(Thread(reply: reply, say: ear.say))
        defer { close() }
        _ = ear.take()
        reply.steps = []
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Assistant said, Assistant is replying, To book a desk:"])
        reply.steps = ["Open the map"]
        await kozmosAssistantSettle()
        reply.steps = ["Open the map", "Press Book."]
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), [], "an item that streamed in was announced")
        reply.status = .complete
        await kozmosAssistantSettle()
        XCTAssertEqual(ear.take(), ["Assistant said, To book a desk: 1. Open the map. 2. Press Book. It is held for a while"])
    }

    /// Nothing built is a reply with no words yet, as a text of nil is: what
    /// the assistant is doing, then, timed out, the words for that.
    @MainActor func testAReplyWithNothingInItYetIsAsOneWithoutText() async throws {
        let none = KozmosAIMessage(status: .timedOut, content: { "" })
        XCTAssertEqual(DrawnTexts.read(none).map(\.words), ["The assistant did not reply in time."])
        XCTAssertEqual(none.spoken, "Assistant said, The assistant did not reply in time.")
        let begun = KozmosAIMessage(status: .streaming, activity: "Looking", content: { "" })
        XCTAssertEqual(begun.spoken, "Assistant said, Assistant is replying, Looking")
        XCTAssertEqual(DrawnTexts.read(begun.environment(\.kozmosAssistantMotion, false)).map(\.words), ["Looking"])
    }
}
#endif
