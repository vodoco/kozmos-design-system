// TimePicker.mdx's Compose snippet ("Implementation"), word for word below
// the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.timepicker.KozmosTimePicker
import com.kozmos.components.timepicker.KozmosTimePickerHourCycle
import java.time.Duration
import java.time.LocalTime

// A Kozmos field, its label above, that opens React's list of times in
// Kozmos's Popover: every 15 minutes, on a 24-hour clock. time is null
// until one is chosen.
@Composable
fun ArrivalTime(time: LocalTime?, onTimeChange: (LocalTime) -> Unit) {
KozmosTimePicker(
    time = time,
    onTimeSelected = onTimeChange,
    label = "Arrival time",
    step = Duration.ofMinutes(15),
    hourCycle = KozmosTimePickerHourCycle.H23
)
}
