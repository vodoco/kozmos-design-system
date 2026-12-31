#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// What holds iPhone's parts to a table the web, iPhone and Android share, in
/// `scripts/component-looks`: `controls.json` (`KozmosControlsTableTests`),
/// `small-parts.json` (`KozmosSmallPartsTableTests`), `lists.json`
/// (`KozmosListsTableTests`), `places.json` (`KozmosPlacesTableTests`) and
/// `routes.json` (`KozmosRoutesTableTests`). It has no test of its own; a
/// table's test names its file, its drawings and what is not drawn.
///
/// Each part is drawn on a magenta no Kozmos colour is near, in light and in
/// dark, and what its row says is read from the drawing. A colour is read
/// through the role the table names. Anything else drawn inside the part fails
/// too, so a part faded over its colours, or one that keeps a blue, is found
/// whatever the colour.
class KozmosLooksTableTestCase: XCTestCase {
    struct Edge: Decodable {
        let width: CGFloat
        let role: String?
        /// The sides it is on, "top bottom", where it is not on all four.
        let sides: String?
        private enum CodingKeys: String, CodingKey { case width, role, sides }
        /// Written as an object, or as 0 where the part has no line.
        init(from decoder: Decoder) throws {
            if let none = try? decoder.singleValueContainer().decode(CGFloat.self) {
                (width, role, sides) = (none, nil, nil)
                return
            }
            let row = try decoder.container(keyedBy: CodingKeys.self)
            width = try row.decode(CGFloat.self, forKey: .width)
            role = try row.decodeIfPresent(String.self, forKey: .role)
            sides = try row.decodeIfPresent(String.self, forKey: .sides)
        }
        func isOn(_ side: String) -> Bool { sides?.split(separator: " ").contains { $0 == side } ?? true }
    }
    enum Corner: Decodable, Equatable {
        case points(CGFloat), round
        init(from decoder: Decoder) throws {
            let value = try decoder.singleValueContainer()
            if let points = try? value.decode(CGFloat.self) { self = .points(points) } else { self = .round }
        }
    }
    /// A text's size, line and weight: a number, or `text`, that of the text
    /// round the part.
    struct TypeRow: Decodable {
        enum Measure: Decodable, Equatable {
            case points(CGFloat), text
            init(from decoder: Decoder) throws {
                let value = try decoder.singleValueContainer()
                if let points = try? value.decode(CGFloat.self) { self = .points(points) } else { self = .text }
            }
        }
        let size: Measure
        let line: Measure?
        let weight: Int
    }
    struct Line: Decodable { let width: CGFloat; let role: String; let strength: Double }
    /// A colour laid over a fill.
    struct Tint: Decodable { let role: String; let strength: Double }
    struct Band: Decodable { let role: String; let seconds: Double }
    /// A side: a number, or `room`, all the room the part is given.
    enum Side: Decodable, Equatable {
        case points(CGFloat), room
        init(from decoder: Decoder) throws {
            let value = try decoder.singleValueContainer()
            if let points = try? value.decode(CGFloat.self) { self = .points(points) } else { self = .room }
        }
        var points: CGFloat? { if case .points(let points) = self { return points } else { return nil } }
    }
    struct Row: Decodable {
        let width: Side?
        let height: Side?
        let corner: Corner?
        let edge: Edge?
        private let solid: String?
        /// How much of the fill's colour is drawn, over what is behind it.
        private let strength: Double?
        private let tint: Tint?
        /// What fills it, as `laid` reads it: its tint is over what it is on.
        var fill: String? {
            if let tint { return "\(tint.role) \(tint.strength * 100)%" }
            guard let solid, let strength else { return solid }
            return "\(solid) \(strength * 100)%"
        }
        /// How much of its room its words fill before they take a second line.
        let share: CGFloat?
        let words: String?
        let mark: String?
        let apart: CGFloat?
        let side: CGFloat?
        let end: CGFloat?
        let gap: CGFloat?
        let rows: CGFloat?
        let markSize: CGFloat?
        let type: TypeRow?
        let underline: Bool?
        let shadow: String?
        let line: Line?
        let band: Band?
        /// Distances of the part's own, by the names its table explains. The
        /// table's own test reads them.
        let measures: [String: CGFloat]?
        private enum CodingKeys: String, CodingKey {
            case width, height, corner, edge, solid = "fill", strength, tint, share, words, mark, apart, side, end, gap, rows, markSize, type, underline, shadow,
                 line, band, measures
        }
        /// What the row says something about.
        var fields: [String] {
            // One at a time: a list of twenty comparisons, each of its own type, is slow for the compiler.
            var said: [String] = []
            func add<Value>(_ name: String, _ value: Value?) { if value != nil { said.append(name) } }
            add("width", width); add("height", height); add("corner", corner); add("edge", edge); add("fill", fill)
            add("words", words); add("mark", mark); add("apart", apart); add("side", side); add("end", end); add("gap", gap)
            add("rows", rows); add("share", share)
            add("markSize", markSize); add("type", type); add("underline", underline); add("shadow", shadow)
            add("line", line); add("band", band); add("measures", measures)
            return said
        }
        /// The roles it names.
        var roles: [String] { [solid, fill, words, mark, edge?.role, line?.role, band?.role].compactMap { $0 }.map { laid($0).name } }
    }
    private struct Table: Decodable { let parts: [String: [String: Row]] }

