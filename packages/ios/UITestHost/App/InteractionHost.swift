import Accessibility
import SwiftUI
import UIKit.UIGestureRecognizerSubclass
import Kozmos
import GameController
import ObjectiveC

/// Offline fixtures exercise the public component API. No SDK, credentials or
/// private accessibility switch is needed: XCTest launches this real app.
@main
struct InteractionHost: App {
    private let scenario = ProcessInfo.processInfo.arguments.dropFirst().first ?? "traits"

    var body: some Scene {
        WindowGroup {
            if scenario == "wayfinding" {
                WayfindingFixture()
            } else if WholeScreenFixture.scenarios.contains(where: scenario.hasPrefix) {
                WholeScreenFixture(scenario: scenario)
            } else {
                InteractionFixture()
            }
        }
    }
}

/// The living example as an app runs it, whole screen: from a place, or from
/// "-asks", "-ends" or "-route"; "-dot" with the visitor's position known,
/// "-info" with the map's information open.
private struct WayfindingFixture: View {
    private func asks(_ option: String) -> Bool { ProcessInfo.processInfo.arguments.contains(option) }

    var body: some View {
        var start = Wayfinding.Now(page: .place, to: "dining", level: 1)
        if asks("-asks") { start = .init(page: .ends, to: "dining", editing: "from", level: 1) }
        if asks("-ends") { start = .init(page: .ends, from: "door-1", to: "dining", level: 1) }
        if asks("-route") { start = .init(page: .route, from: asks("-dot") ? nil : "door-1", to: "dining") }
        return KozmosThemeProvider { Wayfinding(blueDot: asks("-dot"), start: start, informed: asks("-info")) }
            .environment(\.layoutDirection, asks("-rtl") ? .rightToLeft : .leftToRight)
            .preferredColorScheme(asks("-dark") ? .dark : .light)
    }
}

/// Parts that reach the screen's edges: the fixture is the whole screen, with
/// what it was told small at its foot. "-dark" and "-rtl" after any of them.
private struct WholeScreenFixture: View {
    static let scenarios = ["map-header-scrim", "scanner-viewfinder", "camera-viewfinder"]
    let scenario: String
    @State private var events: [String] = []

    private func asks(_ option: String) -> Bool { ProcessInfo.processInfo.arguments.contains(option) }

    var body: some View {
        fixture
            .overlay(alignment: .bottom) {
                Text(events.isEmpty ? "none" : events.joined(separator: "|"))
                    .font(.system(size: 4)).lineLimit(1).allowsHitTesting(false)
                    .accessibilityIdentifier("received-events")
            }
            .environment(\.layoutDirection, asks("-rtl") ? .rightToLeft : .leftToRight)
            .preferredColorScheme(asks("-dark") ? .dark : .light)
    }

    @ViewBuilder private var fixture: some View {
        if scenario.hasPrefix("map-header-scrim") {
            MapHeaderScrimFixture(scenario: scenario) { events.append($0) }
        } else {
            ViewfinderFixture(scenario: scenario) { events.append($0) }
        }
    }
}

/// A header's words on a map that runs to the screen's edge: over the scrim,
/// bare or in a map shell, and "-bare" over none. The map is rooms with edges,
/// each a button, so a picture shows the blur and a tap what is under it.
private struct MapHeaderScrimFixture: View {
    let scenario: String
    let record: (String) -> Void

    private func room(_ row: Int, _ column: Int) -> some View {
        let marked = row % 3 == 1 && column == 1
        return Button { record("room \(row)-\(column)") } label: {
            (marked ? KozmosColors.semanticsEmotionThemedSurface : KozmosColors.primitivesColorsBackground0)
                .border(KozmosColors.primitivesColorsForeground400, width: 2)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityIdentifier("room-\(row)-\(column)")
    }

    private var map: some View {
        ZStack {
            VStack(spacing: 0) {
                ForEach(0..<12, id: \.self) { row in
                    HStack(spacing: 0) { ForEach(0..<4, id: \.self) { room(row, $0) } }
                }
            }
            .ignoresSafeArea()
            if scenario != "map-header-scrim-bare" { KozmosMapHeaderScrim() }
        }
    }

    private var header: some View {
        HStack {
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                KozmosText("North building · Level 1", style: .subheadline)
                KozmosHeading("Installation", level: .h3, rank: .h2)
            }
            .accessibilityElement(children: .combine)
            .accessibilityIdentifier("scrim-words")
            Spacer()
            KozmosMapControlButton(label: "Settings", action: { record("settings") }) { KozmosIcon("settings-01", size: .lg) }
        }
    }

    var body: some View {
        KozmosThemeProvider(initialConfig: KozmosDesignConfig(reduceTransparency: scenario == "map-header-scrim-plain")) {
            if scenario == "map-header-scrim-shell" {
                KozmosAdaptiveMapShell(map: { map }, mapStatusContent: { EmptyView() }, controls: { EmptyView() },
                                       topBar: { header }, panel: { EmptyView() })
            } else {
                ZStack(alignment: .top) {
                    map
                    header.padding(KozmosDimensions.primitivesLayoutSpacing200)
                }
            }
        }
    }
}

/// A viewfinder over a wall, a stand-in for the camera's picture: "-white" a
/// white one, "-low" in a box 300 tall. The scanner's action finds a code, and
/// the camera is busy from its shutter's first press.
private struct ViewfinderFixture: View {
    let scenario: String
    let record: (String) -> Void
    @State private var detected = false
    @State private var busy = false

    private var wall: some View {
        let white = scenario.hasSuffix("-white")
        return ZStack {
            Color(white: white ? 1 : 0.35)
            Rectangle().fill(Color(white: white ? 0.9 : 0.25)).frame(width: 3)
            RoundedRectangle(cornerRadius: 16).fill(Color(white: 0.85)).frame(width: 110, height: 110)
        }
    }

    private var scanner: some View {
        KozmosScannerViewfinder(
            title: "Scan a code", closeLabel: "Close the scanner", frameLabel: "Hold the code inside the square",
            hint: detected ? "Code found." : "Point the camera at the code on the wall.", detected: detected,
            onClose: { record("close") }
        ) {
            wall
        } action: {
            KozmosButton(detected ? "Scan another" : "Enter a code instead", variant: .link) {
                record("action")
                detected.toggle()
            }
        }
    }

    private var camera: some View {
        KozmosCameraViewfinder(
            title: "Photo of the beacon", closeLabel: "Close the camera without a photo", frameLabel: "Keep the beacon inside the square",
            hint: "Frame the beacon with its label in view.", shutterLabel: busy ? "Taking the photo" : "Take the photo", busy: busy,
            onShutter: {
                record("shutter")
                busy = true
            },
            onClose: { record("close") }
        ) {
            wall
        }
    }

    var body: some View {
        if scenario.hasPrefix("camera") {
            camera
        } else if scenario.hasSuffix("-low") {
            scanner.frame(height: 300)
        } else {
            scanner
        }
    }
}

private struct InteractionFixture: View {
    private let scenario = ProcessInfo.processInfo.arguments.dropFirst().first ?? "traits"
    @State private var events: [String] = []
    @State private var selected = false
    @State private var category = "all"
    @State private var openNow = true
    @State private var galleryIndex = 1
    @State private var replaced = false
    @State private var controlAccessibilityReport = "not inspected"
    /// "chip-remove-targets": each chip's laid-out height, by its words.
    @State private var chipHeights: [String: CGFloat] = [:]
    @State private var fieldAccessibilityReport = "not inspected"
    @State private var manoeuvreExpanded = true
    @State private var groupedSelection: String?
    @State private var locationQuery = "Lobby"
    @State private var routeLocation: KozmosListboxOption?
    @State private var routeLocationEditing = false
    @State private var pickerExpanded = true
    // The plain-button target scenarios: what each control holds.
    @State private var multiSelection = ["lift"]
    @State private var multiQuery = ""
    @State private var segment = 0
    @State private var listSelection: [String] = []
    @State private var bottomSelection = 0
    @State private var radioChoice = "lift"
    @State private var checkboxOn = false
    /// "notice-targets": whether the notice's detail is open.
    @State private var noticeOpen = false
    @State private var bareCheckboxOn = false
    @State private var switchOn = false
    @State private var bareSwitchOn = false
    @State private var accordionOpen: String?
    @State private var shownFloor = "1"
    @State private var thumbs = 0
    @State private var treeChecked: Set<String> = ["initech"]
    @State private var colour = "#135BEC"
    @State private var multiLocked = false
    /// A field that starts disabled or read-only becomes usable on "Make usable".
    @State private var fieldUsable = false
    /// The OTP scenarios' code and cell count, the host's to hold: "otp-prefilled"
    /// starts with a full code, "otp-read-only" and "otp-disabled" with a partial
    /// one, "otp-length" with seven cells.
    @State private var otpCode = ["otp-prefilled": "123456", "otp-read-only": "123", "otp-disabled": "123"][
        ProcessInfo.processInfo.arguments.dropFirst().first ?? ""] ?? ""
    @State private var otpLength = ProcessInfo.processInfo.arguments.dropFirst().first == "otp-length" ? 7 : 6
    @State private var otpSubmitted: [String] = []
    /// The assistant's input bar scenarios' words, the host's to hold and clear.
    @State private var assistantQuestion = ""
    /// The Select scenario's chosen option.
    @State private var selectCategory = "gates"
    // Decision 132's field ends: Search's clear, NumberInput's unit, Slider's readout.
    @State private var searchQuery = "Gate 12"
    @State private var widthMetres: Double? = 15
    @State private var floorPlanOpacity = 0.6
    @State private var feedbackWords = "The lift was out"
    @State private var hintedOpacity = 0.8
    /// Whether the app shows the tooltip scenario's bubble.
    @State private var tooltipShown = false

    private let cafe = KozmosPOIPresentation(id: "cafe", name: "Harbour Coffee", floorLabel: "Level 2")
    private let gate = KozmosPOIPresentation(id: "gate/12", name: "Gate 12", floorLabel: "Level 1")
    private let go = KozmosPOIResultActionPresentation(action: .navigate, label: "Go", primary: true)
    private let bakery = KozmosPOIPresentation(id: "bakery", name: "Boulangerie Paul", floorLabel: "Level 1")
    /// An instruction with a part in another language than the interface's.
    private let platformInstruction = [KozmosInstructionPart(text: "Take the lift to "),
                                       KozmosInstructionPart(text: "Gleis 3", lang: "de")]

    private var photos: [KozmosPOIMediaPresentation] {
        // HTTP is rejected by the component's URL policy; these never need a network.
        (1...(replaced ? 2 : 3)).map {
            .init(id: "\(replaced ? "replacement" : "photo")-\($0)", src: "http://example.com/\($0).jpg", alt: "Photo \($0)")
        }
    }

    private func items(_ actions: [KozmosPOIResultActionPresentation], unavailable: Bool = false) -> [KozmosPOIResultListItem] {
        [
            .init(poi: cafe, result: .init(poiId: "cafe", resultIndex: 0, actions: actions)),
            .init(poi: gate, result: .init(poiId: "gate/12", resultIndex: 1,
                                         available: unavailable ? false : nil,
                                         unavailableReason: unavailable ? "Closed until 06:00" : nil,
                                         actions: actions))
        ]
    }

    private func action(_ action: KozmosPOIResultAction, _ id: String) { events.append("\(action.rawValue) \(id)") }
    private func select(_ id: String) { events.append("select \(id)"); hold() }

    /// Keeps the app busy for a second in its answer to a selection, when the
    /// test asks for it.
    private func hold() {
        if ProcessInfo.processInfo.arguments.contains("busy") { Thread.sleep(forTimeInterval: 1) }
    }

    // XCUI's `exists` also includes visually present but accessibility-hidden
    // views. Read the public UIKit accessibility tree while XCUI activates it;
    // the test checks the same labels before hiding, while hidden, and restored.
    private func accessibleLabels() -> [String] {
        accessibleNodes().compactMap(\.accessibilityLabel)
    }

    /// What VoiceOver is given for each element it can land on whose hint
    /// begins with `words`: `name=hint`, sorted, `|` between.
    /// A field with no name of its own is named by its placeholder, as
    /// VoiceOver names it.
    private func fieldHints(beginningWith words: String) -> String {
        accessibleNodes(unlabelled: true).filter { $0.isAccessibilityElement && ($0.accessibilityHint ?? "").hasPrefix(words) }
            .map { "\($0.accessibilityLabel ?? ($0 as? UITextField)?.placeholder ?? "")=\($0.accessibilityHint ?? "")" }
            .sorted().joined(separator: "|")
    }

    /// What VoiceOver is given for each element it can land on named one of
    /// `names`: `name=hint`, sorted, `|` between. XCUI reads no hints. A
    /// part's drawn label is an element of its own, with no hint.
    private func fieldHints(named names: [String]) -> String {
        accessibleNodes().filter { $0.isAccessibilityElement && names.contains($0.accessibilityLabel ?? "") }
            .map { "\($0.accessibilityLabel ?? "")=\($0.accessibilityHint ?? "no hint")" }
            .sorted().joined(separator: "|")
    }

    /// What VoiceOver is given for each element it can land on named one of
    /// `names`: `name=hint=what it always says`, sorted, `|` between. A
    /// part's drawn label is an element of its own, with neither.
    private func fieldsSaid(named names: [String]) -> String {
        accessibleNodes().filter { $0.isAccessibilityElement && names.contains($0.accessibilityLabel ?? "") }
            .map { "\($0.accessibilityLabel ?? "")=\($0.accessibilityHint ?? "")=\(alwaysSaid($0).joined(separator: ", "))" }
            .sorted().joined(separator: "|")
    }

    /// What VoiceOver says of `node` after its name and value whatever the
    /// reader's "Speak Hints" setting: its custom content at high importance,
    /// `key: words`. SwiftUI's elements give it as iOS 17's block, UIKit's as
    /// the property.
    private func alwaysSaid(_ node: NSObject) -> [String] {
        var content = (node as? AXCustomContentProvider)?.accessibilityCustomContent ?? []
        if content.isEmpty, node.responds(to: NSSelectorFromString("accessibilityCustomContent")) {
            content = node.value(forKey: "accessibilityCustomContent") as? [AXCustomContent] ?? []
        }
        if content.isEmpty, node.responds(to: NSSelectorFromString("accessibilityCustomContentBlock")),
           let block = node.value(forKey: "accessibilityCustomContentBlock") {
            typealias Block = @convention(block) () -> NSArray?
            content = unsafeBitCast(block as AnyObject, to: Block.self)() as? [AXCustomContent] ?? []
        }
        return content.filter { $0.importance == .high }.map { "\($0.label): \($0.value)" }
    }

    /// What VoiceOver can land on that is named `name`, each by its value:
    /// a field says what it holds, a caption nothing.
    private func accessibleValues(named name: String) -> [String] {
        accessibleNodes().filter { $0.isAccessibilityElement && $0.accessibilityLabel == name }
            .map { $0.accessibilityValue ?? "" }
    }

    /// Words longer than a Textarea's box.
    static let longLog: String = Array(repeating: "The lift on level 2 is out of order.", count: 12)
        .joined(separator: " ")

    private let floorLevels = [(id: "2", label: "Second floor"), (id: "1", label: "First floor"), (id: "G", label: "Ground floor")]

