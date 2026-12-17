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
import androidx.compose.runtime.LaunchedEffect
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
 * to its end. Added to a KozmosAIMessageList, it brings the thread there
 * however far up the visitor had scrolled, so the message they just sent is in view and
 * the reply after it is followed (decision 259, as React's UserMessage).
 * Once, as it is first composed: the thread is a Column, not a lazy list, so
 * that is when it is added, and scrolling past it or recomposing the same
 * turns does not. While it is in view the thread never follows a reply so far
 * that it goes above the top: a long reply is read from this question, its
 * start in view and the rest below the fold (decision 262). Nothing while the
 * thread's followLatest is off, and nothing outside a thread.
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
    // Where it is, for the thread to hold in view (decision 262).
    val sent = remember { KozmosSentMessage() }
    LaunchedEffect(Unit) { thread?.sent(sent) }
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer)
    Box(
        modifier.fillMaxWidth().onGloballyPositioned { sent.coordinates = it },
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
