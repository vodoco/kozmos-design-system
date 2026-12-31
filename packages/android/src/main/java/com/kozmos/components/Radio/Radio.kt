package com.kozmos.components.radio

import com.kozmos.components.kozmosNamedRegion
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.fieldwrapper.kozmosInError
import com.kozmos.components.fieldwrapper.kozmosFieldModifier
import com.kozmos.components.fieldwrapper.KozmosFieldFrame
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import com.kozmos.components.KozmosControlText
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import com.kozmos.components.fieldwrapper.KozmosMixedReset
import com.kozmos.components.fieldwrapper.KozmosMixedValue
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.KozmosUnseenWords
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.motion.kozmosMoving
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * A group of radio options, one chosen.
 *
 * [mixed] (decisions 188 and 191): the group stands for several values that
 * differ, a property of a multi-selection whose features chose different
 * options. No option is selected, whatever `selectedValue` the options are
 * given, and [mixedLabel] is drawn under the options and read after them: a
 * radio has no mixed state to say. Choosing an option calls its
 * `onOptionSelected`, and the product clears `mixed`. [onResetMixed] offers
 * [resetMixedLabel] under the group once it is no longer mixed, never while
 * [enabled] is false; pressed, focus goes back to the chosen option, and the
 * product sets `mixed` again. Not [enabled], every option is drawn disabled
 * and takes no choice, whatever its own `enabled`.
 *
 * [required] (decision 265, GAP-469): an answer is needed. Each option says
 * [requiredLabel] after its name, as React's group says it on the way in, and
 * the mark is drawn after [label]; where a
 * [com.kozmos.components.fieldwrapper.KozmosFieldWrapper] around the group
 * draws the label, give it `required` too.
 *
 * [label] (GAP-446) is drawn over the options, as a field's is, and names the
 * group to TalkBack, which hears it once, on the way in. [error], a flag, or
 * an [errorMessage] that says something, draws the label in the danger text,
 * and the message under the group, read after the options. An option's ring
 * is its own to put in error, by its `error`, as on the web.
 */
@Composable
fun KozmosRadioGroup(
    modifier: Modifier = Modifier,
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL,
    enabled: Boolean = true,
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    label: String? = null,
    error: Boolean = false,
    errorMessage: String? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val showsReset = KozmosMixedValue.showsReset(mixed, onResetMixed, enabled)
    val chosenFocus = remember { FocusRequester() }
    val state = remember(mixed, chosenFocus) { KozmosRadioGroupState(mixed, chosenFocus) }
    val parts = modifier.kozmosFieldModifier()
    // The same layout with its words or without, so an option keeps its focus
    // as an error comes and goes.
    KozmosFieldFrame(
        label = label,
        labelSaid = false,
        message = errorMessage,
        status = if (kozmosInError(error, errorMessage)) KozmosInputStatus.Error else KozmosInputStatus.Default,
        modifier = parts.frame,
        required = required,
        below = when {
            // Drawn and read after the options, as a field's helper text.
            mixed -> { -> Text(text = mixedLabel, style = MaterialTheme.typography.bodyMedium, color = KozmosThemeTokens.primitivesColorsForeground400) }
            showsReset -> { ->
                KozmosMixedReset(label = resetMixedLabel, onClick = {
                    // The reset goes as the group turns mixed again: focus goes
                    // back to the option chosen, as on the web.
                    chosenFocus.requestFocus()
                    onResetMixed?.invoke()
                })
            }
            else -> null
        }
    ) {
        Column(modifier = parts.semantics.kozmosNamedRegion(label).selectableGroup(), verticalArrangement = optionsApart) {
            CompositionLocalProvider(
                LocalKozmosRadioGroupState provides state.takeIf { mixed || showsReset },
                LocalKozmosRadioGroupRequired provides requiredLabel.takeIf { required },
                LocalKozmosRadioGroupEnabled provides enabled
            ) {
                content()
            }
        }
    }
}

/** RadioGroup as it was before its label and its error (GAP-446), for a call that passes every parameter by position. */
@Composable
fun KozmosRadioGroup(
    modifier: Modifier,
    mixed: Boolean,
    mixedLabel: String,
    onResetMixed: (() -> Unit)?,
    resetMixedLabel: String,
    enabled: Boolean,
    required: Boolean,
    requiredLabel: String,
    content: @Composable ColumnScope.() -> Unit
) = KozmosRadioGroup(modifier, mixed, mixedLabel, onResetMixed, resetMixedLabel, enabled, required, requiredLabel, label = null, content = content)

