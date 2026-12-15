package com.kozmos.components.tourstep

import android.content.Context
import android.view.accessibility.AccessibilityManager
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.unit.dp
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.backdrop.LocalKozmosCutoutDrawn
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import java.lang.reflect.Proxy
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Where input focus goes as steps open and change, read through the real
 * paths: the product's own content leaving with its step, a field's focus in
 * touch mode, the system's AccessibilityManager and its animator scale.
 */
class KozmosTourStepFocusAndMotionTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @OptIn(ExperimentalComposeUiApi::class)
    private val touch = object : InputModeManager {
        override val inputMode = InputMode.Touch
        override fun requestInputMode(inputMode: InputMode) = false
    }

    // region focus leaving with its step

    @Test fun aFocusedButtonInTheProductsContentRemovedWithItsStepIsNotOutside() {
        // From a keyboard: the step's own content has a button that moves the
        // tour on, and the next step has no such button. Focus is cleared
        // with it, not moved outside the card.
        var step by mutableStateOf(1)
        var outside = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                    val layers = rememberKozmosTourTarget()
                    Box(Modifier.fillMaxSize()) {
                        Column(Modifier.padding(24.dp)) {
                            KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(layers)) { Text("Layers") }
                        }
                        KozmosTourStep(
                            title = "Map layers", target = layers, step = step, stepCount = 3,
                            onNext = { step++ }, onInteractOutside = { outside++ },
                            content = if (step == 1) ({ KozmosButton(onClick = { step++ }) { Text("Try it") } }) else null
                        )
                    }
                }
            }
        }) {
            frames(4)
            read().saying("Try it").requestFocus!!.invoke()
            frames(2)
            assertTrue(read().saying("Try it").focused == true)
            read().saying("Try it").click!!.invoke()
            frames(6)
            assertEquals("the step moved on", 2, step)
            assertEquals("the content's button went with its step: focus did not move outside the card", 0, outside)
        }
    }

    // endregion

    // region touch mode

    @Test fun inTouchModeWithoutTalkBackAFieldKeepsFocusAsAStepOpensAndMovesOn() {
        // A finger's user typing in a field: a step opening, or moving on,
        // takes neither the field's focus nor its soft keyboard. TalkBack is
        // off as the system says it, through the real AccessibilityManager.
        var open by mutableStateOf(false)
        var step by mutableStateOf(1)
        paparazzi.live(content = {
            CompositionLocalProvider(LocalInputModeManager provides touch) {
                KozmosMaterialTheme {
                    val layers = rememberKozmosTourTarget()
                    var text by remember { mutableStateOf("") }
                    Box(Modifier.fillMaxSize()) {
                        Column(Modifier.padding(24.dp)) {
                            KozmosInput(value = text, onValueChange = { text = it }, placeholder = "Search the map")
                            KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(layers)) { Text("Layers") }
                        }
                        KozmosTourStep(
                            title = "Map layers", open = open, target = layers, step = step, stepCount = 3,
                            onNext = { step++ }, onClose = {}
                        )
                    }
                }
            }
        }) {
            frames(2)
            read().merged.single { it.setText != null }.requestFocus!!.invoke()
            frames(2)
            assertTrue("the field has focus", read().merged.single { it.setText != null }.focused == true)
            open = true
            frames(6)
            assertTrue("the field keeps focus as the step opens", read().merged.single { it.setText != null }.focused == true)
            assertFalse(read().unmerged.single { it.paneTitle == "Map layers" }.focused == true)
            step = 2
            frames(6)
            assertTrue("and as it moves on", read().merged.single { it.setText != null }.focused == true)
        }
    }

    /**
     * Turns touch exploration on in the AccessibilityManager [context]
     * serves, as TalkBack does, until [off] is called. Layoutlib's manager is
     * the framework's, with no system service bound: it says touch
     * exploration is off while it has none, so it is given a stand-in that
     * answers nothing, and the flag the system would set.
     */
    private class TalkBack(context: Context) {
        private val manager = context.getSystemService(Context.ACCESSIBILITY_SERVICE) as AccessibilityManager
        private val service = AccessibilityManager::class.java.getDeclaredField("mService").apply { isAccessible = true }
        private val exploring = AccessibilityManager::class.java.getDeclaredField("mIsTouchExplorationEnabled").apply { isAccessible = true }
        private val wasService: Any? = service.get(manager)
        private val wasExploring = exploring.getBoolean(manager)

        init {
            val binder = Class.forName("android.view.accessibility.IAccessibilityManager")
            service.set(
                manager,
                Proxy.newProxyInstance(binder.classLoader, arrayOf(binder)) { _, method, _ ->
                    when (method.returnType) {
                        java.lang.Boolean.TYPE -> false
                        java.lang.Integer.TYPE -> 0
                        java.lang.Long.TYPE -> 0L
                        else -> null
                    }
                }
            )
            exploring.setBoolean(manager, true)
            check(manager.isTouchExplorationEnabled) { "the manager still says touch exploration is off" }
        }

        fun off() {
            service.set(manager, wasService)
            exploring.setBoolean(manager, wasExploring)
        }
    }

    @Test fun withTalkBackOnInTheSystemFocusGoesIntoTheCardInTouchModeAndBackAsItCloses() {
        // No LocalKozmosTouchExploration: the step reads the system's
        // AccessibilityManager, as it does on a phone.
        var open by mutableStateOf(true)
        var talkBack: TalkBack? = null
        try {
            paparazzi.live(content = {
                val context = LocalContext.current
                remember { TalkBack(context).also { talkBack = it } }
                CompositionLocalProvider(LocalInputModeManager provides touch, LocalIndication provides UnpaintedIndication) {
                    KozmosMaterialTheme {
                        val layers = rememberKozmosTourTarget()
                        Box(Modifier.fillMaxSize()) {
                            Column(Modifier.padding(24.dp)) {
                                KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(layers)) { Text("Layers") }
                            }
                            KozmosTourStep(title = "Map layers", open = open, target = layers, step = 2, stepCount = 5, onNext = {}, onClose = {})
                        }
                    }
                }
            }) {
                frames(4)
                assertTrue("focus is in the card as the step opens", read().unmerged.single { it.paneTitle == "Map layers" }.focused == true)
                open = false
                frames(4)
                assertTrue("the target has it back as the step closes", read().saying("Layers").focused == true)
            }
        } finally {
            talkBack?.off()
        }
    }

    // endregion

    // region the system's animator scale

    /** Where the cut-out's middle is drawn at each frame after the step moves from Layers to Search, and where the two are. */
    private fun glide(scale: Float, count: Int): Triple<List<Float>, Float, Float> {
        val perFrame = mutableListOf<Float>()
        var drawn = 0f
        var search by mutableStateOf(false)
        var from = 0f
        var to = 0f
        paparazzi.live(content = {
            CompositionLocalProvider(
                LocalKozmosAnimatorScale provides scale,
                LocalKozmosCutoutDrawn provides { hole -> hole?.let { drawn = it.rect.center.x } }
            ) {
                KozmosMaterialTheme {
                    val layers = rememberKozmosTourTarget()
                    val find = rememberKozmosTourTarget()
                    Box(Modifier.fillMaxSize()) {
                        Row(Modifier.fillMaxWidth().padding(24.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                            KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(layers)) { Text("Layers") }
                            KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(find)) { Text("Search") }
                        }
                        KozmosTourStep(title = "Map tools", target = if (search) find else layers, onClose = {})
                    }
                }
            }
        }) {
            frames(4)
            from = read().saying("Layers").frame.center.x
            to = read().saying("Search").frame.center.x
            search = true
            repeat(count) {
                frames(1)
                perFrame += drawn
            }
        }
        return Triple(perFrame, from, to)
    }

    @Test fun theCutoutsGlideFollowsTheSystemsAnimatorDurationScale() {
        // Developer options' animator duration scale at 2: the standard
        // 280 ms glide takes 560, as the card's arrival does, which Compose
        // scales. At 30 frames a second, about 17 frames, not 9.
        val (middles, from, to) = glide(scale = 2f, count = 30)
        val started = middles.indexOfFirst { it > from + 2f }
        val arrived = middles.indexOfFirst { kotlin.math.abs(it - to) < 1f }
        assertTrue("the cut-out did not move: $middles", started >= 0)
        assertTrue("and it does arrive: $middles", arrived >= 0)
        assertTrue("at twice the scale it took ${arrived - started} frames: $middles", arrived - started >= 14)
    }

    // endregion
}
