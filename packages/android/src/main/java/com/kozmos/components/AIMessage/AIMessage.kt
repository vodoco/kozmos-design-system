package com.kozmos.components.aimessage

import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.StartOffset
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.keyframes
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.InlineTextContent
import androidx.compose.foundation.text.appendInlineContent
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.Placeholder
import androidx.compose.ui.text.PlaceholderVerticalAlign
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.actioncard.KozmosActionCard
import com.kozmos.components.aimessagelist.KozmosActionCardTitles
import com.kozmos.components.aimessagelist.KozmosAssistantAnnouncement
import com.kozmos.components.aimessagelist.KozmosAssistantTurnVoice
import com.kozmos.components.aimessagelist.LocalKozmosActionCardTitles
import com.kozmos.components.aimessagelist.kozmosThreadTurn
import com.kozmos.components.list.KozmosList
import com.kozmos.components.list.KozmosListItem
import com.kozmos.components.list.KozmosListMarker
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosAIMessageStatus
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * The assistant's turn in its thread, React's `AIMessage` (decision 70,
 * GAP-141): an outlined bubble at the start of the row, against the visitor's
 * filled one at the end.
 *
 * The bubble is at most 85 % of the row, the container radius, a one-dp edge
 * in the border role on the card fill, 16 by 12 inside it, in the small body
 * text, which follows the reader's font scale. [trailing], beside it at the
 * top, is the product's control, a read-aloud button say; [actionCard],
 * under it 8 apart and the turn's width, its rich content: a
 * [KozmosActionCard] holding results.
 *
 * [status] is the shared contract's (`KozmosAIMessageStatus`). Streaming, three
 * dots in the primary colour (theme 600) sit before the words, on their first
 * line, 6 across and 4 apart, 8 before the words, the start side right to left;
 * they pulse from full to half and back over two seconds, a little after one
 * another, as React's `animate-pulse`. With the system's animations off they
 * rest at full, as React's rest under reduced motion (decision 260). Timed
 * out, the words are muted, and with no [text] they are [timedOutLabel].
 *
 * TalkBack reads the bubble as one element: [speakerLabel], then
 * [streamingLabel] while it streams, then the words — "Assistant said,
 * Assistant is replying, Looking through this building…" — as React's hidden
 * spans, and never the dots. An empty label is left out. Inside a
 * KozmosAIMessageList on screen, a reply that arrives says itself once, and
 * again once when its status changes; never for each word it grows by.
 *
 * A reply with steps in it takes `content` in place of [text].
 */
@Composable
fun KozmosAIMessage(
    text: String? = null,
    modifier: Modifier = Modifier,
    status: KozmosAIMessageStatus = KozmosAIMessageStatus.Complete,
    streamingLabel: String = "Assistant is replying",
    timedOutLabel: String = "The assistant did not reply in time.",
    speakerLabel: String = "Assistant said",
    trailing: (@Composable () -> Unit)? = null,
    actionCard: (@Composable () -> Unit)? = null
) {
    val spoken = KozmosAssistantAnnouncement.reply(text, status, streamingLabel, timedOutLabel, speakerLabel)
    KozmosAIMessageTurn(
        modifier = modifier,
        status = status,
        words = { text },
        streamingLabel = streamingLabel,
        timedOutLabel = timedOutLabel,
        speakerLabel = speakerLabel,
        trailing = trailing,
        actionCard = actionCard
    ) {
        // Before the padding, so TalkBack's frame is the whole bubble.
        KozmosAIMessageBubble(Modifier.clearAndSetSemantics { contentDescription = spoken }) {
            val words = KozmosAssistantAnnouncement.words(text, status, timedOutLabel)
            val streaming = status == KozmosAIMessageStatus.Streaming
            if (streaming || words != null) {
                KozmosReplyLine(words, streaming, MaterialTheme.typography.bodyMedium, kozmosReplyInk(status))
            }
        }
    }
}

/**
 * A reply that holds more than one text, React's AIMessage with a List among
 * its words (GAP-502): the steps of an answer, with what comes before them and
 * after. Give each paragraph as a [KozmosAIMessageText] and the steps as a
 * KozmosList with a marker, in the order they are read; they stand 8 apart in
 * the bubble a text has.
 *
 * TalkBack stops at each paragraph and each item, and hears an item with its
 * number. The first is said with [speakerLabel], and [streamingLabel] while the
 * reply streams. In a KozmosAIMessageList the reply that arrives is said once,
 * whole, numbers too. Anything else in [content] is drawn and read where it
 * stands, and is not said by the thread.
 *
 * Before the first words arrive there is nothing to hold: use `text`, with none.
 */