/** One option to the next, a row, a card or a tile: 8, as React's `gap-2`. Cards touched. */
private val optionsApart = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)

/** What a group with a mixed line tells its options. */
internal class KozmosRadioGroupState(val mixed: Boolean, val chosenFocus: FocusRequester)

internal val LocalKozmosRadioGroupState = staticCompositionLocalOf<KozmosRadioGroupState?> { null }

/** A required group's words for its options to say (GAP-469); null when it is not required. */
internal val LocalKozmosRadioGroupRequired = staticCompositionLocalOf<String?> { null }

/** Whether the group its options stand in takes a choice: false disables every one of them. */
internal val LocalKozmosRadioGroupEnabled = compositionLocalOf { true }

/**
 * One option of a [KozmosRadioGroup]. [required] says [requiredLabel] after
 * its name (decision 265, GAP-469), as every option of a required group does.
 */
@Composable
fun KozmosRadioGroupItem(
    value: String,
    selectedValue: String,
    onOptionSelected: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    enabled: Boolean = true,
    error: Boolean = false,
    description: String? = null,
    variant: KozmosRadioGroupItemVariant = KozmosRadioGroupItemVariant.Default,
    media: (@Composable () -> Unit)? = null,
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL
) {
    val trackEvent = com.kozmos.providers.LocalKozmosAnalytics.current
    val group = LocalKozmosRadioGroupState.current
    // A disabled group disables its options, as React's does: they were drawn
    // as usual and still took taps.
    val takesChoice = enabled && LocalKozmosRadioGroupEnabled.current
    val requiredWords = requiredLabel.takeIf { required } ?: LocalKozmosRadioGroupRequired.current
    // A mixed group has no option selected (decision 191).
    val selected = value == selectedValue && group?.mixed != true
    // The option holding the group's value takes focus back after a reset.
    val itemModifier = if (group != null && value == selectedValue) {
        modifier.focusRequester(group.chosenFocus)
    } else {
        modifier
    }
    // Selected, the ring is a border on the surface, theme 600, and the dot a
    // fill, the theme fill, theme 500 in both themes (decision 59). They were
    // one colour, theme 500, which read 3.13:1 as a ring on the dark greys.
    val selectedColor = if (error) {
        KozmosThemeTokens.primitivesColorsEmotionalDanger600
    } else {
        KozmosThemeTokens.primitivesColorsTheme600
    }
    // In error the dot is the danger text role, as React's
    // `aria-checked:text-destructive-text` is (decision 256): it was danger
    // 600. The ring stays danger 600, `border-destructive`.
    val dotColor = if (error) {
        KozmosThemeTokens.semanticsEmotionDangerText
    } else {
        KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle
    }
    val unselectedColor = if (error) {
        KozmosThemeTokens.primitivesColorsEmotionalDanger600
    } else {
        KozmosThemeTokens.semanticsBorderInput
    }
    val labelColor = when {
        !takesChoice -> KozmosDisabled.Ink
        error -> KozmosThemeTokens.semanticsEmotionDangerText
        // Full ink from the theme's tokens, as a card's title is, not
        // Material's onSurface.
        else -> KozmosInk.Default
    }

    val onClick = {
        trackEvent(com.kozmos.providers.KozmosAnalyticsEvent(component = "RadioGroup", eventName = "radio_selection_changed", properties = mapOf("value" to value.toString())))
        onOptionSelected(value)
    }
    val ring = when {
        !takesChoice -> KozmosDisabled.Edge
        selected -> selectedColor
        else -> unselectedColor
    }
    // Off, the dot is a step darker than the words, so the one chosen still shows.
    val dot = if (takesChoice) dotColor else KozmosDisabled.QuietInk

    if (variant != KozmosRadioGroupItemVariant.Default) {
        KozmosLogUntitledOption(variant, label)
        KozmosRadioBox(
            variant = variant,
            selected = selected,
            enabled = takesChoice,
            error = error,
            label = label,
            description = description,
            media = media,
            ring = ring,
            dot = dot,
            onClick = onClick,
            modifier = itemModifier,
            says = requiredWords
        )
        return
    }

    Row(
        modifier = itemModifier
            .fillMaxWidth()
            .heightIn(min = 44.dp)
            .selectable(
                selected = selected,
                enabled = takesChoice,
                onClick = onClick,
                role = Role.RadioButton
            ),
        // With a description the mark sits on the label's first line; the
        // row is one node, its label read first, the description after it.
        verticalAlignment = if (description != null) Alignment.Top else Alignment.CenterVertically
    ) {
        KozmosRadioMark(selected = selected, ring = ring, dot = dot, enabled = takesChoice)
        if (label != null || description != null) {
            Spacer(modifier = Modifier.width(KozmosDimensions.primitivesLayoutSpacing100))
            KozmosControlText(
                label = label,
                labelColor = labelColor,
                description = description,
                enabled = takesChoice
            )
        }
        // Required, said after its name; nothing is drawn (GAP-469).
        if (requiredWords != null) KozmosUnseenWords(requiredWords)
    }
}

