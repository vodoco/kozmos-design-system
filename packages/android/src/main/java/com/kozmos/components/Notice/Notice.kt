package com.kozmos.components.notice

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.layout.layout
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.text.KozmosTextStyle
import com.kozmos.components.icon.kozmosIconVector
import com.kozmos.components.spinner.KozmosSpinner
import com.kozmos.components.spinner.KozmosSpinnerSize
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * What a notice is about, React's `Notice.tone`: [Warning], the default,
 * [Info], [Critical] and [Success] (GAP-160). Each draws its own mark:
 * `alert-triangle`, `info-circle`, `alert-circle` and `check`, Toast's for
 * the same four tones.
 */
enum class KozmosNoticeTone { Warning, Info, Critical, Success }

/**
 * Where the work a notice reports on has got, React's `Notice.status`
 * (GAP-160): [Progress] turns the system's loading arc where the tone's mark
 * is; [Done] draws a check at the summary's inline end, in the tone's
 * colour, in place of the mark at its start. Null reports no work.
 */
enum class KozmosNoticeStatus { Progress, Done }

/**
 * Where the mark sits beside the summary, React's `iconAlign`: [Start] on
 * the first line of a summary that wraps; [Center] centred on a one-line
 * summary that holds a control (GAP-118).
 */
enum class KozmosNoticeIconAlign { Start, Center }

/**
 * How loudly a notice announces itself, React's `Notice.live`: [Polite],
 * the default; [Assertive] interrupts, for an emergency and nothing else;
 * [Off] is no live region.
 */
enum class KozmosNoticeLive { Off, Polite, Assertive }

/**
 * The mark a notice draws at its start: the tone's own, none (and no
 * column), or the product's.
 */
sealed interface KozmosNoticeIcon {
    /** The tone's own mark, the default. */
    data object Tone : KozmosNoticeIcon

    /** No mark, and no empty column before the summary (GAP-118). */
    data object None : KozmosNoticeIcon

    /** The product's own mark, drawn at 16 in the tone's colour. */
    class Custom(val content: @Composable () -> Unit) : KozmosNoticeIcon
}

/**
 * What a notice resolves to before any colour is chosen, so it can be tested
 * without drawing. Progress marks nothing busy: on the notice's own live
 * region that would hold back the words that say what is running, as
 * `aria-busy` did on React's until #522's review.
 */
internal data class KozmosNoticeAppearance(val mark: Mark, val trailingCheck: Boolean) {
    enum class Mark { None, Spinner, Tone, Custom }

    companion object {
        fun of(status: KozmosNoticeStatus?, icon: KozmosNoticeIcon): KozmosNoticeAppearance = when {
            status == KozmosNoticeStatus.Progress -> KozmosNoticeAppearance(Mark.Spinner, trailingCheck = false)
            icon is KozmosNoticeIcon.Custom ->
                KozmosNoticeAppearance(Mark.Custom, trailingCheck = status == KozmosNoticeStatus.Done)
            icon is KozmosNoticeIcon.None || status == KozmosNoticeStatus.Done ->
                KozmosNoticeAppearance(Mark.None, trailingCheck = status == KozmosNoticeStatus.Done)
            else -> KozmosNoticeAppearance(Mark.Tone, trailingCheck = false)
        }
    }
}

/** The tone's own mark, by Kozmos icon name. */
internal fun kozmosNoticeToneIcon(tone: KozmosNoticeTone): String = when (tone) {
    KozmosNoticeTone.Warning -> "alert-triangle"
    KozmosNoticeTone.Info -> "info-circle"
    KozmosNoticeTone.Critical -> "alert-circle"
    KozmosNoticeTone.Success -> "check"
}

/** The tone's text and mark colour: its emotion's text role, 4.5:1 on the page. */
@Composable
@ReadOnlyComposable
internal fun kozmosNoticeInk(tone: KozmosNoticeTone): Color = when (tone) {
    KozmosNoticeTone.Warning -> KozmosThemeTokens.semanticsEmotionAlertText
    KozmosNoticeTone.Info -> KozmosThemeTokens.semanticsEmotionInformativeText
    KozmosNoticeTone.Critical -> KozmosThemeTokens.semanticsEmotionDangerText
    KozmosNoticeTone.Success -> KozmosThemeTokens.semanticsEmotionSuccessText
}

/**
 * The tone's edge and fill colour, React's `border-*` / `bg-*`: alert 800,
 * info 700, danger 600 and success 800.
 */
@Composable
@ReadOnlyComposable
internal fun kozmosNoticeHue(tone: KozmosNoticeTone): Color = when (tone) {
    KozmosNoticeTone.Warning -> KozmosThemeTokens.primitivesColorsEmotionalAlert800
    KozmosNoticeTone.Info -> KozmosThemeTokens.primitivesColorsEmotionalInfo700
    KozmosNoticeTone.Critical -> KozmosThemeTokens.primitivesColorsEmotionalDanger600
    KozmosNoticeTone.Success -> KozmosThemeTokens.primitivesColorsEmotionalSuccess800
}

