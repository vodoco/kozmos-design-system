package com.kozmos.components.surface

import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.graphics.Color
import com.kozmos.tokens.KozmosThemeTokens

/**
 * The ink Kozmos draws text and glyphs in.
 *
 * Decision 284 (the owner's ruling of 20 Dec 2026): text ink is
 * foreground/0 on every platform, #000000 in light and #ffffff in dark, as
 * React's `text-foreground` and Text's default (`.kozmos-text-default`) draw
 * it. Compose's parts drew their words and glyphs in foreground/100
 * (#17191c, #e8e6e3), or in Material's `onSurface`, which Kozmos mapped to
 * it; KozmosText took the content colour around it, Compose's black outside
 * a Surface, in dark too. Every part's default ink now reads
 * [KozmosInk.Default], and the theme maps `onSurface` and `onBackground` to
 * it, so Material's own defaults inside Kozmos draw it as well.
 * `pnpm native:ink:check` fails on foreground/100 or foreground/0 named
 * anywhere else in the sources, but where `scripts/native-ink.json` says why.
 *
 * Read through [KozmosThemeTokens], so it follows the theme the composition
 * is in, a provider's dark island included. Muted, tone, on-colour and
 * disabled inks are their own roles, as React's are.
 */
object KozmosInk {
    /** The default ink: foreground/0, black in light and white in dark. */
    val Default: Color
        @Composable @ReadOnlyComposable get() = KozmosThemeTokens.primitivesColorsForeground0
}
