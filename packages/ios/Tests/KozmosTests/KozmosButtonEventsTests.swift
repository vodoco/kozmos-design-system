#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-648: every Kozmos button tells analytics of its press, `button_clicked`
/// with its variant and its emotion, as React's Button does; and a press its
/// part has an event for is that event alone where React's
/// `WithoutGenericClick` holds the button's back. As Compose's
/// `KozmosAnalyticsEventsTest`.
final class KozmosButtonEventsTests: XCTestCase {
    private let ghost = [SentEvents.button("ghost")]
    private let filled = [SentEvents.button("default")]
    private let outlined = [SentEvents.button("outline", "neutral")]

    /// What each press sends is what React's sends.
    @MainActor private func check<V: View>(
        _ part: String, _ presses: [(name: String, events: [String])], size: CGSize = CGSize(width: 390, height: 844),
        file: StaticString = #filePath, line: UInt = #line, @ViewBuilder _ view: () -> V
    ) async throws {
        let sent = try await eventsSent(by: view(), size: size, pressing: presses.map(\.name))
        for (press, events) in zip(presses, sent) {
            XCTAssertEqual(events, press.events, "\(part), \(press.name)", file: file, line: line)
        }
    }

    // MARK: The buttons

    @MainActor func testAButtonSendsItsVariantAndItsEmotionBeforeItRuns() async throws {
        let variants: [(KozmosButtonVariant, String)] = [
            (.default, "default"), (.destructive, "destructive"), (.outline, "outline"), (.secondary, "secondary"),
            (.ghost, "ghost"), (.link, "link"), (.glass, "glass"), (.subtle, "subtle"), (.ai, "ai"),
        ]
        for (variant, name) in variants {
            try await check("Button", [("Go", [SentEvents.button(name)])]) { KozmosButton("Go", variant: variant) {} }
        }
        let emotions: [(KozmosButtonEmotion, String)] = [
            (.themed, "themed"), (.neutral, "neutral"), (.success, "success"), (.danger, "danger"),
            (.informative, "informative"), (.alert, "alert"),
        ]
        for (emotion, name) in emotions {
            try await check("Button", [("Go", [SentEvents.button("default", name)])]) { KozmosButton("Go", emotion: emotion) {} }
        }
        let sent = SentEvents()
        var order: [String] = []
        let button = KozmosButton("Go") { order = sent.take() + ["run"] }
        try await inspectAccessibility(button.environment(\.kozmosAnalytics, sent.tracker)) { window in
            XCTAssertTrue(try accessibilityElement(named: "Go", in: window).accessibilityActivate())
        }
        XCTAssertEqual(order, filled + ["run"], "told before the press runs")
    }

    @MainActor func testAnIconButtonAFloatingOneAndAMapControlSendTheirs() async throws {
        try await check("IconButton", [("Filters", ghost)]) {
            KozmosIconButton(iconName: "settings-01") {}.accessibilityLabel("Filters")
        }
        try await check("IconButton", [("Filters", [SentEvents.button("secondary", "danger")])]) {
            KozmosIconButton(iconName: "settings-01", variant: .secondary, emotion: .danger) {}.accessibilityLabel("Filters")
        }
        try await check("FloatingActionButton", [("Add", filled)]) { KozmosFloatingActionButton(accessibilityLabel: "Add") {} }
        try await check("FloatingActionButton", [("Add", [SentEvents.button("secondary", "success")])]) {
            KozmosFloatingActionButton(accessibilityLabel: "Add", variant: .secondary, emotion: .success) {}
        }
        // Filled and on is the filled tier; every other map control the ghost.
        for (emphasis, pressed, tier) in [(KozmosMapControlButtonEmphasis.tinted, true, "ghost"), (.filled, false, "ghost"), (.filled, true, "default")] {
            try await check("MapControlButton", [("Layers", [SentEvents.button(tier)])]) {
                KozmosMapControlButton(label: "Layers", emphasis: emphasis, pressed: pressed, action: {}, icon: { KozmosIcon("layers-three-01") })
            }
        }
    }

