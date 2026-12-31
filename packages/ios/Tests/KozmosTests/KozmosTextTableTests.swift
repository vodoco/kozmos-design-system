#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// Every text this platform's parts draw, held to the one table the web, iPhone
/// and Android share: `scripts/component-looks/text.json` (decision 300,
/// GAP-567).
///
/// Each part is drawn with words of its own in each of its texts, and the size,
/// the weight and the distance between two lines are read from the drawing. A
/// row that no part here is drawn for, or whose line no wrapped text is drawn
/// for, is named below with why: a new row, or a part that stops drawing one,
/// fails until it is drawn or named.
final class KozmosTextTableTests: XCTestCase {
    struct Row: Decodable { let size: CGFloat; let line: CGFloat; let weight: Int }
    private struct Table: Decodable { let parts: [String: [String: Row]] }

    /// One drawing: a part, and the words that stand for each of its rows. A
    /// text with a line break in its words must draw two lines.
    struct Drawing {
        let part: String
        let words: [String: String]
        var height: CGFloat = 1200
        let view: @MainActor () -> AnyView
    }

    /// Rows iPhone has no text for, or none that Kozmos draws.
    static let notDrawn: [String: String] = [
        "BottomSheet / title": "the sheet has no title of its own here: what is in it is the app's",
        "BottomSheet / description": "as its title",
        "FileUpload / instruction": "a phone has no dragging of files, and says \"Tap to upload file\"",
        "Menu / label": "the system draws a menu's rows",
        "Menu / item": "the system draws a menu's rows",
        "Menu / shortcut": "the system draws a menu's rows",
        "Navbar / title": "the logo is the app's own view",
        "POIDetailPanel / fact label": "iPhone shows a fact without its label, which VoiceOver reads",
    ]

    /// Rows whose line is not read here: a text of one line shows none.
    static let oneLine: [String: String] = {
        var names: [String: String] = [:]
        func add(_ why: String, _ rows: [String]) { for row in rows { names[row] = why } }
        add("a number in a counter, a pin or a mark, held to its size and weight alone", [
            "Avatar / initials", "Avatar / initials small", "Badge / counter", "CategoryField / count", "CategoryTile / count",
            "ClientAppBanner / initial", "Counter / number", "Counter / number small", "FloorSelector / count", "FloorSelector / level",
            "FloorSelector / list level", "FloorSelector / marker", "FloorSelector / stepper level", "IconButton / counter",
            "Kbd / key", "Kbd / plus", "Listbox / initials", "Listbox / trailing", "LocationPin / number", "NavigationItem / count",
            "POIDetailPanel / price", "POIResultCard / tab", "Pagination / page", "Stepper / number", "Tree / section count",
        ])
        add("a field's own text, which the system sets on one line, or a line at a time", [
            "AIInputBar / words", "ChipInput / placeholder", "ColorPicker / value", "Combobox / value", "Input / placeholder", "Input / value",
            "NumberInput / value", "OTPInput / digit", "PasswordInput / value", "RouteLocationField / query", "RoutingInputGroup / point",
            "Search / value", "SearchBar / value", "Textarea / value", "WayfindingCard / place",
        ])
        add("the part keeps it on one line", [
            "AICompanionPanel / title", "CategoryField / label", "Chip / label", "Chip / label small", "ChipInput / chip",
            "DateRangePicker / date label", "Listbox / option", "Listbox / option description", "LocationPin / name", "MapAttribution / credit",
            "MapAttribution / linked credit", "MapControlButton / label", "MultiSelect / chip", "MultiSelect / placeholder", "NavigationItem / label",
            "POIResultCard / category", "POIResultCard / location", "POIResultCard / service", "RouteLocationField / option",
            "RouteLocationField / option description", "RouteOptionCard / label", "RoutePreviewPanel / destination", "SegmentedControl / segment",
            "SegmentedControl / segment small", "Select / value", "Slider / value", "Tabs / label", "TimePicker / time", "Tooltip / label",
        ])
        add("the part writes it itself: a date, a count, a unit, a state or a word of its own", [
            "Calendar / day", "Calendar / month", "Calendar / weekday", "ColorPicker / channel label", "ColorPicker / channel value",
            "DatePicker / value", "DateRangePicker / value", "FieldWrapper / count", "FileUpload / action", "FileUpload / file name",
            "FileUpload / file size", "LanguageSwitcher / language", "NumberInput / unit",
            "POIDetailPanel / main action detail", "POIMediaGallery / counter",
            "POIResultCard / travel time", "RouteOptionCard / distance", "RouteOptionCard / duration", 
            
            "Switch / state", "TimePicker / value", "TourStep / progress",
        ])
        return names
    }()

    @MainActor func testBasicsDrawTheTablesTexts() throws { try check(Self.basics) }
    @MainActor func testFormsDrawTheTablesTexts() throws { try check(Self.forms) }
    @MainActor func testContentDrawsTheTablesTexts() throws { try check(Self.content) }
    @MainActor func testPlacesDrawTheTablesTexts() throws { try check(Self.places) }
    @MainActor func testRoutesDrawTheTablesTexts() throws { try check(Self.routes) }

    /// No row is left out unsaid, and no name stays on a list it has outgrown.
    @MainActor func testEveryRowIsDrawnOrNamed() throws {
        let all = Set(try Self.table().flatMap { part, rows in rows.keys.map { "\(part) / \($0)" } })
        let drawings = Self.basics + Self.forms + Self.content + Self.places + Self.routes
        let drawn = Set(drawings.flatMap { drawing in drawing.words.keys.map { "\(drawing.part) / \($0)" } })
        let wrapped = Set(drawings.flatMap { drawing in
            drawing.words.filter { $0.value.contains("\n") }.keys.map { "\(drawing.part) / \($0)" }
        })
        XCTAssertGreaterThan(all.count, 280, "the table")
        XCTAssertEqual(all.subtracting(drawn).subtracting(Self.notDrawn.keys).sorted(), [], "rows nothing is drawn for, and no reason given")
        XCTAssertEqual(drawn.subtracting(all).sorted(), [], "drawn here and not in the table")
        XCTAssertEqual(Set(Self.notDrawn.keys).subtracting(all.subtracting(drawn)).sorted(), [], "named as not drawn, and drawn or gone")
        XCTAssertEqual(drawn.subtracting(wrapped).subtracting(Self.oneLine.keys).sorted(), [], "lines not read, and no reason given")
        XCTAssertEqual(Set(Self.oneLine.keys).subtracting(drawn.subtracting(wrapped)).sorted(), [], "named as one line, and wrapped or gone")
    }

