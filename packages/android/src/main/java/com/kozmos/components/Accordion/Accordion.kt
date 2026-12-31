package com.kozmos.components.accordion

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.spring
import androidx.compose.animation.expandIn
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.PressInteraction
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Divider
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.motion.KozmosTransitions
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import com.kozmos.components.spinner.KozmosSpinner
import com.kozmos.components.spinner.KozmosSpinnerSize
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.kozmosTextStyle
import kotlinx.coroutines.flow.filterNot

/**
 * How an accordion's sections are drawn, mirroring React's `variant`. Boxed
 * (decision 149) draws each header as a box of its own, 8 apart: a hairline
 * while closed and a fill of theme 900 while open, with the section's content
 * in the page's flow under it.
 */
enum class KozmosAccordionVariant(val value: String) {
    Default("default"),
    Boxed("boxed")
}

private val LocalAccordionVariant = staticCompositionLocalOf { KozmosAccordionVariant.Default }
private val LocalAccordionItemDisabled = staticCompositionLocalOf { false }

/** Whether a trigger is in a [KozmosAccordionItem], which draws the rule under it and its content. */
private val LocalAccordionInItem = staticCompositionLocalOf { false }

/** Whether pressing the open one of a KozmosAccordion's triggers closes it. */
private val LocalAccordionCollapsible = staticCompositionLocalOf { true }

/**
 * [collapsible], true, lets a press on the open section's header close it, so
 * that none is open. False (GAP-403) keeps it open until another is opened, as
 * React's single Accordion does unless it is given `collapsible`: its header is
 * drawn as it was and keeps its focus, a press on it does nothing, and
 * TalkBack hears that it is open and cannot be pressed. It is not read where
 * several can be open at once, by a trigger with `selectedValues`.
 */
@Composable
fun KozmosAccordion(
    modifier: Modifier = Modifier,
    variant: KozmosAccordionVariant = KozmosAccordionVariant.Default,
    collapsible: Boolean = true,
    content: @Composable ColumnScope.() -> Unit
) {
    val boxed = variant == KozmosAccordionVariant.Boxed
    CompositionLocalProvider(LocalAccordionVariant provides variant, LocalAccordionCollapsible provides collapsible) {
        Column(
            modifier = modifier,
            verticalArrangement = if (boxed) {
                Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
            } else {
                Arrangement.Top
            }
        ) {
            content()
        }
    }
}

/** The signature before `collapsible` (GAP-403), kept for a call that gives every argument by its place. */
@Composable
fun KozmosAccordion(modifier: Modifier, variant: KozmosAccordionVariant, content: @Composable ColumnScope.() -> Unit) =
    KozmosAccordion(modifier, variant, collapsible = true, content = content)

/**
 * [disabled] takes no press on the item's trigger, as React's item does: its
 * content is left alone, so an open item stays open and its fields live.
 */
@Composable
fun KozmosAccordionItem(
    modifier: Modifier = Modifier,
    disabled: Boolean = false,
    content: @Composable ColumnScope.() -> Unit
) {
    CompositionLocalProvider(LocalAccordionItemDisabled provides disabled, LocalAccordionInItem provides true) {
        Column(modifier = modifier) {
            content()
            // Under the title and its open answer, not between the two.
            if (LocalAccordionVariant.current == KozmosAccordionVariant.Default) {
                Divider(color = KozmosThemeTokens.semanticsBorderSubtle)
            }
        }
    }
}

/**
 * [label] and [icon] are drawn by the boxed form alone: the small line over
 * the title, the product's words, and the mark at the start, 20 square,
 * decoration to TalkBack. [loading] draws a spinner where the chevron is and
 * disables the trigger while it is set, in either form, and TalkBack reads
 * [loadingLabel] as the trigger's state: Compose has no busy state to set.
 * [expandedLabel] is read so on the open trigger of a KozmosAccordion that is
 * not `collapsible`: TalkBack hears "expanded" from the collapse a trigger
 * offers, and that one offers none.
 */
