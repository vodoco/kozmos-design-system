package com.kozmos.components.fieldwrapper

import androidx.compose.foundation.border
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.unit.dp
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.input.fieldEdge
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosThemeTokens

/**
 * A field's colours in a state (decisions 301 and 310). Disabled, it is the
 * disabled grey with its own edge; read-only, it has the same grey under its
 * value in full ink, which is there to be read; else it is the page's.
 * [mark] is a chevron, a calendar or a clock: what opens the field, so it is
 * disabled in a field that is read-only too.
 */
internal class KozmosFieldLook(val fill: Color, val edge: Color, val words: Color, val hint: Color, val mark: Color)

@Composable
@ReadOnlyComposable
internal fun kozmosFieldLook(
    enabled: Boolean,
    readOnly: Boolean = false,
    status: KozmosInputStatus = KozmosInputStatus.Default
): KozmosFieldLook {
    val muted = KozmosThemeTokens.primitivesColorsForeground400
    return KozmosFieldLook(
        fill = when {
            !enabled -> KozmosDisabled.Fill
            readOnly -> KozmosThemeTokens.primitivesColorsBackground100
            else -> KozmosThemeTokens.primitivesColorsBackground0
        },
        edge = status.fieldEdge ?: KozmosThemeTokens.semanticsBorderInput,
        words = if (enabled) KozmosInk.Default else KozmosDisabled.Ink,
        hint = if (enabled) muted else KozmosDisabled.Ink,
        mark = if (enabled && !readOnly) muted else KozmosDisabled.Ink
    )
}

/**
 * The line of a field that is typed into with nothing round it, Search's and
 * Textarea's: 1 in the field's edge; focused, 2 in theme 600, or in the edge
 * of a field in error, which it must not cover.
 */
@Composable
internal fun Modifier.kozmosFieldEdge(look: KozmosFieldLook, focused: Boolean, inError: Boolean, shape: Shape): Modifier =
    border(if (focused) 2.dp else 1.dp, if (focused && !inError) KozmosThemeTokens.primitivesColorsTheme600 else look.edge, shape)
