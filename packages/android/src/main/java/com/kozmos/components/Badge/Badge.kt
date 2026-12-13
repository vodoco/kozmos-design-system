package com.kozmos.components.badge

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.counter.CounterTone
import com.kozmos.components.counter.KozmosCounter
import com.kozmos.components.counter.KozmosCounterDefaultHeight
import com.kozmos.components.counter.KozmosInkedFill
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

enum class BadgeVariant {
    Default, Secondary, Destructive, Outline, Ghost, Link
}

enum class BadgeSize {
    Default, Sm, Lg, Icon
}

@Composable
fun KozmosBadge(
    text: String,
    variant: BadgeVariant = BadgeVariant.Default,
    modifier: Modifier = Modifier,
    size: BadgeSize = BadgeSize.Default,
    counter: String? = null,
    showCounter: Boolean = false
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
    // words and edge on no fill).
    val (containerColor, contentColor) = when (variant) {
        BadgeVariant.Default -> KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle to KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle
        BadgeVariant.Secondary -> KozmosThemeTokens.primitivesColorsBackground200 to KozmosThemeTokens.primitivesColorsForeground0
        BadgeVariant.Destructive -> KozmosThemeTokens.primitivesColorsEmotionalDanger600 to KozmosThemeTokens.primitivesColorsForeground1000
        BadgeVariant.Outline -> KozmosThemeTokens.primitivesColorsBackground0 to KozmosThemeTokens.primitivesColorsForeground0
        BadgeVariant.Ghost, BadgeVariant.Link -> Color.Transparent to KozmosThemeTokens.componentsSecondaryButtonsThemedButtonForegroundContentIdle
    }

    val horizontalPadding = when (size) {
        BadgeSize.Sm -> KozmosDimensions.primitivesLayoutSpacing150
        BadgeSize.Default -> KozmosDimensions.primitivesLayoutSpacing200
        BadgeSize.Lg -> KozmosDimensions.primitivesLayoutSpacing400
        BadgeSize.Icon -> 0.dp
    }

    // Chip's scale (decision 93, GAP-147): 28, 32 and 36, as Chip's sizes;
    // an icon Badge is the default height, square. A status, not a control.
    val height = when (size) {
        BadgeSize.Sm -> 28.dp
        BadgeSize.Default, BadgeSize.Icon -> 32.dp
        BadgeSize.Lg -> 36.dp
    }

    val hasCounter = size != BadgeSize.Icon && showCounter && counter != null

    Box(
        modifier = modifier
            .height(height)
            .then(if (size == BadgeSize.Icon) Modifier.width(height) else Modifier)
            .background(containerColor, RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
            .border(
                width = if (variant == BadgeVariant.Outline) 1.dp else 0.dp,
                color = if (variant == BadgeVariant.Outline) KozmosThemeTokens.semanticsBorderInput else Color.Transparent,
                shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
            )
            // A counter at the end sits concentric with the Badge's round
            // end (decision 238): as far from the end as from the top and
            // bottom, (height − 20) / 2. Words keep the size's padding.
            .padding(
                start = horizontalPadding,
                end = if (hasCounter) (height - KozmosCounterDefaultHeight) / 2 else horizontalPadding
            ),
        contentAlignment = Alignment.Center
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = text,
                color = contentColor,
                fontSize = 14.sp,
                fontWeight = FontWeight.Medium,
                textDecoration = if (variant == BadgeVariant.Link) TextDecoration.Underline else TextDecoration.None
            )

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
 * dark. The destructive badge keeps the inverse tone.
 */
@Composable
private fun badgeCounterFill(variant: BadgeVariant): KozmosInkedFill? = when (variant) {
    BadgeVariant.Default -> KozmosInkedFill(
        fill = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle,
        ink = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle
    )
    else -> null
}

private fun badgeCounterTone(variant: BadgeVariant): CounterTone = when (variant) {
    BadgeVariant.Default,
    BadgeVariant.Destructive -> CounterTone.Inverse
    BadgeVariant.Secondary,
    BadgeVariant.Outline,
    BadgeVariant.Ghost,
    BadgeVariant.Link -> CounterTone.Neutral
}
