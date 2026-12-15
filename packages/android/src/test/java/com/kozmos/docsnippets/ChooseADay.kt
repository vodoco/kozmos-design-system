// Calendar.mdx's Compose snippet ("Implementation"), word for word below
// the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.kozmos.components.calendar.KozmosCalendar
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import java.time.LocalDate

// Material's inline date pickers in Kozmos's theme: a day, chosen from min
// on, and a range, reported as its start alone and then both ends. Material
// takes the first day of the week from the device's locale.
@Composable
fun ChooseADay() {
    var day by remember { mutableStateOf<LocalDate?>(LocalDate.of(2026, 5, 25)) }
    var stay by remember { mutableStateOf(KozmosDateRangeValue()) }
    Column {
        KozmosCalendar(value = day, onValueChange = { day = it }, min = LocalDate.of(2026, 5, 1))
        KozmosCalendar(
            value = stay,
            onValueChange = { stay = it },
            isDateUnavailable = { it.dayOfMonth == 1 }
        )
    }
}
