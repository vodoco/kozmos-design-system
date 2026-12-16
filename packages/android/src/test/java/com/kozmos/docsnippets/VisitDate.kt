// DatePicker.mdx's Compose snippet ("Implementation"), word for word below
// the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.datepicker.KozmosDatePicker
import java.time.LocalDate

// A Kozmos field, its label above, that opens Kozmos's own calendar in its
// Popover, as React's does. date is null until one is chosen, and is
// written in the locale's style; the first of each month is closed.
@Composable
fun VisitDate(date: LocalDate?, onDateChange: (LocalDate) -> Unit) {
KozmosDatePicker(
    date = date,
    onDateSelected = onDateChange,
    label = "Visit date",
    min = LocalDate.of(2026, 5, 1),
    isDateUnavailable = { it.dayOfMonth == 1 }
)
}
