#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// GAP-241: what is drawn over a camera while a person scans a code, hosted,
/// as it scrolls. `KozmosViewfinderPlanTests` has the sums; here they are
/// drawn, and heard.
final class KozmosScannerViewfinderTests: XCTestCase {
    private static let phone = CGSize(width: 390, height: 844)
    private static let wall = Color(red: 0, green: 0, blue: 1)

    private func scanner(title: String = "Scan a code", detected: Bool = false, frameLabel: String? = "Hold the code inside the square",
                         hint: String = "Point the camera at the code on the wall.", level: KozmosHeadingLevel = .h1,
                         onClose: @escaping () -> Void = {}) -> KozmosScannerViewfinder<Color, KozmosButton> {
        KozmosScannerViewfinder(title: title, titleLevel: level, closeLabel: "Close the scanner", frameLabel: frameLabel,
                                hint: hint, detected: detected, onClose: onClose) {
            Self.wall
        } action: {
            KozmosButton("Enter a code instead", variant: .link) {}
        }
    }

    @MainActor private func draw<V: View>(_ view: V, _ scheme: ColorScheme = .light, size: CGSize = phone, _ direction: LayoutDirection = .leftToRight,
                                          text: DynamicTypeSize = .large) async throws -> RenderedPixels {
        try await RenderedPixels.render(view.environment(\.layoutDirection, direction).dynamicTypeSize(text)
            .environment(\.colorScheme, scheme), size: size)
    }

    private static func white(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r > 235 && g > 235 && b > 235 }
    private static func clear(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r < 20 && g < 20 && b > 235 }
    /// The wall under 45 % black.
    private static func dimmed(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r < 20 && g < 20 && (130...150).contains(b) }

