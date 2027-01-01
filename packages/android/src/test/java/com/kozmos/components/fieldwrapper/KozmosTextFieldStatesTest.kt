package com.kozmos.components.fieldwrapper

import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.graphics.Color
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.live
import com.kozmos.components.passwordinput.KozmosPasswordInput
import com.kozmos.components.readSemantics
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The text fields' states React's take, read from what TalkBack is given:
 * Textarea's read only, disabled and count (GAP-461), Input's count
 * (GAP-432), SearchBar's disabled, read only and clear's name (GAP-449),
 * Search's read only (GAP-490),
 * PasswordInput's `onVisibleChange` (GAP-485), and FormField's `hideLabel`
 * and `error` (GAP-489).
 */
class KozmosTextFieldStatesTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun tree(content: @Composable () -> Unit): ReadSemantics =
        paparazzi.readSemantics { KozmosMaterialTheme { content() } }

    private fun ReadSemantics.field(): ReadNode = merged.single { it.editableText != null }

    private fun ReadSemantics.texts(): List<String> = merged.flatMap { it.texts }

    @Test fun aReadOnlyTextareaSaysSoAndTakesNoEdit() {
        val text = mutableStateOf("Lift out")
        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosTextarea(value = text.value, onValueChange = { text.value = it }, readOnly = true) }
        }) {
            val field = read().merged.single { it.editableText != null }
            assertEquals("Read only", field.stateDescription)
            assertTrue("a read-only text area is read as disabled", field.enabled)
            field.setText?.invoke("Changed")
            frames(2)
            assertEquals("Lift out", text.value)
        }
    }

    @Test fun aDisabledTextareaIsDisabledAndSaysNoReadOnly() {
        val field = tree { KozmosTextarea(value = "x", onValueChange = {}, enabled = false, readOnly = true) }.field()
        assertFalse(field.enabled)
        assertNull("a disabled field said read only", field.stateDescription)
    }

    @Test fun aTextareasCountIsDrawnUnderItAndWrongItIsTheError() {
        val count = KozmosCharacterCount(limit = 10, minimum = 3)
        val within = tree { KozmosTextarea(value = "Lift", onValueChange = {}, count = count) }
        assertTrue(within.texts().toString(), within.texts().contains("4/10"))
        assertNull(within.field().stateDescription)

        val over = tree { KozmosTextarea(value = "Lift is out", onValueChange = {}, count = count) }
        assertTrue(over.texts().toString(), over.texts().contains("11/10 · Maximum character limit exceeded"))

        val under = tree { KozmosTextarea(value = "Li", onValueChange = {}, count = count) }
        assertTrue(under.texts().toString(), under.texts().contains("2/10 · Please enter at least 3 characters."))

        // The caller's words win, as React's `error || counted.message`.
        val theirs = tree { KozmosTextarea(value = "Lift is out", onValueChange = {}, count = count, errorMessage = "Too long.") }
        assertTrue(theirs.texts().toString(), theirs.texts().contains("11/10 · Too long."))
    }

    @Test fun anInputsCountIsDrawnUnderItAndWrongItIsTheError() {
        val count = KozmosCharacterCount(limit = 5, label = { n, max -> "$n von $max" })
        val within = tree { KozmosInput(value = "Gate", onValueChange = {}, helperText = "A gate", count = count) }
        assertTrue(within.texts().toString(), within.texts().contains("4 von 5 · A gate"))
        // By code point, as React counts: 👍 is one.
        val emoji = tree { KozmosInput(value = "👍👍", onValueChange = {}, count = count) }
        assertTrue(emoji.texts().toString(), emoji.texts().contains("2 von 5"))
        val over = tree { KozmosInput(value = "Gate 12", onValueChange = {}, count = count) }
        assertTrue(over.texts().toString(), over.texts().contains("7 von 5 · Maximum character limit exceeded"))
    }

    @Test fun aDisabledOrReadOnlySearchBarsClearTakesNoPress() {
        fun clear(enabled: Boolean, readOnly: Boolean) = tree {
            KozmosSearchBar(value = "Gate", onValueChange = {}, onClear = {}, enabled = enabled, readOnly = readOnly)
        }.merged.single { it.description == "Clear search" }
        assertTrue(clear(enabled = true, readOnly = false).enabled)
        assertFalse(clear(enabled = false, readOnly = false).enabled)
        assertFalse(clear(enabled = true, readOnly = true).enabled)
    }

    /**
     * GAP-521: the clear is drawn whenever there is a query, as React's and
     * SwiftUI's are, a caller's [onClear] or none; a press empties the query
     * through onValueChange, then tells onClear, in React's order.
     */
    @Test fun aSearchBarsClearEmptiesTheQueryThenTellsOnClear() {
        val heard = mutableListOf<String>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosSearchBar(value = "Gate", onValueChange = { heard += "value:$it" }, onClear = { heard += "clear" })
            }
        }) {
            frames(2)
            checkNotNull(read().merged.single { it.description == "Clear search" }.click).invoke()
            frames(2)
        }
        assertEquals(listOf("value:", "clear"), heard)

        val alone = mutableListOf<String>()
        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosSearchBar(value = "Gate", onValueChange = { alone += "value:$it" }) }
        }) {
            frames(2)
            val clears = read().merged.filter { it.description == "Clear search" }
            assertEquals("a query with no onClear draws no clear", 1, clears.size)
            checkNotNull(clears.single().click).invoke()
            frames(2)
        }
        assertEquals("the clear did not empty the query", listOf("value:"), alone)

        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosSearchBar(value = "", onValueChange = {}, onClear = {}) }
        }) {
            frames(2)
            assertTrue("an empty bar draws a clear", read().merged.none { it.description == "Clear search" })
        }
    }

    @Test fun aSearchBarsStates() {
        val disabled = tree { KozmosSearchBar(value = "Gate", onValueChange = {}, enabled = false) }.field()
        assertFalse(disabled.enabled)
        val readOnly = tree { KozmosSearchBar(value = "Gate", onValueChange = {}, readOnly = true) }.field()
        assertEquals("Read only", readOnly.stateDescription)
        assertTrue(readOnly.enabled)
        val named = tree { KozmosSearchBar(value = "Gate", onValueChange = {}, onClear = {}, clearLabel = "Suche leeren") }
        assertTrue(named.names().toString(), named.names().contains("Suche leeren"))
    }

    /** GAP-490: it took no typing and said nothing of it. Disabled, it is disabled and no more, as Textarea is. */
    @Test fun aReadOnlySearchSaysSo() {
        val readOnly = tree { KozmosSearch(value = "Gate", onValueChange = {}, readOnly = true) }.field()
        assertEquals("Read only", readOnly.stateDescription)
        assertTrue("a read-only search is read as disabled", readOnly.enabled)
        val theirs = tree { KozmosSearch(value = "Gate", onValueChange = {}, readOnly = true, required = true, readOnlyLabel = "Nur lesen") }.field()
        assertEquals("Required, Nur lesen", theirs.stateDescription)
        assertNull(tree { KozmosSearch(value = "Gate", onValueChange = {}) }.field().stateDescription)
        assertNull(tree { KozmosSearch(value = "Gate", onValueChange = {}, readOnly = true, enabled = false) }.field().stateDescription)
    }

    @Test fun aHeldPasswordsToggleAsksForTheOtherState() {
        val asked = mutableListOf<Boolean>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosPasswordInput(value = "secret", onValueChange = {}, visible = false, onVisibleChange = { asked += it })
            }
        }) {
            read().merged.single { it.description == "Show password" }.click!!.invoke()
            frames(2)
            // Held, it stays as the caller holds it until they set it.
            assertTrue(read().names().contains("Show password"))
        }
        assertEquals(listOf(true), asked)

        val own = mutableListOf<Boolean>()
        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosPasswordInput(value = "secret", onValueChange = {}, onVisibleChange = { own += it }) }
        }) {
            read().merged.single { it.description == "Show password" }.click!!.invoke()
            frames(2)
            read().merged.single { it.description == "Hide password" }.click!!.invoke()
            frames(2)
        }
        assertEquals(listOf(true, false), own)
    }

    @Test fun aFormFieldTakesHideLabelAndError() {
        val shown = tree { KozmosFormField(label = "Floor") { KozmosInput(value = "x", onValueChange = {}) } }
        assertTrue(shown.texts().contains("Floor"))
        val hidden = tree { KozmosFormField(label = "Floor", hideLabel = true) { KozmosInput(value = "x", onValueChange = {}) } }
        assertFalse(hidden.texts().toString(), hidden.texts().contains("Floor"))
        val inError = tree {
            KozmosFormField(label = "Floor", helperText = "Pick one", errorMessage = "Choose a floor.") {
                KozmosInput(value = "x", onValueChange = {})
            }
        }
        assertTrue(inError.texts().toString(), inError.texts().contains("Choose a floor."))
        assertFalse(inError.texts().contains("Pick one"))
    }

    /**
     * `error` with no words puts the field in error, as React's boolean
     * `error`: its label drawn in the error's words, as a field whose status
     * is Error draws it, and its helper kept, as no message replaces it.
     */
    @Test fun aFormFieldInErrorWithNoWordsDrawsItsLabelInError() {
        fun label(error: Boolean = false, status: KozmosInputStatus = KozmosInputStatus.Default): Pair<Color?, List<String>> {
            val read = tree {
                KozmosFormField(label = "Floor", status = status, helperText = "Pick one", error = error) {
                    KozmosInput(value = "x", onValueChange = {})
                }
            }
            val color = read.unmerged.single { it.texts == listOf("Floor") }.textLayout?.layoutInput?.style?.color
            return color to read.texts()
        }
        val (rest, _) = label()
        val (flagged, texts) = label(error = true)
        val (byStatus, _) = label(status = KozmosInputStatus.Error)
        assertTrue("no label colour read", rest != null && rest != Color.Unspecified)
        assertEquals("the label in error by the flag", byStatus, flagged)
        assertTrue("the label in error is drawn as at rest: $flagged", flagged != rest)
        assertTrue(texts.toString(), texts.contains("Pick one"))
    }

    /** Held visible by the caller, the password is shown, its words drawn and heard; held hidden, its dots. */
    @Test fun aPasswordHeldVisibleIsShown() {
        val shown = tree { KozmosPasswordInput(value = "secret", onValueChange = {}, visible = true) }.field()
        assertEquals("secret", shown.editableText)
        assertFalse("a shown password is still a password's field", shown.password)
        val hidden = tree { KozmosPasswordInput(value = "secret", onValueChange = {}, visible = false) }.field()
        assertEquals("\u2022".repeat(6), hidden.editableText)
        assertTrue(hidden.password)
    }
}
