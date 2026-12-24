package com.kozmos.components.disabled

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.accordion.KozmosAccordion
import com.kozmos.components.accordion.KozmosAccordionItem
import com.kozmos.components.accordion.KozmosAccordionTrigger
import com.kozmos.components.aisearchbutton.KozmosAISearchButton
import com.kozmos.components.categorytile.KozmosCategoryTile
import com.kozmos.components.checkbox.KozmosCheckbox
import com.kozmos.components.chip.KozmosChip
import com.kozmos.components.colorpicker.KozmosColorPicker
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.listbox.KozmosListbox
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.poiresultcard.KozmosPOIResultCard
import com.kozmos.components.poiresultcard.KozmosPOIResultPresentationStyle
import com.kozmos.components.radio.KozmosRadioGroup
import com.kozmos.components.radio.KozmosRadioGroupItem
import com.kozmos.components.routeoptioncard.KozmosRouteOptionCard
import com.kozmos.components.settingsrow.KozmosSettingsRow
import com.kozmos.components.slider.KozmosSlider
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.tree.KozmosTree
import com.kozmos.components.tree.KozmosTreeNode
import com.kozmos.contracts.KozmosCategoryPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import com.kozmos.contracts.KozmosRouteOptionPresentation
import com.kozmos.contracts.KozmosRoutePreference
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import kotlin.math.roundToInt

/**
 * A part that takes no press does not look as if it did. These stopped the
 * press and drew on as before: a Material Surface's `enabled` changes nothing
 * it draws.
 */
class KozmosDisabledLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** A part drawn at [strength] when it is disabled, all of it but its outer [edge]. */
    private class Faded(val name: String, val strength: Float = 0.5f, val edge: Float = 0f, val draw: @Composable (enabled: Boolean) -> Unit)

    private val place = KozmosPOIPresentation("coffee", "Harbour Coffee Co.", floorId = "1", floorLabel = "Level 1")

    private val faded = listOf(
        Faded("Chip") { KozmosChip("Cafes", enabled = it, onClick = {}) },
        Faded("Chip, selected") { KozmosChip("Cafes", enabled = it, selected = true, onClick = {}) },
        Faded("CategoryTile") {
            KozmosCategoryTile(KozmosCategoryPresentation("food", "Food", resultCount = 4), {}, Modifier.width(100.dp), enabled = it) { KozmosIcon("bus") }
        },
        Faded("RouteOptionCard") {
            KozmosRouteOptionCard(
                KozmosRouteOptionPresentation("q", "Quickest", 360.0, "6 min", 420.0, "420 m", KozmosRoutePreference.Quickest, selected = true),
                {}, Modifier.width(140.dp), enabled = it
            )
        },
        // Its reason, when it has one, stays at full strength, and so does its
        // edge, whose corner's arc reaches 6 in.
        Faded("POIResultCard", strength = 0.6f, edge = 7f) {
            KozmosPOIResultCard(place, KozmosPOIResultPresentation("coffee", 1, available = it), {}, Modifier.width(140.dp), presentationStyle = KozmosPOIResultPresentationStyle.Sdk)
        },
        Faded("Tree's row") {
            Box(Modifier.height(60.dp).width(140.dp)) { KozmosTree(listOf(KozmosTreeNode("store", "Store room", count = 3, disabled = !it))) }
        }
    )

    @Test fun aFadedPartIsFadedWhole() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for (part in faded) {
            val on = paparazzi.drawPart(frames, dark) { part.draw(true) }
            val off = paparazzi.drawPart(frames, dark) { part.draw(false) }
            val box = checkNotNull(on.extent()) { "${part.name} drew nothing" }.deflate(part.edge)
            var drawn = 0
            var bright = 0
            points(box) { x, y ->
                val before = on.at(x, y)
                if (!DrawnPixels.matches(before, on.page, 24)) {
                    drawn++
                    if (!DrawnPixels.matches(off.at(x, y), mix(before, on.page, part.strength), 10)) bright++
                }
            }
            if (drawn < 40 || bright > drawn / 50) wrong += "${if (dark) "dark" else "light"}, ${part.name}: $bright of $drawn points are not at ${part.strength}"
        }
        assertEquals(emptyList<String>(), wrong)
    }

    /** A part whose disabled words and marks take another colour: [ink] in place of [lost]. */
    private class Inked(
        val name: String,
        val ink: @Composable () -> Color,
        val lost: @Composable () -> Color,
        val draw: @Composable (enabled: Boolean) -> Unit
    )

    private val grey: @Composable () -> Color = { KozmosThemeTokens.primitivesColorsForeground500 }
    private val black: @Composable () -> Color = { KozmosInk.Default }
    private val theme: @Composable () -> Color = { KozmosThemeTokens.primitivesColorsTheme600 }
    private val options = listOf(KozmosListboxOption("a", "Filters", "On the map"), KozmosListboxOption("b", "Layers"))

    private val inked = listOf(
        Inked("AISearchButton's disc", { KozmosThemeTokens.semanticsDisabledFill }, { KozmosThemeTokens.primitivesColorsBackground0 }) { KozmosAISearchButton({}, enabled = it) },
        Inked("Listbox's names", grey, black) { KozmosListbox(options, emptyList(), enabled = it) },
        Inked("Listbox's check", grey, theme) { KozmosListbox(options, listOf("a"), enabled = it) },
        Inked("Accordion's title", grey, black) { enabled ->
            KozmosAccordion { KozmosAccordionItem(disabled = !enabled) { KozmosAccordionTrigger("a", null, {}, "Where are the lifts?") } }
        },
        Inked("SettingsRow's name", { KozmosThemeTokens.primitivesColorsForeground400 }, black) {
            KozmosSettingsRow("Voice guidance", enabled = it, showDivider = false) { modifier, _ -> Box(modifier) }
        },
        Inked("ColorPicker's value", grey, black) { KozmosColorPicker("#135BEC", {}, enabled = it) },
        Inked("Slider's thumb and range", grey, theme) { KozmosSlider(50f, {}, valueRange = 0f..100f, enabled = it) }
    )

    @Test fun aDisabledPartTakesTheDisabledColours() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for (part in inked) {
            var ink = 0
            var lost = 0
            val off = paparazzi.drawPart(frames, dark) {
                ink = part.ink().toArgb()
                lost = part.lost().toArgb()
                part.draw(false)
            }
            // Every part's drawing but the disc's ring stands on the page, which is a colour of its own.
            val box = checkNotNull(off.extent()) { "${part.name} drew nothing" }
            val taken = off.count(ink, box, tolerance = 3)
            val left = if (lost == off.page) 0 else off.count(lost, box, tolerance = 3)
            if (taken < 20 || left > 0) wrong += "${if (dark) "dark" else "light"}, ${part.name}: $taken pixels of the disabled colour, $left of the enabled"
        }
        assertEquals(emptyList<String>(), wrong)
    }

    /** Off and disabled, the box is the line's own grey: Material edged it blue, as if it were chosen. */
    @Test fun aDisabledEmptyCheckboxIsNotEdgedAsAChosenOne() {
        for (dark in listOf(false, true)) {
            val drawn = paparazzi.drawPart(frames, dark) { KozmosCheckbox(false, {}, enabled = false) }
            val box = checkNotNull(drawn.extent()) { "no box was drawn" }
            var blue = 0
            points(box) { x, y -> drawn.at(x, y).let { if ((it and 0xFF) - (it shr 16 and 0xFF) > 40) blue++ } }
            assertEquals("blue points, dark $dark", 0, blue)
        }
    }

    /** The group's flag draws each option as the option's own does. */
    @Test fun aDisabledRadioGroupDrawsItsOptionsDisabled() {
        val drawn = listOf<@Composable () -> Unit>(
            { KozmosRadioGroup(enabled = false) { KozmosRadioGroupItem("a", "a", {}, label = "Option one") } },
            { KozmosRadioGroup { KozmosRadioGroupItem("a", "a", {}, label = "Option one", enabled = false) } }
        ).map { paparazzi.drawPart(frames) { it() } }
        val box = checkNotNull(drawn[1].extent())
        var apart = 0
        points(box) { x, y -> if (!DrawnPixels.matches(drawn[0].at(x, y), drawn[1].at(x, y), 3)) apart++ }
        assertEquals("points the two draw apart", 0, apart)
    }

    private fun points(box: Rect, at: (Float, Float) -> Unit) {
        var y = box.top + 0.25f
        while (y < box.bottom) {
            var x = box.left + 0.25f
            while (x < box.right) {
                at(x, y)
                x += 0.5f
            }
            y += 0.5f
        }
    }

    private fun mix(over: Int, under: Int, strength: Float): Int {
        fun channel(shift: Int) = ((over shr shift and 0xFF) * strength + (under shr shift and 0xFF) * (1 - strength)).roundToInt() shl shift
        return (0xFF shl 24) or channel(16) or channel(8) or channel(0)
    }
}
