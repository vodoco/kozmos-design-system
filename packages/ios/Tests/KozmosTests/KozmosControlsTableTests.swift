#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// How a field and a control look at rest, disabled, read-only and in error,
/// held to the one table the web, iPhone and Android share:
/// `scripts/component-looks/controls.json` (decisions 301, 310 and 311).
///
/// Each part is drawn on a magenta no Kozmos colour is near, in light and in
/// dark, and its height, corner, edge, fill, words and mark are read from the
/// drawing. A colour is read through the role the table names. Anything else
/// drawn inside the part fails too, so a part faded over its greys, or one
/// that keeps a blue, is found whatever the colour. What iPhone cannot follow
/// is named below with why: a new row, or a part that stops drawing one, fails
/// until it is drawn or named.
final class KozmosControlsTableTests: XCTestCase {
    struct Edge: Decodable { let width: CGFloat; let role: String? }
    enum Corner: Decodable, Equatable {
        case points(CGFloat), round
        init(from decoder: Decoder) throws {
            let value = try decoder.singleValueContainer()
            if let points = try? value.decode(CGFloat.self) { self = .points(points) } else { self = .round }
        }
    }
    struct Row: Decodable {
        let height: CGFloat?
        let corner: Corner?
        let edge: Edge?
        let fill: String?
        let words: String?
        let mark: String?
        let apart: CGFloat?
        /// What the row says something about.
        var fields: [String] {
            [("height", height != nil), ("corner", corner != nil), ("edge", edge != nil), ("fill", fill != nil),
             ("words", words != nil), ("mark", mark != nil), ("apart", apart != nil)].filter(\.1).map(\.0)
        }
    }
    private struct Table: Decodable { let parts: [String: [String: Row]] }