    /// Where a part's words or its mark are: in its shape, on either side of it
    /// or under it.
    enum Place { case whole, leading(CGFloat), trailing(CGFloat), before, after, below }

    /// One drawing of a part in one state, 16 in from the page's corner.
    struct Drawing {
        let part: String
        let state: String
        var width: CGFloat = 240
        var height: CGFloat = 80
        /// Where the shape is looked for, from the part's own corner; the
        /// whole drawing when nil.
        var within: CGRect?
        /// What the part is laid on, where its own ground is its host's.
        var on: String?
        /// What fills the part, where its row does not say: its shape is
        /// looked for by it, and its mark or its line is on it.
        var filled: String?
        /// The line round the part, where its row leaves it to another's.
        var edged: String?
        /// The shape's fill is read here, from its leading edge when negative
        /// of its trailing one: past the edge by default.
        var fillAt: CGFloat = 1.5
        var words = Place.whole
        var mark = Place.whole
        /// What else the part draws in the same place, by role.
        var also: [String] = []
        /// The part is as wide as the table's height: a pin's pointer adds to
        /// its height.
        var across = false
        /// The corner is read at the part's end: a part that meets another at
        /// its start is square there.
        var cornerAtEnd = false
        /// How far under the part its shadow is looked for: nearer where
        /// something else stands there.
        var under: [CGFloat] = [2, 6, 10, 14]
        /// What is left unread in the part: a colour of the reader's own.
        var skip: CGRect?
        /// The words as the part draws them, where its row says where they
        /// start or what they are set in.
        var said: String?
        /// The part's mark drawn alone, in a box of the table's `markSize`, 16
        /// where it says none: where a glyph starts in its box is its own.
        var glyph: AnyView?
        /// Where the part's mark is looked for, from the part's own corner,
        /// where its row does not say how far in it is.
        var markIn: CGRect?
        /// The theme the part draws in whatever the page's is.
        var own: ColorScheme?
        /// The text round the part, for a row whose type is that text's.
        var round: KozmosTextStep = .body
        let view: @MainActor () -> AnyView
        var name: String { "\(part) / \(state)" }
    }

    /// The table's roles, by the names it writes them in.
    static let roles: [String: Color] = [
        "primitives-colors-background-0": KozmosColors.primitivesColorsBackground0,
        "primitives-colors-background-50": KozmosColors.primitivesColorsBackground50,
        "primitives-colors-background-100": KozmosColors.primitivesColorsBackground100,
        "primitives-colors-background-200": KozmosColors.primitivesColorsBackground200,
        "primitives-colors-background-300": KozmosColors.primitivesColorsBackground300,
        "primitives-colors-background-400": KozmosColors.primitivesColorsBackground400,
        "primitives-colors-background-500": KozmosColors.primitivesColorsBackground500,
        "primitives-colors-foreground-0": KozmosColors.primitivesColorsForeground0,
        "primitives-colors-foreground-100": KozmosColors.primitivesColorsForeground100,
        "primitives-colors-foreground-300": KozmosColors.primitivesColorsForeground300,
        "primitives-colors-foreground-400": KozmosColors.primitivesColorsForeground400,
        "primitives-colors-foreground-500": KozmosColors.primitivesColorsForeground500,
        "primitives-colors-foreground-1000": KozmosColors.primitivesColorsForeground1000,
        "primitives-colors-theme-0": KozmosColors.primitivesColorsTheme0,
        "primitives-colors-theme-200": KozmosColors.primitivesColorsTheme200,
        "primitives-colors-theme-500": KozmosColors.primitivesColorsTheme500,
        "primitives-colors-theme-600": KozmosColors.primitivesColorsTheme600,
        "primitives-colors-theme-700": KozmosColors.primitivesColorsTheme700,
        "components-primary-buttons-themed-button-foreground-content-idle": KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle,
        "components-primary-buttons-danger-button-background-idle": KozmosColors.componentsPrimaryButtonsDangerButtonBackgroundIdle,
        "components-primary-buttons-danger-button-foreground-content-idle": KozmosColors.componentsPrimaryButtonsDangerButtonForegroundContentIdle,
        "components-secondary-buttons-themed-button-foreground-content-idle":
            KozmosColors.componentsSecondaryButtonsThemedButtonForegroundContentIdle,
        "components-secondary-buttons-danger-button-foreground-content-idle":
            KozmosColors.componentsSecondaryButtonsDangerButtonForegroundContentIdle,
        "components-secondary-buttons-neutral-button-foreground-content-idle":
            KozmosColors.componentsSecondaryButtonsNeutralButtonForegroundContentIdle,
        "components-primary-buttons-neutral-button-background-idle": KozmosColors.componentsPrimaryButtonsNeutralButtonBackgroundIdle,
        "components-primary-buttons-neutral-button-foreground-content-idle": KozmosColors.componentsPrimaryButtonsNeutralButtonForegroundContentIdle,
        "semantics-surface-300": KozmosColors.semanticsSurface300,
        "primitives-colors-emotional-danger-600": KozmosColors.primitivesColorsEmotionalDanger600,
        "semantics-border-input": KozmosColors.semanticsBorderInput,
        "semantics-border-subtle": KozmosColors.semanticsBorderSubtle,
        "semantics-disabled-fill": KozmosColors.semanticsDisabledFill,
        "semantics-disabled-foreground": KozmosColors.semanticsDisabledForeground,
        "semantics-emotion-danger-text": KozmosColors.semanticsEmotionDangerText,
        "semantics-data-yellow": KozmosColors.semanticsDataYellow,
        "primitives-colors-emotional-success-800": KozmosColors.primitivesColorsEmotionalSuccess800,
        "semantics-map-marker-ring": KozmosColors.semanticsMapMarkerRing,
        "semantics-map-marker-dot": KozmosColors.semanticsMapMarkerDot,
        "semantics-result-selected-surface": KozmosColors.semanticsResultSelectedSurface,
        "semantics-accent-fill": KozmosColors.semanticsAccentFill,
        "semantics-emotion-themed-text": KozmosColors.semanticsEmotionThemedText,
        "semantics-emotion-success-text": KozmosColors.semanticsEmotionSuccessText,
        "semantics-emotion-alert-fill": KozmosColors.semanticsEmotionAlertFill,
        "semantics-emotion-alert-on-fill": KozmosColors.semanticsEmotionAlertOnfill,
        "semantics-emotion-alert-text": KozmosColors.semanticsEmotionAlertText,
        "semantics-emotion-alert-surface": KozmosColors.semanticsEmotionAlertSurface,
        "semantics-emotion-alert-on-surface": KozmosColors.semanticsEmotionAlertOnsurface,
        "semantics-emotion-themed-surface": KozmosColors.semanticsEmotionThemedSurface,
        "semantics-emotion-themed-on-surface": KozmosColors.semanticsEmotionThemedOnsurface,
        "semantics-emotion-informative-surface": KozmosColors.semanticsEmotionInformativeSurface,
        "semantics-emotion-informative-on-surface": KozmosColors.semanticsEmotionInformativeOnsurface,
    ]

