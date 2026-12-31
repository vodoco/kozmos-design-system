package com.kozmos.components.chip

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.KozmosEmotion
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.kozmosTextStyle
import com.kozmos.components.icon.KozmosPointrIcons

enum class KozmosChipVariant {
    Neutral, Brand, Destructive
}

enum class KozmosChipSize {
    Sm, Default, Lg
}

/**
 * A compact filter, category or removable value.
 *
 * With [onClick] the chip is a button that TalkBack hears as selected or not
 * selected, as React's `aria-pressed` says it (review finding N4): selection
 * used to change only its colours. Without it the chip is a tag — it says
 * what a place is, it is not a choice — and is text, whatever its colours.
 * [onRemove] adds a remove button of its own, named by the chip. Disabled,
 * both are read as disabled and neither runs, however it is pressed.
 */
@Composable
fun KozmosChip(
    text: String,
    modifier: Modifier = Modifier,
    variant: KozmosChipVariant = KozmosChipVariant.Neutral,
    size: KozmosChipSize = KozmosChipSize.Default,
    selected: Boolean = false,
    active: Boolean? = null,
    enabled: Boolean = true,
    leadingIcon: (@Composable () -> Unit)? = null,
    onRemove: (() -> Unit)? = null,
    onClick: (() -> Unit)? = null
) = KozmosChip(
    text = text, modifier = modifier, variant = variant, size = size,
    selected = selected, active = active, enabled = enabled, leadingIcon = leadingIcon,
    onRemove = onRemove, removeLabel = "Remove $text", onClick = onClick
)

/**
 * Localized form of [KozmosChip]. [removeLabel] names the remove button in full.
 * The original overload preserves positional arguments and trailing onClick lambdas.
 */
@Composable
fun KozmosChip(
    text: String,
    modifier: Modifier = Modifier,
    variant: KozmosChipVariant = KozmosChipVariant.Neutral,
    size: KozmosChipSize = KozmosChipSize.Default,
    selected: Boolean = false,
    active: Boolean? = null,
    enabled: Boolean = true,
    leadingIcon: (@Composable () -> Unit)? = null,
    onRemove: (() -> Unit)? = null,
    removeLabel: String,
    onClick: (() -> Unit)? = null
) = ChipBody(
    text = text, modifier = modifier, variant = variant, size = size, selected = selected,
    active = active, enabled = enabled, leadingIcon = leadingIcon, onRemove = onRemove,
    removeLabel = removeLabel, emotion = null, onClick = onClick
)

/**
 * [KozmosChip] in one of Tag's six emotions (decision 200, GAP-170), selected
 * and removable included. Set, [emotion] decides the colour whatever the
 * [variant]; null draws the variant as it always has. The variants read as
 * emotions this way: [KozmosChipVariant.Neutral] is [KozmosEmotion.Neutral],
 * [KozmosChipVariant.Brand] [KozmosEmotion.Themed] and [KozmosChipVariant.Destructive]
 * [KozmosEmotion.Danger], each keeping its own drawing.
 *
 * At rest the chip is the emotion's surface, its words, icon and remove in
 * the emotion's onSurface, edged 1 in the emotion's text colour; selected it
 * is filled with the emotion's text colour, edged in it, its ink the page's
 * background (background/0), so both clear 4.5:1 in both themes. A form of
 * its own, with [emotion] second, so the other forms' positional arguments
 * and trailing onClick keep their meaning.
 */
@Composable
fun KozmosChip(
    text: String,
    emotion: KozmosEmotion?,
    modifier: Modifier = Modifier,
    variant: KozmosChipVariant = KozmosChipVariant.Neutral,
    size: KozmosChipSize = KozmosChipSize.Default,
    selected: Boolean = false,
    active: Boolean? = null,
    enabled: Boolean = true,
    leadingIcon: (@Composable () -> Unit)? = null,
    onRemove: (() -> Unit)? = null,
    removeLabel: String = "Remove $text",
    onClick: (() -> Unit)? = null
) = ChipBody(
    text = text, modifier = modifier, variant = variant, size = size, selected = selected,
    active = active, enabled = enabled, leadingIcon = leadingIcon, onRemove = onRemove,
    removeLabel = removeLabel, emotion = emotion, onClick = onClick
)

