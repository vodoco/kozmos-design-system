package com.kozmos.components.listbox

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

internal val LONG_NAMES = listOf(
    "Pharmacy",
    "International departures",
    "Electroencephalography clinic",
    "Passport control for international departures on the upper level"
).mapIndexed { index, name -> KozmosListboxOption(name, name, trailing = "+${2 * (index + 1)} min") }

/**
 * A name in a list goes on under itself for up to three lines and then ends in "…", with the detail at the row's end
 * (decision 352). A word wider than its line ends in "…" on that line, and the words after it follow.
 */
class KozmosListboxNamesTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var width by mutableStateOf(240.dp)

    private val list: @Composable () -> Unit = {
        KozmosMaterialTheme {
            Box(Modifier.fillMaxSize()) { KozmosListbox(LONG_NAMES, modifier = Modifier.width(width), maxHeight = 600.dp) }
        }
    }

    /** What is drawn of each name, and how: a name cut inside gives its whole words to TalkBack and no layout. */
    private fun LiveSemantics.names(): List<TextLayoutResult?> =
        LONG_NAMES.map { option -> read().unmerged.single { it.texts == listOf(option.label) }.textLayout }

    @Test fun aNameTakesUpToThreeLinesAndThenEndsInAnEllipsis() = paparazzi.live(content = list) {
        frames(3)
        val whole = names().filterIndexed { index, _ -> index != WIDE }.map { it!! }
        assertEquals(listOf(1, 2, 3), whole.map { it.lineCount })
        assertEquals(listOf(false, false, true), whole.map { it.isLineEllipsized(it.lineCount - 1) })
        LONG_NAMES.forEach { option ->
            val detail = read().unmerged.single { it.texts == listOf(option.trailing!!) && it.textLayout != null }
            assertEquals("${option.label}: its detail is on one line", 1, detail.textLayout!!.lineCount)
        }
    }

    /** In 320 the word fits its line, and the name is drawn as it is; in 240 and 200 it is cut, and TalkBack has it whole. */
    @Test fun aWordWiderThanItsLineIsCutAndReadWhole() = paparazzi.live(content = list) {
        for ((room, cut) in listOf(240.dp to true, 320.dp to false, 200.dp to true)) {
            width = room
            frames(4)
            val names = names()
            assertEquals("in $room", List(LONG_NAMES.size) { it == WIDE && cut }, names.map { it == null })
            val row = read().merged.single { LONG_NAMES[WIDE].label in it.texts }
            assertEquals("in $room", listOf(LONG_NAMES[WIDE].label, LONG_NAMES[WIDE].trailing!!), row.texts)
        }
    }

    private companion object {
        /** The name with the widest word. */
        const val WIDE = 2
    }
}
