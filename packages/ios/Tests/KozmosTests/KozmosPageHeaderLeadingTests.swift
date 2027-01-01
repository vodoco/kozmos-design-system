import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-327: a client's logo or its initials stand before a page's title, on
/// the middle of the title's first line and outside its heading, React's
/// `leading`.
final class KozmosPageHeaderLeadingTests: XCTestCase {
    private static let width: CGFloat = 800
    private static let side = KozmosContainerInset.padding(.window, width: width)

    @MainActor private func draw(_ view: some View, width: CGFloat = width, direction: LayoutDirection = .leftToRight,
                                 type: DynamicTypeSize = .large) throws -> DrawnPixels {
        try DrawnPixels.draw(view.frame(width: width).environment(\.colorScheme, .light)
            .environment(\.layoutDirection, direction).environment(\.dynamicTypeSize, type), scale: 1)
    }

    private static func isRed(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { a > 200 && r > 200 && g < 60 && b < 60 }
    private static func isGreen(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { a > 200 && g > 200 && r < 60 && b < 60 }
    private static func isInk(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { a > 150 && r < 90 && g < 90 && b < 90 }

    private static func mark(_ width: CGFloat = 40, _ height: CGFloat = 40) -> some View {
        Color(red: 1, green: 0, blue: 0).frame(width: width, height: height)
    }
    private static func action(_ height: CGFloat = 44) -> some View {
        Color(red: 0, green: 1, blue: 0).frame(width: 60, height: height)
    }

    /// The mark's middle is the middle of a bare title's line, found where its
    /// addon stands, moved down by what the mark is taller than the line.
    @MainActor func testTheMarkIsTwelveBeforeTheTitleOnTheMiddleOfItsLine() throws {
        for size in KozmosPageHeaderSize.allCases {
            let line = size.level.step.line
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                for tall in [20, 40, 72] as [CGFloat] {
                    let on = "\(size) \(direction) \(tall)"
                    let bare = try draw(KozmosPageHeader("Settings", tone: .default, size: size), direction: direction)
                    let drawn = try draw(KozmosPageHeader("Settings", tone: .default, size: size, leading: { Self.mark(40, tall) }), direction: direction)
                    let mark = try XCTUnwrap(drawn.boundingBox(where: Self.isRed), "\(on): no mark drawn")
                    let title = try XCTUnwrap(drawn.boundingBox(where: Self.isInk), on)
                    let was = try XCTUnwrap(bare.boundingBox(where: Self.isInk), on)
                    XCTAssertEqual(direction == .leftToRight ? mark.minX : Self.width - mark.maxX, Self.side, accuracy: 0.5, "\(on): the mark is not at the start")
                    XCTAssertEqual(title.minX - was.minX, direction == .leftToRight ? 52 : -52, accuracy: 0.5, "\(on): the title is not 12 after the mark")
                    let grown = max(0, tall - line)
                    XCTAssertEqual(mark.midY, 32 + max(line, tall) / 2, accuracy: 0.5, "\(on): the mark is not on the title's middle")
                    XCTAssertEqual(title.minY - was.minY, grown / 2, accuracy: 0.5, "\(on): the title did not keep the mark's middle")
                    XCTAssertEqual(drawn.size.height - bare.size.height, grown, accuracy: 0.5, "\(on): the line did not grow to hold the mark")
                }
            }
        }
    }

    /// A title of two lines keeps the mark on its first.
    @MainActor func testAMarkStaysOnTheFirstLineOfATitleThatWraps() throws {
        let title = "Northgate Health and Community Hospital Trust"
        let bare = try draw(KozmosPageHeader(title, tone: .default, inset: .panel), width: 320)
        XCTAssertGreaterThan(bare.size.height, 32 + 64 + 23, "the title is on one line")
        let drawn = try draw(KozmosPageHeader(title, tone: .default, inset: .panel, leading: { Self.mark(24, 24) }), width: 320)
        XCTAssertEqual(try XCTUnwrap(drawn.boundingBox(where: Self.isRed)).midY, 32 + 16, accuracy: 0.5)
    }

    /// The description is 4 under whichever ends lower, the mark or the title.
    @MainActor func testATallMarkNeverTouchesTheDescription() throws {
        let grey = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground400, in: .light)
        func gap(_ tall: CGFloat) throws -> CGFloat {
            let drawn = try draw(KozmosPageHeader("Settings", description: "HHHH", tone: .default, leading: { Self.mark(40, tall) }))
            let words = try XCTUnwrap(drawn.boundingBox(where: DrawnPixels.matches(grey, tolerance: 12)), "no description")
            return try words.minY - XCTUnwrap(drawn.boundingBox(where: Self.isRed)).maxY
        }
        let under = try gap(32)
        XCTAssertGreaterThan(under, 4)
        XCTAssertEqual(try gap(96), under, accuracy: 0.5, "the description did not move with the mark")
    }

    @MainActor func testTheActionsStandOnTheSameMiddle() throws {
        for type in [DynamicTypeSize.large, .accessibility2] {
            for tall in [20, 80] as [CGFloat] {
                let drawn = try draw(KozmosPageHeader("Home", tone: .default, size: .lg, leading: { Self.mark(40, tall) }, actions: { Self.action() }), type: type)
                let mark = try XCTUnwrap(drawn.boundingBox(where: Self.isRed))
                let action = try XCTUnwrap(drawn.boundingBox(where: Self.isGreen))
                XCTAssertEqual(action.midY, mark.midY, accuracy: 1, "\(type) \(tall)")
                XCTAssertEqual(Self.width - action.maxX, Self.side, accuracy: 0.5, "\(type) \(tall)")
            }
        }
    }

    /// A logo that can be drawn smaller takes half the row and no more, and
    /// one of a fixed size does not push the title out of the header.
    @MainActor func testAWideMarkIsHeldToHalfTheRow() throws {
        let room = Self.width - 2 * Self.side
        let logo = Color(red: 1, green: 0, blue: 0).frame(minWidth: 0, idealWidth: 700, maxWidth: 700, minHeight: 40, maxHeight: 40)
        let drawn = try draw(KozmosPageHeader("Home", tone: .default, leading: { logo }))
        let mark = try XCTUnwrap(drawn.boundingBox(where: Self.isRed))
        XCTAssertEqual(mark.width, room / 2, accuracy: 1)
        XCTAssertEqual(try XCTUnwrap(drawn.boundingBox(where: Self.isInk)).minX, mark.maxX + 12, accuracy: 3)
    }

    @MainActor func testOneThatDrawsNothingTakesNoRoom() throws {
        let shown = false
        let bare = try draw(KozmosPageHeader("Settings", description: "Manage the site.", actions: { Self.action() }))
        let empty = try draw(KozmosPageHeader("Settings", description: "Manage the site.", leading: { if shown { Self.mark() } }, actions: { Self.action() }))
        assertDrawnAlike(bare, empty)
    }

    /// It stands with the title's addon and its info button, on one middle.
    @MainActor func testItStandsWithAnAddonAndAnInfoButton() throws {
        let drawn = try draw(KozmosPageHeader("Home", tone: .default, leading: { Self.mark(40, 60) }, info: { Self.action(20) })
            .titleAddon { Color(red: 0, green: 0, blue: 1).frame(width: 30, height: 20) })
        let addon = try XCTUnwrap(drawn.boundingBox { r, g, b, a in a > 200 && b > 200 && r < 60 && g < 60 })
        let info = try XCTUnwrap(drawn.boundingBox(where: Self.isGreen))
        XCTAssertEqual(addon.midY, 32 + 30, accuracy: 0.5)
        XCTAssertEqual(info.midY, 32 + 30, accuracy: 0.5)
        XCTAssertEqual(info.minX, addon.maxX + 8, accuracy: 0.5)
    }

    /// A call's lone trailing block is the actions, as it was, and not the mark.
    @MainActor func testALoneTrailingBlockIsStillTheActions() {
        let header = KozmosPageHeader("Settings") { Self.action() }
        XCTAssertNil(header.leadingView)
        XCTAssertTrue(type(of: header) == type(of: KozmosPageHeader("Settings", actions: { Self.action() })), "\(type(of: header))")
    }

    #if os(iOS)
    @MainActor func testTheMarkIsReadBeforeTheTitleAndOutsideTheHeading() async throws {
        for tall in [16, 72] as [CGFloat] {
            // The title is on three lines, each taller than the smaller mark.
            let name = "Northgate Health and Community Hospital Trust of the North"
            let header = KozmosPageHeader(name, description: "Three sites.", leading: {
                Self.mark(40, tall).accessibilityElement().accessibilityLabel("Northgate logo")
            }, breadcrumb: { Text("Clients") }, actions: { KozmosButton("New site") {} })
            try await inspectAccessibility(header, size: CGSize(width: 320, height: 700)) { window in
                XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel),
                               ["Clients", "Northgate logo", name, "Three sites.", "New site"], describeAccessibility(window))
                XCTAssertEqual(accessibilityHeadings(window), ["\(name) h1"])
            }
        }
    }
    #endif
}