    /// What VoiceOver is given for the floor switcher's levels, its tile and
    /// the Zoom in button, once its column has opened: each element's name
    /// and hint. The column is drawn after the switcher reports it open, so
    /// this waits, 50ms at a time, for its levels to be in the tree. XCUI
    /// reads no hints, and no walk in a test process reaches the column's
    /// levels, which sit in a scroll view; this app's walk does, while XCUI
    /// drives it.
    private func reportFloorHints(waits: Int) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) {
            let names = floorLevels.map(\.label) + ["Zoom in"]
            let found = accessibleNodes().filter { $0.isAccessibilityElement && names.contains($0.accessibilityLabel ?? "") }
            let drawn = found.contains { $0.accessibilityLabel == floorLevels[0].label }
            guard drawn || waits == 0 else { return reportFloorHints(waits: waits - 1) }
            controlAccessibilityReport = found.map { "\($0.accessibilityLabel ?? "")=\($0.accessibilityHint ?? "no hint")" }
                .sorted().joined(separator: "|")
        }
    }

    /// What VoiceOver is given for the external menu fixture's items once
    /// the system menu is open (decision 152): each item's name, its hint and
    /// whether the row shows an image, read every 100ms while the fixture is
    /// up. XCUI reads no hints; the menu is UIKit's, drawn from what SwiftUI
    /// gave it, so this reads the open menu itself, not Kozmos's rows. While
    /// the menu opens, UIKit holds a second copy of each row for a moment,
    /// so each change is reported, and the poll stops once each item is
    /// there once, after 30 seconds, or when the fixture goes (its `.task`
    /// is cancelled).
    @MainActor private func reportMenuItems(
        _ names: [String] = ["Help centre", "Keyboard shortcuts"], says: (NSObject) -> String = { $0.accessibilityHint ?? "no hint" }
    ) async {
        var last = ""
        for _ in 0..<300 {
            try? await Task.sleep(nanoseconds: 100_000_000)
            if Task.isCancelled { return }
            let found = Self.elements().filter { names.contains($0.accessibilityLabel ?? "") }
            guard Set(found.compactMap(\.accessibilityLabel)) == Set(names) else { continue }
            let report = found.map { node -> String in
                let image = (node as? UIView).map { Self.showsImage($0) } ?? false
                return "\(node.accessibilityLabel ?? "")=\(says(node))=\(image ? "image" : "no image")"
            }.sorted().joined(separator: "|")
            if report != last {
                last = report
                controlAccessibilityReport = report
            }
            if found.count == names.count { return }
        }
    }

    /// Where the open system menu draws the Select scenario's words (GAP-164,
    /// decision 1): each option's label and count as
    /// `<words> <minX>-<maxX> text <width> <alignment>`, its label's box in
    /// window points, the width its words take and where in the box they
    /// sit, after `open <n>`, the menu's opening, and the chosen option.
    /// The menu is UIKit's, so this reads its labels, not Kozmos's rows.
    /// Reported once a menu's words have held still for 300ms, each
    /// once, so neither an opening animation nor UIKit's passing second copy
    /// of a row is read; polled every 100ms while the fixture is up.
    @MainActor private func reportMenuWords() async {
        // Each count as KozmosSelectItem writes it, in this locale's format.
        let words = ["Gates", 12.formatted(), "Cafes", 1234.formatted(), "Toilets"]
        var opening = 0, open = false, last = "", still = 0
        while !Task.isCancelled {
            try? await Task.sleep(nanoseconds: 100_000_000)
            let labels = Self.labels(UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
                .flatMap(\.windows)).filter { words.contains($0.text ?? "") }
            guard !labels.isEmpty else { open = false; still = 0; continue }
            if !open { open = true; opening += 1 }
            guard labels.count == words.count, Set(labels.compactMap(\.text)).count == words.count else { still = 0; continue }
            let frames = words.map { word -> String in
                let label = labels.first { $0.text == word }!
                let frame = label.convert(label.bounds, to: nil)
                let text = label.textRect(forBounds: label.bounds, limitedToNumberOfLines: label.numberOfLines)
                let alignment = [.natural: "natural", .left: "left", .right: "right", .center: "centre"][label.textAlignment] ?? "justified"
                return String(format: "%@ %.1f-%.1f text %.1f %@", word, frame.minX, frame.maxX, text.width, alignment)
            }.joined(separator: "|")
            let report = "open \(opening); chosen \(selectCategory); \(frames)"
            still = report == last ? still + 1 : 0
            last = report
            if still == 3 { controlAccessibilityReport = report }
        }
    }

    /// Every label drawn in `views`, at any depth.
    private static func labels(_ views: [UIView]) -> [UILabel] {
        views.flatMap { view -> [UILabel] in
            guard !view.isHidden, view.alpha > 0 else { return [] }
            return (view as? UILabel).map { [$0] } ?? labels(view.subviews)
        }
    }

    /// The elements VoiceOver lands on in every window, in its order: a walk
    /// that stops at an element, as VoiceOver does, so a row's own label
    /// inside it is not counted again.
    private static func elements() -> [NSObject] {
        func visit(_ node: NSObject) -> [NSObject] {
            if node.accessibilityElementsHidden { return [] }
            if let view = node as? UIView, view.isHidden || view.alpha == 0 { return [] }
            if node.isAccessibilityElement { return [node] }
            if let items = node.accessibilityElements as? [NSObject], !items.isEmpty { return items.flatMap(visit) }
            if case let count = node.accessibilityElementCount(), count != NSNotFound, count > 0 {
                return (0..<count).compactMap { node.accessibilityElement(at: $0) as? NSObject }.flatMap(visit)
            }
            return ((node as? UIView)?.subviews ?? []).flatMap(visit)
        }
        return UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
            .flatMap(\.windows).flatMap { visit($0) }
    }

    /// Whether a view draws an image anywhere inside it.
    private static func showsImage(_ view: UIView) -> Bool {
        if let imageView = view as? UIImageView, imageView.image != nil, !imageView.isHidden { return true }
        return view.subviews.contains { showsImage($0) }
    }

    /// `unlabelled`: every element, named or not.
    private func accessibleNodes(unlabelled: Bool = false) -> [NSObject] {
        var seen: Set<ObjectIdentifier> = []
        func visit(_ node: NSObject) -> [NSObject] {
            guard seen.insert(ObjectIdentifier(node)).inserted,
                  !node.accessibilityElementsHidden else { return [] }
            if let view = node as? UIView, view.isHidden || view.alpha == 0 { return [] }
            let labelled = node.accessibilityLabel == nil && !unlabelled ? [] : [node]
            let children: [NSObject]
            if let items = node.accessibilityElements as? [NSObject], !items.isEmpty { children = items }
            else if case let count = node.accessibilityElementCount(), count != NSNotFound, count > 0 {
                children = (0..<count).compactMap { node.accessibilityElement(at: $0) as? NSObject }
            } else if let view = node as? UIView { children = view.subviews }
            else { children = [] }
            return labelled + children.flatMap { visit($0) }
        }
        return UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
            .flatMap(\.windows).flatMap { visit($0) }
    }

    /// What VoiceOver is given for each element whose words start with one of
    /// `starts`, a line each: the words, the speech language of each range
    /// that has one, the hint, the identifier, the traits and the named
    /// actions. XCUI reads no speech language, hint or named action. The
    /// report's own text, which may start with the same words, is left out.
    private func spokenElements(_ starts: [String], report: String) -> String {
        let traits: [(UIAccessibilityTraits, String)] = [(.button, "button"), (.staticText, "text"),
                                                         (.selected, "selected"), (.notEnabled, "dimmed")]
        let selector = NSSelectorFromString("accessibilityIdentifier")
        // SwiftUI's elements answer to the selector without adopting
        // UIAccessibilityIdentification.
        let identifier = { (node: NSObject) in
            node.responds(to: selector) ? node.perform(selector)?.takeUnretainedValue() as? String ?? "" : ""
        }
        return accessibleNodes().filter { node in
            node.isAccessibilityElement && identifier(node) != report
                && starts.contains { (node.accessibilityLabel ?? "").hasPrefix($0) }
        }.map { node in
            var languages: [String] = []
            if let words = node.accessibilityAttributedLabel {
                words.enumerateAttribute(.accessibilitySpeechLanguage, in: NSRange(location: 0, length: words.length)) { lang, range, _ in
                    if let lang = lang as? String { languages.append("\(lang) \((words.string as NSString).substring(with: range))") }
                }
            }
            return [node.accessibilityLabel ?? "",
                    "languages [\(languages.joined(separator: ", "))]",
                    "hint [\(node.accessibilityHint ?? "")]",
                    "id [\(identifier(node))]",
                    "traits [\(traits.filter { node.accessibilityTraits.contains($0.0) }.map(\.1).joined(separator: " "))]",
                    "actions [\((node.accessibilityCustomActions ?? []).map(\.name).joined(separator: ", "))]"]
                .joined(separator: "; ")
        }.joined(separator: "\n")
    }

    var body: some View {
        VStack(spacing: 16) {
            fixture
                .transformEnvironment(\.kozmosAnalytics) { tracker in
                    if tellsAnalytics { tracker = { events.append(Self.line($0)) } }
                }
            // Observable callback evidence, not a second implementation of the control.
            Text(events.isEmpty ? "none" : events.joined(separator: "|"))
                .accessibilityIdentifier("received-events")
            Spacer(minLength: 0)
        }
        .padding(16)
    }

    /// "-analytics" after any scenario: each event its parts send is in the
    /// list with the callbacks, `<component> <name> <property>=<value>`.
    private let tellsAnalytics = ProcessInfo.processInfo.arguments.contains("-analytics")

    private static func line(_ event: KozmosAnalyticsEvent) -> String {
        let properties = (event.properties ?? [:]).sorted { $0.key < $1.key }.map { name, value in
            switch value {
            case .string(let words): return "\(name)=\(words)"
            case .int(let number): return "\(name)=\(number)"
            case .double(let number): return "\(name)=\(number)"
            case .bool(let yes): return "\(name)=\(yes)"
            case .null: return "\(name)=null"
            }
        }
        return ([event.component, event.eventName] + properties).joined(separator: " ")
    }

    /// The OTP scenarios' analytics: each `OTPInput` event as `<name> <length>`.
    private func otpEvent(_ event: KozmosAnalyticsEvent) {
        guard event.component == "OTPInput" else { return }
        if case .int(let length)? = event.properties?["length"] {
            events.append("\(event.eventName) \(length)")
        } else {
            events.append("\(event.eventName) with no length")
        }
    }

    @ViewBuilder private var fixture: some View {
        switch scenario {
        case "save-location-unsaved", "save-location-saved", "save-location-large-rtl":
            KozmosSaveLocationCard(isSaved: scenario != "save-location-unsaved",
                onSaveToggle: { events.append("toggle") },
                onRouteToLocation: { events.append("route") },
                onEditNote: { events.append("edit") })
                .frame(width: 320)
                .environment(\.layoutDirection, scenario == "save-location-large-rtl" ? .rightToLeft : .leftToRight)
                .environment(\.dynamicTypeSize, scenario == "save-location-large-rtl" ? .accessibility3 : .large)
                .environment(\.kozmosAnalytics, { event in
                    if event.component == "SaveLocationCard" {
                        let saved: String?
                        if case .string(let value)? = event.properties?["isSaved"] { saved = value }
                        else { saved = nil }
                        events.append("\(event.eventName)\(saved.map { " \($0)" } ?? "")")
                    }
                })
        case "late-callback":
            // A touch the app is slow to handle, for the tests' own reading of the list below.
            KozmosButton("Report later") {
                DispatchQueue.main.asyncAfter(deadline: .now() + 1) { events.append("late") }
            }
        case "legacy-route-active", "legacy-route-preview":
            KozmosRouteSummary(etaText: "4 min", distanceText: "201 m",
                state: scenario == "legacy-route-active" ? .active : .preview,
                onEndRoute: { events.append("end") },
                onStartNavigation: { events.append("start") })
        case "navigation-journey":
            NavigationJourneyFixture()
        case "press-feedback":
            PressFeedbackFixture()
        case "backdrop-corners", "backdrop-corners-rtl":
            // One button filling a region under a dim with a hole 116 square,
            // its corners 16, at 60 and 80 from the region's left and top: a tap
            // is the button's, or the dim's (GAP-383).
            ZStack(alignment: .topLeading) {
                Button { events.append("under") } label: { Color.green.frame(width: 320, height: 320) }
                    .buttonStyle(.plain)
                    .accessibilityIdentifier("backdrop-region")
                KozmosBackdrop(target: CGRect(x: 68, y: 88, width: 100, height: 100)) { events.append("dim") }
            }
            .frame(width: 320, height: 320)
            .environment(\.layoutDirection, scenario == "backdrop-corners-rtl" ? .rightToLeft : .leftToRight)
        case "hotspot", "hotspot-rtl", "hotspot-list":
            HotspotFixture(inList: scenario == "hotspot-list") { events.append($0) }
                .environment(\.layoutDirection, scenario == "hotspot-rtl" ? .rightToLeft : .leftToRight)
        case "tree-select", "tree-select-leaves", "tree-select-rtl":
            TreeSelectFixture(leavesOnly: scenario == "tree-select-leaves") { events.append($0) }
                .environment(\.layoutDirection, scenario == "tree-select-rtl" ? .rightToLeft : .leftToRight)
        case "tour-step", "tour-step-plain", "tour-step-rtl":
            // A step lighting one control in a region, as a product's tour
            // does: a Kozmos button, or a plain SwiftUI one; the dim covers
            // the region only, so this text stays readable below it.
            VStack(alignment: .leading, spacing: 0) {
                if scenario == "tour-step" {
                    KozmosButton("Layers", variant: .outline) { events.append("target") }
                        .kozmosTourTarget("layers")
                } else {
                    Button { events.append("target") } label: {
                        Text("Layers").padding(12).background(Color.green)
                    }
                    .buttonStyle(.plain)
                    .kozmosTourTarget("layers")
                }
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .frame(height: 520)
            .kozmosTourStep(target: "layers", side: .bottom, align: .start,
                            onInteractOutside: { events.append("outside") }) {
                KozmosTourStep(title: "Layers", tourLabel: "Map tour", step: 2, stepCount: 5,
                               body: "Turn the map's layers on and off.",
                               onNext: { events.append("next") }, onClose: { events.append("close") })
            }
            .environment(\.layoutDirection, scenario == "tour-step-rtl" ? .rightToLeft : .leftToRight)
        case "route-setup-ready", "route-setup-pending", "route-setup-unresolved":
            KozmosRouteSetupPanel(ready: scenario != "route-setup-unresolved", pending: scenario == "route-setup-pending",
                title: "Route planen", continueLabel: "Weiter", closeLabel: "Schließen",
                onContinue: { events.append("continue") }, onClose: { events.append("close") }) {
                    Text("Lobby → Gallery")
                }
        case "combobox-location":
            KozmosCombobox(value: Binding(get: { "" }, set: { events.append("select \($0)") }),
                inputValue: $locationQuery,
                options: [.init(value: "lobby", label: "Lobby", description: "North Terminal · Ground floor")],
                label: "From", defaultOpen: true)
        case "combobox-action", "combobox-action-updates-query":
            KozmosCombobox(value: Binding(get: { "kept" }, set: { events.append("value \($0)") }),
                inputValue: Binding(get: { scenario == "combobox-action" ? "unmatched" : locationQuery },
                    set: { locationQuery = $0; events.append("query \($0)") }), options: [], label: "From",
                popupActions: [.init(id: "map", label: "Map") {
                    if scenario == "combobox-action-updates-query" { locationQuery = "Host draft" }
                    events.append("map \(pickerExpanded)")
                }],
                expanded: Binding(get: { pickerExpanded }, set: { pickerExpanded = $0; events.append("open \($0)") }))
        case "combobox-caption":
            KozmosCombobox(inputValue: $locationQuery, options: [], label: "From")
            Button("Inspect field accessibility") {
                let values = accessibleValues(named: "From")
                fieldAccessibilityReport = values.isEmpty ? "none" : values.map { $0.isEmpty ? "caption" : $0 }.joined(separator: "|")
            }
            Text(fieldAccessibilityReport).accessibilityIdentifier("field-accessibility-report")
        case "combobox-action-closed":
            KozmosCombobox(inputValue: $locationQuery, options: [], label: "From",
                popupActions: [.init(id: "map", label: "Map") { events.append("map") }])
        case "picker-action-disabled":
            KozmosListbox(options: [], selectedValues: .constant(["map"]),
                actions: [.init(id: "map", label: "Map", disabled: true) { events.append("map") }], emptyText: "No matches")
        case "picker-long":
            KozmosListbox(options: replaced ? [] : (0..<30).map { .init(value: "\($0)", label: "Place \($0)") },
                actions: [.init(id: "map", label: "Map") { replaced = true; events.append("map") }], emptyText: "No matches")
        case "combobox-unlock-readonly", "combobox-unlock-disabled", "combobox-lock":
            // Opened by default; read-only or disabled until "Make usable", or
            // read-only while "Toggle read-only" says so. The toggle sits above
            // the field, where the list's closing cannot move it between taps.
            if scenario == "combobox-lock" {
                Button("Toggle read-only") { multiLocked.toggle() }
            }
            KozmosCombobox(options: [.init(value: "lobby", label: "Lobby"), .init(value: "gate", label: "Gate 12")],
                label: "From",
                disabled: scenario == "combobox-unlock-disabled" && !fieldUsable,
                readOnly: (scenario == "combobox-unlock-readonly" && !fieldUsable) || (scenario == "combobox-lock" && multiLocked),
                defaultOpen: true)
            if scenario != "combobox-lock" {
                Button("Make usable") { fieldUsable = true }
            }
        case "combobox-locked-readonly", "combobox-locked-disabled":
            KozmosCombobox(options: [.init(value: "lobby", label: "Lobby")], label: "From",
                disabled: scenario == "combobox-locked-disabled", readOnly: scenario == "combobox-locked-readonly",
                popupActions: [.init(id: "map", label: "Map") { events.append("map") }], expanded: .constant(true))
        case "combobox-overlay", "combobox-overlay-keys", "combobox-overlay-commands", "combobox-overlay-choice", "combobox-overlay-sheet", "combobox-overlay-low":
            OverlaidCombobox(mode: scenario) { events.append($0) }
        case "mixed-reset":
            // A field no longer mixed, its reset under it, and a button close
            // under that.
            VStack(spacing: 12) {
                KozmosFieldWrapper(label: "Capacity", onResetMixed: { events.append("reset") }) {
                    Button { events.append("control") } label: { Color.gray.frame(height: 44) }.accessibilityLabel("Control")
                }
                Button { events.append("next") } label: { Color.gray.frame(height: 44) }.accessibilityLabel("Next")
            }
        case "multiselect-limit":
            KozmosMultiSelect(selectedValues: $listSelection, options: ["Lift", "Ramp", "Shower", "Desk"].map {
                .init(value: $0.lowercased(), label: $0)
            }, label: "Accessible routes", defaultOpen: true, maxSelected: 2)
            Text(listSelection.isEmpty ? "nothing chosen" : listSelection.joined(separator: ",")).accessibilityIdentifier("chosen")
        case "route-current", "route-current-missing", "route-current-disabled", "route-current-blank", "route-current-large-rtl":
            KozmosRouteLocationField(label: "From", location: routeLocation, query: "unmatched", options: [], status: .error,
                currentPosition: scenario == "route-current-missing" ? nil : .init(
                    value: scenario == "route-current-blank" ? " " : "blue-dot", label: "Host position",
                    disabled: scenario == "route-current-disabled"),
                onQueryChange: { events.append("query \($0)") },
                onSelect: { routeLocation = $0; events.append("select \($0.value)") }, onClear: {})
                .frame(width: 320)
                .environment(\.layoutDirection, scenario == "route-current-large-rtl" ? .rightToLeft : .leftToRight)
                .environment(\.dynamicTypeSize, scenario == "route-current-large-rtl" ? .accessibility3 : .large)
        case "route-location-edit", "route-location-edit-rtl", "route-location-edit-large", "route-location-edit-disabled":
            KozmosRouteLocationField(label: "From",
                location: routeLocationEditing ? nil : .init(value: "lobby", label: "Lobby", description: "North Terminal · Ground floor"),
                query: "", options: [], disabled: scenario == "route-location-edit-disabled",
                onQueryChange: { _ in }, onSelect: { _ in events.append("select") }, onClear: { events.append("clear") },
                onEdit: { routeLocationEditing = true; events.append("edit") }, changeLabel: "Ändern",
                onCancelEdit: { routeLocationEditing = false; events.append("cancel") }, cancelEditLabel: "Abbrechen")
                .frame(width: 320)
                .environment(\.layoutDirection, scenario == "route-location-edit-rtl" ? .rightToLeft : .leftToRight)
                .environment(\.dynamicTypeSize, scenario == "route-location-edit-large" ? .accessibility3 : .large)
        case "route-synonym-local", "route-synonym-host", "route-synonym-loading":
            KozmosRouteLocationField(label: "From", location: routeLocation, query: "lift",
                options: [.init(value: "e1", label: "Elevator", description: "Ground floor")],
                status: scenario == "route-synonym-loading" ? .loading : .ready,
                filterMode: scenario == "route-synonym-local" ? .local : .host,
                onQueryChange: { _ in },
                onSelect: { routeLocation = $0; events.append("select \($0.value)") },
                onClear: { routeLocation = nil })
        case "route-location", "route-location-loading":
            KozmosRouteLocationField(label: "From", location: routeLocation, query: locationQuery,
                options: [.init(value: "lobby", label: "Lobby", description: "North Terminal · Ground floor")],
                status: scenario == "route-location-loading" ? .loading : .ready,
                clearLabel: "Clear origin", mapLabel: "Choose on map",
                onQueryChange: { locationQuery = $0 },
                onSelect: { routeLocation = $0; events.append("select \($0.value)") },
                onClear: { routeLocation = nil; locationQuery = ""; events.append("clear") }) { events.append("map") }
        case "result-group":
            KozmosPOIResultGroup(items: items([go, .init(action: .details, label: "Details")]),
                label: "Coffee branches", onExpandedChange: { events.append("expanded \($0)") },
                selectedPoiId: groupedSelection, numbered: true,
                onSelect: { groupedSelection = $0; select($0) }, onAction: action)
                .accessibilityIdentifier("result-group-container")
        case "result-groups-sheet", "result-groups-list":
            ResultGroupsFixture(sheet: scenario == "result-groups-sheet") { events.append($0) }
        case "list-open":
            // Decision 72: the product's selection follows onSelect, as a real
            // list's does, so the card redraws selected between the two taps.
            KozmosPOIResultList(items: items([go]), resultCountLabel: "2 results",
                               selectedPoiId: groupedSelection,
                               onSelect: { groupedSelection = $0; select($0) },
                               onOpen: { events.append("open \($0)") })
        case "group-open":
            KozmosPOIResultGroup(items: items([go]), label: "Coffee branches", expanded: true,
                selectedPoiId: groupedSelection, numbered: true,
                onSelect: { groupedSelection = $0; select($0) },
                onOpen: { events.append("open \($0)") })
        case "map-control-regions", "map-control-regions-localized":
            KozmosAdaptiveMapShell(
                attribution: AnyView(Text("Attribution")),
                controlsLabel: scenario == "map-control-regions-localized" ? "Kartensteuerung" : "Map controls",
                bottomControlsLabel: scenario == "map-control-regions-localized" ? "Weitere Kartensteuerung" : "Map corner controls",
                controlsBottomStart: { KozmosButton("Language", variant: .ghost) { events.append("language") } },
                controlsBottomEnd: { KozmosButton("Zoom", variant: .ghost) { events.append("zoom") } },
                map: { Color.clear }, mapStatusContent: { EmptyView() },
                controls: { KozmosButton("Locate", variant: .ghost) { events.append("locate") } },
                panel: { EmptyView() })
                .frame(height: selected ? 40 : 500)
            Button("Toggle map size") { selected.toggle() }
            Button("Inspect control accessibility") {
                let names = ["Map controls", "Map corner controls", "Locate", "Language", "Zoom"]
                let labels = Set(accessibleLabels()).intersection(names).sorted()
                controlAccessibilityReport = labels.isEmpty ? "no controls" : labels.joined(separator: "|")
            }
            Text(controlAccessibilityReport).accessibilityIdentifier("control-accessibility-report")
        case "map-logo-presses", "map-logo-presses-corners":
            // Decision 296: the status and the corners are drawn over the
            // map's credits, which span the map's width. Beside a side panel's
            // layout, so the credits show; each layer says when it is pressed.
            let corners = scenario == "map-logo-presses-corners"
            KozmosAdaptiveMapShell(
                attribution: AnyView(KozmosMapAttribution(
                    credits: [.init(id: "osm", label: "© OpenStreetMap contributors", href: "https://example.com/osm")])),
                controlsBottomStart: {
                    if corners {
                        Button { events.append("corner") } label: {
                            Text("Wide corner").frame(width: 150, height: 44).background(Color.yellow)
                        }
                    }
                },
                controlsBottomEnd: {
                    if corners {
                        // A list that scrolls, as a floor selector's does, over
                        // words that are no control, as a map scale's are.
                        VStack(alignment: .trailing, spacing: 24) {
                            ScrollView {
                                VStack(spacing: 0) {
                                    ForEach(1..<9, id: \.self) { floor in
                                        Button("Floor \(floor)") { events.append("floor \(floor)") }.frame(width: 100, height: 44)
                                    }
                                }
                            }
                            .frame(width: 100, height: 88).background(Color.mint)
                            Text("50 m").frame(width: 120, height: 44).background(Color.orange).accessibilityIdentifier("scale")
                        }
                    }
                },
                status: { KozmosMapStatusPill("Ready") },
                map: { Color.white.contentShape(Rectangle()).onTapGesture { events.append("map") } },
                panel: { EmptyView() })
                .environment(\.horizontalSizeClass, .regular)
                .environment(\.openURL, OpenURLAction { events.append("credit \($0.lastPathComponent)"); return .handled })
                .frame(height: 320)
        case "sheet-corner":
            // GAP-543 and decision 316: a place at the top of a sheet, its
            // buttons beside the grip, under a credit that runs over the
            // sheet's middle and a map that says when it is pressed.
            SheetCornerFixture { events.append($0) }
        case "content-sheet":
            // A sheet as tall as what it holds, that can be put away.
            ContentSheetFixture { events.append($0) }
        case "poi-card-press":
            // GAP-440: a card that is pressed, its close and its actions each
            // with a press of their own.
            KozmosPOICard(title: "Harbour Coffee", category: "Level 2", onClick: { events.append("card") }, selectionLabel: "Choose Harbour Coffee",
                          imageContent: { Color.teal }, badgesContent: { KozmosBadge("Open") },
                          descriptionContent: { Text("Coffee and refreshments.") },
                          actionsContent: { KozmosButton("Share", variant: .outline, emotion: .neutral) { events.append("share") } },
                          closeLabel: "Close card", onClose: { events.append("close") })
        case "result-list-scroll":
            // GAP-442: a list that brings its chosen result into view.
            ResultListScrollFixture()
        case "shell-layout":
            // GAP-404: what the shell tells the app of its layout, counted.
            ShellLayoutFixture()
        case "map-overlay-presses":
            // GAP-553: a control in an overlay's corner, over a map that says
            // when it is pressed.
            ZStack {
                Color.white.contentShape(Rectangle()).onTapGesture { events.append("map") }
                KozmosMapOverlay(position: .topStart) {
                    Button { events.append("control") } label: { Color.yellow.frame(width: 48, height: 48) }
                        .accessibilityLabel("Control")
                }
            }
            .frame(height: 320)
        case "named-regions":
            // Decision 271: each part names the region or group React names,
            // and what it holds keeps its own actions.
            VStack(spacing: 8) {
                KozmosNavbar(logo: { Text("Kozmos") }, context: { EmptyView() },
                             navigation: { KozmosButton("Maps", variant: .ghost) { events.append("maps") } },
                             primaryAction: { EmptyView() }, actions: { EmptyView() },
                             utilities: { EmptyView() }, account: { EmptyView() })
                KozmosMapControlsGroup(onZoomIn: { events.append("zoom in") }, onZoomOut: { events.append("zoom out") })
                KozmosPagination { KozmosPaginationLink(text: "1") { events.append("page 1") } }
                KozmosTree(nodes: [KozmosTreeNode(id: "atrium", value: "Atrium")]).frame(height: 60)
            }
        case "named-regions-map":
            VStack(spacing: 8) {
                KozmosMapView(variant: .fill) { KozmosButton("Floor 1", variant: .ghost) { events.append("floor") } }
                    .frame(height: 80)
                KozmosManoeuvreCard(type: .right, instruction: "Turn right", isExpanded: true, onToggle: {}) {
                    KozmosButton("Step one", variant: .ghost) { events.append("step") }
                }
                KozmosPOIDetailPanel(
                    poi: KozmosPOIPresentation(id: "cafe", name: "Café", floorLabel: "Level 1", actions: [.navigate]),
                    actionLabels: [.navigate: "Go"],
                    onAction: { action, id in events.append("\(action.rawValue) \(id)") })
            }
        case "overlays-refused":
            RefusedOverlaysFixture()
        case "map-control-regions-empty":
            KozmosAdaptiveMapShell(map: { Color.clear }, panel: { EmptyView() }).frame(height: 500)
        case "result-action-targets", "result-action-targets-large":
            KozmosPOIResultList(items: items([go, .init(action: .details, label: "Details"),
                .init(action: .order, label: "Order ahead", disabled: true)]),
                resultCountLabel: "2 results", selectedPoiId: "cafe", onSelect: select, onAction: action)
                .environment(\.dynamicTypeSize, scenario == "result-action-targets-large" ? .accessibility3 : .large)
        case "poi-host-actions":
            // GAP-130: the product's own actions, last in the details card's
            // strip, with their own words; one disabled through its state.
            KozmosPOIDetailPanel(
                poi: KozmosPOIPresentation(id: "trattoria", name: "Trattoria Uno", floorLabel: "Level 2",
                                           actions: [.navigate, .share]),
                actionLabels: [.navigate: "Go", .share: "Share"],
                onAction: { action, id in events.append("\(action.rawValue) \(id)") },
                details: KozmosPOIDetailsPresentation(
                    supplementaryActions: [KozmosPOIDetailAction(action: "call", label: "Call")],
                    hostActions: [
                        KozmosPOIHostActionPresentation(id: "open-in-app", label: "Open in app", iconName: "map-01"),
                        KozmosPOIHostActionPresentation(id: "feedback", label: "Report a problem")
                    ]),
                onSupplementaryAction: { action, id in events.append("\(action) \(id)") },
                hostActionStates: [
                    "feedback": KozmosPOIActionState(disabled: true),
                    "open-in-app": KozmosPOIActionState(message: "Opening Pointr Express")
                ],
                onHostAction: { action, id in events.append("host \(action) \(id)") })
                .frame(height: 420)
        case "spoken-language":
            // Each part takes the path that says a name in its own language:
            // a UIKit element laid over the part, with each phrase's speech
            // language (SpeechLanguage.swift). A result named and summarised
            // in French; a step, a manoeuvre and an itinerary's current row
            // with a German landmark.
            KozmosPOIResultList(items: [.init(poi: bakery, result: .init(poiId: "bakery", resultIndex: 0,
                                    nameLanguage: "fr", summary: "Croissants chauds toute la journée",
                                    actions: [go], summaryLanguage: "fr"))],
                               resultCountLabel: "1 result", selectedPoiId: groupedSelection,
                               onSelect: { groupedSelection = $0; select($0) }, onAction: action,
                               onOpen: { events.append("open \($0)") })
            // Found by the product's identifier, as a UI test finds a step.
            KozmosDirectionStep(type: .liftUp, instruction: platformInstruction, distance: "20 m", duration: "1 min")
                .accessibilityIdentifier("spoken-step")
            KozmosManoeuvreCard(type: .liftUp, instruction: platformInstruction, detail: "Then 40 m",
                                isExpanded: false, onToggle: { events.append("toggle") },
                                manoeuvreLabel: "Spoken manoeuvre") {
                Text("Continue to the platform")
            }
            KozmosItinerary(origin: "Main entrance", steps: [
                .init(id: "lift", instruction: platformInstruction, type: .liftUp, isCurrent: true, distance: "30 m", duration: "2 min"),
            ], destination: "Platform 3")
            Button("Inspect spoken elements") {
                controlAccessibilityReport = spokenElements(["Boulangerie Paul", "Take the lift"], report: "spoken-report")
            }
            Text(controlAccessibilityReport).font(.caption2).accessibilityIdentifier("spoken-report")
        case "manoeuvre-custom":
            KozmosManoeuvreCard(type: .right, instruction: "Turn right", isExpanded: manoeuvreExpanded,
                                onToggle: { manoeuvreExpanded.toggle(); events.append("toggle") },
                                collapseLabel: "Masquer le trajet", manoeuvreLabel: "Navigation en cours") {
                Text("Continue to the gate")
            }
        case "manoeuvre-closed":
            ManoeuvreToggleFixture { events.append($0) }
        case "otp", "otp-prefilled", "otp-length":
            KozmosOTPInput(length: otpLength, value: $otpCode, label: "Verification code")
                .environment(\.kozmosAnalytics, otpEvent)
            Text(otpCode.isEmpty ? "empty" : otpCode).accessibilityIdentifier("otp-code")
            // The host's own writes, as a product makes them: never the user's typing.
            HStack {
                Button("Host sets 654321") { otpCode = "654321" }
                Button("Host sets 123") { otpCode = "123" }
            }
            HStack {
                Button("Host clears") { otpCode = "" }
                Button("Host sets 6 cells") { otpLength = 6 }
            }
        case "password-read-only", "password-disabled":
            // GAP-639: a password that is only to be read, and one disabled.
            KozmosPasswordInput(text: .constant("hunter2"), label: "Password", disabled: scenario == "password-disabled",
                                readOnly: scenario == "password-read-only")
        case "otp-read-only", "otp-disabled":
            KozmosOTPInput(value: $otpCode, label: "Verification code", disabled: scenario == "otp-disabled",
                           readOnly: scenario == "otp-read-only")
                .environment(\.kozmosAnalytics, otpEvent)
            Text(otpCode.isEmpty ? "empty" : otpCode).accessibilityIdentifier("otp-code")
        case "otp-submit-clear", "otp-ignore-writes":
            // Hosts whose binding does not keep what it is given: one submits
            // a full code and clears it, the other keeps nothing.
            KozmosOTPInput(value: Binding(get: { otpCode }, set: { code in
                guard scenario == "otp-submit-clear" else { return }
                if code.count == 6 {
                    otpSubmitted.append(code)
                    otpCode = ""
                } else {
                    otpCode = code
                }
            }), label: "Verification code")
                .environment(\.kozmosAnalytics, otpEvent)
            Text(otpCode.isEmpty ? "empty" : otpCode).accessibilityIdentifier("otp-code")
            Text(otpSubmitted.isEmpty ? "nothing submitted" : otpSubmitted.joined(separator: ","))
                .accessibilityIdentifier("otp-submitted")
        case "search-clear":
            KozmosSearch(text: $searchQuery, placeholder: "Search places", clearable: true,
                         onClear: { events.append("clear") })
                .environment(\.kozmosAnalytics) { event in
                    if event.component == "Search" { events.append(event.eventName) }
                }
            Text(searchQuery.isEmpty ? "empty" : searchQuery).accessibilityIdentifier("search-query")
        case "search-escape", "search-escape-sheet", "search-escape-own-sheet", "search-escape-popover":
            SearchEscapeFixture(mode: scenario) { events.append($0) }
        case "ai-input-bar", "ai-input-bar-unavailable":
            // The assistant's input bar with a microphone, idle or
            // unavailable: what VoiceOver finds, which a unit process's walk
            // cannot read for a text field.
            KozmosAIInputBar(text: $assistantQuestion, onSubmit: { words in
                events.append("submit \(words)")
                assistantQuestion = ""
            }, onVoiceStart: { events.append("voice start") }, onVoiceEnd: { events.append("voice end") },
               voiceState: scenario == "ai-input-bar-unavailable" ? .unavailable : .idle)
        case "ai-thread":
            // The assistant's thread, labelled, with a turn each way: its
            // turns sit in a scroll view, which no walk in a test process
            // reaches.
            KozmosAIMessageList(label: "Assistant conversation") {
                KozmosUserMessage("Where is the lift?")
                KozmosAIMessage("Beside gate 12.")
            }
            .frame(height: 300)
        case "ai-thread-place":
            // The thread with older turns coming above and a reply growing
            // below as the reader scrolls, in a real app (GAP-393, GAP-522).
            ThreadPlaceFixture()
        case "ai-thread-jump-tail":
            // Lines that come at any moment of decision 261's animated jump,
            // and just after it, are in view once it has landed (GAP-677).
            ThreadJumpTailFixture()
        case "ai-thread-streaming":
            // Decision 261's jump as a real app draws it, animated, as a
            // reply streams under the visitor's question.
            StreamingThreadFixture()
        case "date-picker", "date-picker-mixed", "date-picker-largest", "date-range-picker", "time-picker",
             "time-picker-largest", "date-picker-held-open", "date-range-picker-held-open", "time-picker-held-open",
             "date-picker-locks", "date-range-picker-locks", "time-picker-locks", "date-range-picker-controlled",
             "date-range-picker-value", "date-range-picker-mixed", "date-picker-closed", "calendar-read-only":
            TemporalFixture(mode: scenario) { events.append($0) }
        case "popover-top", "popover-bottom", "popover-left", "popover-right", "popover-left-rtl", "popover-right-rtl":
            PopoverSideFixture(mode: scenario)
        case "popover-top-edge", "popover-bottom-edge", "popover-left-edge", "popover-right-edge", "popover-left-edge-rtl",
             "popover-right-edge-rtl", "popover-top-edge-held", "popover-top-edge-tall":
            PopoverEdgeFixture(mode: scenario)
        case "number-unit-empty":
            KozmosNumberInput(value: .constant(nil), label: "Width", unit: "m", unitLabel: "metres")
            Button("Inspect field accessibility") {
                fieldAccessibilityReport = accessibleLabels().filter { $0 != "Inspect field accessibility" }
                    .joined(separator: "|")
            }
            Text(fieldAccessibilityReport).accessibilityIdentifier("field-accessibility-report")
        case "number-unit":
            KozmosNumberInput(value: $widthMetres, label: "Width", unit: "m", unitLabel: "metres")
            Button("Inspect field accessibility") {
                fieldAccessibilityReport = accessibleLabels().filter { $0 != "Inspect field accessibility" }
                    .joined(separator: "|")
            }
            Text(fieldAccessibilityReport).accessibilityIdentifier("field-accessibility-report")
        case "slider-readout":
            KozmosSlider(value: $floorPlanOpacity, showValue: true,
                         formatValue: { "\(Int(($0 * 100).rounded())) %" })
                .accessibilityLabel("Floor-plan opacity")
            Button("Inspect field accessibility") {
                fieldAccessibilityReport = accessibleLabels().filter { $0 != "Inspect field accessibility" }
                    .joined(separator: "|")
            }
            Text(fieldAccessibilityReport).accessibilityIdentifier("field-accessibility-report")
        case "field-names":
            // GAP-375: a labelled Textarea and Search, each holding words,
            // a Search with no label, and an empty labelled Search, as a
            // product draws them.
            KozmosTextarea(text: $feedbackWords, placeholder: "What happened?", label: "Feedback")
            KozmosSearch(text: $searchQuery, placeholder: "Search places", label: "Destination")
            KozmosSearch(text: .constant(""), placeholder: "Search venue")
            KozmosSearch(text: .constant(""), placeholder: "Search gates", label: "Gate")
        case "field-hint-names":
            // GAP-549: every field that draws a hint, empty, as a product
            // draws it.
            KozmosInput(text: .constant(""), placeholder: "Input hint")
            KozmosInput(text: .constant(""), label: "Name", placeholder: "Named input hint")
            KozmosInput(text: .constant(""), placeholder: "Mixed input hint", mixed: true)
            KozmosPasswordInput(text: .constant(""), placeholder: "Password hint")
            KozmosPasswordInput(text: .constant(""), placeholder: "Shown password hint", visible: true)
            KozmosNumberInput(value: .constant(nil), placeholder: "Number hint")
            KozmosSearch(text: .constant(""), placeholder: "Search hint")
            KozmosSearch(text: .constant(""), placeholder: "Named search hint", label: "Gate")
            KozmosSearchBar(text: .constant(""), placeholder: "Search bar hint")
            KozmosCombobox(options: [KozmosListboxOption(value: "a", label: "Alpha")], placeholder: "Combobox hint")
            KozmosMultiSelect(options: [KozmosListboxOption(value: "a", label: "Alpha")], placeholder: "Multi-select hint")
            KozmosChipInput(values: .constant([]), placeholder: "Chip input hint")
        case "field-required":
            // Decision 265 (GAP-469): each text field required, as a form
            // draws them, each saying "Required" first of its hint.
            Button("Inspect field accessibility") {
                fieldAccessibilityReport = fieldHints(beginningWith: "Required")
            }
            Text(fieldAccessibilityReport).accessibilityIdentifier("field-accessibility-report")
                .lineLimit(1)
            KozmosInput(text: .constant(""), label: "Name", placeholder: "Your name", required: true)
            KozmosPasswordInput(text: .constant(""), label: "Password", placeholder: "Your password", required: true)
            KozmosNumberInput(value: $widthMetres, label: "Width", required: true)
            KozmosSearch(text: .constant(""), placeholder: "Search gates", label: "Gate", required: true)
            KozmosSearchBar(text: .constant(""), placeholder: "Search venue", required: true)
            KozmosTextarea(text: .constant(""), label: "Note", required: true)
            KozmosCombobox(options: [KozmosListboxOption(value: "a", label: "Alpha")], label: "Type", required: true)
            KozmosMultiSelect(options: [KozmosListboxOption(value: "a", label: "Alpha")], label: "Types", required: true)
        case "field-read-only":
            // GAP-461: a read-only Textarea whose words are longer than its
            // box, which scroll inside it.
            Button("Inspect field accessibility") {
                fieldAccessibilityReport = (fieldHints(named: ["Log"]).components(separatedBy: "|")
                    + accessibleValues(named: "Log").map { "value=\($0)" }).joined(separator: "|")
            }
            Text(fieldAccessibilityReport).accessibilityIdentifier("field-accessibility-report")
                .lineLimit(1)
            KozmosTextarea(text: .constant(Self.longLog), label: "Log", readOnly: true)
        case "field-errors-text", "field-errors-fields", "field-errors-controls":
            // GAP-236, GAP-375, GAP-376, GAP-377, GAP-394: each part in
            // error, with words, in three screens: the text fields, the
            // fields that open a list or hold several, then the slider, the
            // options and the upload button.
            Button("Inspect field accessibility") {
                fieldAccessibilityReport = fieldsSaid(named: ["Name", "Password", "Width", "Feedback", "Destination", "Search map",
                                                              "Type", "Types", "Tags", "Code", "Level", "Opens on", "Language, English",
                                                              "Opacity", "Walk", "Stairs", "Add plan"])
            }
            Text(fieldAccessibilityReport).accessibilityIdentifier("field-accessibility-report")
                .lineLimit(1)
            if scenario == "field-errors-text" {
                KozmosInput(text: $feedbackWords, label: "Name", placeholder: "Your name", error: true, errorMessage: "Enter a name.", required: true)
                KozmosInput(text: $feedbackWords, label: "Name", readOnly: true, error: true, errorMessage: "Not a name.")
                KozmosPasswordInput(text: $feedbackWords, label: "Password", error: true, errorMessage: "Too short.")
                KozmosNumberInput(value: $widthMetres, label: "Width", error: true, errorMessage: "Too wide.")
                KozmosTextarea(text: $feedbackWords, label: "Feedback", errorMessage: "Tell us what happened.")
                KozmosSearch(text: $searchQuery, label: "Destination", errorMessage: "No place matches.")
            } else if scenario == "field-errors-fields" {
                KozmosCombobox(options: [KozmosListboxOption(value: "a", label: "Alpha")], label: "Type", error: true, errorMessage: "Choose a type.")
                KozmosMultiSelect(options: [KozmosListboxOption(value: "a", label: "Alpha")], label: "Types", error: true, errorMessage: "Choose two.")
                KozmosChipInput(values: .constant([]), label: "Tags", error: true, errorMessage: "Add a tag.")
                KozmosOTPInput(value: .constant("12"), label: "Code", error: true, errorMessage: "Wrong code.")
                KozmosSelect(errorMessage: "Choose a level.") {
                    Text("Level")
                } content: {
                    KozmosSelectItem(value: "gates", label: "Gates", selection: $selectCategory)
                }
                KozmosDatePicker(selection: .constant(.now), label: "Opens on", helperText: "The venue is closed.", status: .error)
                KozmosLanguageSwitcher(languages: [.init(id: "en", label: "English"), .init(id: "tr", label: "Türkçe")],
                                       selectedLocale: "en", onLocaleRequest: { _ in }, error: "Not changed.")
            } else {
                KozmosSlider(value: $hintedOpacity, label: "Opacity", errorMessage: "Keep it at a half or less.")
                KozmosSegmentedControl(selection: $segment, items: ["Walk", "Stairs"],
                                       errorMessage: "This route is step-free.")
                KozmosFileUpload(browseLabel: "Add plan", variant: .button, errorMessage: "Upload the signed plan.")
            }
        case "field-hidden-label":
            // GAP-493: a wrapper that does not draw its label, round each
            // field with none of its own, and round a control of the app's.
            KozmosFieldWrapper(label: "Name", hideLabel: true) { KozmosInput(text: .constant(""), placeholder: "Your name") }
            KozmosFieldWrapper(label: "Company", hideLabel: true) { KozmosInput(text: .constant("Acme"), readOnly: true) }
            KozmosFieldWrapper(label: "Password", hideLabel: true) { KozmosPasswordInput(text: .constant("")) }
            KozmosFieldWrapper(label: "Width", hideLabel: true) { KozmosNumberInput(value: $widthMetres) }
            KozmosFieldWrapper(label: "Note", hideLabel: true) { KozmosTextarea(text: .constant("")) }
            KozmosFieldWrapper(label: "Gate", hideLabel: true) { KozmosSearch(text: .constant(""), placeholder: "Search gates") }
            KozmosFieldWrapper(label: "Type", hideLabel: true) {
                KozmosCombobox(options: [KozmosListboxOption(value: "a", label: "Alpha")])
            }
            KozmosFieldWrapper(label: "Types", hideLabel: true) {
                KozmosMultiSelect(options: [KozmosListboxOption(value: "a", label: "Alpha")])
            }
            KozmosFieldWrapper(label: "Tags", hideLabel: true) { KozmosChipInput(values: .constant([])) }
            KozmosFieldWrapper(label: "Code", hideLabel: true) { KozmosOTPInput(value: .constant("")) }
            KozmosFieldWrapper(label: "Level", hideLabel: true) {
                KozmosSelect(value: nil, placeholder: "Choose a level") {
                    KozmosSelectItem(value: "gates", label: "Gates", selection: $selectCategory)
                }
            }
            KozmosFieldWrapper(label: "Opacity", hideLabel: true) { KozmosSlider(value: $hintedOpacity) }
            KozmosFieldWrapper(label: "Opens on", hideLabel: true) { KozmosDatePicker(selection: .constant(.now), label: "") }
            KozmosFieldWrapper(label: "Section", hideLabel: true) {
                KozmosInput(text: .constant(""), label: "Its own", placeholder: "Labelled")
            }
            KozmosFieldWrapper(label: "Room", hideLabel: true) { TextField("The app's own", text: .constant("")) }
            Button("Inspect field accessibility") {
                fieldAccessibilityReport = accessibleLabels().joined(separator: "|")
            }
            Text(fieldAccessibilityReport).accessibilityIdentifier("field-accessibility-report")
                .lineLimit(1)
        case "traits":
            KozmosChip(text: "Vegan", selected: true, action: {})
            KozmosChip(text: "Halal", action: {})
            KozmosChip(text: "Step-free", selected: true)
        case "toggle":
            KozmosChip(text: "Vegan", selected: selected, action: {
                selected.toggle()
                events.append("Vegan")
            })
        case "remove":
            KozmosChip(text: "Coffee", selected: true, onRemove: { events.append("remove Coffee") },
                       action: { events.append("Coffee") })
            KozmosChip(text: "Open now", onRemove: { events.append("remove Open now") })
        case "chip-remove-targets":
            // 24 apart, so no remove's 44 target reaches the next chip's.
            VStack(spacing: 24) {
                ForEach([("Lift", KozmosChipSize.sm), ("Coffee", .default), ("Gate", .lg)], id: \.0) { text, size in
                    KozmosChip(text: text, size: size, onRemove: { events.append("remove \(text)") },
                               action: { events.append(text) })
                        .background(GeometryReader { geometry in
                            Color.clear.onAppear { chipHeights[text] = geometry.size.height }
                        })
                }
                Text(["Lift", "Coffee", "Gate"].map { chipHeights[$0].map { "\(Int($0))" } ?? "?" }
                    .joined(separator: "|"))
                    .accessibilityIdentifier("chip-heights")
            }
        case "localized-remove":
            KozmosChip(text: "Kaffee", removeLabel: "Kaffee entfernen",
                       onRemove: { events.append("remove Kaffee") }, action: { events.append("Kaffee") })
            KozmosChip(text: "Tee", removeLabel: "Tee entfernen", onRemove: { events.append("remove Tee") },
                       icon: { Image(systemName: "cup.and.saucer") })
            KozmosChip(text: "Milch", disabled: true, removeLabel: "Milch entfernen",
                       onRemove: { events.append("disabled remove") })
        case "disabled-chip":
            KozmosChip(text: "Vegan", selected: true, disabled: true, onRemove: { events.append("remove") },
                       action: { events.append("Vegan") })
            KozmosChip(text: "Halal", disabled: true, action: { events.append("Halal") })
        case "chip-docs":
            CategoryFilters(category: $category, openNow: $openNow)
        case "pin-traits":
            KozmosLocationPin(label: "Selected static", number: 2, selected: true)
            KozmosLocationPin(label: "Selected disabled", number: 2, selected: true, isDisabled: true, onSelect: {})
            KozmosLocationPin(label: "Selected action", number: 2, selected: true, onSelect: {})
            KozmosLocationPin(label: "Rest action", number: 2, onSelect: {})
            KozmosLocationPin(label: "Rest static", number: 2)
        case "pin-disabled":
            KozmosLocationPin(label: "Gate 12", number: 12, isDisabled: true,
                              onSelect: { events.append("select") },
                              onOpen: { events.append("open") })
        case "pin-open":
            KozmosLocationPin(label: "Gate 12", number: 12, selected: selected,
                              onSelect: { selected = true; events.append("select"); hold() },
                              onOpen: { events.append("open") })
        case "list-full":
            KozmosPOIResultList(items: items([go, .init(action: .details, label: "Details")]),
                               resultCountLabel: "2 results", selectedPoiId: "gate/12",
                               onSelect: select, onAction: action) { Text("No places match.") }
        case "list-short":
            KozmosPOIResultList(items: items([go]), resultCountLabel: "2 results", selectedPoiId: "cafe",
                               onSelect: select, onAction: action)
        case "list-docs":
            ResultsWithActions(items: items([go]), selectedPoiId: "gate/12", onSelect: select, onAction: action)
        case "list-localized":
            KozmosPOIResultList(items: items([.init(action: .navigate, label: "Los", primary: true),
                                             .init(action: .details, label: "Einzelheiten")]),
                               resultCountLabel: "2 Ergebnisse", selectedPoiId: "gate/12",
                               actionsLabel: "Aktionen für dieses Ergebnis", onSelect: select, onAction: action)
        case "list-disabled":
            KozmosPOIResultList(items: items([go, .init(action: .share, label: "Share", disabled: true)]),
                               resultCountLabel: "2 results", selectedPoiId: "cafe", onSelect: select, onAction: action)
        case "list-unavailable":
            KozmosPOIResultList(items: items([go], unavailable: true), resultCountLabel: "2 results",
                               selectedPoiId: "gate/12", onSelect: select, onAction: action)
        case "no-handler":
            KozmosPOIResultList(items: items([go]), resultCountLabel: "2 results", selectedPoiId: "gate/12", onSelect: select)
            KozmosPOIResultCard(poi: cafe,
                               result: .init(poiId: "cafe", resultIndex: 0, selected: true,
                                             actions: [.init(action: .details, label: "Details")]), onSelect: select)
        case "gallery-controlled":
            KozmosPOIMediaGallery(media: photos, label: "Photos", positionLabel: { "Image \($0) of \($1)" },
                                 activeIndex: galleryIndex, onActiveIndexChange: {
                                     events.append("index \($0)")
                                     galleryIndex = $0
                                 })
            Button("Choose first photo") { galleryIndex = 0 }
        case "gallery-refused":
            KozmosPOIMediaGallery(media: photos, label: "Photos", positionLabel: { "Image \($0) of \($1)" },
                                 activeIndex: 0, onActiveIndexChange: { events.append("index \($0)") })
        case "gallery-last", "gallery-replace":
            KozmosPOIMediaGallery(media: photos, label: "Photos", positionLabel: { "Image \($0) of \($1)" },
                                 defaultActiveIndex: 2, onActiveIndexChange: { events.append("index \($0)") })
            if scenario == "gallery-replace" {
                Button("Replace the photos") { replaced = true }
            }
        case "notice-targets":
            // Decision 243: More and the close are drawn small on the
            // summary's first line; each takes a 44 target round it.
            KozmosNotice(
                "This status is out of date.",
                detail: "It was last updated three hours ago.",
                isExpanded: Binding(get: { noticeOpen }, set: { noticeOpen = $0; events.append($0 ? "open" : "close") }),
                onDismiss: { events.append("dismiss") }
            )
            .frame(width: 340)
        case "tag-remove":
            KozmosTag("Vegan") { events.append("remove") }
        case "tag-remove-localized":
            KozmosTag("Vegan", removeLabel: "Vegan entfernen") { events.append("remove") }
        // Plain buttons whose labels draw nothing where a finger may land:
        // each control is placed so a tap can fall inside it, off its words
        // and marks. The large variants are accessibility3, right to left.
        case "multiselect-readonly", "multiselect-disabled", "multiselect-lock":
            // Opened by default; read-only, disabled, or read-only while
            // "Toggle read-only" says so. The toggle sits above the field, where
            // the list's closing cannot move it between taps.
            if scenario == "multiselect-lock" {
                Button("Toggle read-only") { multiLocked.toggle() }
            }
            KozmosMultiSelect(selectedValues: Binding(get: { multiSelection }, set: {
                    multiSelection = $0
                    events.append("values \($0.isEmpty ? "none" : $0.joined(separator: ","))")
                }),
                options: [.init(value: "lift", label: "Lift"), .init(value: "ramp", label: "Ramp")], label: "Access",
                disabled: scenario == "multiselect-disabled",
                readOnly: scenario == "multiselect-readonly" || (scenario == "multiselect-lock" && multiLocked),
                defaultOpen: true)
                .frame(width: 320)
        case "multiselect-unlock-readonly", "multiselect-unlock-disabled":
            // Opened by default while read-only or disabled, until "Make usable".
            KozmosMultiSelect(selectedValues: Binding(get: { multiSelection }, set: {
                    multiSelection = $0
                    events.append("values \($0.isEmpty ? "none" : $0.joined(separator: ","))")
                }),
                options: [.init(value: "lift", label: "Lift"), .init(value: "ramp", label: "Ramp")], label: "Access",
                disabled: scenario == "multiselect-unlock-disabled" && !fieldUsable,
                readOnly: scenario == "multiselect-unlock-readonly" && !fieldUsable,
                defaultOpen: true)
                .frame(width: 320)
            Button("Make usable") { fieldUsable = true }
        case "multiselect-rows":
            // A short chip alone on its row, a chip as wide as the field under
            // it, and the typing line on a row of its own.
            KozmosMultiSelect(selectedValues: .constant(["lift", "north"]), searchValue: $multiQuery,
                options: [.init(value: "lift", label: "Lift"), .init(value: "ramp", label: "Ramp"),
                          .init(value: "north", label: "The step-free way in by the north door")], label: "Access")
                .frame(width: 320)
        case "multiselect", "multiselect-large-rtl":
            KozmosMultiSelect(selectedValues: Binding(get: { multiSelection }, set: {
                    multiSelection = $0
                    events.append("values \($0.isEmpty ? "none" : $0.joined(separator: ","))")
                }), searchValue: $multiQuery,
                options: [.init(value: "lift", label: "Lift"), .init(value: "ramp", label: "Ramp")], label: "Access")
                .frame(width: 320)
                .largeRightToLeft(scenario == "multiselect-large-rtl")
        case "pagination":
            KozmosPagination {
                KozmosPaginationPrevious { events.append("previous") }
                KozmosPaginationLink(text: "1") { events.append("page 1") }
                KozmosPaginationLink(text: "2", isActive: true) { events.append("page 2") }
                KozmosPaginationLink(text: "3") { events.append("page 3") }
                KozmosPaginationNext { events.append("next") }
            }
        case "pagination-large-rtl":
            // The page links alone: Previous and Next would not fit beside
            // them at accessibility3.
            KozmosPagination {
                KozmosPaginationLink(text: "1") { events.append("page 1") }
                KozmosPaginationLink(text: "2", isActive: true) { events.append("page 2") }
                KozmosPaginationLink(text: "3") { events.append("page 3") }
            }
            .largeRightToLeft(true)
        case "pagination-ellipsis", "pagination-ellipsis-large-rtl":
            // Code Connect's Content=Ellipsis composition in the 370pt column
            // a 402pt phone leaves inside 16pt margins, and Previous and Next
            // on their own, at the width they ask for.
            VStack(spacing: 16) {
                KozmosPagination {
                    KozmosPaginationPrevious { events.append("previous") }.accessibilityIdentifier("row-previous")
                    KozmosPaginationLink(text: "1") { events.append("page 1") }
                    KozmosPaginationLink(text: "2", isActive: true) { events.append("page 2") }
                    KozmosPaginationLink(text: "3") { events.append("page 3") }
                    KozmosPaginationEllipsis()
                    KozmosPaginationLink(text: "10") { events.append("page 10") }
                    KozmosPaginationNext { events.append("next") }.accessibilityIdentifier("row-next")
                }
                .frame(width: 370)
                KozmosPaginationPrevious {}.accessibilityIdentifier("alone-previous").fixedSize()
                KozmosPaginationNext {}.accessibilityIdentifier("alone-next").fixedSize()
            }
            .largeRightToLeft(scenario == "pagination-ellipsis-large-rtl")
        case "segmented", "segmented-large-rtl":
            KozmosSegmentedControl(selection: Binding(get: { segment }, set: { segment = $0; events.append("segment \($0)") }),
                items: ["Walk", "Lift", "Ramp"])
                .largeRightToLeft(scenario == "segmented-large-rtl")
        case "listbox", "listbox-large-rtl":
            KozmosListbox(options: [.init(value: "lobby", label: "Lobby"),
                                    .init(value: "gate", label: "Gate 12", description: "Level 1")],
                selectedValues: $listSelection, onValueChange: { _, option in events.append("choose \(option.value)") })
                .frame(width: 320)
                .largeRightToLeft(scenario == "listbox-large-rtl")
        case "navigation-items", "navigation-items-large-rtl":
            VStack(spacing: 8) {
                KozmosNavigationItem(label: "Settings", placement: .side, action: { events.append("side") }) {
                    Image(systemName: "gearshape")
                }
                KozmosNavigationItem(label: "Home", placement: .top, action: { events.append("top") }) {
                    Image(systemName: "house")
                }
                KozmosNavigationItem(label: "Maps", placement: .rail, action: { events.append("rail") }) {
                    Image(systemName: "map")
                }
                .frame(width: 96)
            }
            .frame(width: 320)
            .largeRightToLeft(scenario == "navigation-items-large-rtl")
        case "bottom-navigation", "bottom-navigation-large-rtl":
            KozmosBottomNavigation(selection: $bottomSelection,
                items: [(icon: "map", title: "Map"), (icon: "magnifyingglass", title: "Search"), (icon: "person", title: "Profile")],
                onSelect: { events.append("tab \($0)") })
                .largeRightToLeft(scenario == "bottom-navigation-large-rtl")
        case "selection-controls", "selection-controls-large-rtl":
            // A radio, a checkbox and a switch with a label and without one;
            // without, the product names it, as it would.
            let radio = Binding(get: { radioChoice }, set: { radioChoice = $0; events.append("radio \($0)") })
            VStack(alignment: .leading, spacing: 0) {
                KozmosRadioGroup {
                    KozmosRadioGroupItem(value: "lift", label: "Lift", selection: radio)
                    KozmosRadioGroupItem(value: "ramp", label: "Ramp", selection: radio)
                    KozmosRadioGroupItem(value: "stairs", selection: radio).accessibilityLabel("Stairs")
                }
                KozmosCheckbox(checked: Binding(get: { checkboxOn }, set: { checkboxOn = $0; events.append("checkbox \($0)") }),
                    label: "Step-free")
                KozmosCheckbox(checked: Binding(get: { bareCheckboxOn }, set: { bareCheckboxOn = $0; events.append("bare checkbox \($0)") }))
                    .accessibilityLabel("Bare checkbox")
                KozmosSwitch(checked: Binding(get: { switchOn }, set: { switchOn = $0; events.append("switch \($0)") }),
                    label: "Announce turns")
                KozmosSwitch(checked: Binding(get: { bareSwitchOn }, set: { bareSwitchOn = $0; events.append("bare switch \($0)") }))
                    .accessibilityLabel("Bare switch")
            }
            .frame(width: 320, alignment: .leading)
            .largeRightToLeft(scenario == "selection-controls-large-rtl")
        case "accordion", "accordion-large-rtl":
            let open = Binding(get: { accordionOpen }, set: { accordionOpen = $0; events.append("open \($0 ?? "none")") })
            KozmosAccordion {
                KozmosAccordionItem {
                    KozmosAccordionTrigger(value: "hours", title: "Hours", selection: open)
                    KozmosAccordionContent(value: "hours", selection: open) { Text("Open 06:00 to 22:00") }
                }
            }
            .frame(width: 320)
            .largeRightToLeft(scenario == "accordion-large-rtl")
        case "tooltip", "tooltip-app":
            // Its own, or one its app holds: what it is told, and what its
            // app is asked for through the binding.
            let held = Binding(get: { tooltipShown }, set: { tooltipShown = $0; events.append("set \($0)") })
            Button("Map") { events.append("map") }
                .frame(width: 120, height: 60)
                .kozmosTooltip("Centre map", isPresented: scenario == "tooltip-app" ? held : nil) { events.append($0 ? "opened" : "closed") }
                .padding(.vertical, 60)
            Button("Show") { tooltipShown = true }.frame(height: 44)
            Button("Elsewhere") { events.append("elsewhere") }.frame(height: 44)
        case "floor-switcher", "floor-switcher-large-rtl":
            // A tooltip that is its button's hint, so a report of no hints
            // on the levels is not a walk that reads none.
            Button("Zoom in") {}.kozmosTooltip("Zooms the map in")
            // Room above the tile, so the column grows up over it, as it
            // does parked at the foot of a map.
            KozmosFloorSelector(floors: floorLevels.map { .init(id: $0.id, label: $0.label, shortLabel: $0.id) },
                selectedFloor: Binding(get: { shownFloor }, set: { shownFloor = $0; events.append("floor \($0)") }),
                variant: .collapsible)
                .padding(.top, 200)
                .largeRightToLeft(scenario == "floor-switcher-large-rtl")
                .environment(\.kozmosAnalytics, { event in
                    if event.eventName == "floor_selector_expanded" { reportFloorHints(waits: 40) }
                })
            Text(controlAccessibilityReport).accessibilityIdentifier("control-accessibility-report")
        case "rating-thumbs":
            KozmosRating(value: Binding(get: { thumbs }, set: { thumbs = $0; events.append("rating \($0)") }), variant: .thumbs)
        case "rating-small-thumbs":
            KozmosRating(value: Binding(get: { thumbs }, set: { thumbs = $0; events.append("rating \($0)") }), variant: .thumbs,
                         size: .sm, thumbsUpFirst: true)
        case "tree-chevron", "tree-chevron-end", "tree-chevron-rtl":
            // A checkable tree in a list that bleeds: a parent's chevron opens
            // it, and the rest of its row checks it.
            KozmosTree(nodes: [KozmosTreeNode(id: "west", value: "West Wing", children: [KozmosTreeNode(id: "cafe", value: "Cafe")])], bleed: 16,
                       selection: Binding(get: { treeChecked }, set: { _ in events.append("checked") }), checkable: true,
                       disclosurePosition: scenario == "tree-chevron-end" ? .end : .start)
                .frame(height: 200)
                .environment(\.layoutDirection, scenario == "tree-chevron-rtl" ? .rightToLeft : .leftToRight)
        case "tree-check-off", "tree-state-words":
            // Acme and Initech already have a role: their checks are off, and
            // Acme still opens (GAP-533).
            KozmosTree(nodes: [
                KozmosTreeNode(id: "acme", value: "Acme", children: [KozmosTreeNode(id: "acme-hq", value: "Acme HQ")], isCheckDisabled: true),
                KozmosTreeNode(id: "initech", value: "Initech", isCheckDisabled: true),
            ], selection: Binding(get: { treeChecked }, set: { treeChecked = $0; events.append("checked \($0.sorted().joined(separator: ","))") }),
                checkable: true,
                // The app's own words for a row's state (GAP-627).
                stateLabels: scenario == "tree-state-words"
                    ? KozmosTreeStateLabels(unchecked: "İşaretsiz", checkDisabled: "Değiştirilemez", expanded: "Açık", collapsed: "Kapalı")
                    : KozmosTreeStateLabels())
                .frame(height: 180)
        case "sliders":
            SlidersFixture { events.append($0) }
        case "charts":
            ChartsFixture()
        case "color-format", "color-format-disabled", "color-format-readonly":
            KozmosColorPicker(value: $colour, format: .hex, defaultOpen: true,
                disabled: scenario == "color-format-disabled", readOnly: scenario == "color-format-readonly",
                onFormatChange: { events.append("format \($0)") })
                .frame(width: 320)
        case "color-hue":
            // The painted hue, and a grey for it to be held on (GAP-604).
            KozmosColorPicker(value: Binding(get: { colour }, set: { colour = $0; events.append($0) }), presets: ["#808080"], defaultOpen: true)
                .frame(width: 338)
        case "color-square", "color-square-rtl", "color-square-sheet", "color-square-sheet-last":
            ColourSquareFixture(inSheet: scenario.hasPrefix("color-square-sheet"), isLast: scenario == "color-square-sheet-last", rightToLeft: scenario == "color-square-rtl")
        case _ where scenario.hasPrefix("route-points"):
            RoutePointsFixture(asks: Set(scenario.components(separatedBy: "-"))) { events.append($0) }
        case _ where scenario.hasPrefix("typed-"): TypedFieldFixture(kind: scenario.components(separatedBy: "-"))
        case "color-words":
            ColourWordsFixture()
        case "color-typed":
            // A hex typed in the field, with no panel (GAP-416).
            KozmosColorPicker(value: $colour, label: "Brand colour", format: .hex, required: true, placeholder: "#2563EB",
                              showPickerPanel: false)
            Text(colour.isEmpty ? "no colour" : colour).accessibilityIdentifier("colour")
        case "select-counts":
            // Options with a count, one with a count past a thousand, and
            // one without, in the system's own menu (GAP-164).
            let choice = Binding(get: { selectCategory }, set: { selectCategory = $0; events.append($0) })
            KozmosSelect {
                Text("Category")
            } content: {
                KozmosSelectItem(value: "gates", label: "Gates", count: 12, selection: choice)
                KozmosSelectItem(value: "cafes", label: "Cafes", count: 1234, selection: choice)
                KozmosSelectItem(value: "toilets", label: "Toilets", selection: choice)
            }
            Text(controlAccessibilityReport).accessibilityIdentifier("control-accessibility-report")
                // One poll per appearance, cancelled when the fixture goes.
                .task { await reportMenuWords() }
        case "select-disabled":
            // An option that is listed and cannot be chosen (GAP-451).
            let choice = Binding(get: { selectCategory }, set: { selectCategory = $0; events.append($0) })
            KozmosSelect(value: selectCategory, placeholder: "Choose", label: "Category") {
                KozmosSelectItem(value: "gates", label: "Gates", selection: choice)
                KozmosSelectItem(value: "cafes", label: "Cafes", count: 12, selection: choice, disabled: true)
                KozmosSelectItem(value: "toilets", label: "Toilets", selection: choice)
            }
        case "select-again", "select-again-mixed":
            // Gates is what the binding holds: chosen, or one of several (GAP-617).
            let choice = Binding(get: { selectCategory }, set: { selectCategory = $0; events.append($0) })
            KozmosSelect(value: "Gates", placeholder: "Choose", label: "Category", mixed: scenario == "select-again-mixed") {
                KozmosSelectItem(value: "gates", label: "Gates", selection: choice)
                KozmosSelectItem(value: "toilets", label: "Toilets", selection: choice)
            }
            .environment(\.kozmosAnalytics) { events.append($0.eventName) }
        case "menu-external", "context-menu-external":
            // An item that leaves the app beside one that stays, in the
            // system's menu: SwiftUI's Menu, or a long press's context menu.
            let content = KozmosMenuContent(items: [
                KozmosMenuItem(text: "Keyboard shortcuts"),
                KozmosMenuItem(text: "Help centre", external: true),
            ])
            if scenario == "menu-external" {
                KozmosMenu(title: "Help", content: content, onItemSelect: { events.append($0.text) })
            } else {
                Text("Gate A12")
                    .padding(24)
                    .kozmosContextMenu(content, onItemSelect: { events.append($0.text) })
            }
            Text(controlAccessibilityReport).accessibilityIdentifier("control-accessibility-report")
                // One poll per appearance, cancelled when the fixture goes.
                .task { await reportMenuItems() }
        case "menu-disabled", "context-menu-disabled-item":
            // One item of a menu, and one of its submenus, that are listed and
            // cannot be chosen (GAP-437, GAP-419).
            let content = KozmosMenuContent(items: [
                KozmosMenuItem(text: "Rename", disabled: true),
                KozmosMenuItem(text: "Move to", submenuItems: ["Level 1"], disabled: true),
                KozmosMenuItem(text: "Delete"),
            ], contentType: .submenu)
            if scenario == "menu-disabled" {
                KozmosMenu(title: "Options", content: content) { events.append($0.text) }
            } else {
                Text("Gate A12").padding(24).kozmosContextMenu(content) { events.append($0.text) }
            }
        case "menu-submenu":
            KozmosMenu(title: "Options", content: KozmosMenuContent(items: [
                KozmosMenuItem(text: "Move to", submenuItems: ["Level 1"]), KozmosMenuItem(text: "Delete"),
            ], contentType: .submenu)) { events.append($0.text) }
        case "split-button":
            KozmosSplitButton(label: "Save", mainAction: { events.append("save") }, items: [
                .action("Save a copy") { events.append("copy") }, .action("Export", disabled: true) { events.append("export") },
            ])
        case "menus-off":
            // A menu that cannot be opened, and a view whose context menu is
            // off until the app turns it on; the button in it still works.
            let content = KozmosMenuContent(items: [KozmosMenuItem(text: "Copy gate")])
            KozmosMenu(title: "Options", content: content, disabled: true) { events.append($0.text) }
            Button("Gate A12") { events.append("gate") }.padding(24)
                .kozmosContextMenu(content, disabled: !replaced) { events.append($0.text) }
            Button("Turn on") { replaced = true }
        case "sheet-header":
            Button("Open sheet") { replaced = true }
                .kozmosBottomSheet(isPresented: $replaced, dismissible: false, title: "Reception", showsCloseButton: true) {
                    ScrollView {
                        VStack(alignment: .leading) { ForEach(1..<30) { KozmosText("Desk \($0)") } }.padding()
                    }
                }
        case "own-sheet", "own-sheet-refused", "own-sheet-field", "own-sheet-drags", "own-sheet-over", "own-sheet-pickers":
            OwnSheetFixture(kind: scenario) { events.append($0) }
        case "toast", "toast-stays", "toast-rtl":
            ToastFixture(time: scenario == "toast" ? 3 : nil) { events.append($0) }
                .environment(\.layoutDirection, scenario == "toast-rtl" ? .rightToLeft : .leftToRight)
        case "sidebar-collapsible", "sidebar-still", "sidebar-reduced":
            SidebarMotionFixture(collapsible: scenario != "sidebar-still", reduced: scenario == "sidebar-reduced")
        case "table-sorting":
            TableSortingFixture { events.append($0) }
        case "tree-held", "tree-refused":
            TreeHeldFixture(refuses: scenario == "tree-refused") { events.append($0) }
        case "tree-actions", "tree-actions-auto":
            TreeActionsFixture(auto: scenario == "tree-actions-auto") { events.append($0) }
        case "accordion-stays-open":
            AccordionStaysOpenFixture()
        case "menu-checked", "menu-chosen":
            // A menu of items that are on or off, and one where one of several
            // is chosen: what VoiceOver is told, beside the mark drawn.
            let checked = scenario == "menu-checked"
            KozmosMenu(title: "Show", content: KozmosMenuContent(items: [
                KozmosMenuItem(text: "Lifts", isChecked: checked, isSelected: !checked),
                KozmosMenuItem(text: "Stairs"),
            ], contentType: checked ? .checkbox : .radio), onItemSelect: { events.append($0.text) })
            Text(controlAccessibilityReport).accessibilityIdentifier("control-accessibility-report")
                .task {
                    await reportMenuItems(["Lifts", "Stairs"]) { $0.accessibilityTraits.contains(.selected) ? "selected" : "not selected" }
                }
        default:
            Text("Unknown fixture: \(scenario)")
        }
    }
}

