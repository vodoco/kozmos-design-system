package com.kozmos.components.aimessagelist

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.Stable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.layout
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.unit.dp
import com.kozmos.contracts.KozmosAIMessageStatus

/**
 * What the assistant's turns say to TalkBack, as React's say to a screen
 * reader: the speaker first, read and never drawn (row 61), then the words.
 * Pure, so the rules are tested without a screen.
 */
internal object KozmosAssistantAnnouncement {
    /** The parts read one after another, with a pause between: empty ones left out. */
    fun spoken(vararg parts: String?): String = parts.filterNot { it.isNullOrEmpty() }.joinToString(", ")

    /**
     * The words a reply shows, as React's `children ?? (timedOut ?
     * timedOutLabel : null)`: its text, else, timed out, [timedOutLabel].
     * An empty text is a text, as an empty React child is.
     */
    fun words(text: String?, status: KozmosAIMessageStatus, timedOutLabel: String): String? =
        text ?: if (status == KozmosAIMessageStatus.TimedOut) timedOutLabel else null

    /** Whether a reply streams with no word here yet: until then it says what the assistant is doing. */
    fun waits(text: String?, status: KozmosAIMessageStatus): Boolean =
        status == KozmosAIMessageStatus.Streaming && text.isNullOrBlank()

    /**
     * A reply's bubble, as one element: who, that it is replying while it
     * streams, and the words, or, before the first, [activity].
     */
    fun reply(
        text: String?,
        status: KozmosAIMessageStatus,
        streamingLabel: String,
        timedOutLabel: String,
        speakerLabel: String,
        activity: String? = null
    ): String = spoken(
        speakerLabel,
        streamingLabel.takeIf { status == KozmosAIMessageStatus.Streaming },
        if (waits(text, status)) activity else words(text, status, timedOutLabel)
    )

    /** The visitor's turn: "You said, Where is the lift?". */
    fun visitor(text: String, speakerLabel: String): String = spoken(speakerLabel, text)

    /**
     * What a reply that arrives in the thread says, once: the bubble's words,
     * as the log reads a turn added to it.
     */
    fun forTurn(
        text: String?,
        status: KozmosAIMessageStatus,
        streamingLabel: String,
        timedOutLabel: String,
        speakerLabel: String,
        activity: String? = null
    ): String = reply(text, status, streamingLabel, timedOutLabel, speakerLabel, activity)

    /**
     * What a reply says when its status changes, once: its words as it
     * completes or times out, that it is replying, and what it is doing, as
     * it starts to stream.
     * Never for the words a streaming reply grows by, which would be read
     * token by token. Null when nothing changed.
     */
    fun forStatusChange(
        from: KozmosAIMessageStatus,
        to: KozmosAIMessageStatus,
        text: String?,
        streamingLabel: String,
        timedOutLabel: String,
        speakerLabel: String,
        activity: String? = null
    ): String? = when {
        from == to -> null
        to == KozmosAIMessageStatus.Streaming -> spoken(speakerLabel, streamingLabel, activity.takeIf { waits(text, to) })
        else -> reply(text, to, streamingLabel, timedOutLabel, speakerLabel)
    }

    /**
     * [message] with the titles of the reply's action cards after it, each
     * its own sentence, as React's log reads a card added with its turn:
     * "Assistant said, I found 2 pharmacies near you. 2 results". Null and
     * empty titles are left out.
     */
    fun withCards(message: String?, titles: List<String>): String? {
        if (message == null) return null
        var said: String = message
        for (title in titles) {
            if (title.isEmpty()) continue
            said = when {
                said.isEmpty() -> title
                endsASentence(said) -> "$said $title"
                else -> "$said. $title"
            }
        }
        return said
    }

    /**
     * Paragraphs and items said one after another, a pause between two: a full
     * stop where the first ends on no mark of its own, "To book a desk: 1. Open
     * the map. 2. Press Book".
     */
    fun passage(parts: List<String>): String = parts.filterNot { it.isEmpty() }.fold("") { said, part ->
        when {
            said.isEmpty() -> part
            endsASentence(said) || said.last() in ":;,،؛" -> "$said $part"
            else -> "$said. $part"
        }
    }

    /** Whether [words] end on a sentence's last mark, so the next sentence needs no full stop before it. */
    fun endsASentence(words: String): Boolean = words.isEmpty() || words.last() in ".!?…。！？؟"
}

/**
 * The titles of the action cards in a turn: KozmosAIMessage provides it to
 * its card, each KozmosActionCard adds its title while it is composed, and
 * the turn says them with its reply. Not snapshot state: it is read only by
 * the turn's voice, after the cards' effects have run.
 */
internal class KozmosActionCardTitles {
    private val held = mutableListOf<String>()
    val titles: List<String> get() = held.toList()
    fun add(title: String) { held += title }
    fun remove(title: String) { held.remove(title) }
}

internal val LocalKozmosActionCardTitles = staticCompositionLocalOf<KozmosActionCardTitles?> { null }

/**
 * The thread's voice: what KozmosAIMessageList says as turns arrive, as
 * React's `role="log"`, `aria-live="polite"`. The list publishes it to its
 * turns; each says itself once, through it. A turn that was there as the
 * list first appeared is not news and says nothing, and [live] off quiets it
 * all, as React's `aria-live="off"` (decision 22).
 */
