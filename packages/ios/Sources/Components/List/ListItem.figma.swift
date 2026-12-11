import SwiftUI
import Figma

// GAP-195, decision 135: the ListItem set, built by the plugin.
struct KozmosListItemConnect: FigmaConnect {
    let component = KozmosListItem.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2446-23108"

    @FigmaEnum("Selected", mapping: ["False": false, "True": true])
    var selected: Bool = false

    // GAP-357, decision 244: the leading mark's status.
    @FigmaEnum("Status", mapping: [
        "Done": KozmosListItemStatusValue.done,
        "Not Started": KozmosListItemStatusValue.todo,
        "In Progress": KozmosListItemStatusValue.inProgress,
        "Running": KozmosListItemStatusValue.running,
        "Failed": KozmosListItemStatusValue.failed,
        "Skipped": KozmosListItemStatusValue.skipped
    ])
    var status: KozmosListItemStatusValue = .done

    @FigmaString("Title Text")
    var title: String = "Explore the map"

    @FigmaString("Addon Text")
    var addon: String = "Viewer"

    @FigmaString("Description Text")
    var description: String = "Pan, zoom and change levels."

    @FigmaString("Meta Text")
    var meta: String = "2 min"

    @FigmaString("Action Text")
    var action: String = "Replay"

    var body: some View {
        KozmosListItem(self.title, description: self.description, meta: self.meta, selected: self.selected)
            .leading { KozmosListItemStatus(self.status) }
            .titleAddon { KozmosTag(self.addon, variant: .secondary) }
            .trailing { KozmosButton(self.action, variant: .outline, size: .sm) {} }
    }
}
