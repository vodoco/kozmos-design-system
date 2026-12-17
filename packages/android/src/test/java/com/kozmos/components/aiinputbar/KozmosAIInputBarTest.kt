package com.kozmos.components.aiinputbar

import android.os.SystemClock
import android.view.KeyEvent
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusDirection
import androidx.compose.ui.focus.FocusManager
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.live
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosAIVoiceState
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Where the visitor asks, React's AIInputBar (decisions 22 and 70): what
 * can be sent, the microphone's name and press in each voice state, what
 * the empty field says, what the region says as a conversation moves, and
 * the keyboard's path through it.
 */
class KozmosAIInputBarTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun rules(
        value: String = "",
        disabled: Boolean = false,
        voiceOn: Boolean = true,
        state: KozmosAIVoiceState = KozmosAIVoiceState.Idle,
        unavailableLabel: String = "Voice conversation unavailable"
    ) = KozmosAIInputBarRules(
        value = value, disabled = disabled, voiceOn = voiceOn, voiceState = state, placeholder = "Ask anything",
        voiceStartLabel = "Start voice conversation", voiceEndLabel = "End voice conversation",
        voiceConnectingLabel = "Connecting…", voiceListeningLabel = "Listening…",
        voiceSpeakingLabel = "Assistant is speaking…", voiceEndedLabel = "Voice conversation ended",
        voiceUnavailableLabel = unavailableLabel, voiceErrorLabel = "Voice conversation failed. Try again."
    )

    // region rules

    @Test fun onlyWordsAreSentTrimmedAndNeverFromADisabledBar() {
        assertFalse("nothing typed", rules("").canSend)
        assertFalse("only spaces", rules("   ").canSend)
        assertTrue(rules(" Where is the lift? ").canSend)
        assertEquals("Where is the lift?", rules(" Where is the lift? ").trimmed)
        assertFalse("disabled", rules("Where is the lift?", disabled = true).canSend)
    }

    @Test fun theMicrophoneIsNamedForWhatAPressDoes() {
        val expected = mapOf(
            KozmosAIVoiceState.Idle to ("Start voice conversation" to KozmosAIMicrophonePress.Start),
            KozmosAIVoiceState.Connecting to ("End voice conversation" to KozmosAIMicrophonePress.End),
            KozmosAIVoiceState.Listening to ("End voice conversation" to KozmosAIMicrophonePress.End),
            KozmosAIVoiceState.Speaking to ("End voice conversation" to KozmosAIMicrophonePress.End),
            KozmosAIVoiceState.Unavailable to ("Voice conversation unavailable" to KozmosAIMicrophonePress.Nothing),
            KozmosAIVoiceState.Error to ("Start voice conversation" to KozmosAIMicrophonePress.Start)
        )
        for ((state, want) in expected) {
            assertEquals("$state: its name", want.first, rules(state = state).microphoneLabel)
            assertEquals("$state: a press", want.second, rules(state = state).press)
        }
        assertEquals("a disabled bar cannot start one", "Voice conversation unavailable", rules(disabled = true).microphoneLabel)
        assertEquals(KozmosAIMicrophonePress.Nothing, rules(disabled = true).press)
        assertEquals("but a live one can always be ended", "End voice conversation", rules(disabled = true, state = KozmosAIVoiceState.Listening).microphoneLabel)
        assertEquals(KozmosAIMicrophonePress.End, rules(disabled = true, state = KozmosAIVoiceState.Speaking).press)
        assertEquals("an empty unavailable label falls back to the start label", "Start voice conversation",
            rules(state = KozmosAIVoiceState.Unavailable, unavailableLabel = "").microphoneLabel)
    }

    @Test fun theMicrophonesMarkForEachState() {
        assertEquals(KozmosAIMicrophoneMark.Microphone, rules().mark)
        assertEquals(KozmosAIMicrophoneMark.Connecting, rules(state = KozmosAIVoiceState.Connecting).mark)
        assertEquals(KozmosAIMicrophoneMark.Microphone, rules(state = KozmosAIVoiceState.Listening).mark)
        assertEquals(KozmosAIMicrophoneMark.Speaking, rules(state = KozmosAIVoiceState.Speaking).mark)
        assertEquals(KozmosAIMicrophoneMark.Off, rules(state = KozmosAIVoiceState.Unavailable).mark)
        assertEquals(KozmosAIMicrophoneMark.Off, rules(state = KozmosAIVoiceState.Error).mark)
        assertEquals("disabled", KozmosAIMicrophoneMark.Off, rules(disabled = true).mark)
    }

    @Test fun theEmptyFieldSaysWhereALiveConversationIs() {
        assertEquals("Ask anything", rules().shownPlaceholder)
        assertEquals("Connecting…", rules(state = KozmosAIVoiceState.Connecting).shownPlaceholder)
        assertEquals("Listening…", rules(state = KozmosAIVoiceState.Listening).shownPlaceholder)
        assertEquals("Assistant is speaking…", rules(state = KozmosAIVoiceState.Speaking).shownPlaceholder)
        assertEquals("not live", "Ask anything", rules(state = KozmosAIVoiceState.Error).shownPlaceholder)
        assertEquals("not live", "Ask anything", rules(state = KozmosAIVoiceState.Unavailable).shownPlaceholder)
        assertEquals("no voice", "Ask anything", rules(voiceOn = false, state = KozmosAIVoiceState.Listening).shownPlaceholder)
    }

    @Test fun theRegionSaysEachStateMovedToAndThatItEndedOnlyFromALiveOne() {
        fun said(from: KozmosAIVoiceState, to: KozmosAIVoiceState) = rules(state = to).announcement(from)
        assertEquals("no move, nothing", "", said(KozmosAIVoiceState.Listening, KozmosAIVoiceState.Listening))
        assertEquals("Connecting…", said(KozmosAIVoiceState.Idle, KozmosAIVoiceState.Connecting))
        assertEquals("Listening…", said(KozmosAIVoiceState.Connecting, KozmosAIVoiceState.Listening))
        assertEquals("Assistant is speaking…", said(KozmosAIVoiceState.Listening, KozmosAIVoiceState.Speaking))
        assertEquals("Voice conversation ended", said(KozmosAIVoiceState.Speaking, KozmosAIVoiceState.Idle))
        assertEquals("Voice conversation failed. Try again.", said(KozmosAIVoiceState.Listening, KozmosAIVoiceState.Error))
        assertEquals("Voice conversation unavailable", said(KozmosAIVoiceState.Idle, KozmosAIVoiceState.Unavailable))
        assertEquals("from a failure back to idle, nothing ended", "", said(KozmosAIVoiceState.Error, KozmosAIVoiceState.Idle))
        assertEquals("nor from unavailable", "", said(KozmosAIVoiceState.Unavailable, KozmosAIVoiceState.Idle))
    }

    // endregion

    // region as TalkBack and a finger find it

    private fun read(content: @Composable () -> Unit): ReadSemantics =
        paparazzi.readSemantics { KozmosMaterialTheme { Box(Modifier.width(400.dp)) { content() } } }

    private fun ReadSemantics.field() = merged.single { it.setText != null }

    /**
     * The microphone: the button named [name]. React's `role="status"` span
     * repeats the same words while the state is news, so a name alone can
     * find two nodes; the region is read on its own, by [region].
     */
    private fun ReadSemantics.microphone(name: String): ReadNode {
        val found = merged.filter { it.role == Role.Button && it.description == name }
        check(found.size == 1) { "expected one button named \"$name\", found ${found.size} among ${merged.map { "${it.role}: ${it.description}" }}" }
        return found.single()
    }

    private fun ReadSemantics.region() = unmerged.single { it.liveRegion == LiveRegionMode.Polite }.description

    @Test fun theFieldIsNamedAndSendIsOffUntilThereAreWords() {
        val empty = read { KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}) }
        assertEquals("Ask the assistant", empty.field().description)
        assertFalse("send is off with nothing typed", empty.named("Send").enabled)
        assertTrue("the placeholder is shown", empty.merged.any { it.texts.contains("Ask anything") })
        assertTrue("no microphone without onVoiceStart", empty.names().none { it.contains("voice conversation") })
        assertTrue("and no region", empty.unmerged.none { it.liveRegion != null })

        val typed = read { KozmosAIInputBar(value = "Where is the lift?", onValueChange = {}, onSubmit = {}) }
        assertTrue("send is on", typed.named("Send").enabled)
        assertEquals("Where is the lift?", typed.field().editableText)
    }

    @Test fun sendSubmitsTheWordsTrimmedAndTypingReachesTheProduct() {
        val sent = mutableListOf<String>()
        val typed = mutableListOf<String>()
        var value by mutableStateOf("")
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosAIInputBar(value = value, onValueChange = { typed += it; value = it }, onSubmit = { sent += it })
            }
        }) {
            val off = read().named("Send")
            assertFalse("send is off with nothing typed", off.enabled)
            // A disabled Compose button keeps its click action, as TalkBack
            // reads it; pressed, it must do nothing.
            off.click!!.invoke()
            frames(2)
            assertEquals("nothing is sent from an empty field", emptyList<String>(), sent)
            read().field().setText!!.invoke("  Where is the lift?  ")
            frames(3)
            assertEquals(listOf("  Where is the lift?  "), typed)
            read().named("Send").click!!.invoke()
            frames(2)
            assertEquals(listOf("Where is the lift?"), sent)
        }
    }

    @Test fun aDisabledBarTakesNoWordsAndCannotStartAConversation() {
        val tree = read {
            KozmosAIInputBar(value = "Where is the lift?", onValueChange = {}, onSubmit = {}, disabled = true, onVoiceStart = {})
        }
        assertFalse("the field is off", tree.field().enabled)
        assertFalse("send is off", tree.named("Send").enabled)
        assertFalse("the microphone is said to be off", tree.microphone("Voice conversation unavailable").enabled)
    }

    @Test fun eachVoiceStateNamesTheMicrophoneAndAPressDoesWhatItSays() {
        var state by mutableStateOf(KozmosAIVoiceState.Idle)
        var started = 0
        var ended = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosAIInputBar(
                    value = "", onValueChange = {}, onSubmit = {},
                    onVoiceStart = { started++ }, onVoiceEnd = { ended++ }, voiceState = state
                )
            }
        }) {
            read().microphone("Start voice conversation").click!!.invoke()
            frames(2)
            assertEquals("idle: a press starts one", 1, started)
            for (going in listOf(KozmosAIVoiceState.Connecting, KozmosAIVoiceState.Listening, KozmosAIVoiceState.Speaking)) {
                state = going
                frames(3)
                assertTrue("$going: the empty field says where it is", read().merged.any { it.texts.contains(rules(state = going).shownPlaceholder) })
                read().microphone("End voice conversation").click!!.invoke()
                frames(2)
            }
            assertEquals("live: a press ends it", 3, ended)

            state = KozmosAIVoiceState.Unavailable
            frames(3)
            val unavailable = read()
            val off = unavailable.microphone("Voice conversation unavailable")
            assertEquals("and the region says it, as React's status span does", "Voice conversation unavailable", unavailable.region())
            assertFalse("unavailable: said to be off", off.enabled)
            assertNotNull("but still a button TalkBack and the keyboard find", off.requestFocus)
            // React's aria-disabled: the press is there and does nothing.
            off.click!!.invoke()
            frames(2)
            assertEquals("and a press does nothing", 1, started)

            state = KozmosAIVoiceState.Error
            frames(3)
            read().microphone("Start voice conversation").click!!.invoke()
            frames(2)
            assertEquals("failed: a press tries again", 2, started)
        }
    }

    @Test fun theRegionSaysEachMoveAndNeverTheFirstState() {
        var state by mutableStateOf(KozmosAIVoiceState.Listening)
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}, onVoiceStart = {}, onVoiceEnd = {}, voiceState = state)
            }
        }) {
            fun LiveSemantics.region() = read().region()
            frames(2)
            assertNull("the state it is first drawn in is not news", region())
            val moves = listOf(
                KozmosAIVoiceState.Speaking to "Assistant is speaking…",
                KozmosAIVoiceState.Idle to "Voice conversation ended",
                KozmosAIVoiceState.Connecting to "Connecting…",
                KozmosAIVoiceState.Error to "Voice conversation failed. Try again.",
                KozmosAIVoiceState.Idle to null,
                KozmosAIVoiceState.Unavailable to "Voice conversation unavailable"
            )
            for ((to, words) in moves) {
                state = to
                frames(3)
                assertEquals("moved to $to", words, region())
            }
        }
    }

    // endregion

    // region the keyboard

    @Composable private fun Stop(name: String) {
        Box(Modifier.size(8.dp).semantics { contentDescription = name }.focusable())
    }

    private fun ReadSemantics.focusedStop(): String {
        val focused = unmerged.filter { it.focused == true }
        val node = focused.singleOrNull() ?: return "nothing"
        return node.description ?: node.texts.firstOrNull() ?: "unnamed"
    }

    /** The window's focus manager, as the composition gives it, for [tab]. */
    private var focus: FocusManager? = null

    @Composable private fun Focus() {
        focus = LocalFocusManager.current
    }

    /**
     * Tab [count] times, the focused stop after each. A real Tab key, except
     * while the text field has focus: there Compose 1.6.0's TextFieldKeyInput
     * asks KeyEvent.getUnicodeChar whether the key types, which needs a key
     * character map Paparazzi's host cannot load
     * (KeyCharacterMap$UnavailableException, measured 16 Dec). On a device
     * Tab types nothing (isTypedEvent rejects ISO control characters), and a
     * single-line field's TAB command is left unconsumed, so the root's key
     * handler moves focus Next: the move made here with the same focus
     * manager, which is equivalent for this single-line field.
     */
    private suspend fun LiveSemantics.tab(count: Int): List<String> {
        val seen = mutableListOf<String>()
        repeat(count) {
            if (read().unmerged.any { it.focused == true && it.setText != null }) {
                checkNotNull(focus) { "no focus manager" }.moveFocus(FocusDirection.Next)
            } else {
                val now = SystemClock.uptimeMillis()
                view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_TAB, 0))
                view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, KeyEvent.KEYCODE_TAB, 0))
            }
            frames(3)
            seen += read().focusedStop()
        }
        return seen
    }

    @Test fun tabGoesFieldMicrophoneSendAndOnToWhatFollows() {
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Focus()
                Column {
                    Stop("Before")
                    KozmosAIInputBar(value = "Where is the lift?", onValueChange = {}, onSubmit = {}, onVoiceStart = {})
                    Stop("After")
                }
            }
        }) {
            frames(2)
            view.requestFocus()
            read().named("Before").requestFocus!!.invoke()
            frames(2)
            assertEquals(
                listOf("Ask the assistant", "Start voice conversation", "Send", "After"),
                tab(4)
            )
        }
    }

    @Test fun anUnavailableMicrophoneIsStillATabStop() {
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Focus()
                Column {
                    Stop("Before")
                    KozmosAIInputBar(
                        value = "", onValueChange = {}, onSubmit = {}, onVoiceStart = {},
                        voiceState = KozmosAIVoiceState.Unavailable
                    )
                    Stop("After")
                }
            }
        }) {
            frames(2)
            view.requestFocus()
            read().named("Before").requestFocus!!.invoke()
            frames(2)
            assertEquals(
                "React's aria-disabled: found, and Send, with nothing to send, is not",
                listOf("Ask the assistant", "Voice conversation unavailable", "After"),
                tab(3)
            )
        }
    }

    // endregion
}
