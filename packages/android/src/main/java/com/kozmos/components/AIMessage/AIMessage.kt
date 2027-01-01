package com.kozmos.components.aimessage

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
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
 * [status] is the shared contract's (`KozmosAIMessageStatus`). Streaming, and
 * with no word here yet, the bubble says what the assistant is doing, in the
 * muted ink: "Thinking", or the `activity` you give it. Timed out, the words
 * are muted, and with no [text] they are [timedOutLabel].
 *
 * TalkBack reads the bubble as one element: [speakerLabel], then
 * [streamingLabel] while it streams, then the words, as React's hidden spans.
 * An empty label is left out. Inside a KozmosAIMessageList on screen, a reply
 * that arrives says itself once, and again once when its status changes; never
 * for each word it grows by.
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
) = KozmosAIMessage(
    text = text,
    activity = null,
    modifier = modifier,
    status = status,
    streamingLabel = streamingLabel,
    timedOutLabel = timedOutLabel,
    speakerLabel = speakerLabel,
    trailing = trailing,
    actionCard = actionCard
)

/**
 * The assistant's turn as above, which says what the assistant is doing until
 * its first word is here (decision 330): [activity], in a few words, "Looking
 * through this building". A light in the assistant's colours passes over them,
 * from the left to the right, every 2.8 seconds; with the system's animations
 * off they are plain and still. From the first word there are only the words.
 *
 * TalkBack hears it after [streamingLabel], and in a KozmosAIMessageList on
 * screen again, alone, each time it changes. Without one the bubble says
 * "Thinking", in English, which is drawn and not read.
 */
@Composable
fun KozmosAIMessage(
    text: String? = null,
    activity: String?,
    modifier: Modifier = Modifier,
    status: KozmosAIMessageStatus = KozmosAIMessageStatus.Complete,
    streamingLabel: String = "Assistant is replying",
    timedOutLabel: String = "The assistant did not reply in time.",
    speakerLabel: String = "Assistant said",
    trailing: (@Composable () -> Unit)? = null,
    actionCard: (@Composable () -> Unit)? = null
) {
    val spoken = KozmosAssistantAnnouncement.reply(text, status, streamingLabel, timedOutLabel, speakerLabel, activity)
    KozmosAIMessageTurn(
        modifier = modifier,
        status = status,
        words = { text },
        activity = activity,
        streamingLabel = streamingLabel,
        timedOutLabel = timedOutLabel,
        speakerLabel = speakerLabel,
        trailing = trailing,
        actionCard = actionCard
    ) {
        // Before the padding, so TalkBack's frame is the whole bubble.
        KozmosAIMessageBubble(Modifier.clearAndSetSemantics { contentDescription = spoken }) {
            if (KozmosAssistantAnnouncement.waits(text, status)) {
                KozmosActivityWords(activity)
            } else {
                KozmosAssistantAnnouncement.words(text, status, timedOutLabel)?.let {
                    Text(it, style = MaterialTheme.typography.bodyMedium, color = kozmosReplyInk(status))
                }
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
 * stands, and is not said by the thread. While it streams and holds no word
 * yet, the bubble says "Thinking", or the `activity` you give it.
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
) = KozmosAIMessage(
    content = content,
    activity = null,
    modifier = modifier,
    status = status,
    streamingLabel = streamingLabel,
    timedOutLabel = timedOutLabel,
    speakerLabel = speakerLabel,
    trailing = trailing,
    actionCard = actionCard
)

/**
 * A reply that holds more than one text, as above, which says what the
 * assistant is doing, [activity], until the first word of [content] is here
 * (decision 330). Start it with nothing in it and let it grow: the turn stays
 * the same one, and the thread says it once.
 */
@Composable
fun KozmosAIMessage(
    content: @Composable ColumnScope.() -> Unit,
    activity: String?,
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
    val waiting by rememberUpdatedState(
        KozmosAssistantAnnouncement.reply("", status, streamingLabel, timedOutLabel, speakerLabel, activity)
    )
    val reply = remember { KozmosReplyWords { arrived -> if (arrived) speaker else waiting } }
    KozmosAIMessageTurn(
        modifier = modifier,
        status = status,
        words = { reply.passage },
        activity = activity,
        streamingLabel = streamingLabel,
        timedOutLabel = timedOutLabel,
        speakerLabel = speakerLabel,
        trailing = trailing,
        actionCard = actionCard
    ) {
        // With no words of ours in it, the bubble itself says who said what is.
        KozmosAIMessageBubble(reply.order.around(Modifier).semantics { if (reply.lead == null) contentDescription = waiting }) {
            KozmosReplyContent(reply, status, activity, kozmosReplyInk(status), content)
        }
    }
}

/** The turn round a [bubble]: what is beside it and under it, and what the thread says of its [words]. */
@Composable
private fun KozmosAIMessageTurn(
    modifier: Modifier,
    status: KozmosAIMessageStatus,
    words: () -> String?,
    activity: String?,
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
            val said = KozmosAssistantAnnouncement.reply(words(), status, streamingLabel, timedOutLabel, speakerLabel, activity)
            KozmosAssistantAnnouncement.withCards(said, cards.titles)
        },
        doing = { activity.takeIf { KozmosAssistantAnnouncement.waits(words(), status) } },
        change = { from, to ->
            val said = KozmosAssistantAnnouncement.forStatusChange(from, to, words(), streamingLabel, timedOutLabel, speakerLabel, activity)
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
        KozmosAIMessage(activity = "Looking through this building", status = KozmosAIMessageStatus.Streaming)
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
        KozmosAIMessage(activity = "Looking through this building", status = KozmosAIMessageStatus.Streaming)
    }
}