    @MainActor func testAButtonThatIsOffOrBusySendsNothing() async throws {
        let sent = SentEvents()
        let buttons = VStack {
            KozmosButton("One", isDisabled: true) {}
            KozmosButton("Two", isLoading: true) {}
            KozmosButton("Three") {}.disabled(true)
            KozmosIconButton(iconName: "settings-01", isDisabled: true) {}.accessibilityLabel("Four")
            KozmosFloatingActionButton(accessibilityLabel: "Five", isLoading: true) {}
        }
        try await inspectAccessibility(buttons.environment(\.kozmosAnalytics, sent.tracker)) { window in
            for name in ["One", "Two", "Three", "Four", "Five"] {
                _ = try accessibilityElement(named: name, in: window).accessibilityActivate()
            }
            try await Task.sleep(nanoseconds: 150_000_000)
        }
        XCTAssertEqual(sent.take(), [])
    }

    // MARK: The parts' own buttons

    /// The button's event, and nothing of the part's.
    @MainActor func testAPartsOwnButtonIsAButton() async throws {
        try await check("AICompanionPanel", [("Close assistant", outlined)]) {
            KozmosAICompanionPanel(onClose: {}) { Text("Hello") }
        }
        try await check("AIInputBar", [("Send", filled)]) { KozmosAIInputBar(text: .constant("Where is gate 7"), onSubmit: { _ in }) }
        try await check("ArrivalPanel", [("Done", filled)]) { KozmosArrivalPanel(destination: "Gate 7", onDone: {}) }
        try await check("CategoryField", [("Clear", [SentEvents.button("ghost", "neutral")])]) {
            KozmosCategoryField(label: "Coffee", clearLabel: "Clear", onClear: {}) { KozmosIcon("coffee") }
        }
        try await check("ClientAppBanner", [("Open", filled), ("Dismiss", ghost)]) {
            KozmosClientAppBanner(appName: "App", actionLabel: "Open", onAction: {}, onDismiss: {})
        }
        try await check("CodeBlock", [("Copy", ghost)]) { KozmosCodeBlock("fid: 0f3c", label: "YAML", copyable: true) }
        try await check("ImageCropper", [("Zoom in", [SentEvents.button("outline")])]) { Cropper() }
        try await check("Itinerary", [("Change From", ghost)]) {
            KozmosItinerary(origin: "Main entrance", steps: [], destination: "Gate 7", onEditOrigin: {})
        }
        try await check("LanguageSwitcher", [("Retry", ghost)]) {
            KozmosLanguageSwitcher(languages: [KozmosLanguageOption(id: "en", label: "English")], selectedLocale: "en", onLocaleRequest: { _ in },
                                   error: "It did not change", onRetry: {})
        }
        try await check("MapInfoPanel", [("Close information", ghost)]) { KozmosMapInfoPanel(content: KozmosMapInfoContent(title: "About")) {} }
        try await check("RouteSummary", [("End route", [SentEvents.button("destructive")])]) {
            KozmosRouteSummary(etaText: "6 min", distanceText: "420 m", onEndRoute: {})
        }
        try await check("RouteSummary", [("Start navigation", filled)]) {
            KozmosRouteSummary(etaText: "6 min", distanceText: "420 m", state: .preview, onStartNavigation: {})
        }
        try await check("RouteSetupPanel", [("Close route setup", outlined), ("Continue", filled)]) {
            KozmosRouteSetupPanel(ready: true, onContinue: {}, onClose: {}) { Text("Fields") }
        }
        try await check("SaveLocationCard", [("Edit location note", ghost)]) { KozmosSaveLocationCard(isSaved: true, onEditNote: {}) }
    }

