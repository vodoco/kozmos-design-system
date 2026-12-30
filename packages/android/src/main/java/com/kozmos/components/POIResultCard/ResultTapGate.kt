package com.kozmos.components.poiresultcard

import android.os.SystemClock
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.changedToUpIgnoreConsumed
import androidx.compose.ui.input.pointer.pointerInput

/**
 * Tells a result's second tap from its first (decision 72, GAP-143), for a
 * card given `onOpen`. The first tap selects at once: no waiting to see
 * whether a second follows, as a double-tap detector would. A second tap on
 * the same result within the platform's double-tap time opens it, once, and
 * is not a second selection; taps that keep coming that quickly after it do
 * nothing, as the web ignores a third click. A tap after a pause, or on
 * another result, selects again.
 *
 * A tap is timed by its touch, [touchedAt], which [timesTaps] reads: an app
 * that is busy handles the second tap late, and timed then it was a new one
 * (GAP-569). A press with no touch, a keyboard's or TalkBack's, is timed by
 * [now], in milliseconds: the uptime touches are timed by too, and a test's
 * own clock.
 */
internal class KozmosResultTapGate(private val now: () -> Long = { SystemClock.uptimeMillis() }) {
    enum class Tap { Select, Open, Ignore }

    /** When the finger whose tap is being handled was lifted, or null. */
    var touchedAt: Long? = null

    private var lastKey: String? = null
    private var lastAt = 0L
    private var opened = false

    /** What a tap on the result [key] does, [timeoutMillis] being the double-tap time. */
    fun tap(key: String, timeoutMillis: Long): Tap {
        val time = touchedAt ?: now()
        val quick = key == lastKey && time - lastAt < timeoutMillis
        val tap = when {
            !quick -> Tap.Select
            opened -> Tap.Ignore
            else -> Tap.Open
        }
        lastKey = key
        lastAt = time
        opened = tap != Tap.Select
        return tap
    }
}

/**
 * Tells [gate] when each touch on this target was lifted, while its click
 * handles it, and takes nothing from the touch. For the target [gate] times.
 */
internal fun Modifier.timesTaps(gate: KozmosResultTapGate): Modifier = pointerInput(gate) {
    awaitPointerEventScope {
        while (true) {
            // Before the click, which a target runs on the pass after this one.
            val lifted = awaitPointerEvent(PointerEventPass.Initial).changes.firstOrNull { it.changedToUpIgnoreConsumed() } ?: continue
            gate.touchedAt = lifted.uptimeMillis
            // After it, or after a scroll that took the touch: no later press is timed by this one.
            awaitPointerEvent(PointerEventPass.Final)
            gate.touchedAt = null
        }
    }
}
