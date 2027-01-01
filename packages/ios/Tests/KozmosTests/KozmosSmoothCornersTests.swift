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
        "IconButton.swift: isRound ? RoundedRectangle(cornerRadius: side / 2, style: .circular)":
            "a circle, the assistant's send, which testOnlyTheAssistantsSendIsRound holds",
        "Skeleton.swift: guard min(rect.width, rect.height) > 2 * radius else { return Capsule(style: .circular).path(in: rect) }":
            "a low line's round ends",
        "POIResultCard.swift: path.addArc(center: CGPoint(x: end - radius, y: bottom - radius), radius: radius,":
            "a result's tab, lower than a smooth corner of its radius is long",
        "LocationPin.swift: path.addRelativeArc(center: centre, radius: radius, startAngle: .degrees(135), delta: .degrees(270))":
            "a pin's round head",
        "DonutChart.swift: path.addArc(":
            "a part of a donut's ring",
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

    /// How far in from the left each row of the top-left corner starts, in
    /// points, read off a drawing 200 by 120 with something `side` square in
    /// its middle, or `end` from its right: a fill, a line and glass alike.
    @MainActor private static func starts(_ part: some View, side: CGFloat, end: CGFloat? = nil, _ scheme: ColorScheme) async throws -> [CGFloat] {
        let size = CGSize(width: 200, height: 120)
        let drawn = try await RenderedPixels.render(ZStack { Color.red; part }.ignoresSafeArea().environment(\.colorScheme, scheme), size: size)
        let ground = drawn.color(at: CGPoint(x: 20, y: 20))
        let left = end.map { size.width - side - $0 } ?? (size.width - side) / 2, top = (size.height - side) / 2
        return stride(from: CGFloat(1.5), to: 18, by: 1).map { down in
            stride(from: 1 / drawn.scale / 2, to: side / 2, by: 1 / drawn.scale).first { across in
                let c = drawn.color(at: CGPoint(x: left + across, y: top + down))
                return max(abs(Int(c.r) - Int(ground.r)), abs(Int(c.g) - Int(ground.g)), abs(Int(c.b) - Int(ground.b))) > 60
            } ?? side / 2
        }
    }

    /// Decision 302: an icon button is a rounded square of 16, a Button's own
    /// corner, in every variant, at every size and in every state.
    @MainActor func testAnIconButtonIsARoundedSquareInEveryVariantAtEverySize() async throws {
        let variants: [(String, KozmosIconButtonVariant)] = [
            ("default", .default), ("destructive", .destructive), ("secondary", .secondary), ("outline", .outline), ("glass", .glass), ("ghost", .ghost),
        ]
        let states: [(String, Bool, Bool)] = [("rest", false, false), ("disabled", true, false), ("loading", false, true)]
        for (side, sizes) in [(CGFloat(44), [("default", KozmosIconButtonSize.default), ("sm", .sm)]), (48, [("lg", .lg)])] {
            for scheme in [ColorScheme.light, .dark] {
                let square = try await Self.starts(RoundedRectangle(cornerRadius: 16).fill(.white).frame(width: side, height: side), side: side, scheme)
                let round = try await Self.starts(Circle().fill(.white).frame(width: side, height: side), side: side, scheme)
                XCTAssertGreaterThan(zip(square, round).map { abs($0 - $1) }.max() ?? 0, 3, "\(side): the two are told apart")
                for (size, given) in sizes {
                    for (name, variant) in variants {
                        // A ghost has nothing to see until it is disabled, and a link never has.
                        for (state, off, busy) in states where variant != .ghost || off {
                            let button = KozmosIconButton(iconName: "", variant: variant, size: given, isDisabled: off, isLoading: busy) {}
                            let got = try await Self.starts(button, side: side, scheme)
                            let apart = zip(square, got).map { abs($0 - $1) }.max() ?? 0
                            XCTAssertLessThan(apart, 1, "\(name), \(size), \(state), \(scheme): its corner is \(apart) from a smooth 16")
                        }
                    }
                }
            }
        }
    }

    /// The one icon button that is a circle, beside its round field, as on
    /// the web. Another needs a web twin that is one.
    @MainActor func testOnlyTheAssistantsSendIsRound() async throws {
        let round = try await Self.starts(Circle().fill(.white).frame(width: 44, height: 44), side: 44, .light)
        // Its line is over it, so a point under it puts the send in the middle.
        let send = try await Self.starts(KozmosAIInputBar(text: .constant("Where is gate 12?"), onSubmit: { _ in }).padding(.bottom, 1), side: 44, end: 16, .light)
        XCTAssertLessThan(zip(round, send).map { abs($0 - $1) }.max() ?? 0, 1, "\(send), not \(round)")

        let sources = URL(fileURLWithPath: #filePath).deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
            .appendingPathComponent("Sources")
        var callers: [String] = []
        for case let file as URL in try XCTUnwrap(FileManager.default.enumerator(at: sources, includingPropertiesForKeys: nil))
        where file.pathExtension == "swift" {
            let calls = try String(contentsOf: file, encoding: .utf8).components(separatedBy: "\n")
                .filter { $0.components(separatedBy: "//")[0].contains(".round()") }
            callers += calls.map { _ in file.lastPathComponent }
        }
        XCTAssertEqual(callers, ["AIInputBar.swift"])
    }
}
#endif