    static func table() throws -> [String: [String: Row]] {
        var folder = URL(fileURLWithPath: #filePath)
        while folder.path != "/" {
            folder.deleteLastPathComponent()
            let file = folder.appendingPathComponent("scripts/component-looks/text.json")
            if let data = try? Data(contentsOf: file) { return try JSONDecoder().decode(Table.self, from: data).parts }
        }
        throw XCTSkip("the table is in a checkout of the repository only")
    }

    /// Draws each part and holds every row it names to the table.
    @MainActor private func check(_ drawings: [Drawing]) throws {
        let table = try Self.table()
        func plain(_ words: String) -> String {
            words.split(whereSeparator: \.isWhitespace).joined(separator: " ").lowercased()
        }
        for drawing in drawings {
            // Read until every word is there: a slow machine brings a card late.
            let texts = DrawnTexts.read(drawing.view(), width: 386, height: drawing.height, until: { texts in
                drawing.words.values.allSatisfy { words in texts.contains { plain($0.words) == plain(words) } }
            })
            for (piece, words) in drawing.words.sorted(by: { $0.key < $1.key }) {
                let name = "\(drawing.part) / \(piece)"
                guard let row = table[drawing.part]?[piece] else { XCTFail("\(name) is not in the table"); continue }
                let found = texts.filter { plain($0.words) == plain(words) }
                if found.isEmpty { XCTFail("\(name): \"\(plain(words))\" is not drawn: \(texts)") }
                for text in found {
                    XCTAssertEqual(text.size, row.size, accuracy: 0.05, "\(name): size of \(text)")
                    XCTAssertEqual(text.weight, row.weight, "\(name): weight of \(text)")
                    guard words.contains("\n") else { continue }
                    guard let pitch = text.pitch else { XCTFail("\(name): one line of \(text)"); continue }
                    // SwiftUI sets no line tighter than the font's own.
                    let own = try XCTUnwrap(KozmosTypography.hyphenatingFont(at: row.size, .large)).ownLine
                    XCTAssertEqual(pitch, max(row.line, own), accuracy: 0.35, "\(name): line of \(text)")
                }
            }
        }
    }

    private static func draw<V: View>(
        _ part: String, _ words: [String: String], height: CGFloat = 1200, @ViewBuilder _ view: @escaping @MainActor () -> V
    ) -> Drawing {
        Drawing(part: part, words: words, height: height, view: { AnyView(view()) })
    }
}

// MARK: - The parts

extension KozmosTextTableTests {
    @MainActor static var basics: [Drawing] {
        var all: [Drawing] = []
        all.append(draw("Button", ["label": "Save\nplace"]) { KozmosButton("Save\nplace") {} })
        all.append(draw("IconButton", ["counter": "3"]) { KozmosIconButton(iconName: "bell-01", counter: 3) {} })
        all.append(draw("SplitButton", ["label": "Publish\nnow"]) {
            KozmosSplitButton(label: "Publish\nnow", mainAction: {}, menuItems: [("Save draft", {})])
        })
        all.append(draw("ToggleButton", ["label": "Show\nlabels"]) { KozmosToggleButton(isOn: .constant(true), label: "Show\nlabels") })
        all.append(draw("SegmentedControl", ["label": "Travel\nby", "segment": "Lift", "message": "Lifts are\nclosed"]) {
            KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"], label: "Travel\nby", error: true, errorMessage: "Lifts are\nclosed")
        })
        all.append(draw("SegmentedControl", ["segment small": "Lift"]) {
            KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"], size: .sm)
        })
        all.append(draw("Chip", ["label": "Cafes"]) { KozmosChip(text: "Cafes") {} })
        all.append(draw("Chip", ["label small": "Cafes"]) { KozmosChip(text: "Cafes", size: .sm) {} })
        all.append(draw("Tag", ["label": "Awaiting\npublish"]) { KozmosTag("Awaiting\npublish") })
        all.append(draw("Badge", ["label": "New\nplace", "counter": "2"]) { KozmosBadge("New\nplace", counter: "2", showCounter: true) })
        all.append(draw("Counter", ["number": "12", "number small": "7"]) {
            HStack { KozmosCounter("12"); KozmosCounter("7", size: .sm) }
        })
        all.append(draw("Kbd", ["key": "Ctrl", "plus": "+"]) { KozmosKbd(keys: ["Ctrl", "K"]) })
        all.append(draw("Link", ["label": "Opening\nhours"]) { KozmosLink("Opening\nhours", destination: URL(string: "https://example.com")!) })
        all.append(draw("Avatar", ["initials": "AA", "initials small": "BB"]) {
            HStack { KozmosAvatar(imageURL: nil, fallbackText: "AA"); KozmosAvatar(imageURL: nil, fallbackText: "BB", size: .sm) }
        })
        all.append(draw("Progress", ["ring label": "11 Levels\nadded"]) {
            KozmosProgress(value: 0.64, shape: .circular, size: .lg) { Text("11 Levels\nadded") }
        })
        for level in KozmosHeadingLevel.allCases {
            all.append(draw("Heading", ["\(level.rawValue)": "Find your\ngate"]) { KozmosHeading("Find your\ngate", level: level) })
        }
        all.append(draw("Heading", ["display": "Find your\ngate"]) { KozmosHeading("Find your\ngate", size: .display) })
        for (piece, style) in [("2xl", KozmosTextStyle.title2), ("xl", .title3), ("base", .body), ("sm", .subheadline), ("xs", .caption)] {
            all.append(draw("Text", [piece: "Gate\ntwelve"]) { KozmosText("Gate\ntwelve", style: style) })
        }
        all.append(draw("Label", ["label": "Email\naddress"]) { KozmosLabel("Email\naddress") })
        all.append(draw("Card", ["title": "Lunch\nnearby", "description": "Three places\non Level 2"]) {
            KozmosCard { KozmosCardHeader { KozmosCardTitle("Lunch\nnearby"); KozmosCardDescription("Three places\non Level 2") } }
        })
        all.append(draw("Card", ["title medium": "Lunch\nnearby"]) {
            KozmosCard { KozmosCardHeader { KozmosCardTitle("Lunch\nnearby", size: .md) } }
        })
        all.append(draw("Card", ["title small": "Unit\ndetails"]) {
            KozmosCard { KozmosCardHeader(tone: .subtle) { KozmosCardTitle("Unit\ndetails") } }
        })
        all.append(draw("ActionCard", ["title": "2 results\nnearby"]) { KozmosActionCard(title: "2 results\nnearby") { EmptyView() } })
        return all
    }

