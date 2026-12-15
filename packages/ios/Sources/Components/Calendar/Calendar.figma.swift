import SwiftUI
import Figma

// The set React's Calendar.figma.tsx connects (GAP-206): one connect per
// Mode, as a day and a range take different values, and Months is months,
// one or two, as Kozmos's own calendar draws them (decision 258). The days
// drawn are an example: in code they follow the selection, the month, the
// bounds and the locale.
struct KozmosCalendarConnect: FigmaConnect {
    let component = KozmosCalendar.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-19149"
    var variant = ["Mode": "Single"]

    @FigmaEnum("Months", mapping: ["One": 1, "Two": 2])
    var months: Int = 1

    var body: some View {
        KozmosCalendar(selection: .constant(Date()), months: months)
    }
}

struct KozmosCalendarRangeConnect: FigmaConnect {
    let component = KozmosCalendar.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-19149"
    var variant = ["Mode": "Range"]

    @FigmaEnum("Months", mapping: ["One": 1, "Two": 2])
    var months: Int = 1

    var body: some View {
        KozmosCalendar(range: .constant(KozmosDateRangeValue(start: nil, end: nil)), months: months)
    }
}
