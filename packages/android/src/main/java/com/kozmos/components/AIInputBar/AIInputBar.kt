package com.kozmos.components.aiinputbar

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.surface.KozmosEdge
import com.kozmos.components.KozmosClickableSurface
import com.kozmos.components.aimessagelist.kozmosHairline
import com.kozmos.components.button.kozmosButtonClick
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.iconbutton.LocalKozmosIconButtonGlyphSize
import com.kozmos.components.iconbutton.LocalKozmosIconButtonShape
import com.kozmos.components.kozmosFocusRing
import com.kozmos.components.spinner.KozmosSpinner
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosAIVoiceState
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/** What the microphone draws, by the conversation's state. */
internal enum class KozmosAIMicrophoneMark { Microphone, Off, Speaking, Connecting }

/** What a press on the microphone does. */
internal enum class KozmosAIMicrophonePress { Nothing, Start, End }

/**
 * AIInputBar's rules, React's, kept apart from the drawing so they are tested
 * without a screen: what can be sent, what the microphone is called and does,
 * what the empty field says, and what the region says as the conversation
 * moves.
 */
@Immutable
internal data class KozmosAIInputBarRules(
    val value: String,
    val disabled: Boolean,
    val voiceOn: Boolean,
    val voiceState: KozmosAIVoiceState,
    val placeholder: String,
    val voiceStartLabel: String,
    val voiceEndLabel: String,
    val voiceConnectingLabel: String,
    val voiceListeningLabel: String,
    val voiceSpeakingLabel: String,
    val voiceEndedLabel: String,
    val voiceUnavailableLabel: String,
    val voiceErrorLabel: String
) {
    /** What is sent: the words, trimmed. */
    val trimmed: String get() = value.trim()

    /** Words to send and a bar that is on: never an empty question. */
    val canSend: Boolean get() = !disabled && trimmed.isNotEmpty()

    /** A conversation under way: reaching the model, listening or speaking. */
    val live: Boolean get() = isLive(voiceState)

    /**
     * A microphone that cannot start anything: voice the product cannot
     * start now, or a bar turned off while no conversation is live. One that
     * is live can always be turned off.
     */
    val unavailable: Boolean get() = voiceState == KozmosAIVoiceState.Unavailable || (disabled && !live)

    /** Its name, which is what a press does: never a toggle's, so no pressed state. */
    val microphoneLabel: String
        get() = when {
            unavailable -> voiceUnavailableLabel.ifEmpty { voiceStartLabel }
            live -> voiceEndLabel
            else -> voiceStartLabel
        }

    val press: KozmosAIMicrophonePress
        get() = when {
            unavailable -> KozmosAIMicrophonePress.Nothing
            live -> KozmosAIMicrophonePress.End
            else -> KozmosAIMicrophonePress.Start
        }

    val mark: KozmosAIMicrophoneMark
        get() = when {
            voiceState == KozmosAIVoiceState.Connecting -> KozmosAIMicrophoneMark.Connecting
            voiceState == KozmosAIVoiceState.Speaking -> KozmosAIMicrophoneMark.Speaking
            unavailable || voiceState == KozmosAIVoiceState.Error -> KozmosAIMicrophoneMark.Off
            else -> KozmosAIMicrophoneMark.Microphone
        }

    /** The words for each state: none for idle. */
    fun words(state: KozmosAIVoiceState): String = when (state) {
        KozmosAIVoiceState.Idle -> ""
        KozmosAIVoiceState.Connecting -> voiceConnectingLabel
        KozmosAIVoiceState.Listening -> voiceListeningLabel
        KozmosAIVoiceState.Speaking -> voiceSpeakingLabel
        KozmosAIVoiceState.Unavailable -> voiceUnavailableLabel
        KozmosAIVoiceState.Error -> voiceErrorLabel
    }

    /** What the empty field says: where a live conversation is, in words, else the placeholder. */
    val shownPlaceholder: String
        get() = words(voiceState).takeIf { voiceOn && live && it.isNotEmpty() } ?: placeholder

    /**
     * What the region says as the conversation moves from [previous] to the
     * state now: the new state's words; back to idle, that it ended, only
     * from a live state. Empty for nothing.
     */
    fun announcement(previous: KozmosAIVoiceState): String = when {
        previous == voiceState -> ""
        voiceState != KozmosAIVoiceState.Idle -> words(voiceState)
        isLive(previous) -> voiceEndedLabel
        else -> ""
    }

    companion object {
        fun isLive(state: KozmosAIVoiceState): Boolean =
            state == KozmosAIVoiceState.Connecting || state == KozmosAIVoiceState.Listening ||
                state == KozmosAIVoiceState.Speaking
    }
}

