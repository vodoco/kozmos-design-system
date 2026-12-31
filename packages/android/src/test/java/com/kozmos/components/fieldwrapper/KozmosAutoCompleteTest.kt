package com.kozmos.components.fieldwrapper

import android.app.assist.AssistStructure
import android.util.SparseArray
import android.view.View
import android.view.ViewStructure
import android.view.autofill.AutofillValue
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.autofill.Autofill
import androidx.compose.ui.autofill.AutofillNode
import androidx.compose.ui.autofill.AutofillType
import androidx.compose.ui.platform.LocalAutofill
import com.kozmos.components.input.KozmosAutoComplete
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.input.type
import com.kozmos.components.live
import com.kozmos.components.otpinput.KozmosOTPInput
import com.kozmos.components.passwordinput.KozmosPasswordInput
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-474: a field says what it holds, as React's `autoComplete` does, and
 * the phone offers what it has saved. Read as the system reads it, from what
 * the view gives an autofill service, and filled as the system fills it.
 */
@OptIn(ExperimentalComposeUiApi::class)
class KozmosAutoCompleteTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private class Fields {
        var words by mutableStateOf("")
        var takes by mutableStateOf(true)
        var readOnly by mutableStateOf(false)
    }

    private val fields: List<Pair<String, @Composable (Fields, KozmosAutoComplete?) -> Unit>> = listOf(
        "Input" to { f, what -> KozmosInput(f.words, { f.words = it }, enabled = f.takes, readOnly = f.readOnly, maxLength = 8, autoComplete = what) },
        "PasswordInput" to { f, what -> KozmosPasswordInput(f.words, { f.words = it }, enabled = f.takes, readOnly = f.readOnly, maxLength = 8, autoComplete = what) },
        "Search" to { f, what -> KozmosSearch(f.words, { f.words = it }, enabled = f.takes, readOnly = f.readOnly, maxLength = 8, autoComplete = what) },
        "SearchBar" to { f, what -> KozmosSearchBar(f.words, { f.words = it }, enabled = f.takes, readOnly = f.readOnly, maxLength = 8, autoComplete = what) },
        "SearchBar, with a button" to { f, what ->
            KozmosSearchBar(f.words, { f.words = it }, enabled = f.takes, readOnly = f.readOnly, maxLength = 8, autoComplete = what) {}
        }
    )

    /** What an autofill service is given of [view]: each field's hints, by the id it is filled by. */
    private fun offered(view: View): List<Pair<Int, List<String>>> {
        val root = AssistStructure.ViewNode::class.java.getDeclaredConstructor().apply { isAccessible = true }.newInstance()
        val builder = Class.forName("android.app.assist.AssistStructure\$ViewNodeBuilder").declaredConstructors.single { it.parameterCount == 3 }
            .apply { isAccessible = true }.newInstance(AssistStructure(), root, false) as ViewStructure
        builder.setAutofillId(view.autofillId)
        view.onProvideAutofillVirtualStructure(builder, 0)
        return List(root.childCount) { root.getChildAt(it) }.map { node ->
            assertTrue("it has a size, for the offer to be put by", node.width > 0 && node.height > 0)
            node.autofillId!!.javaClass.getMethod("getVirtualChildIntId").invoke(node.autofillId) as Int to node.autofillHints!!.toList()
        }
    }

    private fun View.fill(vararg what: Pair<Int, String>) =
        autofill(SparseArray<AutofillValue>().apply { what.forEach { (id, text) -> put(id, AutofillValue.forText(text)) } })

    @Test fun aFieldSaysWhatItHoldsAndTakesWhatIsFilled() {
        for ((name, field) in fields) {
            val held = Fields()
            paparazzi.live(content = { KozmosMaterialTheme { field(held, KozmosAutoComplete.Email) } }) {
                frames(2)
                val (id, hints) = offered(view).single()
                assertEquals(name, listOf(View.AUTOFILL_HINT_EMAIL_ADDRESS), hints)
                held.words = "a"
                frames(2)
                view.fill(id to "a@b.example")
                frames(2)
                assertEquals("$name: in place of what it held, as long as it may be", "a@b.exam", held.words)

                held.readOnly = true
                frames(2)
                assertEquals("$name, read only", emptyList<Any>(), offered(view))
                held.readOnly = false
                held.takes = false
                frames(2)
                assertEquals("$name, disabled", emptyList<Any>(), offered(view))
                held.takes = true
                frames(2)
                assertEquals("$name, back", listOf(hints), offered(view).map { it.second })
            }
        }
    }

    @Test fun aFieldThatSaysNothingIsOfferedNothing() {
        for ((name, field) in fields) {
            paparazzi.live(content = { KozmosMaterialTheme { field(Fields(), null) } }) {
                frames(2)
                assertEquals(name, emptyList<Any>(), offered(view))
            }
        }
    }

    @Test fun aNameAndItsPasswordAreFilledTogether() {
        val (user, password) = Fields() to Fields()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Column {
                    KozmosInput(user.words, { user.words = it }, autoComplete = KozmosAutoComplete.Username)
                    KozmosPasswordInput(password.words, { password.words = it }, autoComplete = KozmosAutoComplete.CurrentPassword)
                }
            }
        }) {
            frames(2)
            val given = offered(view)
            assertEquals(setOf(listOf(View.AUTOFILL_HINT_USERNAME), listOf(View.AUTOFILL_HINT_PASSWORD)), given.map { it.second }.toSet())
            view.fill(*given.map { (id, hints) -> id to if (hints.single() == View.AUTOFILL_HINT_USERNAME) "ada" else "s3cret" }.toTypedArray())
            frames(2)
            assertEquals("ada" to "s3cret", user.words to password.words)
        }
    }

    /** The offer comes up as the field is focused, where the field is, and goes as it is left. */
    @Test fun theOfferIsAskedForAsTheFieldIsFocused() {
        for ((name, field) in fields) {
            val asked = mutableListOf<Pair<AutofillNode, Boolean>>()
            val phone = object : Autofill {
                override fun requestAutofillForNode(autofillNode: AutofillNode) { asked += autofillNode to true }
                override fun cancelAutofillForNode(autofillNode: AutofillNode) { asked += autofillNode to false }
            }
            paparazzi.live(content = {
                CompositionLocalProvider(LocalAutofill provides phone) {
                    KozmosMaterialTheme { Column { field(Fields(), KozmosAutoComplete.OneTimeCode); KozmosInput("", {}, label = "Next") } }
                }
            }) {
                frames(2)
                assertTrue("$name: not until it is", asked.none { it.second })
                val texts = read().merged.filter { it.setText != null }
                texts.first().requestFocus!!.invoke()
                frames(2)
                val (node, on) = asked.last()
                assertTrue(name, on)
                assertEquals(name, listOf(AutofillType.SmsOtpCode), node.autofillTypes)
                assertTrue("$name: where it is, ${node.boundingBox}", node.boundingBox!!.width > 0)
                texts.last().requestFocus!!.invoke()
                frames(2)
                assertEquals("$name, left", node to false, asked.last())
            }
        }
    }

    /** GAP-632: a code sent to the phone is offered, as on the web and the iPhone, and fills every box. */
    @Test fun aCodesFieldIsOfferedTheCodeOfAMessage() {
        val held = Fields()
        paparazzi.live(content = { KozmosMaterialTheme { KozmosOTPInput(held.words, { held.words = it }, enabled = held.takes, readOnly = held.readOnly) } }) {
            frames(2)
            val (id, hints) = offered(view).single()
            assertEquals(listOf("smsOTPCode"), hints)
            held.words = "12"
            frames(2)
            view.fill(id to "Kozmos: 483-920")
            frames(2)
            assertEquals("in place of what it held, its digits", "483920", held.words)
            view.fill(id to "none")
            frames(2)
            assertEquals("no digit in it changes nothing", "483920", held.words)
            held.readOnly = true
            frames(2)
            assertEquals("read only", emptyList<Any>(), offered(view))
            held.readOnly = false
            held.takes = false
            frames(2)
            assertEquals("disabled", emptyList<Any>(), offered(view))
        }
    }

    @Test fun eachEntryIsOneKindOfItsOwn() {
        assertEquals(KozmosAutoComplete.entries.size, KozmosAutoComplete.entries.map { it.type }.toSet().size)
    }
}
