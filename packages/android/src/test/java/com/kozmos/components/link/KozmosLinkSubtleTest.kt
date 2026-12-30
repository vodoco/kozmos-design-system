package com.kozmos.components.link

import android.os.SystemClock
import android.view.InputDevice
import android.view.MotionEvent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-433: React's Link `variant="subtle"`, muted until a pointer is over it. */
class KozmosLinkSubtleTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun LiveSemantics.colour(): Color = read().unmerged.single { it.textLayout != null }.textLayout!!.layoutInput.style.color

    private suspend fun LiveSemantics.point(at: Offset) {
        val now = SystemClock.uptimeMillis()
        val event = MotionEvent.obtain(
            now, now, MotionEvent.ACTION_HOVER_MOVE, 1,
            arrayOf(MotionEvent.PointerProperties().apply { id = 0; toolType = MotionEvent.TOOL_TYPE_MOUSE }),
            arrayOf(MotionEvent.PointerCoords().apply { x = at.x; y = at.y }), 0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_MOUSE, 0
        )
        view.dispatchGenericMotionEvent(event)
        event.recycle()
        frames(3)
    }

    @Test fun aSubtleLinkIsMutedAndUnderlined() {
        for (dark in listOf(false, true)) for (external in listOf(false, true)) {
            var muted = 0
            var theme = 0
            val drawn = paparazzi.drawPart(frames, dark) {
                muted = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
                theme = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                KozmosLink("Privacy policy", {}, external = external, variant = KozmosLinkVariant.Subtle)
            }
            val all = drawn.extent()!!
            assertTrue("dark $dark, external $external: not muted", drawn.count(muted, all, 12) > 40)
            assertEquals("dark $dark, external $external: nothing in the theme's colour", 0, drawn.count(theme, all, 12))
            val layout = drawn.tree.unmerged.single { it.textLayout != null }.textLayout!!.layoutInput
            assertTrue("underlined", layout.style.textDecoration == TextDecoration.Underline || layout.text.spanStyles.any { it.item.textDecoration == TextDecoration.Underline })
        }
    }

    @Test fun underAPointerItIsInFullInk() {
        var ink = Color.Unspecified
        var muted = Color.Unspecified
        paparazzi.live(content = {
            KozmosMaterialTheme {
                ink = KozmosThemeTokens.primitivesColorsForeground0
                muted = KozmosThemeTokens.primitivesColorsForeground400
                Box(Modifier.padding(80.dp)) { KozmosLink("Privacy policy", {}, variant = KozmosLinkVariant.Subtle) }
            }
        }) {
            assertEquals(muted, colour())
            point(read().merged.single { it.click != null }.frame.center)
            assertEquals(ink, colour())
            // On its way out, as a pointer goes: Compose 1.6 may take the first
            // move past the edge of a part that was drawn anew for one more inside it.
            for (y in listOf(40f, 20f, 2f)) point(Offset(2f, y))
            assertEquals(muted, colour())
        }
    }

    @Test fun unlessAskedItIsTheThemesAndAPointerChangesNothing() {
        var theme = Color.Unspecified
        var pressed = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                theme = KozmosThemeTokens.primitivesColorsTheme600
                Box(Modifier.padding(80.dp)) { KozmosLink("Privacy policy", { pressed++ }) }
            }
        }) {
            assertEquals(theme, colour())
            point(read().merged.single { it.click != null }.frame.center)
            assertEquals(theme, colour())
            read().merged.single { it.click != null }.click!!()
            assertEquals(1, pressed)
        }
    }
}
