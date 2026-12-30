package com.kozmos.components.daterangepicker

import androidx.compose.ui.geometry.Rect
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.popupWindows
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import java.time.LocalDate
import java.util.Locale
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-421: a range's description, its fields without their labels, and a range with an empty end. */
class KozmosDateRangePickerOptionsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val stay = KozmosDateRangeValue(LocalDate.of(2026, 5, 25), LocalDate.of(2026, 5, 29))

    private fun PartDrawing.field(name: String): Rect = boxOf(tree.merged.single { it.description == name })
    private fun PartDrawing.top(text: String) = boxOf(tree.unmerged.first { it.texts == listOf(text) }).top

    @Test fun aDescriptionIsBetweenTheRangesLabelAndItsFields() {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) { KozmosDateRangePicker(stay, {}, label = "Stay", description = "Up to a week.") }
        assertEquals("6 under the label", 26f, drawn.top("Up to a week."), 0.5f)
        assertEquals("the fields' own labels 6 under it, and the fields 6 under those", 78f, drawn.field("Start date").top, 0.5f)
    }

    /** One field tall under its label, and each field still named. */
    @Test fun fieldsWithoutTheirLabelsAreOneLineUnderTheRanges() {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) { KozmosDateRangePicker(stay, {}, label = "Stay", hideFieldLabels = true) }
        for (name in listOf("Start date", "End date")) assertEquals("$name, 6 under the range's label", 26f, drawn.field(name).top, 0.5f)
        assertEquals("nothing under the fields", 70f, checkNotNull(drawn.extent()).bottom, 0.75f)
    }

    @Test fun aRangeWithAnEmptyEndShowsWhatItHasAndOpensOnIt() {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) { KozmosDateRangePicker(stay.copy(end = null), {}) }
        assertTrue("2026" in drawn.tree.merged.single { it.description == "Start date" }.texts.single())
        assertEquals(emptyList<String>(), drawn.tree.merged.single { it.description == "End date" }.texts)
        var heard: KozmosDateRangeValue? = null
        paparazzi.live(content = { KozmosMaterialTheme { KozmosDateRangePicker(KozmosDateRangeValue(start = null, end = LocalDate.of(2026, 5, 29)), { heard = it }, today = LocalDate.of(2026, 5, 4), locale = Locale.US) } }) {
            read().named("Start date").click!!()
            frames(20)
            val day = readSemanticsOf(popupWindows(view.rootView).single()).merged.first { it.click != null && it.description.orEmpty().contains("May 12") }
            day.click!!()
            frames(3)
            assertEquals("a day chosen starts a range anew", KozmosDateRangeValue(LocalDate.of(2026, 5, 12), null), heard)
        }
    }

    @Test fun withNeitherTheFieldsAreWhereTheyWere() {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) { KozmosDateRangePicker(stay, {}, label = "Stay") }
        assertEquals(52f, drawn.field("Start date").top, 0.5f)
        assertTrue("its label is drawn", checkNotNull(drawn.extent(Rect(0f, 26f, 150f, 46f))).width > 50f)
    }
}
