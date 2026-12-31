package com.kozmos.components.bottomsheet

import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.ime
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.SheetState
import androidx.compose.material3.SheetValue
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.MotionDurationScale
import androidx.compose.ui.composed
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import com.kozmos.components.motion.KozmosTransitions
import com.kozmos.components.motion.kozmosMoving
import kotlin.math.roundToInt
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext

/**
 * Keeps a sheet fully open while a keyboard is up (GAP-621).
 *
 * Material 3 1.1.2 puts a sheet taller than half its room at half open each
 * time the room changes, and a keyboard changes it at every frame of its way,
 * so the sheet's foot, and a field in it, was left under the keyboard. From
 * the keyboard's first frame this places the sheet where it is fully open,
 * rising there if it was half open, and has Material's own state follow once
 * the keyboard stands still. The sheet stays there once the keyboard has gone,
 * until it is moved. [held] says so meanwhile, for what else would take it to
 * half open.
 *
 * A keyboard the page left up as the sheet opened is not the sheet's: it
 * counts once something in the sheet is typed in, or once it has been away.
 *
 * It is the sheet's own modifier, as the keyboard is read in its window.
 */
@OptIn(ExperimentalMaterial3Api::class)
internal fun Modifier.heldOverKeyboard(sheet: SheetState, held: MutableState<Boolean>): Modifier = composed {
    val keyboard = WindowInsets.ime
    val density = LocalDensity.current
    var typedIn by remember { mutableStateOf(false) }
    var stoodWithout by remember { mutableStateOf(false) }
    var still by remember { mutableStateOf(false) }
    fun itsKeyboard() = keyboard.getBottom(density) > 0 && (typedIn || stoodWithout || held.value)

    val place = remember { SheetPlace() }
    // How much of the way from half open to fully open it has risen.
    val risen = remember { Animatable(0f) }
    val rises by rememberUpdatedState(kozmosMoving(KozmosTransitions.standard<Float>()))

    LaunchedEffect(sheet) {
        snapshotFlow { keyboard.getBottom(density) == 0 && sheet.currentValue != SheetValue.Hidden }.first { it }
        stoodWithout = true
    }
    LaunchedEffect(sheet) {
        snapshotFlow { keyboard.getBottom(density) }.collectLatest {
            still = false
            val since = withFrameNanos { it }
            while (withFrameNanos { it } - since < StandsStill) Unit
            still = true
        }
    }
    LaunchedEffect(sheet) {
        snapshotFlow { itsKeyboard() }.collectLatest { up ->
            if (up) {
                if (!held.value) risen.snapTo(if (place.wasWhole) 1f else 0f)
                held.value = true
                risen.animateTo(1f, rises)
            } else if (held.value) {
                // Its last frame has still to be laid out, and answered.
                repeat(2) { withFrameNanos { } }
                snapshotFlow { still && sheet.currentValue != SheetValue.PartiallyExpanded }.first { it }
                held.value = false
            }
        }
    }
    // Not while the keyboard moves: a room that changes under a sheet on its way, even for a frame, can
    // leave it so far from its new places that Material takes it for closed. Back too sends a sheet that
    // is fully open to half open, before it closes one.
    fun isSentHalf() = held.value && still && sheet.targetValue != SheetValue.Hidden &&
        (sheet.currentValue == SheetValue.PartiallyExpanded || sheet.targetValue == SheetValue.PartiallyExpanded)
    LaunchedEffect(sheet) {
        snapshotFlow { isSentHalf() }.collectLatest {
            while (isSentHalf()) {
                try {
                    withContext(AtOnce) { sheet.expand() }
                } catch (caught: CancellationException) {
                    // By a finger.
                    ensureActive()
                }
                withFrameNanos { }
            }
        }
    }

    onFocusChanged { typedIn = it.hasFocus }.layout { measurable, room ->
        val panel = measurable.measure(room)
        layout(panel.width, panel.height) {
            val (at, to) = sheet.currentValue to sheet.targetValue
            val whole = (room.maxHeight - panel.height).coerceAtLeast(0)
            val isHalf = at == SheetValue.PartiallyExpanded || at == SheetValue.Hidden && to == SheetValue.PartiallyExpanded
            if (isHalf) place.half = sheet.requireOffset() - whole
            val holds = held.value || itsKeyboard()
            if (!holds) place.wasWhole = at == SheetValue.Expanded
            val rise = if (held.value) risen.value else if (place.wasWhole) 1f else 0f
            val lifted = holds && to != SheetValue.Hidden && (isHalf || rise < 1f)
            panel.place(0, if (lifted) (whole + place.half * (1 - rise) - sheet.requireOffset()).roundToInt() else 0)
        }
    }
}

/** What the sheet's placing remembers from one frame to the next: no state, which would place it again. */
private class SheetPlace {
    /** Whether it was fully open before the keyboard. */
    var wasWhole = false

    /** How far under fully open its half open is. */
    var half = 0f
}

/** In nanoseconds, a tenth of a second. */
private const val StandsStill = 100_000_000L

/** It is there already for the eye, and a finger can take it only once Material has it there too. */
private object AtOnce : MotionDurationScale {
    override val scaleFactor = 0f
}
