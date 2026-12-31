package com.kozmos.components.toast

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.SnackbarData
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalAccessibilityManager
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.kozmos.components.drawer.takingNoHeight
import com.kozmos.components.notice.KozmosNoticeTarget
import com.kozmos.components.notice.targetReaching
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.components.icon.KozmosPointrIcons
import kotlin.time.Duration

/**
 * `toast()`'s tones, as React's (GAP-167): Notice's (Info, Warning,
 * Critical) with Success, and Neutral, the default, which draws no icon. A
 * toast keeps its surface, the background, whatever its tone: the tone is an
 * icon at the start, in the tone's text colour, which holds 3:1 on the
 * background in both themes. It says nothing to TalkBack: `live` does that,
 * which `toast()` sets from the tone.
 */
enum class KozmosToastTone { Neutral, Success, Info, Warning, Critical }

data class KozmosToastContent(
    val title: String,
    val description: String? = null,
    val actionText: String? = null,
    /**
     * The close button, shown the whole time the toast is, or left out: there
     * is no hover here, so it is React's `closeVisible = "always"` (GAP-268).
     */
    val showCloseButton: Boolean = true,
    /**
     * The close button's spoken name, as React's ToastClose `aria-label`.
     * English by default; a product that translates passes its own.
     */
    val closeLabel: String = "Dismiss notification",
    /** Its tone: an icon at the start, or none for [KozmosToastTone.Neutral], the default. */
    val tone: KozmosToastTone = KozmosToastTone.Neutral,
    /**
     * What TalkBack says of the action as it announces the toast, React's
     * `altText` (GAP-464): another way to do it, for who cannot reach the
     * button in time, "Save again from the place's card". The button keeps
     * [actionText] as its name.
     */
    val actionAltText: String? = null,
    /** Whether the action can be pressed: its words are grey while it cannot. */
    val actionEnabled: Boolean = true,
    /** Whether the close button can be pressed: its cross is grey while it cannot. */
    val closeEnabled: Boolean = true
)

@Composable
fun KozmosToast(
    hostState: SnackbarHostState,
    modifier: Modifier = Modifier,
    /**
     * The spoken name of each snackbar's close button. English by default; a
     * product that translates passes its own.
     */
    closeLabel: String = "Dismiss notification"
) {
    SnackbarHost(
        hostState = hostState,
        modifier = modifier
    ) { data ->
        KozmosSnackbarToast(data, closeLabel)
    }
}

@Composable
fun KozmosToast(
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    actionText: String? = null,
    showCloseButton: Boolean = true,
    onAction: (() -> Unit)? = null,
    onDismiss: (() -> Unit)? = null,
    /**
     * The close button's spoken name. English by default; a product that
     * translates passes its own. Last, so a call by position still compiles.
     */
    closeLabel: String = "Dismiss notification",
    /** Its tone, as `toast()`'s: an icon at the start, or none for Neutral, the default. */
    tone: KozmosToastTone = KozmosToastTone.Neutral,
    /**
     * How long it shows before [onDismiss] runs (GAP-464), as React's
     * `duration`: none, the default, and [Duration.INFINITE] leave it there. A press, a pointer
     * or focus on it stops the time, and TalkBack's users get the longer time
     * Android asks for them.
     */
    duration: Duration? = null,
    /** How TalkBack announces it, React's `type`: `foreground` is Assertive, the default, `background` Polite. */
    live: KozmosToastLive = KozmosToastLive.Assertive,
    /** What TalkBack says of the action as it announces the toast: [KozmosToastContent.actionAltText]. */
    actionAltText: String? = null,
    actionEnabled: Boolean = true,
    closeEnabled: Boolean = true
) {
    KozmosToast(
        content = KozmosToastContent(
            title = title,
            description = description,
            actionText = actionText,
            showCloseButton = showCloseButton,
            closeLabel = closeLabel,
            tone = tone,
            actionAltText = actionAltText,
            actionEnabled = actionEnabled,
            closeEnabled = closeEnabled
        ),
        modifier = modifier,
        onAction = onAction,
        onDismiss = onDismiss,
        duration = duration,
        live = live
    )
}

