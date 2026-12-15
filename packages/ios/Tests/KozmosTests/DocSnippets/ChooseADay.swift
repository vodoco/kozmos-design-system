// Calendar.mdx's SwiftUI snippet ("Implementation"), word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// Kozmos's own calendar, drawn as React's: a day, chosen from
// minimumDate on, React's min; and a range over two months, reported as
// its start alone and then both ends, the first of each month closed.
struct ChooseADay: View {
    @State private var day: Date? = DateComponents(
        calendar: Calendar(identifier: .gregorian), year: 2026, month: 5, day: 25
    ).date
    @State private var stay = KozmosDateRangeValue()

    var body: some View {
        VStack {
            KozmosCalendar(
                selection: $day,
                minimumDate: DateComponents(
                    calendar: Calendar(identifier: .gregorian), year: 2026, month: 5, day: 1
                ).date
            )
            KozmosCalendar(
                range: $stay,
                months: 2,
                isDateUnavailable: { Calendar(identifier: .gregorian).component(.day, from: $0) == 1 }
            )
        }
    }
}
