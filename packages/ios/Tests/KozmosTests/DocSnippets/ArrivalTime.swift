// TimePicker.mdx's SwiftUI snippet ("Implementation"), word for word below
// this comment: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// A Kozmos field that opens React's list of times in Kozmos's Popover: every
// 15 minutes, on a 24-hour clock. The label above it names it for
// VoiceOver. There is always a time.
struct ArrivalTime: View {
@Binding var time: Date

    var body: some View {
        KozmosTimePicker(selection: $time, label: "Arrival time", step: 15 * 60, hourCycle: .h23)
    }

}
