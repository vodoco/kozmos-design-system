package com.kozmos.components.iconbutton

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material.ripple.rememberRipple
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.sp
import com.kozmos.components.KozmosAIColors
import com.kozmos.components.KozmosAIMark
import com.kozmos.components.KozmosClickableSurface
import com.kozmos.components.KozmosFillStates
import com.kozmos.components.KozmosFillSurface
import com.kozmos.components.spinner.KozmosSpinner
import com.kozmos.components.spinner.KozmosSpinnerSize
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.shape.RoundedCornerShape
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosSurfaceDefaults
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.unit.Dp
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.emotionPrimaryFill
import com.kozmos.components.button.emotionSecondaryForeground
import com.kozmos.components.button.kozmosButtonClick

enum class KozmosIconButtonVariant {
    Default,
    Destructive,
    Outline,
    Secondary,
    Ghost,
    Link,
    Glass,
    // The assistant's (GAP-532), as KozmosButtonVariant.Ai: no fill, an edge
    // and the icon in the six colours of KozmosAISearchButton's ring.
    Ai
}

enum class KozmosIconButtonSize {
    Default,
    Sm,
    Lg
}

/**
 * The size a [KozmosIconButton] draws its icon at inside a part whose web twin
 * draws its own: MapInfoPanel's close, Pointr's x-close at 24, as the web's
 * (decision 253). Null, the button's size's.
 */
internal val LocalKozmosIconButtonGlyphSize = compositionLocalOf<Dp?> { null }

/**
 * What a [KozmosIconButton] is drawn in, its press with it: a rounded square, a
 * button's own 16, at every size and in every variant (decision 302). It was
 * a circle, as the assistant's Send still is, in its round field.
 */
internal val LocalKozmosIconButtonShape = compositionLocalOf<Shape> { RoundedCornerShape(KozmosDimensions.semanticsRadiusControl) }

/**
 * An action with an icon and no words: a rounded square of 44, or 48 when
 * [size] is Lg, as [KozmosButton][com.kozmos.components.button.KozmosButton]
 * draws one.
 *
 * @param counter A count at the button's top-end corner (GAP-197): the tours
 * left on a help button, unread notices. Drawn as [KozmosCounter][com.kozmos.components.counter.KozmosCounter]
 * is, small, in the theme fill (Brand), not a Badge, which is a status
 * (decision 93). Its bottom edge is on the button's centre line and its start
 * edge 2 past it, so it covers the icon's top-end corner, and the top-left
 * right to left. It takes no tap. TalkBack reads it with the button's name,
 * "Help, 3", in [counterLabel]'s words when given; the number drawn is not read
 * again. Null, the default, draws no counter: pass null rather than 0 to hide it.
 * @param counterLabel What the count is read as, in the product's language:
 * `{ "$it tours left" }`. The number alone by default.
 * @param counterSeparator What stands between the button's name and its count
 * when they are read, so TalkBack pauses there: ", " by default, as English
 * writes it; a product that translates passes its own, "、" in Japanese.
 * @param loadingLabel What TalkBack says the button's state is while it loads,
 * after its name (GAP-253): "Loading" by default; a product that translates
 * passes its own. The name and the count are the button's, not its icon's, so
 * they stay while the spinner is drawn in the icon's place.
 * @param emotion Decides the colour over the [variant], as Button's does
 * (GAP-430): the fill of a filled one, the icon and the edge of an outline, the
 * icon of a ghost or a link. Glass and Ai keep their own.
 */
