package com.kozmos.components.aimessage

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import com.kozmos.components.KozmosPlacedOrder
import com.kozmos.components.aimessagelist.KozmosAssistantAnnouncement
import com.kozmos.components.list.withTheWords
import com.kozmos.contracts.KozmosAIMessageStatus

/**
 * The words in a reply given as `content` (GAP-502): each [KozmosAIMessageText]
 * and each item of a KozmosList with a marker. TalkBack stops at each, and the
 * thread says them all, in the order they stand in. The first is said with who
 * said it, as the bubble of one text is: [speaker] is asked with whether a word
 * is here yet.
 */
@Stable
internal class KozmosReplyWords(private val speaker: (arrived: Boolean) -> String) {
    class Words(val isText: Boolean, val said: () -> String)

    val order = KozmosPlacedOrder<Words>()

    /** The first that was composed: what leads until the order is known, a frame's composition later. */
    private var first by mutableStateOf<Words?>(null)

    val lead: Words? get() = order.parts.firstOrNull() ?: first

    /** Whether a word is here: a paragraph that is still empty is none. */
    val arrived: Boolean get() = order.parts.ifEmpty { listOfNotNull(first) }.any { it.said().isNotBlank() }

    fun said(words: Words): String =
        if (words === lead) KozmosAssistantAnnouncement.spoken(speaker(arrived), words.said()) else words.said()

    /** All of it, for the thread to say once. */
    val passage: String get() = KozmosAssistantAnnouncement.passage(order.parts.map { it.said() })

    @Composable
    fun rememberWords(isText: Boolean, words: () -> String): Words {
        val said by rememberUpdatedState(words)
        val held = remember(this, isText) {
            Words(isText) { said() }.also { Snapshot.withoutReadObservation { if (first == null) first = it } }
        }
        DisposableEffect(this, held) { onDispose { if (first === held) first = null } }
        return held
    }
}

/** The reply round these words, or null outside one. */
internal val LocalKozmosReplyWords = compositionLocalOf<KozmosReplyWords?> { null }

/**
 * A paragraph of a [KozmosAIMessage] that holds more than one text, such as
 * the words before a list and after it (GAP-502). In the reply's type and ink;
 * TalkBack stops at it, and the thread says it with the rest of the reply.
 * A reply of words alone is `KozmosAIMessage("…")`.
 */
@Composable
fun KozmosAIMessageText(text: String, modifier: Modifier = Modifier) {
    val style = MaterialTheme.typography.bodyMedium
    val ink = LocalContentColor.current
    val reply = LocalKozmosReplyWords.current
    if (reply == null) {
        Text(text, modifier, style = style, color = ink)
        return
    }
    val said by rememberUpdatedState(text)
    val words = reply.rememberWords(isText = true) { said }
    Text(
        text,
        reply.order.holding(words, modifier).clearAndSetSemantics { this.text = AnnotatedString(reply.said(words)) },
        style = style,
        color = ink
    )
}

/**
 * What the bubble of a reply given as [content] holds, 8 apart; and while it
 * streams with no word in it yet, what the assistant is doing in its place.
 */
@Composable
internal fun KozmosReplyContent(
    reply: KozmosReplyWords,
    status: KozmosAIMessageStatus,
    activity: String?,
    ink: Color,
    content: @Composable ColumnScope.() -> Unit
) {
    val streaming = status == KozmosAIMessageStatus.Streaming
    val gap = with(LocalDensity.current) { withTheWords(8) }
    CompositionLocalProvider(
        LocalKozmosReplyWords provides reply,
        LocalContentColor provides ink,
        LocalTextStyle provides MaterialTheme.typography.bodyMedium
    ) {
        // The activity after the words, so whether one is here is known.
        Layout({
            Column(verticalArrangement = Arrangement.spacedBy(gap), content = content)
            val arrived by remember(reply) { derivedStateOf { reply.arrived } }
            if (streaming && !arrived) KozmosActivityWords(activity)
        }) { parts, constraints ->
            val loose = constraints.copy(minWidth = 0, minHeight = 0)
            val doing = parts.getOrNull(1)?.measure(loose)
            val words = parts[0].measure(loose)
            // Words with nothing in them draw nothing. They are placed all the
            // same, so the reply knows of each as it is written.
            layout((doing ?: words).width, (doing ?: words).height) {
                words.placeRelative(0, 0)
                doing?.placeRelative(0, 0)
            }
        }
    }
}
