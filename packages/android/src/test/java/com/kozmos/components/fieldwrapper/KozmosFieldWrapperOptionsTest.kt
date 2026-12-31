package com.kozmos.components.fieldwrapper

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.drawPart
import com.kozmos.components.heardNodes
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-424: what React's FieldWrapper takes and Compose's did not, an action by
 * the label, a named group, a count and a mixed value, on it and on FormField,
 * the same part by its other name.
 */
class KozmosFieldWrapperOptionsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /**
     * What TalkBack is given to say, in its order: a name, and a state where there is one.
     * Last in a test: a [drawPart] after it starts its work at this one's end, where no later test's frames reach.
     */
    private fun heard(content: @Composable () -> Unit): List<String> =
        paparazzi.heardNodes({ KozmosMaterialTheme { content() } }).mapNotNull { node ->
            node.said?.takeIf { it.isNotEmpty() }?.let { listOfNotNull(it, node.info.stateDescription?.toString()).joinToString(", ") }
        }

    private fun PartDrawing.words(text: String): Rect = boxOf(tree.unmerged.first { it.texts == listOf(text) })

    /** The words are React's `error` as a string, which is an error by itself (GAP-581). */
    @Test fun anErrorsWordsAloneAreAnError() {
        fun reds(errorMessage: String?): List<Int> {
            var red = 0
            val drawn = paparazzi.drawPart(frames, zoom = 1f) {
                red = KozmosThemeTokens.semanticsEmotionDangerText.toArgb()
                KozmosFieldWrapper(label = "Email", helperText = "For the receipt", errorMessage = errorMessage) { Spacer(Modifier.height(44.dp)) }
            }
            return listOf(drawn.count(red, drawn.words("Email"), tolerance = 3), drawn.count(red, drawn.words(errorMessage ?: "For the receipt"), tolerance = 3))
        }
        for (count in reds("Not an address")) assertTrue("the label and the words are red: $count", count > 10)
        assertEquals(listOf(0, 0), reds(null))
    }

    @Test fun aLongLabelKeeps12FromWhatIsAtItsLinesEnd() {
        // Broken at any letter, so its lines are as long as they may be but for one.
        val long = "i".repeat(150)
        val action = paparazzi.drawPart(frames, zoom = 1f) { KozmosFieldWrapper(label = long, labelAction = { Text("Copy") }) { Spacer(Modifier.height(44.dp)) } }
        assertEquals(13.5f, action.words("Copy").left - action.words(long).right, 2f)
        val optional = paparazzi.drawPart(frames, zoom = 1f) { KozmosFieldWrapper(label = long, optionalText = "Optional") { Spacer(Modifier.height(44.dp)) } }
        assertEquals(13.5f, optional.words("Optional").left - optional.words(long).right, 2f)
    }

    /** It had what the words left of the line, which was nothing: here, and over every field that has a label. */
    @Test fun aLongLabelKeepsItsRequiredMark() {
        for (direction in LayoutDirection.values()) {
            var danger = 0
            fun mark(label: String, wrapped: Boolean): Pair<Rect, Rect>? {
                val drawn = paparazzi.drawPart(frames, zoom = 1f) {
                    danger = KozmosThemeTokens.semanticsEmotionDangerText.toArgb()
                    CompositionLocalProvider(LocalLayoutDirection provides direction) {
                        if (wrapped) KozmosFieldWrapper(label = label, required = true) { Spacer(Modifier.height(44.dp)) }
                        else KozmosInput("", {}, label = label, required = true)
                    }
                }
                return drawn.extent { DrawnPixels.matches(it, danger, 40) }?.let { it to drawn.words(label) }
            }
            for (wrapped in listOf(true, false)) {
                // One of these fills its line to less than the mark is wide.
                for (letters in 70..100 step 2) {
                    val (by, _) = checkNotNull(mark("i".repeat(letters), wrapped)) { "$direction, wrapped $wrapped, $letters letters: no mark" }
                    assertTrue("$letters letters, in the field's width: $by", by.left >= -0.5f && by.right <= 328.5f)
                }
                val (after, words) = checkNotNull(mark("The hours this place is open to every one of its visitors, by day", wrapped)) { "no mark" }
                assertTrue("$direction, on the last line: $after of $words", after.top > words.bottom - 20f)
                assertTrue("$direction, after its word: $after", if (direction == LayoutDirection.Ltr) after.left in 40f..250f else after.right in 78f..288f)
            }
        }
    }

    @Test fun anActionStandsAtTheLabelsEndInTheOptionalTextsPlace() {
        for (dark in listOf(false, true)) {
            var grey = 0
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) {
                grey = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
                KozmosFieldWrapper(label = "Hours", optionalText = "Optional", required = true, labelAction = { Text("Copy") }) { Spacer(Modifier.height(44.dp)) }
            }
            val action = drawn.words("Copy")
            assertEquals("at the field's end", 328f, action.right, 0.5f)
            assertEquals("on the label's line", drawn.words("Hours").center.y, action.center.y, 0.5f)
            assertEquals("on a line of 20", 20f, action.height, 0.5f)
            assertTrue("in the optional text's grey, dark $dark", drawn.count(grey, action, tolerance = 3) > 5)
            assertTrue("the optional text gives way to it", drawn.tree.unmerged.none { "Optional" in it.texts })
        }
    }

    /** Out of sight, a label leaves its action where it was, as the web's does. */
    @Test fun anActionStaysWhereTheLabelIsHidden() {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) {
            KozmosFieldWrapper(label = "Hours", hideLabel = true, required = true, labelAction = { Text("Copy") }) { Spacer(Modifier.height(44.dp)) }
        }
        assertEquals(328f, drawn.words("Copy").right, 0.5f)
        assertTrue(drawn.tree.unmerged.none { "Hours" in it.texts || "*" in it.texts })
    }

    @Test fun aGroupIsNamedOnceByItsLabel() {
        val days: @Composable () -> Unit = { Column { KozmosInput("9", {}, label = "From"); KozmosInput("17", {}, label = "To") } }
        val drawn = paparazzi.drawPart(frames, zoom = 1f) { KozmosFieldWrapper(label = "Hours", group = true, content = days) }
        val group = drawn.tree.merged.single { it.description == "Hours" }
        assertTrue("walked together", group.traversalGroup)
        assertEquals("round both fields", 328f, drawn.boxOf(group).width, 0.5f)
        assertTrue("its label is still drawn", checkNotNull(drawn.extent(Rect(0f, 0f, 200f, 20f))).width > 30f)
        assertEquals("not asked, no group", emptyList<Any>(), paparazzi.drawPart(frames) { KozmosFieldWrapper(label = "Hours", content = days) }.tree.merged.filter { it.description == "Hours" })
        for (hidden in listOf(false, true)) {
            assertEquals("hidden $hidden", 1, heard { KozmosFieldWrapper(label = "Hours", group = true, hideLabel = hidden, content = days) }.count { "Hours" in it })
        }
    }

    @Test fun aCountIsAheadOfTheMessageOnItsLineOrAlone() {
        fun lines(content: @Composable () -> Unit) = paparazzi.drawPart(frames, content = content).tree.unmerged.flatMap { it.texts }
        assertEquals(listOf("28/512 · Too short."), lines { KozmosFieldWrapper(count = "28/512", errorMessage = "Too short.") {} })
        assertEquals(listOf("28/512 · Say why."), lines { KozmosFieldWrapper(count = "28/512", helperText = "Say why.") {} })
        assertEquals(listOf("28/512"), lines { KozmosFieldWrapper(count = "28/512") {} })
        assertEquals("said as the message is, not at every key", listOf("28/512"), heard { KozmosFieldWrapper(count = "28/512") {} })
    }

    @Test fun aMixedFieldSaysSoOnceAfterItsControlAndDrawsNothing() {
        val control: @Composable () -> Unit = { KozmosInput("", {}, label = "Name") }
        fun drawn(mixed: Boolean) = paparazzi.drawPart(frames, zoom = 1f) { KozmosFieldWrapper(label = "Season", helperText = "Ask first.", mixed = mixed, content = control) }
        val (plain, mixed) = drawn(false) to drawn(true)
        assertEquals("the message is where it was", plain.words("Ask first."), mixed.words("Ask first."))
        assertEquals("nothing more is drawn", plain.extent(), mixed.extent())
        assertEquals(
            listOf("Season", "Name", "Multiple values", "Ask first."),
            heard { KozmosFieldWrapper(label = "Season", helperText = "Ask first.", mixed = true, content = control) }
        )
        assertEquals("a group says it as its state", listOf("Season, Several"), heard { KozmosFieldWrapper(label = "Season", group = true, mixed = true, mixedLabel = "Several") { Spacer(Modifier.height(44.dp)) } })
        assertTrue("with no words it says none", heard { KozmosFieldWrapper(label = "Season", mixed = true, mixedLabel = "", content = control) }.none { "Multiple" in it })
    }

    /** The control keeps the text typed in it, and the focus is on it, not on the label's action before it. */
    @Test fun theResetIsUnderAFieldThatIsNoLongerMixedAndGivesItTheFocus() {
        var mixed by mutableStateOf(true)
        var resets = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosFieldWrapper(
                    label = "Season", labelAction = { KozmosButton({}, Modifier.testTag("action")) { Text("Copy") } }, helperText = "Ask first.",
                    mixed = mixed, onResetMixed = { resets++; mixed = true }
                ) { KozmosInput(if (mixed) "" else "Winter", { mixed = false }) }
            }
        }) {
            fun field() = read().merged.single { it.setText != null }
            fun reset() = read().merged.singleOrNull { "Reset to multiple values" in it.texts }
            assertNull("none while mixed", reset())
            val id = field().id
            field().setText!!("Winter")
            frames(3)
            val reset = checkNotNull(reset()) { "no reset" }
            assertEquals(Role.Button, reset.role)
            assertEquals("6 under the control", 6f, (reset.frame.top - field().frame.bottom) / 3f, 0.5f)
            assertTrue("over the message", reset.frame.bottom < read().merged.single { "Ask first." in it.texts }.frame.top)
            assertEquals("the control was not made anew", id, field().id)
            reset.click!!()
            frames(3)
            assertEquals(1, resets)
            assertEquals("the control has the focus", true, field().focused)
            assertNull(reset())
        }
    }

    @Test fun aFormFieldTakesThemAll() {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) {
            KozmosFormField(label = "Hours", labelAction = { Text("Copy") }, group = true, count = "2/7", onResetMixed = {}, resetMixedLabel = "Back") {}
        }
        assertEquals(setOf("Copy", "2/7", "Back"), drawn.tree.unmerged.flatMap { it.texts }.toSet())
        assertEquals("Several", paparazzi.drawPart(frames) { KozmosFormField(label = "Hours", group = true, mixed = true, mixedLabel = "Several") {} }.tree.merged.single { it.description == "Hours" }.stateDescription)
    }

    /** Label, description, two controls and message, 6 apart and at their own widths, as the column it was drew them. */
    @Test fun aCallThatAsksForNoneOfThemDrawsAsItDid() {
        val now = paparazzi.drawPart(frames, zoom = 1f) {
            KozmosFieldWrapper(Modifier, "Hours", "As the door says.", "Optional", false, false, KozmosInputStatus.Default, false, "Ask first.", null) {
                Spacer(Modifier.height(44.dp).fillMaxWidth().testTag("one"))
                Spacer(Modifier.height(10.dp).testTag("two"))
            }
        }
        fun tagged(tag: String) = now.boxOf(now.tree.unmerged.single { it.tag == tag })
        assertEquals(
            listOf(0f, 26f, 52f, 102f, 118f),
            listOf(now.words("Hours"), now.words("As the door says."), tagged("one"), tagged("two"), now.words("Ask first.")).map { Math.round(it.top).toFloat() }
        )
        assertEquals(328f, now.words("Optional").right, 0.5f)
        val empty = paparazzi.drawPart(frames, zoom = 1f) { KozmosFieldWrapper(label = "Hours", helperText = "Ask first.") {} }
        assertEquals("a wrapper round nothing leaves no gap for it", 26f, empty.words("Ask first.").top, 0.5f)
        assertEquals("nothing is said twice or anew", listOf("Hours", "Optional", "As the door says.", "Ask first."), heard {
            KozmosFieldWrapper(label = "Hours", description = "As the door says.", optionalText = "Optional", helperText = "Ask first.") {}
        })
    }
}