/**
 * A [KozmosChip] that stands for [value] (GAP-413). In a [KozmosChipGroup]
 * of [KozmosChipGroupSelectionMode.Single] it is one option of the choice, a
 * radio to TalkBack: chosen while the group's value is its own, and pressing
 * it asks the group for it, then calls [onClick]. The group says what is
 * chosen, so [selected] and [active] are not read there, and an option has no
 * remove. In any other group, or none, it is the chip it was. A form of its
 * own, with [value] second, so the other forms' arguments keep their meaning.
 */
@Composable
fun KozmosChip(
    text: String,
    value: String,
    modifier: Modifier = Modifier,
    variant: KozmosChipVariant = KozmosChipVariant.Neutral,
    size: KozmosChipSize = KozmosChipSize.Default,
    selected: Boolean = false,
    active: Boolean? = null,
    enabled: Boolean = true,
    leadingIcon: (@Composable () -> Unit)? = null,
    onRemove: (() -> Unit)? = null,
    removeLabel: String = "Remove $text",
    emotion: KozmosEmotion? = null,
    onClick: (() -> Unit)? = null
) {
    val choice = LocalChipChoice.current
    val choose: () -> Unit = {
        // A second press keeps the choice, and the group is not asked again.
        if (choice?.value != value) choice?.onValueChange?.invoke(value)
        onClick?.invoke()
    }
    // An option is pressed on its own edge, not inside it as a toggle is: the
    // group counts the options that stand in it, and TalkBack says "1 of 3".
    val option = if (choice == null) Modifier else Modifier.clip(RoundedCornerShape(percent = 50)).selectable(
        selected = choice.value == value,
        enabled = enabled,
        role = Role.RadioButton,
        onClick = { if (enabled) choose() }
    )
    ChipBody(
        text = text, modifier = modifier.then(option), variant = variant, size = size,
        selected = if (choice == null) selected else choice.value == value,
        active = if (choice == null) active else null,
        enabled = enabled, leadingIcon = leadingIcon,
        onRemove = if (choice == null) onRemove else null,
        removeLabel = removeLabel, emotion = emotion,
        onClick = if (choice == null) onClick else null
    )
}

