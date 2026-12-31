package com.kozmos.components.fieldwrapper

import androidx.compose.ui.geometry.Offset
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.live
import com.kozmos.components.passwordinput.KozmosPasswordInput
import com.kozmos.components.press
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-639: a read-only password can be read. Its reveal works as an ordinary
 * field's does; a disabled field's does not.
 */
class KozmosPasswordRevealTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun LiveSemantics.shown() = read().merged.mapNotNull { it.editableText }.single()
    private fun LiveSemantics.reveal(name: String) = read().merged.single { it.description == name }

    private fun pressed(enabled: Boolean, readOnly: Boolean, script: suspend LiveSemantics.(before: String) -> Unit) = paparazzi.live(content = {
        KozmosMaterialTheme { KozmosPasswordInput("northgate", {}, label = "Password", enabled = enabled, readOnly = readOnly) }
    }) {
        val before = shown()
        val middle: Offset = reveal("Show password").frame.center
        press(middle, Press.Finger)
        script(before)
    }

    @Test fun aReadOnlyPasswordIsRevealedAndHiddenAgain() {
        for (readOnly in listOf(true, false)) pressed(enabled = true, readOnly = readOnly) { before ->
            assertEquals("read only $readOnly: dots first", "\u2022".repeat(9), before)
            assertEquals("read only $readOnly: then the password", "northgate", shown())
            val hide = reveal("Hide password")
            assertTrue(hide.enabled)
            press(hide.frame.center, Press.Finger)
            assertEquals("\u2022".repeat(9), shown())
        }
    }

    @Test fun aDisabledOnesIsDisabled() {
        for (readOnly in listOf(true, false)) pressed(enabled = false, readOnly = readOnly) { before ->
            assertEquals("read only $readOnly", before, shown())
            assertTrue("said to be disabled", !reveal("Show password").enabled)
        }
    }
}
