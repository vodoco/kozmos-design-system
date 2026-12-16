package com.kozmos.components.usermessage

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.ReadSemantics
import com.kozmos.components.aimessagelist.KozmosAssistantAnnouncement
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The visitor's turn, React's UserMessage (decision 70, row 61): who is
 * speaking is read before the words and never drawn, the bubble as one
 * element; at most 85 % of the thread wide, at its end side.
 */
class KozmosUserMessageTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var density = 1f

    private fun read(rtl: Boolean = false, content: @androidx.compose.runtime.Composable () -> Unit): ReadSemantics =
        paparazzi.readSemantics {
            density = LocalDensity.current.density
            CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                KozmosMaterialTheme { Box(Modifier.width(400.dp)) { content() } }
            }
        }

    @Test fun theSpeakerIsReadFirstAndTheBubbleIsOneElement() {
        assertEquals("You said, Where is the lift?", KozmosAssistantAnnouncement.visitor("Where is the lift?", "You said"))
        assertEquals("an empty speaker is left out", "Where is the lift?", KozmosAssistantAnnouncement.visitor("Where is the lift?", ""))

        val tree = read { KozmosUserMessage("Where is the lift?") }
        val turn = tree.named("You said, Where is the lift?")
        assertTrue("its words are not read again apart from it", turn.texts.isEmpty())
        assertTrue(
            "nothing else in the tree says the words",
            tree.merged.none { it !== turn && (it.texts.contains("Where is the lift?") || it.description?.contains("lift") == true) }
        )
    }

    @Test fun theSpeakerLabelIsTheProducts() {
        // React's story: <UserMessage speakerLabel="Sie sagten">Wo ist der Aufzug?</UserMessage>
        val tree = read { KozmosUserMessage("Wo ist der Aufzug?", speakerLabel = "Sie sagten") }
        tree.named("Sie sagten, Wo ist der Aufzug?")
    }

    @Test fun theBubbleIsAtMostEightyFivePerCentWideAtTheEndSide() {
        val long = "Is there a step-free way from the north entrance to the pharmacy on Level 1, avoiding the escalators?"
        for (rtl in listOf(false, true)) {
            val tree = read(rtl) { KozmosUserMessage(long) }
            val bubble = tree.named("You said, $long").bounds
            val case = if (rtl) "right to left" else "left to right"
            assertEquals("$case: a long turn is 85 % of 400 wide", 340f, bubble.width / density, 1f)
            if (rtl) {
                assertEquals("$case: it starts at the left edge", 0f, bubble.left / density, 0.5f)
            } else {
                assertEquals("$case: it ends at the right edge", 400f, bubble.right / density, 0.5f)
            }
        }
        val short = read { KozmosUserMessage("Thanks") }.named("You said, Thanks").bounds
        assertTrue("a short turn is as wide as its words", short.width / density < 200f)
        assertEquals("and still at the end side", 400f, short.right / density, 0.5f)
    }
}
