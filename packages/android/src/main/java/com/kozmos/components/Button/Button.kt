package com.kozmos.components.button

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import com.kozmos.components.KozmosAIColors
import com.kozmos.components.KozmosAIContent
import com.kozmos.components.KozmosFillStates
import com.kozmos.components.KozmosFillButton
import com.kozmos.components.spinner.KozmosSpinner
import com.kozmos.components.spinner.KozmosSpinnerSize
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.graphics.Color
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.LocalKozmosPlaceButtons
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.components.surface.KozmosSurfaceDefaults
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.tokens.KozmosThemeTokens

enum class KozmosButtonVariant {
    Default,
    Destructive,
    Outline,
    Secondary,
    Ghost,
    Link,
    Glass,
    // A pale fill of its own token tier, theme 0 under the theme's words
    // (GAP-200, decision 135); with KozmosButtonEmotion.Danger, the
    // destructive tone of Pointr Cloud's Delete Feature (decision 139).
    Subtle,
    // The assistant's (GAP-532): the ordinary words on no fill, in an edge of
    // the six colours of KozmosAISearchButton's ring, 2 wide and still, with
    // the icon in the same colours. It takes no emotion.
    Ai
}

enum class KozmosButtonEmotion {
    Themed,
    Neutral,
    Success,
    Danger,
    Informative,
    Alert
}

enum class KozmosButtonSize {
    Default,
    Sm,
    Lg,
    Icon
}

// The emotion decides the colour where the variant has a tier: Primary is
// filled, Secondary is bordered or text. Glass is an effect and keeps its
// own ground. A filled tier answers a touch with its own tokens: pressed,
// focus and hover (decision 59), never Material's ripple over it.
@Composable
internal fun emotionPrimaryFill(e: KozmosButtonEmotion): KozmosFillStates = when (e) {
    KozmosButtonEmotion.Themed -> KozmosFillStates.themed
    KozmosButtonEmotion.Neutral -> KozmosFillStates.neutral
    KozmosButtonEmotion.Success -> KozmosFillStates.success
    KozmosButtonEmotion.Danger -> KozmosFillStates.danger
    KozmosButtonEmotion.Informative -> KozmosFillStates.informative
    KozmosButtonEmotion.Alert -> KozmosFillStates.alert
}

@Composable
internal fun emotionSubtleFill(e: KozmosButtonEmotion): KozmosFillStates = when (e) {
    KozmosButtonEmotion.Themed -> KozmosFillStates.subtleThemed
    KozmosButtonEmotion.Neutral -> KozmosFillStates.subtleNeutral
    KozmosButtonEmotion.Success -> KozmosFillStates.subtleSuccess
    KozmosButtonEmotion.Danger -> KozmosFillStates.subtleDanger
    KozmosButtonEmotion.Informative -> KozmosFillStates.subtleInformative
    KozmosButtonEmotion.Alert -> KozmosFillStates.subtleAlert
}

@Composable
internal fun emotionSecondaryForeground(e: KozmosButtonEmotion): Color = when (e) {
    KozmosButtonEmotion.Themed -> KozmosThemeTokens.componentsSecondaryButtonsThemedButtonForegroundContentIdle
    KozmosButtonEmotion.Neutral -> KozmosThemeTokens.componentsSecondaryButtonsNeutralButtonForegroundContentIdle
    KozmosButtonEmotion.Success -> KozmosThemeTokens.componentsSecondaryButtonsSuccessButtonForegroundContentIdle
    KozmosButtonEmotion.Danger -> KozmosThemeTokens.componentsSecondaryButtonsDangerButtonForegroundContentIdle
    KozmosButtonEmotion.Informative -> KozmosThemeTokens.componentsSecondaryButtonsInformativeButtonForegroundContentIdle
    KozmosButtonEmotion.Alert -> KozmosThemeTokens.componentsSecondaryButtonsAlertButtonForegroundContentIdle
}

