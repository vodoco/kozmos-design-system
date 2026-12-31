package com.kozmos.components.alert

import androidx.compose.material3.Text
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.LiveRegionMode
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.live
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** GAP-405: React's Alert `live`, how an alert is announced. */
class KozmosAlertLiveTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val words = listOf("Gate changed", "Now boarding at B14")

    @androidx.compose.runtime.Composable
    private fun Content() = KozmosAlertContent {
        KozmosAlertTitle(words[0])
        KozmosAlertDescription(words[1])
    }

    /** The region is there before its words are, so TalkBack hears them come. */
    @Test fun aLiveAlertIsARegionFirstAndItsWordsNext() {
        var live by mutableStateOf<KozmosAlertLive?>(null)
        paparazzi.live(content = {
            KozmosMaterialTheme { live?.let { KozmosAlert(live = it) { Content() } } }
        }) {
            for ((asked, mode) in listOf(KozmosAlertLive.Polite to LiveRegionMode.Polite, KozmosAlertLive.Assertive to LiveRegionMode.Assertive)) {
                live = asked
                val first = generateSequence(0) { it + 1 }.take(6).firstNotNullOfOrNull {
                    frames(1)
                    read().merged.singleOrNull { it.liveRegion != null }
                }
                assertEquals("$asked, as it appears", emptyList<String>(), first?.texts)
                frames(3)
                val region = read().merged.single { it.liveRegion != null }
                assertEquals("$asked", mode, region.liveRegion)
                assertEquals("$asked, one stop that says it all", words, region.texts)
                live = null
                frames(3)
            }
        }
    }

    @Test fun anAlertIsNoLiveRegionUnlessItIsAsked() {
        val tree = paparazzi.readSemantics { KozmosMaterialTheme { KozmosAlert { Content() } } }
        assertEquals(emptyList<Any>(), tree.unmerged.mapNotNull { it.liveRegion })
        assertEquals("its lines are stops of their own, as they were", words.map { listOf(it) }, tree.merged.map { it.texts }.filter { it.isNotEmpty() })
    }

    @Test fun aButtonInALiveAlertStaysAStopOfItsOwn() {
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosAlert(live = KozmosAlertLive.Polite) {
                    KozmosAlertContent { KozmosAlertTitle(words[0]); KozmosButton(onClick = {}) { Text("Show") } }
                }
            }
        }) {
            frames(3)
            assertEquals(listOf(words[0]), read().merged.single { it.liveRegion != null }.texts)
            assertEquals(listOf("Show"), read().merged.single { it.click != null }.texts)
        }
    }
}