    /// A role's name, and how much of it is laid on: "primitives-colors-theme-600
    /// 5%" is a twentieth of it, over what is under the part.
    static func laid(_ role: String) -> (name: String, strength: Double) {
        let words = role.split(separator: " ")
        guard words.count == 2, words[1].hasSuffix("%"), let part = Double(words[1].dropLast()) else { return (role, 1) }
        return (String(words[0]), part / 100)
    }

    /// The colour a role is drawn as, over `ground`, or the page.
    @MainActor static func resolve(_ role: String, on ground: String?, in scheme: ColorScheme) throws -> Pixel {
        let (name, strength) = laid(role)
        let ink = try DrawnPixels.resolved(XCTUnwrap(roles[name], "\(name) has no colour here"), in: scheme)
        guard strength < 1 else { return ink }
        let under = try DrawnPixels.resolved(ground.flatMap { roles[$0] } ?? page, in: scheme)
        func mix(_ a: UInt8, _ b: UInt8) -> UInt8 { UInt8((Double(a) + (Double(b) - Double(a)) * strength).rounded()) }
        return (mix(under.r, ink.r), mix(under.g, ink.g), mix(under.b, ink.b), 255)
    }

    /// The table's shadows, by the names it writes them in.
    static let shadows: [String: KozmosShadowToken] = [
        "semantics-elevation-raised": KozmosShadows.semanticsElevationRaised,
        "semantics-elevation-floating": KozmosShadows.semanticsElevationFloating,
        "semantics-elevation-overlay": KozmosShadows.semanticsElevationOverlay,
    ]

    /// The table's file.
    class var file: String { fatalError("a table's test names its file") }
    /// What iPhone does not follow, or what a drawing cannot show, with why: a
    /// row, or one thing the row says.
    class var notDrawn: [String: String] { [:] }

    static func table() throws -> [String: [String: Row]] {
        var folder = URL(fileURLWithPath: #filePath)
        while folder.path != "/" {
            folder.deleteLastPathComponent()
            let table = folder.appendingPathComponent("scripts/component-looks/\(file)")
            if let data = try? Data(contentsOf: table) { return try JSONDecoder().decode(Table.self, from: data).parts }
        }
        throw XCTSkip("the table is in a checkout of the repository only")
    }

    /// No row is left out unsaid, and no name stays on a list it has outgrown.
    @MainActor func accountForEveryRow(_ drawings: [Drawing], atLeast least: Int) throws {
        let table = try Self.table()
        let rows = Set(table.flatMap { part, states in states.keys.map { "\(part) / \($0)" } })
        let drawn = Set(drawings.map(\.name))
        let named = Set(Self.notDrawn.keys)
        XCTAssertGreaterThanOrEqual(rows.count, least, "the table")
        XCTAssertEqual(rows.subtracting(drawn).subtracting(named).sorted(), [], "rows nothing is drawn for, and no reason given")
        XCTAssertEqual(drawn.subtracting(rows).sorted(), [], "drawn here and not in the table")
        XCTAssertEqual(drawn.intersection(named).sorted(), [], "named as not drawn, and drawn")
        let fields = Set(table.flatMap { part, states in
            states.flatMap { state, row in row.fields.map { "\(part) / \(state) / \($0)" } }
        })
        XCTAssertEqual(named.subtracting(rows).subtracting(fields).sorted(), [], "named, and not in the table")
        let used = Set(table.values.flatMap { $0.values.flatMap(\.roles) })
        XCTAssertEqual(used.subtracting(Self.roles.keys).sorted(), [], "roles this test cannot read")
        let cast = Set(table.values.flatMap { $0.values.compactMap(\.shadow) })
        XCTAssertEqual(cast.subtracting(["none"]).subtracting(Self.shadows.keys).sorted(), [], "shadows this test cannot read")
    }

    typealias Pixel = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)
    private static let page = Color(.sRGB, red: 1, green: 0, blue: 1, opacity: 1)
    private static let inset: CGFloat = 16

