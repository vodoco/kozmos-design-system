package com.kozmos.components.calendar

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType
import com.figma.code.connect.FigmaVariant
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import java.time.LocalDate

// The set React's Calendar.figma.tsx connects (GAP-206): one connect per
// Mode, as a day and a range take different values, and Months is months,
// one or two, as Kozmos's own calendar draws them (decision 258). The days
// drawn are an example: in code they follow value, month, min, max and
// locale.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-19149")
@FigmaVariant("Mode", "Single")
class KozmosCalendarConnect {
    @FigmaProperty(FigmaType.Enum, "Months")
    val months: Int = Figma.mapping(
        "One" to 1,
        "Two" to 2
    )

    @Composable
    fun ComponentExample() {
        KozmosCalendar(
            value = LocalDate.of(2026, 5, 25),
            onValueChange = {},
            months = months
        )
    }
}

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-19149")
@FigmaVariant("Mode", "Range")
class KozmosCalendarRangeConnect {
    @FigmaProperty(FigmaType.Enum, "Months")
    val months: Int = Figma.mapping(
        "One" to 1,
        "Two" to 2
    )

    @Composable
    fun ComponentExample() {
        KozmosCalendar(
            value = KozmosDateRangeValue(start = LocalDate.of(2026, 5, 21), end = LocalDate.of(2026, 5, 25)),
            onValueChange = {},
            months = months
        )
    }
}