/**
 * The edge's strength: React's `/50`, and `/60` for critical. Compose has no
 * opacity tokens, so the shares are written here, as Alert's are.
 */
internal fun kozmosNoticeEdgeAlpha(tone: KozmosNoticeTone): Float = if (tone == KozmosNoticeTone.Critical) 0.6f else 0.5f

/**
 * React's `h-3.5` chevron on "More". No Kozmos size token is 14 (sizing
 * runs 8, 16, 24), on the web either, so it stays a literal.
 */
private val NoticeChevronSize = 14.dp

/**
 * The edge's width, React's `border` (1px). Kozmos has no border-width
 * token on Compose; Alert and Card draw their 1.dp edges the same way.
 */
private val NoticeEdgeWidth = 1.dp

/** The tag on the done check, so a test can find a mark that says nothing. */
internal const val KozmosNoticeDoneTag = "kozmos-notice-done"

/** The fill's strength, React's `/5`. */
internal const val KozmosNoticeFillAlpha = 0.05f

/** The tag on the close, so a test can find it and its target. */
internal const val KozmosNoticeDismissTag = "kozmos-notice-dismiss"

/**
 * The target of More and of the close (decision 243): Android's 48, the
 * size `minimumInteractiveComponentSize` gives, round what each draws.
 */
internal val KozmosNoticeTarget = 48.dp

/**
 * Lays its node out at what it draws, its own size, and measures what
 * follows in the chain, the target, at least [target] each way, centred
 * over the room it gives up: the row is laid out as it is round the × or
 * "More", and the target takes a press across all of its size (MultiSelect's
 * `reachingPastTheRow`, both ways). The drawn size is read as intrinsics,
 * within the row's constraints, so a target never grows the row; it only
 * reaches past it, as React's `::after` does. [holdsEnd] holds the target to
 * the node's own end instead of centring it across, so it takes what it
 * lacks towards the start: More's, so it meets the close's target at More's
 * end and never reaches under it.
 */
internal fun Modifier.targetReaching(target: Dp, holdsEnd: Boolean = false): Modifier = layout { measurable, constraints ->
    val reach = target.roundToPx()
    val width = measurable.maxIntrinsicWidth(constraints.maxHeight)
        .coerceIn(constraints.minWidth, constraints.maxWidth)
    val height = measurable.minIntrinsicHeight(width)
        .coerceIn(constraints.minHeight, constraints.maxHeight)
    val targetWidth = maxOf(width, reach)
    val targetHeight = maxOf(height, reach)
    val placeable = measurable.measure(Constraints.fixed(targetWidth, targetHeight))
    layout(width, height) {
        val x = if (holdsEnd) width - targetWidth else (width - targetWidth) / 2
        placeable.placeRelative(x, (height - targetHeight) / 2)
    }
}

/**
 * A short notice that opens for the long version: React's `Notice`, on
 * Compose (GAP-142, GAP-160).
 *
 * One line, [summary], always shown, with the tone's mark at its start;
 * [detail] behind a "More" disclosure ([expandLabel]) unless [collapsible] is
 * false; [action] under the text, as "Call 112" on the emergency notice or
 * "Set Building Boundary" (GAP-033). A container's corner, 20; a 1 edge in
 * the tone's colour at half strength; a 5% fill of it; 12 at the sides and
 * 8 above and below; the mark 16, 8 from the summary; the summary 14
 * semibold, the detail 14 regular 6 under it, the action 12 under the text,
 * all in the tone's text colour.
 *
 * [status] Progress turns the loading arc in the mark's place and stands it
 * still with animations off; Done ends the summary in a check at its inline
 * end and draws no mark at its start unless [icon] is the product's own.
 * The marks say nothing to TalkBack: the summary's words say it.
 *
 * Expansion is uncontrolled from [defaultExpanded], or controlled with
 * [expanded] and [onExpandedChange]. "More" ([expandLabel]) says its state
 * as [expandedStateLabel] or [collapsedStateLabel], English by default:
 * pass the product's own words to localise them. On the summary's row the
 * done check comes after the summary and before "More", as React's does. The whole notice is a live region,
 * polite unless [live] says otherwise.
 *
 * With [onDismiss] the visitor can dismiss it (decision 243, GAP-356): a
 * close (×) at the top end of the summary's row, after "More", in the
 * tone's text colour, with a 48 target, said to TalkBack as
 * [dismissLabel] ("Dismiss notice"). Pressed, it calls [onDismiss] and the
 * product takes the notice away. No swipe: the notice sits in a sheet a
 * visitor drags. The map's status pills take no close.
 *
 * TalkBack's focus, and a keyboard's, was on the close, and it goes with the
 * notice: once the notice is gone, move it to what follows where the notice
 * was (the next control, or the sheet's heading) with a `FocusRequester`, so
 * the visitor keeps their place, as a dialog hands focus back when it closes.
 */