    private static let options: [KozmosListboxOption] = [
        .init(value: "overview", label: "Overview", description: "Summary"),
        .init(value: "acme", label: "Acme", media: KozmosOptionMedia(initials: "AA"), trailing: "12"),
    ]

    private static func day(_ day: Int, _ hour: Int = 12, _ minute: Int = 0) -> Date {
        Calendar(identifier: .gregorian).date(from: DateComponents(year: 2026, month: 5, day: day, hour: hour, minute: minute))!
    }

    private static let us = Locale(identifier: "en_US")

    @MainActor static var forms: [Drawing] {
        var all: [Drawing] = []
        all.append(draw("FieldWrapper", ["label": "Name\nof it", "description": "As the sign\nsays it", "message": "Up to 40\ncharacters", "optional": "Not\nneeded"]) {
            KozmosFieldWrapper(label: "Name\nof it", description: "As the sign\nsays it", optionalText: "Not\nneeded", helperText: "Up to 40\ncharacters") { EmptyView() }
        })
        all.append(draw("FieldWrapper", ["count": "4/40"]) { KozmosInput(text: .constant("Cafe"), label: "Title", count: KozmosCharacterCount(limit: 40)) })
        all.append(draw("FieldWrapper", ["optional": "Copy\nit", "count": "28/512"]) {
            KozmosFieldWrapper(label: "Name", count: "28/512") { EmptyView() }.labelAction { Text("Copy\nit") }
        })
        all.append(draw("Input", ["value": "Cafe"]) { KozmosInput(text: .constant("Cafe"), label: "Name") })
        all.append(draw("Input", ["placeholder": "Enter email"]) { KozmosInput(text: .constant(""), label: "Email", placeholder: "Enter email") })
        all.append(draw("Input", ["mixed reset": "Reset to\nmany values"]) { KozmosInput(text: .constant("Cafe"), label: "Name", onResetMixed: {}, resetMixedLabel: "Reset to\nmany values") })
        all.append(draw("PasswordInput", ["value": "open sesame"]) { KozmosPasswordInput(text: .constant("open sesame"), label: "Password", defaultVisible: true) })
        all.append(draw("Textarea", ["value": "The lift is closed"]) { KozmosTextarea(text: .constant("The lift is closed"), label: "Message") })
        all.append(draw("NumberInput", ["value": "3", "unit": "m"]) { KozmosNumberInput(value: .constant(3), label: "Width", unit: "m") })
        all.append(draw("OTPInput", ["label": "Verification\ncode", "digit": "7", "message": "Enter the code\nwe sent"]) {
            KozmosOTPInput(length: 4, value: .constant("7"), label: "Verification\ncode", helperText: "Enter the code\nwe sent")
        })
        all.append(draw("Search", ["label": "Places\nto find", "value": "Cafe", "message": "Type a\nname"]) {
            KozmosSearch(text: .constant("Cafe"), label: "Places\nto find", errorMessage: "Type a\nname")
        })
        all.append(draw("SearchBar", ["value": "Cafe"]) { KozmosSearchBar(text: .constant("Cafe"), placeholder: "Where to?") })
        all.append(draw("Select", ["label": "Floor\nof it", "value": "Level 1"]) {
            KozmosSelect(value: "Level 1", placeholder: "Choose", label: "Floor\nof it") { KozmosSelectItem(value: "l1", label: "Level 1", selection: .constant("l1")) }
        })
        all.append(draw("Combobox", ["value": "Overview"]) { KozmosCombobox(value: .constant("overview"), inputValue: .constant("Overview"), options: options, label: "View") })
        all.append(draw("MultiSelect", ["chip": "Filters"]) {
            KozmosMultiSelect(selectedValues: .constant(["filters"]), options: [.init(value: "filters", label: "Filters")], label: "Tools")
        })
        all.append(draw("MultiSelect", ["placeholder": "Select options"]) { KozmosMultiSelect(options: options, label: "Tools", placeholder: "Select options") })
        all.append(draw("Listbox", ["option": "Overview", "option description": "Summary", "trailing": "12", "initials": "AA"]) {
            KozmosListbox(options: options, selectedValues: .constant(["overview"]))
        })
        all.append(draw("Checkbox", ["label": "Show\nlabels", "description": "Names every\nroom"]) {
            KozmosCheckbox(checked: .constant(true), label: "Show\nlabels", description: "Names every\nroom")
        })
        all.append(draw("Radio", ["label": "Step\nfree", "description": "Lifts\nand ramps"]) {
            KozmosRadioGroup { KozmosRadioGroupItem(value: "a", label: "Step\nfree", description: "Lifts\nand ramps", selection: .constant("a")) }
        })
        all.append(draw("Radio", ["tile description": "Roads\nand names"]) {
            KozmosRadioGroupItem(value: "a", label: "Streets", description: "Roads\nand names", variant: .tile, selection: .constant("a")) { Color.gray.frame(width: 96, height: 64) }
        })
        all.append(draw("Switch", ["label": "Airplane\nmode", "description": "Turns off\nevery radio", "state": "On"]) {
            KozmosSwitch(checked: .constant(true), label: "Airplane\nmode", description: "Turns off\nevery radio", showStateLabel: true)
        })
        all.append(draw("Slider", ["value": "50 of 100"]) { KozmosSlider(value: .constant(50), range: 0...100, showValue: true, label: "Volume", formatValue: { "\(Int($0)) of 100" }) })
        all.append(draw("ColorPicker", ["value": "#135BEC", "channel label": "Hue", "channel value": "220"]) { KozmosColorPicker(label: "Brand color", defaultOpen: true) })
        all.append(draw("DatePicker", ["value": "May 25, 2026"]) { KozmosDatePicker(selection: .constant(day(25)), label: "Visit date", locale: us) })
        // FieldWrapper's words, drawn by the parts that take them.
        all.append(draw("FieldWrapper", ["message": "Choose\nthe floor."]) {
            KozmosRadioGroup(errorMessage: "Choose\nthe floor.") { KozmosRadioGroupItem(value: "a", label: "Ground", selection: .constant("a")) }
        })
        all.append(draw("FieldWrapper", ["description": "One for\neach floor"]) { KozmosFileUpload(description: "One for\neach floor") })
        all.append(draw("FileUpload", ["limits": "PDF or PNG,\nup to 2 MB"]) { KozmosFileUpload(emptyDescription: "PDF or PNG,\nup to 2 MB") })
        all.append(draw("FileUpload", ["limits": "Max 2.0 MB"]) { KozmosFileUpload(maxSizeLabel: KozmosFileUpload.defaultMaxSizeLabel, maxSize: 2_097_152) })
        all.append(draw("FieldWrapper", ["description": "Used on\nbuttons"]) { KozmosColorPicker(description: "Used on\nbuttons") })
        all.append(draw("ColorPicker", ["value": "#135BEC"]) { KozmosColorPicker(value: .constant("#135BEC"), showPickerPanel: false) })
        all.append(draw("FieldWrapper", ["description": "Shut on\nMondays"]) { KozmosDatePicker(selection: .constant(day(25)), description: "Shut on\nMondays") })
        all.append(draw("FieldWrapper", ["description": "Shut\nat night"]) { KozmosTimePicker(selection: .constant(day(25)), description: "Shut\nat night") })
        all.append(draw("TimePicker", ["value": "9:30 AM"]) { KozmosTimePicker(selection: .constant(day(25, 9, 30)), label: "Opens at", locale: us) })
        all.append(draw("TimePicker", ["time": "9:00 AM"]) {
            // The list itself: a popover opens in a window of the system's.
            KozmosTimeList(options: [.init(minutes: 540, label: "9:00 AM")], selected: nil, name: "Opens at", choose: { _ in }, close: {})
        })
        all.append(draw("FieldWrapper", ["description": "Up to\na week"]) { KozmosDateRangePicker(value: .constant(KozmosDateRangeValue()), description: "Up to\na week") })
        all.append(draw("DateRangePicker", ["label": "Travel\nwindow", "date label": "The first day", "value": "May 21, 2026", "message": "Choose\ntwo dates"]) {
            KozmosDateRangePicker(startDate: .constant(day(21)), endDate: .constant(day(25)), label: "Travel\nwindow", startLabel: "The first day", helperText: "Choose\ntwo dates", locale: us)
        })
        all.append(draw("Calendar", ["month": "May 2026", "weekday": "Mon", "day": "15"]) { KozmosCalendar(selection: .constant(day(25)), locale: us, today: day(22)) })
        let plan = URL(fileURLWithPath: "/tmp/ground-floor.pdf")
        all.append(draw("FileUpload", ["action": "Tap to upload file", "file name": "ground-floor.pdf", "file size": "240 KB"]) {
            KozmosFileUpload(holding: [plan], sizes: [plan: 245_760], label: "Attachment")
        })
        all.append(draw("FileUpload", ["button": "Add\nlogo"]) { KozmosFileUpload(browseLabel: "Add\nlogo", variant: .button, label: "Logo") })
        all.append(draw("ChipInput", ["chip": "coffee", "message": "Press Enter\nto add one"]) {
            KozmosChipInput(values: .constant(["coffee"]), label: "Keywords", helperText: "Press Enter\nto add one")
        })
        all.append(draw("ChipInput", ["placeholder": "Add a keyword"]) { KozmosChipInput(values: .constant([]), label: "Keywords", placeholder: "Add a keyword") })
        return all
    }

