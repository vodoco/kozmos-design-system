package com.kozmos.components.aimessage

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.ReadSemantics
import com.kozmos.components.actioncard.KozmosActionCard
import com.kozmos.components.aimessagelist.KozmosAssistantAnnouncement
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosAIMessageStatus
import kotlinx.coroutines.yield
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The assistant's turn, React's AIMessage (decision 70, row 61): what
 * TalkBack reads for each status, where the product's control and the action
 * card sit, and what it says it is doing before its first word (decision 330).
 */
class KozmosAIMessageTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var density = 1f

    private val streaming = "Assistant is replying"
    private val timedOut = "The assistant did not reply in time."
    private val speaker = "Assistant said"

    private fun reply(text: String?, status: KozmosAIMessageStatus, activity: String? = null) =
        KozmosAssistantAnnouncement.reply(text, status, streaming, timedOut, speaker, activity)

    @Test fun whatEachStatusSays() {
        val words = "Boots, on Level 1."
        assertEquals("Assistant said, Boots, on Level 1.", reply(words, KozmosAIMessageStatus.Complete))
        assertEquals("Assistant said, Assistant is replying, Boots, on Level 1.", reply(words, KozmosAIMessageStatus.Streaming))
        assertEquals("before its first word", "Assistant said, Assistant is replying", reply(null, KozmosAIMessageStatus.Streaming))
        assertEquals("with what it is doing", "Assistant said, Assistant is replying, Looking", reply(null, KozmosAIMessageStatus.Streaming, "Looking"))
        assertEquals("a space is no word", "Assistant said, Assistant is replying, Looking", reply(" ", KozmosAIMessageStatus.Streaming, "Looking"))
        assertEquals("from the first word, the words", "Assistant said, Assistant is replying, Boots", reply("Boots", KozmosAIMessageStatus.Streaming, "Looking"))
        assertEquals("nor once it is over", "Assistant said", reply(null, KozmosAIMessageStatus.Complete, "Looking"))
        assertEquals("timed out with nothing said", "Assistant said, The assistant did not reply in time.", reply(null, KozmosAIMessageStatus.TimedOut))
        assertEquals("timed out after some words, React's children ?? label: the words", "Assistant said, Boots, on", reply("Boots, on", KozmosAIMessageStatus.TimedOut))
        assertEquals("an empty speaker is left out", "Boots, on Level 1.", KozmosAssistantAnnouncement.reply(words, KozmosAIMessageStatus.Complete, streaming, timedOut, ""))
    }

    @Test fun whatAStatusChangeSaysOnce() {
        fun change(from: KozmosAIMessageStatus, to: KozmosAIMessageStatus, text: String?, activity: String? = "Looking") =
            KozmosAssistantAnnouncement.forStatusChange(from, to, text, streaming, timedOut, speaker, activity)
        assertNull("no change, nothing", change(KozmosAIMessageStatus.Streaming, KozmosAIMessageStatus.Streaming, "Boots"))
        assertEquals("starting to stream: that it is replying, not the words so far", "Assistant said, Assistant is replying",
            change(KozmosAIMessageStatus.Complete, KozmosAIMessageStatus.Streaming, "Boots"))
        assertEquals("and what it is doing, before its first word", "Assistant said, Assistant is replying, Looking",
            change(KozmosAIMessageStatus.TimedOut, KozmosAIMessageStatus.Streaming, null))
        assertEquals("done: the whole reply", "Assistant said, Boots, on Level 1.",
            change(KozmosAIMessageStatus.Streaming, KozmosAIMessageStatus.Complete, "Boots, on Level 1."))
        assertEquals("timed out", "Assistant said, The assistant did not reply in time.",
            change(KozmosAIMessageStatus.Streaming, KozmosAIMessageStatus.TimedOut, null))
    }

    /**
     * [content] in a thread 400 wide. The device is 360 wide and the root is
     * measured at exactly its size, so `width(400.dp)` would be clamped to
     * 360 (measured 16 Dec: a long reply 306 wide); `requiredWidth` keeps 400
     * and centres the box on the device, so edges are read against the box's
     * own, as KozmosCalendarTest's host does.
     */
    private fun read(rtl: Boolean = false, content: @Composable () -> Unit): ReadSemantics = paparazzi.readSemantics {
        density = LocalDensity.current.density
        CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
            KozmosMaterialTheme { Box(Modifier.requiredWidth(400.dp).testTag(THREAD)) { content() } }
        }
    }

    // Frames, not bounds: the window clips bounds at its 360 edge.
    private fun ReadSemantics.thread() = unmerged.single { it.tag == THREAD }.frame

    @Test fun theBubbleIsOneElement() {
        for (status in KozmosAIMessageStatus.values()) {
            val tree = read { KozmosAIMessage("Boots, on Level 1.", status = status) }
            val name = reply("Boots, on Level 1.", status)
            val bubble = tree.named(name)
            assertTrue("$status: its words are not read again apart from it", bubble.texts.isEmpty())
            assertEquals("$status: the bubble is all there is to read", listOf(name), tree.merged.mapNotNull { it.words })
        }
        read { KozmosAIMessage(status = KozmosAIMessageStatus.TimedOut) }.named("Assistant said, The assistant did not reply in time.")
        for ((activity, name) in listOf("Looking" to "Assistant said, Assistant is replying, Looking", null to "Assistant said, Assistant is replying")) {
            val tree = read { KozmosAIMessage(activity = activity, status = KozmosAIMessageStatus.Streaming) }
            assertEquals("what it is doing is read with it, and our own word for it is not", listOf(name), tree.merged.mapNotNull { it.words })
        }
    }

    @Test fun theBubbleStartsAtTheStartSideAtMostEightyFivePerCentWide() {
        val long = "Boots is on Level 1, past the food court on the left. It opens at 8 and closes at 22, every day but Sunday."
        for (rtl in listOf(false, true)) {
            val tree = read(rtl) { KozmosAIMessage(long) }
            val thread = tree.thread()
            val bubble = tree.named("Assistant said, $long").frame
            val case = if (rtl) "right to left" else "left to right"
            val seen = "bubble ${bubble.left / density}..${bubble.right / density}, thread ${thread.left / density}..${thread.right / density}"
            assertEquals("$case: the thread is 400 wide ($seen)", 400f, thread.width / density, 0.5f)
            assertEquals("$case: 85 % of 400 ($seen)", 340f, bubble.width / density, 1f)
            if (rtl) {
                assertEquals("$case: at the thread's right edge ($seen)", 0f, (thread.right - bubble.right) / density, 0.5f)
            } else {
                assertEquals("$case: at the thread's left edge ($seen)", 0f, (bubble.left - thread.left) / density, 0.5f)
            }
        }
    }

    @Test fun theProductsControlKeepsItsWidthBesideALongReplyAndIsReadAfterIt() {
        val long = "Boots is on Level 1, past the food court on the left. It opens at 8 and closes at 22, every day but Sunday."
        val tree = read {
            KozmosAIMessage(long, trailing = { Box(Modifier.size(44.dp).semantics { contentDescription = "Read aloud" }) })
        }
        val bubble = tree.named("Assistant said, $long").frame
        val control = tree.named("Read aloud").frame
        assertEquals("the control keeps its 44", 44f, control.width / density, 0.5f)
        assertEquals("8 between them", 8f, (control.left - bubble.right) / density, 0.5f)
        assertTrue("the control stays inside the row", control.right <= tree.thread().right + 0.5f * density)
        assertEquals("both at the top", bubble.top, control.top, 0.5f)
        assertTrue("the reply is read before the control",
            tree.merged.indexOfFirst { it.description == "Read aloud" } > tree.merged.indexOfFirst { it.description?.startsWith("Assistant said") == true })
    }

    @Test fun theActionCardIsUnderTheBubble8ApartTheTurnsWidth() {
        val tree = read {
            KozmosAIMessage("I found 2 pharmacies.", actionCard = {
                KozmosActionCard(title = "2 results") {
                    Box(Modifier.size(44.dp).semantics { contentDescription = "Boots" })
                }
            })
        }
        val thread = tree.thread()
        val bubble = tree.named("Assistant said, I found 2 pharmacies.").frame
        val title = tree.saying("2 results").frame
        assertEquals("8 under the bubble", 8f, (title.top - bubble.bottom) / density, 0.5f)
        assertEquals("from the start edge", 0f, (title.left - thread.left) / density, 0.5f)
    }

    /**
     * The light passes on an infinite clock; with the system's animations off
     * (LocalKozmosAnimatorScale, as Paparazzi keeps no Settings.Global
     * write) there is none and nothing waits on a frame. At scale 1 the same
     * reading sees the clock, and from the first word there is none either.
     */
    @Test fun theLightRunsAClockUntilTheFirstWordAndNoneWithAnimationsOff() {
        for (scale in listOf(1f, 0f)) for (words in listOf(null, "Boots")) {
            paparazzi.live(content = {
                KozmosMaterialTheme {
                    CompositionLocalProvider(LocalKozmosAnimatorScale provides scale) {
                        KozmosAIMessage(words, activity = "Looking", status = KozmosAIMessageStatus.Streaming)
                    }
                }
            }) {
                frames(5)
                repeat(3) { yield() }
                assertEquals("a clock waits on frames at animator scale $scale, words $words", scale > 0f && words == null, hasPendingWork)
            }
        }
    }

    @Test fun aCompleteReplyRunsNoClock() {
        paparazzi.live(content = { KozmosMaterialTheme { KozmosAIMessage("Boots, on Level 1.") } }) {
            frames(5)
            repeat(3) { yield() }
            assertEquals("nothing waits on a frame", false, hasPendingWork)
        }
    }

    private companion object {
        const val THREAD = "Thread"
    }
}
