package com.kozmos.example

import android.os.Parcelable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.LocalSaveableStateRegistry
import androidx.compose.runtime.saveable.SaveableStateRegistry
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import java.io.Serializable
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** The living example, as an app that copied it. */
class WayfindingExampleTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    /** What Android keeps of a screen it makes anew, and refuses. */
    private fun registry(kept: Map<String, List<Any?>>?) = SaveableStateRegistry(kept) {
        val value = (it as? MutableState<*>)?.value ?: it
        value is Serializable || value is Parcelable
    }

    private fun LiveSemantics.step() = read().merged.filter { it.placed }.flatMap { it.texts + listOfNotNull(it.description) }
        .firstNotNullOfOrNull { Regex("Step \\d of \\d").find(it)?.value }

    /** A phone that is turned has its screen made anew: the visitor is at the same step of the same way. */
    @Test fun aPhoneThatTurnsKeepsTheWay() {
        var registry by mutableStateOf(registry(null))
        var shown by mutableStateOf(true)
        var sideways by mutableStateOf(false)
        paparazzi.live(durationMillis = 9000, content = {
            if (shown) CompositionLocalProvider(LocalSaveableStateRegistry provides registry) {
                KozmosMaterialTheme {
                    Box(Modifier.requiredSize(if (sideways) 720.dp else 360.dp, if (sideways) 360.dp else 720.dp)) {
                        Wayfinding(start = WayfindingState(WayfindingView.Route, from = "coffee", to = "pharmacy"))
                    }
                }
            }
        }) {
            frames(20)
            val first = step()
            assertEquals("Step 1", first?.take(6))
            read().merged.single { it.placed && "Next" in it.texts }.click!!.invoke()
            frames(20)
            val second = step()
            assertEquals("Step 2", second?.take(6))
            val kept = registry.performSave()
            shown = false
            frames(4)
            registry = registry(kept)
            sideways = true
            shown = true
            frames(20)
            assertEquals(second, step())
        }
    }
}
