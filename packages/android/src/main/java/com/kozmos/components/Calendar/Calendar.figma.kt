package com.kozmos.components.calendar

import androidx.compose.runtime.Composable
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaVariant
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import java.time.LocalDate

// The set React's Calendar.figma.tsx connects (decision 104, GAP-206): one
// connect per Mode, as a day and a range take different values. Months is
// not mapped: Material's pickers show one month (the range picker a list of
// them), so Months=Two shows the same code. The days drawn are an example:
// in code they follow value, min, max and locale.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-19149")
@FigmaVariant("Mode", "Single")
class KozmosCalendarConnect {
    @Composable
    fun ComponentExample() {
        KozmosCalendar(
            value = LocalDate.of(2026, 5, 25),
            onValueChange = {}
        )
    }
}

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-19149")
@FigmaVariant("Mode", "Range")
class KozmosCalendarRangeConnect {
    @Composable
    fun ComponentExample() {
        KozmosCalendar(
            value = KozmosDateRangeValue(start = LocalDate.of(2026, 5, 21), end = LocalDate.of(2026, 5, 25)),
            onValueChange = {}
        )
    }
}