    @MainActor func check(_ drawings: [Drawing]) async throws {
        let table = try Self.table()
        for drawing in drawings {
            guard let row = table[drawing.part]?[drawing.state] else { XCTFail("\(drawing.name) is not in the table"); continue }
            for page in [ColorScheme.light, .dark] {
                let scheme = drawing.own ?? page
                let size = CGSize(width: drawing.width + 2 * Self.inset, height: drawing.height)
                let ground = drawing.on.flatMap { Self.roles[$0] } ?? Self.page
                let view = drawing.view()
                    .frame(width: drawing.width, alignment: .topLeading)
                    .padding(Self.inset)
                    .frame(width: size.width, height: size.height, alignment: .topLeading)
                    .background(ground)
                    .ignoresSafeArea()
                    .environment(\.colorScheme, page)
                let rendered = try await RenderedPixels.render(view, size: size)
                let pixels = try DrawnPixels(XCTUnwrap(rendered.image.cgImage), scale: rendered.scale)
                var problems = try read(row, of: drawing, in: pixels, scheme: scheme)
                problems += try more(row, of: drawing, in: pixels, scheme: scheme)
                if let apart = row.apart { problems += try stars(apart, height: row.height?.points, of: drawing, in: rendered, scheme: scheme) }
                guard !problems.isEmpty else { continue }
                XCTFail("\(drawing.name), \(page): " + problems.joined(separator: "; "))
                let shown = XCTAttachment(image: rendered.image)
                shown.name = "\(drawing.name), \(page)"
                shown.lifetime = .keepAlways
                add(shown)
            }
        }
    }

    /// The part's shape: where its edge is drawn, or its fill, or anything at
    /// all; nil where its row says none of them.
    @MainActor private func shape(_ row: Row, of drawing: Drawing, in pixels: DrawnPixels, scheme: ColorScheme) throws -> CGRect? {
        func isColour(_ role: String) throws -> (UInt8, UInt8, UInt8, UInt8) -> Bool {
            try DrawnPixels.matches(Self.resolve(role, on: drawing.on, in: scheme), tolerance: 4)
        }
        let search = drawing.within.map { $0.offsetBy(dx: Self.inset, dy: Self.inset) } ?? CGRect(origin: .zero, size: pixels.size)
        if let edge = row.edge, edge.width > 0, edge.sides == nil {
            if let role = edge.role { return pixels.boundingBox(in: search, where: try isColour(role)) }
            let page = try DrawnPixels.resolved(drawing.on.flatMap { Self.roles[$0] } ?? Self.page, in: scheme)
            return pixels.boundingBox(in: search) { !DrawnPixels.matches(page, tolerance: 40)($0, $1, $2, $3) }
        }
        if row.edge == nil, let role = drawing.edged { return pixels.boundingBox(in: search, where: try isColour(role)) }
        guard let fill = row.fill ?? drawing.filled, fill != drawing.on else { return nil }
        guard var box = pixels.boundingBox(in: search, where: try isColour(fill)) else { return nil }
        // An edge on some sides only is outside the fill there.
        if let edge = row.edge, edge.sides != nil {
            if edge.isOn("top") { box = CGRect(x: box.minX, y: box.minY - edge.width, width: box.width, height: box.height + edge.width) }
            if edge.isOn("bottom") { box.size.height += edge.width }
        }
        return box
    }