@Composable
fun KozmosIconButton(
    icon: ImageVector,
    onClick: () -> Unit,
    contentDescription: String? = null,
    modifier: Modifier = Modifier,
    variant: KozmosIconButtonVariant = KozmosIconButtonVariant.Ghost,
    size: KozmosIconButtonSize = KozmosIconButtonSize.Default,
    enabled: Boolean = true,
    isLoading: Boolean = false,
    // The presses, focus and hover it answers, as Material's own parameter.
    // After every parameter it had, so a call by position still compiles.
    interactionSource: MutableInteractionSource? = null,
    counter: Int? = null,
    counterLabel: (Int) -> String = { it.toString() },
    counterSeparator: String = ", ",
    loadingLabel: String = "Loading",
    emotion: KozmosButtonEmotion? = null
) {
    val press = kozmosButtonClick(variant.name.lowercase(), emotion, enabled && !isLoading, onClick)
    val source = interactionSource ?: remember { MutableInteractionSource() }
    val shape = LocalKozmosIconButtonShape.current
    // The count is read with the button's name, as React's "Help, 3".
    val said = counter?.let(counterLabel)
    val description = when {
        said == null -> contentDescription
        contentDescription == null -> said
        else -> "$contentDescription$counterSeparator$said"
    }
    // The large size is the prototype's 48: Filters and the AI search beside a 44 field.
    // Disabled, it is drawn from the disabled pair (decision 197, GAP-218),
    // as Button is, not at half and not in Material's grey: its icon in the
    // disabled foreground; a filled variant and a ghost on the disabled fill;
    // an outline on the page's own, its ring in the foreground too; a link on no
    // fill; glass on its own glass; and its counter the pair inverted, the
    // foreground's pill under the fill's digits (4.80:1 light, 6.51:1 dark).
    // Loading is busy, not unavailable: it keeps its variant's own colours
    // at full strength, the spinner in the icon's colour. Disabled and
    // loading, it is drawn disabled.
    val inert = !enabled || isLoading
    val disabled = !enabled
    val busy = enabled && isLoading
    val disabledInk = KozmosThemeTokens.semanticsDisabledForeground
    val disabledFill = KozmosThemeTokens.semanticsDisabledFill
    // An outline's, a ghost's and a link's.
    val bareInk = emotionSecondaryForeground(emotion ?: KozmosButtonEmotion.Themed)
    // The name, and the count, are the button's own (GAP-253): on the icon,
    // they went with it when the spinner took its place. Loading, the button
    // says it is busy, as its state, since Compose has no busy property.
    val rootModifier = modifier.size(if (size == KozmosIconButtonSize.Lg) 48.dp else 44.dp)
        .semantics {
            // `this.`: the parameter of the same name would be taken instead.
            if (description != null) this.contentDescription = description
            if (isLoading) stateDescription = loadingLabel
        }
        // Outside the button's clip, which would cut it.
        .then(if (counter != null) Modifier.iconButtonCounter(counter, disabled) else Modifier)
    val iconSize = LocalKozmosIconButtonGlyphSize.current ?: when (size) {
        KozmosIconButtonSize.Sm -> 14.dp
        KozmosIconButtonSize.Lg -> 20.dp
        KozmosIconButtonSize.Default -> 16.dp
    }

    val content: @Composable () -> Unit = {
        if (isLoading) {
            // The system's arc at the small size, taking the control's own
            // content colour — one drawing on all four platforms (2026-09-22).
            // Both sizes draw 16: a loader inside a control is one size, and
            // the 14 the small one used matched nothing else in the system.
            KozmosSpinner(
                modifier = Modifier.clearAndSetSemantics {},
                size = KozmosSpinnerSize.Sm,
                color = LocalContentColor.current
            )
        } else {
            Icon(
                imageVector = icon,
                // Named on the button, so the name stays while it loads.
                contentDescription = null,
                modifier = Modifier.size(iconSize)
            )
        }
    }
    val assistants = variant == KozmosIconButtonVariant.Ai

    when (variant) {
        KozmosIconButtonVariant.Outline -> {
            OutlinedIconButton(
                onClick = press,
                modifier = rootModifier,
                enabled = enabled && !isLoading,
                interactionSource = source,
                shape = shape,
                // The page's own colour inside the ring, as Figma's and the web's:
                // on a grey card or a map it is not clear.
                colors = IconButtonDefaults.outlinedIconButtonColors(
                    containerColor = KozmosThemeTokens.primitivesColorsBackground0,
                    disabledContainerColor = KozmosThemeTokens.primitivesColorsBackground0,
                    contentColor = bareInk,
                    disabledContentColor = if (disabled) disabledInk else bareInk
                ),
                // The glyph's ink, as React's: Material's own takes the
                // content colour round the button.
                border = BorderStroke(1.dp, if (disabled) disabledInk else bareInk),
                content = content
            )
        }
        KozmosIconButtonVariant.Ghost, KozmosIconButtonVariant.Link, KozmosIconButtonVariant.Ai -> {
            // On Kozmos's own surface: Material's is a circle, and takes no shape.
            KozmosClickableSurface(
                onClick = press,
                modifier = rootModifier,
                enabled = enabled && !isLoading,
                shape = shape,
                // A disabled ghost on the disabled fill; a link on none.
                color = if (disabled && variant != KozmosIconButtonVariant.Link) disabledFill else Color.Transparent,
                contentColor = when {
                    disabled -> disabledInk
                    assistants -> KozmosInk.Default
                    else -> bareInk
                },
                interactionSource = source,
                indication = rememberRipple(),
                focusRing = false,
                border = if (assistants && !disabled) BorderStroke(KozmosAIColors.EdgeWidth, KozmosAIColors.edge) else null
            ) {
                Box(Modifier.size(40.dp), contentAlignment = Alignment.Center) {
                    // The spinner is every button's, in the ink.
                    if (assistants && !inert) KozmosAIMark(icon = content) else content()
                }
            }
        }
        else -> {
            // Every one but Glass is a fill with its own pressed, focus and
            // hover tokens (decision 59).
            val fill: KozmosFillStates? = when {
                variant == KozmosIconButtonVariant.Glass -> null
                emotion != null -> emotionPrimaryFill(emotion)
                variant == KozmosIconButtonVariant.Destructive -> KozmosFillStates.danger
                variant == KozmosIconButtonVariant.Secondary -> KozmosFillStates.neutral
                else -> KozmosFillStates.themed
            }
            if (fill != null) {
                // Material's FilledIconButton, drawn on Kozmos's own surface:
                // no ripple over the fill on any Material version, React's
                // ring for focus, and a quick tap still drawn pressed.
                KozmosFillSurface(
                    onClick = press,
                    modifier = rootModifier,
                    enabled = enabled && !isLoading,
                    shape = shape,
                    fill = fill,
                    interactionSource = source,
                    busy = busy
                ) {
                    Box(Modifier.size(40.dp), contentAlignment = Alignment.Center) { content() }
                }
            } else {
                // The glass variant is the glass surface, composed from the
                // token, and keeps Material's ripple. Drawn on Kozmos's own
                // surface so its line is on the 44 square: on the modifier of
                // Material's button it ran round the 48 touch target.
                KozmosClickableSurface(
                    onClick = press,
                    modifier = rootModifier,
                    enabled = enabled && !isLoading,
                    shape = shape,
                    color = KozmosSurfaceDefaults.tint(KozmosSurfaceStyle.Glass),
                    contentColor = if (disabled) disabledInk else KozmosInk.Default,
                    interactionSource = source,
                    indication = rememberRipple(),
                    focusRing = false,
                    border = KozmosSurfaceDefaults.border(KozmosSurfaceStyle.Glass)
                ) {
                    Box(Modifier.size(40.dp), contentAlignment = Alignment.Center) { content() }
                }
            }
        }
    }
}

