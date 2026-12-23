import SwiftUI
import XCTest
@testable import Kozmos

/// A labelled map control is as wide as its mark, its words and its 12 at each
/// side: at least 48, at most 256, and never wider than its room, as the web's
/// `max-width` and Compose's `widthIn` have it (GAP-550). A
/// `frame(maxWidth: 256)` stretched it to 256 wherever that much was offered,
/// with its words centred in the empty surface.
///
/// Drawn without a window by `DrawnPixels`, so these run in `swift test` on a
/// Mac as well as on a simulator: the width is the drawn surface's.
@MainActor final class KozmosMapControlButtonWidthTests: XCTestCase {
    private static let mark: CGFloat = 24
    private static let long = "Barrierefreie Route durch das Hauptgebäude bis zum Ausgang"

    private func control(_ label: String, state: String? = nil, presentation: KozmosMapControlButtonPresentation = .labelled,
                         placement: KozmosMapControlButtonLabelPlacement = .inline, mark: CGFloat = mark) -> some View {
        KozmosMapControlButton(label: label, stateLabel: state, presentation: presentation, labelPlacement: placement, action: {}) {
            Color.clear.frame(width: mark, height: mark)
        }
    }

    /// The drawn surface, the map's grey round it, in a room of `room`: its
    /// place is measured from the room's left edge.
    private func surface<V: View>(_ view: V, room: CGFloat, type: DynamicTypeSize = .large, direction: LayoutDirection = .leftToRight,
                                  in part: ClosedRange<CGFloat>? = nil) throws -> CGRect {
        let margin: CGFloat = 60
        let drawn = try DrawnPixels.draw(
            view.frame(width: room, alignment: .leading)
                .padding(margin)
                .background(KozmosColors.primitivesColorsBackground100)
                .environment(\.colorScheme, .light)
                .environment(\.layoutDirection, direction)
                .environment(\.dynamicTypeSize, type))
        let x = part ?? 0...room
        let region = CGRect(x: margin + x.lowerBound - 1, y: 0, width: x.upperBound - x.lowerBound + 2, height: drawn.size.height)
        let box = try XCTUnwrap(drawn.boundingBox(in: region, where: { r, g, b, a in a > 240 && r > 240 && g > 240 && b > 240 }),
                                "no surface was drawn")
        return box.offsetBy(dx: -margin, dy: -margin)
    }

    /// What the words take on one line, as the control sets them.
    private func words(_ text: String, type: DynamicTypeSize = .large) throws -> CGFloat {
        try DrawnPixels.draw(Text(text).font(KozmosTypography.font(.callout).weight(.bold)).lineLimit(1).fixedSize()
            .environment(\.dynamicTypeSize, type)).size.width
    }

    func testALabelledControlIsAsWideAsItsWordsInAWideRoom() throws {
        for label in ["Exit", "Step-free", "Barrierefreie Route"] {
            let own = try 12 + Self.mark + 8 + words(label) + 12
            let box = try surface(control(label), room: 600)
            XCTAssertEqual(box.width, own, accuracy: 1.5, "\(label): the surface is \(box.width) wide")
            XCTAssertEqual(box.minX, 0, accuracy: 1, "\(label): the surface starts at \(box.minX)")
            XCTAssertEqual(box.height, 48, accuracy: 1, "\(label): the surface is \(box.height) tall")
        }
    }

    func testBothPlacementsOfTheStateHugTheirWords() throws {
        let inline = try surface(control("Focus", state: "Off", placement: .inline), room: 600)
        XCTAssertEqual(inline.width, try 12 + Self.mark + 8 + words("Focus") + 4 + words("Off") + 12, accuracy: 2, "inline")
        let stacked = try surface(control("Focus", state: "Off", placement: .stacked), room: 600)
        XCTAssertEqual(stacked.width, try 12 + Self.mark + 8 + words("Focus") + 12, accuracy: 1.5, "stacked")
    }

    func testAShortNameKeepsThe48() throws {
        let box = try surface(control("i", mark: 8), room: 600)
        XCTAssertEqual(box.width, 48, accuracy: 1)
    }

    func testIconOnlyIsThe48Square() throws {
        let box = try surface(control("Barrierefreie Route", presentation: .iconOnly), room: 600)
        XCTAssertEqual(box.width, 48, accuracy: 1)
        XCTAssertEqual(box.height, 48, accuracy: 1)
    }

    /// The words are cut, and the surface takes what they leave: up to a
    /// letter short of the cap.
    func testLongWordsStopAt256() throws {
        for placement in [KozmosMapControlButtonLabelPlacement.inline, .stacked] {
            let box = try surface(control(Self.long, placement: placement), room: 600)
            XCTAssertLessThanOrEqual(box.width, 256.5, "\(placement)")
            XCTAssertGreaterThan(box.width, 236, "\(placement)")
        }
    }

    func testARoomNarrowerThanTheWordsCutsThem() throws {
        let box = try surface(control("Barrierefreie Route"), room: 140)
        XCTAssertLessThanOrEqual(box.width, 140.5)
        XCTAssertGreaterThan(box.width, 110)
    }

    /// At the largest type the words widen it, to the cap.
    func testLargeTypeWidensItWithItsWordsUpToTheCap() throws {
        for type in [DynamicTypeSize.xxxLarge, .accessibility3] {
            let own = try 12 + Self.mark + 8 + words("Exit", type: type) + 12
            let box = try surface(control("Exit"), room: 600, type: type)
            XCTAssertEqual(box.width, min(own, 256), accuracy: 2, "\(type)")
        }
    }

    /// Right to left it starts at the right of its room.
    func testRightToLeftItHugsAtItsOwnStart() throws {
        let own = try 12 + Self.mark + 8 + words("مسار بلا درج") + 12
        let box = try surface(control("مسار بلا درج"), room: 600, direction: .rightToLeft)
        XCTAssertEqual(box.width, own, accuracy: 2)
        XCTAssertEqual(box.maxX, 600, accuracy: 1)
    }

    /// The bottom corners of a 360 phone, 16 at each side: the control keeps
    /// to its words and the level tile to its 48, at the other end.
    func testBesideTheLevelTileItLeavesTheMapBetweenThem() throws {
        let row = HStack(spacing: 0) {
            control("Barrierefreie Route")
            Spacer(minLength: 16)
            control("Level 1", presentation: .iconOnly)
        }
        let own = try 12 + Self.mark + 8 + words("Barrierefreie Route") + 12
        let start = try surface(row, room: 328, in: 0...270)
        XCTAssertEqual(start.width, own, accuracy: 1.5)
        let end = try surface(row, room: 328, in: 275...328)
        XCTAssertEqual(end.minX, 280, accuracy: 1)
        XCTAssertEqual(end.width, 48, accuracy: 1)
    }
}
