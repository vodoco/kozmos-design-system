package com.kozmos.components.poiresultcard

import android.os.SystemClock
import androidx.compose.runtime.Composable
import androidx.compose.ui.geometry.Offset
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.live
import com.kozmos.components.locationpin.KozmosLocationPin
import com.kozmos.components.poiresultgroup.KozmosPOIResultGroup
import com.kozmos.components.poiresultlist.KozmosPOIResultListItem
import com.kozmos.components.press
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The time between two taps is the time between the touches (GAP-569), on a
 * result's card, a group's member and a pin. An app that is busy after the
 * first tap handles the second late: timed when it was handled, it was a new
 * tap, and the place was selected twice and never opened.
 *
 * Here the touches are handled a second apart, whenever they landed. The
 * double-tap time is Android's 300 ms.
 */
class KozmosResultTapTimesTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    private val selected = mutableListOf<String>()
    private val opened = mutableListOf<String>()

    private val cafe = KozmosPOIPresentation(id = "cafe", name = "Harbour Coffee", floorLabel = "Level 2")
    private val gate = KozmosPOIPresentation(id = "gate", name = "Gate 12", floorLabel = "Level 2")

    private fun result(id: String, index: Int) = KozmosPOIResultPresentation(poiId = id, resultIndex = index)

    /** Each part that opens on a second tap, by the words it is found by. */
    private val parts: List<Triple<String, String, @Composable () -> Unit>> = listOf(
        Triple("a card", "Harbour Coffee") {
            KozmosPOIResultCard(
                poi = cafe, result = result("cafe", 1), onSelect = { selected += it },
                presentationStyle = KozmosPOIResultPresentationStyle.Sdk, onOpen = { opened += it }
            )
        },
        Triple("a group's member", "Gate 12") {
            KozmosPOIResultGroup(
                items = listOf(KozmosPOIResultListItem(cafe, result("cafe", 1)), KozmosPOIResultListItem(gate, result("gate", 2))),
                onSelect = { selected += it }, defaultExpanded = true, onOpen = { opened += it }
            )
        },
        Triple("a pin", "Result 3") {
            KozmosLocationPin(label = "Result 3", number = 3, onClick = { selected += "pin" }, onOpen = { opened += "pin" })
        }
    )

    private fun LiveSemantics.target(words: String) =
        read().merged.single { (it.words ?: it.description).orEmpty().contains(words) && it.click != null }

    /** Works each part with [script], given its middle, and says what was selected and opened. */
    private fun worked(script: suspend LiveSemantics.(words: String, middle: Offset) -> Unit): Map<String, Pair<Int, Int>> =
        parts.associate { (name, words, part) ->
            selected.clear()
            opened.clear()
            paparazzi.live(durationMillis = 6000, content = { KozmosMaterialTheme { part() } }) {
                frames(3)
                script(words, target(words).bounds.center)
            }
            name to (selected.size to opened.size)
        }

    /** The app busy for a second: its clock, and no touch handled. */
    private suspend fun LiveSemantics.busy() {
        val from = SystemClock.uptimeMillis()
        while (SystemClock.uptimeMillis() - from < 1_000) frames()
    }

    private fun onEach(selected: Int, opened: Int) = parts.associate { it.first to (selected to opened) }

    @Test
    fun aSecondTapThatLandedInTimeOpensOnceHoweverLateItIsHandled() {
        val done = worked { _, middle ->
            val first = SystemClock.uptimeMillis()
            press(middle, Press.Finger, landed = first)
            busy()
            press(middle, Press.Finger, landed = first + 150)
            // And a third as quick does nothing, as ever.
            press(middle, Press.Finger, landed = first + 300)
        }
        assertEquals(onEach(selected = 1, opened = 1), done)
    }

    @Test
    fun twoTapsThatLandedFurtherApartStillSelectTwice() {
        val done = worked { _, middle ->
            // Handled one straight after the other, though they landed 400 ms apart.
            val now = SystemClock.uptimeMillis()
            press(middle, Press.Finger, landed = now - 400)
            press(middle, Press.Finger, landed = now)
        }
        assertEquals(onEach(selected = 2, opened = 0), done)
    }

    @Test
    fun aPressWithNoTouchIsTimedByTheClock() {
        // TalkBack's and a keyboard's: the row's click, with no finger down.
        val quick = worked { words, _ -> repeat(2) { target(words).click!!.invoke() } }
        assertEquals(onEach(selected = 1, opened = 1), quick)
        val apart = worked { words, middle ->
            press(middle, Press.Finger)
            busy()
            // Not by the touch before it, which would make the two one pair.
            assertTrue("the click is not taken", target(words).click!!.invoke())
        }
        assertEquals(onEach(selected = 2, opened = 0), apart)
    }
}
