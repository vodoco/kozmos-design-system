package com.kozmos.components.aimessagelist

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.usermessage.KozmosUserMessage
import com.kozmos.contracts.KozmosAIMessageStatus
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

/**
 * The assistant's thread, React's `AIMessageList` (decision 70, GAP-141): the
 * turns, [KozmosUserMessage] and KozmosAIMessage, in [content], 16 apart and
 * 16 inside, scrolling. In KozmosAICompanionPanel it fills the height the
 * header and the input leave, as React's `flex-1`; elsewhere it is as tall as
 * its turns, up to what it is given. A thread is short and its turns are the
 * product's, so it is a scrolling column, not a lazy list that would need
 * the product's keys.
 *
 * TalkBack finds it as one group named [label] ("Assistant conversation"),
 * the turns separate inside it, as React's `role="log"` named by
 * `aria-label`. Turns that arrive while it is on screen are said once,
 * politely, through a region it keeps from the start, as the log is read:
 * the visitor's as "You said, …", a reply by its status, and a reply again
 * once when its status changes — never each word a streaming reply grows by.
 * The turns it first appears with are not news and are not said. [live] off
 * quiets it, as React's `aria-live="off"`: what a product does while a voice
 * conversation is speaking the replies aloud (decision 22).
 *
 * [followLatest], on by default, keeps the newest turn in view while the
 * reader is at the end, by React's rule (decision 259): as the thread grows,
 * by a turn or by the words of one, it scrolls to the very bottom, at once, if
 * the reader was within 16 dp of it before the growth, and leaves a reader who
 * has scrolled up exactly where they are until they scroll back down. It opens
 * at its end, and stays there when its own height shrinks while the reader is
 * there (the keyboard opening under the input, a panel resizing). Answered by
 * the owner 17 Dec: a message the visitor sends brings the thread to its end.
 * A [KozmosUserMessage] added to it brings it there wherever the reader was:
 * the message the visitor just sent is in view, and the reply after it is
 * followed from there. While the visitor's latest message is in view,
 * following never moves it above the top, less the thread's top padding, 16 dp
 * (decision 262): a long reply scrolls up as it grows until its question
 * reaches the top, then grows below the fold. It never moves against a scroll
 * in progress, the reader's or the product's. Off, it never scrolls by itself.
 * Nothing it announces depends on the scroll. [scrollState] is the scroll, for
 * a product that reads or moves it.
 */
@Composable
fun KozmosAIMessageList(
    modifier: Modifier = Modifier,
    label: String = "Assistant conversation",
    followLatest: Boolean = true,
    live: Boolean = true,
    scrollState: ScrollState = rememberScrollState(),
    content: @Composable ColumnScope.() -> Unit
) {
    val announcer = remember { KozmosAssistantAnnouncer() }
    val hear = LocalKozmosAssistantHear.current
    // Before the turns' own side effects, which run after this one: the
    // flags they read are the ones this composition set.
    SideEffect {
        announcer.live = live
        announcer.hear = hear
        announcer.settled = true
    }
    val slack = with(LocalDensity.current) { KozmosThreadEndSlack.roundToPx() }
    val sentTop = with(LocalDensity.current) { KozmosThreadSentTop.roundToPx() }
    val scope = rememberCoroutineScope()
    val end = remember(scrollState, scope) { KozmosThreadEnd(scrollState, scope) }
    SideEffect { end.follows = followLatest }
    if (followLatest) {
        LaunchedEffect(scrollState, slack, sentTop) {
            // The extent the reader was last measured against. maxValue is
            // the content less the window, so the thread growing and its
            // window shrinking both move it away from a reader at the end.
            var seen: Int? = null
            snapshotFlow { scrollState.maxValue }.collect { extent ->
                // Unknown (the largest Int) until the thread is first measured.
                if (extent == Int.MAX_VALUE) return@collect
                val opening = seen == null
                val follows = kozmosThreadFollows(seen, scrollState.value, slack)
                seen = extent
                // Never against a scroll in progress, the reader's drag or the
                // product's own: a lower-priority scroll would be refused, and
                // the refusal would end this collection for good.
                if (!follows || scrollState.isScrollInProgress) return@collect
                // It opens at its end, whatever it opens with: no message was
                // sent. After, decision 262: as far as the visitor's latest
                // message allows.
                val target = if (opening) extent else kozmosThreadStop(
                    extent = extent,
                    scrolled = scrollState.value,
                    window = scrollState.viewportSize,
                    sent = end.sentTop(),
                    top = sentTop
                )
                if (target != null) scrollState.scrollTo(target)
            }
        }
    }
    // The rest of KozmosAICompanionPanel's column, where it is in one.
    val fills = LocalKozmosAssistantColumn.current?.run { Modifier.weight(1f) } ?: Modifier
    Box(
        modifier
            .then(fills)
            .fillMaxWidth()
            .semantics {
                contentDescription = label
                isTraversalGroup = true
            }
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(scrollState)
                // The turns' own coordinates, which scroll: where a visitor's
                // message is in them never changes as the reader scrolls.
                .onGloballyPositioned { end.content = it }
                .padding(KozmosDimensions.primitivesLayoutSpacing200),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200)
        ) {
            CompositionLocalProvider(
                LocalKozmosAssistantAnnouncer provides announcer,
                LocalKozmosThreadEnd provides end,
                // A turn's own content is not the panel's column.
                LocalKozmosAssistantColumn provides null
            ) {
                content()
            }
        }
        KozmosAssistantAnnouncerRegion(announcer)
    }
}