@Stable
internal class KozmosAssistantAnnouncer {
    /** Set once the list has first appeared: a turn composed after that is an arrival. */
    var settled = false
    var live = true
    /** A test's ear, as iOS's environment hook: every announcement, as it is made. */
    var hear: ((String) -> Unit)? = null

    private val pending = mutableListOf<String>()

    /** What the region says now: null for a frame between announcements, so the same words twice are read twice. */
    var said by mutableStateOf<String?>(null)
        internal set

    /** Bumped with each announcement: the region shows what is pending at the next frame. */
    var sequence by mutableIntStateOf(0)
        private set

    fun announce(message: String?) {
        if (!live || message.isNullOrBlank()) return
        hear?.invoke(message)
        pending += message
        sequence++
    }

    /** What is pending, in order, one line each, or null; taken, so it is said once. */
    fun take(): String? = pending.joinToString("\n").ifEmpty { null }.also { pending.clear() }
}

internal val LocalKozmosAssistantAnnouncer = compositionLocalOf<KozmosAssistantAnnouncer?> { null }

/** What a turn remembers of itself between compositions, for what it says. */
private class KozmosAssistantTurnMemory(val arrived: Boolean, var status: KozmosAIMessageStatus?) {
    var introduced = false
    var doing: String? = null
}

/**
 * A turn's voice in its thread: [arrival] once, as the turn is first
 * composed, if the thread was already on screen; then, for a reply, what
 * [change] says each time its [status] changes, and between two, before its
 * first word, what it is [doing] each time that does, as React's log reads
 * the new words. Nothing outside a KozmosAIMessageList, which is where React's
 * log is.
 *
 * The side effect is this composition's, so [arrival] and [change] make
 * their message from what the turn holds now: words that arrive with the
 * completion, in one composition, are the words said. A turn's action cards
 * add their titles in their own effects, which Compose runs before side
 * effects, so a card composed with the reply is said with it.
 */
@Composable
internal fun KozmosAssistantTurnVoice(
    status: KozmosAIMessageStatus?,
    arrival: () -> String?,
    doing: () -> String? = { null },
    change: (from: KozmosAIMessageStatus, to: KozmosAIMessageStatus) -> String? = { _, _ -> null }
) {
    val announcer = LocalKozmosAssistantAnnouncer.current ?: return
    // Read as the turn is first composed: before the list's first side
    // effect has run, for the turns it appeared with.
    val memory = remember(announcer) { KozmosAssistantTurnMemory(arrived = announcer.settled, status = status) }
    SideEffect {
        if (!memory.introduced) {
            memory.introduced = true
            memory.status = status
            memory.doing = doing()
            if (memory.arrived) announcer.announce(arrival())
            return@SideEffect
        }
        val from = memory.status
        val did = memory.doing
        val does = doing().also { memory.doing = it }
        if (from != null && status != null && from != status) {
            memory.status = status
            announcer.announce(change(from, status))
        } else if (does != did) {
            announcer.announce(does)
        }
    }
}

/** A test's ear on a thread: each announcement its turns make, as it is made. */
internal val LocalKozmosAssistantHear = staticCompositionLocalOf<((String) -> Unit)?> { null }

/**
 * The column a thread fills the rest of: KozmosAICompanionPanel's, which
 * gives it, so the list takes the height the header and the input leave, as
 * React's `flex-1` does, without the product weighting it.
 */
internal val LocalKozmosAssistantColumn = compositionLocalOf<ColumnScope?> { null }

/**
 * The polite region the thread speaks through: in the tree from the start,
 * so a change is read, one dp and nothing drawn. Each announcement is
 * written a frame after the region is emptied, so words the same as the
 * last are read again.
 */
@Composable
internal fun KozmosAssistantAnnouncerRegion(announcer: KozmosAssistantAnnouncer) {
    LaunchedEffect(announcer.sequence) {
        if (announcer.sequence == 0) return@LaunchedEffect
        announcer.said = null
        withFrameNanos { }
        announcer.take()?.let { announcer.said = it }
    }
    val said = announcer.said
    Box(
        Modifier
            .size(1.dp)
            .clearAndSetSemantics {
                liveRegion = LiveRegionMode.Polite
                if (said != null) contentDescription = said
            }
    )
}

/**
 * A bubble's width, as React's `max-w-[85%]`: at most 85 % of the width it
 * is offered, as wide as its words below that.
 */
internal fun Modifier.kozmosTurnBubbleWidth(): Modifier = layout { measurable, constraints ->
    val cap = if (constraints.hasBoundedWidth) (constraints.maxWidth * 0.85f).toInt() else constraints.maxWidth
    val placeable = measurable.measure(constraints.copy(minWidth = 0, maxWidth = cap))
    layout(placeable.width, placeable.height) { placeable.placeRelative(0, 0) }
}

/** A one-dp rule along the top or bottom edge, as React's `border-t` or `border-b` in the border role. */
internal fun Modifier.kozmosHairline(color: Color, top: Boolean): Modifier = drawBehind {
    val width = 1.dp.toPx()
    val y = if (top) width / 2 else size.height - width / 2
    drawLine(color, Offset(0f, y), Offset(size.width, y), width)
}