/// GAP-615: the open colour picker in a page that scrolls, as an app has it in
/// its settings, or in a sheet. What the app has is written over it: the
/// colour and the opacity, how often the colour changed, how often the event
/// told of it, and for how long before the last of those a finger had it.
/// A route whose points are places (decision 345), and a small app's side of
/// it: what it holds, and what it does when the group asks. Two points, or
/// "stop" and "stops" between them; "open" with a search open from the start,
/// "fixed" with an app that moves nothing, "page" in a page that scrolls,
/// "small" on a phone 320 wide, "large" at the largest text, "rtl".
private struct RoutePointsFixture: View {
    let asks: Set<String>
    let told: (String) -> Void
    @State private var points: [KozmosRoutePoint]
    @State private var editing: String?
    @State private var query = ""

    private static let places = [
        KozmosListboxOption(value: "door", label: "Door 6", description: "Ground floor"),
        KozmosListboxOption(value: "coffee", label: "Coffee", description: "Ground floor", trailing: "+1 min", group: "On your way"),
        KozmosListboxOption(value: "pharmacy", label: "Pharmacy", description: "Ground floor", trailing: "+2 min", group: "On your way"),
        KozmosListboxOption(value: "library", label: "Library", description: "Level 2", trailing: "+3 min", group: "On your way"),
        KozmosListboxOption(value: "hall", label: "Dining Hall", description: "Level 2"),
    ]