@Composable
fun KozmosNotice(
    summary: String,
    modifier: Modifier = Modifier,
    detail: String? = null,
    tone: KozmosNoticeTone = KozmosNoticeTone.Warning,
    status: KozmosNoticeStatus? = null,
    icon: KozmosNoticeIcon = KozmosNoticeIcon.Tone,
    iconAlign: KozmosNoticeIconAlign = KozmosNoticeIconAlign.Start,
    collapsible: Boolean = true,
    defaultExpanded: Boolean = false,
    expanded: Boolean? = null,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    expandLabel: String = "More",
    expandedStateLabel: String = "Expanded",
    collapsedStateLabel: String = "Collapsed",
    live: KozmosNoticeLive = KozmosNoticeLive.Polite,
    dismissLabel: String = "Dismiss notice",
    onDismiss: (() -> Unit)? = null,
    action: (@Composable () -> Unit)? = null
) = KozmosNotice(
    summary = { Text(summary) },
    modifier = modifier,
    detail = detail,
    tone = tone,
    status = status,
    icon = icon,
    iconAlign = iconAlign,
    collapsible = collapsible,
    defaultExpanded = defaultExpanded,
    expanded = expanded,
    onExpandedChange = onExpandedChange,
    expandLabel = expandLabel,
    expandedStateLabel = expandedStateLabel,
    collapsedStateLabel = collapsedStateLabel,
    live = live,
    dismissLabel = dismissLabel,
    onDismiss = onDismiss,
    action = action
)

/**
 * [KozmosNotice] with a summary of the product's own: a line that holds a
 * control, as "Not finding it? [Search with AI]" (GAP-118). It is drawn in
 * the summary's style and the tone's colour unless it says otherwise.
 */