    @MainActor static var content: [Drawing] {
        var all: [Drawing] = []
        all.append(draw("Alert", ["title": "Lift\nclosed", "description": "Until\nFriday"]) {
            KozmosAlert<AnyView>(variant: .info) { AnyView(KozmosAlertContent { KozmosAlertTitle("Lift\nclosed"); KozmosAlertDescription("Until\nFriday") }) }
        })
        all.append(draw("Notice", ["summary": "Answers\ncan be wrong", "detail": "Check\nthem", "more": "Show\nmore"]) {
            KozmosNotice("Answers\ncan be wrong", detail: "Check\nthem", defaultExpanded: true, expandLabel: "Show\nmore")
        })
        all.append(draw("EmptyState", ["title": "No results\nfound", "description": "Try another\nterm", "list item": "Check the\nlevel"]) {
            KozmosEmptyState(title: "No results\nfound", description: "Try another\nterm", list: ["Check the\nlevel"], listLabel: "What to try")
        })
        all.append(draw("EmptyState", ["progress label": "Import\nof it"]) {
            KozmosEmptyState(title: "Importing", progress: .init(value: 0.4, label: "Import\nof it", valueText: "2 of 5"))
        })
        all.append(draw("Accordion", ["title": "Where are\nthe lifts?", "answer": "By the north\nentrance"]) {
            KozmosAccordion {
                KozmosAccordionItem {
                    KozmosAccordionTrigger(value: "a", title: "Where are\nthe lifts?", selection: .constant("a"))
                    KozmosAccordionContent(value: "a", selection: .constant("a")) { Text("By the north\nentrance") }
                }
            }
        })
        all.append(draw("Accordion", ["boxed label": "Step\none", "boxed title": "Building\ndetails"]) {
            KozmosAccordion(variant: .boxed) {
                KozmosAccordionItem {
                    KozmosAccordionTrigger(value: "a", title: "Building\ndetails", selection: .constant(nil), label: "Step\none") { EmptyView() }
                }
            }
        })
        all.append(draw("Tabs", ["label": "Access"]) {
            KozmosTabs(selection: .constant("o")) {
                KozmosTabsList {
                    KozmosTabsTrigger(value: "o", title: "Overview", selection: .constant("o"))
                    KozmosTabsTrigger(value: "a", title: "Access", selection: .constant("o"))
                }
            }
        })
        all.append(draw("Breadcrumb", ["item": "All\nvenues"]) { KozmosBreadcrumb(items: ["All\nvenues", "Settings"]) { _ in } })
        all.append(draw("Pagination", ["page": "2"]) { KozmosPagination { KozmosPaginationLink(text: "1") {}; KozmosPaginationLink(text: "2", isActive: true) {} } })
        all.append(draw("NavigationItem", ["label": "All news", "count": "3"]) { KozmosNavigationItem(label: "All news") { EmptyView() } badge: { Text("3") } })
        all.append(draw("NavigationItem", ["rail label": "Accessible\nroutes"]) {
            KozmosNavigationItem(label: "Accessible\nroutes", placement: .rail, content: .iconLabel) { KozmosIcon("search-md", size: .lg) }
        })
        all.append(draw("BottomNavigation", ["label": "Find\nit"]) { KozmosBottomNavigation(selection: .constant(0), items: [("home-line", "Home"), ("search-md", "Find\nit")]) })
        all.append(draw("PageHeader", ["title": "Site\nsettings", "description": "Manage\nthe map"]) { KozmosPageHeader("Site\nsettings", description: "Manage\nthe map") })
        all.append(draw("PageHeader", ["title large": "Map\nContent"]) { KozmosPageHeader("Map\nContent", tone: .default, size: .lg) })
        all.append(draw("Stepper", ["number": "2", "current label": "Review\nroute", "label": "Go\nthere"]) { KozmosStepper(steps: ["Choose", "Review\nroute", "Go\nthere"], currentStep: 1) })
        all.append(draw("Timeline", ["time": "09:00\ntoday", "title": "Site\ncreated", "description": "Boston was\nadded"]) { timeline(.default) })
        all.append(draw("Timeline", ["compact title": "Site\ncreated", "compact description": "Boston was\nadded"]) { timeline(.compact) })
        all.append(draw("Table", ["cell": "Atrium\nCafé"]) { KozmosTable([Place(id: "a")]) { _ in KozmosTableRow { KozmosTableCell("Atrium\nCafé") } } })
        all.append(draw("Table", ["header": "Place\nname"]) {
            KozmosTable([Place(id: "a")]) { _ in KozmosTableRow { KozmosTableCell("Atrium") } } header: { KozmosTableRow { KozmosTableHeaderCell("Place\nname") } }
        })
        all.append(draw("DescriptionList", ["label": "Name\nof it", "value": "Bean\n& Leaf"]) { KozmosDescriptionList(layout: .stack) { KozmosDescriptionListItem(label: "Name\nof it", value: "Bean\n& Leaf") } })
        all.append(draw("List", ["row": "Atrium\nCafé", "title": "Draw\na room", "description": "Pan and\nzoom", "meta": "2 min\naway"]) {
            KozmosList { KozmosListItem("Atrium\nCafé"); KozmosListItem("Draw\na room", description: "Pan and\nzoom", meta: "2 min\naway") }
        })
        all.append(draw("List", ["running title": "Now\nrunning"]) { KozmosList { KozmosListItem("Now\nrunning").leading { KozmosListItemStatus(.running) } } })
        let nodes = [
            KozmosTreeNode(id: "poi", value: "Places\nto go", children: [KozmosTreeNode(id: "cafe", value: "Bean\n& Leaf", meta: "Not yet\npublished")], count: 2, isSection: true),
        ]
        all.append(draw("Tree", ["name": "Bean\n& Leaf", "meta": "Not yet\npublished", "section": "Places\nto go", "section count": "2"], height: 400) { KozmosTree(nodes: nodes, divided: true, metaPlacement: .below, expanded: []) })
        all.append(draw("SettingsRow", ["label": "Live\nlocation", "description": "Needs\na licence", "reason": "Not in\nyour plan"]) {
            KozmosSettingsRow("Live\nlocation", description: "Needs\na licence", disabled: true, disabledReason: "Not in\nyour plan") { KozmosSwitch(checked: .constant(false)) }
        })
        all.append(draw("CodeBlock", ["code": "one\ntwo"]) { KozmosCodeBlock("one\ntwo", label: "JSON") })
        all.append(draw("Dialog", ["title": "Delete this\nlevel?", "description": "Its places\ngo with it", "body": "It holds\n48 places"], height: 844) {
            KozmosDialog<EmptyView>(isPresented: .constant(true), title: "Delete this\nlevel?", description: "Its places\ngo with it", bodyText: "It holds\n48 places",
                primaryActionTitle: "Delete", secondaryActionTitle: "Cancel", onPrimaryAction: {}, onSecondaryAction: {})
        })
        all.append(draw("Drawer", ["title": "Venue\nlayers", "description": "Review\nthem", "body": "Nine layers\nare drawn"], height: 844) {
            KozmosDrawer(isPresented: .constant(true), side: .right, title: "Venue\nlayers", description: "Review\nthem", bodyText: "Nine layers\nare drawn")
        })
        all.append(draw("Popover", ["title": "When it\nis open", "description": "Monday\nto Friday"], height: 844) {
            // What it holds: the system opens it in a window of its own.
            KozmosPopover<EmptyView>(isPresented: .constant(true), title: "When it\nis open", description: "Monday\nto Friday").popoverBody
        })
        all.append(draw("Tooltip", ["label": "Add to library"], height: 844) {
            Text("Map").modifier(KozmosTooltip(text: "Add to library", side: .bottom, isAccessibilityHint: false, isPresented: true)).padding(.top, 240)
        })
        all.append(draw("TourStep", ["tour label": "How it is\norganised · 2 of 5", "title": "Open\na site", "body": "Each site\nis listed", "progress": "2 of 5", "instruction": "Open one,\nor select Next"], height: 844) {
            Color.clear.kozmosTourStep(open: true) {
                KozmosTourStep(title: "Open\na site", tourLabel: "How it is\norganised", step: 2, stepCount: 5, body: "Each site\nis listed", instruction: "Open one,\nor select Next", onBack: {}, onNext: {}, onClose: {})
            }
        })
        all.append(draw("Toast", ["title": "Location\nsaved", "description": "Find it in\nyour places", "action": "Undo\nthat"], height: 844) {
            KozmosToast(isPresented: .constant(true), title: "Location\nsaved", description: "Find it in\nyour places", actionTitle: "Undo\nthat", autoDismissAfter: nil, onAction: {})
        })
        return all
    }

