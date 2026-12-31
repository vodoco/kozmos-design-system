package com.kozmos.components

import androidx.compose.material3.Text
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.platform.AndroidUiDispatcher
import androidx.compose.ui.platform.ComposeView
import kotlin.coroutines.ContinuationInterceptor
import kotlinx.coroutines.CoroutineDispatcher
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-628: a test that leaves Compose's shared dispatcher waiting takes no frames from what is drawn after it. */
class KozmosComposeDispatcherTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    /** A long film, and then a state it read written outside its frames: what that posts is due at a time the next film never comes to. */
    private fun leaveItWaiting() {
        var clicked by mutableStateOf(0)
        paparazzi.film(ComposeView(paparazzi.context).apply { setContent { Text("$clicked") } }, "long", end = 3000L)
        clicked++
        val shared = AndroidUiDispatcher.Main
        (shared[ContinuationInterceptor] as CoroutineDispatcher).dispatch(shared, Runnable { })
    }

    @Test fun settledSemanticsAreReadAfterAStateWasWrittenOutsideAFrame() {
        leaveItWaiting()
        val settled = paparazzi.readSettledSemantics {
            var words by remember { mutableStateOf("Now") }
            LaunchedEffect(Unit) { withFrameNanos { }; words = "Settled" }
            Text(words)
        }
        assertTrue("${settled.merged.flatMap { it.texts }}", settled.merged.any { "Settled" in it.texts })
    }

    @Test fun aFilmGetsItsFrames() {
        leaveItWaiting()
        var frames = 0
        paparazzi.film(ComposeView(paparazzi.context).apply {
            setContent { LaunchedEffect(Unit) { repeat(5) { withFrameNanos { frames++ } } } }
        }, "frames", end = 1000L)
        assertEquals(5, frames)
    }
}
