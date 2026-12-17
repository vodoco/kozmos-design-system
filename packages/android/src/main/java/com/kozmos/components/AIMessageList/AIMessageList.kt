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
import androidx.compose.runtime.remember
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.usermessage.KozmosUserMessage
import com.kozmos.contracts.KozmosAIMessageStatus
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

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
 * [followLatest] is React's rule exactly: while it is on, every time the
 * thread grows, by a turn or by the words of one, it scrolls to the very
 * bottom, at once, as React's `scrollTop = scrollHeight`, wherever the reader
 * had scrolled (GAP-064 is open). Off, it never scrolls by itself.
 * [scrollState] is the scroll, for a product that reads or moves it.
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
    if (followLatest) {
        LaunchedEffect(scrollState) {
            // The scroll's extent is unknown (the largest Int) until the
            // thread is first measured.
            snapshotFlow { scrollState.maxValue }.collect { end ->
                if (end != Int.MAX_VALUE) scrollState.scrollTo(end)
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
                .padding(KozmosDimensions.primitivesLayoutSpacing200),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200)
        ) {
            CompositionLocalProvider(
                LocalKozmosAssistantAnnouncer provides announcer,
                // A turn's own content is not the panel's column.
                LocalKozmosAssistantColumn provides null
            ) {
                content()
            }
        }
        KozmosAssistantAnnouncerRegion(announcer)
    }
}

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