    /// Where a part's words or its mark are: in its shape, beside it or under
    /// it.
    enum Place { case whole, leading(CGFloat), trailing(CGFloat), after, below }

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
        /// What is left unread in the part: a colour of the reader's own.
        var skip: CGRect?
        let view: @MainActor () -> AnyView
        var name: String { "\(part) / \(state)" }
    }

    /// The table's roles, by the names it writes them in.
    static let roles: [String: Color] = [
        "primitives-colors-background-0": KozmosColors.primitivesColorsBackground0,
        "primitives-colors-background-50": KozmosColors.primitivesColorsBackground50,
        "primitives-colors-background-100": KozmosColors.primitivesColorsBackground100,
        "primitives-colors-background-200": KozmosColors.primitivesColorsBackground200,
        "primitives-colors-foreground-0": KozmosColors.primitivesColorsForeground0,
        "primitives-colors-foreground-400": KozmosColors.primitivesColorsForeground400,
        "primitives-colors-foreground-500": KozmosColors.primitivesColorsForeground500,
        "primitives-colors-theme-600": KozmosColors.primitivesColorsTheme600,
        "primitives-colors-emotional-danger-600": KozmosColors.primitivesColorsEmotionalDanger600,
        "semantics-border-input": KozmosColors.semanticsBorderInput,
        "semantics-border-subtle": KozmosColors.semanticsBorderSubtle,
        "semantics-disabled-fill": KozmosColors.semanticsDisabledFill,
        "semantics-disabled-foreground": KozmosColors.semanticsDisabledForeground,
        "semantics-emotion-danger-text": KozmosColors.semanticsEmotionDangerText,
        "semantics-data-yellow": KozmosColors.semanticsDataYellow,
    ]

    /// What iPhone does not follow, or what a drawing cannot show, with why: a
    /// row, or one thing the row says.
    static let notDrawn: [String: String] = {
        var why: [String: String] = [:]
        func name(_ rows: [String], _ reason: String) { for row in rows { why[row] = reason } }

        name(["Slider track / rest", "Slider track / disabled", "Slider range / rest", "Slider range / disabled", "Slider range / error",
              "Slider thumb / rest", "Slider thumb / disabled", "Slider thumb / error"],
             "the system draws the slider from one colour: testADisabledSliderIsGrey reads it")
        name(["Menu item / rest", "Menu item / disabled", "Menu shortcut / disabled"],
             "the system draws the menu's rows, in a window of its own")
        name(["SegmentedControl one segment / disabled"], "a segmented control's items are words: none is disabled alone")
        name(["SegmentedControl / error / edge"], "2 wide where the web has an edge of 1 and a ring of 1 round it: the same line")
        name(["ToggleButton / rest / height", "ToggleButton / disabled / height", "ToggleButton / disabled-on / height"],
             "44 on a phone, 36 under a mouse")
        name(["ToggleButton / rest / corner"], "the plate it rests on on a phone is not in the row; its corner is read disabled")
        name(["Listbox option / rest / height", "Listbox option / rest / corner", "Listbox option / disabled / height",
              "Listbox option / disabled / corner"], "a row at rest is its list's own ground: the chosen one shows both")
        name(["Tabs tab / rest / corner", "Tabs tab / disabled / corner"],
             "a tab that is not chosen has no fill to show a corner: KozmosTabsMetrics has it")
        name(["Calendar day / rest / height", "Calendar day / rest / corner", "Calendar day / disabled / height", "Calendar day / disabled / corner"],
             "a day at rest has no fill: the chosen one shows both")
        for button in ["Calendar month button / rest", "Calendar month button / disabled", "Calendar month button at its limit / disabled",
                       "DateRangePicker month button at its limit / disabled"] {
            name(["\(button) / height", "\(button) / corner"], "it has no plate to show either: KozmosCalendarTests has its box")
            name(["\(button) / mark"], "being asked: a working arrow is muted here, and one that is not a step paler")
        }
        name(["LocationPin featured / disabled / mark"],
             "SwiftUI cannot tell a picture from an icon, and the logo is a picture: the whole of it is dimmed")
        return why
    }()

    // MARK: - The checks

    @MainActor func testTextFieldsAreTheTables() async throws { try await check(Self.fields) }
    @MainActor func testPickersAreTheTables() async throws { try await check(Self.pickers) }
    @MainActor func testChoicesAreTheTables() async throws { try await check(Self.choices) }
    @MainActor func testListsAreTheTables() async throws { try await check(Self.lists) }
    @MainActor func testPlacesAreTheTables() async throws { try await check(Self.places) }

    /// The system's slider takes one colour, its range's: the theme's 600, and
    /// a grey once disabled. Nothing disabled is blue.
    @MainActor func testADisabledSliderIsGrey() async throws {
        let box = CGRect(x: 0, y: 0, width: 240, height: 60)
        for scheme in [ColorScheme.light, .dark] {
            let theme = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: scheme)
            let half = (Int(theme.b) - Int(theme.r)) / 2
            func blue(disabled: Bool) async throws -> CGRect? {
                let slider = KozmosSlider(value: .constant(0.6)).disabled(disabled).padding(10)
                    .frame(width: box.width, height: box.height)
                    .background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme)
                return try await RenderedPixels.render(slider, size: box.size)
                    .boundingBox(in: box) { r, _, b in Int(b) - Int(r) > half }
            }
            let working = try await blue(disabled: false)
            XCTAssertGreaterThan(working?.width ?? 0, 60, "\(scheme): the range")
            let dead = try await blue(disabled: true)
            XCTAssertNil(dead, "\(scheme): blue in a disabled slider")
        }
    }

    @MainActor private static var all: [Drawing] { fields + pickers + choices + lists + places }

    /// No row is left out unsaid, and no name stays on a list it has outgrown.
    @MainActor func testEveryRowIsDrawnOrNamed() throws {
        let table = try Self.table()
        let rows = Set(table.flatMap { part, states in states.keys.map { "\(part) / \($0)" } })
        let drawn = Set(Self.all.map(\.name))
        let named = Set(Self.notDrawn.keys)
        XCTAssertGreaterThan(rows.count, 130, "the table")
        XCTAssertEqual(rows.subtracting(drawn).subtracting(named).sorted(), [], "rows nothing is drawn for, and no reason given")
        XCTAssertEqual(drawn.subtracting(rows).sorted(), [], "drawn here and not in the table")
        XCTAssertEqual(drawn.intersection(named).sorted(), [], "named as not drawn, and drawn")
        let fields = Set(table.flatMap { part, states in
            states.flatMap { state, row in row.fields.map { "\(part) / \(state) / \($0)" } }
        })
        XCTAssertEqual(named.subtracting(rows).subtracting(fields).sorted(), [], "named, and not in the table")
        let used = Set(table.values.flatMap { $0.values.flatMap { [$0.fill, $0.words, $0.mark, $0.edge?.role].compactMap { $0 } } })
        XCTAssertEqual(used.subtracting(Self.roles.keys).sorted(), [], "roles this test cannot read")
    }

    static func table() throws -> [String: [String: Row]] {
        var folder = URL(fileURLWithPath: #filePath)
        while folder.path != "/" {
            folder.deleteLastPathComponent()
            let file = folder.appendingPathComponent("scripts/component-looks/controls.json")
            if let data = try? Data(contentsOf: file) { return try JSONDecoder().decode(Table.self, from: data).parts }
        }
        throw XCTSkip("the table is in a checkout of the repository only")
    }

    private typealias Pixel = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)
    private static let page = Color(.sRGB, red: 1, green: 0, blue: 1, opacity: 1)
    private static let inset: CGFloat = 16

    @MainActor private func check(_ drawings: [Drawing]) async throws {
        let table = try Self.table()
        for drawing in drawings {
            guard let row = table[drawing.part]?[drawing.state] else { XCTFail("\(drawing.name) is not in the table"); continue }
            for scheme in [ColorScheme.light, .dark] {
                let size = CGSize(width: drawing.width + 2 * Self.inset, height: drawing.height)
                let ground = drawing.on.flatMap { Self.roles[$0] } ?? Self.page
                let view = drawing.view()
                    .frame(width: drawing.width, alignment: .topLeading)
                    .padding(Self.inset)
                    .frame(width: size.width, height: size.height, alignment: .topLeading)
                    .background(ground)
                    .ignoresSafeArea()
                    .environment(\.colorScheme, scheme)
                let rendered = try await RenderedPixels.render(view, size: size)
                let pixels = try DrawnPixels(XCTUnwrap(rendered.image.cgImage), scale: rendered.scale)
                var problems = try read(row, of: drawing, in: pixels, scheme: scheme)
                if let apart = row.apart { problems += try stars(apart, height: row.height, of: drawing, in: rendered, scheme: scheme) }
                guard !problems.isEmpty else { continue }
                XCTFail("\(drawing.name), \(scheme): " + problems.joined(separator: "; "))
                let shown = XCTAttachment(image: rendered.image)
                shown.name = "\(drawing.name), \(scheme)"
                shown.lifetime = .keepAlways
                add(shown)
            }
        }
    }

    /// What the drawing says that the row does not.
    @MainActor private func read(_ row: Row, of drawing: Drawing, in pixels: DrawnPixels, scheme: ColorScheme) throws -> [String] {
        func colour(_ role: String) throws -> Pixel {
            try DrawnPixels.resolved(XCTUnwrap(Self.roles[role], "\(role) has no colour here"), in: scheme)
        }
        func held(_ field: String) -> Bool { Self.notDrawn["\(drawing.name) / \(field)"] == nil }
        func hex(_ p: Pixel) -> String { String(format: "#%02x%02x%02x", Int(p.r), Int(p.g), Int(p.b)) }
        func isColour(_ p: Pixel) -> (UInt8, UInt8, UInt8, UInt8) -> Bool { DrawnPixels.matches(p, tolerance: 4) }

        var problems: [String] = []
        let frame = CGRect(origin: .zero, size: pixels.size)
        let search = drawing.within.map { $0.offsetBy(dx: Self.inset, dy: Self.inset) } ?? frame
        let page = try DrawnPixels.resolved(drawing.on.flatMap { Self.roles[$0] } ?? Self.page, in: scheme)
        let step = 1 / pixels.scale

        // The shape: where its edge is drawn, or its fill, or anything at all.
        var shape: CGRect?
        if let edge = row.edge, edge.width > 0, let role = edge.role {
            shape = pixels.boundingBox(in: search, where: isColour(try colour(role)))
            if shape == nil { return ["no edge of \(role) \(hex(try colour(role)))"] }
        } else if let edge = row.edge, edge.width > 0 {
            shape = pixels.boundingBox(in: search) { !DrawnPixels.matches(page, tolerance: 40)($0, $1, $2, $3) }
        } else if let fill = row.fill, fill != drawing.on {
            shape = pixels.boundingBox(in: search, where: isColour(try colour(fill)))
            if shape == nil { return ["no fill of \(fill) \(hex(try colour(fill)))"] }
        }
        let line = row.edge?.width ?? 0
        // The stars' targets are read by how far apart they stand.
        if shape == nil, row.apart == nil {
            for (field, said) in [("height", row.height != nil), ("corner", row.corner != nil)] where said && held(field) {
                problems.append("nothing drawn to read its \(field) from")
            }
        }

        if let shape {
            let tall = drawing.across ? shape.width : shape.height
            // A circle's outermost pixel is a soft one, at either end.
            let near = row.corner == .round ? 2 * step + 0.05 : 0.5
            if let height = row.height, held("height"), abs(tall - height) > near {
                problems.append("\(drawing.across ? "wide" : "tall") \(tall), not \(height)")
            }
            if let corner = row.corner, held("corner") {
                // How far in along the diagonal the curve starts: 0.293 of a
                // corner. One the shape is too small for is half the shape.
                let want: CGFloat
                switch corner {
                case .points(let points): want = points
                case .round: want = min(shape.width, shape.height) / 2
                }
                var gone: CGFloat = 0
                let outside = pixels.pixel(at: CGPoint(x: shape.minX - 1, y: shape.minY - 1))
                // Half way from what is outside to the edge or the fill.
                let own = try colour(row.edge?.role ?? row.fill ?? drawing.on ?? "")
                let far = max(abs(Int(outside.r) - Int(own.r)), abs(Int(outside.g) - Int(own.g)), abs(Int(outside.b) - Int(own.b)))
                while gone < 20, DrawnPixels.matches(outside, tolerance: max(1, min(60, far / 2)))(
                    pixels.pixel(at: CGPoint(x: shape.minX + gone + step / 2, y: shape.minY + gone + step / 2)).r,
                    pixels.pixel(at: CGPoint(x: shape.minX + gone + step / 2, y: shape.minY + gone + step / 2)).g,
                    pixels.pixel(at: CGPoint(x: shape.minX + gone + step / 2, y: shape.minY + gone + step / 2)).b, 255) { gone += step }
                if abs(gone / 0.293 - want) > 2 { problems.append("a corner of \((gone / 0.293 * 10).rounded() / 10), not \(want)") }
            }
            if let edge = row.edge, edge.width > 0, let role = edge.role, held("edge") {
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
        let inside = shape.map { $0.insetBy(dx: line + 1 + curve, dy: line + 1 + curve) } ?? search
        func area(_ place: Place) -> CGRect {
            switch place {
            case .whole: return inside
            case .leading(let across): return CGRect(x: inside.minX, y: inside.minY, width: across, height: inside.height)
            case .trailing(let across): return CGRect(x: inside.maxX - across, y: inside.minY, width: across, height: inside.height)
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
        if held("words"), held("mark") {
            let ground = shape == nil ? page : try row.fill.map(colour) ?? page
            for (region, ground) in [(inside, ground)] + (isOutside(drawing.words) ? [(area(drawing.words), page)] : []) {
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

    private func isOutside(_ place: Place) -> Bool {
        switch place {
        case .after, .below: return true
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

    private static func draw<V: View>(
        _ part: String, _ state: String, width: CGFloat = 240, height: CGFloat = 80, within: CGRect? = nil, on: String? = nil,
        fillAt: CGFloat = 1.5, words: Place = .whole, mark: Place = .whole, also: [String] = [], across: Bool = false, skip: CGRect? = nil,
        @ViewBuilder _ view: @escaping @MainActor () -> V
    ) -> Drawing {
        Drawing(part: part, state: state, width: width, height: height, within: within, on: on, fillAt: fillAt,
                words: words, mark: mark, also: also, across: across, skip: skip, view: { AnyView(view()) })
    }
}

// MARK: - The parts

extension KozmosControlsTableTests {
    private static let white = "primitives-colors-background-0"
    private static let levels: [KozmosListboxOption] = [.init(value: "1", label: "Level 1"), .init(value: "2", label: "Level 2")]
    private static let us = Locale(identifier: "en_US")
    private static func day(_ day: Int) -> Date {
        var parts = DateComponents()
        parts.year = 2026; parts.month = 12; parts.day = day; parts.hour = 9; parts.minute = 30
        return Calendar(identifier: .gregorian).date(from: parts)!
    }

    /// The four states a field has, and whether each is disabled, read-only
    /// or in error.
    private static let states: [(name: String, off: Bool, read: Bool, wrong: Bool)] = [
        ("rest", false, false, false), ("disabled", true, false, false), ("read-only", false, true, false), ("error", false, false, true),
    ]

    @MainActor static var fields: [Drawing] {
        var all: [Drawing] = []
        for (state, off, read, wrong) in states {
            all.append(draw("Input", state) { KozmosInput(text: .constant("Gate 1"), disabled: off, readOnly: read, error: wrong) })
            if state != "read-only" {
                all.append(draw("PasswordInput", state, mark: .trailing(36)) {
                    KozmosPasswordInput(text: .constant("Gate 1"), disabled: off, error: wrong, defaultVisible: true)
                })
            }
            all.append(draw("Textarea", state, height: 128) {
                KozmosTextarea(text: .constant("Gate 1"), error: wrong, readOnly: read).disabled(off)
            })
            // The field between its two buttons, and the button at its start.
            all.append(draw("NumberInput", state, fillAt: 60, also: steps(state)) {
                KozmosNumberInput(value: .constant(4), disabled: off, readOnly: read, error: wrong)
            })
            all.append(draw("NumberInput step", state, mark: .leading(36), also: ["primitives-colors-foreground-0", "semantics-disabled-foreground"]) {
                KozmosNumberInput(value: .constant(4), disabled: off, readOnly: read, error: wrong)
            })
            all.append(draw("OTPInput", state, width: 300, within: CGRect(x: -2, y: -2, width: 47, height: 60)) {
                KozmosOTPInput(value: .constant("111111"), disabled: off, readOnly: read, error: wrong)
            })
            all.append(draw("Search", state, mark: .leading(24)) {
                KozmosSearch(text: .constant("Gate 1"), error: wrong, readOnly: read).disabled(off)
            })
            all.append(draw("ChipInput", state) {
                KozmosChipInput(values: .constant([]), disabled: off, readOnly: read, error: wrong, initialText: "Gate 1")
            })
        }
        all.append(draw("NumberInput step", "mixed", mark: .leading(36), also: ["primitives-colors-foreground-500"]) {
            KozmosNumberInput(value: .constant(4), mixed: true, mixedLabel: "Mixed")
        })
        all.append(draw("SearchBar", "rest", mark: .leading(24)) { KozmosSearchBar(text: .constant("Gate 1")) })
        all.append(draw("SearchBar", "disabled", words: .leading(130), also: ["primitives-colors-foreground-400"]) {
            KozmosSearchBar(text: .constant("Gate 1")).disabled(true)
        })
        for (state, off, wrong) in [("rest", false, false), ("disabled", true, false), ("error", false, true)] {
            all.append(draw("FileUpload", state, width: 300, height: 190) { KozmosFileUpload(error: wrong).disabled(off) })
        }
        return all
    }

    /// The buttons' marks, beside the number.
    private static func steps(_ state: String) -> [String] {
        state == "read-only" ? ["semantics-disabled-foreground"] : []
    }

    @MainActor static var pickers: [Drawing] {
        var all: [Drawing] = []
        for (state, off, read, wrong) in states {
            let status: KozmosInputStatus = wrong ? .error : .default
            if state != "read-only" {
                all.append(draw("Select", state, mark: .trailing(30)) {
                    KozmosSelect(value: "Level 1", placeholder: "Choose", disabled: off, error: wrong) {
                        KozmosSelectItem(value: "1", label: "Level 1", selection: .constant("1"))
                    }
                })
            }
            all.append(draw("Combobox", state, mark: .trailing(30)) {
                KozmosCombobox(value: .constant("1"), inputValue: .constant("Level 1"), options: levels, disabled: off, readOnly: read, error: wrong)
            })
            all.append(draw("MultiSelect", state, mark: .trailing(30), also: read ? ["semantics-border-subtle"] : []) {
                // Read only, its words are its chips'.
                KozmosMultiSelect(selectedValues: .constant(read ? ["1"] : []), searchValue: .constant("Gate 1"), options: levels,
                                  disabled: off, readOnly: read, error: wrong)
            })
            all.append(draw("DatePicker", state, mark: .leading(24)) {
                KozmosDatePicker(selection: .constant(day(10)), status: status, disabled: off, readOnly: read, locale: us)
            })
            all.append(draw("DateRangePicker", state, width: 330, height: 120, within: CGRect(x: -4, y: -4, width: 166, height: 90), mark: .leading(24)) {
                KozmosDateRangePicker(startDate: .constant(day(10)), endDate: .constant(day(14)), disabled: off, readOnly: read, status: status, locale: us)
            })
            all.append(draw("TimePicker", state, mark: .leading(24)) {
                KozmosTimePicker(selection: .constant(day(10)), status: status, disabled: off, readOnly: read, locale: us)
            })
            // Its swatch is the colour it holds.
            all.append(draw("ColorPicker", state, mark: .trailing(30), skip: CGRect(x: 8, y: 8, width: 28, height: 28)) {
                KozmosColorPicker(value: .constant("#135BEC"), disabled: off, readOnly: read, status: status)
            })
        }
        let chip = CGRect(x: 7, y: 7, width: 130, height: 30)
        for (state, off, read) in [("disabled", true, false), ("read-only", false, true)] {
            all.append(draw("MultiSelect chip", state, width: 300, within: chip, mark: .trailing(20)) {
                KozmosMultiSelect(selectedValues: .constant(["1"]), options: levels, disabled: off, readOnly: read)
            })
            all.append(draw("ChipInput chip", state, width: 300, within: chip, mark: .trailing(20)) {
                KozmosChipInput(values: .constant(["Level 1"]), disabled: off, readOnly: read)
            })
        }
        return all
    }

    @MainActor static var choices: [Drawing] {
        var all: [Drawing] = []
        let mark = CGRect(x: -4, y: -4, width: 30, height: 60)
        for (state, on, off, wrong) in [("rest", false, false, false), ("disabled", false, true, false), ("disabled-on", true, true, false), ("error", false, false, true)] {
            all.append(draw("Checkbox", state, within: mark, words: .after) {
                KozmosCheckbox(checked: .constant(on), label: "Level 1", disabled: off, error: wrong)
            })
            all.append(draw("Radio", state, within: mark, words: .after) {
                KozmosRadioGroupItem(value: "a", label: "Level 1", selection: .constant(on ? "a" : ""), disabled: off, error: wrong)
            })
            all.append(draw("Radio card", state, height: 130, words: .trailing(170), mark: .leading(36), also: ["semantics-border-input"]) {
                KozmosRadioGroupItem(value: "a", label: "Level 1", variant: .card, selection: .constant(on ? "a" : ""), disabled: off, error: wrong)
            })
            all.append(draw("Radio tile", state, height: 160, mark: .trailing(30), also: ["primitives-colors-background-200"]) {
                KozmosRadioGroupItem(value: "a", label: "Level 1", variant: .tile, selection: .constant(on ? "a" : ""), disabled: off, error: wrong)
            })
            all.append(draw("Switch", state, within: CGRect(x: -4, y: -4, width: 54, height: 60), fillAt: on ? 6 : -8, words: .after) {
                KozmosSwitch(checked: .constant(on), label: "Level 1", disabled: off, error: wrong)
            })
        }
        all.append(draw("Chip", "rest") { KozmosChip(text: "Cafes") {} })
        for (state, on) in [("disabled", false), ("disabled-on", true)] {
            all.append(draw("Chip", state, mark: .leading(16)) {
                KozmosChip(text: "Cafes", variant: .brand, emotion: .success, selected: on, disabled: true, icon: { KozmosIcon("marker-pin-01", size: .sm) }, action: {})
            })
        }
        // The middle one of three: the track's corners are round its ends.
        let list = CGRect(x: 94, y: 2, width: 112, height: 48)
        for (state, off, wrong) in [("rest", false, false), ("disabled", true, false), ("error", false, true)] {
            all.append(draw("SegmentedControl", state, words: .trailing(110), also: ["primitives-colors-background-0", "primitives-colors-background-200", "primitives-colors-foreground-0", "semantics-emotion-danger-text"]) {
                KozmosSegmentedControl(selection: .constant(0), items: ["List", "Map"], disabled: off, fullWidth: true, error: wrong)
            })
            if !wrong {
                all.append(draw("SegmentedControl chosen", state, width: 300, within: list) {
                    KozmosSegmentedControl(selection: .constant(1), items: ["List", "Map", "Both"], disabled: off, fullWidth: true)
                })
            }
        }
        for (state, on, off) in [("rest", false, false), ("disabled", false, true), ("disabled-on", true, true)] {
            all.append(draw("ToggleButton", state, within: CGRect(x: 0, y: 0, width: 200, height: 48), mark: .leading(20), also: ["primitives-colors-background-100"]) {
                KozmosToggleButton(isOn: .constant(on), label: "Labels", iconName: "marker-pin-01").disabled(off)
            })
        }
        all.append(draw("Rating star", "rest", within: CGRect(x: 0, y: 0, width: 220, height: 44)) { KozmosRating(value: .constant(5)) })
        all.append(draw("Rating star", "read-only", within: CGRect(x: 0, y: 0, width: 140, height: 24)) { KozmosRating(value: .constant(5), readOnly: true) })
        return all
    }

    @MainActor static var lists: [Drawing] {
        var all: [Drawing] = []
        for (state, on, off) in [("rest", false, false), ("disabled", false, true), ("disabled-on", true, true)] {
            all.append(draw("Listbox option", state, height: 80, on: on ? nil : white, mark: .trailing(30)) {
                KozmosListbox(options: [KozmosListboxOption(value: "1", label: "Level 1", disabled: off)], selectedValues: .constant(on ? ["1"] : []),
                              embedded: true)
            })
        }
        for (state, off) in [("rest", false), ("disabled", true)] {
            all.append(draw("Tabs tab", state, height: 90, within: CGRect(x: 124, y: 8, width: 100, height: 30), on: "primitives-colors-background-100") {
                KozmosTabs(selection: .constant("l")) {
                    KozmosTabsList {
                        KozmosTabsTrigger(value: "l", title: "List", selection: .constant("l"))
                        KozmosTabsTrigger(value: "m", title: "Map", selection: .constant("l")).disabled(off)
                    }
                }
            })
            all.append(draw("NavigationItem", state, within: CGRect(x: 0, y: 0, width: 240, height: 48), on: white) {
                KozmosNavigationItem(label: "Places", disabled: off) { KozmosIcon("marker-pin-01") }
            })
            all.append(draw("NavigationItem rail", state, width: 90, height: 110, within: CGRect(x: 0, y: 0, width: 90, height: 78), on: white) {
                KozmosNavigationItem(label: "Places", placement: .rail, content: .iconLabel, disabled: off) { KozmosIcon("marker-pin-01", size: .lg) }
            })
            all.append(draw("Tree row", state, within: CGRect(x: 0, y: 0, width: 240, height: 46), on: white) {
                KozmosTree(nodes: [KozmosTreeNode(id: "1", value: "Gate 1", meta: "Level 1", isDisabled: off)], divided: false)
            })
        }
        for (state, on) in [("disabled", false), ("disabled-on", true)] {
            all.append(draw("Tree check", state, within: CGRect(x: 0, y: 0, width: 60, height: 46), on: white) {
                KozmosTree(nodes: [KozmosTreeNode(id: "1", value: "Gate 1", isDisabled: true)], divided: false, selectionMode: .multiple,
                           selection: .constant(on ? ["1"] : []), checkable: true, checkRule: .independent)
            })
        }
        // December 2026: the 10th is in its second week, the 24th in its fourth.
        let weeks = CGRect(x: 0, y: 200, width: 330, height: 40)
        all.append(draw("Calendar day", "rest", width: 330, height: 400, within: weeks, on: white) { calendar() })
        all.append(draw("Calendar day", "disabled", width: 330, height: 400, within: weeks, on: white) { calendar(disabled: true) })
        all.append(draw("Calendar day", "disabled-on", width: 330, height: 400, within: CGRect(x: 158, y: 110, width: 40, height: 46), on: white) { calendar(disabled: true) })
        let buttons = CGRect(x: 230, y: 0, width: 100, height: 36)
        all.append(draw("Calendar month button", "rest", width: 330, height: 400, within: buttons, on: white) { calendar() })
        all.append(draw("Calendar month button", "disabled", width: 330, height: 400, within: buttons, on: white) { calendar(disabled: true) })
        all.append(draw("Calendar month button at its limit", "disabled", width: 330, height: 400, within: buttons, on: white) {
            KozmosCalendar(selection: .constant(day(10)), minimumDate: day(1), maximumDate: day(31), locale: us, today: day(29))
        })
        all.append(draw("DateRangePicker month button at its limit", "disabled", width: 330, height: 400, within: buttons, on: white) {
            KozmosCalendar(range: .constant(KozmosDateRangeValue(start: day(10), end: day(14))), minimumDate: day(1), maximumDate: day(31),
                           locale: us, today: day(29))
        })
        return all
    }

    @MainActor private static func calendar(disabled: Bool = false) -> KozmosCalendar {
        KozmosCalendar(selection: .constant(day(10)), locale: us, disabled: disabled, today: day(29))
    }

    @MainActor static var places: [Drawing] {
        var all: [Drawing] = []
        let states = [("rest", false, false), ("disabled", false, true), ("disabled-on", true, true)]
        for (state, on, off) in states {
            all.append(draw("CategoryTile", state, width: 100, height: 140, within: CGRect(x: -2, y: -2, width: 104, height: 76), words: .below) {
                KozmosCategoryTile(category: .init(id: "c", label: "Cafes", iconName: nil, selected: on, disabled: off), onSelect: { _ in }) {
                    KozmosIcon("marker-pin-01", size: .lg)
                }
            })
            // The distance is muted beside the time.
            all.append(draw("RouteOptionCard", state, width: 220, height: 160, also: off ? [] : ["primitives-colors-foreground-400"]) {
                KozmosRouteOptionCard(option: .init(
                    id: "q", label: "Quickest", durationSeconds: 240, durationLabel: "4 min", distanceMetres: 300, distanceLabel: "300 m",
                    preference: .quickest, selected: on, available: !off, warning: off ? "Closed at 22:00" : nil)) { _ in }
            })
            all.append(draw("LocationPin", state, width: 80, height: 100, across: true) {
                KozmosLocationPin(label: "4", number: 4, selected: on, isDisabled: off, onSelect: {})
            })
        }
        all.append(draw("LocationPin featured", "disabled", width: 80, height: 120, within: CGRect(x: -2, y: -2, width: 48, height: 48)) {
            KozmosLocationPin(label: "A", featured: true, isDisabled: true, onSelect: {}, markerContent: AnyView(KozmosIcon("marker-pin-01")))
        })
        for (state, off) in [("rest", false), ("disabled", true)] {
            all.append(draw("Toast action", state, width: 330, height: 140, within: CGRect(x: 222, y: 6, width: 70, height: 48), on: white) {
                KozmosToast(isPresented: .constant(true), title: "Saved", actionTitle: "Undo", showsCloseButton: false, autoDismissAfter: nil) {}
                    .frame(height: 100).disabled(off)
            })
            all.append(draw("Accordion trigger", state, width: 260, height: 90) {
                KozmosAccordion(variant: .boxed) {
                    KozmosAccordionItem(disabled: off) { KozmosAccordionTrigger(value: "1", title: "Level 1", selection: .constant(nil)) }
                }
            })
        }
        return all
    }
}
#endif