/**
 * Where the visitor asks the assistant, React's `AIInputBar` (decision 70,
 * GAP-141): a field and a send button, and, given [onVoiceStart], a
 * microphone for a spoken conversation between them (decision 22). Voice is
 * presentation only: the product owns the recording and the model, and moves
 * [voiceState], the shared contract's `KozmosAIVoiceState`, along.
 *
 * The row is 16 by 12 inside, its parts 8 apart, with a one-dp rule in the
 * border role along its top. The field is a pill at least 44 tall, a one-dp
 * edge, the card fill (the muted fill when [disabled]), 16 by 8 inside, in
 * the small body text, which follows the reader's font scale; [trailing]
 * sits inside it at its end. While the field or [trailing] has focus a ring
 * two wide in the primary colour is drawn two outside the pill. TalkBack
 * names the field [inputLabel]; the empty field shows [placeholder], or,
 * while a conversation is live, where it is ("Listening…").
 *
 * Send is a 44 circle in the theme fill with Pointr's send mark at 20, named
 * [sendLabel], with a 48 target; it and the keyboard's Send action call
 * [onSubmit] with the words trimmed, only when there are words and the bar is
 * on. [focusRequester] is React's `inputRef`: the product focuses the field
 * with it.
 *
 * The microphone, a 44 circle with a one-dp edge, is named for what a press
 * does — [voiceStartLabel], [voiceEndLabel] while live, [voiceUnavailableLabel]
 * when it cannot start — and has no pressed state. Idle, it is the card fill
 * with the microphone; connecting, the spinner's arc; listening, the
 * microphone, and speaking, the speaker, both on the themed emotion's fill in
 * a primary edge; unavailable, the muted fill and the crossed-out microphone
 * in muted words; failed, the danger emotion's edge and mark. Unavailable, it
 * stays a button TalkBack and the keyboard find, said to be disabled, and a
 * press does nothing, as React's `aria-disabled`; a live one can always be
 * ended, even with the bar disabled. A polite region in the tree from the
 * start says each state the conversation moves to, and that it ended — never
 * the state it is first drawn in.
 */
@Composable
fun KozmosAIInputBar(
    value: String,
    onValueChange: (String) -> Unit,
    onSubmit: (String) -> Unit,
    modifier: Modifier = Modifier,
    placeholder: String = "Ask anything",
    sendLabel: String = "Send",
    inputLabel: String = "Ask the assistant",
    disabled: Boolean = false,
    focusRequester: FocusRequester? = null,
    onVoiceStart: (() -> Unit)? = null,
    onVoiceEnd: (() -> Unit)? = null,
    voiceState: KozmosAIVoiceState = KozmosAIVoiceState.Idle,
    voiceStartLabel: String = "Start voice conversation",
    voiceEndLabel: String = "End voice conversation",
    voiceConnectingLabel: String = "Connecting…",
    voiceListeningLabel: String = "Listening…",
    voiceSpeakingLabel: String = "Assistant is speaking…",
    voiceEndedLabel: String = "Voice conversation ended",
    voiceUnavailableLabel: String = "Voice conversation unavailable",
    voiceErrorLabel: String = "Voice conversation failed. Try again.",
    trailing: (@Composable () -> Unit)? = null
) {
    val rules = KozmosAIInputBarRules(
        value, disabled, onVoiceStart != null, voiceState, placeholder, voiceStartLabel, voiceEndLabel,
        voiceConnectingLabel, voiceListeningLabel, voiceSpeakingLabel, voiceEndedLabel, voiceUnavailableLabel,
        voiceErrorLabel
    )
    val submit = { if (rules.canSend) onSubmit(rules.trimmed) }
    Box(modifier.fillMaxWidth()) {
        KozmosAIInputRow(rules, onValueChange, submit, sendLabel, inputLabel, focusRequester, onVoiceStart, onVoiceEnd, trailing)
        // Over the row, not in it, so it takes no place between its parts.
        if (onVoiceStart != null) KozmosAIVoiceRegion(rules)
    }
}