    private static func point(_ id: String, _ place: String) -> KozmosRoutePoint {
        let place = places.first { $0.value == place }!
        return KozmosRoutePoint(id: id, value: place.label, description: place.description)
    }

    init(asks: Set<String>, told: @escaping (String) -> Void) {
        self.asks = asks
        self.told = told
        let stops = asks.contains("stops") ? [Self.point("coffee", "coffee"), Self.point("library", "library")]
            : asks.contains("stop") ? [Self.point("coffee", "coffee")] : []
        _points = State(initialValue: [Self.point("from", "door")] + stops + [Self.point("to", "hall")])
        _editing = State(initialValue: asks.contains("open") ? "from" : nil)
    }

    private var options: [KozmosListboxOption] {
        let words = query.trimmingCharacters(in: .whitespaces).lowercased()
        guard !words.isEmpty else { return Self.places.filter { $0.group != nil } }
        return Self.places.filter { $0.label.lowercased().contains(words) }.map {
            KozmosListboxOption(value: $0.value, label: $0.label, description: $0.description, trailing: $0.trailing)
        }
    }

    private func close() { editing = nil; query = "" }

    private var group: some View {
        KozmosRoutingInputGroup(
            points: points, presentation: .hosted, editingPointId: editing, query: query, options: options,
            statusText: query.isEmpty || !options.isEmpty ? nil : "No place found",
            onPointChange: { _, words in query = words },
            onEditPoint: { told("edit \($0)"); editing = $0; query = "" },
            onSelectPlace: { id, place in
                told("choose \(place.value)")
                points = points.map { $0.id == id ? Self.point(id, place.value) : $0 }
                close()
            },
            onCancelEdit: { id in
                told("cancel \(id)")
                points.removeAll { $0.id == id && $0.value.isEmpty }
                close()
            },
            onSwap: { told("swap"); points.reverse() },
            onAddPoint: {
                told("add")
                points.insert(KozmosRoutePoint(id: "new", value: ""), at: points.count - 1)
                editing = "new"
            },
            onRemovePoint: { id in told("remove \(id)"); points.removeAll { $0.id == id } },
            onMovePoint: { id, index in
                told("move \(id) \(index)")
                guard !asks.contains("fixed"), let from = points.firstIndex(where: { $0.id == id }) else { return }
                points.insert(points.remove(at: from), at: index)
            }
        )
    }

