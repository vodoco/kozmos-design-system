package com.kozmos.components.usermessage

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.aimessagelist.KozmosAssistantAnnouncement
import com.kozmos.components.aimessagelist.KozmosAssistantTurnVoice
import com.kozmos.components.aimessagelist.KozmosSentMessage
import com.kozmos.components.aimessagelist.LocalKozmosThreadEnd
import com.kozmos.components.aimessagelist.kozmosThreadTurn
import com.kozmos.components.aimessagelist.kozmosTurnBubbleWidth
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * The visitor's turn in the assistant's thread, React's `UserMessage`
 * (decision 70, GAP-141): filled and at the end of the row, against the
 * assistant's outlined bubble at the start, so the two differ by side and
 * fill, not by colour alone (Story 5 AC2).
 *
 * The bubble is at most 85 % of the row's width, the container radius, in
 * the theme fill (theme 500) with the themed button's words (decision 59),
 * 16 by 12 inside, in the small body text, which follows the reader's font
 * scale. It mirrors right to left.
 *
 * TalkBack reads it as one element, [speakerLabel] first — "You said, Where is
 * the lift?" — as React's hidden label: side and fill tell the turns apart
 * and TalkBack hears neither (row 61). The label is never drawn. English by
 * default: the product has the language. An empty string leaves it out, for
 * a product that names the speaker where everyone can see it.
 *
 * Inside a KozmosAIMessageList that is already on screen, the turn is said
 * once as it arrives, politely, as React's log reads it.
 *
 * Answered by the owner 17 Dec: a message the visitor sends brings the thread
 * to its end. Added to a KozmosAIMessageList below its turns, it brings the
 * thread there however far up the visitor had scrolled, or, where the end
 * would put it above the top, to the message 16 dp below the top, so the
 * message they just sent is in view and the reply after it is followed
 * (decisions 259 and 262, as React's UserMessage). The thread judges it once,
 * as it is first placed: the thread is a Column, not a lazy list, so that is
 * when it is added. Scrolling past it, recomposing it, older history inserted
 * above it, or the message composed anew where it was (its key changed), does
 * not. While it is the visitor's lowest message and in view, the thread never
 * follows a reply so far that it goes above the top: a long reply is read
 * from this question, its start in view and the rest below the fold
 * (decision 262). Nothing while the thread's followLatest is off, and nothing
 * outside a thread.
 */
@Composable
fun KozmosUserMessage(
    text: String,
    modifier: Modifier = Modifier,
    speakerLabel: String = "You said"
) {
    val spoken = KozmosAssistantAnnouncement.visitor(text, speakerLabel)
    KozmosAssistantTurnVoice(status = null, arrival = { spoken })
    val thread = LocalKozmosThreadEnd.current
    // Where it is, for the thread to judge it a send and hold it in view
    // (decision 262), while it is in the thread.
    val sent = remember { KozmosSentMessage() }
    DisposableEffect(thread, sent) {
        thread?.add(sent)
        onDispose { thread?.remove(sent) }
    }
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer)
    Box(
        Modifier.kozmosThreadTurn().then(modifier).fillMaxWidth().onGloballyPositioned {
            sent.coordinates = it
            if (!sent.placed) {
                sent.placed = true
                thread?.placed(sent)
            }
        },
        contentAlignment = Alignment.TopEnd
    ) {
        Box(
            Modifier
                .kozmosTurnBubbleWidth()
                // Before the padding, so TalkBack's frame is the whole bubble.
                .clearAndSetSemantics { contentDescription = spoken }
                .background(KozmosThemeTokens.primitivesColorsTheme500, shape)
                .padding(
                    horizontal = KozmosDimensions.primitivesLayoutSpacing200,
                    vertical = KozmosDimensions.primitivesLayoutSpacing150
                )
        ) {
            Text(
                text = text,
                style = MaterialTheme.typography.bodyMedium,
                color = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle
            )
        }
    }
}

@Preview(name = "Default")
@Composable
private fun KozmosUserMessagePreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
        KozmosUserMessage("Where's the nearest pharmacy?")
    }
}

@Preview(name = "Right to left", locale = "ar")
@Composable
private fun KozmosUserMessageRtlPreview() = KozmosMaterialTheme {
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
            KozmosUserMessage("أين أقرب صيدلية؟", speakerLabel = "قلت")
        }
    }
}

@Preview(name = "Dark, largest text", fontScale = 2f, uiMode = android.content.res.Configuration.UI_MODE_NIGHT_YES)
@Composable
private fun KozmosUserMessageDarkPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
        KozmosUserMessage("Where's the nearest pharmacy?")
    }
}