/**
 * How near its bottom the reader must be for the thread to be at its end: the
 * thread's own bottom padding, so the last turn is wholly in view there
 * (decision 259). React's and SwiftUI's threads use the same 16.
 */
internal val KozmosThreadEndSlack: Dp = 16.dp

/**
 * Whether the thread scrolls to its end as its extent changes (decision 259):
 * as it is first measured ([before] null), and after, if the reader was at
 * the end before the change — where they are now ([scrolled]), against the
 * extent as it was ([before]), within [slack] px. Growth at the bottom, and
 * the window shrinking, move the end away from a reader who was at it and
 * never move the reader, so this is where they were.
 */
internal fun kozmosThreadFollows(before: Int?, scrolled: Int, slack: Int): Boolean =
    before == null || before - scrolled <= slack

/**
 * How far below the top of the view the visitor's latest message stops as a
 * long reply is followed: the thread's own top padding, so the question sits
 * where the first turn does (decision 262). React's and SwiftUI's threads use
 * the same 16.
 */
internal val KozmosThreadSentTop: Dp = 16.dp

/**
 * Where following takes the thread (decision 262), in px: its end, [extent];
 * or, where that would move the visitor's latest message from in view to
 * above the top less [top], the message [top] below the top; or nowhere
 * (null), a message already nearer the top than [top] never moving. [sent] is
 * the top of that message in the turns, null for none; out of view, decision
 * 259 alone applies.
 */
internal fun kozmosThreadStop(extent: Int, scrolled: Int, window: Int, sent: Int?, top: Int): Int? {
    if (sent == null || sent < scrolled || sent >= scrolled + window) return extent
    val held = sent - top
    return when {
        held >= extent -> extent
        held > scrolled -> held
        else -> null
    }
}

/** A visitor's message, where the thread can find it (decision 262). */
internal class KozmosSentMessage {
    var coordinates: LayoutCoordinates? = null
}

/**
 * What a thread tells its turns: how to bring it to its end, which a
 * [KozmosUserMessage] does once as it is added (decision 259, answered by the
 * owner 17 Dec 2026), and where that message is, which following holds in
 * view (decision 262). Nothing while the thread does not follow.
 */
@Stable
internal class KozmosThreadEnd(private val scroll: ScrollState, private val scope: CoroutineScope) {
    var follows = true

    /** The turns' coordinates, which scroll. */
    var content: LayoutCoordinates? = null

    /** The visitor's latest message. */
    private var latest: KozmosSentMessage? = null

    /** A visitor's message, added: the thread goes to its end. */
    fun sent(message: KozmosSentMessage) {
        latest = message
        if (!follows) return
        scope.launch {
            val end = scroll.maxValue
            // Before the thread is measured it opens at its end anyway. A
            // scroll the reader is in the middle of refuses this one, which
            // only ends this launch.
            if (end != Int.MAX_VALUE) scroll.scrollTo(end)
        }
    }

    /**
     * The top of the visitor's latest message in the turns, in px: null when
     * there is none, or it has left the thread.
     */
    fun sentTop(): Int? {
        val turns = content?.takeIf { it.isAttached } ?: return null
        val message = latest?.coordinates?.takeIf { it.isAttached } ?: return null
        return turns.localPositionOf(message, Offset.Zero).y.toInt()
    }
}

/** The thread a turn is in, for a visitor's message to bring to its end. */
internal val LocalKozmosThreadEnd = staticCompositionLocalOf<KozmosThreadEnd?> { null }

@Preview(name = "A conversation")
@Composable
private fun KozmosAIMessageListPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).height(420.dp)) {
        KozmosAIMessageList {
            KozmosUserMessage("Where's the nearest pharmacy?")
            KozmosAIMessage("Boots, on Level 1, about 2 minutes' walk.")
            KozmosUserMessage("Is it open now?")
            KozmosAIMessage("Looking through this building…", status = KozmosAIMessageStatus.Streaming)
        }
    }
}
