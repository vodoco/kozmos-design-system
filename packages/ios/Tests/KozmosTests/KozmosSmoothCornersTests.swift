#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// Every corner is smooth, as `RoundedRectangle` draws it, so a card, its
/// button and the ring round either curve alike. A circle and a pill's end are
/// arcs, and the few others are named below with why.
final class KozmosSmoothCornersTests: XCTestCase {
    /// What is drawn as an arc, by its file and its line of source.
    private static let arcs: [String: String] = [
        "IconButton.swift: RoundedRectangle(cornerRadius: corner ?? side / 2, style: corner == nil ? .circular : .continuous)":
            "a circle; a corner given is smooth",
        "Skeleton.swift: guard min(rect.width, rect.height) > 2 * radius else { return Capsule(style: .circular).path(in: rect) }":
            "a low line's round ends",
        "POIResultCard.swift: path.addArc(center: CGPoint(x: end - radius, y: bottom - radius), radius: radius,":
            "a result's tab, lower than a smooth corner of its radius is long",
        "LocationPin.swift: path.addRelativeArc(center: centre, radius: radius, startAngle: .degrees(135), delta: .degrees(270))":
            "a pin's round head",
        "Progress.swift: return Path(roundedRect: bar, cornerRadius: min(thickness, bar.width) / 2)":
            "a track's round ends",
    ]

