package com.kozmos.components.aimessagelist

import androidx.compose.foundation.MutatePriority
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.usermessage.KozmosUserMessage
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Older turns loaded above, an earlier turn growing or going: whatever changes
 * above what the reader reads, what they read stays where it is (GAP-393), as
 * React's AIThreadFollow.spec.tsx has it, and in every frame: where a turn is
 * is read as each frame is laid out, so one that moved and came back is seen.
 */
class KozmosThreadKeepsPlaceTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private data class Turn(val id: String, val words: String, val visitor: Boolean = false, val grown: Int = 0, val own: Boolean = false)

    private val answer = "Boots is on Level 1, past the food court on the left, next to the lifts."
    private val thread = List(12) { Turn("turn $it", "Answer $it: $answer", visitor = it == 1) }

    /** In view from the very top and from part way down. */
    private val read = "turn 2"

    /** The nearest is first in the thread's order last, as history is. */
    private fun history(count: Int) = List(count) { count - it }.map { Turn("history $it", "History $it: $answer", visitor = it % 2 == 0) }

    /** What says older turns are on their way: the app's own row, which is no turn of ours. */
    private val loading = Turn("loading", "Loading earlier messages", own = true)

    private inner class Thread(turns: List<Turn> = thread) {
        val scroll = ScrollState(0)
        var turns by mutableStateOf(turns)
        var width by mutableStateOf(360)
        private val tops = mutableMapOf<String, Float>()
        private var top = 0f

        /** Where a turn is drawn, from the top of the thread's window, in px. */
        fun at(id: String) = tops.getValue(id) - top

        @Composable
        fun Drawn(followLatest: Boolean = true) = KozmosMaterialTheme {
            Box {
                KozmosAIMessageList(
                    Modifier.width(width.dp).height(300.dp).onGloballyPositioned { top = it.positionInRoot().y },
                    followLatest = followLatest,
                    scrollState = scroll
                ) {
                    for (turn in turns) key(turn.id) {
                        val placed = Modifier.onGloballyPositioned { tops[turn.id] = it.positionInRoot().y }.padding(top = turn.grown.dp)
                        when {
                            turn.own -> Text(turn.words, placed)
                            turn.visitor -> KozmosUserMessage(turn.words, placed)
                            else -> KozmosAIMessage(turn.words, placed)
                        }
                    }
                }
            }
        }
    }

    private suspend fun LiveSemantics.opened(thread: Thread) {
        repeat(30) { if (thread.scroll.maxValue == Int.MAX_VALUE) frames(1) }
        frames(3)
    }

    /** Frames until the thread rests, each with what is read [at] its place. */
    private suspend fun LiveSemantics.stays(thread: Thread, at: Float, what: String, id: String = read) {
        repeat(5) {
            frames(1)
            assertEquals("$what, frame ${it + 1}", at, thread.at(id), 1f)
        }
    }

    private fun LiveSemantics.jump() = read().merged.single { it.description == "Jump to latest" }

    @Test fun whatIsReadStaysAsTheThreadChangesAboveIt() {
        for (from in listOf(0, 40)) {
            val thread = Thread()
            paparazzi.live(durationMillis = 10_000, content = { thread.Drawn() }) {
                opened(thread)
                thread.scroll.scrollTo((from * view.resources.displayMetrics.density).toInt())
                frames(3)
                val place = thread.at(read)
                assertTrue("in view from $from: $place", place in 0f..thread.scroll.viewportSize.toFloat())

                thread.turns = listOf(loading) + this@KozmosThreadKeepsPlaceTest.thread
                stays(thread, place, "a row that says more is coming")
                thread.scroll.scrollTo(0)
                frames(3)
                val beside = thread.at(read)
                for (count in listOf(6, 12)) {
                    thread.turns = history(count) + this@KozmosThreadKeepsPlaceTest.thread
                    stays(thread, beside, "$count older turns, the row gone")
                }
                thread.turns = thread.turns.mapIndexed { i, turn -> if (i == 0) turn.copy(grown = 90) else turn }
                stays(thread, beside, "an earlier turn growing")
                thread.turns = history(3) + this@KozmosThreadKeepsPlaceTest.thread
                stays(thread, beside, "earlier turns going")

                // None of it is news; a reply added below is, and moves nothing.
                assertNull("from $from", jump().stateDescription)
                thread.turns += Turn("below", answer)
                stays(thread, beside, "a reply below")
                assertEquals("New messages below", jump().stateDescription)
            }
        }
    }

    @Test fun aReaderAtTheEndStaysThereAndFollowsOn() {
        val thread = Thread()
        paparazzi.live(content = { thread.Drawn() }) {
            opened(thread)
            // It opens at the visitor's message; the end is the reader's own.
            thread.scroll.scrollTo(thread.scroll.maxValue)
            frames(3)
            val last = thread.at("turn 11")
            thread.turns = history(6) + thread.turns
            stays(thread, last, "at the end, older turns", id = "turn 11")
            assertEquals(thread.scroll.maxValue, thread.scroll.value)
            thread.turns += Turn("below", answer)
            frames(4)
            assertEquals("followed", thread.scroll.maxValue, thread.scroll.value)
        }
    }

    @Test fun anEarlierTurnGrowingInTheFrameTheReaderScrollsIn() {
        val thread = Thread()
        paparazzi.live(content = { thread.Drawn() }) {
            opened(thread)
            // The first turn above the view, by more than it is tall.
            thread.scroll.scrollTo(thread.at("turn 1").toInt() + thread.scroll.value + 20)
            frames(3)
            val place = thread.at(read)
            thread.scroll.scrollTo(thread.scroll.value - 10)
            thread.turns = thread.turns.mapIndexed { i, turn -> if (i == 0) turn.copy(grown = 90) else turn }
            stays(thread, place + 10, "their own ten, and no more")
        }
    }

    /** A drag under way is held through the change, and goes on from there. */
    @Test fun olderTurnsUnderAFingerMoveNothingUnderIt() {
        val thread = Thread()
        paparazzi.live(content = { thread.Drawn() }) {
            opened(thread)
            thread.scroll.scrollTo(100)
            frames(3)
            coroutineScope {
                launch {
                    thread.scroll.scroll(MutatePriority.UserInput) { repeat(12) { withFrameNanos { }; scrollBy(-2f) } }
                }
                frames(2)
                var before = thread.at(read)
                thread.turns = history(6) + thread.turns
                repeat(5) {
                    frames(1)
                    assertEquals("two a frame, as the finger moves it, frame $it", before + 2f, thread.at(read), 1f)
                    before = thread.at(read)
                }
            }
        }
    }

    /** The jump's own scroll, on its way as older turns come, still ends at the end. */
    @Test fun aJumpOnItsWayStillLandsAtTheEnd() {
        val thread = Thread()
        paparazzi.live(durationMillis = 10_000, content = { CompositionLocalProvider(LocalKozmosAnimatorScale provides 1f) { thread.Drawn() } }) {
            opened(thread)
            thread.scroll.scrollTo(0)
            frames(3)
            jump().click!!.invoke()
            frames(4)
            assertTrue("on its way: ${thread.scroll.value} of ${thread.scroll.maxValue}", thread.scroll.value in 1 until thread.scroll.maxValue)
            thread.turns = history(6) + thread.turns
            var frames = 0
            while ((thread.scroll.isScrollInProgress || frames < 3) && frames++ < 300) frames(1)
            frames(2)
            assertEquals(thread.scroll.maxValue, thread.scroll.value)
        }
    }

    /**
     * A visitor's message in history taller than the thread stands below
     * where the thread ended, and is not sent for that; one sent with it is.
     */
    @Test fun historyTallerThanTheThreadIsNotAMessageSent() {
        val short = thread.take(5)
        val thread = Thread(short)
        paparazzi.live(content = { thread.Drawn() }) {
            opened(thread)
            thread.scroll.scrollTo(0)
            frames(3)
            val place = thread.at(read)
            val tall = thread.scroll.maxValue + thread.scroll.viewportSize
            thread.turns = history(20) + short
            stays(thread, place, "history taller than the thread")
            assertTrue("it is: $tall, then ${thread.scroll.maxValue}", thread.scroll.maxValue > 2 * tall)
            thread.turns = history(40) + short + Turn("sent", "Is it step free?", visitor = true)
            frames(5)
            assertEquals("one sent with it", thread.scroll.maxValue, thread.scroll.value)
        }
    }

    @Test fun theTurnsRewrappingKeepsTheReadersPlace() {
        val thread = Thread()
        paparazzi.live(content = { thread.Drawn() }) {
            opened(thread)
            thread.scroll.scrollTo((thread.at("turn 5") + thread.scroll.value).toInt())
            frames(3)
            val place = thread.at("turn 5")
            val tall = thread.scroll.maxValue
            thread.width = 220
            stays(thread, place, "narrower", id = "turn 5")
            assertTrue("rewrapped taller", thread.scroll.maxValue > tall)
            assertNull("no news", jump().stateDescription)
        }
    }

    @Test fun withFollowLatestOffTheThreadMovesNothingAndHasNoNewsOfOlderTurns() {
        val thread = Thread()
        paparazzi.live(content = { thread.Drawn(followLatest = false) }) {
            opened(thread)
            assertEquals(0, thread.scroll.value)
            thread.turns = history(6) + thread.turns
            frames(5)
            assertEquals("the product scrolls it", 0, thread.scroll.value)
            assertNull(jump().stateDescription)
            thread.turns += Turn("below", answer)
            frames(4)
            assertEquals("New messages below", jump().stateDescription)
        }
    }
}