@Composable
fun KozmosButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    variant: KozmosButtonVariant = KozmosButtonVariant.Default,
    emotion: KozmosButtonEmotion? = null,
    size: KozmosButtonSize = KozmosButtonSize.Default,
    enabled: Boolean = true,
    isLoading: Boolean = false,
    // The presses, focus and hover the button answers, as Material's own
    // parameter: a caller can watch them or drive them. Unset, the button
    // keeps its own.
    interactionSource: MutableInteractionSource? = null,
    content: @Composable RowScope.() -> Unit
) = KozmosButton(
    onClick = onClick,
    modifier = modifier,
    variant = variant,
    emotion = emotion,
    size = size,
    enabled = enabled,
    isLoading = isLoading,
    interactionSource = interactionSource,
    outlineEdge = null,
    content = content
)

/**
 * [KozmosButton], with [outlineEdge] in place of the outline variant's own
 * edge while it is enabled: a part's status colour on its outline, as
 * React's `border-destructive` swaps the outline's colour (FileUpload's
 * button, GAP-376). Disabled, the edge is the disabled foreground, as
 * every outline's is. Internal: the public button keeps its own edge.
 *
 * [startsWithText] is a link a part places under its own text, as a place
 * card's Read more and a tour step's dismiss: its words start where the
 * text above them does, with no padding beside them, in the same 44 tall
 * target. On a ghost or a link only; the others have an edge to keep.
 */
