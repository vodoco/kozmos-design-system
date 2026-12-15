import SwiftUI
import Figma

// The set React's Calendar.figma.tsx connects (decision 104, GAP-206), its
// Mode=Single variants only: the system calendar chooses one day. Months is
// not mapped, as the system calendar shows one month. A range on iOS is
// KozmosDateRangePicker's, so Mode=Range has no SwiftUI snippet. The day
// drawn is an example: in code it follows selection, the bounds and locale.
struct KozmosCalendarConnect: FigmaConnect {
    let component = KozmosCalendar.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-19149"
    var variant = ["Mode": "Single"]

    var body: some View {
        KozmosCalendar(selection: .constant(Date()))
    }
}