@Composable
fun KozmosNotice(
    summary: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    detail: String? = null,
    tone: KozmosNoticeTone = KozmosNoticeTone.Warning,
    status: KozmosNoticeStatus? = null,
    icon: KozmosNoticeIcon = KozmosNoticeIcon.Tone,
    iconAlign: KozmosNoticeIconAlign = KozmosNoticeIconAlign.Start,
    collapsible: Boolean = true,
    defaultExpanded: Boolean = false,
    expanded: Boolean? = null,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    expandLabel: String = "More",
    expandedStateLabel: String = "Expanded",
    collapsedStateLabel: String = "Collapsed",
    live: KozmosNoticeLive = KozmosNoticeLive.Polite,
    dismissLabel: String = "Dismiss notice",
    onDismiss: (() -> Unit)? = null,
    action: (@Composable () -> Unit)? = null
) {
    var uncontrolled by remember { mutableStateOf(defaultExpanded) }
    val open = expanded ?: uncontrolled
    val toggle: () -> Unit = {
        val next = !open
        if (expanded == null) uncontrolled = next
        onExpandedChange?.invoke(next)
    }
    val hasDetail = !detail.isNullOrEmpty()
    val detailShown = hasDetail && (!collapsible || open)
    val appearance = KozmosNoticeAppearance.of(status, icon)
    val drawsMark = appearance.mark != KozmosNoticeAppearance.Mark.None
    val ink = kozmosNoticeInk(tone)
    val hue = kozmosNoticeHue(tone)
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer)
    val markGap = KozmosDimensions.primitivesLayoutSpacing100
    val markSize = KozmosDimensions.primitivesLayoutSizing200
    // The detail and the action start where the summary does.
    val indent = if (drawsMark) markSize + markGap else KozmosDimensions.primitivesLayoutSpacing0
    // 14 on React's `leading-snug`, 19.25, for the summary and the detail,
    // and Caption, 12 on 16, for "More".
    val body = KozmosTextStyle.Subheadline.textStyle.copy(lineHeight = 19.25.sp)
    val caption = KozmosTextStyle.Caption.textStyle

    CompositionLocalProvider(LocalContentColor provides ink, LocalTextStyle provides body) {
        Column(
            modifier
                .fillMaxWidth()
                .semantics {
                    when (live) {
                        KozmosNoticeLive.Polite -> liveRegion = LiveRegionMode.Polite
                        KozmosNoticeLive.Assertive -> liveRegion = LiveRegionMode.Assertive
                        KozmosNoticeLive.Off -> Unit
                    }
                }
                .background(hue.copy(alpha = KozmosNoticeFillAlpha), shape)
                .border(NoticeEdgeWidth, hue.copy(alpha = kozmosNoticeEdgeAlpha(tone)), shape)
                // Inside its edge, as React's border takes its own room.
                .padding(NoticeEdgeWidth)
                .padding(
                    horizontal = KozmosDimensions.primitivesLayoutSpacing150,
                    vertical = KozmosDimensions.primitivesLayoutSpacing100
                )
        ) {
            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(markGap),
                verticalAlignment = if (iconAlign == KozmosNoticeIconAlign.Center) Alignment.CenterVertically else Alignment.Top
            ) {
                if (drawsMark) {
                    Box(
                        Modifier
                            .then(if (iconAlign == KozmosNoticeIconAlign.Start) Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing25) else Modifier)
                            .size(markSize)
                            .clearAndSetSemantics {},
                        contentAlignment = Alignment.Center
                    ) {
                        when (appearance.mark) {
                            KozmosNoticeAppearance.Mark.Spinner -> KozmosSpinner(size = KozmosSpinnerSize.Sm, color = ink)
                            KozmosNoticeAppearance.Mark.Custom -> (icon as KozmosNoticeIcon.Custom).content()
                            else -> Icon(kozmosIconVector(kozmosNoticeToneIcon(tone)), contentDescription = null, tint = ink, modifier = Modifier.size(markSize))
                        }
                    }
                }
                Box(Modifier.weight(1f)) {
                    CompositionLocalProvider(LocalTextStyle provides body.copy(fontWeight = FontWeight.SemiBold)) {
                        summary()
                    }
                }
                if (appearance.trailingCheck) {
                    Icon(
                        kozmosIconVector("check"),
                        contentDescription = null,
                        tint = ink,
                        modifier = Modifier
                            .then(if (iconAlign == KozmosNoticeIconAlign.Start) Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing25) else Modifier)
                            .size(markSize)
                            .clearAndSetSemantics { testTag = KozmosNoticeDoneTag }
                    )
                }
                if (hasDetail && collapsible) {
                    // React's More: its 12-on-16 words and chevron, 4 in from
                    // the start (`px-1`, its `-mr-1` taking the end's 4 back),
                    // centred on the summary's first line as the mark is. Its
                    // box is one summary line tall, held by an empty line of
                    // the summary's style, so it never makes the row taller
                    // whatever the fonts measure; the 48 target reaches past
                    // the row instead of growing it. With a close after it,
                    // the target ends at More's end, where the close's 48
                    // begins, 16 before its ×, across the gap.
                    Box(
                        Modifier
                            .targetReaching(KozmosNoticeTarget, holdsEnd = onDismiss != null)
                            .clickable(role = Role.Button, onClickLabel = expandLabel, onClick = toggle)
                            .semantics(mergeDescendants = true) {
                                stateDescription = if (open) expandedStateLabel else collapsedStateLabel
                                if (open) collapse { toggle(); true } else expand { toggle(); true }
                            },
                        // At the target's end when it is held there, so what
                        // More draws stays where More is laid out.
                        contentAlignment = if (onDismiss != null) Alignment.CenterEnd else Alignment.Center
                    ) {
                        Text("", style = body.copy(fontWeight = FontWeight.SemiBold), modifier = Modifier.clearAndSetSemantics {})
                        Row(
                            Modifier.padding(start = KozmosDimensions.primitivesLayoutSpacing50),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50)
                        ) {
                            Text(expandLabel, style = caption.copy(fontWeight = FontWeight.SemiBold))
                            Icon(
                                kozmosIconVector("chevron-down"),
                                contentDescription = null,
                                tint = ink,
                                modifier = Modifier.size(NoticeChevronSize).rotate(if (open) 180f else 0f)
                            )
                        }
                    }
                }
                if (onDismiss != null) {
                    // Last on the row, so at its top end either way; React's
                    // ms-2 before it; on the first line as the mark is.
                    Box(
                        Modifier
                            .padding(start = markGap)
                            .then(if (iconAlign == KozmosNoticeIconAlign.Start) Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing25) else Modifier)
                            .targetReaching(KozmosNoticeTarget)
                            .clickable(role = Role.Button, onClick = onDismiss)
                            .semantics {
                                contentDescription = dismissLabel
                                testTag = KozmosNoticeDismissTag
                            },
                        contentAlignment = Alignment.Center
                    ) {
                        // By its name, x-close: KozmosIcon draws Pointr's, at
                        // 16, as the web's (decision 253).
                        Icon(kozmosIconVector("x-close"), contentDescription = null, tint = ink, modifier = Modifier.size(markSize))
                    }
                }
            }
            if (detailShown) {
                Text(
                    detail!!,
                    textAlign = TextAlign.Start,
                    modifier = Modifier.padding(start = indent, top = KozmosDimensions.primitivesLayoutSpacing75)
                )
            }
            if (action != null) {
                Box(Modifier.padding(start = indent, top = KozmosDimensions.primitivesLayoutSpacing150)) { action() }
            }
        }
    }
}