@Composable
fun KozmosAccordionTrigger(
    value: String,
    selectedValue: String?,
    onValueChange: (String?) -> Unit,
    title: String,
    modifier: Modifier = Modifier,
    label: String? = null,
    icon: (@Composable () -> Unit)? = null,
    loading: Boolean = false,
    loadingLabel: String = "Loading",
    expandedLabel: String = "Expanded"
) = AccordionTrigger(
    value = value,
    isExpanded = value == selectedValue,
    onExpandedChange = { onValueChange(if (it) value else null) },
    staysOpen = !LocalAccordionCollapsible.current,
    title = title,
    modifier = modifier,
    label = label,
    icon = icon,
    loading = loading,
    loadingLabel = loadingLabel,
    expandedLabel = expandedLabel
)

/**
 * A trigger where several sections can be open at once (GAP-403), React's
 * `type="multiple"`: [selectedValues] are the ones that are, which every
 * trigger and every content of the KozmosAccordion takes, and [onValuesChange]
 * is given the whole new set, with this trigger's [value] in it or out of it.
 */
@Composable
fun KozmosAccordionTrigger(
    value: String,
    selectedValues: Set<String>,
    onValuesChange: (Set<String>) -> Unit,
    title: String,
    modifier: Modifier = Modifier,
    label: String? = null,
    icon: (@Composable () -> Unit)? = null,
    loading: Boolean = false,
    loadingLabel: String = "Loading"
) = AccordionTrigger(
    value = value,
    isExpanded = value in selectedValues,
    onExpandedChange = { onValuesChange(if (it) selectedValues + value else selectedValues - value) },
    staysOpen = false,
    title = title,
    modifier = modifier,
    label = label,
    icon = icon,
    loading = loading,
    loadingLabel = loadingLabel,
    expandedLabel = null
)

