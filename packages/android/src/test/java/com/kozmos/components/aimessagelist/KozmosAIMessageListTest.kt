package com.kozmos.components.aimessagelist

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.actioncard.KozmosActionCard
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

    /**
     * Words that arrive with the completion, in one composition, are the
     * words said: the message is made from what the turn holds now.
     */
    @Test fun wordsThatArriveWithTheCompletionAreSaid() {
        val heard = mutableListOf<String>()
        var status by mutableStateOf<KozmosAIMessageStatus?>(null)
        var words by mutableStateOf<String?>(null)
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalKozmosAssistantHear provides { heard += it }) {
                    KozmosAIMessageList(Modifier.height(480.dp)) {
                        KozmosUserMessage("Is it open now?")
                        status?.let { KozmosAIMessage(words, status = it) }
                    }
                }
            }
        }) {
            frames(3)
            status = KozmosAIMessageStatus.Streaming
            frames(4)
            assertEquals(listOf("Assistant said, Assistant is replying"), heard)
            // Both in one step: they reach the composition together.
            words = "Yes."
            status = KozmosAIMessageStatus.Complete
            frames(4)
            assertEquals("no words to streaming, then the whole reply at once", "Assistant said, Yes.", heard.last())

            status = null
            words = "Boots is"
            frames(4)
            status = KozmosAIMessageStatus.Streaming
            frames(4)
            heard.clear()
            words = "Boots is on Level 1."
            status = KozmosAIMessageStatus.Complete
            frames(4)
            assertEquals("the last words came with the completion", listOf("Assistant said, Boots is on Level 1."), heard)
        }
    }

    /**
     * A reply's action card is said with it, its title after the words, as
     * React's log reads the card added with the turn: as the reply arrives,
     * and as it completes, never as it starts to stream.
     */
    @Test fun anActionCardsTitleIsSaidWithTheReply() {
        val heard = mutableListOf<String>()
        var arrived by mutableStateOf(false)
        var status by mutableStateOf<KozmosAIMessageStatus?>(null)
        var words by mutableStateOf<String?>(null)
        var card by mutableStateOf<String?>(null)
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalKozmosAssistantHear provides { heard += it }) {
                    KozmosAIMessageList(Modifier.height(480.dp)) {
                        KozmosUserMessage("Where is the nearest pharmacy?")
                        if (arrived) {
                            KozmosAIMessage("I found 2 pharmacies near you.", actionCard = {
                                KozmosActionCard(title = "2 results") { Text("Boots · Level 1") }
                            })
                        }
                        status?.let {
                            // One call either way, so the reply that gains a
                            // card is the same turn, not a new one.
                            val title = card
                            val under: (@Composable () -> Unit)? = if (title == null) {
                                null
                            } else {
                                @Composable { KozmosActionCard(title = title) { Text("Boots · Level 1") } }
                            }
                            KozmosAIMessage(words, status = it, actionCard = under)
                        }
                    }
                }
            }
        }) {
            frames(3)
            arrived = true
            frames(4)
            assertEquals(listOf("Assistant said, I found 2 pharmacies near you. 2 results"), heard)

            heard.clear()
            status = KozmosAIMessageStatus.Streaming
            frames(4)
            assertEquals(listOf("Assistant said, Assistant is replying"), heard)
            words = "Boots is on Level 1"
            card = "1 result"
            status = KozmosAIMessageStatus.Complete
            frames(4)
            assertEquals("the card came with the completion", "Assistant said, Boots is on Level 1. 1 result", heard.last())
            assertEquals(2, heard.size)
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
     * The thread's box and its scroll, for a failure's message: the box as
     * laid out, the scroll's extent, where it is, and the window it shows.
     */
    private class Measured(val scroll: ScrollState) {
        var box = -1
        val content get() = if (scroll.maxValue == Int.MAX_VALUE) -1 else scroll.maxValue + scroll.viewportSize
        override fun toString() =
            "box $box px, viewport ${scroll.viewportSize} px, content $content px, maxValue ${scroll.maxValue}, value ${scroll.value}"
    }

    /**
     * Waits, a frame at a time, until the thread has been measured: the
     * scroll's extent is the largest Int until then.
     */
    private suspend fun LiveSemantics.measured(seen: Measured) {
        repeat(30) {
            if (seen.scroll.maxValue != Int.MAX_VALUE && seen.box > 0) return
            frames(1)
        }
        throw AssertionError("the thread was never measured: $seen")
    }

    // The root of a Paparazzi capture is measured at exactly the device's
    // size (360 by 640), so a thread given a height there is stretched to 640
    // (measured 16 Dec: maxValue 0 under a 300 tall box). In a Box, whose
    // children are measured from zero, the thread gets the height it is given.

    /**
     * React's rule, kept on purpose: while followLatest is on, every growth
     * of the thread scrolls to its end, even after the reader has scrolled
     * up to read an earlier turn. The owner is asked whether to keep it.
     */
    @Test fun itFollowsTheLatestTurnEvenAfterTheReaderScrolledUp() {
        val scroll = ScrollState(0)
        val seen = Measured(scroll)
        val asked = mutableStateListOf<String>().apply { repeat(8) { add("Question $it") } }
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Box {
                    KozmosAIMessageList(
                        Modifier.width(360.dp).height(300.dp).onSizeChanged { seen.box = it.height },
                        scrollState = scroll
                    ) {
                        asked.forEach { KozmosUserMessage(it) }
                    }
                }
            }
        }) {
            measured(seen)
            frames(2)
            assertEquals("the box is the 300 it is given: $seen", 300f * view.resources.displayMetrics.density, seen.box.toFloat(), 1f)
            assertTrue("taller than its box: $seen", scroll.maxValue in 1 until Int.MAX_VALUE)
            assertEquals("at the latest turn as it appears: $seen", scroll.maxValue, scroll.value)
            scroll.scrollTo(0)
            frames(2)
            assertEquals("the reader scrolled to the top: $seen", 0, scroll.value)
            val before = scroll.maxValue
            asked += "Question 8"
            frames(4)
            assertTrue("the thread grew: was $before, $seen", scroll.maxValue > before)
            assertEquals("back at the latest turn: $seen", scroll.maxValue, scroll.value)
        }
    }

    @Test fun aLongReplyIsFollowedAsItGrows() {
        val scroll = ScrollState(0)
        val seen = Measured(scroll)
        var words by mutableStateOf("Boots")
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Box {
                    KozmosAIMessageList(
                        Modifier.width(360.dp).height(240.dp).onSizeChanged { seen.box = it.height },
                        scrollState = scroll
                    ) {
                        KozmosUserMessage("How do I get to the pharmacy?")
                        KozmosAIMessage(words, status = KozmosAIMessageStatus.Streaming)
                    }
                }
            }
        }) {
            measured(seen)
            frames(2)
            assertEquals("the box is the 240 it is given: $seen", 240f * view.resources.displayMetrics.density, seen.box.toFloat(), 1f)
            assertEquals("it fits at first: $seen", 0, scroll.maxValue)
            repeat(12) {
                words += " is on Level 1, past the food court on the left, next to the lifts."
                // Recomposed, measured, the new extent seen, scrolled to.
                frames(4)
                assertEquals("after ${it + 1} more words, the last line is in view: $seen", scroll.maxValue, scroll.value)
            }
            assertTrue("the reply outgrew the box: $seen", scroll.maxValue > 0)
            assertEquals("its last line is in view: $seen", scroll.maxValue, scroll.value)
        }
    }

    @Test fun withFollowLatestOffTheReadersPlaceIsKept() {
        val scroll = ScrollState(0)
        val seen = Measured(scroll)
        val asked = mutableStateListOf<String>().apply { repeat(8) { add("Question $it") } }
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Box {
                    KozmosAIMessageList(
                        Modifier.width(360.dp).height(300.dp).onSizeChanged { seen.box = it.height },
                        followLatest = false,
                        scrollState = scroll
                    ) {
                        asked.forEach { KozmosUserMessage(it) }
                    }
                }
            }
        }) {
            measured(seen)
            frames(2)
            // Else staying at the top would prove nothing.
            assertTrue("taller than its box: $seen", scroll.maxValue in 1 until Int.MAX_VALUE)
            assertEquals("it stays at the top: $seen", 0, scroll.value)
            asked += "Question 8"
            frames(4)
            assertEquals("and stays there: $seen", 0, scroll.value)
        }
    }
}
