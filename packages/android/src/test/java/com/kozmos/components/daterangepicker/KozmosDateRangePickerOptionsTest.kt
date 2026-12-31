package com.kozmos.components.daterangepicker

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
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
import com.kozmos.tokens.KozmosThemeTokens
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

    /** Else it is two blank boxes; and TalkBack hears the name once, as the field's. */
    @Test fun anEmptyFieldWithoutItsLabelDrawsItAsItsHint() {
        for (dark in listOf(false, true)) {
            var grey = 0
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) {
                grey = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
                KozmosDateRangePicker(KozmosDateRangeValue(), {}, label = "Stay", hideFieldLabels = true)
            }
            for (name in listOf("Start date", "End date")) {
                val field = drawn.field(name)
                assertTrue("$name, dark $dark", drawn.count(grey, field.copy(left = field.left + 32f, right = field.right - 4f), tolerance = 3) > 10)
                assertEquals("said once", emptyList<String>(), drawn.tree.merged.single { it.description == name }.texts)
            }
            val shown = paparazzi.drawPart(frames, dark, zoom = 1f) { KozmosDateRangePicker(KozmosDateRangeValue(), {}, label = "Stay") }
            val field = shown.field("Start date")
            assertEquals("under its label it is empty, as it was", 0, shown.count(grey, field.copy(left = field.left + 32f, right = field.right - 4f), tolerance = 3))
        }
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

    /** At large text a half row cut "Start date" to "St…": the two stand one under the other, as on an iPhone (GAP-581). */
    @Test fun atLargeTextTheFieldsStandOneUnderTheOther() {
        for (value in listOf(KozmosDateRangeValue(), stay)) {
            fun at(scale: Float) = paparazzi.drawPart(frames, zoom = 1f) {
                CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, scale)) {
                    KozmosDateRangePicker(value, {}, label = "Stay", hideFieldLabels = true)
                }
            }
            val usual = at(1f)
            for (drawn in listOf(usual, at(1.3f))) {
                assertEquals("side by side", drawn.field("Start date").top, drawn.field("End date").top, 0.5f)
                assertEquals("equal halves", drawn.field("Start date").width, drawn.field("End date").width, 0.5f)
            }
            val (start, end) = at(2f).let { it.field("Start date") to it.field("End date") }
            assertEquals("12 under it", 12f, end.top - start.bottom, 0.5f)
            assertEquals("each the whole width", usual.field("End date").right, start.right, 0.5f)
            assertEquals(start.width, end.width, 0.5f)
        }
    }

    @Test fun withNeitherTheFieldsAreWhereTheyWere() {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) { KozmosDateRangePicker(stay, {}, label = "Stay") }
        assertEquals(52f, drawn.field("Start date").top, 0.5f)
        assertTrue("its label is drawn", checkNotNull(drawn.extent(Rect(0f, 26f, 150f, 46f))).width > 50f)
    }
}
