import SwiftUI
import Figma

struct KozmosPOIResultCardConnect: FigmaConnect {
    let component = KozmosPOIResultCard.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8150"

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

    // Decision 241 (GAP-348): the place's live status, under the meta in its
    // emotion. None is no status.
    @FigmaEnum(
        "LiveStatus",
        mapping: [
            "None": nil,
            "Available": KozmosLiveStatusPresentation(state: .available, label: "Available"),
            "Busy": KozmosLiveStatusPresentation(state: .busy, label: "Busy"),
            "Unknown": KozmosLiveStatusPresentation(state: .unknown, label: "Status unknown"),
            "Stale": KozmosLiveStatusPresentation(state: .busy, label: "Busy", staleLabel: "As of 09:36")
        ]
    )
    var liveStatus: KozmosLiveStatusPresentation? = nil

    // State and LiveStatus read off the KozmosPOIResultPresentation rather
    // than parameters, so the axes feed the object. Host Action is one of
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
                available: self.available,
                liveStatus: self.liveStatus
            ),
            onSelect: { _ in },
            onHostAction: { _, _ in }
        )
    }
}
