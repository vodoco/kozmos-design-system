import SwiftUI
import Figma

struct KozmosSegmentedControlConnect: FigmaConnect {
    let component = KozmosSegmentedControl.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=309-5165"

    @FigmaString("Item 1 Text")
    var item1Text: String = "Overview"

    @FigmaString("Item 2 Text")
    var item2Text: String = "Details"

    @FigmaString("Item 3 Text")
    var item3Text: String = "Activity"

    @FigmaEnum(
        "Size",
        mapping: [
            "Small": KozmosSegmentedControlSize.sm,
            "Default": KozmosSegmentedControlSize.`default`,
            "Large": KozmosSegmentedControlSize.lg
        ]
    )
    var size: KozmosSegmentedControlSize = .default

    @FigmaEnum(
        "Active",
        mapping: [
            "One": 0,
            "Two": 1,
            "Three": 2
        ]
    )
    var activeIndex: Int = 0

    @FigmaEnum(
        "State",
        mapping: [
            "Default": "default",
            "Focus": "focus",
            "Disabled": "disabled",
            "Error": "error",
            "Mixed": "mixed"
        ]
    )
    var state: String = "default"

    // State=Error: the control in error, as React's `error` (GAP-375).
    @FigmaEnum(
        "State",
        mapping: [
            "Default": false,
            "Focus": false,
            "Disabled": false,
            "Error": true,
            "Mixed": false
        ]
    )
    var error: Bool = false

    // Show Error Text says why under it, in Error Text (GAP-378).
    @FigmaBoolean("Show Error Text")
    var saysWhy: Bool = false

    @FigmaString("Error Text")
    var errorText: String = "Choose a section before continuing."

    // Decision 191: no option chosen, and the "Multiple values" line.
    @FigmaString("Mixed Text")
    var mixedLabel: String = "Multiple values"

    var body: some View {
        KozmosSegmentedControl(
            selection: .constant(self.activeIndex),
            items: [self.item1Text, self.item2Text, self.item3Text],
            size: self.size,
            disabled: self.state == "disabled",
            error: self.error,
            errorMessage: self.error && self.saysWhy ? self.errorText : nil,
            mixed: self.state == "mixed",
            mixedLabel: self.mixedLabel
        )
    }
}
