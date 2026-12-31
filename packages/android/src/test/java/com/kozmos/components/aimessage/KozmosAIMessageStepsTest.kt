package com.kozmos.components.aimessage

import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.actioncard.KozmosActionCard
import com.kozmos.components.aimessagelist.KozmosAIMessageList
import com.kozmos.components.aimessagelist.KozmosAssistantAnnouncement
import com.kozmos.components.aimessagelist.LocalKozmosAssistantHear
import com.kozmos.components.drawPart
import com.kozmos.components.heardNodes
import com.kozmos.components.list.KozmosList
import com.kozmos.components.list.KozmosListItem
import com.kozmos.components.list.KozmosListMarker
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosAIMessageStatus
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A reply that holds a list, React's AIMessage with a List among its words
 * (GAP-502): where its paragraphs and its steps stand, what stands in before them, and
 * what TalkBack hears of it, in the bubble and from the thread.
 */
class KozmosAIMessageStepsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun assertNear(what: String, expected: Float, actual: Float) =
        assertTrue("$what: $actual, not $expected", PartDrawing.near(actual, expected))

    @Composable private fun Booking(status: KozmosAIMessageStatus = KozmosAIMessageStatus.Complete, modifier: Modifier = Modifier) =
        KozmosAIMessage(
            content = {
                KozmosAIMessageText("To book:")
                KozmosList(KozmosListMarker.Number) {
                    KozmosListItem("Open it")
                    KozmosListItem("Press it")
                }
                KozmosAIMessageText("It is held.")
            },
            modifier = modifier,
            status = status
        )

    private fun PartDrawing.box(words: String): Rect = boxOf(tree.saying(words))

    private fun draw(fontScale: Float = 1f, content: @Composable () -> Unit) = paparazzi.drawPart(frames, zoom = 2f / fontScale) {
        CompositionLocalProvider(
            LocalKozmosAnimatorScale provides 0f,
            LocalDensity provides Density(LocalDensity.current.density, fontScale),
            content = content
        )
    }

    @Test fun aListStandsEightFromTheWordsAndTwelveFromTheBubblesEdge() {
        for (font in listOf(1f, 2f)) {
            // How much the platform grows a text of 14: less than twice at twice.
            var scale = 0f
            val drawing = draw(font) {
                scale = with(LocalDensity.current) { 14.sp.toDp().value / 14f }
                Booking(modifier = Modifier.testTag("reply"))
            }
            val reply = drawing.boxOf(drawing.tree.unmerged.single { it.tag == "reply" })
            val before = drawing.box("Assistant said, To book:")
            val first = drawing.box("1. Open it")
            val last = drawing.box("2. Press it")
            val after = drawing.box("It is held.")
            // Inside the bubble's line of 1.
            assertNear("the first words, 12 in", 13f, before.top - reply.top)
            assertNear("16 in", 17f, before.left)
            assertNear("8 to the list", 8f * scale, first.top - before.bottom)
            assertNear("4 between steps", 4f * scale, last.top - first.bottom)
            assertNear("8 after it", 8f * scale, after.top - last.bottom)
            assertNear("12 under it", 13f, reply.bottom - after.bottom)
        }
        val alone = draw { KozmosAIMessage(content = { KozmosList(KozmosListMarker.Bullet) { KozmosListItem("Bed") } }, modifier = Modifier.testTag("reply")) }
        val reply = alone.boxOf(alone.tree.unmerged.single { it.tag == "reply" })
        assertNear("a list alone is a line and its room", 46f, reply.height)
    }

    @Test fun itSaysWhatItIsDoingUntilTheFirstWordOfItsContentIsHere() {
        val steps = mutableStateListOf<String>()
        var intro by mutableStateOf("")
        val heard = mutableListOf<String>()
        fun bubble() = heard.last()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalKozmosAssistantHear provides { heard += it }) {
                    KozmosAIMessageList(Modifier.height(480.dp)) {
                        if (steps.isNotEmpty()) {
                            KozmosAIMessage(
                                content = {
                                    KozmosAIMessageText(intro)
                                    if (steps.size > 1) KozmosList(KozmosListMarker.Number) { steps.drop(1).forEach { KozmosListItem(it) } }
                                },
                                activity = steps[0],
                                status = KozmosAIMessageStatus.Streaming
                            )
                        }
                    }
                }
            }
        }) {
            frames(4)
            steps += "Looking"
            frames(4)
            assertEquals("what it is doing", "Assistant said, Assistant is replying, Looking", bubble())
            steps[0] = "Checking the hours"
            frames(3)
            assertEquals("and what it is doing next, alone", "Checking the hours", bubble())
            intro = "To find it:"
            frames(3)
            steps[0] = "Not said"
            steps += "Go up"
            frames(3)
            assertEquals("nothing for the words", listOf("Assistant said, Assistant is replying, Looking", "Checking the hours"), heard)
        }
    }

    @Test fun whatItIsDoingTakesTheBubbleUntilThereAreWords() {
        val waits = draw { KozmosAIMessage(content = { KozmosAIMessageText("") }, activity = "Looking", status = KozmosAIMessageStatus.Streaming, modifier = Modifier.testTag("reply")) }
        val one = draw { KozmosAIMessage(activity = "Looking", status = KozmosAIMessageStatus.Streaming, modifier = Modifier.testTag("reply")) }
        fun PartDrawing.reply() = boxOf(tree.unmerged.single { it.tag == "reply" })
        assertNear("a line and its room, as a reply of one text has", one.reply().height, waits.reply().height)
        assertNear("which is 46", 46f, waits.reply().height)
        val began = draw { Booking(KozmosAIMessageStatus.Streaming) }
        val done = draw { Booking() }
        assertNear("from the first word nothing is added", done.box("Assistant said, To book:").left, began.box("Assistant said, Assistant is replying, To book:").left)
        assertNear("over them either", done.box("Assistant said, To book:").top, began.box("Assistant said, Assistant is replying, To book:").top)
    }

    @Test fun talkBackStopsAtEachParagraphAndEachStep() {
        val heard = paparazzi.heardNodes({ KozmosMaterialTheme { Booking() } }).filter { it.said != null }
        assertEquals(listOf("Assistant said, To book:", "1. Open it", "2. Press it", "It is held."), heard.map { it.said })
        assertTrue("each a stop", heard.all { it.isStop })
        val own = paparazzi.heardNodes({ KozmosMaterialTheme { KozmosAIMessage(content = { Text("My own words") }) } }).filter { it.said != null }
        assertEquals("words of the app's own keep their own", listOf("Assistant said", "My own words"), own.map { it.said })
    }

    @Test fun aReplyTimedOutIsMuted() {
        var muted = 0
        val drawing = draw {
            muted = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
            Booking(KozmosAIMessageStatus.TimedOut)
        }
        assertEquals("nothing in the ink", 0, drawing.count(0xFF000000.toInt(), Rect(4f, 4f, 120f, 100f)))
        for (said in listOf("Assistant said, To book:", "1. Open it")) assertTrue(said, drawing.count(muted, drawing.box(said)) > 5)
    }

    @Test fun theThreadSaysAReplyWithAListOnceAndWholeAndNeverAsItGrows() {
        val heard = mutableListOf<String>()
        val steps = mutableStateListOf<String>()
        var status by mutableStateOf<KozmosAIMessageStatus?>(null)
        var after by mutableStateOf<String?>(null)
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalKozmosAssistantHear provides { heard += it }) {
                    KozmosAIMessageList(Modifier.height(480.dp)) {
                        Booking()
                        status?.let { now ->
                            KozmosAIMessage(
                                content = {
                                    KozmosAIMessageText("To find it:")
                                    if (steps.isNotEmpty()) KozmosList(KozmosListMarker.Number) { steps.forEach { KozmosListItem(it) } }
                                    after?.let { KozmosAIMessageText(it) }
                                },
                                status = now,
                                actionCard = after?.let { { KozmosActionCard(title = "1 result") { Text("Desk 4") } } }
                            )
                        }
                    }
                }
            }
        }) {
            frames(4)
            assertEquals("the turns it appeared with are not news", emptyList<String>(), heard)
            status = KozmosAIMessageStatus.Streaming
            frames(4)
            assertEquals(listOf("Assistant said, Assistant is replying, To find it:"), heard)
            steps += "Go up"
            frames(2)
            steps += "Turn left"
            frames(3)
            assertEquals("nothing for the steps it grows by", 1, heard.size)
            // The last words come with the completion.
            after = "It is by the window."
            status = KozmosAIMessageStatus.Complete
            frames(4)
            assertEquals(2, heard.size)
            assertEquals("Assistant said, To find it: 1. Go up. 2. Turn left. It is by the window. 1 result", heard.last())
        }
    }

    @Test fun oneAfterAnotherIsSaidWithAPauseBetween() {
        val passage = KozmosAssistantAnnouncement::passage
        assertEquals("To book: 1. Open it. 2. Press it. Done!", passage(listOf("To book:", "1. Open it", "2. Press it.", "Done!")))
        assertEquals("a window seat; two screens.", passage(listOf("a window seat;", "", "two screens.")))
        assertEquals("", passage(emptyList()))
    }
}
