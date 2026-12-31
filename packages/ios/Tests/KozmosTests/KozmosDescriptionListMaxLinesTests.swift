import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-331: a long value is held to its first lines, with a link under it that
/// shows the rest and folds it again, and only where the words are cut.
final class KozmosDescriptionListMaxLinesTests: XCTestCase {
    private let notes = "Rented until March. The north wall is glazed and takes no fixings. Deliveries come through the loading bay on Level 0, before nine."

    @MainActor private func draw(_ view: some View, width: CGFloat = 240, scheme: ColorScheme = .light,
                                 direction: LayoutDirection = .leftToRight, type: DynamicTypeSize = .large) throws -> DrawnPixels {
        try DrawnPixels.draw(view.frame(width: width).environment(\.colorScheme, scheme)
            .environment(\.layoutDirection, direction).environment(\.dynamicTypeSize, type))
    }

    /// The label's 16, 4, so many lines of 20 and the link's 44.
    @MainActor func testACutValueIsItsLinesAndItsLink() throws {
        for lines in 1...3 {
            let drawn = try draw(KozmosDescriptionListItem(label: "Notes", value: notes, maxLines: lines))
            XCTAssertEqual(drawn.size.height, 20 + CGFloat(lines) * 20 + 44, accuracy: 0.5, "\(lines) lines")
        }
    }

    @MainActor func testAValueThatFitsIsDrawnAsItWasWithNoLink() throws {
        for scheme in [ColorScheme.light, .dark] {
            for (value, lines) in [("Gate A12", 1), ("Gate A12", 3), (notes, 20)] {
                let before = try draw(KozmosDescriptionListItem(label: "Notes", value: value), scheme: scheme)
                assertDrawnAlike(before, try draw(KozmosDescriptionListItem(label: "Notes", value: value, maxLines: lines), scheme: scheme), "\(value) \(lines)")
            }
        }
    }

    @MainActor func testWithNoLinesAskedForItIsTheItemItWas() throws {
        let before = try draw(KozmosDescriptionListItem(label: "Notes", value: notes))
        XCTAssertGreaterThan(before.size.height, 20 + 3 * 20, "the words are whole")
        for lines in [nil, 0, -1] as [Int?] {
            assertDrawnAlike(before, try draw(KozmosDescriptionListItem(label: "Notes", value: notes, maxLines: lines)), "\(String(describing: lines))")
        }
    }

    @MainActor func testTheLinkComesAndGoesWithTheWidth() throws {
        let item = KozmosDescriptionListItem(label: "Notes", value: notes, maxLines: 3)
        XCTAssertEqual(try draw(item, width: 240).size.height, 20 + 60 + 44, accuracy: 0.5)
        XCTAssertEqual(try draw(item, width: 1200).size.height, 20 + 20, accuracy: 0.5)
        XCTAssertEqual(try draw(item, width: 520).size.height, 20 + 40, accuracy: 0.5)
    }

    /// The same beside an action, on the middle of the value where it fits.
    @MainActor func testTheActionBesideAValueThatFitsStandsWhereItDid() throws {
        func item(_ lines: Int?) -> some View {
            KozmosDescriptionListItem(label: "Name", value: "Gate A12", maxLines: lines) { Color.red.frame(width: 20, height: 28) }
        }
        assertDrawnAlike(try draw(item(nil)), try draw(item(2)))
    }

