package com.kozmos.components.listbox

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.languageswitcher.KozmosLanguageOption
import com.kozmos.components.languageswitcher.KozmosLanguageSwitcher
import com.kozmos.components.live
import com.kozmos.components.looks.compositionsIn
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.KozmosSelectItem
import com.kozmos.components.select.KozmosSelectTrigger
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.roundToInt

/**
 * An open list starts with its chosen row in view, as the web's do: moved the
 * least that shows it, before any of its rows is drawn, and not at all where
 * it is seen already. Each opened at its first row, wherever the choice was.
 */
@OptIn(ExperimentalMaterial3Api::class)
class KozmosOpenListStartTest {
    private val frames = KeptFrames()

    /** 360 by 640. */
    @get:Rule val paparazzi = Paparazzi(deviceConfig = DeviceConfig.NEXUS_5, snapshotHandler = frames.handler)

    private var open by mutableStateOf(false)
    private val names = (1..20).map { "Level $it" }
    private val options = names.map { KozmosListboxOption(it, it) }

    /** How far a list's row [chosen] is from its top and from its foot once [field] was opened, and that it was never drawn anywhere else. */
    private fun seen(chosen: String, at: Alignment = Alignment.TopStart, fill: Boolean = true, openIt: LiveSemantics.() -> Unit = { open = true }, field: @Composable () -> Unit): Pair<Int, Int> {
        val drawn = mutableListOf<DrawnPixels>()
        var list = Rect.Zero
        var row = Rect.Zero
        var width = 1
        open = false
        paparazzi.live(content = {
            CompositionLocalProvider(LocalKozmosAnimatorScale provides 0f) {
                KozmosMaterialTheme { Box(Modifier.fillMaxSize().background(Color.White).padding(16.dp)) { Box(Modifier.align(at).width(240.dp)) { field() } } }
            }
        }) {
            frames(4)
            openIt()
            repeat(24) {
                frames(1)
                frames.last?.let { drawn += DrawnPixels(it) }
            }
            width = view.rootView.width
            for (window in compositionsIn(view.rootView)) {
                val all = readSemanticsOf(window).merged
                val corner = IntArray(2).also(window::getLocationInWindow).let { Offset(it[0].toFloat(), it[1].toFloat()) }
                list = all.firstOrNull { it.scrollBy != null && it.frame.height > 300f }?.frame?.translate(corner) ?: continue
                row = all.first { chosen in it.texts && it.selected != null }.frame.translate(corner)
            }
        }
        assertTrue("no list opened", list.height > 0f)
        val scale = drawn.last().width.toFloat() / width
        fun DrawnPixels.words(): Boolean {
            // Down the first letters of the rows, 24 in.
            val from = ((list.top + 45f) * scale).toInt()
            return (from until ((list.bottom - 45f) * scale).toInt()).any { y -> (0 until 24).any { x -> argb(((list.left + 72f) * scale).toInt() + x, y).let { it and 0xFF } < 90 } }
        }
        val wrong = drawn.withIndex().filter { (_, frame) -> frame.words() && fill && !DrawnPixels.matches(frame.argb((row.center.x * scale).toInt(), ((row.top + 9f) * scale).toInt()), 0xFFE3E4E8.toInt(), 6) }
        assertTrue("its rows are drawn in no frame", drawn.last().words())
        assertEquals("frames of ${drawn.size} that draw its rows with $chosen elsewhere", emptyList<Int>(), wrong.map { it.index })
        return ((row.top - list.top) / 3f).roundToInt() to ((list.bottom - row.bottom) / 3f).roundToInt()
    }

    private fun startsAtItsFoot(what: String, seen: Pair<Int, Int>) = assertEquals("$what: the chosen row, 12 over the list's foot", 12, seen.second)

    @Composable private fun Select(chosen: String) = KozmosSelect(open, { open = it }, { KozmosSelectTrigger(chosen, "Level") }) {
        names.forEach { KozmosSelectItem(it, it, {}, {}, selected = it == chosen) }
    }

    @Test fun aSelectStartsWithItsChosenRowInView() = startsAtItsFoot("under its trigger", seen("Level 15") { Select("Level 15") })

    @Test fun aSelectThatOpensUpwardsDoesToo() = startsAtItsFoot("over its trigger", seen("Level 15", Alignment.BottomStart) { Select("Level 15") })

    @Test fun aLanguageSwitcherStartsWithItsLanguageInView() {
        val languages = names.map { KozmosLanguageOption(it, it) }
        startsAtItsFoot("languages", seen("Level 15", openIt = { read().named("Language, Level 15").click!!() }) { KozmosLanguageSwitcher(languages, "Level 15", {}) })
    }

    @Test fun aComboboxStartsWithItsChoiceInView() =
        startsAtItsFoot("combobox", seen("Level 15") { KozmosCombobox("Level 15", { _, _ -> }, "", {}, options, label = "Level", expanded = open) })

    /** The first of them, where there are more. */
    @Test fun aMultiSelectStartsWithItsFirstChoiceInView() =
        startsAtItsFoot("multi-select", seen("Level 15") { KozmosMultiSelect(listOf("Level 19", "Level 15"), {}, "", {}, options, label = "Levels", expanded = open) })

    /** The eighth row ends 6 over the foot of a list of 384: whole, so nothing moves. */
    @Test fun aRowThatIsSeenAlreadyMovesNothing() {
        for ((row, name) in listOf(3 to "Level 4", 7 to "Level 8")) {
            assertEquals("$name: from the list's top", 12 + row * 46, seen(name) { Select(name) }.first)
        }
    }

    /** The last row is at the very end, and a list that is told no choice starts at its first. */
    @Test fun theLastRowIsAtTheEndAndNoChoiceStartsAtTheFirst() {
        startsAtItsFoot("the last row", seen("Level 20") { Select("Level 20") })
        assertEquals("with no choice", 12, seen("Level 1", fill = false) { Select("None") }.first)
    }

    /** Read on, then: a choice made while a list is open does not take the reader back to it. */
    @Test fun aChoiceMadeWhileItIsOpenMovesNothing() {
        var chosen by mutableStateOf(listOf("Level 15"))
        val tops = mutableListOf<Float>()
        paparazzi.live(content = { KozmosMaterialTheme { Box(Modifier.padding(16.dp).width(240.dp)) { KozmosMultiSelect(chosen, { chosen = it }, "", {}, options, expanded = true) } } }) {
            frames(4)
            fun rows() = readSemanticsOf(view).merged
            fun top() = rows().first { "Level 1" in it.texts && it.selected != null }.frame.top - rows().first { it.scrollBy != null && it.frame.height > 300f }.frame.top
            rows().first { it.scrollBy != null && it.frame.height > 300f }.scrollBy!!(0f, -10_000f)
            frames(60)
            tops += top()
            chosen = listOf("Level 1", "Level 15")
            frames(20)
            tops += top()
        }
        assertEquals("the list's start, before and after", listOf(36f, 36f), tops)
    }
}