    @MainActor func testATourStepsButtonsAreButtons() async throws {
        try await check("TourStep", [
            ("Close", ghost), ("Don't show again", [SentEvents.button("link")]), ("Back", ghost),
            ("Not now", [SentEvents.button("outline")]), ("Next", filled),
        ]) {
            KozmosTourStep(title: "Welcome", onBack: {}, onNext: {}, onSecondary: {}, onDismiss: {}, onClose: {})
        }
    }

    /// Go and a pressed toggle are filled, and every other of a place's
    /// buttons outlined.
    @MainActor func testAPlacesButtonsAreButtons() async throws {
        let themed = [SentEvents.button("default", "themed")]
        try await check("POIDetailPanel", [("Go", themed), ("Share", outlined), ("Saved", themed), ("Close", outlined)]) {
            VStack {
                POIDetailActionButton(label: "Go", primary: true) {}
                POIDetailActionButton(label: "Share") {}
                POIDetailActionButton(label: "Saved", iconName: "bookmark", iconOnly: true, state: KozmosPOIActionState(pressed: true)) {}
                POIDetailActionButton(label: "Close", iconName: "x-close", iconOnly: true) {}
            }
        }
    }

    /// The web's card has no close. The iPhone's is an icon button, whichever
    /// way it is named: VoiceOver presses a stand-in for one named by the system.
    @MainActor func testAPlaceCardsCloseIsAButton() async throws {
        for label in ["Shut", nil] {
            let sent = SentEvents()
            var closed = 0
            let card = KozmosPOICard(title: "Harbour Coffee", closeLabel: label, onClose: { closed += 1 })
            try await inspectAccessibility(card.environment(\.kozmosAnalytics, sent.tracker)) { window in
                let close = try XCTUnwrap(accessibilityElements(window).first { $0.accessibilityTraits.contains(.button) })
                XCTAssertTrue(close.accessibilityActivate())
            }
            XCTAssertEqual(closed, 1)
            XCTAssertEqual(sent.take(), ghost, "named \(label ?? "by the system")")
        }
    }

    /// The button's and then the part's own, as on the web.
    @MainActor func testAMapControlSendsItsPressAndWhatItDoes() async throws {
        try await check("MapControlsGroup", [
            ("Zoom in", ghost + ["MapControlsGroup zoom_in"]), ("Zoom out", ghost + ["MapControlsGroup zoom_out"]),
            ("Reset bearing", ghost + ["MapControlsGroup compass_reset"]), ("Locate", ghost + ["MapControlsGroup my_location_triggered"]),
        ]) {
            KozmosMapControlsGroup(
                compassBearing: 40, onZoomIn: {}, onZoomOut: {}, onCompassReset: {}, onMyLocation: {}, zoomInLabel: "Zoom in",
                zoomOutLabel: "Zoom out", compassResetLabel: "Reset bearing", locationLabel: "Locate")
        }
        for variant in [KozmosFloorSelectorVariant.collapsible] {
            try await check("FloorSelector", [("Level 1", ghost + ["FloorSelector floor_selector_expanded floor=1"])]) {
                KozmosFloorSelector(floors: floors, selectedFloor: .constant("1"), variant: variant)
            }
        }
    }

    private let floors = [
        KozmosFloorPresentation(id: "2", label: "Level 2", shortLabel: "2"), KozmosFloorPresentation(id: "1", label: "Level 1", shortLabel: "1"),
    ]

