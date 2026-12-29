package com.kozmos.components.surface

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color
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

    /** Its line. A field keeps its own: kozmosFieldLook, beside FieldWrapper. */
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
