import SwiftUI
import Figma

struct KozmosPOIResultCardConnect: FigmaConnect {
    let component = KozmosPOIResultCard.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8150"
    // A card with no live status; each status has its own connection below.
    var variant = ["LiveStatus": "None"]

    @FigmaString("Title Text")
    var title: String = "Kozmos Cafe"

    @FigmaEnum(
        "State",
        mapping: ["Default": false, "Selected": true, "Featured": false, "Unavailable": false]
    )
    var selected: Bool = false

    @FigmaEnum(
        "State",
        mapping: ["Default": false, "Selected": false, "Featured": true, "Unavailable": false]
    )
    var featured: Bool = false

    @FigmaEnum(
        "State",
        mapping: ["Default": true, "Selected": true, "Featured": true, "Unavailable": false]
    )
    var available: Bool = true

    // State reads off the KozmosPOIResultPresentation rather than
    // parameters, so the axis feeds the object. Hours Open, Soon and Closed
    // are the place's `availability` and its label, and Travel Time and Nearby
    // the result's `travelEstimate` (GAP-381). Host Action is one of
    // `hostActions` (GAP-028), which `onHostAction` runs.
    var body: some View {
        KozmosPOIResultCard(
            poi: KozmosPOIPresentation(
                id: "cafe",
                name: self.title,
                floorId: "l2",
                floorLabel: "Level 2",
                actions: []
            ),
            result: KozmosPOIResultPresentation(
                poiId: "cafe",
                resultIndex: 1,
                selected: self.selected,
                featured: self.featured,
                floorId: "l2",
                available: self.available
            ),
            onSelect: { _ in },
            onHostAction: { _, _ in }
        )
    }
}

// Decision 241 (GAP-348): a live status, drawn on the Default card and row,
// is the result's `liveStatus`, or the place's. Its words are each status's
// own text property, so a designer's survive an Update: one connection per
// status, as a set's text property has one default and an enum maps to
// literals.

struct KozmosPOIResultCardLiveStatusAvailableConnect: FigmaConnect {
    let component = KozmosPOIResultCard.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8150"
    var variant = ["LiveStatus": "Available"]

    @FigmaString("Title Text")
    var title: String = "Kozmos Cafe"

    @FigmaString("Available Text")
    var label: String = "Available"

    var body: some View {
        KozmosPOIResultCard(
            poi: KozmosPOIPresentation(
                id: "cafe",
                name: self.title,
                floorId: "l2",
                floorLabel: "Level 2",
                actions: []
            ),
            result: KozmosPOIResultPresentation(
                poiId: "cafe",
                resultIndex: 1,
                floorId: "l2",
                liveStatus: KozmosLiveStatusPresentation(state: .available, label: self.label)
            ),
            onSelect: { _ in }
        )
    }
}

struct KozmosPOIResultCardLiveStatusBusyConnect: FigmaConnect {
    let component = KozmosPOIResultCard.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8150"
    var variant = ["LiveStatus": "Busy"]

    @FigmaString("Title Text")
    var title: String = "Kozmos Cafe"

    @FigmaString("Busy Text")
    var label: String = "Busy"

    var body: some View {
        KozmosPOIResultCard(
            poi: KozmosPOIPresentation(
                id: "cafe",
                name: self.title,
                floorId: "l2",
                floorLabel: "Level 2",
                actions: []
            ),
            result: KozmosPOIResultPresentation(
                poiId: "cafe",
                resultIndex: 1,
                floorId: "l2",
                liveStatus: KozmosLiveStatusPresentation(state: .busy, label: self.label)
            ),
            onSelect: { _ in }
        )
    }
}

struct KozmosPOIResultCardLiveStatusUnknownConnect: FigmaConnect {
    let component = KozmosPOIResultCard.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8150"
    var variant = ["LiveStatus": "Unknown"]

    @FigmaString("Title Text")
    var title: String = "Kozmos Cafe"

    @FigmaString("Unknown Text")
    var label: String = "Status unknown"

    var body: some View {
        KozmosPOIResultCard(
            poi: KozmosPOIPresentation(
                id: "cafe",
                name: self.title,
                floorId: "l2",
                floorLabel: "Level 2",
                actions: []
            ),
            result: KozmosPOIResultPresentation(
                poiId: "cafe",
                resultIndex: 1,
                floorId: "l2",
                liveStatus: KozmosLiveStatusPresentation(state: .unknown, label: self.label)
            ),
            onSelect: { _ in }
        )
    }
}

// Out of date: grey with its time, "Busy · As of 09:36", whatever its state.
struct KozmosPOIResultCardLiveStatusStaleConnect: FigmaConnect {
    let component = KozmosPOIResultCard.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8150"
    var variant = ["LiveStatus": "Stale"]

    @FigmaString("Title Text")
    var title: String = "Kozmos Cafe"

    @FigmaString("Stale Status Text")
    var label: String = "Busy"

    @FigmaString("Stale Time Text")
    var staleLabel: String = "As of 09:36"

    var body: some View {
        KozmosPOIResultCard(
            poi: KozmosPOIPresentation(
                id: "cafe",
                name: self.title,
                floorId: "l2",
                floorLabel: "Level 2",
                actions: []
            ),
            result: KozmosPOIResultPresentation(
                poiId: "cafe",
                resultIndex: 1,
                floorId: "l2",
                liveStatus: KozmosLiveStatusPresentation(state: .busy, label: self.label, staleLabel: self.staleLabel)
            ),
            onSelect: { _ in }
        )
    }
}