@Composable
fun KozmosAIMessage(
    content: @Composable ColumnScope.() -> Unit,
    modifier: Modifier = Modifier,
    status: KozmosAIMessageStatus = KozmosAIMessageStatus.Complete,
    streamingLabel: String = "Assistant is replying",
    timedOutLabel: String = "The assistant did not reply in time.",
    speakerLabel: String = "Assistant said",
    trailing: (@Composable () -> Unit)? = null,
    actionCard: (@Composable () -> Unit)? = null
) {
    val speaker by rememberUpdatedState(
        KozmosAssistantAnnouncement.reply("", status, streamingLabel, timedOutLabel, speakerLabel)
    )
    val reply = remember { KozmosReplyWords { speaker } }
    KozmosAIMessageTurn(
        modifier = modifier,
        status = status,
        words = { reply.passage },
        streamingLabel = streamingLabel,
        timedOutLabel = timedOutLabel,
        speakerLabel = speakerLabel,
        trailing = trailing,
        actionCard = actionCard
    ) {
        // With no words of ours in it, the bubble itself says who said what is.
        KozmosAIMessageBubble(reply.order.around(Modifier).semantics { if (reply.lead == null) contentDescription = speaker }) {
            KozmosReplyContent(reply, status, kozmosReplyInk(status), content)
        }
    }
}

/** The turn round a [bubble]: what is beside it and under it, and what the thread says of its [words]. */
@Composable
private fun KozmosAIMessageTurn(
    modifier: Modifier,
    status: KozmosAIMessageStatus,
    words: () -> String?,
    streamingLabel: String,
    timedOutLabel: String,
    speakerLabel: String,
    trailing: (@Composable () -> Unit)?,
    actionCard: (@Composable () -> Unit)?,
    bubble: @Composable () -> Unit
) {
    // The titles of the action cards under the bubble, said with the reply.
    val cards = remember { KozmosActionCardTitles() }
    Column(
        modifier = Modifier.kozmosThreadTurn().then(modifier).fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
    ) {
        KozmosAIMessageRow(bubble = bubble, trailing = trailing)
        if (actionCard != null) {
            CompositionLocalProvider(LocalKozmosActionCardTitles provides cards, content = actionCard)
        }
    }
    KozmosAssistantTurnVoice(
        status = status,
        arrival = {
            val said = KozmosAssistantAnnouncement.reply(words(), status, streamingLabel, timedOutLabel, speakerLabel)
            KozmosAssistantAnnouncement.withCards(said, cards.titles)
        },
        change = { from, to ->
            val said = KozmosAssistantAnnouncement.forStatusChange(from, to, words(), streamingLabel, timedOutLabel, speakerLabel)
            if (to == KozmosAIMessageStatus.Streaming) said else KozmosAssistantAnnouncement.withCards(said, cards.titles)
        }
    )
}

/**
 * The bubble and what is beside it, as React's `flex items-start gap-2`: the
 * product's [trailing] keeps its own width, and the bubble takes at most
 * 85 % of the row of what is left, so a long reply never pushes the control
 * out.
 */
@Composable
private fun KozmosAIMessageRow(bubble: @Composable () -> Unit, trailing: (@Composable () -> Unit)?) {
    Layout(
        content = {
            Box { bubble() }
            if (trailing != null) Box { trailing() }
        },
        modifier = Modifier.fillMaxWidth()
    ) { measurables, constraints ->
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val gap = KozmosDimensions.primitivesLayoutSpacing100.roundToPx()
        val side = measurables.getOrNull(1)?.measure(loose)
        val bounded = constraints.hasBoundedWidth
        val room = when {
            !bounded -> constraints.maxWidth
            side != null -> (constraints.maxWidth - side.width - gap).coerceAtLeast(0)
            else -> constraints.maxWidth
        }
        val cap = if (bounded) minOf((constraints.maxWidth * 0.85f).toInt(), room) else room
        val main = measurables[0].measure(loose.copy(maxWidth = cap))
        val width = if (bounded) constraints.maxWidth else main.width + (side?.let { gap + it.width } ?: 0)
        val height = maxOf(main.height, side?.height ?: 0)
        layout(width, height) {
            main.placeRelative(0, 0)
            side?.placeRelative(main.width + gap, 0)
        }
    }
}

private const val DOTS = "kozmos-ai-message-dots"

/** The tailwind `animate-pulse` curve, each half of the beat. */
private val Pulse = CubicBezierEasing(0.4f, 0f, 0.6f, 1f)

/** The bubble's box, as wide as what it holds, up to the 85 % the row gives it. */
@Composable
private fun KozmosAIMessageBubble(modifier: Modifier, content: @Composable () -> Unit) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer)
    Box(
        modifier
            .background(KozmosThemeTokens.primitivesColorsBackground0, shape)
            .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, shape)
            .kozmosInsideEdge()
            .padding(
                horizontal = KozmosDimensions.primitivesLayoutSpacing200,
                vertical = KozmosDimensions.primitivesLayoutSpacing150
            )
    ) { content() }
}