    /// What the drawing says that the row does not.
    @MainActor private func read(_ row: Row, of drawing: Drawing, in pixels: DrawnPixels, scheme: ColorScheme) throws -> [String] {
        func colour(_ role: String) throws -> Pixel { try Self.resolve(role, on: drawing.on, in: scheme) }
        func held(_ field: String) -> Bool { Self.notDrawn["\(drawing.name) / \(field)"] == nil }
        func hex(_ p: Pixel) -> String { String(format: "#%02x%02x%02x", Int(p.r), Int(p.g), Int(p.b)) }
        func isColour(_ p: Pixel) -> (UInt8, UInt8, UInt8, UInt8) -> Bool { DrawnPixels.matches(p, tolerance: 4) }

        var problems: [String] = []
        let frame = CGRect(origin: .zero, size: pixels.size)
        let search = drawing.within.map { $0.offsetBy(dx: Self.inset, dy: Self.inset) } ?? frame
        let page = try DrawnPixels.resolved(drawing.on.flatMap { Self.roles[$0] } ?? Self.page, in: scheme)
        let step = 1 / pixels.scale

        let shape = try shape(row, of: drawing, in: pixels, scheme: scheme)
        if shape == nil {
            if let edge = row.edge, edge.width > 0, edge.sides == nil, let role = edge.role { return ["no edge of \(role) \(hex(try colour(role)))"] }
            if let fill = row.fill ?? drawing.filled, fill != drawing.on { return ["no fill of \(fill) \(hex(try colour(fill)))"] }
        }
        let line = row.edge?.sides == nil ? row.edge?.width ?? 0 : 0, rule = (row.edge?.width ?? 0) - line
        // The stars' targets are read by how far apart they stand.
        if shape == nil, row.apart == nil {
            for (field, said) in [("width", row.width != nil), ("height", row.height != nil), ("corner", row.corner != nil)] where said && held(field) {
                problems.append("nothing drawn to read its \(field) from")
            }
        }

        if let shape {
            let tall = drawing.across ? shape.width : shape.height
            // A circle's outermost pixel is a soft one, at either end.
            let near = row.corner == .round ? 2 * step + 0.05 : 0.5
            if let height = row.height, held("height") {
                let want = height.points ?? drawing.height - 2 * Self.inset
                if abs(tall - want) > near { problems.append("\(drawing.across ? "wide" : "tall") \(tall), not \(want)") }
            }
            if let width = row.width, held("width") {
                let want = width.points ?? drawing.width
                if abs(shape.width - want) > near { problems.append("wide \(shape.width), not \(want)") }
            }
            if let corner = row.corner, held("corner") {
                // How far in along the diagonal the curve starts: 0.293 of a
                // corner. One the shape is too small for is half the shape.
                let want: CGFloat
                switch corner {
                case .points(let points): want = min(points, (row.height?.points ?? .infinity) / 2)
                case .round: want = min(shape.width, shape.height) / 2
                }
                var gone: CGFloat = 0
                func across(_ gone: CGFloat) -> CGFloat { drawing.cornerAtEnd ? shape.maxX - gone : shape.minX + gone }
                let outside = pixels.pixel(at: CGPoint(x: across(-1), y: shape.minY - 1))
                // Half way from what is outside to the edge or the fill, past
                // a line of what the part lies in.
                let own = try [row.edge?.role ?? drawing.edged, row.fill ?? drawing.filled ?? drawing.on].compactMap { $0 }.map(colour)
                let isOwn = own.compactMap { colour -> ((UInt8, UInt8, UInt8, UInt8) -> Bool)? in
                    let far = max(abs(Int(outside.r) - Int(colour.r)), abs(Int(outside.g) - Int(colour.g)), abs(Int(outside.b) - Int(colour.b)))
                    // A fill of what is outside it shows only its edge.
                    return far < 3 ? nil : DrawnPixels.matches(colour, tolerance: min(60, far / 2))
                }
                while gone < 20 {
                    let at = pixels.pixel(at: CGPoint(x: across(gone + step / 2), y: shape.minY + gone + step / 2))
                    if isOwn.contains(where: { $0(at.r, at.g, at.b, 255) }) { break }
                    gone += step
                }
                if abs(gone / 0.293 - want) > 2 { problems.append("a corner of \((gone / 0.293 * 10).rounded() / 10), not \(want)") }
            }
            if let edge = row.edge, edge.sides != nil, let role = edge.role, held("edge") {
                // On the sides it names and on no other, at the middle of each.
                let isInk = isColour(try colour(role))
                for (side, x, y) in [("top", shape.midX, shape.minY), ("bottom", shape.midX, shape.maxY - edge.width),
                                     ("start", shape.minX, shape.midY), ("end", shape.maxX - edge.width, shape.midY)] {
                    let at = pixels.pixel(at: CGPoint(x: x + edge.width / 2, y: y + edge.width / 2))
                    if isInk(at.r, at.g, at.b, 255) != edge.isOn(side) { problems.append(edge.isOn(side) ? "no edge at its \(side), \(hex(at))" : "an edge at its \(side)") }
                }
            } else if let edge = row.edge, edge.width > 0, let role = edge.role, held("edge") {
                // An edge of the fill's own colour shows no width.
                let ink = try colour(role)
                let same = try row.fill.map { try isColour(ink)(colour($0).r, colour($0).g, colour($0).b, 255) } ?? false
                if !same {
                    var widest: CGFloat = 0
                    // Over as much of the side as is straight, up to a dash
                    // and its gap: a curve's line is wider across.
                    let bend: CGFloat
                    switch row.corner {
                    case .points(let points)?: bend = points
                    default: bend = shape.height / 2
                    }
                    let reach = min(6, max(0.5, shape.height / 2 - bend))
                    for row in stride(from: shape.midY - reach, through: shape.midY + reach, by: 0.5) {
                        var x = shape.minX + step / 2
                        while x < shape.maxX, isColour(ink)(pixels.pixel(at: CGPoint(x: x, y: row)).r, pixels.pixel(at: CGPoint(x: x, y: row)).g,
                                                            pixels.pixel(at: CGPoint(x: x, y: row)).b, 255) { x += step }
                        widest = max(widest, x - step / 2 - shape.minX)
                    }
                    if abs(widest - edge.width) > 0.4 { problems.append("an edge of \((widest * 10).rounded() / 10), not \(edge.width)") }
                }
            }
            if let fill = row.fill, held("fill") {
                let x = drawing.fillAt < 0 ? shape.maxX + drawing.fillAt : shape.minX + line + drawing.fillAt
                let drawn = pixels.pixel(at: CGPoint(x: x, y: shape.midY)), want = try colour(fill)
                if !DrawnPixels.matches(want, tolerance: 3)(drawn.r, drawn.g, drawn.b, drawn.a) {
                    problems.append("a fill of \(hex(drawn)), not \(hex(want)) \(fill)")
                }
            }
        }

        // Inside the edge and the corners' curves, or where it was looked for.
        let curve: CGFloat
        switch row.corner {
        case .points(let points)?: curve = points * 0.3
        case .round?: curve = shape.map { min($0.width, $0.height) * 0.15 } ?? 0
        // A row that names no corner still has one: the part's own.
        case nil: curve = shape == nil ? 0 : 5
        }
        let inside = shape.map { $0.insetBy(dx: line + 1 + curve, dy: line + rule + 1 + curve) } ?? search
        func area(_ place: Place) -> CGRect {
            switch place {
            case .whole: return inside
            case .leading(let across): return CGRect(x: inside.minX, y: inside.minY, width: across, height: inside.height)
            case .trailing(let across): return CGRect(x: inside.maxX - across, y: inside.minY, width: across, height: inside.height)
            case .before:
                return CGRect(x: 0, y: 0, width: (shape?.minX ?? search.minX) - 3, height: frame.maxY)
            case .after:
                let start = (shape?.maxX ?? search.maxX) + 3
                return CGRect(x: start, y: 0, width: frame.maxX - start, height: frame.maxY)
            case .below:
                let start = (shape?.maxY ?? search.maxY) + 2
                return CGRect(x: 0, y: start, width: frame.maxX, height: frame.maxY - start)
            }
        }
        var inks = try [row.words, row.mark, row.edge?.role].compactMap { $0 }.map(colour)
        inks += try drawing.also.map(colour)
        for (field, role, place) in [("words", row.words, drawing.words), ("mark", row.mark, drawing.mark)] {
            guard let role, held(field) else { continue }
            let want = try colour(role)
            if pixels.count(in: area(place), where: isColour(want)) < 12 { problems.append("no \(field) in \(hex(want)) \(role)") }
        }
        if held("words"), held("mark"), row.line == nil {
            let ground = shape == nil ? page : try (row.fill ?? drawing.filled).map(colour) ?? page
            for (region, ground) in [(inside, ground)] + (isOutside(drawing.words) ? [(area(drawing.words), page)] : []) {
                // A part too thin to have an inside has nothing else in it.
                if region.isNull || region.isEmpty { continue }
                // Between a ground and an ink, on any ground the part has.
                var strays = pixels.strays(in: region, ground: ground, inks: inks + [ground])
                for other in try drawing.also.map(colour) where !strays.isEmpty {
                    let still = Set(pixels.strays(in: region, ground: other, inks: inks + [other]).map { [$0.point.x, $0.point.y] })
                    strays = strays.filter { still.contains([$0.point.x, $0.point.y]) }
                }
                if let skip = drawing.skip?.offsetBy(dx: Self.inset, dy: Self.inset) {
                    strays = strays.filter { !skip.contains($0.point) }
                }
                if strays.count > 8, let first = strays.max(by: { spread($0.colour, ground) < spread($1.colour, ground) }) {
                    problems.append("\(strays.count) pixels of no colour of its row, such as \(hex(first.colour)) at \(first.point)")
                }
            }
        }
        return problems
    }