@Composable
fun KozmosToast(
    content: KozmosToastContent,
    modifier: Modifier = Modifier,
    onAction: (() -> Unit)? = null,
    onDismiss: (() -> Unit)? = null,
    /** How long it shows before [onDismiss] runs; none, and it stays (GAP-464). */
    duration: Duration? = null,
    /** How TalkBack announces it: Assertive, the default, interrupts. */
    live: KozmosToastLive = KozmosToastLive.Assertive
) {
    val pause = remember { ToastPause() }
    val dismissed by rememberUpdatedState(onDismiss)
    if (duration != null && duration.isFinite()) {
        val accessibility = LocalAccessibilityManager.current
        LaunchedEffect(duration) {
            if (toastTimeIsOver(duration, content.tone, accessibility) { pause.paused }) dismissed?.invoke()
        }
    }
    // Laid out in place, the toast announces itself: an assertive live
    // region, as React's default (foreground) Radix toast. TalkBack said
    // nothing when it appeared until 2026-10-21.
    KozmosToastSurface(
        content = content,
        modifier = if (duration == null) modifier else modifier.toastPauses(pause),
        onAction = onAction,
        onDismiss = onDismiss,
        live = live
    )
}

/** The signature before `duration` (GAP-464), kept for a call whose last closure is what closing it does. */
@Composable
fun KozmosToast(
    content: KozmosToastContent,
    modifier: Modifier = Modifier,
    onAction: (() -> Unit)? = null,
    onDismiss: (() -> Unit)?
) = KozmosToast(content, modifier, onAction, onDismiss, duration = null, live = KozmosToastLive.Assertive)

/** Each tone's icon, the web's glyph for it, and the tone's text colour. */
@Composable
private fun toneIcon(tone: KozmosToastTone): Pair<ImageVector, Color>? = when (tone) {
    KozmosToastTone.Neutral -> null
    KozmosToastTone.Success -> KozmosPointrIcons.Check to KozmosThemeTokens.semanticsEmotionSuccessText
    KozmosToastTone.Info -> KozmosPointrIcons.InfoCircle to KozmosThemeTokens.semanticsEmotionInformativeText
    KozmosToastTone.Warning -> KozmosPointrIcons.AlertTriangle to KozmosThemeTokens.semanticsEmotionAlertText
    KozmosToastTone.Critical -> KozmosPointrIcons.AlertCircle to KozmosThemeTokens.semanticsEmotionDangerText
}

/** A toast floats over content it does not belong to. */
internal val ToastShadow = KozmosShadowRole.Floating

/**
 * The toast as it is drawn, a [live] region: none through a host, as
 * Material's `SnackbarHost` already makes each toast one.
 *
 * TalkBack announces what is written on it. With a [label] said first, or an
 * action said in other words, its words are one node that says them all, and
 * the region (GAP-464); the buttons keep their own names after it.
 *
 * Every toast is drawn by this, so it says once that one is shown, as React's
 * does (GAP-648): none for one that waits its turn, and none of its words.
 */
