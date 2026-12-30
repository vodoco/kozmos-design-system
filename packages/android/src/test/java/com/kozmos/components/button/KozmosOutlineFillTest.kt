package com.kozmos.components.button

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.looks.rolesDrawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * An outline button is filled with the page's own colour, `background/0`, as
 * Figma's and the web's are: on a grey card or a map it is not clear. It was.
 */
class KozmosOutlineFillTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val buttons: List<Pair<String, @Composable () -> Unit>> = buildList {
        for (enabled in listOf(true, false)) for (busy in listOf(false, true)) {
            val state = (if (enabled) "" else "disabled ") + if (busy) "loading " else ""
            for (emotion in listOf(null) + KozmosButtonEmotion.entries) add("${state}Button, $emotion" to {
                KozmosButton({}, variant = KozmosButtonVariant.Outline, emotion = emotion, enabled = enabled, isLoading = busy) { Text("Share") }
            })
            add("${state}IconButton" to {
                KozmosIconButton(KozmosPointrIcons.XClose, {}, contentDescription = "Close", variant = KozmosIconButtonVariant.Outline, enabled = enabled, isLoading = busy)
            })
        }
    }

    @Test fun anOutlineButtonIsFilledWithThePagesOwnColour() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val page = paparazzi.rolesDrawn(frames, dark).getValue("primitives-colors-background-0")
            for ((name, button) in buttons) {
                val drawn = paparazzi.drawPart(frames, dark, zoom = 2f, ground = { KozmosThemeTokens.primitivesColorsBackground200 }, content = button)
                val box = checkNotNull(drawn.extent()) { "$name drew nothing" }
                val fill = drawn.at(box.left + 5f, box.center.y)
                if (!DrawnPixels.matches(fill, page, 1)) wrong += "${if (dark) "dark" else "light"}: $name is ${DrawnPixels.hex(fill)} inside its edge, not ${DrawnPixels.hex(page)}"
            }
        }
        assertEquals("${wrong.size} of ${buttons.size * 2}", "", wrong.joinToString("\n"))
    }
}