    /// A clear square of 250 in a white edge of 3 and the rest 45 % darker, to
    /// the box's every edge, in both themes and both directions.
    @MainActor func testTheSquareIsClearInItsEdgeAndTheRestIsDimmed() async throws {
        let middle = CGRect(x: 40, y: 200, width: 310, height: 330)
        for scheme in [ColorScheme.light, .dark] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let name = "\(scheme), \(direction)", pixels = try await draw(scanner(), scheme, direction)
                let edge = try XCTUnwrap(pixels.boundingBox(in: middle, where: Self.white), "\(name): no edge")
                XCTAssertEqual(edge.width, 256, accuracy: 0.7, name)
                XCTAssertEqual(edge.height, 256, accuracy: 0.7, name)
                XCTAssertEqual(edge.midX, 195, accuracy: 0.4, name)
                XCTAssertEqual(edge.minY, 16 + 215.8, accuracy: 0.7, name)
                let hole = try XCTUnwrap(pixels.boundingBox(in: middle, where: Self.clear), "\(name): nothing is clear")
                XCTAssertEqual(hole.width, 250, accuracy: 0.7, name)
                for corner in [CGRect(x: 0, y: 0, width: 8, height: 8), CGRect(x: 382, y: 836, width: 8, height: 8), CGRect(x: 180, y: 600, width: 8, height: 8)] {
                    XCTAssertGreaterThan(pixels.count(in: corner, where: Self.dimmed), 500, "\(name): not dimmed at \(corner.origin)")
                }
            }
        }
    }

    /// On a phone on its side the square keeps its size in the middle, with the
    /// close at its start and the card at its end (GAP-655).
    @MainActor func testOnAPhonesSideTheCardStandsBesideTheSquare() async throws {
        let size = CGSize(width: 740, height: 360)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let pixels = try await draw(scanner(), size: size, direction), name = "\(direction)"
            let hole = try XCTUnwrap(pixels.boundingBox(in: CGRect(origin: .zero, size: size), where: Self.clear), "\(name): nothing is clear")
            XCTAssertEqual(hole.width, 250, accuracy: 0.7, name)
            XCTAssertEqual(hole.midX, 370, accuracy: 0.7, name)
            XCTAssertEqual(hole.midY, 180, accuracy: 0.7, name)
            // The card: 210 wide, 16 from the box's end, its middle the square's. Its edge, 1 of it, is no white.
            let end = direction == .leftToRight ? CGRect(x: 502, y: 0, width: 238, height: 360) : CGRect(x: 0, y: 0, width: 238, height: 360)
            let card = try XCTUnwrap(pixels.boundingBox(in: end, where: Self.white), "\(name): no card")
            XCTAssertEqual(card.width + 2, 210, accuracy: 0.7, name)
            XCTAssertEqual(direction == .leftToRight ? 740 - card.maxX : card.minX, 17, accuracy: 0.7, name)
            XCTAssertEqual(card.midY, 180, accuracy: 1, name)
        }
    }

    /// Before there is a picture it is dark in both themes.
    @MainActor func testWithNoPictureItIsDark() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let bare = KozmosScannerViewfinder(title: "Scan a code", closeLabel: "Close", hint: "Wait.", onClose: {})
            let pixels = try await draw(bare, scheme)
            let dark = pixels.count(in: CGRect(x: 190, y: 340, width: 10, height: 10)) { r, _, _ in r < 70 }
            XCTAssertGreaterThan(dark, 800, "\(scheme)")
        }
    }

    /// The close button is at the start of the row and the title after it, in
    /// white, and the card is 16 from each side, at the foot.
    @MainActor func testTheHeaderIsMirroredAndTheCardStandsAtTheFoot() async throws {
        for (direction, words) in [(LayoutDirection.leftToRight, CGRect(x: 66, y: 16, width: 150, height: 44)), (.rightToLeft, CGRect(x: 174, y: 16, width: 150, height: 44))] {
            let pixels = try await draw(scanner(), .light, direction)
            XCTAssertGreaterThan(pixels.count(in: words, where: Self.white), 800, "\(direction): no title")
            let card = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: 0, y: 650, width: 390, height: 194), where: Self.white))
            XCTAssertEqual(card.minX, 17, accuracy: 1, "\(direction)")
            XCTAssertEqual(card.maxX, 373, accuracy: 1, "\(direction)")
            XCTAssertEqual(card.maxY, 827, accuracy: 1, "\(direction)")
        }
    }

    /// Read: the edge is green and a tick stands in the middle; the square
    /// stays where it was.
    @MainActor func testACodeThatIsReadTurnsTheEdgeGreenWithATickInTheMiddle() async throws {
        let middle = CGRect(x: 40, y: 200, width: 310, height: 330)
        for scheme in [ColorScheme.light, .dark] {
            let pixels = try await draw(scanner(detected: true, hint: "Code found."), scheme)
            let green = try DrawnPixels.resolved(KozmosColors.primitivesColorsEmotionalSuccess500, in: scheme)
            let edge = try XCTUnwrap(pixels.boundingBox(in: middle) { DrawnPixels.matches(green)($0, $1, $2, 255) }, "\(scheme): no green edge")
            XCTAssertEqual(edge.width, 256, accuracy: 0.7, "\(scheme)")
            XCTAssertEqual(edge.minY, 16 + 215.8, accuracy: 0.7, "\(scheme): it moved")
            let surface = try DrawnPixels.resolved(KozmosColors.semanticsEmotionSuccessSurface, in: scheme)
            let disc = try XCTUnwrap(pixels.boundingBox(in: middle) { DrawnPixels.matches(surface, tolerance: 3)($0, $1, $2, 255) }, "\(scheme): no mark")
            XCTAssertEqual(disc.width, 56, accuracy: 0.8, "\(scheme)")
            XCTAssertEqual(disc.midY, edge.midY, accuracy: 0.5, "\(scheme)")
        }
    }

    /// On a small phone at twice the text the square gives way, and the card,
    /// its words and its action stay whole.
    @MainActor func testAtTheLargestTextTheSquareGivesWayAndNothingMeets() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let size = CGSize(width: 320, height: 568), pixels = try await draw(scanner(), scheme, size: size, text: .accessibility3)
            let hole = try XCTUnwrap(pixels.boundingBox(in: CGRect(origin: .zero, size: size), where: Self.clear), "\(scheme): no square")
            XCTAssertLessThan(hole.width, 240, "\(scheme)")
            XCTAssertGreaterThanOrEqual(hole.width, 89, "\(scheme)")
            XCTAssertEqual(hole.width, hole.height, accuracy: 1, "\(scheme): not square")
        }
        let column = scanner().chrome.column(room: 536).frame(width: 288).dynamicTypeSize(.accessibility3)
        try await inspectAccessibility(column) { window in
            let frames = accessibilityElements(window).map(\.accessibilityFrame)
            XCTAssertEqual(frames.count, 5)
            for (above, below) in zip(frames.dropFirst(), frames.dropFirst(2)) { XCTAssertLessThanOrEqual(above.maxY, below.minY + 0.5, "two parts meet: \(frames)") }
        }
    }

    /// A title of two lines is taller than the close, which stays where it
    /// is beside a title of one: in its corner, not in the lines' middle.
    @MainActor func testATitleOfTwoLinesLeavesTheCloseInItsCorner() async throws {
        var closes: [CGRect] = [], titles: [CGRect] = []
        for title in ["Scan a code", "Scan the code on the wall beside the lift"] {
            try await inspectAccessibility(scanner(title: title).chrome.column(room: 536).frame(width: 288)) { window in
                let frames = accessibilityElements(window).map(\.accessibilityFrame)
                XCTAssertEqual(frames.count, 5)
                closes.append(frames[0])
                titles.append(frames[1])
            }
        }
        XCTAssertGreaterThan(titles[1].height, titles[0].height + 20, "one line: \(titles)")
        XCTAssertEqual(closes[1].minY, closes[0].minY, accuracy: 0.5, "\(closes), \(titles)")
        XCTAssertEqual(titles[0].midY, closes[0].midY, accuracy: 0.5, "one line stands in the close's middle: \(closes), \(titles)")
    }

    /// Close, the title as a heading, the square by its name, the hint and the
    /// action; the tick is not read. Read without the scroll view round them,
    /// inside which a test's window finds no element at all; `InteractionTests`
    /// finds them in the app.
    @MainActor func testVoiceOverReadsItFromTheCloseToTheAction() async throws {
        var closed = 0
        try await inspectAccessibility(scanner(detected: true, level: .h2, onClose: { closed += 1 }).chrome.column(room: 700)) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel),
                           ["Close the scanner", "Scan a code", "Hold the code inside the square", "Point the camera at the code on the wall.", "Enter a code instead"])
            XCTAssertEqual(accessibilityHeadings(window), ["Scan a code h2"])
            XCTAssertTrue(try accessibilityElement(named: "Hold the code inside the square", in: window).accessibilityTraits.contains(.image))
            let close = try accessibilityElement(named: "Close the scanner", in: window)
            XCTAssertEqual(close.accessibilityFrame.size, CGSize(width: 44, height: 44))
            XCTAssertTrue(close.accessibilityActivate())
            XCTAssertEqual(closed, 1)
        }
        try await inspectAccessibility(scanner(frameLabel: nil).chrome.column(room: 700)) { window in
            XCTAssertEqual(accessibilityElements(window).count, 4, "a square with no name is read")
        }
    }

    /// The first hint is read where it stands; a new one is said, once, after
    /// what VoiceOver is saying.
    @MainActor func testANewHintIsSaidOnce() async throws {
        final class Hint: ObservableObject { @Published var words = "Point the camera at the code." }
        struct Scans: View {
            @ObservedObject var hint: Hint
            var body: some View { KozmosScannerViewfinder(title: "Scan", closeLabel: "Close", hint: hint.words, onClose: {}) }
        }
        let old = KozmosViewfinderVoice.post; defer { KozmosViewfinderVoice.post = old }
        var said: [KozmosNoticeAnnouncement] = []
        KozmosViewfinderVoice.post = { said.append($0) }
        let hint = Hint()
        try await inspectAccessibility(Scans(hint: hint)) { _ in
            XCTAssertEqual(said, [], "the first hint was said")
            hint.words = "Code found."
            // A busy machine may take its time; then a moment more, for a second one.
            let deadline = Date().addingTimeInterval(20)
            while said.isEmpty, Date() < deadline { try await Task.sleep(nanoseconds: 50_000_000) }
            try await Task.sleep(nanoseconds: 100_000_000)
            XCTAssertEqual(said, [KozmosNoticeAnnouncement(message: "Code found.", queued: true)])
        }
    }
}
#endif
