package com.kozmos.components.routeoptioncard

import androidx.compose.ui.unit.sp
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.material3.LocalContentColor
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.LocalKozmosPictureAlpha
import com.kozmos.contracts.KozmosRouteOptionPresentation
import com.kozmos.contracts.KozmosRoutePreference
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import com.kozmos.tokens.kozmosTightLine

/**
 * Not in the SDK yet, so use it only when it is asked for by name.
 *
 * A selectable route option.
 *
 * Mirrors the React `RouteOptionCard`. The card never changes its own selected
 * state — it reports selection and re-renders from the supplied presentation.
 */
@Composable
fun KozmosRouteOptionCard(
    option: KozmosRouteOptionPresentation,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    icon: (@Composable () -> Unit)? = null
) {
    val isEnabled = enabled && option.available
    val accessibilityDescription = listOfNotNull(
        option.label,
        option.durationLabel,
        option.distanceLabel,
        option.warning
    ).joinToString(", ")

    Surface(
        onClick = { onSelect(option.id) },
        modifier = modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 96.dp)
            .semantics {
                contentDescription = accessibilityDescription
                selected = option.selected
            },
        enabled = isEnabled,
        shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer),
        // A card of its own: the background colour, and the chosen one the
        // theme's 5% tint on it. The tint lay over nothing, so on a glass
        // sheet the map showed through the chosen option while the others
        // stood opaque. The tint, the chosen edge and the icon are theme/600,
        // as React's are (decision 59); they were theme/500.
        color = if (option.selected && !isEnabled) {
            KozmosDisabled.Fill
        } else if (option.selected) {
            KozmosThemeTokens.primitivesColorsTheme600.copy(alpha = 0.05f)
                .compositeOver(KozmosThemeTokens.primitivesColorsBackground0)
        } else {
            KozmosThemeTokens.primitivesColorsBackground0
        },
        border = BorderStroke(
            width = if (option.selected && isEnabled) 2.dp else 1.dp,
            color = if (option.selected && isEnabled) {
                KozmosThemeTokens.primitivesColorsTheme600
            } else {
                KozmosThemeTokens.semanticsBorderSubtle
            }
        )
    ) {
        // An option that cannot be chosen is grey, every word of it (decision
        // 301): a Surface's `enabled` changes nothing it draws.
        val accent = if (isEnabled) KozmosThemeTokens.primitivesColorsTheme600 else KozmosDisabled.Ink
        val ink = if (isEnabled) KozmosInk.Default else KozmosDisabled.Ink
        Column(
            // From inside a line of 1: the chosen one's is drawn 2, and nothing moves.
            modifier = Modifier.kozmosInsideEdge().padding(KozmosDimensions.primitivesLayoutSpacing150),
            // The name at the top and the time at the foot, as React's
            // `justify-between`: the card is 96 at least, and what its words
            // leave stands between them.
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
            ) {
                if (icon != null) {
                    // The caller's icon in theme/600, as the card's own and
                    // React's text-primary are: a KozmosIcon or an Icon at its
                    // default colour takes it. It took the card's text colour.
                    CompositionLocalProvider(LocalContentColor provides accent, LocalKozmosPictureAlpha provides KozmosDisabled.pictureAlpha(isEnabled)) {
                        icon()
                    }
                } else {
                    Icon(
                        imageVector = when (option.preference) {
                            KozmosRoutePreference.Quickest -> KozmosPointrIcons.Clock
                            KozmosRoutePreference.StepFree -> KozmosPointrIcons.Accessibility
                            KozmosRoutePreference.Custom -> KozmosPointrIcons.Sliders01
                        },
                        contentDescription = null,
                        tint = accent,
                        modifier = Modifier.size(16.dp)
                    )
                }

                Text(
                    text = option.label,
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = ink,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Column(Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing150)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.Bottom,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text(
                        text = option.durationLabel,
                        // As tall as it is large, React's `leading-none`.
                        style = kozmosTextStyle(20.sp, line = 20.sp, weight = FontWeight.SemiBold),
                        modifier = Modifier.kozmosTightLine(20.sp),
                        color = ink
                    )

                    Text(
                        text = option.distanceLabel,
                        // Never nearer the time than 12, however large the words.
                        modifier = Modifier.padding(start = KozmosDimensions.primitivesLayoutSpacing150),
                        style = MaterialTheme.typography.bodySmall,
                        color = if (isEnabled) KozmosThemeTokens.primitivesColorsForeground400 else KozmosDisabled.Ink
                    )
                }

                option.warning?.let { warning ->
                    Text(
                        text = warning,
                        style = MaterialTheme.typography.bodySmall,
                        // The alert text role, as React's is (decision 250).
                        color = if (isEnabled) KozmosThemeTokens.semanticsEmotionAlertText else KozmosDisabled.Ink,
                        modifier = Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing100)
                    )
                }
            }
        }
    }
}
