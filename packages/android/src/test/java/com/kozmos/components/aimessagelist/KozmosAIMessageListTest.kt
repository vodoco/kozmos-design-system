package com.kozmos.components.aimessagelist

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.live
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.usermessage.KozmosUserMessage
import com.kozmos.contracts.KozmosAIMessageStatus
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The thread, React's AIMessageList (decision 70): a group named by its
 * label, a polite region its turns are said through once each, never for
 * the turns it appeared with nor for the words a reply grows by, silent with
 * [live] off; and React's following rule — every growth of the thread
 * scrolls to its end, wherever the reader was.
 */
class KozmosAIMessageListTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun LiveSemantics.region() = read().unmerged.single { it.liveRegion == LiveRegionMode.Polite }

    @Test fun theThreadIsAGroupNamedByItsLabelWithAQuietRegion() {
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme {
                KozmosAIMessageList(Modifier.height(400.dp)) { KozmosUserMessage("Where is the lift?") }
            }
        }
        assertTrue("a traversal group", tree.named("Assistant conversation").traversalGroup)
        val region = tree.unmerged.single { it.liveRegion == LiveRegionMode.Polite }
        assertNull("the region says nothing as the thread appears", region.description)

        val named = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosAIMessageList(Modifier.height(400.dp), label = "Unterhaltung") {} }
        }
        named.named("Unterhaltung")
    }

    @Test fun eachTurnThatArrivesSaysItselfOnceAndTheFirstTurnsSayNothing() {
        val heard = mutableListOf<String>()
        val asked = mutableStateListOf("Where is the lift?")
        var status by mutableStateOf<KozmosAIMessageStatus?>(null)
        var words by mutableStateOf<String?>(null)
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalKozmosAssistantHear provides { heard += it }) {
                    KozmosAIMessageList(Modifier.height(480.dp)) {
                        KozmosAIMessage("Hello, how can I help?")
                        asked.forEach { KozmosUserMessage(it) }
                        status?.let { KozmosAIMessage(words, status = it) }
                    }
                }
            }
        }) {
            frames(4)
            assertEquals("the turns it appeared with are not news", emptyList<String>(), heard)

            asked += "Is it step free?"
            frames(4)
            assertEquals(listOf("You said, Is it step free?"), heard)
            assertEquals("the region says it", "You said, Is it step free?", region().description)

            status = KozmosAIMessageStatus.Streaming
            frames(4)
            assertEquals("a reply arriving says it is replying", "Assistant said, Assistant is replying", heard.last())

            words = "Yes, "
            frames(2)
            words = "Yes, the lift by the north entrance"
            frames(2)
            words = "Yes, the lift by the north entrance is step free."
            frames(4)
            assertEquals("nothing for the words it grows by", 2, heard.size)

            status = KozmosAIMessageStatus.Complete
            frames(4)
            assertEquals("done, the whole reply, once", "Assistant said, Yes, the lift by the north entrance is step free.", heard.last())
            assertEquals(3, heard.size)
            assertEquals("the region says it", "Assistant said, Yes, the lift by the north entrance is step free.", region().description)
        }
    }

    @Test fun theSameWordsTwiceAreSaidTwice() {
        val heard = mutableListOf<String>()
        val asked = mutableStateListOf<String>()
        val said = mutableListOf<String?>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalKozmosAssistantHear provides { heard += it }) {
                    KozmosAIMessageList(Modifier.height(480.dp)) { asked.forEach { KozmosUserMessage(it) } }
                }
            }
        }) {
            frames(3)
            asked += "Thanks"
            frames(4)
            said += region().description
            asked += "Thanks"
            // The region is emptied for a frame, then says it again.
            repeat(4) { frames(1); said += region().description }
            assertEquals(listOf("You said, Thanks", "You said, Thanks"), heard)
            assertTrue("the region was emptied between the two, so the second is read: $said", said.drop(1).contains(null))
            assertEquals("You said, Thanks", said.last())
        }
    }

    @Test fun withLiveOffNothingIsSaid() {
        val heard = mutableListOf<String>()
        val asked = mutableStateListOf<String>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalKozmosAssistantHear provides { heard += it }) {
                    KozmosAIMessageList(Modifier.height(480.dp), live = false) {
                        asked.forEach { KozmosUserMessage(it) }
                    }
                }
            }
        }) {
            frames(3)
            asked += "Where is the lift?"
            frames(4)
            assertEquals(emptyList<String>(), heard)
            assertNull(region().description)
        }
    }

    @Test fun turnsOutsideAThreadSayNothing() {
        val heard = mutableListOf<String>()
        var shown by mutableStateOf(false)
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalKozmosAssistantHear provides { heard += it }) {
                    if (shown) KozmosUserMessage("Where is the lift?")
                }
            }
        }) {
            frames(2)
            shown = true
            frames(4)
            assertEquals(emptyList<String>(), heard)
        }
    }

    /**
     * React's rule, kept on purpose: while followLatest is on, every growth
     * of the thread scrolls to its end, even after the reader has scrolled
     * up to read an earlier turn. The owner is asked whether to keep it.
     */
    @Test fun itFollowsTheLatestTurnEvenAfterTheReaderScrolledUp() {
        val scroll = ScrollState(0)
        val asked = mutableStateListOf<String>().apply { repeat(8) { add("Question $it") } }
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosAIMessageList(Modifier.width(360.dp).height(300.dp), scrollState = scroll) {
                    asked.forEach { KozmosUserMessage(it) }
                }
            }
        }) {
            frames(4)
            assertTrue("taller than its box", scroll.maxValue in 1 until Int.MAX_VALUE)
            assertEquals("at the latest turn as it appears", scroll.maxValue, scroll.value)
            scroll.scrollTo(0)
            frames(2)
            assertEquals("the reader scrolled to the top", 0, scroll.value)
            asked += "Question 8"
            frames(4)
            assertEquals("back at the latest turn", scroll.maxValue, scroll.value)
        }
    }

    @Test fun aLongReplyIsFollowedAsItGrows() {
        val scroll = ScrollState(0)
        var words by mutableStateOf("Boots")
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosAIMessageList(Modifier.width(360.dp).height(240.dp), scrollState = scroll) {
                    KozmosUserMessage("How do I get to the pharmacy?")
                    KozmosAIMessage(words, status = KozmosAIMessageStatus.Streaming)
                }
            }
        }) {
            frames(4)
            repeat(12) {
                words += " is on Level 1, past the food court on the left, next to the lifts."
                frames(3)
            }
            assertTrue("the reply outgrew the box", scroll.maxValue > 0)
            assertEquals("its last line is in view", scroll.maxValue, scroll.value)
        }
    }

    @Test fun withFollowLatestOffTheReadersPlaceIsKept() {
        val scroll = ScrollState(0)
        val asked = mutableStateListOf<String>().apply { repeat(8) { add("Question $it") } }
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosAIMessageList(Modifier.width(360.dp).height(300.dp), followLatest = false, scrollState = scroll) {
                    asked.forEach { KozmosUserMessage(it) }
                }
            }
        }) {
            frames(4)
            assertEquals("it stays at the top", 0, scroll.value)
            asked += "Question 8"
            frames(4)
            assertEquals("and stays there", 0, scroll.value)
        }
    }
}
