package com.kozmos.components.fieldwrapper

import android.text.InputType
import android.view.inputmethod.EditorInfo
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.live
import com.kozmos.components.numberinput.KozmosNumberInput
import com.kozmos.components.passwordinput.KozmosPasswordInput
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * GAP-473: React's `type`, `inputMode`, `autoCapitalize` and `enterKeyHint`
 * are Compose's `keyboardOptions`, its keyboard type, capitalisation and IME
 * action, and each field hands the caller's to the keyboard. Read from the
 * EditorInfo the focused field gives an IME, as a keyboard reads it.
 */
class KozmosFieldKeyboardTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private data class Keyboard(val inputClass: Int, val variation: Int, val flags: Int, val action: Int)

    private val events = mutableListOf<KozmosAnalyticsEvent>()

    /** What [field] tells the keyboard once it has focus; [then] runs against its connection. */
    private fun keyboard(
        then: (android.view.inputmethod.InputConnection) -> Unit = {},
        field: @Composable () -> Unit
    ): Keyboard {
        var read: Keyboard? = null
        paparazzi.live(durationMillis = 6000, content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalKozmosAnalytics provides { events += it }) { field() }
            }
        }) {
            read().merged.single { it.setText != null }.requestFocus?.invoke()
            frames(4)
            val info = EditorInfo()
            val connection = checkNotNull(view.onCreateInputConnection(info)) { "the field opened no input connection" }
            read = Keyboard(
                inputClass = info.inputType and InputType.TYPE_MASK_CLASS,
                variation = info.inputType and InputType.TYPE_MASK_VARIATION,
                flags = info.inputType and InputType.TYPE_MASK_FLAGS,
                action = info.imeOptions and EditorInfo.IME_MASK_ACTION
            )
            then(connection)
            frames(2)
        }
        return checkNotNull(read)
    }

    private val callers = KeyboardOptions(
        capitalization = KeyboardCapitalization.Words,
        keyboardType = KeyboardType.Email,
        imeAction = ImeAction.Next
    )

    @Test fun theCallersKeyboardReachesEachTextField() {
        val fields: Map<String, @Composable () -> Unit> = mapOf(
            "Input" to { KozmosInput(value = "", onValueChange = {}, keyboardOptions = callers) },
            "Search" to { KozmosSearch(value = "", onValueChange = {}, keyboardOptions = callers) },
            "SearchBar" to { KozmosSearchBar(value = "", onValueChange = {}, keyboardOptions = callers) },
            "Combobox" to { KozmosCombobox("", { _, _ -> }, "", {}, emptyList(), keyboardOptions = callers) }
        )
        val read = fields.mapValues { (_, field) -> keyboard(field = field) }
        val email = Keyboard(
            InputType.TYPE_CLASS_TEXT,
            InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS,
            InputType.TYPE_TEXT_FLAG_CAP_WORDS or InputType.TYPE_TEXT_FLAG_AUTO_CORRECT,
            EditorInfo.IME_ACTION_NEXT
        )
        assertEquals(fields.keys.associateWith { email }, read)
    }

    /** A search's key says search, as a `type="search"` field's does, until the caller asks for another. */
    @Test fun aSearchsKeySearchesByDefault() {
        val search = keyboard { KozmosSearch(value = "", onValueChange = {}) }
        val bar = keyboard { KozmosSearchBar(value = "", onValueChange = {}) }
        assertEquals(EditorInfo.IME_ACTION_SEARCH, search.action)
        assertEquals(EditorInfo.IME_ACTION_SEARCH, bar.action)
        val input = keyboard { KozmosInput(value = "", onValueChange = {}) }
        assertEquals(InputType.TYPE_CLASS_TEXT, input.inputClass)
    }

    /** A caller's keyboard that names no action key keeps the search's: an e-mail keyboard still searches. */
    @Test fun aSearchsKeySearchesUnderACallersKeyboardThatNamesNoKey() {
        val email = KeyboardOptions(keyboardType = KeyboardType.Email)
        val search = keyboard { KozmosSearch(value = "", onValueChange = {}, keyboardOptions = email) }
        val bar = keyboard { KozmosSearchBar(value = "", onValueChange = {}, keyboardOptions = email) }
        for ((name, read) in listOf("Search" to search, "SearchBar" to bar)) {
            assertEquals("$name's key", EditorInfo.IME_ACTION_SEARCH, read.action)
            assertEquals("$name's keyboard", InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS, read.variation)
        }
    }

    /** A password stays a password's keyboard, whatever keyboard is asked for. */
    @Test fun aPasswordKeepsAPasswordsKeyboard() {
        val plain = keyboard { KozmosPasswordInput(value = "", onValueChange = {}) }
        assertEquals(InputType.TYPE_TEXT_VARIATION_PASSWORD, plain.variation)
        val email = keyboard { KozmosPasswordInput(value = "", onValueChange = {}, keyboardOptions = callers) }
        assertEquals(InputType.TYPE_TEXT_VARIATION_PASSWORD, email.variation)
        assertEquals(EditorInfo.IME_ACTION_NEXT, email.action)
        val pin = keyboard {
            KozmosPasswordInput(value = "", onValueChange = {}, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
        }
        assertEquals(InputType.TYPE_CLASS_NUMBER, pin.inputClass)
        assertEquals(InputType.TYPE_NUMBER_VARIATION_PASSWORD, pin.variation)
    }

    /** A number's keyboard by default, React's `type="number"`; a decimal pad, React's `inputMode="decimal"`, asked for. */
    @Test fun aNumbersKeyboardUnlessAnotherIsAskedFor() {
        val plain = keyboard { KozmosNumberInput(value = 1.0, onValueChange = {}) }
        assertEquals(InputType.TYPE_CLASS_NUMBER, plain.inputClass)
        val decimal = keyboard {
            KozmosNumberInput(
                value = 1.0,
                onValueChange = {},
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal, imeAction = ImeAction.Done)
            )
        }
        assertEquals(InputType.TYPE_CLASS_NUMBER, decimal.inputClass)
        assertEquals(InputType.TYPE_NUMBER_FLAG_DECIMAL, decimal.flags and InputType.TYPE_NUMBER_FLAG_DECIMAL)
        assertEquals(EditorInfo.IME_ACTION_DONE, decimal.action)
    }

    /** Whichever key ends a SearchBar's query reports it, as React's Enter does, then runs the caller's. */
    @Test fun aSearchBarsActionKeyReportsTheQueryAndRunsTheCallers() {
        var went = 0
        events.clear()
        keyboard(then = { it.performEditorAction(EditorInfo.IME_ACTION_GO) }) {
            KozmosSearchBar(
                value = "Gate 12",
                onValueChange = {},
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Go),
                keyboardActions = KeyboardActions(onGo = { went += 1 })
            )
        }
        assertEquals(1, went)
        assertEquals(
            listOf("search_initiated" to mapOf("query" to "Gate 12")),
            events.map { it.eventName to it.properties }
        )
    }
}