    private var panel: some View {
        KozmosRouteSetupPanel(ready: true, title: editing == nil ? "Directions" : "Choose a place", continueLabel: "Show route",
                              presentation: .standalone, onContinue: editing == nil ? { told("show") } : nil, onClose: { told("close") }) { group }
            .environment(\.layoutDirection, asks.contains("rtl") ? .rightToLeft : .leftToRight)
    }

    var body: some View {
        // What the app holds, in order.
        Text(points.map(\.id).joined(separator: " ")).accessibilityIdentifier("route-order").font(.caption)
        if asks.contains("page") {
            ScrollView {
                VStack {
                    ForEach(1..<16) { Text("Over \($0)").frame(height: 30) }
                    panel
                    ForEach(1..<16) { Text("Under \($0)").frame(height: 30) }
                }
            }
        } else if asks.contains("large") {
            ScrollView { panel }.frame(width: 320).environment(\.dynamicTypeSize, .accessibility5)
        } else {
            panel.frame(width: asks.contains("small") ? 320 : nil)
        }
    }
}

private struct ColourSquareFixture: View {
    let inSheet: Bool
    /// Nothing under it, and no presets in it.
    let isLast: Bool
    let rightToLeft: Bool
    @State private var colour = "#135BEC"
    @State private var alpha = 100.0
    @State private var changes = 0
    @State private var told = 0
    @State private var last = "none"
    @State private var first: Date?
    @State private var held = 0.0
    @State private var shown = false
    @FocusState private var keyboard: Bool

    var body: some View {
        if inSheet {
            Button("Open sheet") { shown = true }
                .kozmosBottomSheet(isPresented: $shown, title: "Colour", showsCloseButton: true) { page }
        } else {
            page
        }
    }

    private var page: some View {
        VStack {
            HStack {
                Text("\(colour) \(Int(alpha)) changes \(changes) told \(told) last \(last) held \(Int(held * 10))").accessibilityIdentifier("colour-state")
                Button("Keyboard") { keyboard = true }
            }
            .font(.caption)
            ScrollView {
                VStack {
                    ForEach(1..<4) { Text("Over \($0)") }
                    KozmosColorPicker(value: Binding(get: { colour }, set: { next in
                        if first == nil { first = Date() }
                        changes += 1
                        colour = next
                    }), alpha: $alpha, label: "Brand colour", presets: isLast ? [] : ["#808080"], defaultOpen: true)
                    .focused($keyboard)
                    .environment(\.kozmosAnalytics) { event in
                        guard event.eventName == "color_changed", case .string(let value)? = event.properties?["value"] else { return }
                        told += 1
                        last = value
                        held = first.map { Date().timeIntervalSince($0) } ?? 0
                        first = nil
                    }
                    .environment(\.layoutDirection, rightToLeft ? .rightToLeft : .leftToRight)
                    if !isLast { ForEach(1..<40) { Text("Under \($0)") } }
                }
                .padding(.horizontal, inSheet ? 16 : 0)
            }
        }
    }
}

/// GAP-623: every word of the colour picker's own its name after an "Ω", so
/// that one left in English is seen, in a picker and in its field alone.
private struct ColourWordsFixture: View {
    @State private var colour = "#135BEC"
    private let words = KozmosColorPickerLabels(
        area: "Ωarea", areaValue: { "ΩareaValue \($0) \($1)" }, lighter: "Ωlighter", darker: "Ωdarker", moreSaturated: "ΩmoreSaturated",
        lessSaturated: "ΩlessSaturated", done: "Ωdone", field: "Ωfield", show: "Ωshow", hide: "Ωhide", hue: "Ωhue", opacity: "Ωopacity",
        format: "Ωformat", palette: "Ωpalette", hexValue: "ΩhexValue", redValue: "ΩredValue", greenValue: "ΩgreenValue",
        blueValue: "ΩblueValue", hueValue: "ΩhueValue", saturationValue: "ΩsaturationValue", lightnessValue: "ΩlightnessValue",
        opacityValue: "ΩopacityValue", preset: { "Ωpreset \($0)" }
    )

    var body: some View {
        ScrollView {
            VStack {
                KozmosColorPicker(value: $colour, showPickerPanel: false, labels: words)
                KozmosColorPicker(value: $colour, paletteLabel: "ΩpaletteLabel", presets: ["#808080"], defaultOpen: true, labels: words)
            }
        }
    }
}

/// GAP-454, GAP-568: sliders at the top of a page that scrolls, as an app has
/// them in its settings. One of one value with its bubble, one of two, two
/// that stand on one point, and one by tens in a language read from the right.
/// Each is reported once it is told, in whole numbers.
private struct SlidersFixture: View {
    let event: (String) -> Void
    @State private var volume = 50.0
    @State private var price = 30.0...70.0
    @State private var meet = [50.0, 50.0]
    @State private var depth = 50.0
    /// Which of them has the keyboard, the app's to give.
    @FocusState private var keyboard: String?

    private static func whole(_ value: Double) -> String { "\(Int(value.rounded()))" }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 40) {
                KozmosSlider(value: $volume, range: 0...100, label: "Volume", formatValue: { Self.whole($0) + "%" }, showValueTooltip: true) {
                    event("volume " + Self.whole($0))
                }
                .focused($keyboard, equals: "volume")
                KozmosSlider(value: $price, range: 0...100, label: "Price", formatValue: Self.whole, thumbLabels: ["Least", "Most"]) {
                    event("price \(Self.whole($0.lowerBound)) \(Self.whole($0.upperBound))")
                }
                KozmosSlider(values: $meet, range: 0...100, label: "Meet", formatValue: Self.whole, thumbLabels: ["First", "Second"]) {
                    event("meet " + $0.map(Self.whole).joined(separator: " "))
                }
                KozmosSlider(value: $depth, range: 0...100, label: "Depth", formatValue: Self.whole, step: 10) { event("depth " + Self.whole($0)) }
                    .focused($keyboard, equals: "depth")
                    .environment(\.layoutDirection, .rightToLeft)
                ForEach(1..<40) { Text("Row \($0)") }
            }
            .padding(.top, 40)
        }
        HStack {
            Button("Keyboard to volume") { keyboard = "volume" }
            Button("Keyboard to depth") { keyboard = "depth" }
        }
    }
}

/// GAP-038: charts on a page that scrolls: bars that stand, a donut with its
/// names under it, bars that lie, and bars read from the right.
private struct ChartsFixture: View {
    /// Which of them has the keyboard, the app's to give.
    @FocusState private var keyboard: String?

    private let week = zip(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], [820.0, 940, 1010, 980, 1260, 640, 410])
        .map { KozmosChartPoint(id: $0, label: $0, values: ["visits": $1]) }
    private let visits = [KozmosChartSeries(id: "visits", label: "Visits")]
    private let levels = [
        KozmosDonutPart(id: "published", label: "Published", value: 11, tone: .success),
        KozmosDonutPart(id: "review", label: "In review", value: 4, tone: .alert),
        KozmosDonutPart(id: "failed", label: "Failed", value: 2, tone: .danger),
        KozmosDonutPart(id: "none", label: "Not started", value: 3, tone: .neutral),
    ]

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 32) {
                KozmosBarChart(data: week, series: visits, label: "Standing").focused($keyboard, equals: "standing")
                KozmosDonutChart(parts: levels, label: "Donut", totalLabel: "levels").focused($keyboard, equals: "donut").frame(width: 240)
                KozmosBarChart(data: week, series: visits, label: "Turned").focused($keyboard, equals: "turned")
                    .environment(\.layoutDirection, .rightToLeft)
                KozmosBarChart(data: week, series: visits, label: "Lying", direction: .along)
                ForEach(1..<40) { Text("Row \($0)") }
            }
            .padding(20)
        }
        .environment(\.locale, Locale(identifier: "en_US"))
        HStack {
            Button("Keyboard to standing") { keyboard = "standing" }
            Button("Keyboard to donut") { keyboard = "donut" }
            Button("Keyboard to turned") { keyboard = "turned" }
        }
        .font(.caption)
    }
}

/// Decision 293: three result groups, of 12, 250 and 12 members, in a list
/// that scrolls: in the shell's sheet, whose detent is reported each time it
/// changes, or on its own.
private struct ResultGroupsFixture: View {
    let sheet: Bool
    let event: (String) -> Void
    @State private var detent = KozmosMapPanelDetent.medium

    private static let groups = [12, 250, 12].enumerated().map { group, count in
        (0..<count).map { index in
            KozmosPOIResultListItem(poi: .init(id: "\(group)-\(index)", name: "Phone Pod \(group)-\(index)"),
                                    result: .init(poiId: "\(group)-\(index)", resultIndex: index + 1))
        }
    }

    private var list: some View {
        VStack(spacing: 12) {
            ForEach(Self.groups.indices, id: \.self) { group in
                KozmosPOIResultGroup(items: Self.groups[group], label: "Group \(group)", onSelect: { event("select \($0)") })
            }
        }
        .padding(.horizontal, 16)
    }

    var body: some View {
        if sheet {
            KozmosAdaptiveMapShell(
                panelDetent: Binding(get: { detent }, set: { detent = $0; event($0 == .large ? "large" : "medium") }),
                panelDetents: [.medium, .large],
                map: { Color.clear }, mapStatusContent: { EmptyView() }, controls: { EmptyView() }, topBar: { EmptyView() },
                panel: { KozmosPanelScrollView { list } })
        } else {
            ScrollView { list }
        }
    }
}

/// GAP-442: sixty results, one chosen at once or a second and a half later,
/// and how the list moved: `<moves> <moves back> <moves under a still finger>
/// <points moved> <the longest move, in points> <the time that one had: from
/// the frame before it, in ms>`.
private struct ResultListScrollFixture: View {
    @State private var chosen: String?
    private static let still = [0, 0, 0, 0, 0, 0]
    @State private var moves = Self.still
    @State private var watch: NSKeyValueObservation?
    @State private var frames = FrameTimes()

    private let items: [KozmosPOIResultListEntry] = (0..<60).map { index in
        let result = { (id: String) in
            KozmosPOIResultListItem(poi: .init(id: id, name: "Pod \(id)"), result: .init(poiId: id, resultIndex: index + 1, actions: [.init(action: .navigate, label: "Go", primary: true)]))
        }
        return index == 50 ? .group(.init(id: "group", items: (0..<20).map { result("in \($0)") }, defaultExpanded: true)) : .result(result("\(index)"))
    }

    var body: some View {
        VStack(spacing: 8) {
            HStack {
                ForEach(["40", "2", "in 15"], id: \.self) { id in Button("Choose \(id)") { moves = Self.still; chosen = id } }
                Button("Later") { moves = Self.still; DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { chosen = "30" } }
            }
            Text(moves.map(String.init).joined(separator: " ")).accessibilityIdentifier("list-moves")
            ScrollView {
                KozmosPOIResultList(items: items, resultCountLabel: "60 results", selectedPoiId: chosen, onSelect: { chosen = $0 },
                                    onAction: { _, _ in }, scrollSelectedIntoView: true, header: { Text("Hours may differ today.").frame(maxWidth: .infinity, minHeight: 90) })
                    .background(ScrollerFinder { list in
                        var last = list.contentOffset.y
                        watch = list.observe(\.contentOffset) { list, _ in
                            MainActor.assumeIsolated {
                                let now = list.contentOffset.y
                                guard now != last else { return }
                                moves[0] += 1
                                if (chosen == "2") != (now < last) { moves[1] += 1 }
                                if list.isTracking { moves[2] += 1 }
                                moves[3] += Int(abs(now - last))
                                if Int(abs(now - last)) > moves[4] {
                                    moves[4] = Int(abs(now - last))
                                    moves[5] = Int(1000 * (CACurrentMediaTime() - frames.before))
                                }
                                last = now
                            }
                        }
                    })
            }
            .accessibilityIdentifier("results")
        }
    }
}

/// When the app drew its last two frames: a machine that stalls draws one late.
@MainActor
private final class FrameTimes: NSObject {
    private(set) var before = CACurrentMediaTime()
    private var last = CACurrentMediaTime()

    override init() {
        super.init()
        CADisplayLink(target: self, selector: #selector(frame)).add(to: .main, forMode: .common)
    }

    @objc private func frame() {
        before = last
        last = CACurrentMediaTime()
    }
}

/// Finds the scroll view round what it is behind.
private struct ScrollerFinder: UIViewRepresentable {
    let found: (UIScrollView) -> Void

    final class Finder: UIView {
        var found: ((UIScrollView) -> Void)?
        override func didMoveToWindow() {
            super.didMoveToWindow()
            var above = superview
            while let view = above, !(view is UIScrollView) { above = view.superview }
            guard window != nil, let list = above as? UIScrollView else { return }
            DispatchQueue.main.async { [found] in found?(list) }
        }
    }

    func makeUIView(context: Context) -> Finder { Finder() }
    func updateUIView(_ view: Finder, context: Context) { view.found = found }
}

/// GAP-404: a shell that fills the screen, a field in its sheet, and each
/// layout it tells of as `<how> <map width>x<map height> <panel height>`.
private struct ShellLayoutFixture: View {
    @State private var detent = KozmosMapPanelDetent.medium
    @State private var words = ""
    @State private var told: [String] = []

    var body: some View {
        VStack(spacing: 4) {
            KozmosAdaptiveMapShell(
                panelDetent: $detent, panelDetents: [.medium, .large],
                panelHandleLabel: "Resize the places", panelPresentation: .bottom,
                onLayoutChange: {
                    told.append("\($0.presentation.rawValue) \(Int($0.mapBounds.width))x\(Int($0.mapBounds.height)) \(Int($0.panelBounds?.height ?? 0))")
                },
                map: { Color.yellow }, panel: { TextField("Search", text: $words).padding(16) })
            Text(told.joined(separator: "|")).font(.system(size: 4)).lineLimit(1).frame(height: 8).accessibilityIdentifier("told-layouts")
        }
    }
}

private struct ContentSheetFixture: View {
    let event: (String) -> Void
    @State private var detent = KozmosMapPanelDetent.content

    var body: some View {
        KozmosAdaptiveMapShell(
            panelDetent: Binding(get: { detent }, set: { detent = $0; event($0 == .content ? "content" : "collapsed") }),
            panelDetents: [.collapsed, .content],
            map: { Color.white.contentShape(Rectangle()).onTapGesture { event("map") } },
            panel: { Color.teal.frame(height: 180) })
            .environment(\.horizontalSizeClass, .compact)
            .frame(height: 560)
    }
}

private struct SheetCornerFixture: View {
    let event: (String) -> Void
    @State private var detent = KozmosMapPanelDetent.medium

    var body: some View {
        KozmosAdaptiveMapShell(
            panelDetent: Binding(get: { detent }, set: { detent = $0; event($0 == .large ? "large" : "medium") }),
            panelDetents: [.medium, .large],
            attribution: AnyView(KozmosMapAttribution(
                credits: [.init(id: "osm", label: "© OpenStreetMap contributors and the other makers of this map", href: "https://example.com/osm")],
                showCredits: true)),
            map: { Color.white.contentShape(Rectangle()).onTapGesture { event("map") } },
            panel: {
                KozmosPOIDetailPanel(
                    poi: .init(id: "cafe", name: "Café", floorLabel: "Level 1", actions: [.favourite, .bookmark, .navigate]),
                    actionLabels: [.navigate: "Go", .favourite: "Favourite", .bookmark: "Save"],
                    onAction: { action, _ in event(action.rawValue) }, onClose: { event("close") }, presentation: .sheet)
            })
            .environment(\.horizontalSizeClass, .compact)
            .environment(\.openURL, OpenURLAction { event("credit \($0.lastPathComponent)"); return .handled })
            .frame(height: 560)
    }
}

/// GAP-384: Kozmos's Popover on one of React's sides of an anchor in the
/// middle of the screen, with room for it on every side. "-rtl" runs the
/// fixture right to left in SwiftUI's environment; launched with the
/// system's right-to-left arguments the app itself runs right to left. The
/// direction the anchor is laid out in is shown, so a test knows which ran.
private struct PopoverSideFixture: View {
    let mode: String

    var body: some View {
        let name = mode.dropFirst("popover-".count).split(separator: "-").first.map(String.init) ?? ""
        PopoverSideAnchor(side: KozmosPopoverSide(rawValue: name) ?? .top)
            .transformEnvironment(\.layoutDirection) { if mode.hasSuffix("-rtl") { $0 = .rightToLeft } }
            .frame(maxWidth: .infinity, minHeight: 560)
    }
}

/// GAP-385: Kozmos's Popover on the side of its anchor that is nearest its
/// screen's edge, where its body, 240 by 200, has no room; "-tall" has it 1200
/// tall, with room on neither, the anchor nearer the top. "-held" is open as it
/// appears.
private struct PopoverEdgeFixture: View {
    let mode: String
    @State private var open: Bool

    init(mode: String) {
        self.mode = mode
        _open = State(initialValue: mode.hasSuffix("-held"))
    }

    var body: some View {
        let side = KozmosPopoverSide(rawValue: String(mode.split(separator: "-")[1])) ?? .top
        let rtl = mode.hasSuffix("-rtl")
        // Leading and trailing swap right to left; the side is the screen's.
        let edge: Alignment = side == .top ? .top : side == .bottom ? .bottom : (side == .left) != rtl ? .leading : .trailing
        Color.clear
            .overlay(alignment: edge) {
                Button("Anchor") { open = true }
                    .frame(width: 80, height: 44)
                    .kozmosPopover(isPresented: $open, side: side) {
                        // A box, whose frame is read, where a word's is its glyphs'.
                        Color.yellow.frame(width: side == .left || side == .right ? 240 : 100, height: mode.hasSuffix("-tall") ? 1200 : 200)
                            .accessibilityElement().accessibilityLabel("Body")
                            .accessibilityIdentifier("popover-body")
                    }
            }
            .padding(8)
            .ignoresSafeArea(edges: .bottom)
            .frame(maxWidth: .infinity, minHeight: 700)
            .environment(\.layoutDirection, rtl ? .rightToLeft : .leftToRight)
    }
}

private struct PopoverSideAnchor: View {
    let side: KozmosPopoverSide
    @Environment(\.layoutDirection) private var direction
    @State private var open = false