    /// What the drawing says that the row does not, of the keys the small
    /// parts' table adds: where its first thing starts, the mark's side, the
    /// gap after it, what its words are set in, the line under them and the
    /// shadow under the part.
    @MainActor private func more(_ row: Row, of drawing: Drawing, in pixels: DrawnPixels, scheme: ColorScheme) throws -> [String] {
        func colour(_ role: String) throws -> Pixel { try Self.resolve(role, on: drawing.on, in: scheme) }
        func held(_ field: String) -> Bool { Self.notDrawn["\(drawing.name) / \(field)"] == nil }
        func off(_ got: CGFloat, _ want: CGFloat, _ by: CGFloat = 0.6) -> Bool { abs(got - want) > by }
        func tenth(_ value: CGFloat) -> CGFloat { (value * 10).rounded() / 10 }
        var problems: [String] = []
        let edge = row.edge?.sides == nil ? row.edge?.width ?? 0 : 0

        // The words, read from the drawing as text: their size and weight,
        // where they start and where they stand.
        var text: DrawnText?
        if row.type != nil || row.gap != nil || row.end != nil || row.underline != nil || (row.side != nil && row.mark == nil) {
            guard let said = drawing.said else { return ["no words given to look for"] }
            text = DrawnTexts.read(drawing.view().environment(\.colorScheme, scheme), width: drawing.width, height: drawing.height)
                .first { $0.words == said }
            guard text != nil else { return ["\"\(said)\" is not drawn"] }
        }
        if let text, let type = row.type, held("type") {
            let size: CGFloat
            if case .points(let points) = type.size { size = points } else { size = drawing.round.size }
            if off(text.size, size, 0.05) || text.weight != type.weight { problems.append("words in \(text), not \(size)/\(type.weight)") }
        }

        // The mark's box: its glyph is looked for from the part's start, and
        // its box is as far round it as when it is drawn alone.
        var mark: CGRect?
        if let role = row.mark, row.side != nil || row.gap != nil || row.markSize != nil {
            guard let glyph = drawing.glyph else { return ["no glyph given for the mark"] }
            let side = row.markSize ?? 16
            let ink = try colour(role), ground = try colour(XCTUnwrap(row.fill ?? drawing.filled ?? drawing.on, "a mark on nothing"))
            let far = max(abs(Int(ink.r) - Int(ground.r)), abs(Int(ink.g) - Int(ground.g)), abs(Int(ink.b) - Int(ground.b)))
            // Not half way: a pixel half covered is on either side of that.
            let isInk = DrawnPixels.matches(ink, tolerance: far * 2 / 5)
            let alone = try DrawnPixels.draw(glyph.foregroundColor(Self.roles[role]).environment(\.kozmosIconHostInk, Self.roles[role])
                .frame(width: side, height: side).background(Color(.sRGB, red: Double(ground.r) / 255, green: Double(ground.g) / 255, blue: Double(ground.b) / 255))
                .environment(\.colorScheme, scheme), scale: pixels.scale)
            let area = (drawing.within ?? CGRect(x: 0, y: 0, width: drawing.width, height: drawing.height)).offsetBy(dx: Self.inset, dy: Self.inset)
            var start = CGRect(x: area.minX + edge + 2, y: area.minY + 4 + edge, width: row.side.map { $0 + side + 2 } ?? area.width, height: (row.height?.points ?? 40) - 8)
            // A part that is its mark alone has it in its middle, clear of a
            // line in the mark's own colour.
            if row.side == nil, row.gap == nil, let box = row.width?.points {
                start = CGRect(x: area.minX, y: area.minY, width: box, height: row.height?.points ?? box).insetBy(dx: box / 5, dy: box / 5)
            }
            if let given = drawing.markIn { start = given.offsetBy(dx: Self.inset, dy: Self.inset) }
            if let own = alone.boundingBox(where: isInk), let drawn = pixels.boundingBox(in: start, where: isInk) {
                // By its longer side: one pixel more is less of it.
                let scale = max(drawn.width, drawn.height) / max(own.width, own.height)
                mark = CGRect(x: drawn.minX - own.minX * scale - Self.inset, y: drawn.minY - own.minY * scale - Self.inset, width: side * scale, height: side * scale)
            } else {
                problems.append("no mark to read")
            }
        }
        if let want = row.markSize, held("markSize"), let mark, off(mark.width, want) { problems.append("a mark of \(tenth(mark.width)), not \(want)") }
        if let want = row.side, held("side"), let first = row.mark == nil ? text?.x : mark?.minX, off(first - edge, want) {
            problems.append("its first thing \(tenth(first - edge)) in, not \(want)")
        }
        if let want = row.end, held("end"), let text, let shape = try shape(row, of: drawing, in: pixels, scheme: scheme) {
            let end = shape.maxX - Self.inset - edge - text.x - wide(text)
            if off(end, want) { problems.append("words \(tenth(end)) from its end, not \(want)") }
        }
        if let want = row.gap, held("gap"), let text, let mark, off(text.x - mark.maxX, want) {
            problems.append("words \(tenth(text.x - mark.maxX)) after the mark, not \(want)")
        }

        if let want = row.underline, held("underline"), let text, let base = text.baselines.last, let role = row.words {
            // The widest run of the words' colour under their baseline: words
            // with no letter that goes under it.
            let ink = try colour(role)
            let isInk = DrawnPixels.matches(ink, tolerance: 60)
            let wide = wide(text)
            var line = CGRect.null
            for y in stride(from: base + 1, through: base + 5, by: 1 / pixels.scale) {
                let row = CGRect(x: 0, y: y + Self.inset, width: pixels.size.width, height: 1 / pixels.scale)
                if let run = pixels.boundingBox(in: row, where: isInk), run.width > line.width || line.isNull { line = run }
            }
            let drawn = !line.isNull && line.width > wide / 2
            if drawn != want { problems.append(want ? "no line under the words" : "a line under the words") }
            if drawn, want, off(line.minX - Self.inset, text.x, 1) || off(line.width, wide, 1.5) {
                problems.append("a line from \(tenth(line.minX - Self.inset)), \(tenth(line.width)) long, under words from \(tenth(text.x)), \(tenth(wide)) long")
            }
        }

        if let line = row.line, held("line") {
            // From the part's start to its end over and under its words, the
            // fill, one line and the fill again: no page between, no other.
            let fill = try colour(XCTUnwrap(drawing.filled, "the fill the line is on is given")), words = try colour(line.role)
            func mixed(_ under: UInt8, _ over: UInt8) -> Double { Double(under) + (Double(over) - Double(under)) * line.strength }
            let want = [mixed(fill.r, words.r), mixed(fill.g, words.g), mixed(fill.b, words.b)]
            let whole = try XCTUnwrap(pixels.boundingBox(where: DrawnPixels.matches(fill, tolerance: 4)), "no fill")
            for y in [whole.minY + 0.5, whole.minY + 6, whole.maxY - 0.5] {
                // Clear of the ends' corners.
                let row = stride(from: whole.minX + 20, to: whole.maxX - 20, by: 1 / pixels.scale).map { ($0, pixels.pixel(at: CGPoint(x: $0, y: y))) }
                let other = row.filter { !DrawnPixels.matches(fill, tolerance: 4)($0.1.r, $0.1.g, $0.1.b, 255) }
                guard let first = other.first, let last = other.last else { problems.append("no line \(y - whole.minY) down"); continue }
                let wide = last.0 - first.0 + 1 / pixels.scale
                if off(wide, line.width, 0.1) { problems.append("a line of \(tenth(wide)), \(y - whole.minY) down, not \(line.width)") }
                let drawn = other[other.count / 2].1
                if zip([drawn.r, drawn.g, drawn.b], want).contains(where: { abs(Double($0) - $1) > 5 }) {
                    problems.append("a line of \(drawn), not \(want), \(line.role) at \(line.strength)")
                }
            }
        }

        if let name = row.shadow, held("shadow") {
            // Down from the part's bottom edge, at its middle, on the page.
            let area = (drawing.within ?? CGRect(x: 0, y: 0, width: drawing.width, height: drawing.height)).offsetBy(dx: Self.inset, dy: Self.inset)
            // A fill ends inside the part's own line.
            let line = row.fill == nil ? 0 : row.edge?.width ?? 0
            let shape = (try pixels.boundingBox(in: area, where: DrawnPixels.matches(colour(XCTUnwrap(row.fill ?? row.edge?.role ?? drawing.filled)), tolerance: 4)) ?? .zero).insetBy(dx: -line, dy: -line)
            func under(_ pixels: DrawnPixels, _ shape: CGRect) -> [Pixel] {
                drawing.under.map { pixels.pixel(at: CGPoint(x: shape.midX, y: shape.maxY + $0)) }
            }
            let drawn = under(pixels, shape)
            var want = drawn.map { _ in pixels.pixel(at: CGPoint(x: pixels.size.width - 1, y: 1)) }
            if name != "none" {
                let token = try XCTUnwrap(Self.shadows[name], "\(name) is no shadow here")
                let fill = try XCTUnwrap(Self.roles[Self.laid(XCTUnwrap(row.fill, "a shadow of nothing")).name])
                let corner: CGFloat
                if case .points(let points)? = row.corner { corner = points } else { corner = min(shape.width, shape.height) / 2 }
                let ground = drawing.on.flatMap { Self.roles[$0] } ?? Self.page
                let alone = try DrawnPixels.draw(RoundedRectangle(cornerRadius: corner).fill(fill).frame(width: shape.width, height: shape.height)
                    .kozmosElevation(token).padding(30).background(ground).environment(\.colorScheme, scheme), scale: pixels.scale)
                want = under(alone, CGRect(x: 30, y: 30, width: shape.width, height: shape.height))
            }
            if zip(drawn, want).contains(where: { spread($0, $1) > 12 }) { problems.append("under it \(drawn), where \(name) is \(want)") }
        }
        return problems
    }