@Composable
private fun ChipBody(
    text: String,
    modifier: Modifier,
    variant: KozmosChipVariant,
    size: KozmosChipSize,
    selected: Boolean,
    active: Boolean?,
    enabled: Boolean,
    leadingIcon: (@Composable () -> Unit)?,
    onRemove: (() -> Unit)?,
    removeLabel: String,
    emotion: KozmosEmotion?,
    onClick: (() -> Unit)?,
    /** In a read-only field: not to be removed, and its words still the field's value. */
    readOnly: Boolean = false
) {
    val isSelected = active ?: selected
    val colors = when {
        // One grey, whatever it was in (decision 301): last of its own, over
        // every variant and emotion.
        !enabled -> chipDisabledColors(isSelected, readOnly)
        emotion != null -> chipEmotionColors(emotion = emotion, selected = isSelected)
        else -> chipColors(variant = variant, selected = isSelected)
    }
    val metrics = chipMetrics(size)

    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(percent = 50),
        color = colors.container,
        contentColor = colors.content,
        border = BorderStroke(ChipEdge, colors.border)
    ) {
        ChipLine(
            modifier = Modifier
                .heightIn(min = metrics.minHeight)
                .then(
                    if (onClick != null) {
                        // A button with a state, as the details card's
                        // favourite and save toggles are. The handler checks
                        // enabled itself: the click Compose 1.6 puts in a
                        // disabled node's semantics still runs it.
                        Modifier.selectable(
                            selected = isSelected,
                            enabled = enabled,
                            role = Role.Button,
                            onClick = { if (enabled) onClick() }
                        )
                    } else {
                        Modifier
                    }
                )
                // The ends (decision 238): a leading icon and the remove
                // disc sit concentric with the pill's round end, as far from
                // the end as from the top and bottom, (height − their size)
                // / 2. Words keep the size's padding, inside the line.
                .padding(
                    start = if (leadingIcon != null) (metrics.minHeight - KozmosDimensions.primitivesLayoutSizing200) / 2 else metrics.horizontalPadding + ChipEdge,
                    end = if (onRemove != null) (metrics.minHeight - KozmosDimensions.primitivesLayoutSizing300) / 2 else metrics.horizontalPadding + ChipEdge,
                    top = metrics.verticalPadding,
                    bottom = metrics.verticalPadding
                )
        ) {
            if (leadingIcon != null) {
                Box(
                    modifier = Modifier.size(KozmosDimensions.primitivesLayoutSizing200),
                    contentAlignment = Alignment.Center
                ) {
                    leadingIcon()
                }
                Spacer(modifier = Modifier.width(KozmosDimensions.primitivesLayoutSpacing75))
            }

            // The words take what the icon and the remove leave, and end in an
            // ellipsis there (ChipLine). In a Row, measured first with the
            // whole width, a long label took all of it and left the remove no
            // width: in a narrow field a chosen chip had no remove to press
            // (#537's audit, where React's chip ran under MultiSelect's clear).
            Text(
                text = text,
                modifier = Modifier.layoutId(ChipLabel),
                color = colors.content,
                style = kozmosTextStyle(metrics.fontSize),
                fontWeight = FontWeight.Medium,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )

            if (onRemove != null) {
                Spacer(modifier = Modifier.width(KozmosDimensions.primitivesLayoutSpacing50))
                Box(
                    modifier = Modifier
                        .size(KozmosDimensions.primitivesLayoutSizing300)
                        .clip(CircleShape)
                        .clickable(enabled = enabled, role = Role.Button) { if (enabled) onRemove() },
                    contentAlignment = Alignment.Center
                ) {
                    // Pointr's x-close at 12, as the web's (decision 253).
                    Icon(
                        imageVector = KozmosPointrIcons.XClose,
                        contentDescription = removeLabel,
                        modifier = Modifier.size(12.dp),
                        tint = colors.remove
                    )
                }
            }
        }
    }
}

private const val ChipLabel = "chip-label"

/** A chip's line, drawn inside its height. */
private val ChipEdge = 1.dp

/**
 * A chip's line: its icon, its words and its remove, side by side and
 * centred across it, as a Row lays them out, except that the words are
 * measured last, in what the rest leave. So a chip narrower than its words
 * keeps its remove whole and its words end in their ellipsis; with no bound
 * on the width (a row that scrolls sideways) the words are drawn whole. A
 * Row's weight cannot say that: it measures a weighted child of an unbounded
 * Row to nothing.
 */
@Composable
private fun ChipLine(modifier: Modifier, content: @Composable () -> Unit) {
    Layout(content = content, modifier = modifier) { measurables, constraints ->
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val others = measurables.filter { it.layoutId != ChipLabel }.map { it to it.measure(loose) }.toMap()
        val taken = others.values.sumOf { it.width }
        val label = measurables.firstOrNull { it.layoutId == ChipLabel }?.measure(
            if (loose.hasBoundedWidth) loose.copy(maxWidth = (loose.maxWidth - taken).coerceAtLeast(0)) else loose
        )
        val placeables = measurables.map { if (it.layoutId == ChipLabel) label!! else others.getValue(it) }
        val width = (taken + (label?.width ?: 0)).coerceIn(constraints.minWidth, constraints.maxWidth)
        val height = (placeables.maxOfOrNull { it.height } ?: 0).coerceIn(constraints.minHeight, constraints.maxHeight)
        layout(width, height) {
            var x = 0
            for (placeable in placeables) {
                placeable.placeRelative(x, Alignment.CenterVertically.align(placeable.height, height))
                x += placeable.width
            }
        }
    }
}

