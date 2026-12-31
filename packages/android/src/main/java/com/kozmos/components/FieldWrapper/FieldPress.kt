package com.kozmos.components.fieldwrapper

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.semantics

/**
 * A press on the text field this is on, which is still the field's: it takes
 * the focus and moves the caret. [onPress] is told as the finger lifts, and
 * whether the field had the focus as it came down; a press that turns into a
 * scroll is none. TalkBack's, which is an action and touches nothing, is one
 * too, and gives the field, [focus], the focus and its keyboard.
 */
@Composable
internal fun Modifier.kozmosFieldPress(focus: FocusRequester, onPress: (hadFocus: Boolean) -> Unit): Modifier {
    val latest by rememberUpdatedState(onPress)
    val keyboard = LocalSoftwareKeyboardController.current
    var focused by remember { mutableStateOf(false) }
    return this
        .onFocusChanged { focused = it.isFocused }
        .semantics {
            onClick {
                val hadFocus = focused
                focus.requestFocus()
                keyboard?.show()
                latest(hadFocus)
                true
            }
        }
        .pointerInput(Unit) {
            awaitEachGesture {
                // Ahead of the field, which consumes the press, and takes the focus with it.
                awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                val hadFocus = focused
                if (waitForUpOrCancellation(PointerEventPass.Initial) != null) latest(hadFocus)
            }
        }
}