    #if os(iOS)
    /// Read in a window: what VoiceOver is given of the link is UIKit's, which
    /// `ImageRenderer` covers with a mark of its own.
    @MainActor private func render(_ view: some View, width: CGFloat, direction: LayoutDirection = .leftToRight,
                                   type: DynamicTypeSize = .large) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            VStack(spacing: 0) { view; Spacer(minLength: 0) }.frame(width: width).background(Color.white)
                .environment(\.colorScheme, .light).environment(\.layoutDirection, direction).environment(\.dynamicTypeSize, type),
            size: CGSize(width: width, height: 400))
    }

    /// Both are of the letter H, whose strokes stand at its edges.
    @MainActor func testTheLinksWordsStartWhereTheValuesDo() async throws {
        let whole = CGRect(x: 0, y: 0, width: 160, height: 400)
        for type in [DynamicTypeSize.large, .accessibility1] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let on = "\(type) \(direction)"
                let drawn = try await render(KozmosDescriptionListItem(label: "I", value: "HHH HHH HHH HHH HHH HHH HHH HHH HHH", maxLines: 2, readMoreLabel: "HHH"),
                                             width: 160, direction: direction, type: type)
                let value = try XCTUnwrap(drawn.boundingBox(in: whole, where: RenderedPixels.isDarkText), "\(on): no value")
                let link = try XCTUnwrap(drawn.boundingBox(in: whole, where: RenderedPixels.isTheme), "\(on): no link")
                if direction == .leftToRight { XCTAssertEqual(link.minX, value.minX, accuracy: 1, on) }
                else { XCTAssertEqual(link.maxX, value.maxX, accuracy: 1, on) }
                XCTAssertGreaterThan(link.minY, value.maxY, on)
            }
        }
    }

    /// An action stands on the middle of the value and its link.
    @MainActor func testTheActionStandsOnTheMiddleOfTheValueAndItsLink() async throws {
        let item = KozmosDescriptionListItem(label: "Notes", value: notes, maxLines: 2) {
            Color(red: 1, green: 0, blue: 0).frame(width: 20, height: 20)
        }
        let drawn = try await render(item, width: 240)
        let action = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: 240, height: 400)) { r, g, b in r > 200 && g < 60 && b < 60 })
        XCTAssertEqual(action.midY, 20 + (40 + 44) / 2, accuracy: 0.5)
        XCTAssertEqual(action.maxX, 240, accuracy: 0.5)
    }

    @MainActor func testTheLinkSaysWhetherTheValueIsOpenAndTheWholeValueIsHeardEitherWay() async throws {
        let list = KozmosDescriptionList {
            KozmosDescriptionListItem(label: "Name", value: "Gate A12", maxLines: 2)
            KozmosDescriptionListItem(label: "Notes", value: notes, maxLines: 2) { KozmosButton("Copy") {} }
        }
        try await inspectAccessibility(list, size: CGSize(width: 260, height: 844)) { window in
            @MainActor func labels() -> [String] { accessibilityElements(window).compactMap(\.accessibilityLabel) }
            XCTAssertEqual(labels(), ["Name", "Notes", "Read more", "Copy"], describeAccessibility(window))
            XCTAssertEqual(try accessibilityElement(named: "Notes", in: window).accessibilityValue, notes)
            let more = try accessibilityElement(named: "Read more", in: window)
            XCTAssertTrue(more.accessibilityTraits.contains(.button))
            XCTAssertGreaterThanOrEqual(frame(more, in: window).height, 44)
            XCTAssertGreaterThanOrEqual(frame(more, in: window).width, 44)
            @MainActor func height() throws -> CGFloat { try accessibilityElement(named: "Notes", in: window).accessibilityFrame.height }
            XCTAssertEqual(try height(), 20 + 40, accuracy: 3)
            if #available(iOS 18.0, *) { XCTAssertEqual(more.accessibilityExpandedStatus, .collapsed) }

            XCTAssertTrue(more.accessibilityActivate())
            try await Task.sleep(nanoseconds: 200_000_000)
            XCTAssertEqual(labels(), ["Name", "Notes", "Read less", "Copy"], describeAccessibility(window))
            XCTAssertEqual(try accessibilityElement(named: "Notes", in: window).accessibilityValue, notes)
            let less = try accessibilityElement(named: "Read less", in: window)
            XCTAssertGreaterThanOrEqual(try height(), 20 + 77, "the rest is not shown")
            if #available(iOS 18.0, *) {
                XCTAssertEqual(less.accessibilityExpandedStatus, .expanded)
                XCTAssertTrue(less === more, "another control, so VoiceOver loses its place")
            }

            XCTAssertTrue(less.accessibilityActivate())
            try await Task.sleep(nanoseconds: 200_000_000)
            XCTAssertEqual(try height(), 20 + 40, accuracy: 3)
            _ = try accessibilityElement(named: "Read more", in: window)
        }
    }

    /// The link's is a view, which says no frame in a window without a scene.
    @MainActor private func frame(_ element: NSObject, in window: UIWindow) -> CGRect {
        (element as? UIView).map { $0.convert($0.bounds, to: window) } ?? element.accessibilityFrame
    }

    @MainActor func testItTakesTheAppsWords() async throws {
        let item = KozmosDescriptionListItem(label: "Notlar", value: notes, maxLines: 1, readMoreLabel: "Devamı", readLessLabel: "Daha az")
        try await inspectAccessibility(item) { window in
            XCTAssertTrue(try accessibilityElement(named: "Devamı", in: window).accessibilityActivate())
            try await Task.sleep(nanoseconds: 200_000_000)
            _ = try accessibilityElement(named: "Daha az", in: window)
        }
    }

    /// The link's room is there from the first layout, so a record under it
    /// does not move as it comes.
    @MainActor func testItsHeightIsRightFromTheFirstLayout() async throws {
        let host = UIHostingController(rootView: KozmosDescriptionListItem(label: "Notes", value: notes, maxLines: 2))
        XCTAssertEqual(host.sizeThatFits(in: CGSize(width: 240, height: 2000)).height, 20 + 40 + 44, accuracy: 0.5)
    }
    #endif
}