@Composable
private fun KozmosAIInputRow(
    rules: KozmosAIInputBarRules,
    onValueChange: (String) -> Unit,
    submit: () -> Unit,
    sendLabel: String,
    inputLabel: String,
    focusRequester: FocusRequester?,
    onVoiceStart: (() -> Unit)?,
    onVoiceEnd: (() -> Unit)?,
    trailing: (@Composable () -> Unit)?
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .kozmosHairline(KozmosThemeTokens.semanticsBorderSubtle, top = true)
            // The rule takes its own 1, as React's border does.
            .kozmosInsideEdge(KozmosEdge.Top)
            .padding(
                horizontal = KozmosDimensions.primitivesLayoutSpacing200,
                vertical = KozmosDimensions.primitivesLayoutSpacing150
            ),
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
        verticalAlignment = Alignment.CenterVertically
    ) {
        KozmosAIInputField(rules, onValueChange, submit, inputLabel, focusRequester, trailing, Modifier.weight(1f))
        if (onVoiceStart != null) KozmosAIMicrophone(rules, onVoiceStart, onVoiceEnd)
        CompositionLocalProvider(LocalKozmosIconButtonGlyphSize provides 20.dp, LocalKozmosIconButtonShape provides CircleShape) {
            KozmosIconButton(
                icon = KozmosPointrIcons.Send01,
                onClick = submit,
                contentDescription = sendLabel,
                variant = KozmosIconButtonVariant.Default,
                enabled = rules.canSend
            )
        }
    }
}

@Composable
private fun KozmosAIInputField(
    rules: KozmosAIInputBarRules,
    onValueChange: (String) -> Unit,
    submit: () -> Unit,
    inputLabel: String,
    focusRequester: FocusRequester?,
    trailing: (@Composable () -> Unit)?,
    modifier: Modifier
) {
    val pill = CircleShape
    var focusWithin by remember { mutableStateOf(false) }
    // The field's words on its own fill, never the glass panel's.
    val muted = kozmosMutedForeground(KozmosSurfaceStyle.Solid)
    val style = MaterialTheme.typography.bodyMedium.copy(
        color = if (rules.disabled) KozmosDisabled.Ink else KozmosInk.Default
    )
    Row(
        modifier = modifier
            // Rings the whole pill, trailing included, as React's focus-within.
            .onFocusChanged { focusWithin = it.hasFocus }
            .kozmosFocusRing(focusWithin, pill)
            .heightIn(min = 44.dp)
            .background(
                if (rules.disabled) KozmosDisabled.Fill else KozmosThemeTokens.primitivesColorsBackground0,
                pill
            )
            .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, pill)
            .kozmosInsideEdge()
            .padding(
                horizontal = KozmosDimensions.primitivesLayoutSpacing200,
                vertical = KozmosDimensions.primitivesLayoutSpacing100
            ),
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
        verticalAlignment = Alignment.CenterVertically
    ) {
        BasicTextField(
            value = rules.value,
            onValueChange = onValueChange,
            enabled = !rules.disabled,
            singleLine = true,
            textStyle = style,
            cursorBrush = SolidColor(KozmosThemeTokens.primitivesColorsTheme600),
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
            // Enter presses Send on the web, so the keyboard's is told as it is.
            keyboardActions = kozmosButtonClick("default", enabled = rules.canSend, onClick = submit).let { send -> KeyboardActions(onSend = { send() }) },
            modifier = Modifier
                .weight(1f)
                .then(if (focusRequester != null) Modifier.focusRequester(focusRequester) else Modifier)
                .semantics { contentDescription = inputLabel },
            decorationBox = { field ->
                Box(contentAlignment = Alignment.CenterStart) {
                    if (rules.value.isEmpty()) {
                        Text(rules.shownPlaceholder, style = style.copy(color = if (rules.disabled) KozmosDisabled.Ink else muted), maxLines = 1)
                    }
                    field()
                }
            }
        )
        trailing?.invoke()
    }
}