/**
 * The counter (GAP-197), as React's `.kozmos-icon-button-counter`: Counter's
 * Brand recipe at Sm (18 tall, or as tall as its number at a large font
 * size, never narrower than tall, 5 each side, 11 semibold in
 * tabular figures, a pill in the theme fill), drawn over the button with its
 * bottom edge on the centre line and its start edge 2 past it, at every size.
 * On a [disabled] button it is the disabled pair inverted (decision 197): a
 * pill of the disabled foreground under digits of the disabled fill.
 * Drawn, not composed, so it is no node of its own: it takes no tap and
 * TalkBack hears the count in the button's name instead.
 */
@Composable
private fun Modifier.iconButtonCounter(count: Int, disabled: Boolean): Modifier {
    val measurer = rememberTextMeasurer()
    val fill = if (disabled) KozmosThemeTokens.semanticsDisabledForeground
        else KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle
    val ink = if (disabled) KozmosThemeTokens.semanticsDisabledFill
        else KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle
    val style = iconButtonCounterStyle()
    val number = remember(count, style) {
        measurer.measure(text = count.toString(), style = style, maxLines = 1, softWrap = false)
    }
    return drawWithContent {
        drawContent()
        val height = maxOf(18.dp.toPx(), number.size.height.toFloat())
        val width = maxOf(height, number.size.width + 2 * 5.dp.toPx())
        val gap = 2.dp.toPx()
        val left = if (layoutDirection == LayoutDirection.Ltr) center.x + gap else center.x - gap - width
        val top = center.y - height
        drawRoundRect(fill, topLeft = Offset(left, top), size = Size(width, height), cornerRadius = CornerRadius(height / 2))
        drawText(
            number,
            color = ink,
            topLeft = Offset(left + (width - number.size.width) / 2f, top + (height - number.size.height) / 2f)
        )
    }
}

/** The counter's number: Counter's at Sm, 11 semibold in tabular figures. */
@Composable
internal fun iconButtonCounterStyle(): TextStyle =
    kozmosTextStyle(11.sp, weight = FontWeight.SemiBold).copy(fontFeatureSettings = "tnum")