/** How a radio option is drawn (GAP-158). */
enum class KozmosRadioGroupItemVariant {
    /** A ring and its label, in a row. */
    Default,

    /** A bordered card: media on top, then the ring beside a title and a description. */
    Card,

    /** A bordered tile, its media, title and description centred; chosen, a check in its top-end corner. */
    Tile
}

/**
 * A radio card or tile (GAP-158): one radio, named by its title, its
 * description read after it, its media drawn and never read. Chosen, its
 * edge is theme 600 at 2dp, drawn inside the box so nothing moves, and it
 * shows the dot (a card) or a check (a tile): never the colour alone.
 */
@Composable
private fun KozmosRadioBox(
    variant: KozmosRadioGroupItemVariant,
    selected: Boolean,
    enabled: Boolean,
    error: Boolean,
    label: String?,
    description: String?,
    media: (@Composable () -> Unit)?,
    ring: Color,
    dot: Color,
    onClick: () -> Unit,
    modifier: Modifier,
    says: String? = null
) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer)
    val edge = when {
        !enabled -> KozmosDisabled.Edge
        error -> KozmosThemeTokens.primitivesColorsEmotionalDanger600
        selected -> KozmosThemeTokens.primitivesColorsTheme600
        else -> KozmosThemeTokens.semanticsBorderSubtle
    }
    val edgeWidth = if (selected && enabled) 2.dp else 1.dp
    val titleColor = if (enabled) KozmosInk.Default else KozmosDisabled.Ink
    val mutedColor = if (enabled) KozmosThemeTokens.primitivesColorsForeground400 else KozmosDisabled.Ink
    Box(
        modifier = modifier
            // A card and a tile both fill the width they are given, a grid
            // cell or a weighted slot, as React's w-full and SwiftUI's do.
            .fillMaxWidth()
            .heightIn(min = if (variant == KozmosRadioGroupItemVariant.Tile) 96.dp else 44.dp)
            .clip(shape)
            .background(if (selected && !enabled) KozmosDisabled.Fill else Color.Transparent)
            .border(edgeWidth, edge, shape)
            .selectable(
                selected = selected,
                enabled = enabled,
                onClick = onClick,
                role = Role.RadioButton
            )
            .padding(KozmosDimensions.primitivesLayoutSpacing150)
    ) {
        if (variant == KozmosRadioGroupItemVariant.Card) {
            Column(verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)) {
                if (media != null) {
                    Box(
                        Modifier
                            .fillMaxWidth()
                            // Concentric with the card: its radius less its
                            // 12dp inset (docs/nested-radius.md).
                            .clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer - KozmosDimensions.primitivesLayoutSpacing150))
                            // Media is a picture as often as an icon, and a
                            // picture has no grey of ours: it is dimmed.
                            .alpha(KozmosDisabled.pictureAlpha(enabled))
                            .clearAndSetSemantics {}
                    ) {
                        // An icon given no tint of its own takes the theme's
                        // full ink, foreground/0, as React's text-foreground
                        // does: Material's content colour was black on the
                        // dark surface, and the icon vanished.
                        CompositionLocalProvider(LocalContentColor provides KozmosInk.Default) { media() }
                    }
                }
                Row(verticalAlignment = Alignment.Top) {
                    KozmosRadioMark(selected = selected, ring = ring, dot = dot, enabled = enabled)
                    Spacer(Modifier.width(KozmosDimensions.primitivesLayoutSpacing100))
                    Column(
                        modifier = Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing25),
                        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing25)
                    ) {
                        if (label != null) {
                            Text(text = label, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium, color = titleColor)
                        }
                        if (description != null) {
                            Text(text = description, style = MaterialTheme.typography.bodyMedium, color = mutedColor)
                        }
                    }
                }
            }
        } else {
            Column(
                modifier = Modifier.align(Alignment.Center),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50)
            ) {
                if (media != null) {
                    Box(Modifier.alpha(KozmosDisabled.pictureAlpha(enabled)).clearAndSetSemantics {}) {
                        // A tile's icon: full ink, theme 600 when chosen, as
                        // SwiftUI's and React's are.
                        val ink = if (selected && enabled) KozmosThemeTokens.primitivesColorsTheme600 else KozmosInk.Default
                        CompositionLocalProvider(LocalContentColor provides ink) { media() }
                    }
                }
                if (label != null) {
                    Text(text = label, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium, color = titleColor, textAlign = TextAlign.Center)
                }
                if (description != null) {
                    Text(text = description, style = MaterialTheme.typography.bodySmall, color = mutedColor, textAlign = TextAlign.Center)
                }
            }
            if (selected) {
                // The check is the chosen tile's mark beside its edge: drawn,
                // never read, as the node already says it is selected. The
                // box's 12dp pad less 4 puts it 8dp in from the corner.
                Box(
                    Modifier
                        .align(Alignment.TopEnd)
                        .offset(x = KozmosDimensions.primitivesLayoutSpacing50, y = -KozmosDimensions.primitivesLayoutSpacing50)
                        .size(20.dp)
                        .background(
                            when {
                                // On the tile's disabled fill, so a step darker.
                                !enabled -> KozmosDisabled.FillOnFill
                                error -> KozmosThemeTokens.primitivesColorsEmotionalDanger600
                                else -> KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle
                            },
                            CircleShape
                        )
                        .clearAndSetSemantics {},
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = KozmosPointrIcons.Check,
                        contentDescription = null,
                        tint = if (enabled) KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle else KozmosDisabled.Ink,
                        modifier = Modifier.size(14.dp)
                    )
                }
            }
        }
        // Required, said after its name and description; nothing is drawn
        // (GAP-469).
        if (says != null) KozmosUnseenWords(says)
    }
}

