package com.kozmos.components.fieldwrapper

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.ClipboardManager
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalTextToolbar
import androidx.compose.ui.platform.TextToolbar
import androidx.compose.ui.platform.TextToolbarStatus
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.TextFieldValue
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadNode
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.live
import com.kozmos.components.passwordinput.KozmosPasswordInput
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * GAP-471: `maxLength` on each text field, as the browser's `maxlength`: a
 * keystroke past it is refused, text pasted or inserted past it is cut to
 * the room left, and a value the product set past it can be edited down.
 * Typed through the field's own SetText, InsertTextAtCursor and PasteText,
 * as a keyboard, a suggestion chip and TalkBack's Paste drive it.
 */
class KozmosFieldLimitTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val clipboard = object : ClipboardManager {
        var held: AnnotatedString? = null
        override fun setText(annotatedString: AnnotatedString) { held = annotatedString }
        override fun getText(): AnnotatedString? = held
    }

    private val noToolbar = object : TextToolbar {
        override val status = TextToolbarStatus.Hidden
        override fun hide() {}
        override fun showMenu(
            rect: Rect,
            onCopyRequested: (() -> Unit)?,
            onPasteRequested: (() -> Unit)?,
            onCutRequested: (() -> Unit)?,
            onSelectAllRequested: (() -> Unit)?
        ) {}
    }

    /** Each field at a limit of 3, holding [text]. */
    private val fields: Map<String, @Composable (MutableState<String>) -> Unit> = mapOf(
        "Input" to { text -> KozmosInput(value = text.value, onValueChange = { text.value = it }, maxLength = 3) },
        "PasswordInput" to { text ->
            KozmosPasswordInput(value = text.value, onValueChange = { text.value = it }, defaultVisible = true, maxLength = 3)
        },
        // Hidden, behind the password transformation, as a password mostly is.
        "PasswordInput hidden" to { text ->
            KozmosPasswordInput(value = text.value, onValueChange = { text.value = it }, maxLength = 3)
        },
        "Search" to { text -> KozmosSearch(value = text.value, onValueChange = { text.value = it }, maxLength = 3) },
        "SearchBar" to { text -> KozmosSearchBar(value = text.value, onValueChange = { text.value = it }, maxLength = 3) },
        "Textarea" to { text -> KozmosTextarea(value = text.value, onValueChange = { text.value = it }, maxLength = 3) },
        "Combobox" to { text ->
            KozmosCombobox("", { _, _ -> }, text.value, { text.value = it }, emptyList(), maxLength = 3)
        }
    )

    private fun each(start: String, script: suspend LiveSemantics.(name: String, text: MutableState<String>) -> Unit) {
        fields.forEach { (name, field) ->
            val text = mutableStateOf(start)
            paparazzi.live(durationMillis = 6000, content = {
                KozmosMaterialTheme {
                    CompositionLocalProvider(
                        LocalClipboardManager provides clipboard,
                        LocalTextToolbar provides noToolbar
                    ) { field(text) }
                }
            }) { script(name, text) }
        }
    }

    private fun LiveSemantics.field(): ReadNode = read().merged.single { it.setText != null }

    private suspend fun LiveSemantics.focus() {
        field().requestFocus?.invoke()
        frames(2)
    }

    /** The cursor at the end of what the field holds, as a keyboard leaves it. */
    private suspend fun LiveSemantics.cursorAtTheEnd(text: String) {
        field().setSelection!!.invoke(text.length, text.length)
        frames(2)
    }

    @Test fun aFieldTakesAtMostItsLengthTyped() {
        val held = mutableMapOf<String, String>()
        each("") { name, text ->
            focus()
            field().setText!!.invoke("abcd")
            frames(2)
            held[name] = text.value
        }
        assertEquals(fields.keys.associateWith { "abc" }, held)
    }

    @Test fun textInsertedPastTheLimitIsCutToTheRoomLeft() {
        val held = mutableMapOf<String, String>()
        each("a") { name, text ->
            focus()
            cursorAtTheEnd(text.value)
            field().insertText!!.invoke("bcdef")
            frames(2)
            held[name] = text.value
        }
        assertEquals(fields.keys.associateWith { "abc" }, held)
    }

    @Test fun textPastedPastTheLimitIsCutToTheRoomLeft() {
        val held = mutableMapOf<String, String>()
        each("ab") { name, text ->
            clipboard.held = AnnotatedString("wxyz")
            focus()
            cursorAtTheEnd(text.value)
            field().paste!!.invoke()
            frames(2)
            held[name] = text.value
        }
        assertEquals(fields.keys.associateWith { "abw" }, held)
    }

    @Test fun aValueSetPastTheLimitCanBeEditedDown() {
        val held = mutableMapOf<String, String>()
        each("abcdef") { name, text ->
            focus()
            field().setText!!.invoke("abcde")
            frames(2)
            held[name] = text.value
        }
        assertEquals(fields.keys.associateWith { "abcde" }, held)
    }

    /** Where the cursor is, the text goes in, and what is there stays. */
    @Test fun textGoesInAtTheCursor() {
        val held = mutableMapOf<String, String>()
        each("ab") { name, text ->
            focus()
            field().setSelection!!.invoke(1, 1)
            frames(2)
            field().insertText!!.invoke("xyz")
            frames(2)
            held[name] = "${text.value} ${field().selection}"
        }
        // The caret after what went in, not at the end.
        assertEquals(fields.keys.associateWith { "axb ${TextRange(2)}" }, held)
    }

    /** A hidden password's field is a password's: its dots drawn and heard. */
    @Test fun theHiddenPasswordIsAPasswordsField() {
        var hidden: ReadNode? = null
        each("ab") { name, _ -> if (name == "PasswordInput hidden") hidden = field() }
        assertEquals(true, hidden?.password)
        assertEquals("\u2022\u2022", hidden?.editableText)
    }

    /**
     * A mark that joins the character before it is an insertion of its own:
     * past the limit it is refused and the old text kept, as the browser
     * does, never the character it joins taken away.
     */
    @Test fun aJoiningMarkPastTheLimitIsRefusedAndTheOldTextKept() {
        assertEquals("cafe", kozmosLimitText("cafe\u0301", "cafe", 4))
        assertEquals("\u0E01\u0E01\u0E01\u0E01\u0E01", kozmosLimitText("\u0E01\u0E01\u0E01\u0E01\u0E01\u0E35", "\u0E01\u0E01\u0E01\u0E01\u0E01", 5))
        assertEquals("\uD83D\uDC4D", kozmosLimitText("\uD83D\uDC4D\uD83C\uDFFD", "\uD83D\uDC4D", 2))
        // With room, the mark goes in.
        assertEquals("cafe\u0301", kozmosLimitText("cafe\u0301", "cafe", 5))
    }

    /** A family emoji, eight units, goes in whole or not at all. */
    @Test fun aFamilyEmojiGoesInWholeOrNotAtAll() {
        val family = "\uD83D\uDC68\u200D\uD83D\uDC69\u200D\uD83D\uDC67"
        assertEquals("ab", kozmosLimitText("ab$family", "ab", 5))
        assertEquals("ab$family", kozmosLimitText("ab$family", "ab", 10))
    }

    /**
     * Over the limit, as the product set it, a selection typed over takes
     * no insertion, as the browser's room for it is none: "[ab]cdef" at 3,
     * "x" typed, keeps "cdef". Only taking text away is always taken.
     */
    @Test fun overTheLimitASelectionTypedOverTakesNoInsertion() {
        assertEquals("cdef", kozmosLimitText("xcdef", "abcdef", 3))
        assertEquals("cdef", kozmosLimitText("cdef", "abcdef", 3))
        assertEquals("cdeX", kozmosLimitText("cdeX", "cdef", 4))
    }

    /**
     * While a keyboard composes (Japanese, Pinyin), its text is taken as it
     * is; the limit applies to what it commits, as the browser's does.
     */
    @Test fun whileAKeyboardComposesTheTextIsTakenAsItIsAndLimitedOnCommit() {
        val before = TextFieldValue("ab", TextRange(2))
        val composing = TextFieldValue("ab\u304D\u3087\u3046", TextRange(5), composition = TextRange(2, 5))
        assertEquals(composing, kozmosLimitValue(composing, before, 3))
        val committed = TextFieldValue("ab\u4ECA\u65E5", TextRange(4))
        assertEquals(TextFieldValue("ab\u4ECA", TextRange(3)), kozmosLimitValue(committed, composing, 3))
    }

    /** A paste cut to the room left puts the caret after what went in. */
    @Test fun aCutPastePutsTheCaretAfterWhatWentIn() {
        val pasted = TextFieldValue("axyzb", TextRange(4))
        assertEquals(TextFieldValue("axb", TextRange(2)), kozmosLimitValue(pasted, TextFieldValue("ab", TextRange(1)), 3))
    }

    @Test fun theLimitCountsAsTheBrowserDoesAndCutsNoCharacterInTwo() {
        assertEquals("ab", kozmosLimitText("ab👍", "ab", 3))
        assertEquals("a👍", kozmosLimitText("a👍b", "a", 3))
        assertEquals("abc", kozmosLimitText("abc", "ab", 3))
        assertEquals("abcd", kozmosLimitText("abcd", "ab", null))
    }
}