@Composable
private fun AccordionTrigger(
    value: String,
    isExpanded: Boolean,
    onExpandedChange: (Boolean) -> Unit,
    /** Whether, once open, a press leaves it so. */
    staysOpen: Boolean,
    title: String,
    modifier: Modifier,
    label: String?,
    icon: (@Composable () -> Unit)?,
    loading: Boolean,
    loadingLabel: String,
    expandedLabel: String?
) {
    val trackEvent = com.kozmos.providers.LocalKozmosAnalytics.current
    val inert = loading || LocalAccordionItemDisabled.current
    val boxed = LocalAccordionVariant.current == KozmosAccordionVariant.Boxed
    val animationsOn = rememberKozmosAnimationsOn()
    val rotation by animateFloatAsState(
        if (isExpanded) 180f else 0f,
        animationSpec = if (animationsOn) spring() else snap(),
        label = "rotation"
    )
    // Guarded here as well as by `enabled`: in Compose 1.6 a disabled node's
    // semantics click still runs its handler.
    val held = staysOpen && isExpanded
    val toggle = toggle@{
        if (inert || held) return@toggle
        if (!isExpanded) {
            trackEvent(com.kozmos.providers.KozmosAnalyticsEvent(component = "Accordion", eventName = "accordion_toggled", properties = mapOf("value" to value.toString())))
            onExpandedChange(true)
        } else {
            onExpandedChange(false)
        }
    }
    // A button that says whether its panel is open, as React's trigger with
    // `aria-expanded`: TalkBack reads the expand it offers while closed, and
    // the collapse while open, as the trigger's state, in the visitor's own
    // language. Disabled or loading it offers neither: `enabled` says it is
    // disabled, and loading says so in the product's words.
    // A heading too, as React's trigger sits in an h3 (decision 270): a
    // TalkBack reader moving by headings finds each section. Compose's
    // heading has no rank, so React's `headingLevel` has nothing to set
    // (decision 263).
    val press = if (staysOpen) {
        // The one that stays open still takes the focus, which a trigger that
        // is not enabled would let go of as it opened, and shows it; it draws
        // no press, as it does nothing with one.
        val source = remember { MutableInteractionSource() }
        val quiet by rememberUpdatedState(held)
        val shown = remember(source) { QuietPresses(source) { quiet } }
        Modifier
            .indication(shown, LocalIndication.current)
            .clickable(source, indication = null, enabled = !inert, role = Role.Button, onClick = toggle)
    } else {
        Modifier.clickable(enabled = !inert, role = Role.Button, onClick = toggle)
    }
    val trigger = Modifier
        .fillMaxWidth()
        .then(press)
        .semantics {
            heading()
            if (loading) stateDescription = loadingLabel
            if (inert) return@semantics
            if (held) {
                disabled()
                if (expandedLabel != null) stateDescription = expandedLabel
                return@semantics
            }
            if (isExpanded) {
                collapse { toggle(); true }
            } else {
                expand { toggle(); true }
            }
        }

    if (boxed) {
        KozmosAccordionBoxedRow(
            modifier = modifier,
            trigger = trigger,
            title = title,
            label = label,
            icon = icon,
            loading = loading,
            inert = inert,
            filled = isExpanded && !inert,
            rotation = rotation
        )
        return
    }

    // A row that takes no press, disabled or loading, is grey (decision 301).
    val ink = if (inert) KozmosDisabled.Ink else KozmosInk.Default
    Column(modifier = modifier) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            // The page's own edge at both ends, as React's `py-4`.
            modifier = trigger.padding(vertical = KozmosDimensions.primitivesLayoutSpacing200)
        ) {
            Text(
                text = title,
                // The answer's size, told from it by its weight and its ink.
                style = kozmosTextStyle(14.sp, weight = FontWeight.Medium),
                color = ink,
                modifier = Modifier.weight(1f)
            )
            if (loading) {
                KozmosSpinner(
                    modifier = Modifier.clearAndSetSemantics {},
                    size = KozmosSpinnerSize.Sm,
                    color = ink
                )
            } else {
                // Decoration, as React's chevron: the state is the trigger's. It
                // was described "Expand" or "Collapse", fixed English that named
                // an action, not the state.
                Icon(
                    imageVector = KozmosPointrIcons.ChevronDown,
                    contentDescription = null,
                    tint = if (inert) ink else KozmosThemeTokens.primitivesColorsForeground400,
                    modifier = Modifier.size(16.dp).rotate(rotation)
                )
            }
        }
        if (!LocalAccordionInItem.current) Divider(color = KozmosThemeTokens.semanticsBorderSubtle)
    }
}

/** What [source] tells, its focus and the pointer over it, but for a press that comes while it is [quiet]. */
internal class QuietPresses(source: InteractionSource, quiet: () -> Boolean) : InteractionSource {
    override val interactions = source.interactions.filterNot { it is PressInteraction.Press && quiet() }
}

/**
 * The boxed form's header: 44 at least, as this platform's targets are and as
 * React's is at touch; the live page's 40 is compact's, which has no
 * counterpart here. 8 inside a hairline that stays, clear, while open, as
 * React's does, so nothing moves.
 */