/** A reply's ink, on the bubble's own card fill: timed out it is muted, never the glass panel's foreground. */
@Composable
private fun kozmosReplyInk(status: KozmosAIMessageStatus): Color =
    if (status == KozmosAIMessageStatus.TimedOut) kozmosMutedForeground(KozmosSurfaceStyle.Solid) else KozmosInk.Default

/** A paragraph of a reply, the streaming [dots] before its first word where it has them. */
@Composable
internal fun KozmosReplyLine(words: String?, dots: Boolean, style: TextStyle, ink: Color, modifier: Modifier = Modifier) {
    if (!dots) {
        Text(words.orEmpty(), modifier, style = style, color = ink)
        return
    }
    // In the line, as React's inline dots: the words wrap under them.
    // Sized in sp, as React's rem, so they grow with the text.
    val line = buildAnnotatedString {
        appendInlineContent(DOTS, "…")
        if (words != null) append(words)
    }
    val drawn = InlineTextContent(
        Placeholder(width = 34.sp, height = 6.sp, placeholderVerticalAlign = PlaceholderVerticalAlign.TextCenter)
    ) { KozmosStreamingDots() }
    Text(line, modifier, style = style, color = ink, inlineContent = mapOf(DOTS to drawn))
}

/** Three 6 dots 4 apart, 8 before the words, pulsing one after another unless animations are off. */
@Composable
internal fun KozmosStreamingDots() {
    val density = LocalDensity.current
    val dot = with(density) { 6.sp.toDp() }
    val gap = with(density) { 4.sp.toDp() }
    val end = with(density) { 8.sp.toDp() }
    val moving = rememberKozmosAnimationsOn()
    val transition = rememberInfiniteTransition(label = "kozmos-ai-message-dots")
    Row(
        modifier = Modifier.padding(end = end),
        horizontalArrangement = Arrangement.spacedBy(gap),
        verticalAlignment = Alignment.CenterVertically
    ) {
        for (delay in intArrayOf(0, 150, 300)) {
            val alpha = if (moving) {
                transition.animateFloat(
                    initialValue = 1f,
                    targetValue = 1f,
                    animationSpec = infiniteRepeatable(
                        animation = keyframes {
                            durationMillis = 2000
                            1f at 0 using Pulse
                            0.5f at 1000 using Pulse
                            1f at 2000
                        },
                        initialStartOffset = StartOffset(delay)
                    ),
                    label = "kozmos-ai-message-dot"
                ).value
            } else {
                1f
            }
            Box(
                Modifier
                    .size(dot)
                    .alpha(alpha)
                    .background(KozmosThemeTokens.primitivesColorsTheme600, CircleShape)
            )
        }
    }
}

@Preview(name = "Complete")
@Composable
private fun KozmosAIMessageCompletePreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
        KozmosAIMessage("The nearest pharmacy is Boots, on Level 1, about 2 minutes' walk.")
    }
}

@Preview(name = "Streaming")
@Composable
private fun KozmosAIMessageStreamingPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
        KozmosAIMessage("Looking through this building…", status = KozmosAIMessageStatus.Streaming)
    }
}

@Preview(name = "Timed out")
@Composable
private fun KozmosAIMessageTimedOutPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
        KozmosAIMessage(status = KozmosAIMessageStatus.TimedOut)
    }
}

@Preview(name = "With an action card")
@Composable
private fun KozmosAIMessageActionCardPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
        KozmosAIMessage(
            "I found two pharmacies.",
            actionCard = {
                KozmosActionCard(title = "2 results") {
                    Text("Boots Pharmacy, Level 1", style = MaterialTheme.typography.bodyMedium)
                }
            }
        )
    }
}

@Preview(name = "Steps")
@Composable
private fun KozmosAIMessageStepsPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
        KozmosAIMessage(content = {
            KozmosAIMessageText("To book a desk for tomorrow:")
            KozmosList(KozmosListMarker.Number) {
                KozmosListItem("Open the map and choose the second floor.")
                KozmosListItem("Press a desk that is free.")
            }
        })
    }
}

@Preview(name = "Right to left", locale = "ar")
@Composable
private fun KozmosAIMessageRtlPreview() = KozmosMaterialTheme {
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
            KozmosAIMessage("أبحث في هذا المبنى…", status = KozmosAIMessageStatus.Streaming, speakerLabel = "قال المساعد")
        }
    }
}

@Preview(name = "Dark, largest text", fontScale = 2f, uiMode = android.content.res.Configuration.UI_MODE_NIGHT_YES)
@Composable
private fun KozmosAIMessageDarkPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
        KozmosAIMessage("Looking through this building…", status = KozmosAIMessageStatus.Streaming)
    }
}