/**
 * The radio itself, drawn to Material's RadioButton measure — a 20dp ring
 * with 2dp above and below it, its line 1 as every control's, its 10dp dot growing in over 100ms — because Material's
 * draws its ring and its dot in one colour, and decision 59 tells them apart:
 * the ring is a border, the dot a fill. Like Material's with no `onClick`, it
 * has no semantics of its own: the row it sits in is the selectable.
 */
@Composable
private fun KozmosRadioMark(selected: Boolean, ring: Color, dot: Color, enabled: Boolean) {
    val fill = if (selected && !enabled) KozmosDisabled.Fill else Color.Transparent
    val dotRadius by animateDpAsState(if (selected) 5.dp else 0.dp, kozmosMoving(tween(100)), label = "kozmos-radio-dot")
    val ringColor by animateColorAsState(ring, kozmosMoving(tween(100)), label = "kozmos-radio-ring")
    val dotColor by animateColorAsState(dot, kozmosMoving(tween(100)), label = "kozmos-radio-dot-colour")
    Canvas(Modifier.wrapContentSize(Alignment.Center).padding(vertical = 2.dp).requiredSize(20.dp)) {
        val stroke = 1.dp.toPx()
        drawCircle(fill, radius = 10.dp.toPx() - stroke / 2)
        drawCircle(ringColor, radius = 10.dp.toPx() - stroke / 2, style = Stroke(stroke))
        if (dotRadius > 0.dp) drawCircle(dotColor, radius = dotRadius.toPx())
    }
}

/**
 * GAP-158: a card or tile with no title is named by nothing but its words.
 * The message for one drawn as [variant] with [label], or null.
 */
internal fun kozmosUntitledOptionWarning(variant: KozmosRadioGroupItemVariant, label: String?): String? {
    if (variant == KozmosRadioGroupItemVariant.Default || !label.isNullOrEmpty()) return null
    val kind = if (variant == KozmosRadioGroupItemVariant.Card) "card" else "tile"
    return "KozmosRadioGroupItem: a $kind has no label, so TalkBack names it by its description or by nothing. " +
        "Pass label, or Modifier.semantics { contentDescription = ... } for an icon-only tile."
}

private val kozmosUntitledOptionLogged = java.util.concurrent.atomic.AtomicBoolean(false)

/** Logs [kozmosUntitledOptionWarning] once, only in a debuggable app. */
@Composable
private fun KozmosLogUntitledOption(variant: KozmosRadioGroupItemVariant, label: String?) {
    val context = androidx.compose.ui.platform.LocalContext.current
    androidx.compose.runtime.LaunchedEffect(variant, label) {
        val debuggable = (context.applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0
        val message = kozmosUntitledOptionWarning(variant, label) ?: return@LaunchedEffect
        if (debuggable && kozmosUntitledOptionLogged.compareAndSet(false, true)) {
            android.util.Log.w("Kozmos", message)
        }
    }
}
