package com.kozmos.components.descriptionlist

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-646: what an app puts in an item's value keeps its own colour, and the item's action is on the middle of any value. */
class KozmosDescriptionListValueTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun run(fontScale: Float = 1f, dark: Boolean = false, content: @Composable () -> Unit, script: suspend LiveSemantics.() -> Unit) = paparazzi.live(content = {
        CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, fontScale), LocalKozmosUseDarkTokens provides dark) {
            KozmosMaterialTheme { Column { Box(Modifier.width(280.dp)) { Column { content() } } } }
        }
    }, script = script)

    @Test fun aButtonInAValueKeepsItsOwnColour() {
        for (dark in listOf(false, true)) for (variant in listOf(KozmosButtonVariant.Ghost, KozmosButtonVariant.Link, KozmosButtonVariant.Outline)) {
            var icon = Color.Unspecified
            run(dark = dark, content = {
                KozmosButton(onClick = {}, variant = variant) { Text("Alone") }
                KozmosDescriptionListItem("Owner") { KozmosButton(onClick = {}, variant = variant) { Text("In a value") } }
                KozmosDescriptionListItem("Name") { Text("Words"); icon = LocalContentColor.current }
            }) {
                fun colour(words: String) = read().unmerged.single { it.texts == listOf(words) && it.textLayout != null }.textLayout!!.layoutInput.style.color
                assertEquals("$variant, dark $dark", colour("Alone"), colour("In a value"))
                assertTrue("$variant, dark $dark: not the value's ink", colour("In a value") != colour("Words"))
                assertEquals("dark $dark: an icon beside a value's words has their ink", colour("Words"), icon)
            }
        }
    }

    private val notes = "Leased until March. The north wall is glazed and takes no fixings. Deliveries come before nine."

    @Test fun theActionIsOnTheMiddleOfEveryValue() {
        val values = listOf<Pair<String, @Composable () -> Unit>>(
            "one line" to { Text("Gate A12") },
            "a long value" to { Text(notes) },
            "a tag's height" to { Box(Modifier.size(40.dp, 24.dp).testTag("tag")) },
            "a button" to { KozmosButton(onClick = {}, variant = KozmosButtonVariant.Ghost) { Text("Ask") } },
            "three parts" to { Text("Monday to Friday"); Text("Saturday"); Text("Sunday") }
        )
        for (fontScale in listOf(1f, 2f)) for ((what, value) in values) run(fontScale, content = {
            Box(Modifier.testTag("item")) { KozmosDescriptionListItem("Label", action = { Box(Modifier.size(44.dp).semantics { contentDescription = "Copy" }) }, value = value) }
        }) {
            val tree = read().unmerged
            val item = tree.single { it.tag == "item" }.frame
            val label = tree.single { it.texts == listOf("Label") }.frame
            assertEquals("$what, text $fontScale", (label.bottom + 4 * 3f + item.bottom) / 2, tree.single { it.description == "Copy" }.frame.center.y, 1.5f)
        }
    }

    /** A line's action is where it was: on the line, 10 from the item's foot, which is no taller for it. */
    @Test fun aValueOfOneLineIsAsItWas() {
        for (fontScale in listOf(0.85f, 1f)) run(fontScale, content = {
            Box(Modifier.testTag("with")) { KozmosDescriptionListItem("Name", "Gate A12", action = { Box(Modifier.size(44.dp).semantics { contentDescription = "Copy" }) }) }
            Box(Modifier.testTag("without")) { KozmosDescriptionListItem("Name", "Gate A12") }
            Box(Modifier.testTag("empty")) { KozmosDescriptionListItem("Name") { } }
            Box(Modifier.testTag("icon")) { KozmosDescriptionListItem("Name") { Icon(com.kozmos.components.icon.KozmosPointrIcons.Check, null, Modifier.size(16.dp)) } }
        }) {
            val tree = read().unmerged
            fun box(tag: String) = tree.single { it.tag == tag }.frame
            assertEquals("text $fontScale: no taller", box("without").height, box("with").height, 0.5f)
            if (fontScale == 1f) {
                assertEquals("its label, 4 and its line", 40f, box("with").height / 3f, 0.5f)
                assertEquals("10 from the foot", 10f, (box("with").bottom - tree.single { it.description == "Copy" }.frame.center.y) / 3f, 0.2f)
                val label = box("empty").height / 3f
                assertEquals("a value of 16", label + 4f + 16f, box("icon").height / 3f, 0.5f)
            }
        }
    }
}