    var body: some View {
        VStack {
            Text(direction == .rightToLeft ? "right to left" : "left to right")
                .accessibilityIdentifier("popover-direction")
            Spacer()
            Button("Anchor") { open = true }
                .frame(width: 80, height: 44)
                .kozmosPopover(isPresented: $open, side: side) {
                    Text("Body").frame(width: 100, height: 60).accessibilityIdentifier("popover-body")
                }
            Spacer()
        }
    }
}

/// Decision 258's pickers, whose panels UIKit presents in a popover: in a
/// real app, as the package's tests, which run in no app, see no
/// presentation finish. A date, a range or a time, in UTC and US English,
/// on 25 May 2026 with 22 May as today; "-largest" is launched at the
/// largest text size, "time-picker-largest" with its field in the middle of
/// the screen. "-held-open" is disabled (the range read only) and held
/// open by its caller, "-locks" turns disabled 4 seconds after it opens (a
/// tap's XCUI call returns only once the app is still, and a second had
/// gone by then), and
/// "date-range-picker-controlled" is a range whose caller holds `open` and
/// closes it on a start alone; "-mixed" is mixed, its dates at 12:00;
/// "date-picker-closed" closes the weekends; "calendar-read-only" is a
/// read-only calendar alone on the screen, taking the keyboard's focus, its
/// month changes reported. Each opening, closing and choice is reported, a
/// date in ISO's words.
private struct TemporalFixture: View {
    let mode: String
    let event: (String) -> Void
    @State private var date = TemporalFixture.day(25)
    @State private var end = TemporalFixture.day(29)
    @State private var time = TemporalFixture.day(25, hour: 21)

    private static let utc = TimeZone(identifier: "UTC")!

    static func day(_ day: Int, hour: Int = 12) -> Date {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = utc
        return calendar.date(from: DateComponents(year: 2026, month: 5, day: day, hour: hour))!
    }

    private static func words(_ date: Date?) -> String {
        date.map { $0.formatted(Date.ISO8601FormatStyle(timeZone: utc)) } ?? "none"
    }

    private static var gregorian: Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = utc
        return calendar
    }

    /// A month as "2026-06".
    private static func month(_ date: Date) -> String {
        let parts = gregorian.dateComponents([.year, .month], from: date)
        return String(format: "%04d-%02d", parts.year ?? 0, parts.month ?? 0)
    }

    private static func weekend(_ date: Date) -> Bool {
        [1, 7].contains(gregorian.component(.weekday, from: date))
    }

    @State private var locked = false
    @State private var held = false

    private func opened(_ open: Bool) {
        event(open ? "open" : "close")
        // "-locks": the caller turns the field disabled while it is open.
        if open, mode.hasSuffix("-locks") {
            DispatchQueue.main.asyncAfter(deadline: .now() + 4) {
                locked = true
                event("locked")
            }
        }
    }

    /// "date-range-picker-value": the range as one value, empty at first.
    @State private var stay = KozmosDateRangeValue()

    private var heldOpen: Bool { mode.hasSuffix("-held-open") }

    private func range(_ value: KozmosDateRangeValue) {
        event("range \(Self.words(value.start)) \(Self.words(value.end))")
        // "-controlled": the caller closes the panel on a start alone.
        if mode == "date-range-picker-controlled", value.end == nil { held = false }
    }

    var body: some View {
        Group {
            switch mode {
            case "date-range-picker", "date-range-picker-locks", "date-range-picker-mixed":
                KozmosDateRangePicker(
                    startDate: $date, endDate: $end, label: "Stay", disabled: locked,
                    mixed: mode == "date-range-picker-mixed", today: Self.day(22),
                    onOpenChange: opened, onValueChange: range
                )
            case "date-range-picker-value":
                KozmosDateRangePicker(value: $stay, label: "Stay", today: Self.day(22),
                                      onOpenChange: opened, onValueChange: range)
                Text("\(Self.words(stay.start)) \(Self.words(stay.end))").accessibilityIdentifier("stay")
            case "date-range-picker-held-open":
                KozmosDateRangePicker(
                    startDate: $date, endDate: $end, label: "Stay", readOnly: true, today: Self.day(22),
                    defaultOpen: true, onOpenChange: opened, onValueChange: range
                )
            case "date-range-picker-controlled":
                KozmosDateRangePicker(
                    startDate: $date, endDate: $end, label: "Stay", today: Self.day(22), open: $held,
                    onOpenChange: opened, onValueChange: range
                )
            case "time-picker", "time-picker-locks", "time-picker-held-open":
                KozmosTimePicker(selection: $time, label: "Opens at", disabled: locked || heldOpen, hourCycle: .h23,
                                 defaultOpen: heldOpen, onOpenChange: opened,
                                 onValueChange: { event("time \(Self.words($0))") })
            case "calendar-read-only":
                KozmosCalendar(selection: $date, readOnly: true, onMonthChange: { event("month \(Self.month($0))") },
                               today: Self.day(22), autoFocus: true)
            case "time-picker-largest":
                // In the middle of the screen: the list has less room than
                // its 16 rem on either side of it.
                VStack {
                    Spacer()
                    KozmosTimePicker(selection: $time, label: "Opens at", hourCycle: .h23, onOpenChange: opened,
                                     onValueChange: { event("time \(Self.words($0))") })
                    Spacer()
                }
                .frame(minHeight: 640)
            default:
                KozmosDatePicker(selection: $date, label: "Visit date", disabled: locked || heldOpen,
                                 mixed: mode == "date-picker-mixed",
                                 isDateUnavailable: mode == "date-picker-closed" ? Self.weekend : nil, today: Self.day(22),
                                 open: heldOpen ? .constant(true) : nil, onOpenChange: opened,
                                 onValueChange: { event("value \(Self.words($0))") })
            }
        }
        .environment(\.timeZone, Self.utc)
        .environment(\.locale, Locale(identifier: "en_US"))
    }
}

/// Escape in a clearable Search (GAP-161), on the screen, in a sheet and in a
/// popover. A field that holds text is cleared; an empty one leaves the key to
/// what holds it. Each logs its clears, and the sheet and popover their
/// dismissal.
private struct SearchEscapeFixture: View {
    let mode: String
    let event: (String) -> Void
    @State private var full = "Gate 12"
    @State private var empty = ""
    @State private var presented = false
    @State private var log: [String] = []

    private func note(_ name: String) {
        log.append(name)
        event(name)
    }

    private var logText: String { log.isEmpty ? "none" : log.joined(separator: "|") }
    @ObservedObject private var keys = KeyEventLog.shared

    private var fields: some View {
        VStack(spacing: 12) {
            KozmosSearch(text: $full, placeholder: "Full search", clearable: true,
                         onClear: { note("clear full") })
            KozmosSearch(text: $empty, placeholder: "Empty search", clearable: true,
                         onClear: { note("clear empty") })
            Text(full.isEmpty ? "empty" : full).accessibilityIdentifier("search-query")
            Text(logText).accessibilityIdentifier("escape-events")
            Text(keys.text).font(.caption2).accessibilityIdentifier("key-events")
        }
        .padding(16)
        .frame(width: 320)
    }

    var body: some View {
        switch mode {
        case "search-escape-sheet":
            VStack {
                Button("Open") { presented = true }
                Text(logText).accessibilityIdentifier("presenter-events")
            }
            .sheet(isPresented: $presented, onDismiss: { note("dismissed") }) { fields }
            .onAppear { KeyEventLog.shared.install() }
        case "search-escape-own-sheet":
            VStack {
                Button("Open") { presented = true }
                Text(logText).accessibilityIdentifier("presenter-events")
            }
            .kozmosBottomSheet(isPresented: $presented, title: "Search") { fields }
            .onChange(of: presented) { if !$0 { note("dismissed") } }
            .onAppear { KeyEventLog.shared.install() }
        case "search-escape-popover":
            VStack {
                Button("Open") { presented = true }
                Text(logText).accessibilityIdentifier("presenter-events")
            }
            .popover(isPresented: $presented, attachmentAnchor: .rect(.bounds), arrowEdge: .top) { fields.compactPopover() }
            .onChange(of: presented) { if !$0 { note("dismissed") } }
            .onAppear { KeyEventLog.shared.install() }
        default:
            fields.onAppear { KeyEventLog.shared.install() }
        }
    }
}

/// GAP-417: a Combobox whose list opens over the page, in a page that scrolls,
/// with a button of the page's where the list goes. "-sheet", the page is in a
/// sheet; "-low", the field is near the foot of the screen; "-keys", a
/// hardware keyboard's keys are heard and the on-screen one kept down.
/// A field that picks one of a tree, a control under it that its list covers,
/// and what it tells analytics.
private struct TreeSelectFixture: View {
    let leavesOnly: Bool
    let event: (String) -> Void
    @State private var value = "clinic"

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            KozmosTreeSelect(nodes: [
                KozmosTreeNode(id: "aviation", value: "Aviation"),
                KozmosTreeNode(id: "healthcare", value: "Healthcare", children: [
                    KozmosTreeNode(id: "clinic", value: "Clinic"), KozmosTreeNode(id: "hospital", value: "Hospital", isDisabled: true),
                ]),
                KozmosTreeNode(id: "retail", value: "Retail", children: [KozmosTreeNode(id: "mall", value: "Mall")]),
            ], value: Binding(get: { value }, set: { value = $0; event("value \($0)") }), leavesOnly: leavesOnly, label: "Client type")
                .environment(\.kozmosAnalytics) { if $0.component == "TreeSelect" { event($0.eventName) } }
            Button("Under") { event("under") }.frame(width: 320, height: 44)
            Spacer()
        }
        .padding(16)
        .onAppear { KeyEventLog.shared.install() }
    }
}

private struct OverlaidCombobox: View {
    let mode: String
    let event: (String) -> Void
    @State private var query: String
    /// "combobox-overlay-choice": the field starts on a choice, and holds it.
    @State private var choice: String
    @State private var note = ""
    @State private var presented = false
    @State private var heard: [String] = []

    init(mode: String, event: @escaping (String) -> Void) {
        self.mode = mode
        self.event = event
        _query = State(initialValue: mode == "combobox-overlay-choice" ? "Security" : "")
        _choice = State(initialValue: mode == "combobox-overlay-choice" ? "security" : "")
    }

    var body: some View {
        if mode == "combobox-overlay-sheet" {
            Button("Open") { presented = true }
                .sheet(isPresented: $presented) {
                    page
                    Text(heard.joined(separator: "|")).accessibilityIdentifier("sheet-events")
                }
        } else {
            page.onAppear { if ["combobox-overlay-keys", "combobox-overlay-commands", "combobox-overlay-choice"].contains(mode) { KeyEventLog.shared.install() } }
        }
    }

    private var page: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                if mode == "combobox-overlay-low" { Color.clear.frame(height: 480) }
                KozmosCombobox(value: Binding(get: { choice }, set: {
                        if mode == "combobox-overlay-choice" { choice = $0 }
                        tell("select \($0)")
                    }), inputValue: $query,
                    options: ["Lobby", "Gate 12", "Gate 14", "Security", "Lost property", "Prayer room", "Toilets"].map {
                        .init(value: $0.lowercased(), label: $0, disabled: $0 == "Gate 14")
                    }, label: "From", clearable: false,
                    popupActions: mode == "combobox-overlay-commands" ? [.init(id: "map", label: "Choose on the map") { tell("command") }] : [],
                    popupLayout: .overlay)
                Button("Under") { tell("under") }.frame(width: 320, height: 44)
                TextField("Note", text: $note).textFieldStyle(.roundedBorder)
                Color.clear.frame(height: 200)
                Button("Elsewhere") { tell("elsewhere") }.frame(width: 320, height: 44)
                Color.clear.frame(height: 400)
            }
            .padding(16)
        }
    }

    private func tell(_ words: String) {
        heard.append(words)
        event(words)
    }
}

/// What the Escape scenarios hear, for a failure to name: every hardware key
/// press and release the app is sent, with the responder that has the
/// keyboard focus and whether a hardware keyboard is attached, and every move
/// of the on-screen keyboard, each with the seconds since the log began.
///
/// `install()` also keeps the on-screen keyboard down in these scenarios, as
/// it is for a visitor typing on a hardware keyboard: a field that begins
/// editing gets an empty input view. While the on-screen keyboard is up, the
/// hardware key that puts it away reaches the app without its modifiers, and
/// on a loaded simulator it came back up after the End key that put it away
/// (measured 15 Nov, 1 run in 20): Command-period then arrived as a bare ".",
/// which no Escape handler hears. See `escape()` in the interaction tests.
final class KeyEventLog: ObservableObject {
    static let shared = KeyEventLog()
    @Published private(set) var entries: [String] = []
    private var start = Date()
    private var installed = false

    var text: String { entries.isEmpty ? "no keys" : entries.joined(separator: "; ") }

    func note(_ entry: String) {
        entries.append(String(format: "%.2f ", Date().timeIntervalSince(start)) + entry)
    }

    func install() {
        guard !installed else { return }
        installed = true
        start = Date()
        if let original = class_getInstanceMethod(UIApplication.self, #selector(UIApplication.sendEvent(_:))),
           let logging = class_getInstanceMethod(UIApplication.self, #selector(UIApplication.kozmosLoggingSendEvent(_:))) {
            method_exchangeImplementations(original, logging)
        }
        let center = NotificationCenter.default
        // Synchronous, inside `becomeFirstResponder`: in place before UIKit
        // picks the input view to show.
        center.addObserver(forName: UITextField.textDidBeginEditingNotification, object: nil, queue: nil) { note in
            guard let field = note.object as? UITextField, field.inputView == nil else { return }
            field.inputView = UIView(frame: .zero)
            field.reloadInputViews()
        }
        let moves: [(Notification.Name, String)] = [
            (UIResponder.keyboardWillShowNotification, "kb willShow"),
            (UIResponder.keyboardDidShowNotification, "kb didShow"),
            (UIResponder.keyboardWillHideNotification, "kb willHide"),
            (UIResponder.keyboardDidHideNotification, "kb didHide"),
        ]
        for (name, label) in moves {
            center.addObserver(forName: name, object: nil, queue: .main) { [weak self] note in
                let frame = (note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect) ?? .zero
                self?.note("\(label) h\(Int(frame.height))")
            }
        }
        center.addObserver(forName: .GCKeyboardDidConnect, object: nil, queue: .main) { [weak self] _ in
            self?.note("GCKeyboard connect")
        }
        center.addObserver(forName: .GCKeyboardDidDisconnect, object: nil, queue: .main) { [weak self] _ in
            self?.note("GCKeyboard disconnect")
        }
    }

    func press(_ press: UIPress) {
        guard press.phase == .began || press.phase == .ended, let key = press.key else { return }
        if press.phase == .ended { note("up \(key.keyCode.rawValue)"); return }
        let flags = key.modifierFlags.intersection([.command, .shift, .control, .alternate])
        var name = key.charactersIgnoringModifiers.isEmpty ? "code \(key.keyCode.rawValue)" : key.charactersIgnoringModifiers
        if key.keyCode == .keyboardEnd { name = "End" }
        if key.charactersIgnoringModifiers == UIKeyCommand.inputEscape { name = "Esc" }
        let first = FirstResponder.current().map { String(describing: type(of: $0)) } ?? "none"
        let hardware = GCKeyboard.coalesced == nil ? "" : " hw"
        note("press \(flags.contains(.command) ? "cmd-" : "")\(name) to \(first)\(hardware)")
    }
}

extension UIApplication {
    /// Swapped with `sendEvent(_:)` by `KeyEventLog.install()`: this name then
    /// runs UIKit's own.
    @objc func kozmosLoggingSendEvent(_ event: UIEvent) {
        if let presses = event as? UIPressesEvent {
            presses.allPresses.forEach(KeyEventLog.shared.press)
        }
        kozmosLoggingSendEvent(event)
    }
}

private enum FirstResponder {
    private static weak var found: UIResponder?
    static func current() -> UIResponder? {
        found = nil
        UIApplication.shared.sendAction(#selector(UIResponder.kozmosReportFirstResponder), to: nil, from: nil, for: nil)
        return found
    }
    fileprivate static func report(_ responder: UIResponder) { found = responder }
}

extension UIResponder {
    @objc fileprivate func kozmosReportFirstResponder() { FirstResponder.report(self) }
}

private extension View {
    /// A popover on a phone too, not the sheet it adapts to.
    @ViewBuilder func compactPopover() -> some View {
        if #available(iOS 16.4, *) {
            presentationCompactAdaptation(.popover)
        } else {
            self
        }
    }
}

private extension View {
    /// A scenario's large variant: accessibility3, right to left.
    func largeRightToLeft(_ on: Bool) -> some View {
        environment(\.layoutDirection, on ? .rightToLeft : .leftToRight)
            .environment(\.dynamicTypeSize, on ? .accessibility3 : .large)
    }
}

/// Real presses, read off the screen. Each part's colour at one point — inside
/// its fill, clear of its words, or on a map control's mark — is read from the
/// window at rest and, while a finger is down, twenty times a second, so
/// what a press draws is told without a hook into the component: the colour at
/// rest, and the one furthest from it while a finger was down. The map
/// controls sit on black, and draw a solid square for a mark, so a part that
/// dims under a press shows it.
private struct PressFeedbackFixture: View {
    private struct Part {
        let id: String
        let view: AnyView
        /// Where to read, from the part's frame.
        let probe: (CGRect) -> CGPoint
    }

    private struct FramesKey: PreferenceKey {
        static var defaultValue: [String: CGRect] = [:]
        static func reduce(value: inout [String: CGRect], nextValue: () -> [String: CGRect]) {
            value.merge(nextValue()) { $1 }
        }
    }

    @StateObject private var sampler = PressSampler()

    /// Inside a fill, clear of the words: just in from the leading edge.
    private static let leading: (CGRect) -> CGPoint = { CGPoint(x: $0.minX + 5, y: $0.midY) }
    /// Inside a round fill, clear of its mark: just below the top.
    private static let top: (CGRect) -> CGPoint = { CGPoint(x: $0.midX, y: $0.minY + 5) }
    /// A map control's mark, a solid square at its middle.
    private static let mark: (CGRect) -> CGPoint = { CGPoint(x: $0.midX, y: $0.midY) }

    private var buttons: [[Part]] {
        [
            [Part(id: "themed", view: AnyView(KozmosButton("Themed") {}), probe: Self.leading),
             Part(id: "danger", view: AnyView(KozmosButton("Danger", variant: .destructive) {}), probe: Self.leading)],
            [Part(id: "success", view: AnyView(KozmosButton("Success", emotion: .success) {}), probe: Self.leading),
             Part(id: "neutral", view: AnyView(KozmosButton("Neutral", variant: .secondary) {}), probe: Self.leading)],
            [Part(id: "informative", view: AnyView(KozmosButton("Informative", emotion: .informative) {}), probe: Self.leading),
             Part(id: "alert", view: AnyView(KozmosButton("Alert", emotion: .alert) {}), probe: Self.leading)],
            [Part(id: "icon", view: AnyView(KozmosIconButton(iconName: "plus", variant: .default) {}), probe: Self.top),
             Part(id: "icon-danger", view: AnyView(KozmosIconButton(iconName: "trash", variant: .destructive) {}), probe: Self.top),
             Part(id: "fab", view: AnyView(KozmosFloatingActionButton {}), probe: Self.top)],
        ]
    }

    private var mapControls: [Part] {
        [Part(id: "map-tinted-off", view: AnyView(KozmosMapControlButton(label: "Tinted", systemImage: "square.fill", pressed: false) {}),
              probe: Self.mark),
         Part(id: "map-filled-off", view: AnyView(KozmosMapControlButton(label: "Filled off", systemImage: "square.fill",
                                                                          emphasis: .filled, pressed: false) {}),
              probe: Self.mark),
         Part(id: "map-filled-on", view: AnyView(KozmosMapControlButton(label: "Filled on", systemImage: "square.fill",
                                                                         emphasis: .filled, pressed: true) {}),
              probe: Self.leading)]
    }

    private func placed(_ part: Part) -> some View {
        part.view
            .accessibilityIdentifier("part-\(part.id)")
            .background(GeometryReader { proxy in
                Color.clear.preference(key: FramesKey.self, value: [part.id: proxy.frame(in: .global)])
            })
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            ForEach(buttons.indices, id: \.self) { row in
                HStack(spacing: 8) { ForEach(buttons[row], id: \.id) { placed($0) } }
            }
            HStack(spacing: 24) { ForEach(mapControls, id: \.id) { placed($0) } }
                .padding(16)
                .background(Color.black)
            ForEach(sampler.reports.keys.sorted(), id: \.self) { id in
                Text(sampler.reports[id] ?? "")
                    .font(.system(size: 7))
                    .accessibilityIdentifier("sample-\(id)")
            }
        }
        // Pinned to the leading edge, so the reports' widths never move a part.
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(FingerWatch(sampler: sampler).accessibilityHidden(true))
        .preferredColorScheme(.light)
        .onPreferenceChange(FramesKey.self) { frames in
            let probes = (buttons.flatMap { $0 } + mapControls).reduce(into: [String: (CGRect) -> CGPoint]()) { $0[$1.id] = $1.probe }
            sampler.points = frames.reduce(into: [:]) { result, entry in
                if let probe = probes[entry.key] { result[entry.key] = probe(entry.value) }
            }
        }
    }
}