    /// A plain corner is written one of these ways. A new one fails here: draw
    /// it with `RoundedRectangle`, or with `Path(smooth:)` where the corners
    /// are not alike.
    func testNoPartDrawsAPlainCorner() throws {
        let sources = URL(fileURLWithPath: #filePath).deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
            .appendingPathComponent("Sources")
        let plain = try NSRegularExpression(pattern: #"\.circular\b(?!.*\bsize:)|addArc\(|addRelativeArc\(|roundedRect:|layer\.cornerRadius"#)
        // A progress ring's `shape: .circular`, and a glyph's own artwork.
        let other = try NSRegularExpression(pattern: #"(shape:|shape ==|case) \.?circular"#)
        var found: Set<String> = []
        var read = 0
        for case let file as URL in try XCTUnwrap(FileManager.default.enumerator(at: sources, includingPropertiesForKeys: nil))
        where file.pathExtension == "swift" && !file.lastPathComponent.hasSuffix(".figma.swift") && !file.lastPathComponent.hasSuffix(".generated.swift") {
            read += 1
            for line in try String(contentsOf: file, encoding: .utf8).components(separatedBy: "\n") {
                let code = line.components(separatedBy: "//")[0].trimmingCharacters(in: .whitespaces)
                let whole = NSRange(code.startIndex..., in: code)
                guard plain.firstMatch(in: code, range: whole) != nil, other.firstMatch(in: code, range: whole) == nil else { continue }
                found.insert("\(file.lastPathComponent): \(code)")
            }
        }
        XCTAssertGreaterThan(read, 100, "the sources")
        XCTAssertEqual(found.subtracting(Self.arcs.keys).sorted(), [], "a plain corner: round it smoothly, or name it here with why")
        XCTAssertEqual(Set(Self.arcs.keys).subtracting(found).sorted(), [], "named here, and no longer in the sources")
    }

    /// The parts whose corners were arcs, each drawn beside a smooth corner and
    /// a plain one of its radius: it is the smooth one.
    @MainActor func testEveryCornerIsDrawnSmooth() async throws {
        let result = KozmosPOIResultPresentation(poiId: "1", resultIndex: 1)
        let poi = KozmosPOIPresentation(id: "1", name: "Harbour Coffee", floorLabel: "Level 1")
        let panel = KozmosDimensions.semanticsRadiusPanel, control = KozmosDimensions.semanticsRadiusControl
        let ink = Color.white
        let parts: [(name: String, radius: CGFloat, view: AnyView)] = [
            ("a result", control, AnyView(KozmosPOIResultCard(poi: poi, result: result, onSelect: { _ in }))),
            ("a group of results", control, AnyView(KozmosPOIResultGroup(items: [.init(poi: poi, result: result)], onSelect: { _ in }))),
            ("a place's panel", panel, AnyView(KozmosPanelShape(radius: panel, roundsBottom: true).fill(ink))),
            ("a sheet's panel", panel, AnyView(KozmosPanelShape(radius: panel, roundsBottom: false).fill(ink))),
            ("a drawer from the bottom", panel, AnyView(KozmosDrawerShape(side: .bottom, layoutDirection: .leftToRight, radius: panel).fill(ink))),
            ("a drawer from the end", panel, AnyView(KozmosDrawerShape(side: .right, layoutDirection: .leftToRight, radius: panel).fill(ink))),
            ("a drawer that floats", panel, AnyView(KozmosDrawerShape(side: .left, layoutDirection: .leftToRight, radius: panel, floats: true).fill(ink))),
            ("a split button's action", control, AnyView(KozmosEndRoundedRectangle(radius: control, roundsLeft: true).fill(ink))),
            ("a loading block", control, AnyView(KozmosSkeletonOutline().fill(ink))),
            ("a day's ring", control + 4, AnyView(KozmosCalendarRingBand(radius: control, from: 2, to: 4).fill(ink, style: FillStyle(eoFill: true)).padding(4))),
        ]
        for part in parts {
            let ring = part.name == "a day's ring", lined = ["a result", "a group of results"].contains(part.name)
            func corner(_ view: some View) async throws -> DrawnPixels {
                let size = CGSize(width: 200, height: 160)
                let drawn = try await RenderedPixels.render(view.frame(width: size.width, height: size.height, alignment: .topLeading)
                    .background(Color.black).ignoresSafeArea().environment(\.colorScheme, .light), size: size)
                return try DrawnPixels(XCTUnwrap(drawn.image.cgImage), scale: drawn.scale)
            }
            func plain(_ style: RoundedCornerStyle) async throws -> DrawnPixels {
                let outer = RoundedRectangle(cornerRadius: part.radius, style: style)
                return try await corner(ink.clipShape(outer).overlay {
                    if ring { RoundedRectangle(cornerRadius: part.radius - 2, style: style).fill(Color.black).padding(2) }
                    if lined { outer.strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1) }
                })
            }
            let drawn = try await corner(part.view), smooth = try await plain(.continuous), arc = try await plain(.circular)
            func apart(_ other: DrawnPixels) -> Int {
                // A result's words start 12 in.
                let reach: CGFloat = lined ? 11 : 32
                var total = 0
                for y in stride(from: CGFloat(0.17), to: reach, by: 1.0 / 3) {
                    for x in stride(from: CGFloat(0.17), to: reach, by: 1.0 / 3) {
                        total += abs(Int(drawn.pixel(at: CGPoint(x: x, y: y)).r) - Int(other.pixel(at: CGPoint(x: x, y: y)).r))
                    }
                }
                return total
            }
            let toSmooth = apart(smooth), toArc = apart(arc)
            XCTAssertGreaterThan(toArc, 1_000, "\(part.name): it is drawn as an arc")
            // A card's clip softens its line's outer pixels a little.
            XCTAssertLessThan(toSmooth, lined ? toArc * 2 / 3 : toArc / 4, "\(part.name): \(toSmooth) from smooth, \(toArc) from an arc")
        }
    }

    /// A button in a card's corner is smooth, and one with none is a circle.
    @MainActor func testACornerButtonIsSmoothAndACircleStaysOne() throws {
        func drawn(_ view: some View) throws -> DrawnPixels {
            try DrawnPixels.draw(view.frame(width: 44, height: 44).background(Color.white).environment(\.colorScheme, .light), scale: 3)
        }
        let button = KozmosIconButton(iconName: "x-close", variant: .default) {}
        let fill = KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
        let shapes: [(String, DrawnPixels, DrawnPixels)] = [
            ("in a corner", try drawn(button.followingCardCorner()), try drawn(RoundedRectangle(cornerRadius: 16, style: .continuous).fill(fill))),
            ("alone", try drawn(button), try drawn(Circle().fill(fill))),
        ]
        for (name, got, want) in shapes {
            func apart(_ other: DrawnPixels) -> Int {
                // The corner, clear of the mark.
                var total = 0
                for y in stride(from: CGFloat(0.17), to: 11, by: 1.0 / 3) {
                    for x in stride(from: CGFloat(0.17), to: 11, by: 1.0 / 3) {
                        total += abs(Int(got.pixel(at: CGPoint(x: x, y: y)).r) - Int(other.pixel(at: CGPoint(x: x, y: y)).r))
                    }
                }
                return total
            }
            XCTAssertLessThan(apart(want), 200, name)
        }
    }
}
#endif
