package com.kozmos.components.looks

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.colorpicker.KozmosColorPicker
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.drawPart
import com.kozmos.components.languageswitcher.KozmosLanguageSwitcher
import com.kozmos.components.live
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.otpinput.KozmosOTPInput
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.radio.KozmosRadioGroup
import com.kozmos.components.radio.KozmosRadioGroupItem
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.languageswitcher.KozmosLanguageOption
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** The fields' faults, each measured against what React draws. */
class KozmosFieldLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** The words start 12 in, as every other field's: Material's own 16 set them off from the label's column. */
    @Test fun aTextareasWordsStartWhereAnInputsDo() {
        val drawn = paparazzi.drawPart(frames) { KozmosTextarea("Hello", {}) }
        val words = checkNotNull(drawn.extent(Rect(4f, 17f, 100f, 40f)))
        assertEquals("H's stem, 1 or so into its box", 12.9f, words.left, 1f)
    }

    /** The clear stands 12 inside the bar's end: its mark was 22 from it, on the corner. */
    @Test fun theSearchBarsClearIsInsideItsEnd() {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) { KozmosSearchBar("Cafe", {}, onClear = {}) }
        val clear = drawn.boxOf(drawn.tree.merged.first { it.description == "Clear search" })
        assertEquals("the mark's middle from the bar's end", 12f + 22f, 328f - clear.center.x, 1f)
    }

    /** A ring is focus's: a code with no focus showed one on its next cell. */
    @Test fun aCodeWithNoFocusDrawsNoRing() {
        for (dark in listOf(false, true)) {
            var ring = 0
            val drawn = paparazzi.drawPart(frames, dark) {
                ring = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                KozmosOTPInput("1", {}, length = 2)
            }
            assertEquals("pixels of the ring, dark $dark", 0, drawn.count(ring, checkNotNull(drawn.extent()), tolerance = 3))
        }
    }

    /** With it, the next cell's ring is theme/600, or the field's status where it has one: an error's edge stayed. */
    @Test fun anOtpsNextCellIsRingedWithFocus() {
        for (dark in listOf(false, true)) for (error in listOf(false, true)) {
            var theme = 0
            var danger = 0
            var cell = Rect.Zero
            var canvas = 1
            paparazzi.live(content = {
                CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                    KozmosMaterialTheme {
                        theme = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                        danger = KozmosThemeTokens.primitivesColorsEmotionalDanger600.toArgb()
                        Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0).onGloballyPositioned { canvas = it.size.width }.padding(16.dp)) {
                            KozmosOTPInput("1", {}, length = 2, error = error)
                        }
                    }
                }
            }) {
                frames(2)
                checkNotNull(read().merged.first { it.requestFocus != null }.requestFocus).invoke()
                frames(4)
                cell = read().merged.single { it.focused == true }.frame
            }
            val drawn = DrawnPixels(checkNotNull(frames.last))
            val scale = drawn.width.toFloat() / canvas
            fun count(colour: Int) = (0 until drawn.width).sumOf { x -> ((cell.top * scale).toInt()..(cell.bottom * scale).toInt()).count { y -> DrawnPixels.matches(drawn.argb(x, y), colour, 3) } }
            assertEquals("a ring of theme/600, dark $dark, error $error", !error, count(theme) > 100)
            assertEquals("danger edges, dark $dark, error $error", error, count(danger) > 200)
        }
    }

    /** An option every 52, its 44 and React's 8 between. */
    @Test fun aGroupsOptionsAreEightApart() {
        val drawn = paparazzi.drawPart(frames) {
            KozmosRadioGroup { KozmosRadioGroupItem("a", "a", {}, label = "One"); KozmosRadioGroupItem("b", "a", {}, label = "Two") }
        }
        val rows = listOf("One", "Two").map { name -> drawn.boxOf(drawn.tree.unmerged.first { it.texts == listOf(name) }).center.y }
        assertEquals("from one option to the next", 52f, rows[1] - rows[0], 0.8f)
    }

    private val panels: List<Pair<String, @Composable () -> Unit>> = listOf(
        "Combobox" to { KozmosCombobox("", { _, _ -> }, "x", {}, emptyList(), expanded = true, emptyText = "None") },
        "MultiSelect" to { KozmosMultiSelect(emptyList(), {}, "x", {}, emptyList(), expanded = true, emptyText = "None") },
        "ColorPicker" to { KozmosColorPicker("#135BEC", {}, defaultExpanded = true) }
    )

    /** An open part's panel is edged as a panel, not as a field: the subtle border. */
    @Test fun aPanelUnderAFieldHasThePanelsEdge() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for ((name, draw) in panels) {
            var subtle = 0
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) {
                subtle = KozmosThemeTokens.semanticsBorderSubtle.toArgb()
                draw()
            }
            // The first edge under the field, down the middle of its start's straight side.
            val field = 44f
            var y = field + 2f
            while (y < field + 40f && drawn.at(140f, y) == drawn.page) y += 0.25f
            val edge = drawn.extent(Rect(-4f, y + 20f, 4f, y + 24f)) { it == subtle }
            if (edge == null || !PartDrawing.near(edge.left, 0f)) wrong += "${if (dark) "dark" else "light"}, $name: its edge is not the subtle border"
        }
        assertEquals(emptyList<String>(), wrong)
    }

    /** With no language chosen, the placeholder is a placeholder's grey. */
    @Test fun noLanguageChosenReadsAsAPlaceholder() {
        for (dark in listOf(false, true)) {
            var ink = 0
            var grey = 0
            val drawn = paparazzi.drawPart(frames, dark) {
                ink = KozmosInk.Default.toArgb()
                grey = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
                KozmosLanguageSwitcher(listOf(KozmosLanguageOption("en", "English"), KozmosLanguageOption("tr", "Türkçe")), "", {})
            }
            val words = drawn.boxOf(drawn.tree.unmerged.first { it.texts == listOf("Choose language") })
            assertEquals("pixels of ink, dark $dark", 0, drawn.count(ink, words, tolerance = 3))
            assertTrue("no words in the placeholder's grey, dark $dark", drawn.count(grey, words, tolerance = 3) > 20)
        }
    }
}
