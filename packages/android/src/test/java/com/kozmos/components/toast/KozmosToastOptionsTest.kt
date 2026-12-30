package com.kozmos.components.toast

import android.os.SystemClock
import android.view.InputDevice
import android.view.MotionEvent
import android.view.View
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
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
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds

/**
 * GAP-464: a toast laid out in place that closes by itself, how it is
 * announced, what is said of its action, a disabled action and close, and the
 * Toaster's `toastLabel`: React's `duration`, `type`, `altText`, `disabled`
 * and `toastLabel`.
 */
class KozmosToastOptionsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @Before fun emptyTheQueue() = KozmosToastStore.reset()

    private fun themed(content: @Composable () -> Unit): @Composable () -> Unit = {
        KozmosMaterialTheme { Box { Box(Modifier.size(400.dp, 700.dp)) { content() } } }
    }

    private fun LiveSemantics.regions() = read().merged.filter { it.liveRegion != null }

    @Test fun aToastInPlaceClosesOnceItsTimeIsOver() {
        val closed = mutableListOf<String>()
        paparazzi.live(durationMillis = 6000, content = themed {
            Column {
                KozmosToast("Brief", duration = 1.seconds, onDismiss = { closed += "brief" })
                KozmosToast(KozmosToastContent("Content"), onDismiss = { closed += "content" }, duration = 1.seconds)
                KozmosToast("Kept", duration = Duration.INFINITE, onDismiss = { closed += "kept" })
                KozmosToast("As it was", onDismiss = { closed += "as it was" })
            }
        }) {
            frames(15) // half a second
            assertEquals(emptyList<String>(), closed)
            frames(100) // three more
            assertEquals("each once, and none that was given no end", listOf("brief", "content"), closed)
        }
    }

    @Test fun aToastInPlaceHeldDownKeepsItsTime() {
        val closed = mutableListOf<String>()
        paparazzi.live(durationMillis = 7000, content = themed { KozmosToast("Brief", duration = 1.seconds, onDismiss = { closed += "brief" }) }) {
            frames(10)
            view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
            val at = read().merged.single { "Brief" in it.texts }.bounds.center
            touch(MotionEvent.ACTION_DOWN, at)
            frames(60) // two seconds, held
            assertEquals("held", emptyList<String>(), closed)
            touch(MotionEvent.ACTION_UP, at)
            frames(60)
            assertEquals("let go", listOf("brief"), closed)
        }
    }

    @Test fun aToastInPlaceCanWaitItsTurnToBeHeard() {
        paparazzi.live(content = themed {
            Column {
                KozmosToast("Polite", live = KozmosToastLive.Polite)
                KozmosToast(KozmosToastContent("Content"), live = KozmosToastLive.Polite)
                KozmosToast("As it was")
            }
        }) {
            assertEquals(listOf(LiveRegionMode.Polite, LiveRegionMode.Polite, LiveRegionMode.Assertive), regions().map { it.liveRegion })
        }
    }

    @Test fun theActionIsAnnouncedInItsOwnWordsAndKeepsItsName() {
        paparazzi.live(content = themed {
            KozmosToast(
                "Place removed", description = "It is off your list.", actionText = "Undo", onAction = {}, onDismiss = {},
                actionAltText = "Save again from the place's card"
            )
        }) {
            val region = regions().single()
            assertEquals("Place removed, It is off your list., Save again from the place's card", region.description)
            assertEquals(LiveRegionMode.Assertive, region.liveRegion)
            val buttons = read().merged.filter { it.click != null }
            assertEquals("the button's name is its own", listOf("Undo", null), buttons.map { it.texts.firstOrNull() })
            assertEquals("the words are said once", 0, read().merged.count { "Place removed" in it.texts })
            assertTrue("outside the region, so not said with it", buttons.none { region.bounds.contains(it.bounds.center) })
        }
    }

    @Test fun wordsForAnActionThatIsNotDrawnSayNothing() {
        paparazzi.live(content = themed { KozmosToast("Place removed", actionAltText = "Save it again") }) {
            assertEquals("the toast is the region, as it was", null, regions().single().description)
            assertEquals(1, read().merged.count { "Place removed" in it.texts })
        }
    }

    @Test fun aToastersToastsAreSaidWithItsLabelAndTheirActionsWords() {
        paparazzi.live(content = themed { KozmosToaster(toastLabel = "Notification") }) {
            toast("Saved", duration = Duration.INFINITE)
            toast("Removed", tone = KozmosToastTone.Critical, duration = Duration.INFINITE, action = KozmosToastAction("Undo", altText = "Save it again"))
            frames(15)
            assertEquals(
                listOf("Notification, Saved" to LiveRegionMode.Polite, "Notification, Removed, Save it again" to LiveRegionMode.Assertive),
                regions().map { it.description to it.liveRegion }
            )
        }
    }

    @Test fun aToasterWithNoLabelSaysTheWordsAlone() {
        paparazzi.live(content = themed { KozmosToaster() }) {
            toast("Saved", duration = Duration.INFINITE)
            frames(15)
            assertEquals(listOf<String?>(null), regions().map { it.description })
            assertEquals(1, read().merged.count { "Saved" in it.texts })
        }
    }

    @Test fun theActionAndTheCloseCanBeDisabled() {
        val pressed = mutableListOf<String>()
        paparazzi.live(content = themed {
            Column {
                KozmosToast("Off", actionText = "Undo", onAction = { pressed += "undo" }, onDismiss = { pressed += "close" }, closeLabel = "Close", actionEnabled = false, closeEnabled = false)
                KozmosToaster()
            }
        }) {
            toast("Queued", duration = Duration.INFINITE, action = KozmosToastAction("Retry", { pressed += "retry" }, enabled = false))
            frames(15)
            val tree = read()
            val buttons = tree.merged.filter { it.role == Role.Button }
            assertEquals(
                listOf("Undo" to false, "Close" to false, "Retry" to false, "Dismiss notification" to true),
                buttons.map { (it.texts.firstOrNull() ?: it.description) to it.enabled }
            )
        }
    }

    /** The cross is the muted grey of every close, Foreground/400 as Figma's (decision 245), and the disabled grey is the same one. */
    @Test fun theClosesCrossIsEveryClosesGreyDisabledToo() {
        for (dark in listOf(false, true)) {
            var grey = Color.Unspecified
            fun crosses(enabled: Boolean) = paparazzi.drawPart(frames, dark = dark) {
                grey = if (enabled) KozmosThemeTokens.primitivesColorsForeground400 else KozmosThemeTokens.semanticsDisabledForeground
                Box(Modifier.size(150.dp, 100.dp)) { KozmosToast("Off", onDismiss = {}, closeEnabled = enabled) }
            }.let { drawing ->
                val cross = drawing.boxOf(drawing.tree.unmerged.single { it.description == "Dismiss notification" })
                drawing.count(grey.toArgb(), cross, tolerance = 3)
            }
            assertTrue("disabled, dark $dark", crosses(enabled = false) > 6)
            assertTrue("one that can be pressed, dark $dark", crosses(enabled = true) > 6)
        }
    }

    private var downAt = 0L

    private fun LiveSemantics.touch(action: Int, at: Offset) {
        val now = SystemClock.uptimeMillis()
        if (action == MotionEvent.ACTION_DOWN) downAt = now
        val event = MotionEvent.obtain(downAt, now, action, at.x, at.y, 0).apply { source = InputDevice.SOURCE_TOUCHSCREEN }
        view.dispatchTouchEvent(event)
        event.recycle()
    }
}