    /// How wide a text is, in the font it is drawn in.
    private func wide(_ text: DrawnText) -> CGFloat {
        let weights: [Int: UIFont.Weight] = [400: .regular, 500: .medium, 600: .semibold, 700: .bold]
        let font = UIFont.systemFont(ofSize: text.size, weight: weights[text.weight] ?? .regular)
        return (text.words as NSString).size(withAttributes: [.font: font]).width
    }

    private func isOutside(_ place: Place) -> Bool {
        switch place {
        case .before, .after, .below: return true
        case .whole, .leading, .trailing: return false
        }
    }
    private func spread(_ a: Pixel, _ b: Pixel) -> Int {
        abs(Int(a.r) - Int(b.r)) + abs(Int(a.g) - Int(b.g)) + abs(Int(a.b) - Int(b.b))
    }

    /// How far a star is from the next, and what one to choose takes a tap on.
    @MainActor private func stars(
        _ apart: CGFloat, height: CGFloat?, of drawing: Drawing, in pixels: RenderedPixels, scheme: ColorScheme
    ) throws -> [String] {
        let yellow = try DrawnPixels.resolved(KozmosColors.semanticsDataYellow, in: scheme)
        let found = pixels.shapes(in: CGRect(x: 0, y: 0, width: drawing.width + 32, height: drawing.height)) { r, g, b in
            abs(Int(r) - Int(yellow.r)) < 40 && abs(Int(g) - Int(yellow.g)) < 40 && abs(Int(b) - Int(yellow.b)) < 40
        }.filter { $0.width > 12 }.map(\.midX).sorted()
        var problems: [String] = []
        if found.count != 5 { problems.append("\(found.count) stars, not 5") }
        for (star, next) in zip(found, found.dropFirst()) where abs(next - star - apart) > 0.5 {
            problems.append("a star \(next - star) from the next, not \(apart)")
        }
        if let height {
            let tall = UIHostingController(rootView: drawing.view()).sizeThatFits(in: CGSize(width: 390, height: 200)).height
            if abs(tall - height) > 0.5 { problems.append("a row of \(tall), not \(height)") }
        }
        return problems
    }

    static func draw<V: View>(
        _ part: String, _ state: String, width: CGFloat = 240, height: CGFloat = 80, within: CGRect? = nil, on: String? = nil, filled: String? = nil,
        fillAt: CGFloat = 1.5, words: Place = .whole, mark: Place = .whole, also: [String] = [], across: Bool = false, skip: CGRect? = nil,
        cornerAtEnd: Bool = false, under: [CGFloat] = [2, 6, 10, 14], said: String? = nil, glyph: AnyView? = nil, markIn: CGRect? = nil,
        own: ColorScheme? = nil, round: KozmosTextStep = .body, edged: String? = nil, @ViewBuilder _ view: @escaping @MainActor () -> V
    ) -> Drawing {
        Drawing(part: part, state: state, width: width, height: height, within: within, on: on, filled: filled, edged: edged, fillAt: fillAt,
                words: words, mark: mark, also: also, across: across, cornerAtEnd: cornerAtEnd, under: under, skip: skip,
                said: said, glyph: glyph, markIn: markIn, own: own, round: round, view: { AnyView(view()) })
    }
}
#endif