/// Reads every part's pixel from one render of the window: once at rest when
/// the parts are placed, then while a finger is down (as the touch arrives,
/// twenty times a second, and at the lift), and reports each part's colour at
/// rest and the one furthest from it, as hex. Between presses it does
/// nothing. XCUI's queries, idle waits and synthesized touches are all served
/// by the app's main thread, and a sampler that rendered the window once per
/// part, twenty times a second, for the whole test spent about 45 of every
/// 50 ms of that thread on a fast Mac: on a loaded CI runner the queries timed
/// out (8 and 16 Oct 2026).
@MainActor
private final class PressSampler: ObservableObject {
    typealias RGB = (r: Int, g: Int, b: Int)
    /// The window the parts are in, set by `FingerWatch`.
    weak var window: UIWindow? { didSet { readRestWhenPlaced() } }
    /// Where to read each part, in the window's coordinates.
    var points: [String: CGPoint] = [:] { didSet { readRestWhenPlaced() } }
    @Published private(set) var reports: [String: String] = [:]
    private var rest: [String: RGB] = [:]
    private var extreme: [String: RGB] = [:]
    private var timer: Timer?

    /// A finger went down in the window, or the last one came up.
    func fingerDown(_ down: Bool) {
        if down {
            guard timer == nil else { return }
            // A part not yet read at rest is read now, while the touch is not
            // drawn; otherwise nothing is rendered here, so the main thread is
            // free to draw the press.
            if points.keys.contains(where: { rest[$0] == nil }) { sample() }
            let timer = Timer(timeInterval: 0.05, repeats: true) { [weak self] _ in
                MainActor.assumeIsolated { self?.sample() }
            }
            RunLoop.main.add(timer, forMode: .common)
            self.timer = timer
            // Once the touch has reached the part, its press is rendered and
            // read at once: on a busy main thread the lift can come before the
            // timer fires. A lift dispatched before this runs has ended this
            // press already, so it never reads a release.
            DispatchQueue.main.async { [weak self] in
                guard let self, self.timer === timer else { return }
                self.sample(afterScreenUpdates: true)
            }
        } else if let timer {
            timer.invalidate()
            self.timer = nil
            // The lift is not drawn yet: what is on screen is still the press.
            sample()
        }
    }

    /// A part placed for the first time is read at rest, once the window has
    /// drawn it.
    private func readRestWhenPlaced() {
        guard window != nil, points.keys.contains(where: { rest[$0] == nil }) else { return }
        DispatchQueue.main.async { [weak self] in self?.sample(afterScreenUpdates: true) }
    }

    private static func hex(_ c: RGB) -> String { String(format: "#%02X%02X%02X", c.r, c.g, c.b) }
    private static func distance(_ a: RGB, _ b: RGB) -> Int { abs(a.r - b.r) + abs(a.g - b.g) + abs(a.b - b.b) }

    private func sample(afterScreenUpdates: Bool = false) {
        guard let window, let colours = Self.colours(at: points, in: window, afterScreenUpdates: afterScreenUpdates)
        else { return }
        for (id, colour) in colours {
            guard let base = rest[id] else {
                rest[id] = colour
                extreme[id] = colour
                reports[id] = "\(id) rest=\(Self.hex(colour)) press=\(Self.hex(colour))"
                continue
            }
            if Self.distance(colour, base) > Self.distance(extreme[id] ?? base, base) {
                extreme[id] = colour
                reports[id] = "\(id) rest=\(Self.hex(base)) press=\(Self.hex(colour))"
            }
        }
    }

    /// One render of the window at one pixel a point, over the box round the
    /// points, and the pixel at each point.
    private static func colours(at points: [String: CGPoint], in window: UIWindow,
                                afterScreenUpdates: Bool) -> [String: RGB]? {
        guard !points.isEmpty else { return nil }
        let origin = CGPoint(x: points.values.map(\.x).min()!.rounded(.down), y: points.values.map(\.y).min()!.rounded(.down))
        let width = Int((points.values.map(\.x).max()! - origin.x).rounded(.up)) + 1
        let height = Int((points.values.map(\.y).max()! - origin.y).rounded(.up)) + 1
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.preferredRange = .standard
        let image = UIGraphicsImageRenderer(size: CGSize(width: width, height: height), format: format).image { context in
            context.cgContext.translateBy(x: -origin.x, y: -origin.y)
            window.drawHierarchy(in: window.bounds, afterScreenUpdates: afterScreenUpdates)
        }
        guard let cgImage = image.cgImage else { return nil }
        var pixels = [UInt8](repeating: 0, count: width * height * 4)
        guard let context = CGContext(data: &pixels, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4,
                                      space: CGColorSpace(name: CGColorSpace.sRGB)!,
                                      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        context.draw(cgImage, in: CGRect(x: 0, y: 0, width: width, height: height))
        // Row 0 of the buffer is the top of the render.
        return points.mapValues { point in
            let x = min(width - 1, Int((point.x - origin.x).rounded()))
            let y = min(height - 1, Int((point.y - origin.y).rounded()))
            let offset = (y * width + x) * 4
            return (Int(pixels[offset]), Int(pixels[offset + 1]), Int(pixels[offset + 2]))
        }
    }
}

/// Tells the sampler which window the parts are in, and when a finger goes
/// down in it and when the last one lifts. Its recognizer takes no part in a
/// gesture: it never begins, prevents nothing and cannot be prevented, and
/// delays and cancels no touch, so each part gets its touches as it would
/// without it.
private struct FingerWatch: UIViewRepresentable {
    let sampler: PressSampler

    func makeUIView(context: Context) -> Anchor { Anchor(sampler: sampler) }
    func updateUIView(_ view: Anchor, context: Context) {}

    final class Anchor: UIView {
        private let sampler: PressSampler
        private let watcher: Watcher

        init(sampler: PressSampler) {
            self.sampler = sampler
            watcher = Watcher { [weak sampler] in sampler?.fingerDown($0) }
            super.init(frame: .zero)
            isUserInteractionEnabled = false
        }

        required init?(coder: NSCoder) { nil }

        override func didMoveToWindow() {
            super.didMoveToWindow()
            watcher.view?.removeGestureRecognizer(watcher)
            window?.addGestureRecognizer(watcher)
            sampler.window = window
        }
    }

    final class Watcher: UIGestureRecognizer {
        private let report: (Bool) -> Void

        init(report: @escaping (Bool) -> Void) {
            self.report = report
            super.init(target: nil, action: nil)
            cancelsTouchesInView = false
            delaysTouchesBegan = false
            delaysTouchesEnded = false
        }

        override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) { report(true) }
        override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) { lifted(event) }
        override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) { lifted(event) }
        override func reset() { report(false) }
        override func canPrevent(_ preventedGestureRecognizer: UIGestureRecognizer) -> Bool { false }
        override func canBePrevented(by preventingGestureRecognizer: UIGestureRecognizer) -> Bool { false }

        private func lifted(_ event: UIEvent) {
            guard event.allTouches?.allSatisfy({ $0.phase == .ended || $0.phase == .cancelled }) ?? true else { return }
            report(false)
            state = .failed
        }
    }
}

/// GAP-453: a sidebar that becomes a rail and back, and how many widths
/// between the two were drawn on the way: any where it moves, as few as one on
/// a busy machine, and none where it jumps. The words in it are drawn in their
/// new place at once.
private struct SidebarMotionFixture: View {
    let collapsible: Bool
    let reduced: Bool
    @State private var rail = false
    @State private var between = 0
    @State private var width: CGFloat = 0

    var body: some View {
        VStack {
            Button(rail ? "Expand" : "Collapse") { between = 0; rail.toggle() }
            Text("\(Int(width.rounded())), \(between == 0 ? "at once" : "moved")").accessibilityIdentifier("sidebar-width")
            KozmosSidebar(variant: rail ? .rail : .expanded, collapsible: collapsible) {
                Color.blue.frame(height: 40).background(GeometryReader { room in
                    Color.clear.onAppear { width = room.size.width }.onChange(of: room.size.width) { now in
                        width = now
                        // The rail's own room is 95 and the expanded one's 223.
                        if now > 96, now < 222 { between += 1 }
                    }
                })
            }
            .frame(height: 300)
            .environment(\._accessibilityReduceMotion, reduced)
        }
    }
}

/// GAP-458 and GAP-601: a table whose first name sorts it, with one row whose
/// checkbox is disabled, and a button in the first cell beside each checkbox.
private struct TableSortingFixture: View {
    struct Floor: Identifiable { let id: String }
    let event: (String) -> Void
    @State private var picked: Set<String> = []
    @State private var direction = KozmosTableSortDirection.none

    var body: some View {
        KozmosTable([Floor(id: "Roof"), Floor(id: "Hall")], selection: $picked, rowSelectLabel: { "Select \($0.id)" }, rowSelectDisabled: { $0.id == "Roof" }) { floor in
            KozmosTableRow { Button(floor.id) { event(floor.id) }; KozmosTableCell("88", numeric: true) }
        } header: {
            KozmosTableRow {
                KozmosTableHeaderCell("Floor", sortDirection: direction) { direction = direction == .ascending ? .descending : .ascending; event(direction.rawValue) }
                KozmosTableHeaderCell("POIs", numeric: true)
            }
        }
        .onChange(of: picked) { event("[" + $0.sorted().joined(separator: "+") + "]") }
    }
}

/// GAP-467: a tree whose open rows the app holds, and one whose app says no.
private struct TreeHeldFixture: View {
    let refuses: Bool
    let event: (String) -> Void
    @State private var open: Set<String> = []
    @State private var picked: Set<String> = ["cafe"]

    var body: some View {
        KozmosTree(nodes: [KozmosTreeNode(id: "west", value: "West Wing", children: [KozmosTreeNode(id: "cafe", value: "Cafe")]), KozmosTreeNode(id: "roof", value: "Roof")],
                   selectionMode: .multiple, selection: $picked,
                   expandedIds: Binding(get: { open }, set: { asked in event("asked " + (asked.isEmpty ? "none" : asked.sorted().joined(separator: "+"))); if !refuses { open = asked } }))
            .frame(height: 200)
        Text(picked.sorted().joined(separator: "+")).accessibilityIdentifier("tree-picked")
    }
}

/// GAP-467: a row with a chevron at its end and three actions, the last one
/// disabled, and, `auto`, one whose actions are hidden until it is selected.
private struct TreeActionsFixture: View {
    let auto: Bool
    let event: (String) -> Void
    @State private var picked: Set<String> = []

    var body: some View {
        KozmosTree(
            nodes: [KozmosTreeNode(id: "west", value: "West Wing", children: [KozmosTreeNode(id: "cafe", value: "Cafe")])], selection: Binding(get: { picked }, set: { picked = $0; event("picked") }),
            disclosurePosition: .end,
            renderActions: { node in
                node.id == "cafe" ? nil : AnyView(Group {
                    KozmosIconButton(iconName: "eye") { event("show") }.accessibilityLabel("Show")
                    KozmosIconButton(iconName: "trash-01", isDisabled: true) { event("delete") }.accessibilityLabel("Delete")
                    KozmosButton("Lock", variant: .outline) { event("lock") }
                })
            },
            actionsVisibility: auto ? .auto : .always)
            .frame(height: 200)
    }
}

/// GAP-324: a hotspot on the control a tour's step waits for, which the press
/// takes away; and one on a control in a list, with a sheet to open over it.
private struct HotspotFixture: View {
    let inList: Bool
    let note: (String) -> Void
    @State private var open = true
    @State private var presented = false

    var body: some View {
        if inList {
            VStack(spacing: 0) {
                Button("Sheet") { presented = true }.frame(height: 44)
                ScrollView {
                    VStack(spacing: 0) {
                        Color.clear.frame(height: 160)
                        room
                        ForEach(0..<30, id: \.self) { Text("Room \($0)").frame(maxWidth: .infinity).frame(height: 44) }
                    }
                }
                .frame(height: 400)
            }
            .sheet(isPresented: $presented) { Button("Close") { presented = false } }
        } else {
            VStack(alignment: .leading, spacing: 0) {
                room.kozmosTourTarget("room")
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(24)
            .frame(height: 520)
            .kozmosTourStep(open: open, target: "room", side: .bottom, align: .start) {
                KozmosTourStep(title: "Draw a room", body: "Press each corner of the room.", onNext: { open = false })
            }
        }
    }

    private var room: some View {
        KozmosButton("Draw a room", variant: .outline) {
            note("room")
            if !inList { open = false }
        }
        .kozmosHotspot(visible: open)
    }
}

/// GAP-403: an accordion that keeps one section open.
private struct AccordionStaysOpenFixture: View {
    @State private var open: String? = "hours"

    var body: some View {
        KozmosAccordion(collapsible: false) {
            ForEach([("hours", "Opening hours", "Nine to five"), ("access", "Step-free access", "Lifts at both ends")], id: \.0) { value, title, words in
                KozmosAccordionItem {
                    KozmosAccordionTrigger(value: value, title: title, selection: $open)
                    KozmosAccordionContent(value: value, selection: $open) { Text(words) }
                }
            }
        }
    }
}

/// Decision 273: each overlay with `dismissible: false`. Only its own close
/// closes it: the scrim, a swipe down and a tap outside leave it open. Each
/// opens dismissible too, where the same press closes it, and the sheet and
/// popover open dismissible holding themselves with the caller's own
/// `interactiveDismissDisabled(true)`, which Kozmos must not write over.
private struct RefusedOverlaysFixture: View {
    @State private var dialog = false
    @State private var dialogDismissible = false
    @State private var drawer = false
    @State private var drawerDismissible = false
    @State private var drawerAtSide = false
    @State private var sheet = false
    @State private var sheetDismissible = false
    @State private var sheetHolds = false
    @State private var popover = false
    @State private var popoverDismissible = false
    @State private var popoverHolds = false

    var body: some View {
        ZStack {
            VStack(spacing: 8) {
                Spacer()
                Button("Open dialog") { dialogDismissible = false; dialog = true }
                Button("Open dismissible dialog") { dialogDismissible = true; dialog = true }
                Button("Open drawer") { drawerDismissible = false; drawerAtSide = false; drawer = true }
                Button("Open dismissible drawer") { drawerDismissible = true; drawerAtSide = false; drawer = true }
                Button("Open side drawer") { drawerDismissible = false; drawerAtSide = true; drawer = true }
                Button("Open dismissible side drawer") { drawerDismissible = true; drawerAtSide = true; drawer = true }
                Button("Open sheet") { sheetDismissible = false; sheetHolds = false; sheet = true }
                Button("Open dismissible sheet") { sheetDismissible = true; sheetHolds = false; sheet = true }
                Button("Open sheet holding itself") { sheetDismissible = true; sheetHolds = true; sheet = true }
                Button("Open dismissible popover") { popoverDismissible = true; popoverHolds = false; popover = true }
                Button("Open popover holding itself") { popoverDismissible = true; popoverHolds = true; popover = true }
                Button("Open popover") { popoverDismissible = false; popoverHolds = false; popover = true }
                    .kozmosPopover(isPresented: $popover, dismissible: popoverDismissible) {
                        VStack(spacing: 8) {
                            Text("Popover body")
                            Button("Close popover") { popover = false }
                        }
                        .padding(12)
                        .interactiveDismissDisabled(popoverHolds)
                    }
            }
            KozmosDialog(isPresented: $dialog, title: "Leave the route?", dismissible: dialogDismissible)
            // From the bottom, so its scrim shows above it, or from the side,
            // with 48 of the page beside it (decision 334).
            KozmosDrawer(isPresented: $drawer, side: drawerAtSide ? .right : .bottom, title: "Filters", dismissible: drawerDismissible) { Text("Levels") }
        }
        .frame(height: 640)
        .kozmosBottomSheet(isPresented: $sheet, dismissible: sheetDismissible) {
            VStack(spacing: 8) {
                Text("Sheet body")
                Button("Close sheet") { sheet = false }
            }
            .interactiveDismissDisabled(sheetHolds)
        }
    }
}

/// A closed manoeuvre card that opens and closes as a product's does, each
/// toggle reported.
private struct ManoeuvreToggleFixture: View {
    let record: (String) -> Void
    @State private var expanded = false
    var body: some View {
        KozmosManoeuvreCard(type: .right, instruction: "Turn right", isExpanded: expanded,
                            onToggle: { expanded.toggle(); record("toggle") },
                            collapseLabel: "Masquer le trajet", manoeuvreLabel: "Navigation en cours") {
            Text("Continue to the gate")
        }
    }
}

/// Offline composition acceptance; real routing, request cancellation and arrival detection remain in the host adapter.
private struct NavigationJourneyFixture: View {
    @State private var phase = "setup"
    @State private var progress: Double? = nil
    @State private var doneCount = 0
    @State private var expanded = false
    private let origin = KozmosListboxOption(value: "lobby", label: "Lobby", description: "Ground floor")
    private let destination = KozmosListboxOption(value: "gallery", label: "Gallery", description: "Level 2")
    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                if phase == "setup" || phase == "calculating" {
                    KozmosRouteSetupPanel(ready: true, pending: phase == "calculating", continueLabel: phase == "calculating" ? "Calculating" : "Continue",
                        onContinue: { phase = "calculating" }, onClose: { phase = "setup" }) {
                        KozmosRouteLocationField(label: "From", location: origin, query: "", options: [], disabled: true, onQueryChange: { _ in }, onSelect: { _ in }, onClear: {})
                        KozmosRouteLocationField(label: "To", location: destination, query: "", options: [], disabled: true, onQueryChange: { _ in }, onSelect: { _ in }, onClear: {})
                    }
                    if phase == "calculating" {
                        KozmosButton("Deliver calculated route") { phase = "preview" }
                        KozmosButton("Deliver no route") { phase = "recovery" }
                    }
                } else if phase == "recovery" {
                    KozmosEmptyState(title: "Route unavailable", description: "Choose another starting point. Step-free preference has not changed.")
                    KozmosButton("Back to route setup") { phase = "setup" }
                } else if phase == "preview" {
                    KozmosRoutePreviewPanel(destinationName: destination.label,
                        options: [.init(id: "route-1", label: "Step-free", durationSeconds: 360, durationLabel: "6 min", distanceMetres: 220, distanceLabel: "220 m", preference: .stepFree, selected: true)],
                        status: .ready, backLabel: "Back", continueLabel: "Start navigation", onOptionSelect: { _ in }, onBack: { phase = "setup" }, onContinue: { _ in phase = "navigating" })
                } else if phase == "navigating" {
                    KozmosManoeuvreCard(type: .liftUp, instruction: "Take the elevator to Level 2", isExpanded: expanded, onToggle: { expanded.toggle() }) { Text("Elevator to Level 2") }
                    KozmosRouteProgressRail(progress: progress, type: .liftUp, label: "Journey progress")
                    KozmosButton("Report 100 percent") { progress = 1 }
                    KozmosButton("Confirm arrival") { phase = "arrived" }
                    KozmosButton("End navigation") { phase = "browse" }
                } else if phase == "arrived" {
                    KozmosArrivalPanel(destination: destination.label, locationText: destination.description) {
                        guard phase == "arrived" else { return }; doneCount += 1; phase = "browse"
                    }
                } else {
                    Text("Selected destination: Gallery")
                    Text("Done handled: \(doneCount)")
                }
            }
        }
    }
}

/// "ai-thread-place": where the reader is as the thread changes, in a real app,
/// whose layouts the display drives. "steps" scrolls the thread itself, 200 up in
/// one step as VoiceOver's three-finger scroll does, 0 to 19 ms after a reply
/// grows, 120 times, and says how many were undone. "older" adds 6 older turns
/// above, 20 times, from the very top and from 40 down, and says how many times
/// the turns the reader sees were drawn anywhere but where they stood. "load"
/// brings 10 older turns whenever the thread is within 200 of its top, as a
/// product loads them; "place-older" says how many have come.
private struct ThreadPlaceFixture: View {
    @State private var older = 0
    @State private var reply = "Yes."
    @State private var report = "ready"
    @State private var loads = false
    @StateObject private var trace = ThreadPlaceTrace()

    var body: some View {
        VStack(spacing: 8) {
            KozmosAIMessageList(label: "Assistant conversation") {
                ForEach((0..<older).reversed(), id: \.self) { turn in
                    KozmosAIMessage("Older turn \(turn): the lifts are past the food court, by the north entrance.")
                }
                ForEach(100..<112, id: \.self) { turn in
                    KozmosAIMessage("Turn \(turn): Boots is on Level 1, about 2 minutes' walk.")
                        .accessibilityIdentifier("turn-\(turn)")
                        .background(ThreadPlaceTurn(place: turn == 103 ? { trace.turn = $0 } : nil))
                }
                KozmosAIMessage(reply)
            }
            .frame(height: 480)
            HStack {
                Button("steps") { Task { await steps() } }
                Button("older") { Task { await comeAbove() } }
                Button("load") { loads = true }
            }
            Text(report).accessibilityIdentifier("place-report")
            Text("\(older) older, \(trace.touched) touched").accessibilityIdentifier("place-older")
        }
        .onAppear { trace.start { if loads, $0 < 200, older < 200 { older += 10 } } }
        .onDisappear { trace.stop() }
    }

    @MainActor private func frames(_ count: Int) async {
        for _ in 0..<count { try? await Task.sleep(nanoseconds: 17_000_000) }
    }

    @MainActor private func steps() async {
        guard let scroll = trace.scroll else { return report = "no scroll view" }
        var undone: [Int] = []
        for trial in 0..<120 {
            scroll.contentOffset.y = scroll.contentSize.height - scroll.bounds.height
            await frames(6)
            let to = scroll.contentOffset.y - 200
            reply += " The ramp is past the lifts, by gate \(trial)."
            // At 0, in the same turn of the run loop as the growth.
            if trial % 20 > 0 { try? await Task.sleep(nanoseconds: UInt64(trial % 20) * 1_000_000) }
            scroll.setContentOffset(CGPoint(x: 0, y: to), animated: false)
            await frames(6)
            if abs(scroll.contentOffset.y - to) > 1 { undone.append(trial % 20) }
        }
        report = "undone \(undone.count) of 120 \(undone)"
    }

    @MainActor private func comeAbove() async {
        guard let scroll = trace.scroll else { return report = "no scroll view" }
        var grew = 0
        trace.away = 0
        for trial in 0..<20 {
            scroll.contentOffset.y = trial % 2 == 0 ? 0 : 40
            await frames(6)
            let tall = scroll.contentSize.height
            trace.from = trace.drawn
            older += 6
            try? await Task.sleep(nanoseconds: UInt64(trial) * 1_000_000)
            await frames(6)
            if scroll.contentSize.height > tall + 100 { grew += 1 }
            trace.from = nil
        }
        report = "came \(grew) of 20, drawn away \(trace.away)"
    }
}

