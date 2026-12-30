#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// How the basic parts look, held to what the web and Figma draw: a wrapped
/// label, a split button's halves, a badge's corners, an avatar's photo, a
/// progress track's ends, a card's header, and an icon Kozmos does not know.
final class KozmosBasicsLookTests: XCTestCase {
    private static func near(_ want: (r: UInt8, g: UInt8, b: UInt8, a: UInt8), _ tolerance: Int = 3) -> (UInt8, UInt8, UInt8) -> Bool {
        { r, g, b in
            abs(Int(r) - Int(want.r)) <= tolerance && abs(Int(g) - Int(want.g)) <= tolerance && abs(Int(b) - Int(want.b)) <= tolerance
        }
    }

    @MainActor private func draw(_ view: some View, _ size: CGSize, textSize: DynamicTypeSize = .large) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            view.frame(width: size.width, height: size.height, alignment: .topLeading).background(Color.white).ignoresSafeArea()
                .environment(\.colorScheme, .light).environment(\.dynamicTypeSize, textSize), size: size)
    }

    /// A label over two lines is centred in the button, each line on the
    /// button's middle, as one line is.
    @MainActor func testAWrappedLabelIsCentred() async throws {
        let size = CGSize(width: 160, height: 90)
        let drawn = try await draw(KozmosButton("HHHHHHHHHH HHH", fillsWidth: true) {}, size)
        let white: (UInt8, UInt8, UInt8) -> Bool = { r, g, b in r > 235 && g > 235 && b > 235 }
        // Inside the button's corners, a line at a time.
        let words = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 14, y: 6, width: 132, height: 48), where: white), "no words")
        let half = words.height / 2 - 2
        for (name, y) in [("first", words.minY), ("second", words.maxY - half)] {
            let line = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 14, y: y, width: 132, height: half), where: white), "no \(name) line")
            XCTAssertEqual(line.midX, 80, accuracy: 1, "the \(name) line: \(line)")
        }
    }

    /// Both halves are Button's 44 at the default text size, and as tall as
    /// each other at any; the menu half is as wide as an icon button.
    @MainActor func testASplitButtonsHalvesAreOneHeight() async throws {
        let fill = Self.near(try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, in: .light))
        for textSize in [DynamicTypeSize.large, .accessibility3] {
            let size = CGSize(width: 390, height: 200)
            let drawn = try await draw(KozmosSplitButton(label: "Directions", mainAction: {}, menuContent: { Button("Copy link") {} }), size, textSize: textSize)
            let button = try await draw(KozmosButton("Directions") {}, size, textSize: textSize)
            let whole = CGRect(origin: .zero, size: size)
            let both = try XCTUnwrap(drawn.boundingBox(in: whole, where: fill)), alone = try XCTUnwrap(button.boundingBox(in: whole, where: fill))
            // The line between the halves: no fill from top to bottom.
            let columns = Int((both.minX + 30) * drawn.scale)..<Int(both.maxX * drawn.scale)
            let gap = CGFloat(try XCTUnwrap(columns.first {
                drawn.count(in: CGRect(x: (CGFloat($0) + 0.1) / drawn.scale, y: both.minY, width: 1 / drawn.scale, height: both.height), where: fill) == 0
            }, "one half")) / drawn.scale
            let action = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: gap, height: size.height), where: fill))
            let menu = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: gap, y: 0, width: size.width - gap, height: size.height), where: fill))
            XCTAssertEqual(action.width, alone.width, accuracy: 0.7, "\(textSize): the action half is a Button")
            XCTAssertEqual(action.height, alone.height, accuracy: 0.7, "\(textSize): the action half is a Button")
            XCTAssertEqual(menu.height, action.height, accuracy: 0.4, "\(textSize): the menu half is as tall as the action")
            if textSize == .large {
                XCTAssertEqual(action.height, 44, accuracy: 0.4)
                XCTAssertEqual(menu.width, 44, accuracy: 0.4)
            }
        }
    }

    /// A badge's corner is the control's: at Chip's heights, a pill.
    @MainActor func testABadgesCornersAreTheControls() async throws {
        let size = CGSize(width: 120, height: 40)
        let badge = try await draw(KozmosBadge("HH", variant: .secondary), size)
        let fill = Self.near(try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsNeutralButtonBackgroundIdle, in: .light), 6)
        let box = try XCTUnwrap(badge.boundingBox(in: CGRect(origin: .zero, size: size), where: fill), "no badge")
        // Its top row starts where the corner ends.
        let top = try XCTUnwrap(badge.boundingBox(in: CGRect(x: 0, y: box.minY, width: size.width, height: 1 / badge.scale), where: fill))
        XCTAssertGreaterThan(top.minX - box.minX, 8, "a corner of 16 starts its flat edge well in; one of 4 at about 3")
    }

    /// A photo that is not square is cropped, not squashed.
    @MainActor func testAnAvatarsPhotoIsCroppedNotSquashed() async throws {
        // Three times as wide as tall, a blue square in its middle.
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        let photo = UIGraphicsImageRenderer(size: CGSize(width: 240, height: 80), format: format).image { context in
            UIColor.red.setFill(); context.fill(CGRect(x: 0, y: 0, width: 240, height: 80))
            UIColor.blue.setFill(); context.fill(CGRect(x: 100, y: 20, width: 40, height: 40))
        }
        // As the avatar places what it has loaded; nothing loads in a test.
        let pixels = try await draw(KozmosAvatar.photo(Image(uiImage: photo)).frame(width: 40, height: 40).clipShape(Circle()), CGSize(width: 40, height: 40))
        let drawn = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: 0, y: 0, width: 40, height: 40)) { r, g, b in b > 200 && r < 60 && g < 60 }, "no photo")
        XCTAssertEqual(drawn.width, 20, accuracy: 1, "half the height, and as wide as it is tall")
        XCTAssertEqual(drawn.height, 20, accuracy: 1)
    }

    /// A card's description is 6 under its title, in either header, however
    /// many lines each has.
    @MainActor func testACardsDescriptionIsSixUnderItsTitle() throws {
        func height(_ tone: KozmosCardHeaderTone, _ title: String, _ description: String?) -> CGFloat {
            let header = KozmosCardHeader(tone: tone) { KozmosCardTitle(title, size: .md); if let description { KozmosCardDescription(description) } }
            return UIHostingController(rootView: header.frame(width: 300)).sizeThatFits(in: CGSize(width: 300, height: CGFloat.infinity)).height
        }
        for (words, lines) in [("Three places", 1), ("Three places\non Level 2", 2)] {
            let gap = height(.default, "Lunch", words) - height(.default, "Lunch", nil) - CGFloat(lines) * KozmosTextStep.small.line
            XCTAssertEqual(gap, 6, accuracy: 0.4, "\(lines) lines")
        }
        // The strip has a height of its own, so there it is read from line to line.
        func apart(_ tone: KozmosCardHeaderTone) throws -> CGFloat {
            let texts = DrawnTexts.read(KozmosCardHeader(tone: tone) { KozmosCardTitle("Lunch", size: .md); KozmosCardDescription("Three places") }, width: 300, height: 200)
            return try XCTUnwrap(texts.first { $0.words == "Three places" }?.baselines.first) - XCTUnwrap(texts.first { $0.words == "Lunch" }?.baselines.first)
        }
        XCTAssertEqual(try apart(.subtle), try apart(.default), accuracy: 0.4, "the strip's")
    }

    /// A name Kozmos does not know draws nothing and takes no room, and a
    /// debug build says so in the log once: from an icon, an image of one, and
    /// a part that leaves out an icon it cannot draw.
    @MainActor func testAnUnknownIconDrawsNothingAndSaysSo() throws {
        let log = KozmosUnknownIcon.log
        defer { KozmosUnknownIcon.log = log }
        var said: [String] = []
        KozmosUnknownIcon.log = { said.append($0) }
        func size(_ view: some View) -> CGSize {
            let host = UIHostingController(rootView: view)
            host.view.frame = CGRect(x: 0, y: 0, width: 100, height: 100)
            host.view.layoutIfNeeded()
            return host.sizeThatFits(in: CGSize(width: 100, height: 100))
        }
        XCTAssertEqual(size(HStack(spacing: 8) { Color.clear.frame(width: 10, height: 10); KozmosIcon("no-such-icon-1") }).width, 10)
        XCTAssertEqual(said.count, 1, "\(said)")
        XCTAssertTrue(said.first?.contains("\"no-such-icon-1\"") ?? false, "\(said)")
        _ = size(KozmosIcon("no-such-icon-1"))
        XCTAssertEqual(said.count, 1, "said once: \(said)")
        _ = KozmosIcon.image("no-such-icon-2")
        XCTAssertEqual(said.count, 2, "an image of it")
        XCTAssertFalse(KozmosIcon.drawsArtwork(for: "no-such-icon-3"))
        XCTAssertEqual(said.count, 3, "a part that asks first")
        for name in ["home-line", "home", "trash-01"] { _ = size(KozmosIcon(name)); _ = KozmosIcon.image(name) }
        XCTAssertEqual(said.count, 3, "a name it knows: \(said.dropFirst(3))")
    }

    /// The track and its fill end where their room and their range do: a
    /// round cap ran half the line past each, over the fill's start in grey.
    @MainActor func testAProgressTrackStaysInItsRoom() async throws {
        let size = CGSize(width: 320, height: 30)
        let grey = Self.near(try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground300, in: .light))
        let theme = Self.near(try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: .light))
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            func track(_ value: Double) async throws -> RenderedPixels {
                try await draw(KozmosProgressTrack(activeRange: .init(start: 0, end: 1), value: value)
                    .frame(width: 280).environment(\.layoutDirection, direction).padding(.leading, 20), size)
            }
            let whole = CGRect(origin: .zero, size: size), rtl = direction == .rightToLeft
            let unstarted = try await track(0.0001)
            let empty = try XCTUnwrap(unstarted.boundingBox(in: whole, where: grey))
            XCTAssertEqual(empty.minX, 20, accuracy: 0.7, "\(direction): the track's start")
            XCTAssertEqual(empty.maxX, 300, accuracy: 0.7, "\(direction): the track's end")
            let half = try await track(0.5)
            let fill = try XCTUnwrap(half.boundingBox(in: whole, where: theme))
            XCTAssertEqual(rtl ? fill.maxX : fill.minX, rtl ? 300 : 20, accuracy: 0.7, "\(direction): the fill starts with the track")
            XCTAssertEqual(rtl ? fill.minX : fill.maxX, 160, accuracy: 0.7, "\(direction): the fill ends at half")
            // No grey before the fill.
            let before = CGRect(x: rtl ? 290 : 0, y: 0, width: 30, height: 30)
            XCTAssertNil(half.boundingBox(in: before, where: grey), "\(direction): grey shows before the fill")
        }
    }
}
#endif