    private struct Place: Identifiable { let id: String }

    @MainActor private static func timeline(_ density: KozmosTimelineDensity) -> some View {
        KozmosTimeline(density: density) {
            KozmosTimelineItem(isLast: true) { KozmosTimelineTime("09:00\ntoday"); KozmosTimelineTitle("Site\ncreated"); KozmosTimelineDescription("Boston was\nadded") }
        }
    }

    private static func poi(_ name: String = "Harbour\nCoffee", floor: String = "Level 1", open: Bool = false, description: String? = nil, media: [KozmosPOIMediaPresentation] = [],
                            services: [KozmosPOIServicePresentation]? = nil, actions: [KozmosPOIAction] = []) -> KozmosPOIPresentation {
        .init(id: "coffee", name: name, categoryLabel: "Food & drink", floorId: "1", floorLabel: floor, buildingLabel: "Main Mall", logo: nil, media: media,
              availability: open ? .open : nil, availabilityLabel: open ? "Open\nuntil 21:00" : nil, description: description, services: services, actions: actions)
    }

    private static func estimate(_ parts: [KozmosTravelEstimatePartPresentation]? = nil) -> KozmosTravelEstimatePresentation {
        .init(durationSeconds: 180, durationLabel: "3 min", distanceMetres: 210, distanceLabel: "210 m", band: nil, breakdown: parts)
    }