/// A view of UIKit's in a turn, which stands where the turn is drawn.
private struct ThreadPlaceTurn: UIViewRepresentable {
    let place: ((UIView) -> Void)?
    func makeUIView(context: Context) -> UIView { UIView() }
    func updateUIView(_ view: UIView, context: Context) { place?(view) }
}

/// The thread's scroll and one of its turns, read each time the main run loop has
/// sent what it drew to the screen, which it does before it waits.
@MainActor
private final class ThreadPlaceTrace: NSObject, ObservableObject {
    weak var turn: UIView?
    /// Where the turn stands in the thread's view.
    var drawn: CGFloat? {
        guard let turn, let scroll else { return nil }
        return turn.convert(CGPoint.zero, to: scroll).y - scroll.contentOffset.y
    }
    /// Where it stood as the older turns came; nil while nothing is watched.
    var from: CGFloat?
    /// How often it was drawn more than a point from there.
    var away = 0
    @Published private(set) var touched = 0
    private(set) weak var scroll: UIScrollView?
    private var link: CADisplayLink?
    private var observer: CFRunLoopObserver?
    private var nearTop: (CGFloat) -> Void = { _ in }
    private var wasTouched = false

    func start(nearTop: @escaping (CGFloat) -> Void) {
        self.nearTop = nearTop
        guard link == nil else { return }
        let link = CADisplayLink(target: self, selector: #selector(frame))
        link.add(to: .main, forMode: .common)
        self.link = link
        // After Core Animation's own, which commits at 2,000,000.
        observer = CFRunLoopObserverCreateWithHandler(nil, CFRunLoopActivity.beforeWaiting.rawValue, true, 2_000_001) { [weak self] _, _ in
            MainActor.assumeIsolated {
                guard let self, let from = self.from, let drawn = self.drawn else { return }
                if abs(drawn - from) > 1 { self.away += 1 }
            }
        }
        CFRunLoopAddObserver(CFRunLoopGetMain(), observer, .commonModes)
    }

    func stop() {
        link?.invalidate()
        link = nil
        if let observer { CFRunLoopRemoveObserver(CFRunLoopGetMain(), observer, .commonModes) }
        observer = nil
    }

    @objc private func frame() {
        guard let scroll = scroll ?? JumpTrace.thread() else { return }
        self.scroll = scroll
        if scroll.isDragging != wasTouched {
            wasTouched.toggle()
            if wasTouched { touched += 1 }
        }
        nearTop(scroll.contentOffset.y)
    }
}

/// "ai-thread-jump-tail": decision 261's animated jump, pressed again and again
/// by the app itself as VoiceOver presses it, as the reply takes three more
/// lines, 150 ms apart, the first at another moment of each jump. "jump-report"
/// says how many of them ended short of the end, which is where the last line
/// is.
private struct ThreadJumpTailFixture: View {
    @State private var reply = "Yes."
    @State private var report = "ready"
    @StateObject private var trace = ThreadPlaceTrace()

    var body: some View {
        VStack(spacing: 8) {
            KozmosAIMessageList(label: "Assistant conversation") {
                ForEach(100..<112, id: \.self) { turn in
                    KozmosAIMessage("Turn \(turn): Boots is on Level 1, about 2 minutes' walk.")
                }
                KozmosAIMessage(reply)
            }
            .environment(\._accessibilityReduceMotion, false)
            .frame(height: 480)
            Button("jumps") { Task { await jumps() } }
            Text(report).accessibilityIdentifier("jump-report")
        }
        .onAppear { trace.start { _ in } }
        .onDisappear { trace.stop() }
    }

    @MainActor private func frames(_ count: Int) async {
        for _ in 0..<count { try? await Task.sleep(nanoseconds: 17_000_000) }
    }

    @MainActor private func jumps() async {
        guard let scroll = trace.scroll else { return report = "no scroll view" }
        func short() -> CGFloat { scroll.contentSize.height - scroll.bounds.height - scroll.contentOffset.y }
        var late: [String] = []
        for trial in 0..<30 {
            // Again where it did not stay: SwiftUI undoes about one scroll made
            // in one step in a hundred, soon after one of its own.
            for _ in 0..<5 where short() < 50 {
                scroll.setContentOffset(CGPoint(x: 0, y: scroll.contentOffset.y - 200), animated: false)
                await frames(10)
            }
            guard let control = Self.control(in: scroll.window), control.accessibilityActivate() else {
                late.append("\(trial): no control")
                continue
            }
            // Most of them as the scroll lands.
            let wait = trial < 6 ? trial * 15 : 80 + (trial - 6) * 2
            try? await Task.sleep(nanoseconds: UInt64(wait) * 1_000_000)
            let tall = scroll.contentSize.height
            for line in 1...3 {
                reply += "\nThe ramp is past the lifts, by gate \(trial).\(line)."
                try? await Task.sleep(nanoseconds: 150_000_000)
            }
            await frames(12)
            let grew = scroll.contentSize.height - tall
            if grew < 30 || abs(short()) > 1 { late.append("\(wait) ms: \(Int(short())), grown \(Int(grew))") }
        }
        report = "short \(late.count) of 30 [\(late.joined(separator: "; "))]"
    }

    /// The control as VoiceOver finds it.
    private static func control(in root: NSObject?) -> NSObject? {
        guard let root, !root.accessibilityElementsHidden else { return nil }
        if root.accessibilityLabel == "Jump to latest" { return root }
        if root.isAccessibilityElement { return nil }
        var children = root.accessibilityElements as? [NSObject] ?? []
        if children.isEmpty {
            let count = root.accessibilityElementCount()
            if count != NSNotFound, count > 0 {
                children = (0..<count).compactMap { root.accessibilityElement(at: $0) as? NSObject }
            }
        }
        if children.isEmpty { children = (root as? UIView)?.subviews ?? [] }
        for child in children { if let found = control(in: child) { return found } }
        return nil
    }
}

/// "ai-thread-streaming": decision 261's jump in a real app, with a scene, where
/// SwiftUI animates its scroll, which no unit test's window does (review round
/// 2, fix 1). Twelve turns, the visitor's question and, under it, a reply that
/// streams a step every 150 ms for a minute, past a slow runner's whole test:
/// decision 262 holds the question at the top as the reply runs below the
/// fold, and the control shows. Motion is on whatever the device's Reduce
/// Motion, which CI's runner has on: the part reads it from SwiftUI's
/// environment, and this sets it there. "jump-trace" says how the thread's
/// scroll moved after the reader's own scroll, which XCUI's reads are too slow
/// to see; "stream-state" whether the reply is still streaming.
private struct StreamingThreadFixture: View {
    private static let steps = 400
    @State private var streamed = 1
    @StateObject private var trace = JumpTrace()
    private let tick = Timer.publish(every: 0.15, on: .main, in: .common).autoconnect()

    private var reply: String {
        (1...streamed).map { "Step \($0): the ramp is past the lifts." }.joined(separator: " ")
    }

    var body: some View {
        VStack(spacing: 8) {
            KozmosAIMessageList(label: "Assistant conversation") {
                ForEach(0..<12, id: \.self) { turn in
                    KozmosAIMessage("Turn \(turn): Boots is on Level 1, about 2 minutes' walk.")
                }
                KozmosUserMessage("Is it step free from the east entrance?")
                KozmosAIMessage(reply, status: streamed < Self.steps ? .streaming : .complete)
                    .accessibilityIdentifier("streaming-reply")
            }
            .environment(\._accessibilityReduceMotion, false)
            .frame(height: 520)
            Text(trace.report).accessibilityIdentifier("jump-trace")
            Text(streamed < Self.steps ? "streaming \(streamed)" : "complete").accessibilityIdentifier("stream-state")
        }
        .onReceive(tick) { _ in
            guard streamed < Self.steps else { return }
            streamed += 1
            trace.publish()
        }
        .onAppear { trace.start() }
        .onDisappear { trace.stop() }
    }
}

/// How the thread's scroll moved once the reader had scrolled it, read every
/// frame by a display link from its scroll view: where it is drawn (its layer's
/// presentation) and where it is set (its model). Nothing is rendered or
/// published per frame, so XCUI's queries keep the main thread (PressSampler's
/// lesson). Its report, once the scroll is within 16 of the end:
/// `from` how far from the end it set off; `shown` and `set` the frames on its
/// way drawn and set more than 16 from the end; `grew` the frames on its way in
/// which the turns grew, and `aimed` the frames drawn more than 16 from the end
/// after the first of them, as the scroll went on; `after` the frames since; `away` those of them set
/// more than 16 from the end, and `run` the most of them in a row; `furthest`
/// the most it was set from the end since. Since it arrived it is the set
/// place that is read: a read by XCUI lays the thread out before the frame, so
/// the turns' new height was compared with the place drawn before it, and a
/// thread that follows within the frame looked a frame late.
@MainActor
private final class JumpTrace: NSObject, ObservableObject {
    @Published private(set) var report = "waiting"
    private enum Phase { case waiting, read, onItsWay, arrived }
    private var phase = Phase.waiting
    private var link: CADisplayLink?
    private weak var scroll: UIScrollView?
    private var last: (shown: CGFloat, set: CGFloat, content: CGFloat)?
    private var from: CGFloat = 0
    private var shownAway = 0
    private var setAway = 0
    private var grew = 0
    private var aimed = 0
    private var after = 0
    private var away = 0
    private var awayInARow = 0
    private var run = 0
    private var furthest: CGFloat = 0

    func start() {
        guard link == nil else { return }
        let link = CADisplayLink(target: self, selector: #selector(frame))
        link.add(to: .main, forMode: .common)
        self.link = link
    }

    func stop() {
        link?.invalidate()
        link = nil
    }

    /// The report as it stands, published as the reply streams.
    func publish() {
        let now: String
        switch phase {
        case .waiting: now = "waiting"
        case .read: now = "read"
        case .onItsWay: now = "on its way"
        case .arrived:
            now = "from=\(Int(from)) shown=\(shownAway) set=\(setAway) grew=\(grew) aimed=\(aimed) after=\(after) away=\(away) run=\(run) furthest=\(Int(furthest))"
        }
        if report != now { report = now }
    }

    @objc private func frame() {
        guard let scroll = scroll ?? Self.thread() else { return }
        self.scroll = scroll
        let inset = scroll.adjustedContentInset
        let end = max(0, scroll.contentSize.height + inset.top + inset.bottom - scroll.bounds.height)
        let drawn = (scroll.layer.presentation()?.bounds.origin.y ?? scroll.bounds.origin.y) + inset.top
        let model = scroll.contentOffset.y + inset.top
        let content = scroll.contentSize.height
        defer { last = (drawn, model, content) }
        if scroll.isTracking || scroll.isDragging || scroll.isDecelerating {
            if phase != .read { phase = .read; publish() }
            return
        }
        switch phase {
        case .waiting:
            break
        case .read:
            // The first move down since the reader's scroll: the jump.
            guard let last, model > last.set + 0.5 || drawn > last.shown + 0.5 else { return }
            from = end - last.shown
            phase = .onItsWay
            onItsWay(end: end, drawn: drawn, model: model, content: content)
        case .onItsWay:
            onItsWay(end: end, drawn: drawn, model: model, content: content)
        case .arrived:
            after += 1
            if end - model > 16 {
                away += 1
                awayInARow += 1
                run = max(run, awayInARow)
            } else {
                awayInARow = 0
            }
            furthest = max(furthest, end - model)
        }
    }

    private func onItsWay(end: CGFloat, drawn: CGFloat, model: CGFloat, content: CGFloat) {
        let grown = grew > 0
        if let last, content > last.content + 0.5 { grew += 1 }
        if end - model > 16 { setAway += 1 }
        guard end - drawn > 16 else {
            phase = .arrived
            publish()
            return
        }
        shownAway += 1
        if grown { aimed += 1 }
    }

    /// The thread's scroll view, the fixture's only one.
    static func thread() -> UIScrollView? {
        let windows = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(\.windows)
        func find(_ view: UIView) -> UIScrollView? {
            if let scroll = view as? UIScrollView { return scroll }
            for child in view.subviews { if let found = find(child) { return found } }
            return nil
        }
        return windows.lazy.compactMap { find($0) }.first
    }
}

/// A field low in what scrolls, on a page or in a sheet, with an app's own bar
/// on the keyboard or without: `typed-<sheet or page>-<field>-<bar or plain>`.
private struct TypedFieldFixture: View {
    let kind: [String]
    @State private var shown = false

    var body: some View {
        if kind[1] == "page" {
            TypedFieldPage(field: kind[2], hasBar: kind[3] == "bar")
        } else {
            Button("Open sheet") { shown = true }
                .sheet(isPresented: $shown) { TypedFieldPage(field: kind[2], hasBar: kind[3] == "bar") }
        }
    }
}

private struct TypedFieldPage: View {
    let field: String
    let hasBar: Bool
    @State private var text = "abc"
    @State private var code = ""
    @State private var number: Double? = 12
    @State private var pick = ""
    /// Where the keyboard begins, with its bar and its row of suggestions,
    /// which XCUI's own frame of it leaves out.
    @State private var top = 0
    @FocusState private var isTyping: Bool

    var body: some View {
        ScrollView {
            VStack(spacing: 8) {
                ForEach(0..<15, id: \.self) { Text("Over \($0)").frame(height: 24) }
                typed.focused($isTyping)
                    .toolbar {
                        if hasBar, isTyping {
                            ToolbarItemGroup(placement: .keyboard) { Spacer(); Button("Leave") { isTyping = false } }
                        }
                    }
                ForEach(0..<30, id: \.self) { Text("Under \($0)").frame(height: 24) }
            }
            .padding(.horizontal, 16)
        }
        .overlay(alignment: .top) { Text("\(top)").font(.caption2).accessibilityIdentifier("keyboard-top") }
        .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardDidShowNotification)) { note in
            top = Int((note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect)?.minY ?? 0)
        }
    }

    @ViewBuilder private var typed: some View {
        switch field {
        case "number": KozmosNumberInput(value: $number)
        case "area": KozmosTextarea(text: $text)
        case "combobox": KozmosCombobox(value: $pick, options: [])
        case "code": KozmosOTPInput(length: 6, value: $code)
        default: KozmosInput(text: $text)
        }
    }
}

/// Decision 335: Kozmos's own bottom sheet, opened from inside a stack inside
/// tabs, whose bars it covers. What it holds says what reached it.
private struct OwnSheetFixture: View {
    let kind: String
    let event: (String) -> Void
    @State private var shown = false
    @State private var second = false
    @State private var asked = false
    @State private var log: [String] = []
    @State private var note = ""
    @State private var volume = 50.0
    @State private var colour = ""
    @State private var drawn: CGSize = .zero
    @State private var crop: KozmosImageCrop?
    @State private var date = Date(timeIntervalSince1970: 1_779_451_200)
    @State private var query = ""

    private var statusBar: CGFloat {
        UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.windows.first?.safeAreaInsets.top }.max() ?? 0
    }

    private var logText: String { log.isEmpty ? "none" : log.joined(separator: "|") }

    var body: some View {
        TabView {
            NavigationStack {
                VStack(spacing: 24) {
                    Button("Open sheet") { shown = true }
                    Text(logText).accessibilityIdentifier("page-log")
                    Spacer()
                }
                .frame(maxWidth: .infinity)
                .padding(.top, 24)
                .navigationTitle("Levels")
                .navigationBarTitleDisplayMode(.inline)
                .toolbar { ToolbarItem(placement: .navigationBarTrailing) { Button("Bar action") { log.append("bar") } } }
                .kozmosBottomSheet(isPresented: $shown, dismissible: kind != "own-sheet-refused", title: "Places",
                                   showsCloseButton: true) { contents }
            }
            .tabItem { Label("Map", systemImage: "map") }
            Text("Saved places").tabItem { Label("Saved", systemImage: "star") }
        }
        .onChange(of: shown) { event($0 ? "open" : "closed") }
    }

    @ViewBuilder private var contents: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(logText).accessibilityIdentifier("sheet-log")
                Text("\(Int(statusBar))").accessibilityIdentifier("safe-top")
            }
            switch kind {
            case "own-sheet-field":
                ScrollView {
                    VStack(alignment: .leading, spacing: 12) {
                        ForEach(1..<9) { Text("Desk \($0)").frame(height: 32) }
                        KozmosInput(text: $note, label: "Note")
                    }
                }
            case "own-sheet-drags":
                Text("Pad \(Int(drawn.width)) \(Int(drawn.height))").accessibilityIdentifier("pad-log")
                Color.yellow.frame(height: 90)
                    .accessibilityElement().accessibilityLabel("Pad")
                    .gesture(DragGesture(minimumDistance: 0).onChanged { drawn = $0.translation })
                KozmosSlider(value: $volume, range: 0...100, label: "Volume")
                Text("Volume \(Int(volume))").accessibilityIdentifier("volume-log")
                KozmosImageCropper(image: Image(systemName: "photo"), imageSize: CGSize(width: 400, height: 1200), crop: $crop, showZoomControls: false)
                    .frame(width: 160)
                Text("Crop \(Int(crop?.y ?? 0))").accessibilityIdentifier("crop-log")
            case "own-sheet-pickers":
                KozmosCombobox(value: Binding(get: { "" }, set: { log.append($0) }), inputValue: $query,
                               options: ["Lobby", "Security", "Gate 12"].map { .init(value: $0.lowercased(), label: $0) },
                               label: "From", clearable: false, popupLayout: .overlay)
                KozmosDatePicker(selection: $date, label: "Visit date", today: Date(timeIntervalSince1970: 1_779_451_200),
                                 onValueChange: { _ in log.append("dated") })
                    .environment(\.timeZone, TimeZone(identifier: "UTC")!)
                    .environment(\.locale, Locale(identifier: "en_US"))
            case "own-sheet-over":
                SheetDismissButton()
                Button("Open another") { second = true }
                    .kozmosBottomSheet(isPresented: $second, detents: [.medium], title: "Another", showsCloseButton: true,
                                       closeLabel: "Close another") { Text("On top") }
                KozmosMenu(title: "More", content: KozmosMenuContent(items: [KozmosMenuItem(text: "Share")]),
                           onItemSelect: { log.append($0.text) })
                Button("Ask") { asked = true }
                KozmosSelect(value: colour.isEmpty ? nil : colour, placeholder: "Choose a colour", label: "Colour") {
                    KozmosSelectItem(value: "Red", label: "Red", selection: $colour)
                    KozmosSelectItem(value: "Blue", label: "Blue", selection: $colour)
                }
            default:
                ScrollView {
                    VStack(alignment: .leading, spacing: 0) {
                        ForEach(1..<41) { row in
                            Button("Row \(row)") { log.append("row \(row)") }.frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                        }
                    }
                }
            }
        }
        .padding(16)
        .overlay { if kind == "own-sheet-over" { KozmosDialog(isPresented: $asked, title: "Leave it?") } }
    }
}

private struct SheetDismissButton: View {
    @Environment(\.dismiss) private var dismiss
    var body: some View { Button("Leave by dismiss") { dismiss() } }
}

/// Decision 343: a toast on a page that scrolls, which was come to from
/// another. How long each one was there is written over the page by the app's
/// own clock, and how far the last one went from its place, left and right.
private struct ToastFixture: View {
    /// Nil keeps it.
    let time: TimeInterval?
    let event: (String) -> Void
    @State private var pages = ["page"]
    @State private var shown = false
    @State private var older = false
    @State private var since = Date()
    @State private var lasted: [String] = []
    @State private var moved = "none"

    var body: some View {
        NavigationStack(path: $pages) {
            Text("The first page").navigationDestination(for: String.self) { _ in page }
        }
        // From one side of the screen to the other.
        .padding(.horizontal, -16)
    }

    private var page: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 16) {
                Button("Show") { shown = true }
                Button("Hide") { shown = false }
                Button("Show older") { older = true }
                Text(lasted.isEmpty ? "none" : lasted.joined(separator: "|")).accessibilityIdentifier("toast-lasted")
                Text(moved).accessibilityIdentifier("toast-moved")
            }
            ScrollView {
                VStack(spacing: 0) {
                    ForEach(1..<41) { Text("Row \($0)").frame(maxWidth: .infinity, minHeight: 44) }
                }
            }
        }
        .navigationTitle("The toast's page")
        .navigationBarTitleDisplayMode(.inline)
        .overlay { KozmosToast(isPresented: $older, title: "Older", autoDismissAfter: nil) }
        .overlay {
            KozmosToast(isPresented: $shown, title: "Place saved", actionTitle: "Undo", autoDismissAfter: time) { event("undo") }
        }
        .onChange(of: shown) { now in
            event(now ? "shown" : "gone")
            if now { since = Date() } else { lasted.append(String(format: "%.1f", Date().timeIntervalSince(since))) }
        }
        .task(id: shown) { if shown { await follow() } }
    }

    /// Reads where the toast's words are, twenty times a second.
    @MainActor private func follow() async {
        var rest: CGFloat?, left: CGFloat = 0, right: CGFloat = 0
        while !Task.isCancelled {
            try? await Task.sleep(nanoseconds: 50_000_000)
            guard let x = Self.wordsStart() else { continue }
            left = min(left, x - (rest ?? x))
            right = max(right, x - (rest ?? x))
            if rest == nil { rest = x }
            moved = "\(Int(left)) \(Int(right))"
        }
    }

    private static func wordsStart() -> CGFloat? {
        func find(_ node: NSObject) -> NSObject? {
            if node.isAccessibilityElement { return node.accessibilityLabel == "Place saved" ? node : nil }
            if let items = node.accessibilityElements as? [NSObject], !items.isEmpty { return items.lazy.compactMap(find).first }
            let count = node.accessibilityElementCount()
            if count != NSNotFound, count > 0 {
                return (0..<count).lazy.compactMap { node.accessibilityElement(at: $0) as? NSObject }.compactMap(find).first
            }
            return (node as? UIView)?.subviews.lazy.compactMap(find).first
        }
        let windows = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(\.windows)
        return windows.lazy.compactMap(find).first?.accessibilityFrame.minX
    }
}