@Composable
internal fun KozmosToastSurface(
    content: KozmosToastContent,
    modifier: Modifier,
    onAction: (() -> Unit)?,
    onDismiss: (() -> Unit)?,
    live: KozmosToastLive? = null,
    label: String? = null
) {
    val trackEvent = LocalKozmosAnalytics.current
    LaunchedEffect(Unit) { trackEvent(KozmosAnalyticsEvent(component = "Toast", eventName = "toast_shown")) }
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    val region = when (live) {
        KozmosToastLive.Assertive -> LiveRegionMode.Assertive
        KozmosToastLive.Polite -> LiveRegionMode.Polite
        null -> null
    }
    val inOtherWords = content.actionAltText.takeIf { content.actionText != null && onAction != null }
    val said = if (label == null && inOtherWords == null) null
        else listOfNotNull(label, content.title, content.description, inOtherWords).joinToString(", ")
    Surface(
        modifier = modifier
            .then(if (region != null && said == null) Modifier.semantics { liveRegion = region } else Modifier)
            .widthIn(min = 320.dp, max = 420.dp).kozmosShadow(ToastShadow, shape),
        shape = shape,
        color = KozmosThemeTokens.primitivesColorsBackground0,
        border = BorderStroke(1.dp, KozmosThemeTokens.semanticsBorderSubtle)
    ) {
        val action = content.actionText.takeIf { onAction != null }
        val close = content.showCloseButton && onDismiss != null
        // 24 over the words and under them, as React's (decision 306): the
        // action's and the close's targets reach past the row, into it.
        Row(
            modifier = Modifier.padding(
                start = KozmosDimensions.primitivesLayoutSpacing300,
                top = KozmosDimensions.primitivesLayoutSpacing300,
                // The cross ends 24 in, as the words start: the rest is its target's.
                end = KozmosDimensions.primitivesLayoutSpacing300 - (if (close) (ToastCloseTarget - ToastCloseMark) / 2 else 0.dp),
                bottom = KozmosDimensions.primitivesLayoutSpacing300
            ),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // In the start padding's place, 16 from the words, as React's;
            // decoration, so TalkBack hears only the words.
            toneIcon(content.tone)?.let { (glyph, ink) ->
                Icon(
                    imageVector = glyph,
                    contentDescription = null,
                    tint = ink,
                    modifier = Modifier.size(KozmosDimensions.primitivesLayoutSizing200)
                )
                Spacer(modifier = Modifier.size(KozmosDimensions.primitivesLayoutSpacing200))
            }
            Column(
                modifier = Modifier
                    .weight(1f)
                    .then(
                        if (said == null) Modifier else Modifier.clearAndSetSemantics {
                            contentDescription = said
                            if (region != null) liveRegion = region
                        }
                    )
                    .padding(
                        end = when {
                            action != null -> KozmosDimensions.primitivesLayoutSpacing200
                            close -> ToastCloseGap
                            else -> 0.dp
                        }
                    )
            ) {
                Text(
                    text = content.title,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold,
                    color = KozmosInk.Default
                )

                content.description?.let { description ->
                    Spacer(modifier = Modifier.size(KozmosDimensions.primitivesLayoutSpacing50))
                    Text(
                        text = description,
                        style = MaterialTheme.typography.bodyMedium,
                        color = KozmosThemeTokens.primitivesColorsForeground400
                    )
                }
            }

            if (action != null && onAction != null) {
                KozmosToastAction(action, onAction, content.actionEnabled, Modifier.padding(end = if (close) ToastCloseGap else 0.dp))
            }

            if (close && onDismiss != null) {
                IconButton(
                    modifier = Modifier.takingNoHeight().size(ToastCloseTarget),
                    onClick = onDismiss,
                    enabled = content.closeEnabled,
                    colors = IconButtonDefaults.iconButtonColors(
                        contentColor = KozmosThemeTokens.primitivesColorsForeground400,
                        disabledContentColor = KozmosDisabled.Ink
                    )
                ) {
                    // Pointr's x-close at 16, as the web's (decision 253).
                    Icon(
                        imageVector = KozmosPointrIcons.XClose,
                        contentDescription = content.closeLabel,
                        modifier = Modifier.size(ToastCloseMark)
                    )
                }
            }
        }
    }
}

/** The close's target and the cross in it. */
private val ToastCloseTarget = 44.dp
private val ToastCloseMark = 16.dp

/** What is before the close ends 16 from its cross, 14 of it the target's own. */
private val ToastCloseGap = KozmosDimensions.primitivesLayoutSpacing200 - (ToastCloseTarget - ToastCloseMark) / 2

/** The action as drawn, React's `h-8`; its target is Android's 48. */
private val ToastActionHeight = 32.dp

/**
 * React's toast action (decision 306): a small outlined button, its words in
 * the ink colour, its edge the pale one, 32 tall, growing with its words. It
 * was words alone, in the theme's blue. A press anywhere in its target, 48
 * tall, is its press.
 */
@Composable
private fun KozmosToastAction(words: String, onClick: () -> Unit, enabled: Boolean, modifier: Modifier) {
    val source = remember { MutableInteractionSource() }
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    Box(
        modifier = modifier
            .targetReaching(KozmosNoticeTarget)
            .clickable(source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick),
        contentAlignment = Alignment.Center
    ) {
        Box(
            modifier = Modifier
                .clip(shape)
                .indication(source, LocalIndication.current)
                .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, shape)
                .heightIn(min = ToastActionHeight)
                .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing150 + 1.dp, vertical = 6.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(words, style = MaterialTheme.typography.labelLarge, color = if (enabled) KozmosInk.Default else KozmosDisabled.Ink)
        }
    }
}

@Composable
private fun KozmosSnackbarToast(data: SnackbarData, closeLabel: String) {
    val visuals = data.visuals
    KozmosToastSurface(
        modifier = Modifier,
        content = KozmosToastContent(
            title = visuals.message,
            actionText = visuals.actionLabel,
            showCloseButton = visuals.withDismissAction,
            closeLabel = closeLabel
        ),
        onAction = if (visuals.actionLabel == null) null else data::performAction,
        onDismiss = if (visuals.withDismissAction) data::dismiss else null
    )
}
