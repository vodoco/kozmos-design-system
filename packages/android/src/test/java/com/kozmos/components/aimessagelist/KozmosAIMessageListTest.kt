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
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.layout.positionInRoot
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
 * [live] off; and React's following rule (decision 259) — it follows its
 * growth only while the reader is at the end, judged from before the growth,
 * keeps a scrolled-up reader's place, and goes to its end when the visitor
 * sends.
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

    /** The thread's height in dp, which a test shrinks as the keyboard would. */
    private class Room(height: Int) {
        var height by mutableStateOf(height)
    }

    /** [dp] dp in px, on the capture's screen. */
    private fun LiveSemantics.px(dp: Int) = (dp * view.resources.displayMetrics.density).toInt()

    /**
     * Where the probed question's top is, below the top of the thread's view,
     * in px (decision 262), as the layout places it.
     */
    private class Probe {
        var question = Float.NaN
        var thread = Float.NaN
        val top get() = question - thread
    }

    /** The question the probe measures. */
    private val question = "Is it step free from the east entrance?"

    /**
     * A thread [Room.height] dp tall of [turns], measured into [seen]: a turn
     * that starts "?" is the visitor's, the rest the assistant's, and a reply
     * grows as its words do.
     */
    @Composable
    private fun FollowedThread(
        scroll: ScrollState,
        seen: Measured,
        turns: List<String>,
        room: Room = Room(300),
        followLatest: Boolean = true,
        probe: Probe = Probe()
    ) = KozmosMaterialTheme {
        Box {
            KozmosAIMessageList(
                Modifier
                    .width(360.dp)
                    .height(room.height.dp)
                    .onSizeChanged { seen.box = it.height }
                    .onGloballyPositioned { probe.thread = it.positionInRoot().y },
                followLatest = followLatest,
                scrollState = scroll
            ) {
                turns.forEach { turn ->
                    when {
                        turn == "?$question" -> KozmosUserMessage(
                            question,
                            Modifier.onGloballyPositioned { probe.question = it.positionInRoot().y }
                        )
                        turn.startsWith("?") -> KozmosUserMessage(turn.drop(1))
                        else -> KozmosAIMessage(turn)
                    }
                }
            }
        }
    }

    // The visitor's turns are the first few only: decision 259's tests follow
    // with no visitor's message in view, which decision 262 would hold at the
    // top.
    private val earlier = List(10) { if (it == 0 || it == 3) "?Question $it" else "Answer $it: Boots, on Level 1." }

    private val longReply = "Boots is on Level 1, past the food court on the left, next to the lifts. ".repeat(6)

    /**
     * N2's itFollowsTheLatestTurnEvenAfterTheReaderScrolledUp, turned round by
     * decision 259: a reader who scrolled up keeps their place, offset and
     * all, as a turn arrives and as a reply grows.
     */
    @Test fun aReaderWhoScrolledUpKeepsTheirPlaceAsTheThreadGrows() {
        val scroll = ScrollState(0)
        val seen = Measured(scroll)
        val turns = mutableStateListOf<String>().apply { addAll(earlier) }
        paparazzi.live(content = { FollowedThread(scroll, seen, turns) }) {
            measured(seen)
            frames(2)
            assertEquals("the box is the 300 it is given: $seen", 300f * view.resources.displayMetrics.density, seen.box.toFloat(), 1f)
            assertTrue("taller than its box: $seen", scroll.maxValue in 1 until Int.MAX_VALUE)
            assertEquals("at the latest turn as it appears: $seen", scroll.maxValue, scroll.value)
            val place = scroll.maxValue / 3
            scroll.scrollTo(place)
            frames(2)
            assertEquals("the reader scrolled up: $seen", place, scroll.value)
            val before = scroll.maxValue
            turns += "Boots"
            frames(4)
            assertTrue("the thread grew: was $before, $seen", scroll.maxValue > before)
            assertEquals("a new turn leaves them: $seen", place, scroll.value)
            turns[turns.lastIndex] = longReply
            frames(4)
            assertEquals("a reply that grew leaves them: $seen", place, scroll.value)
        }
    }

    /**
     * At the end it follows a new turn, and a reply that grows by far more
     * than 16 dp at once: at the end is judged from before the growth.
     */
    @Test fun atTheEndItFollowsANewTurnAndGrowthOfMoreThanSixteenAtOnce() {
        val scroll = ScrollState(0)
        val seen = Measured(scroll)
        val turns = mutableStateListOf<String>().apply { addAll(earlier) }
        paparazzi.live(content = { FollowedThread(scroll, seen, turns) }) {
            measured(seen)
            frames(2)
            assertEquals("at the end as it appears: $seen", scroll.maxValue, scroll.value)
            turns += "Boots"
            frames(4)
            assertEquals("a new turn: $seen", scroll.maxValue, scroll.value)
            val before = scroll.maxValue
            turns[turns.lastIndex] = longReply
            frames(4)
            assertTrue("the reply grew by more than 16 dp at once: was $before, $seen", scroll.maxValue - before > px(16))
            assertEquals("a reply that grew: $seen", scroll.maxValue, scroll.value)
        }
    }

    /** Within 16 dp of the end is the end: scrolling back down resumes following; 40 short is not the end. */
    @Test fun scrollingBackToTheEndResumesFollowing() {
        val scroll = ScrollState(0)
        val seen = Measured(scroll)
        val turns = mutableStateListOf<String>().apply { addAll(earlier) }
        paparazzi.live(content = { FollowedThread(scroll, seen, turns) }) {
            measured(seen)
            frames(2)
            val short = scroll.maxValue - px(40)
            scroll.scrollTo(short)
            frames(2)
            turns += "Beside gate 12."
            frames(4)
            assertEquals("40 dp from the end: $seen", short, scroll.value)

            scroll.scrollTo(scroll.maxValue - px(10))
            frames(2)
            turns += "Open until 22:00."
            frames(4)
            assertEquals("10 dp from the end: $seen", scroll.maxValue, scroll.value)
        }
    }

    /**
     * Its window shrinking (the keyboard opening under the input, a panel
     * resizing) keeps a reader at the end there, and leaves a scrolled-up
     * reader where they are.
     */
    @Test fun theWindowShrinkingAtTheEndStaysAtTheEnd() {
        val scroll = ScrollState(0)
        val seen = Measured(scroll)
        val room = Room(300)
        paparazzi.live(content = { FollowedThread(scroll, seen, earlier, room) }) {
            measured(seen)
            frames(2)
            val before = scroll.maxValue
            room.height = 200
            frames(4)
            assertTrue("the window shrank: was $before, $seen", scroll.maxValue > before)
            assertEquals("at the end: $seen", scroll.maxValue, scroll.value)

            val place = scroll.maxValue / 4
            scroll.scrollTo(place)
            frames(2)
            room.height = 160
            frames(4)
            assertEquals("scrolled up: $seen", place, scroll.value)
        }
    }

    /**
     * Answered by the owner, 17 Dec: a message the visitor sends brings the
     * thread to its end, and the reply after it is followed. A turn that is
     * not the visitor's leaves a scrolled-up reader in place.
     */
    @Test fun aMessageTheVisitorSendsBringsTheThreadToItsEnd() {
        val scroll = ScrollState(0)
        val seen = Measured(scroll)
        val turns = mutableStateListOf<String>().apply { addAll(earlier) }
        paparazzi.live(content = { FollowedThread(scroll, seen, turns) }) {
            measured(seen)
            frames(2)
            val place = scroll.maxValue / 3
            scroll.scrollTo(place)
            frames(2)
            turns += "Also on Level 2."
            frames(4)
            assertEquals("an assistant turn leaves them: $seen", place, scroll.value)

            turns += "?Is it step free?"
            frames(4)
            assertEquals("the visitor's message: $seen", scroll.maxValue, scroll.value)

            turns += "Yes"
            frames(4)
            turns[turns.lastIndex] = longReply
            frames(4)
            assertEquals("the reply after it: $seen", scroll.maxValue, scroll.value)
        }
    }

    /**
     * A visitor's message the thread already holds never pulls the reader
     * down: not as they scroll past it, nor as the same turns are composed
     * again.
     */
    @Test fun aVisitorsMessageAlreadyThereNeverPullsTheReaderDown() {
        val scroll = ScrollState(0)
        val seen = Measured(scroll)
        var pass by mutableStateOf(0)
        paparazzi.live(content = {
            // Read here, so each pass composes the same turns again.
            if (pass >= 0) FollowedThread(scroll, seen, earlier.toList())
        }) {
            measured(seen)
            frames(2)
            for (place in listOf(scroll.maxValue - px(60), scroll.maxValue / 2, px(20), 0, scroll.maxValue / 3)) {
                scroll.scrollTo(place)
                frames(3)
                assertEquals("scrolled to $place: $seen", place, scroll.value)
            }
            val place = scroll.value
            val before = recompositions
            pass++
            frames(4)
            assertTrue("the same turns were composed again", recompositions > before)
            assertEquals("after the same turns again: $seen", place, scroll.value)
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

    /** Followed off, it never scrolls: not as it opens, grows, shrinks, or the visitor sends. */
    @Test fun withFollowLatestOffTheReadersPlaceIsKept() {
        val scroll = ScrollState(0)
        val seen = Measured(scroll)
        val room = Room(300)
        val turns = mutableStateListOf<String>().apply { addAll(earlier) }
        paparazzi.live(content = { FollowedThread(scroll, seen, turns, room, followLatest = false) }) {
            measured(seen)
            frames(2)
            // Else staying at the top would prove nothing.
            assertTrue("taller than its box: $seen", scroll.maxValue in 1 until Int.MAX_VALUE)
            assertEquals("it stays at the top: $seen", 0, scroll.value)
            turns += longReply
            frames(4)
            assertEquals("as it grows: $seen", 0, scroll.value)
            room.height = 200
            frames(4)
            assertEquals("as its window shrinks: $seen", 0, scroll.value)
            turns += "?Thanks"
            frames(4)
            assertEquals("as the visitor sends: $seen", 0, scroll.value)
        }
    }
    private fun reply(sentences: Int) = "Yes, by the north entrance, past the lifts. ".repeat(sentences)

    /**
     * Decision 262 (GAP-064): a long reply is followed until the visitor's
     * question reaches the top, 16 dp below it, then grows below the fold; a
     * short one is followed as before. No spacer: the question gets there by
     * the reply's growth.
     */
    @Test fun aLongReplyIsFollowedUntilItsQuestionReachesTheTop() {
        val scroll = ScrollState(0)
        val seen = Measured(scroll)
        val probe = Probe()
        val turns = mutableStateListOf<String>().apply { addAll(earlier) }
        paparazzi.live(content = { FollowedThread(scroll, seen, turns, probe = probe) }) {
            measured(seen)
            frames(2)
            scroll.scrollTo(scroll.maxValue / 3)
            frames(2)
            turns += "?$question"
            frames(4)
            assertEquals("the send: $seen", scroll.maxValue, scroll.value)
            turns += "Yes"
            frames(4)
            assertEquals("a short reply: $seen", scroll.maxValue, scroll.value)
            assertTrue("the question is well in view: ${probe.top}", probe.top > px(16))
            for (sentences in listOf(4, 16, 32, 64)) {
                turns[turns.lastIndex] = reply(sentences)
                frames(4)
                assertTrue("$sentences sentences: ${probe.top}, $seen", probe.top >= px(16) - 1)
            }
            assertEquals("the question at the top: $seen", px(16).toFloat(), probe.top, 1f)
            assertTrue("the rest is below the fold: $seen", scroll.maxValue - scroll.value > px(100))
        }
    }

    /** Once the reader has scrolled the question above the top, decision 259 alone applies. */
    @Test fun onceTheQuestionIsAboveTheTopTheThreadFollowsAsBefore() {
        val scroll = ScrollState(0)
        val seen = Measured(scroll)
        val probe = Probe()
        val turns = mutableStateListOf<String>().apply { addAll(earlier) }
        paparazzi.live(content = { FollowedThread(scroll, seen, turns, probe = probe) }) {
            measured(seen)
            frames(2)
            turns += "?$question"
            frames(4)
            turns += reply(64)
            frames(4)
            assertEquals("held: $seen", px(16).toFloat(), probe.top, 1f)
            scroll.scrollTo(scroll.maxValue)
            frames(2)
            assertTrue("the reader read on: the question is above the top, ${probe.top}", probe.top < 0)
            turns[turns.lastIndex] = reply(72)
            frames(4)
            assertEquals("followed: $seen", scroll.maxValue, scroll.value)
        }
    }
}