@Composable
private fun KozmosAccordionBoxedRow(
    modifier: Modifier,
    trigger: Modifier,
    title: String,
    label: String?,
    icon: (@Composable () -> Unit)?,
    loading: Boolean,
    inert: Boolean,
    filled: Boolean,
    rotation: Float
) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    // Foreground 1000 on theme 900 turns over with the theme, so it reads in both.
    val ink = when {
        inert -> KozmosDisabled.Ink
        filled -> KozmosThemeTokens.primitivesColorsForeground1000
        else -> KozmosInk.Default
    }
    val labelInk = when {
        inert -> KozmosDisabled.Ink
        filled -> KozmosThemeTokens.primitivesColorsTheme300
        else -> KozmosThemeTokens.primitivesColorsForeground400
    }
    val fill = when {
        inert -> KozmosDisabled.Fill
        filled -> KozmosThemeTokens.primitivesColorsTheme900
        else -> KozmosThemeTokens.primitivesColorsBackground0
    }
    val edge = if (filled) Color.Transparent else KozmosThemeTokens.semanticsBorderSubtle
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
        modifier = modifier
            .fillMaxWidth()
            .defaultMinSize(minHeight = 44.dp)
            .clip(shape)
            .background(fill, shape)
            .border(1.dp, edge, shape)
            .then(trigger)
            .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing100 + 1.dp, vertical = 3.dp)
    ) {
        if (icon != null) {
            Box(
                modifier = Modifier.size(20.dp).clearAndSetSemantics {},
                contentAlignment = Alignment.Center
            ) {
                CompositionLocalProvider(LocalContentColor provides ink) { icon() }
            }
        }
        Column(modifier = Modifier.weight(1f)) {
            if (label != null) {
                Text(
                    text = label,
                    color = labelInk,
                    style = MaterialTheme.typography.bodySmall.copy(fontSize = 11.sp, lineHeight = 14.sp)
                )
            }
            Text(
                text = title,
                color = ink,
                style = MaterialTheme.typography.bodySmall.copy(
                    fontSize = 13.sp,
                    lineHeight = 17.5.sp,
                    fontWeight = FontWeight.Normal
                )
            )
        }
        if (loading) {
            KozmosSpinner(
                modifier = Modifier.clearAndSetSemantics {},
                dimension = 20.dp,
                color = ink
            )
        } else if (!inert) {
            Icon(
                imageVector = KozmosPointrIcons.ChevronDown,
                contentDescription = null,
                tint = ink,
                modifier = Modifier.size(20.dp).rotate(rotation)
            )
        }
    }
}

@Composable
fun KozmosAccordionContent(
    value: String,
    selectedValue: String?,
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit
) = AccordionContent(value == selectedValue, modifier, content)

/** The section under a trigger that is given [selectedValues], where several can be open at once (GAP-403). */
@Composable
fun KozmosAccordionContent(
    value: String,
    selectedValues: Set<String>,
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit
) = AccordionContent(value in selectedValues, modifier, content)

@Composable
private fun AccordionContent(isExpanded: Boolean, modifier: Modifier, content: @Composable () -> Unit) {
    if (LocalAccordionVariant.current == KozmosAccordionVariant.Boxed) {
        // In the page's flow under its header, 8 below it; still under reduced
        // motion, as React's is.
        val animationsOn = rememberKozmosAnimationsOn()
        AnimatedVisibility(
            visible = isExpanded,
            enter = if (animationsOn) expandVertically(KozmosTransitions.standard()) else EnterTransition.None,
            exit = if (animationsOn) shrinkVertically(KozmosTransitions.standard()) else ExitTransition.None
        ) {
            Column(modifier = modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing100)) {
                ProvideTextStyle(kozmosTextStyle(14.sp)) { content() }
            }
        }
        return
    }
    val animationsOn = rememberKozmosAnimationsOn()
    AnimatedVisibility(
        visible = isExpanded,
        enter = if (animationsOn) fadeIn() + expandIn() else EnterTransition.None,
        exit = if (animationsOn) shrinkOut() + fadeOut() else ExitTransition.None
    ) {
        // Level with the title and 16 over the rule, grey, 14 on 20, as React's.
        Column(modifier = modifier.fillMaxWidth().padding(bottom = KozmosDimensions.primitivesLayoutSpacing200)) {
            CompositionLocalProvider(LocalContentColor provides KozmosThemeTokens.primitivesColorsForeground400) {
                ProvideTextStyle(kozmosTextStyle(14.sp)) { content() }
            }
        }
    }
}
