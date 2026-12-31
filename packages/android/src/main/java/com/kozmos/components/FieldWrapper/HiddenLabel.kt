package com.kozmos.components.fieldwrapper

import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue

/**
 * The label a [KozmosFieldWrapper] does not draw, for the control in it
 * (GAP-493), as React's hidden `<label htmlFor>` still names its input. A part
 * that names itself by its label takes it as its name ([kozmosFieldName]). One
 * that cannot, KozmosInput and a control of the app's own, leaves it [taken]
 * by nobody, and the wrapper says it right before the control, where a drawn
 * label is read.
 */
internal class KozmosHiddenLabel(val text: String) {
    private var takers by mutableIntStateOf(0)
    val taken: Boolean get() = takers > 0

    fun take() { takers++ }
    fun leave() { takers-- }
}

/** Null where the label is drawn, and in a group, which has the name. */
internal val LocalKozmosHiddenLabel = compositionLocalOf<KozmosHiddenLabel?> { null }

/** What names a field: its own [label], or where it says nothing the hidden label of the wrapper it is in. */
@Composable
internal fun kozmosFieldName(label: String?): String? {
    val own = label?.takeIf { it.isNotBlank() }
    val hidden = LocalKozmosHiddenLabel.current.takeIf { own == null }
    DisposableEffect(hidden) {
        hidden?.take()
        onDispose { hidden?.leave() }
    }
    return own ?: hidden?.text
}
