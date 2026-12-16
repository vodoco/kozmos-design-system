package com.kozmos.components.aimessage

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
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
 * card sit, and the streaming dots' clock with the system's animations off.
 */
class KozmosAIMessageTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var density = 1f

    private val streaming = "Assistant is replying"
    private val timedOut = "The assistant did not reply in time."
    private val speaker = "Assistant said"

    private fun reply(text: String?, status: KozmosAIMessageStatus) =
        KozmosAssistantAnnouncement.reply(text, status, streaming, timedOut, speaker)

    @Test fun whatEachStatusSays() {
        val words = "Boots, on Level 1."
        assertEquals("Assistant said, Boots, on Level 1.", reply(words, KozmosAIMessageStatus.Complete))
        assertEquals("Assistant said, Assistant is replying, Boots, on Level 1.", reply(words, KozmosAIMessageStatus.Streaming))
        assertEquals("before its first word", "Assistant said, Assistant is replying", reply(null, KozmosAIMessageStatus.Streaming))
        assertEquals("timed out with nothing said", "Assistant said, The assistant did not reply in time.", reply(null, KozmosAIMessageStatus.TimedOut))
        assertEquals("timed out after some words, React's children ?? label: the words", "Assistant said, Boots, on", reply("Boots, on", KozmosAIMessageStatus.TimedOut))
        assertEquals("an empty speaker is left out", "Boots, on Level 1.", KozmosAssistantAnnouncement.reply(words, KozmosAIMessageStatus.Complete, streaming, timedOut, ""))
    }

    @Test fun whatAStatusChangeSaysOnce() {
        fun change(from: KozmosAIMessageStatus, to: KozmosAIMessageStatus, text: String?) =
            KozmosAssistantAnnouncement.forStatusChange(from, to, text, streaming, timedOut, speaker)
        assertNull("no change, nothing", change(KozmosAIMessageStatus.Streaming, KozmosAIMessageStatus.Streaming, "Boots"))
        assertEquals("starting to stream: that it is replying, not the words so far", "Assistant said, Assistant is replying",
            change(KozmosAIMessageStatus.Complete, KozmosAIMessageStatus.Streaming, "Boots"))
        assertEquals("done: the whole reply", "Assistant said, Boots, on Level 1.",
            change(KozmosAIMessageStatus.Streaming, KozmosAIMessageStatus.Complete, "Boots, on Level 1."))
        assertEquals("timed out", "Assistant said, The assistant did not reply in time.",
            change(KozmosAIMessageStatus.Streaming, KozmosAIMessageStatus.TimedOut, null))
    }

    private fun read(rtl: Boolean = false, content: @Composable () -> Unit): ReadSemantics = paparazzi.readSemantics {
        density = LocalDensity.current.density
        CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
            KozmosMaterialTheme { Box(Modifier.width(400.dp)) { content() } }
        }
    }

    @Test fun theBubbleIsOneElementAndTheDotsAreNotRead() {
        for (status in KozmosAIMessageStatus.values()) {
            val tree = read { KozmosAIMessage("Boots, on Level 1.", status = status) }
            val name = reply("Boots, on Level 1.", status)
            val bubble = tree.named(name)
            assertTrue("$status: its words are not read again apart from it", bubble.texts.isEmpty())
            assertEquals("$status: the bubble is all there is to read", listOf(name), tree.merged.mapNotNull { it.words })
        }
        read { KozmosAIMessage(status = KozmosAIMessageStatus.TimedOut) }.named("Assistant said, The assistant did not reply in time.")
    }

    @Test fun theBubbleStartsAtTheStartSideAtMostEightyFivePerCentWide() {
        val long = "Boots is on Level 1, past the food court on the left. It opens at 8 and closes at 22, every day but Sunday."
        for (rtl in listOf(false, true)) {
            val bubble = read(rtl) { KozmosAIMessage(long) }.named("Assistant said, $long").bounds
            assertEquals("85 % of 400", 340f, bubble.width / density, 1f)
            if (rtl) assertEquals(400f, bubble.right / density, 0.5f) else assertEquals(0f, bubble.left / density, 0.5f)
        }
    }

    @Test fun theProductsControlKeepsItsWidthBesideALongReplyAndIsReadAfterIt() {
        val long = "Boots is on Level 1, past the food court on the left. It opens at 8 and closes at 22, every day but Sunday."
        val tree = read {
            KozmosAIMessage(long, trailing = { Box(Modifier.size(44.dp).semantics { contentDescription = "Read aloud" }) })
        }
        val bubble = tree.named("Assistant said, $long").bounds
        val control = tree.named("Read aloud").bounds
        assertEquals("the control keeps its 44", 44f, control.width / density, 0.5f)
        assertEquals("8 between them", 8f, (control.left - bubble.right) / density, 0.5f)
        assertTrue("the control stays inside the row", control.right / density <= 400.5f)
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
        val bubble = tree.named("Assistant said, I found 2 pharmacies.").bounds
        val title = tree.saying("2 results").bounds
        assertEquals("8 under the bubble", 8f, (title.top - bubble.bottom) / density, 0.5f)
        assertEquals("from the start edge", 0f, title.left / density, 0.5f)
    }

    /**
     * The dots pulse on an infinite clock; with the system's animations off
     * (LocalKozmosAnimatorScale, as Paparazzi keeps no Settings.Global
     * write) they rest at full and nothing waits on a frame. At scale 1 the
     * same reading sees the clock. React keeps pulsing under reduced motion:
     * a difference the report names.
     */
    @Test fun withAnimationsOffTheDotsRunNoClock() {
        for (scale in listOf(1f, 0f)) {
            paparazzi.live(content = {
                KozmosMaterialTheme {
                    CompositionLocalProvider(LocalKozmosAnimatorScale provides scale) {
                        KozmosAIMessage("Looking", status = KozmosAIMessageStatus.Streaming)
                    }
                }
            }) {
                frames(5)
                repeat(3) { yield() }
                assertEquals("a clock waits on frames at animator scale $scale", scale > 0f, hasPendingWork)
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
}