@Composable
internal fun KozmosButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    variant: KozmosButtonVariant = KozmosButtonVariant.Default,
    emotion: KozmosButtonEmotion? = null,
    size: KozmosButtonSize = KozmosButtonSize.Default,
    enabled: Boolean = true,
    isLoading: Boolean = false,
    interactionSource: MutableInteractionSource? = null,
    outlineEdge: Color?,
    startsWithText: Boolean = false,
    /** What stands beside the words, from the button's outer edge, in place of its size's. */
    beside: Dp? = null,
    content: @Composable RowScope.() -> Unit
) {
    val press = kozmosButtonClick(variant.name.lowercase(), emotion, enabled && !isLoading, onClick)
    val source = interactionSource ?: remember { MutableInteractionSource() }
    // Every size is drawn 44 tall, as on the web, on iOS and in Figma (D7).
    val height = when (size) {
        KozmosButtonSize.Default -> 44.dp
        KozmosButtonSize.Sm -> 44.dp
        KozmosButtonSize.Lg -> 44.dp
        KozmosButtonSize.Icon -> 44.dp
    }

    // A labelled surface grows with its label, and Material's minimum
    // interactive size keeps its touch target at Android's 48dp, the 44
    // centred in it. The icon size stays the fixed 44 square.
    //
    // Disabled, the button is drawn from the disabled pair (decision 197,
    // GAP-218), as React's is, not at half and not in Material's grey: its
    // label, icon and spinner in the disabled foreground; a filled variant,
    // any emotion's fill, and a ghost on the disabled fill, so a ghost never
    // reads as an enabled grey one; an outline on the page's own, its edge in
    // the foreground too; a link on no fill, as an enabled one is coloured;
    // glass on its own glass. At half, a white label on the theme fill read
    // 2.24:1 on a white card.
    //
    // Loading is busy, not unavailable (decision 197, round two): it keeps
    // its variant's own fill, edge and label at full strength, its spinner
    // in the label's colour, and takes no press. Disabled and loading, it is
    // drawn disabled.
    val inert = !enabled || isLoading
    val disabled = !enabled
    val busy = enabled && isLoading
    val disabledInk = KozmosThemeTokens.semanticsDisabledForeground
    val disabledFill = KozmosThemeTokens.semanticsDisabledFill
    val rootModifier = if (size == KozmosButtonSize.Icon) {
        modifier.height(height).then(Modifier.width(44.dp))
    } else {
        // A least width of its own, or Material's 58 stands: a short word's
        // button is its words and its padding, never under 44 (GAP-612).
        modifier.minimumInteractiveComponentSize().heightIn(min = height).widthIn(min = 44.dp)
    }
    
    val sizesPadding = when (size) {
        KozmosButtonSize.Default -> PaddingValues(horizontal = KozmosDimensions.primitivesLayoutSpacing200, vertical = KozmosDimensions.primitivesLayoutSpacing100)
        KozmosButtonSize.Sm -> PaddingValues(horizontal = KozmosDimensions.primitivesLayoutSpacing150, vertical = KozmosDimensions.primitivesLayoutSpacing100)
        KozmosButtonSize.Lg -> PaddingValues(horizontal = KozmosDimensions.primitivesLayoutSpacing400, vertical = KozmosDimensions.primitivesLayoutSpacing100)
        KozmosButtonSize.Icon -> PaddingValues(0.dp)
    }
    val contentPadding = if (beside == null) sizesPadding else PaddingValues(horizontal = beside, vertical = KozmosDimensions.primitivesLayoutSpacing100)

    // Dimension token graph synced from build.mjs
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)

    when (variant) {
        KozmosButtonVariant.Outline -> {
            // One of a place's own is black in the subtle edge (decision 303).
            val ofPlace = emotion == KozmosButtonEmotion.Neutral && LocalKozmosPlaceButtons.current
            val outlineColor = when {
                ofPlace -> KozmosInk.Default
                emotion != null -> emotionSecondaryForeground(emotion)
                else -> KozmosThemeTokens.componentsSecondaryButtonsThemedButtonForegroundContentIdle
            }
            val edge = when {
                ofPlace -> KozmosThemeTokens.semanticsBorderSubtle
                disabled -> disabledInk
                else -> outlineEdge ?: outlineColor
            }
            OutlinedButton(
                onClick = press,
                modifier = rootModifier,
                enabled = enabled && !isLoading,
                shape = shape,
                interactionSource = source,
                contentPadding = contentPadding,
                border = BorderStroke(1.dp, edge),
                // The page's own colour inside the edge, as Figma's and the web's:
                // on a grey card or a map it is not clear.
                colors = ButtonDefaults.outlinedButtonColors(
                    containerColor = KozmosThemeTokens.primitivesColorsBackground0,
                    disabledContainerColor = if (ofPlace && disabled) disabledFill else KozmosThemeTokens.primitivesColorsBackground0,
                    contentColor = outlineColor,
                    disabledContentColor = if (disabled) disabledInk else outlineColor
                )
            ) {
                ButtonContent(isLoading, content)
            }
        }
        KozmosButtonVariant.Ai -> {
            // Disabled, it is what every ghost is: the disabled pair, no edge
            // and none of the colours (GAP-532).
            TextButton(
                onClick = press,
                modifier = rootModifier,
                enabled = enabled && !isLoading,
                shape = shape,
                interactionSource = source,
                contentPadding = contentPadding,
                // Over the button, so it takes no room and nothing moves.
                border = if (disabled) null else BorderStroke(KozmosAIColors.EdgeWidth, KozmosAIColors.edge),
                colors = ButtonDefaults.textButtonColors(
                    contentColor = KozmosInk.Default,
                    disabledContainerColor = if (disabled) disabledFill else Color.Transparent,
                    disabledContentColor = if (disabled) disabledInk else KozmosInk.Default
                )
            ) {
                if (disabled) ButtonContent(isLoading, content)
                else KozmosAIContent(leading = if (isLoading) ({ ButtonSpinner() }) else null) {
                    ProvideTextStyle(TextStyle(textAlign = TextAlign.Center)) { content() }
                }
            }
        }
        KozmosButtonVariant.Ghost, KozmosButtonVariant.Link -> {
            val textColor = if (emotion != null) emotionSecondaryForeground(emotion)
                else KozmosThemeTokens.componentsSecondaryButtonsThemedButtonForegroundContentIdle
            TextButton(
                onClick = press,
                modifier = rootModifier,
                enabled = enabled && !isLoading,
                shape = shape,
                interactionSource = source,
                contentPadding = if (startsWithText) PaddingValues(vertical = KozmosDimensions.primitivesLayoutSpacing100) else contentPadding,
                colors = ButtonDefaults.textButtonColors(
                    contentColor = textColor,
                    // A disabled ghost on the disabled fill; a link on none.
                    disabledContainerColor = if (disabled && variant == KozmosButtonVariant.Ghost) disabledFill else Color.Transparent,
                    disabledContentColor = if (disabled) disabledInk else textColor
                )
            ) {
                if (startsWithText) {
                    // A label shorter than the touch target is centred in it,
                    // so the row takes the target's width and starts its words.
                    Row(
                        modifier = Modifier.widthIn(min = 48.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) { ButtonContent(isLoading, content) }
                } else {
                    ButtonContent(isLoading, content)
                }
            }
        }
        else -> {
            // Default, Destructive, Secondary, Subtle, Glass. Every one but
            // Glass is a fill with its own pressed, focus and hover tokens;
            // Subtle's are its own tier's.
            val fill: KozmosFillStates? = when {
                variant == KozmosButtonVariant.Glass -> null
                variant == KozmosButtonVariant.Subtle -> emotionSubtleFill(emotion ?: KozmosButtonEmotion.Themed)
                emotion != null -> emotionPrimaryFill(emotion)
                variant == KozmosButtonVariant.Destructive -> KozmosFillStates.danger
                variant == KozmosButtonVariant.Secondary -> KozmosFillStates.neutral
                else -> KozmosFillStates.themed
            }
            if (fill != null) {
                // Drawn on Kozmos's own surface, not Material's Button: no
                // ripple over the fill on any Material version (the pressed
                // token is the press), React's ring for focus, and a quick
                // tap still drawn pressed. Disabled, the fill surface draws
                // the disabled pair; loading, its own fill.
                KozmosFillButton(
                    onClick = press,
                    modifier = rootModifier,
                    enabled = enabled && !isLoading,
                    shape = shape,
                    fill = fill,
                    interactionSource = source,
                    contentPadding = contentPadding,
                    busy = busy
                ) {
                    ButtonContent(isLoading, content)
                }
            } else {
                // The glass variant is the glass surface, composed from the
                // token, and keeps Material's ripple. Disabled, it keeps the
                // glass, an effect rather than a fill, and takes the
                // disabled foreground.
                val glass = KozmosSurfaceDefaults.tint(KozmosSurfaceStyle.Glass)
                val ink = KozmosInk.Default
                Button(
                    onClick = press,
                    modifier = rootModifier,
                    enabled = enabled && !isLoading,
                    shape = shape,
                    interactionSource = source,
                    contentPadding = contentPadding,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = glass,
                        contentColor = ink,
                        disabledContainerColor = glass,
                        disabledContentColor = if (disabled) disabledInk else ink
                    ),
                    border = KozmosSurfaceDefaults.border(KozmosSurfaceStyle.Glass)
                ) {
                    ButtonContent(isLoading, content)
                }
            }
        }
    }
}

@Composable
private fun RowScope.ButtonContent(
    isLoading: Boolean,
    content: @Composable RowScope.() -> Unit
) {
    // GAP-56: the loader and the caller's children keep 8 apart, as Figma's Button (itemSpacing
    // 8) and iOS's (HStack spacing 100) do. Both used to touch the label.
    Row(
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (isLoading) ButtonSpinner()
        // A label that wraps keeps its lines centred, as the one line is.
        ProvideTextStyle(TextStyle(textAlign = TextAlign.Center)) { this@Row.content() }
    }
}

/**
 * The system's arc at the small size, not material3's indicator: one drawing
 * on all four platforms (2026-09-22). material3 1.1.2's indeterminate
 * indicator is also the one Paparazzi cannot render against animation-core
 * 1.6.0, so no golden has ever shown a loading button. Cleared from
 * semantics — the button is already disabled and named. In the content
 * colour: the label's, or the disabled foreground when it is disabled too
 * (decision 197).
 */
@Composable
private fun ButtonSpinner() = KozmosSpinner(
    modifier = Modifier.clearAndSetSemantics {},
    size = KozmosSpinnerSize.Sm,
    color = LocalContentColor.current
)
