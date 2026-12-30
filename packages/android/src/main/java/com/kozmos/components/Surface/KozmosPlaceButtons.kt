package com.kozmos.components.surface

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf

/**
 * Whether a button is one of a place's own: the header's three and the strip's
 * on a place's card, a quick card's, a result's and the gallery's arrows. The
 * closes of a route's setup, of a wayfinding card and of the assistant, and a
 * route preview's Back, are drawn as they are (decision 319).
 *
 * There a neutral outline is black words and icons in the subtle edge, so Go
 * is the one coloured button (decision 303), and one that cannot be used is
 * grey on grey in the same edge (decision 301). KozmosButton reads it; a
 * product's neutral button anywhere else keeps its own grey, and one that asks
 * for a colour here keeps the colour.
 */
internal val LocalKozmosPlaceButtons = compositionLocalOf { false }

@Composable
internal fun KozmosPlaceButtons(content: @Composable () -> Unit) =
    CompositionLocalProvider(LocalKozmosPlaceButtons provides true, content = content)