/**
 * What the chips of a [KozmosChipGroup] are together, React's
 * `selectionMode`: [Multiple], the default, chips that each answer for
 * themselves; [Single], one choice of several.
 */
enum class KozmosChipGroupSelectionMode { Multiple, Single }

/** The choice a chip with a value is an option of. */
@Immutable
private class ChipChoice(val value: String?, val onValueChange: ((String) -> Unit)?)

private val LocalChipChoice = compositionLocalOf<ChipChoice?> { null }

/**
 * Chips side by side, on to the next row where they do not fit: 8 apart, and
 * 16 between rows, which leaves a finger Android's 48 on each 32 tall chip.
 *
 * In [KozmosChipGroupSelectionMode.Single] its chips are one choice
 * (GAP-413): give each a value, hold the chosen one in [value], null for
 * none, and take a new one from [onValueChange]. A press on the chosen chip
 * keeps it. Name the choice with `Modifier.semantics { contentDescription }`.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun KozmosChipGroup(
    modifier: Modifier = Modifier,
    horizontalSpacing: Dp = KozmosDimensions.primitivesLayoutSpacing100,
    verticalSpacing: Dp = KozmosDimensions.primitivesLayoutSpacing200,
    // Before the content, so a trailing lambda is still the content.
    selectionMode: KozmosChipGroupSelectionMode = KozmosChipGroupSelectionMode.Multiple,
    value: String? = null,
    onValueChange: ((String) -> Unit)? = null,
    content: @Composable () -> Unit
) {
    val single = selectionMode == KozmosChipGroupSelectionMode.Single
    FlowRow(
        modifier = if (single) modifier.selectableGroup() else modifier,
        horizontalArrangement = Arrangement.spacedBy(horizontalSpacing),
        verticalArrangement = Arrangement.spacedBy(verticalSpacing)
    ) {
        CompositionLocalProvider(LocalChipChoice provides if (single) ChipChoice(value, onValueChange) else null, content)
    }
}

/** The call as it was before `selectionMode`: one that passes all of it by position still compiles. */
@Composable
fun KozmosChipGroup(
    modifier: Modifier,
    horizontalSpacing: Dp,
    verticalSpacing: Dp,
    content: @Composable () -> Unit
) = KozmosChipGroup(modifier, horizontalSpacing, verticalSpacing, KozmosChipGroupSelectionMode.Multiple, null, null, content)

private data class ChipColors(
    val container: Color,
    val content: Color,
    val border: Color,
    val remove: Color = content
)

private data class ChipMetrics(
    val horizontalPadding: Dp,
    val verticalPadding: Dp,
    val minHeight: Dp,
    val fontSize: androidx.compose.ui.unit.TextUnit
)

/**
 * A chip's colours with no emotion. Destructive is React's recipe
 * (`packages/react/src/recipes/chip.ts`, decision 256), read through to the
 * token: at rest the danger fill, danger 600, at 10 %, edged in it at 30 %,
 * under danger's onSurface (`bg-destructive/10 border-destructive/30`; it was
 * danger 0 edged in danger 200 under the Button's danger words); selected the
 * danger fill itself, edged in it, under foreground/1000 (it was the Button's
 * danger fill, danger 700).
 */
@Composable
@ReadOnlyComposable
private fun chipColors(variant: KozmosChipVariant, selected: Boolean): ChipColors {
    if (selected) {
        return when (variant) {
            KozmosChipVariant.Destructive -> ChipColors(
                container = KozmosThemeTokens.primitivesColorsEmotionalDanger600,
                content = KozmosThemeTokens.primitivesColorsForeground1000,
                border = KozmosThemeTokens.primitivesColorsEmotionalDanger600
            )
            KozmosChipVariant.Neutral,
            KozmosChipVariant.Brand -> ChipColors(
                container = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle,
                content = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle,
                border = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle
            )
        }
    }

    return when (variant) {
        KozmosChipVariant.Neutral -> ChipColors(
            container = KozmosThemeTokens.primitivesColorsBackground0,
            content = KozmosInk.Default,
            border = KozmosThemeTokens.semanticsBorderSubtle
        )
        KozmosChipVariant.Brand -> ChipColors(
            container = KozmosThemeTokens.primitivesColorsTheme0,
            content = KozmosThemeTokens.primitivesColorsTheme700,
            border = KozmosThemeTokens.primitivesColorsTheme200
        )
        KozmosChipVariant.Destructive -> ChipColors(
            container = KozmosThemeTokens.primitivesColorsEmotionalDanger600.copy(alpha = 0.1f),
            content = KozmosThemeTokens.semanticsEmotionDangerOnsurface,
            border = KozmosThemeTokens.primitivesColorsEmotionalDanger600.copy(alpha = 0.3f)
        )
    }
}

