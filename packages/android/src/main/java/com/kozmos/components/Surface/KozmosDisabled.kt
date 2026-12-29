package com.kozmos.components.surface

import androidx.compose.foundation.border
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.unit.dp
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.input.fieldEdge
import com.kozmos.tokens.KozmosThemeTokens

/**
 * What cannot be used is drawn in one grey and never faded (decision 301):
 * the disabled fill, the disabled foreground for its words and icons, and the
 * subtle edge. A fade drew the same part differently on every ground, and left
 * what was blue blue.
 *
 * This is the one place that says it: a chip, a tile, a pin, a check box, a
 * slider, a tree's row and every field read it. `KozmosControlTableTest`
 * holds each to `scripts/component-looks/controls.json`, the web's and the
 * iPhone's table too.
 */
internal object KozmosDisabled {
    /** Under a field, and under anything chosen, checked or pressed. What is not chosen has no fill. */
    val Fill: Color
        @Composable @ReadOnlyComposable get() = KozmosThemeTokens.semanticsDisabledFill

    /** Its words, its icons and its marks. */
    val Ink: Color
        @Composable @ReadOnlyComposable get() = KozmosThemeTokens.semanticsDisabledForeground

    /** Its line. A field keeps its own: [KozmosFieldLook]. */
    val Edge: Color
        @Composable @ReadOnlyComposable get() = KozmosThemeTokens.semanticsBorderSubtle

    /**
     * What already rests in the disabled foreground's grey, a tab, a rail's
     * item, and a radio's dot, which is small: one step darker or lighter, so
     * it can be told from its neighbours.
     */
    val QuietInk: Color
        @Composable @ReadOnlyComposable get() = KozmosThemeTokens.primitivesColorsForeground500

    /** What is chosen on a ground that is the disabled fill already: a switch turned on, a segment, a slider's range. */
    val FillOnFill: Color
        @Composable @ReadOnlyComposable get() = KozmosThemeTokens.primitivesColorsBackground200

    /** How much of a logo or a photo is drawn in a disabled part: a picture has no grey of ours. */
    fun pictureAlpha(enabled: Boolean, off: Float = Picture): Float = if (enabled) 1f else off

    /** A picture in a card, a tile or a pin. */
    const val Picture = 0.5f

    /** SearchBar's clear, while there is nothing for it to do: the bar's own ruling, decision 267. */
    const val Clear = 0.5f

    /** A place's photo in a list of results, where the row is still read. */
    const val ResultPicture = 0.6f
}

/**
 * How much of itself a picture draws in the slot it stands in: [KozmosDisabled.pictureAlpha]
 * in a disabled card's or tile's, where an icon takes the disabled ink. A slot
 * can hold either and cannot tell which, so Kozmos's own picture,
 * KozmosSpriteIcon, reads this; an app's own `Image` keeps its colours.
 */
internal val LocalKozmosPictureAlpha = compositionLocalOf { 1f }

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