    private static let floors: [KozmosFloorPresentation] = [
        .init(id: "2", label: "Level 2", shortLabel: "2", resultCount: 14), .init(id: "1", label: "Level 1", shortLabel: "1"),
    ]

    @MainActor private static func details(_ poi: KozmosPOIPresentation, states: [KozmosPOIAction: KozmosPOIActionState] = [:], _ details: KozmosPOIDetailsPresentation = .init()) -> some View {
        KozmosPOIDetailPanel(poi: poi, actionLabels: [.navigate: "Go\nthere", .share: "Share\nit"], onAction: { _, _ in }, actionStates: states, presentation: .inline, details: details,
                             onSupplementaryAction: { _, _ in }, readMoreLabel: "Read\nmore", onHostAction: { _, _ in })
    }

    @MainActor static var places: [Drawing] {
        var all: [Drawing] = []
        all.append(draw("CategoryTile", ["label": "Food\nand drink", "count": "12"]) {
            KozmosCategoryTile(category: .init(id: "a", label: "Food\nand drink", iconName: nil, selected: false, disabled: false, resultCount: 12), onSelect: { _ in }) { KozmosIcon("bus") }.frame(width: 100)
        })
        all.append(draw("CategoryField", ["label": "Food & drink", "count": "12"]) { KozmosCategoryField(label: "Food & drink", count: 12, onClear: {}) { EmptyView() } })
        all.append(draw("ClientAppBanner", ["initial": "N", "eyebrow": "Get\nthe app", "name": "Northfield\nAirport", "description": "Live gate\nchanges"]) {
            KozmosClientAppBanner(appName: "Northfield\nAirport", actionLabel: "Open", promotionText: "Get\nthe app", description: "Live gate\nchanges", onAction: {}, onDismiss: {})
        })
        all.append(draw("FloorSelector", ["level": "1", "count": "14"]) { KozmosFloorSelector(floors: floors, selectedFloor: .constant("1"), showResultCounts: true) })
        all.append(draw("FloorSelector", ["stepper level": "1"]) { KozmosFloorSelector(floors: floors, selectedFloor: .constant("1"), variant: .compactStepper) })
        all.append(draw("FloorSelector", ["marker": "1"]) { KozmosFloorSelector(floors: floors, selectedFloor: .constant("1"), variant: .collapsible) })
        all.append(draw("FloorSelector", ["list level": "2"]) {
            KozmosFloorSelector(floors: floors, selectedFloor: .constant("1"), variant: .collapsible, expanded: true).frame(maxWidth: .infinity, maxHeight: .infinity)
        })
        all.append(draw("LanguageSwitcher", ["language": "English", "message": "It could not\nbe changed"]) {
            KozmosLanguageSwitcher(languages: [.init(id: "en", label: "English"), .init(id: "tr", label: "Türkçe")], selectedLocale: "en", onLocaleRequest: { _ in }, error: "It could not\nbe changed", onRetry: {})
        })
        all.append(draw("LocationPin", ["number": "7", "name": "Harbour Coffee"]) { KozmosLocationPin(label: "7", number: 7, externalLabel: "Harbour Coffee", onSelect: {}).padding(40) })
        all.append(draw("MapAttribution", ["credit": "© Pointr 2026", "linked credit": "© OpenStreetMap"]) {
            KozmosMapAttribution(credits: [.init(id: "p", label: "© Pointr 2026"), .init(id: "o", label: "© OpenStreetMap", href: "https://www.openstreetmap.org/copyright")], showCredits: true)
        })
        all.append(draw("MapControlButton", ["label": "Find me"]) { KozmosMapControlButton(label: "Find me", presentation: .labelled, action: {}) { EmptyView() } })
        all.append(draw("MapInfoPanel", ["title": "About\nthis map", "introduction": "Explore\nthe venue", "heading": "Whose\nit is", "question": "Which one\nis step-free?", "answer": "The north\nentrance",
                                         "credit": "Indoor\nmap data", "link": "Contact\nsupport", "version": "App\nversion: 10.22.0"]) {
            KozmosMapInfoPanel(content: .init(title: "About\nthis map", introduction: "Explore\nthe venue", faqs: [.init(id: "a", question: "Which one\nis step-free?", answer: "The north\nentrance")],
                credits: [.init(id: "o", label: "Indoor\nmap data")], links: [.init(id: "s", label: "Contact\nsupport", href: "mailto:support@example.com")], versions: [.init(id: "v", label: "App\nversion", value: "10.22.0")]),
                copyrightLabel: "Whose\nit is", minimumHeight: 900, expandedFAQ: .constant("a"), onClose: {})
        })
        all.append(draw("MapStatusPill", ["words": "Phone Pod\nmight be busy"]) { KozmosMapStatusPill("Phone Pod\nmight be busy", tone: .info) })
        all.append(draw("MetaStrip", ["label": "How\nfar", "value": "210 m\naway"]) { KozmosMetaStrip("About", items: [.init(label: "How\nfar", value: "210 m\naway", showLabel: true)]) })
        all.append(draw("POICard", ["title": "Harbour\nCoffee", "location": "Level 1\nMain Mall", "description": "Coffee\nand pastries"]) {
            KozmosPOICard(title: "Harbour\nCoffee", category: "Level 1\nMain Mall", descriptionContent: { Text("Coffee\nand pastries") })
        })
        all.append(draw("POIMediaGallery", ["counter": "Image 1 of 1", "unavailable": "It cannot\nbe shown"]) {
            KozmosPOIMediaGallery(media: [.init(id: "1", src: "file:///missing.png", alt: "A")], label: "Photos", positionLabel: { "Image \($0) of \($1)" }, unavailableLabel: "It cannot\nbe shown")
        })
        func result(_ poi: KozmosPOIPresentation, _ result: KozmosPOIResultPresentation, numbered: Bool = false) -> some View {
            KozmosPOIResultCard(poi: poi, result: result, numbered: numbered, onSelect: { _ in })
        }
        all.append(draw("POIResultCard", ["name": "Harbour\nCoffee", "category": "Food & drink", "description": "The quietest\nof the three", "travel time": "3 min", "status": "Open\nuntil 21:00", "tab": "4", "location": "Level 1 · Main Mall"]) {
            result(poi(open: true), .init(poiId: "coffee", resultIndex: 4, travelEstimate: estimate(), summary: "The quietest\nof the three"), numbered: true)
        })
        all.append(draw("POIResultCard", ["reason": "Closed\nuntil March"]) { result(poi(), .init(poiId: "coffee", resultIndex: 1, available: false, unavailableReason: "Closed\nuntil March")) })
        all.append(draw("POIResultCard", ["service": "Vegan options"]) { result(poi(services: [.init(id: "a", label: "Vegan options", kind: .dietary)]), .init(poiId: "coffee", resultIndex: 1)) })
        all.append(draw("POIResultGroup", ["show more": "Show\n2 more"]) {
            KozmosPOIResultGroup(items: (1...3).map { index in
                .init(poi: .init(id: "\(index)", name: "Place \(index)", categoryLabel: "Shops", floorId: "1", floorLabel: "Level 1", buildingLabel: "Mall", media: [], actions: []), result: .init(poiId: "\(index)", resultIndex: index))
            }, label: "3 results", showMoreLabel: { "Show\n\($0) more" }, onSelect: { _ in })
        })
        all.append(draw("SaveLocationCard", ["title": "Mark\nmy car", "detail": "Level 2,\nRow C"]) { KozmosSaveLocationCard(title: "Mark\nmy car", description: "Level 2,\nRow C", isSaved: true, onSaveToggle: {}) })
        all.append(draw("POIDetailPanel", ["name": "Harbour\nCoffee", "location": "Level one,\nWest · Main Mall", "status": "Open\nuntil 21:00", "main action": "Go\nthere", "main action detail": "3 min · 210 m", "action": "Share\nit",
                                           "message": "No route\nfrom here", "description": "Family-run\nsince 1998", "read more": "Read\nmore", "heading": "Getting\nthere", "chip": "Step\nfree", "fact value": "Busy\nnow",
                                           "fact detail": "32\nreviews", "price": "$$$$", "hours": "See the\ndoor"]) {
            details(poi(floor: "Level one,\nWest", open: true, actions: [.navigate, .share]), states: [.navigate: .init(message: "No route\nfrom here", messageTone: .error)], .init(
                summary: [.init(id: "r", kind: .rating, label: "Rating", value: "4.7 / 5", detail: "32\nreviews"), .init(id: "p", kind: .price, label: "Price", value: "Moderate", priceLevel: 3),
                          .init(id: "c", kind: .crowd, label: "Crowd", value: "Busy\nnow", tone: .danger)],
                groups: [.init(id: "access", heading: "Getting\nthere", items: [.init(id: "lift", label: "Step\nfree", iconName: "accessibility")])],
                travelEstimate: estimate(), openingHours: .init(label: "Opening hours", summary: "See the\ndoor", rows: [], note: nil),
                description: .init(preview: "Family-run\nsince 1998", full: "Family-run since 1998, on the quay.")))
        })
        return all
    }