    /// The part's own alone.
    @MainActor func testAPressItsPartTellsOfIsThatAlone() async throws {
        try await check("SaveLocationCard", [
            ("Remove Location", ["SaveLocationCard save_toggled isSaved=false"]), ("Guide Me", ["SaveLocationCard route_requested"]),
        ]) { KozmosSaveLocationCard(isSaved: true, onSaveToggle: {}, onRouteToLocation: {}) }
        try await check("FeedbackCard", [("Submit Feedback", ["FeedbackCard feedback_submitted rating=4"])]) { KozmosFeedbackCard(initialRating: 4) }
        try await check("WayfindingCard", [("Close navigation", ["WayfindingCard wayfinding_card_closed"])]) {
            KozmosWayfindingCard(onClose: {}) { Text("Route") }
        }
        let file = KozmosFileUploadFile(url: URL(string: "https://files.example.com/plan.pdf")!, name: "plan.pdf", size: 1024)
        for preview in [KozmosFileUploadPreview.none, .image] as [KozmosFileUploadPreview] {
            let sent = try await eventsSent(by: KozmosFileUpload(preview: preview, value: [file]), pressing: ["Remove file: plan.pdf"])
            XCTAssertEqual(sent.first??.filter { $0.hasPrefix("Button") }, [], "FileUpload, \(preview)")
        }
        let change = try await eventsSent(by: KozmosFileUpload(preview: .image, value: [file]), pressing: ["Change: plan.pdf"])
        XCTAssertEqual(change, [[]], "the picker is opened, and no file chosen")
        let choose = try await eventsSent(by: KozmosFileUpload(variant: .button), pressing: ["Choose file"])
        XCTAssertEqual(choose, [[]], "the picker is opened, and no file chosen")
    }

    @MainActor func testAResultsActionIsTheResultsAlone() async throws {
        let place = KozmosPOIPresentation(id: "coffee", name: "Harbour Coffee", floorLabel: "Level 1", actions: [.navigate])
        let result = KozmosPOIResultPresentation(
            poiId: "coffee", resultIndex: 1, selected: true,
            actions: [KozmosPOIResultActionPresentation(action: .navigate, label: "Go", primary: true)],
            hostActions: [KozmosPOIHostActionPresentation(id: "reserve", label: "Reserve")])
        let sent = try await eventsSent(
            by: KozmosPOIResultCard(poi: place, result: result, onSelect: { _ in }, onAction: { _, _ in }, onHostAction: { _, _ in }),
            pressing: ["Go", "Reserve"])
        for events in sent {
            XCTAssertEqual(events?.count, 1, "one press, one event")
            XCTAssertTrue(events?.first?.hasPrefix("POIResultCard poi_result_action") == true, "\(String(describing: events))")
        }
    }

    // MARK: Links

    /// Where it goes, and then it goes there, by the app's own way where it
    /// has one.
    @MainActor func testALinkSendsWhereItGoesAndGoesThere() async throws {
        let to = "https://example.com/terms"
        let url = URL(string: to)!
        let attribution = KozmosMapAttribution(credits: [KozmosMapAttributionCredit(id: "a", label: "OpenStreetMap", href: to)])
        let links = VStack {
            KozmosLink("Terms", destination: url)
            KozmosLink("Help", destination: url, external: true)
            attribution.link(attribution.credits[0], to: url)
        }
        let panel = KozmosMapInfoPanel(content: KozmosMapInfoContent(title: "About", links: [KozmosMapInfoEntry(id: "p", label: "Privacy", href: to)])) {}
        for (view, names) in [(AnyView(links), ["Terms", "Help", "OpenStreetMap"]), (AnyView(panel), ["Privacy"])] {
            var opened: [URL] = []
            let sent = try await eventsSent(
                by: view.environment(\.openURL, OpenURLAction { opened.append($0); return .handled }), pressing: names)
            XCTAssertEqual(sent, names.map { _ in ["Link link_clicked href=\(to)"] }, "\(names)")
            XCTAssertEqual(opened, names.map { _ in url }, "each is opened once")
        }
    }
}

private struct Cropper: View {
    @State private var crop: KozmosImageCrop?

    var body: some View {
        KozmosImageCropper(
            image: Image(systemName: "photo"), imageSize: CGSize(width: 1600, height: 1200), crop: $crop,
            label: "Photo", zoomInLabel: "Zoom in", zoomOutLabel: "Zoom out"
        ).frame(width: 300)
    }
}
#endif
