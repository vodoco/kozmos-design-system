// Calendar.mdx's SwiftUI snippet ("Implementation"), word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The system's calendar, SwiftUI's graphical DatePicker, in Kozmos's
// theme: one day, chosen from minimumDate on, React's min. The system
// calendar always holds a day and has no range: on iOS a range is
// KozmosDateRangePicker's.
struct ChooseADay: View {
    @State private var day = DateComponents(
        calendar: Calendar(identifier: .gregorian), year: 2026, month: 5, day: 25
    ).date!

    var body: some View {
        KozmosCalendar(
            selection: $day,
            minimumDate: DateComponents(
                calendar: Calendar(identifier: .gregorian), year: 2026, month: 5, day: 1
            ).date
        )
    }
}
