package com.kozmos.components.badge

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.counter.KozmosCounterTone
import com.kozmos.components.counter.KozmosCounter
import com.kozmos.components.counter.KozmosCounterDefaultHeight
import com.kozmos.components.counter.KozmosInkedFill
import com.kozmos.components.counter.kozmosCountPill
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle

enum class KozmosBadgeVariant {
    Default, Secondary, Destructive, Outline, Ghost, Link
}

enum class KozmosBadgeSize {
    Default, Sm, Lg, Icon
}

/**
 * A status or a category in a word or two.
 *
 * [icon], React's (GAP-407), is drawn before the words, 16 across in their
 * colour, and is decoration: the words say it. In an [KozmosBadgeSize.Icon]
 * Badge it is drawn in the words' place, and [text] is its name.
 */
@Composable
fun KozmosBadge(
    text: String,
    variant: KozmosBadgeVariant = KozmosBadgeVariant.Default,
    modifier: Modifier = Modifier,
    size: KozmosBadgeSize = KozmosBadgeSize.Default,
    counter: String? = null,
    showCounter: Boolean = false,
    // Last, so a call by position still compiles.
    icon: (@Composable () -> Unit)? = null
) {
    // Destructive is React's recipe (`packages/react/src/recipes/badge.ts`,
    // decision 256): `bg-destructive`, the danger fill, danger 600, under
    // foreground/1000, 5.19:1 light and 6.19:1 dark. It was the Button's
    // danger fill, danger 700. Secondary and outline are React's recipe too
    // (decision 256, extended on 13 Dec): secondary `bg-secondary
    // text-secondary-foreground`, background/200 under foreground/0 (it was
    // the neutral Button's fill, background/300 in the dark); outline
    // `border border-input bg-background` under the page's words,
    // foreground/0 on background/0, edged in the input edge (it was theme 700
    // words and edge on no fill). Ghost is the page's words alone, and link
    // theme 600 with no line: a badge is not a link, whatever it looks like.
    val (containerColor, contentColor) = when (variant) {
        KozmosBadgeVariant.Default -> KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle to KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle
        KozmosBadgeVariant.Secondary -> KozmosThemeTokens.primitivesColorsBackground200 to KozmosInk.Default
        KozmosBadgeVariant.Destructive -> KozmosThemeTokens.primitivesColorsEmotionalDanger600 to KozmosThemeTokens.primitivesColorsForeground1000
        KozmosBadgeVariant.Outline -> KozmosThemeTokens.primitivesColorsBackground0 to KozmosInk.Default
        KozmosBadgeVariant.Ghost -> Color.Transparent to KozmosInk.Default
        KozmosBadgeVariant.Link -> Color.Transparent to KozmosThemeTokens.primitivesColorsTheme600
    }

    val horizontalPadding = when (size) {
        KozmosBadgeSize.Sm -> KozmosDimensions.primitivesLayoutSpacing150
        KozmosBadgeSize.Default -> KozmosDimensions.primitivesLayoutSpacing200
        KozmosBadgeSize.Lg -> KozmosDimensions.primitivesLayoutSpacing400
        KozmosBadgeSize.Icon -> 0.dp
    }
    val outlined = variant == KozmosBadgeVariant.Outline
    // Its words keep the size's padding inside its line.
    val wordsPadding = if (outlined && size != KozmosBadgeSize.Icon) horizontalPadding + 1.dp else horizontalPadding

    // Chip's scale (decision 93, GAP-147): 28, 32 and 36, as Chip's sizes;
    // an icon Badge is the default height, square. A status, not a control.
    val height = when (size) {
        KozmosBadgeSize.Sm -> 28.dp
        KozmosBadgeSize.Default, KozmosBadgeSize.Icon -> 32.dp
        KozmosBadgeSize.Lg -> 36.dp
    }

    val iconAlone = icon != null && size == KozmosBadgeSize.Icon
    val hasCounter = size != KozmosBadgeSize.Icon && showCounter && counter != null

    Box(
        modifier = modifier
            // As tall as its words where the reader's font size makes them
            // taller than the scale: a fixed height cut them.
            .then(if (size == KozmosBadgeSize.Icon) Modifier.kozmosCountPill(height) else Modifier.heightIn(min = height))
            .background(containerColor, RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
            .border(
                width = if (outlined) 1.dp else 0.dp,
                color = if (outlined) KozmosThemeTokens.semanticsBorderInput else Color.Transparent,
                shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
            )
            .then(
                if (iconAlone) Modifier.clearAndSetSemantics {
                    contentDescription = text
                    role = Role.Image
                } else Modifier
            )
            // An icon at the start and a counter at the end sit concentric
            // with the Badge's round ends (decision 238): as far from the end
            // as from the top and bottom, (height − 16) / 2 and
            // (height − 20) / 2. Words keep the size's padding.
            .padding(
                start = if (icon != null && !iconAlone) (height - KozmosDimensions.primitivesLayoutSizing200) / 2 else wordsPadding,
                end = if (hasCounter) (height - KozmosCounterDefaultHeight) / 2 else wordsPadding
            ),
        contentAlignment = Alignment.Center
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (icon != null) {
                Box(
                    Modifier.size(KozmosDimensions.primitivesLayoutSizing200).clearAndSetSemantics {},
                    contentAlignment = Alignment.Center,
                    propagateMinConstraints = true
                ) {
                    CompositionLocalProvider(LocalContentColor provides contentColor) { icon() }
                }
            }
            if (!iconAlone) {
                Text(
                    text = text,
                    color = contentColor,
                    style = kozmosTextStyle(14.sp),
                    fontWeight = FontWeight.Medium
                )
            }

            if (hasCounter) {
                KozmosCounter(
                    text = counter.orEmpty(),
                    tone = badgeCounterTone(variant),
                    fill = badgeCounterFill(variant)
                )
            }
        }
    }
}

/**
 * On the default badge, itself the theme fill, the counter inverts, as the
 * FloorSelector's count does on its selected level (Olcay, 2026-10-07): the
 * theme foreground, white in both themes, with its number in the fill. The
 * inverse tone is the page's background and foreground, a dark pill in the
 * dark. The destructive badge and the secondary one keep the inverse tone: a
 * neutral counter is the secondary badge's own grey in the light, where no
 * pill showed.
 */
@Composable
private fun badgeCounterFill(variant: KozmosBadgeVariant): KozmosInkedFill? = when (variant) {
    KozmosBadgeVariant.Default -> KozmosInkedFill(
        fill = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle,
        ink = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle
    )
    else -> null
}

private fun badgeCounterTone(variant: KozmosBadgeVariant): KozmosCounterTone = when (variant) {
    KozmosBadgeVariant.Default,
    KozmosBadgeVariant.Destructive,
    KozmosBadgeVariant.Secondary -> KozmosCounterTone.Inverse
    KozmosBadgeVariant.Outline,
    KozmosBadgeVariant.Ghost,
    KozmosBadgeVariant.Link -> KozmosCounterTone.Neutral
}

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@Deprecated("Renamed KozmosBadgeVariant (decision 274)", ReplaceWith("KozmosBadgeVariant"))
typealias BadgeVariant = KozmosBadgeVariant

@Deprecated("Renamed KozmosBadgeSize (decision 274)", ReplaceWith("KozmosBadgeSize"))
typealias BadgeSize = KozmosBadgeSize