/**
 * A chip in an emotion (decision 200): at rest the emotion's surface under
 * its onSurface, edged in the emotion's text colour; selected the text colour
 * filled, under the page's background, which clears 4.5:1 on it because the
 * text colour is chosen to clear 4.5:1 on the page.
 */
@Composable
private fun chipEmotionColors(emotion: KozmosEmotion, selected: Boolean): ChipColors =
    if (selected) {
        ChipColors(
            container = emotion.text,
            content = KozmosThemeTokens.primitivesColorsBackground0,
            border = emotion.text
        )
    } else {
        ChipColors(
            container = emotion.surface,
            content = emotion.onSurface,
            border = emotion.text
        )
    }

/** A chip that cannot be pressed or removed: the page's own, or the disabled fill where it is chosen. */
@Composable
@ReadOnlyComposable
private fun chipDisabledColors(selected: Boolean, readOnly: Boolean): ChipColors = ChipColors(
    container = if (selected) KozmosDisabled.Fill else KozmosThemeTokens.primitivesColorsBackground0,
    content = if (readOnly) KozmosInk.Default else KozmosDisabled.Ink,
    border = KozmosDisabled.Edge,
    remove = KozmosDisabled.Ink
)

/**
 * A choice in MultiSelect's or ChipInput's field. The field's own state is the
 * chip's: disabled it is grey, and read-only its words stay in full ink, as
 * the field's value (decision 310), and its remove grey.
 */
@Composable
internal fun KozmosFieldChip(
    text: String,
    enabled: Boolean,
    readOnly: Boolean,
    removeLabel: String = "Remove $text",
    onRemove: () -> Unit
) = ChipBody(
    text = text, modifier = Modifier, variant = KozmosChipVariant.Neutral, size = KozmosChipSize.Sm, selected = true,
    active = null, enabled = enabled && !readOnly, leadingIcon = null, onRemove = onRemove, removeLabel = removeLabel,
    emotion = null, onClick = null, readOnly = enabled && readOnly
)

/** How far a chip's words stand from the line at its ends, 12, 16 and 20, as Figma's and the web's do; its icon and its remove are [ChipBody]'s. */
private fun chipMetrics(size: KozmosChipSize): ChipMetrics = when (size) {
    KozmosChipSize.Sm -> ChipMetrics(
        horizontalPadding = KozmosDimensions.primitivesLayoutSpacing150,
        verticalPadding = 0.dp,
        minHeight = 28.dp,
        fontSize = 12.sp
    )
    KozmosChipSize.Default -> ChipMetrics(
        horizontalPadding = KozmosDimensions.primitivesLayoutSpacing200,
        verticalPadding = 0.dp,
        minHeight = 32.dp,
        fontSize = 14.sp
    )
    KozmosChipSize.Lg -> ChipMetrics(
        horizontalPadding = 20.dp,
        verticalPadding = 0.dp,
        minHeight = 36.dp,
        fontSize = 14.sp
    )
}

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@Deprecated("Renamed KozmosChipVariant (decision 274)", ReplaceWith("KozmosChipVariant"))
typealias ChipVariant = KozmosChipVariant

@Deprecated("Renamed KozmosChipSize (decision 274)", ReplaceWith("KozmosChipSize"))
typealias ChipSize = KozmosChipSize