    private static func route(_ warning: String? = nil, id: String = "q") -> KozmosRouteOptionPresentation {
        .init(id: id, label: "Quiet route", durationSeconds: 660, durationLabel: "11 min", distanceMetres: 640, distanceLabel: "640 m", preference: .custom, selected: true, available: true, warning: warning)
    }

    @MainActor private static func location(_ location: KozmosListboxOption? = nil, query: String = "", status: KozmosRouteLocationStatus = .idle, statusText: String? = nil) -> some View {
        KozmosRouteLocationField(label: "Start\nfrom", location: location, query: query, options: [], status: status, statusText: statusText, onQueryChange: { _ in }, onSelect: { _ in }, onClear: {}, onChooseMap: nil)
    }

    @MainActor static var routes: [Drawing] {
        var all: [Drawing] = []
        all.append(draw("ArrivalPanel", ["title": "You've\narrived", "destination": "Gate\ntwelve", "location": "Terminal 2,\nLevel 1", "message": "Boarding\nstarts at 14:20", "fact label": "Journey\ntime", "fact value": "6 min\nor so"]) {
            KozmosArrivalPanel(destination: "Gate\ntwelve", locationText: "Terminal 2,\nLevel 1", title: "You've\narrived", message: "Boarding\nstarts at 14:20", actualDurationText: "6 min\nor so", durationLabel: "Journey\ntime") {}
        })
        all.append(draw("DirectionStep", ["instruction": "Take\nthe lift", "distance": "40 m\nahead"]) { KozmosDirectionStep(type: .liftUp, instruction: "Take\nthe lift", distance: "40 m\nahead") })
        all.append(draw("DirectionStep", ["secondary words": "then keep\nright"]) {
            KozmosDirectionStep(type: .left, instruction: [KozmosInstructionPart(text: "Turn left "), KozmosInstructionPart(text: "then keep\nright", role: .secondary)])
        })
        all.append(draw("FeedbackCard", ["title": "Rate your\nexperience", "question": "How was\nit?"]) { KozmosFeedbackCard(title: "Rate your\nexperience", description: "How was\nit?") })
        all.append(draw("Itinerary", ["caption": "Start\nfrom", "origin": "Main\nentrance", "destination": "Gate\ntwelve", "step": "Go\nstraight", "current step": "Take\nthe lift", "distance": "40 m\nahead"]) {
            KozmosItinerary(origin: "Main\nentrance", steps: [KozmosItineraryStep(id: "1", instruction: "Go\nstraight", type: .straight, distance: "40 m\nahead"),
                KozmosItineraryStep(id: "2", instruction: "Take\nthe lift", type: .liftUp, isCurrent: true)], destination: "Gate\ntwelve", originLabel: "Start\nfrom")
        })
        all.append(draw("ManoeuvreCard", ["instruction": "Turn right\nat the lifts", "detail": "40 m\non Level 1"]) {
            KozmosManoeuvreCard(type: .right, instruction: "Turn right\nat the lifts", detail: "40 m\non Level 1", isExpanded: false, onToggle: {}) { EmptyView() }
        })
        all.append(draw("ManoeuvreCard", ["compact instruction": "Turn right\nat the lifts", "compact detail": "40 m\non Level 1"]) {
            KozmosManoeuvreCard(type: .right, instruction: "Turn right\nat the lifts", detail: "40 m\non Level 1", isExpanded: false, onToggle: {}) { EmptyView() }.frame(width: 336)
        })
        all.append(draw("RouteLocationField", ["label": "Start\nfrom", "place": "Gate\ntwelve", "place description": "Terminal 2,\nLevel 1"]) {
            location(.init(value: "gate", label: "Gate\ntwelve", description: "Terminal 2,\nLevel 1"))
        })
        all.append(draw("RouteLocationField", ["label": "Start\nfrom", "query": "gate", "message": "They are\nunavailable"]) { location(query: "gate", status: .error, statusText: "They are\nunavailable") })
        // The list its search opens, which the Combobox hands to this Listbox.
        all.append(draw("RouteLocationField", ["option": "Gate 12", "option description": "Terminal 2", "action": "Choose on\nthe map"]) {
            KozmosListbox(options: [.init(value: "gate", label: "Gate 12", description: "Terminal 2")], selectedValues: .constant([]),
                          actions: [.init(id: "map", label: "Choose on\nthe map") {}])
        })
        all.append(draw("RouteOptionCard", ["label": "Quiet route", "duration": "11 min", "distance": "640 m", "warning": "The lift\nis closed"]) { KozmosRouteOptionCard(option: route("The lift\nis closed")) { _ in } })
        all.append(draw("RoutePreviewPanel", ["caption": "Going\nto", "destination": "Gate 12", "options count": "2 routes\nfound", "alert": "The lift\nis closed"]) {
            KozmosRoutePreviewPanel(destinationName: "Gate 12", options: [route(), route(id: "s")], status: .ready, backLabel: "Back", continueLabel: "Start", destinationLabel: "Going\nto", optionsCountLabel: "2 routes\nfound",
                onOptionSelect: { _ in }, onBack: {}, onContinue: { _ in }, statusContent: { EmptyView() }, alert: { Text("The lift\nis closed") })
        })
        all.append(draw("RoutePreviewPanel", ["status": "Finding\na route"]) {
            KozmosRoutePreviewPanel(destinationName: "Gate 12", options: [], status: .calculating, backLabel: "Back", continueLabel: "Start", onOptionSelect: { _ in }, onBack: {}, onContinue: { _ in }, statusContent: { Text("Finding\na route") })
        })
        all.append(draw("RouteSetupPanel", ["title": "Set up\na route", "description": "Choose where\nyou start"]) { KozmosRouteSetupPanel(ready: true, title: "Set up\na route", description: "Choose where\nyou start", onContinue: {}, onClose: {}) { EmptyView() } })
        all.append(draw("RouteSummary", ["time": "6 min\nor so", "distance": "420 m\naway", "start": "Start\nnow"]) { KozmosRouteSummary(etaText: "6 min\nor so", distanceText: "420 m\naway", state: .preview, onEndRoute: {}, onStartNavigation: {}, startNavigationLabel: "Start\nnow") })
        all.append(draw("RouteSummary", ["destination": "Gate\ntwelve", "location": "Terminal 2,\nLevel 1", "destination status": "Free\nnow", "duration": "6 min\nor so", "distance and arrival": "420 m\naway"]) {
            KozmosRouteSummary(destination: "Gate\ntwelve", locationText: "Terminal 2,\nLevel 1", destinationStatus: .init(state: .available, label: "Free\nnow"), durationText: "6 min\nor so", distanceText: "420 m\naway", onEndRoute: {}, progress: { EmptyView() })
        })
        all.append(draw("RoutingInputGroup", ["point": "Main entrance"]) {
            KozmosRoutingInputGroup(points: [KozmosRoutePoint(id: "a", value: "Main entrance"), KozmosRoutePoint(id: "b", value: "Gate 12")], onPointChange: { _, _ in }, onSwap: {})
        })
        all.append(draw("WayfindingCard", ["title": "Plan\na route", "place": "Main entrance"]) {
            KozmosWayfindingCard(title: "Plan\na route", onClose: {}) { KozmosWayfindingInputRow(originValue: .constant("Main entrance"), destinationValue: .constant("Gate 12"), onSwap: {}) }
        })
        all.append(draw("AICompanionPanel", ["title": "Harbour guide"], height: 600) { KozmosAICompanionPanel(title: "Harbour guide", onClose: {}) { EmptyView() } })
        all.append(draw("AIInputBar", ["words": "Where is it?"]) { KozmosAIInputBar(text: .constant("Where is it?"), onSubmit: { _ in }) })
        all.append(draw("AIMessage", ["words": "Boots is\non Level 1"]) { KozmosAIMessage("Boots is\non Level 1") })
        all.append(draw("UserMessage", ["words": "Where is\nit?"]) { KozmosUserMessage("Where is\nit?") })
        return all
    }
}
#endif