@Composable
private fun KozmosAIMicrophone(
    rules: KozmosAIInputBarRules,
    onVoiceStart: () -> Unit,
    onVoiceEnd: (() -> Unit)?
) {
    val source = remember { MutableInteractionSource() }
    val focused by source.collectIsFocusedAsState()
    val hovered by source.collectIsHoveredAsState()
    val card = KozmosThemeTokens.primitivesColorsBackground0
    val (fill, ink, edge) = when {
        rules.unavailable -> Triple(
            KozmosDisabled.Fill,
            KozmosDisabled.Ink,
            KozmosThemeTokens.semanticsBorderSubtle
        )
        rules.live -> Triple(
            KozmosThemeTokens.semanticsEmotionThemedSurface,
            KozmosThemeTokens.semanticsEmotionThemedOnsurface,
            KozmosThemeTokens.primitivesColorsTheme600
        )
        rules.voiceState == KozmosAIVoiceState.Error -> Triple(
            if (hovered) KozmosThemeTokens.semanticsHoverFill else card,
            KozmosThemeTokens.semanticsEmotionDangerText,
            KozmosThemeTokens.semanticsEmotionDangerText
        )
        else -> Triple(
            if (hovered) KozmosThemeTokens.semanticsHoverFill else card,
            KozmosInk.Default,
            KozmosThemeTokens.semanticsBorderSubtle
        )
    }
    val name = rules.microphoneLabel
    val unavailable = rules.unavailable
    KozmosClickableSurface(
        onClick = {
            when (rules.press) {
                KozmosAIMicrophonePress.Start -> onVoiceStart()
                KozmosAIMicrophonePress.End -> onVoiceEnd?.invoke()
                KozmosAIMicrophonePress.Nothing -> Unit
            }
        },
        modifier = Modifier
            .size(44.dp)
            .semantics {
                contentDescription = name
                // React's aria-disabled: found, said to be off, inert.
                if (unavailable) disabled()
            },
        enabled = true,
        shape = CircleShape,
        color = fill,
        contentColor = ink,
        interactionSource = source,
        indication = null,
        focusRing = focused,
        border = BorderStroke(1.dp, edge)
    ) {
        Box(contentAlignment = Alignment.Center) {
            when (rules.mark) {
                KozmosAIMicrophoneMark.Connecting -> KozmosSpinner(
                    modifier = Modifier.clearAndSetSemantics {},
                    dimension = 20.dp,
                    color = ink
                )
                KozmosAIMicrophoneMark.Speaking ->
                    Icon(KozmosPointrIcons.VolumeMax, contentDescription = null, tint = ink, modifier = Modifier.size(20.dp))
                KozmosAIMicrophoneMark.Off ->
                    Icon(KozmosPointrIcons.MicrophoneOff01, contentDescription = null, tint = ink, modifier = Modifier.size(20.dp))
                KozmosAIMicrophoneMark.Microphone ->
                    Icon(KozmosPointrIcons.Microphone01, contentDescription = null, tint = ink, modifier = Modifier.size(20.dp))
            }
        }
    }
}

/**
 * The polite region the conversation's states are said through, in the
 * tree from the start, so a change is read: what React's `role="status"`
 * span says. Nothing for the state it is first drawn in.
 */
@Composable
private fun KozmosAIVoiceRegion(rules: KozmosAIInputBarRules) {
    var said by remember { mutableStateOf(rules.voiceState to "") }
    if (said.first != rules.voiceState) {
        // As React sets it while it renders: there when the state is.
        said = rules.voiceState to rules.announcement(said.first)
    }
    val words = said.second
    Box(
        Modifier
            .size(1.dp)
            .clearAndSetSemantics {
                liveRegion = LiveRegionMode.Polite
                if (words.isNotEmpty()) contentDescription = words
            }
    )
}

@Composable
private fun PreviewBars() {
    Column(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0)) {
        KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {})
        KozmosAIInputBar(value = "Where's the nearest pharmacy?", onValueChange = {}, onSubmit = {}, onVoiceStart = {}, onVoiceEnd = {})
        for (state in KozmosAIVoiceState.entries) {
            KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}, onVoiceStart = {}, onVoiceEnd = {}, voiceState = state)
        }
        KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}, disabled = true, onVoiceStart = {}, onVoiceEnd = {})
    }
}

@Preview(name = "States", heightDp = 900)
@Composable
private fun KozmosAIInputBarPreview() = KozmosMaterialTheme { PreviewBars() }

@Preview(name = "Right to left", locale = "ar")
@Composable
private fun KozmosAIInputBarRtlPreview() = KozmosMaterialTheme {
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0)) {
            KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}, placeholder = "اسأل أي شيء", onVoiceStart = {})
        }
    }
}

@Preview(name = "Dark, largest text", fontScale = 2f, heightDp = 1400, uiMode = android.content.res.Configuration.UI_MODE_NIGHT_YES)
@Composable
private fun KozmosAIInputBarDarkPreview() = KozmosMaterialTheme { PreviewBars() }
