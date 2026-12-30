package com.kozmos.components.aicompanionpanel

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusGroup
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.adaptivemapshell.KozmosClaimPanelFill
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelClearanceTop
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelInsetTop
import com.kozmos.components.aiinputbar.KozmosAIInputBar
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.aimessagelist.KozmosAIMessageList
import com.kozmos.components.aimessagelist.LocalKozmosAssistantColumn
import com.kozmos.components.aimessagelist.kozmosHairline
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.KozmosButtonSize
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.notice.KozmosNotice
import com.kozmos.components.notice.KozmosNoticeTone
import com.kozmos.components.surface.KozmosEdge
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.LocalKozmosSurfaceStyle
import com.kozmos.components.surface.kozmosDrawnSize
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.usermessage.KozmosUserMessage
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import kotlinx.coroutines.launch

/**
 * When the panel moves focus in and hands it back, React's rules (row 60,
 * decision 16), kept apart from the drawing so they are tested without a
 * screen.
 */
internal object KozmosAICompanionPanelFocus {
    /**
     * Whether this composition is the visitor opening it. After the first,
     * it is: open now, and not before. On the first ([firstAppearance]),
     * only when [open][KozmosAICompanionPanel] was left out ([openGiven]
     * false), composing it being opening it, as React's mount is: given
     * `true` from the start it is on screen opened by nobody, and takes no
     * focus (decision 16).
     */
    fun opens(wasOpen: Boolean, isOpen: Boolean, openGiven: Boolean, firstAppearance: Boolean): Boolean =
        if (firstAppearance) isOpen && !openGiven else isOpen && !wasOpen

    /**
     * Whether it takes focus as it opens: not when a part inside has already
     * taken it, which is left alone, nor when the product's
     * `onOpenAutoFocus` has moved it ([productMoved]).
     */
    fun takesFocus(opened: Boolean, focusInside: Boolean, productMoved: Boolean): Boolean =
        opened && !focusInside && !productMoved

    /**
     * Whether focus is handed back as it closes: only focus that went down
     * with it. A product that has already put focus outside keeps it there.
     */
    fun handsBack(wasOpen: Boolean, isOpen: Boolean, focusInside: Boolean): Boolean =
        wasOpen && !isOpen && focusInside
}

/** What the panel keeps between frames, outside composition. */
private class KozmosAICompanionPanelMemory {
    /** Whether it was open at the last composition applied; null before the first. */
    var wasOpen: Boolean? = null
    var focusInside = false
    /** The panel itself is focusable only as it takes focus, as React's `tabIndex={-1}`: never a Tab stop. */
    var rootTakesFocus = false
}

/**
 * The assistant's surface, React's `AICompanionPanel` (decision 70, GAP-141):
 * a header, an optional [banner], and [content], the thread then the input —
 * a KozmosAIMessageList, which fills the height the others leave, and a
 * KozmosAIInputBar.
 *
 * It fills its box on the background fill (background 0, solid even in a
 * glass shell panel). The header is a row 16 in from the sides and 12 above
 * its rule: a 32 circle in the border role holding Pointr's stars at 16 in the
 * primary colour, hidden; [title], a heading on one line in the base text,
 * semibold, truncated; and, given [onClose], the details card's close
 * (decision 73), an outline neutral 44 with Pointr's cross at 20, named
 * [closeLabel]. Above it, 12, or, in an AdaptiveMapShell's panel, what tops
 * the shell's own space up to 12, and the grip's clearance in a sheet. The
 * banner — the Story 14 notice, an offline EmptyState — sits under it 16 in,
 * 16 above and 12 below, over a rule. TalkBack names the panel by [title], as
 * a pane. With no [onClose] there is no close, for a host app that turns the
 * assistant off (Story 18): whatever opened the panel closes it.
 *
 * [open] left out, the panel is open, and composing it is opening it. Given,
 * keep the panel composed and turn it on when the visitor opens it — from
 * KozmosAISearchButton, usually. Closed, it draws nothing. It moves focus in
 * only when the visitor opens it (decision 16): given `true` from the start,
 * it was opened by nobody and takes nothing. As it opens, focus goes to the
 * panel, and TalkBack with it; [onOpenAutoFocus] is asked first, and
 * returning true says the product has put focus where it wants it, in the
 * field through KozmosAIInputBar's `focusRequester`, say: React's
 * `preventDefault()`. Nothing moves when a part inside has taken focus as it
 * opened. As it closes with focus inside, focus is handed back:
 * [onCloseAutoFocus] first, true when the product has moved it itself; else,
 * over [covering], to what had it there as the panel opened. Compose cannot
 * name the node that had focus anywhere else, so a panel that covers nothing
 * hands back only through [onCloseAutoFocus]; without it, focus goes where
 * the system puts it. In an AdaptiveMapShell's panel, give the
 * KozmosAISearchButton that opened it a FocusRequester and request it there,
 * returning true, as the docs' second Compose example does.
 *
 * [covering] is what the open panel is laid over and fills, React's panel
 * placed `absolute inset-0` in its frame (GAP-93): while it is open, what it
 * covers is out of reach — TalkBack does not find it, Tab does not step back
 * into it, no press reaches it, and a request for focus on a control in it,
 * through the product's own FocusRequester too, is refused, focus staying
 * where it was — and it is given back as the panel closes. Without it the
 * panel is in its caller's layout and covers nothing.
 *
 * A hardware keyboard's Escape, and the system's Back, close it when
 * [onClose] is given; an Escape a part inside has used is left alone. Inside
 * an AdaptiveMapShell's panel, it fills the panel while it is open: beside the
 * map the panel takes its whole height rather than its content's, in a sheet
 * the content is the sheet's height, and the shell keeps no 16 below it, as
 * the input ends the panel.
 */
@OptIn(ExperimentalComposeUiApi::class)
@Composable
fun KozmosAICompanionPanel(
    modifier: Modifier = Modifier,
    open: Boolean? = null,
    title: String = "Assistant",
    onClose: (() -> Unit)? = null,
    closeLabel: String = "Close assistant",
    onOpenAutoFocus: (() -> Boolean)? = null,
    onCloseAutoFocus: (() -> Boolean)? = null,
    banner: (@Composable () -> Unit)? = null,
    covering: (@Composable () -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val isOpen = open ?: true
    val memory = remember { KozmosAICompanionPanelMemory() }
    val panelFocus = remember { FocusRequester() }
    val coveredFocus = remember { FocusRequester() }
    val scope = rememberCoroutineScope()
    val openNow by rememberUpdatedState(isOpen)
    val openFocus by rememberUpdatedState(onOpenAutoFocus)
    val closeFocus by rememberUpdatedState(onCloseAutoFocus)
    val close by rememberUpdatedState(onClose)
    val covers = covering != null

    // Read as this composition starts, before the panel goes: did focus go
    // down with it? And is this the visitor opening it?
    val wasOpen = memory.wasOpen ?: false
    val handBack = KozmosAICompanionPanelFocus.handsBack(wasOpen, isOpen, memory.focusInside)
    val opened = KozmosAICompanionPanelFocus.opens(wasOpen, isOpen, openGiven = open != null, firstAppearance = memory.wasOpen == null)
    SideEffect {
        memory.wasOpen = isOpen
        if (handBack) {
            memory.focusInside = false
            scope.launch {
                // A frame on, what the panel covered takes focus again.
                withFrameNanos { }
                if (closeFocus?.invoke() == true || !covers) return@launch
                try {
                    coveredFocus.restoreFocusedChild()
                } catch (_: IllegalStateException) {
                    // Not on screen: focus stays where the system puts it.
                }
            }
        }
        if (opened) {
            // Now, while what the panel covers still has focus.
            if (covers) {
                try {
                    coveredFocus.saveFocusedChild()
                } catch (_: IllegalStateException) {
                    // Not laid out yet: nothing had focus there.
                }
            }
            scope.launch {
                // Laid out, and any part inside has had its chance to take focus.
                withFrameNanos { }
                if (!openNow || memory.focusInside) return@launch
                val moved = openFocus?.invoke() == true
                if (!KozmosAICompanionPanelFocus.takesFocus(true, memory.focusInside, moved)) return@launch
                memory.rootTakesFocus = true
                try {
                    panelFocus.requestFocus()
                } catch (_: IllegalStateException) {
                    memory.rootTakesFocus = false
                }
            }
        }
    }
    // Leaving the screen open is closing it, as React's unmount.
    DisposableEffect(Unit) {
        onDispose {
            if (memory.wasOpen == true && memory.focusInside) closeFocus?.invoke()
        }
    }
    BackHandler(enabled = isOpen && onClose != null) { close?.invoke() }

    if (!covers) {
        if (isOpen) {
            KozmosAICompanionPanelBody(modifier, title, onClose, closeLabel, banner, memory, panelFocus, content)
        }
        return
    }
    Box(modifier) {
        Box(
            Modifier
                // Out of TalkBack's reach while it is covered.
                .then(if (isOpen) Modifier.clearAndSetSemantics { } else Modifier)
                .focusRequester(coveredFocus)
                // And out of a request's. In Compose 1.6.0 a request on any
                // control in here, the product's own FocusRequester on it
                // included, walks up to this group first and, while the
                // group does not hold focus, asks its `enter`
                // (performCustomRequestFocus, then performCustomEnter), which
                // refuses: the request does nothing and focus stays where it
                // was, as React's inert frame leaves it. It does not refuse a
                // move inside the group while focus is already in it. Tab is
                // kept out by the layout below, not by this.
                .focusProperties { if (isOpen) enter = { FocusRequester.Cancel } }
                .focusGroup()
                // Measured, so it keeps its size and state, but not placed
                // while the panel's fill hides it: what is not placed is not
                // drawn, takes no press, and Tab passes it by, as React's
                // inert frame is passed by.
                .layout { measurable, constraints ->
                    val covered = measurable.measure(constraints)
                    layout(covered.width, covered.height) { if (!isOpen) covered.place(0, 0) }
                }
        ) {
            covering?.invoke()
        }
        if (isOpen) {
            KozmosAICompanionPanelBody(
                Modifier.matchParentSize(), title, onClose, closeLabel, banner, memory, panelFocus, content
            )
        }
    }
}

@OptIn(ExperimentalComposeUiApi::class)
@Composable
private fun KozmosAICompanionPanelBody(
    modifier: Modifier,
    title: String,
    onClose: (() -> Unit)?,
    closeLabel: String,
    banner: (@Composable () -> Unit)?,
    memory: KozmosAICompanionPanelMemory,
    panelFocus: FocusRequester,
    content: @Composable ColumnScope.() -> Unit
) {
    // It fills an AdaptiveMapShell's panel while it is open (GAP-124).
    KozmosClaimPanelFill()
    val close by rememberUpdatedState(onClose)
    val rule = KozmosThemeTokens.semanticsBorderSubtle
    // In a shell's panel, the 12 above the header tops up what the shell
    // already leaves, and keeps the grip's clearance in a sheet.
    val headerTop = maxOf(LocalKozmosPanelClearanceTop.current, KozmosDimensions.primitivesLayoutSpacing150 - LocalKozmosPanelInsetTop.current)
    CompositionLocalProvider(
        LocalContentColor provides KozmosInk.Default,
        // Its own fill is solid, even on a glass panel: muted words are muted.
        LocalKozmosSurfaceStyle provides KozmosSurfaceStyle.Solid
    ) {
        Column(
            modifier
                .fillMaxSize()
                .background(KozmosThemeTokens.primitivesColorsBackground0)
                // No press passes through to what is beneath.
                .pointerInput(Unit) { awaitPointerEventScope { while (true) awaitPointerEvent() } }
                .semantics { paneTitle = title }
                .onKeyEvent { event ->
                    val escape = event.key == Key.Escape && event.type == KeyEventType.KeyUp
                    val closing = escape && close != null
                    if (closing) close?.invoke()
                    closing
                }
                .onFocusChanged {
                    memory.focusInside = it.hasFocus
                    if (!it.isFocused) memory.rootTakesFocus = false
                }
                .focusRequester(panelFocus)
                .focusProperties { canFocus = memory.rootTakesFocus }
                .focusable()
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .kozmosHairline(rule, top = false)
                    .kozmosInsideEdge(KozmosEdge.Bottom)
                    .padding(
                        start = KozmosDimensions.primitivesLayoutSpacing200,
                        end = KozmosDimensions.primitivesLayoutSpacing200,
                        top = headerTop.coerceAtLeast(0.dp),
                        bottom = KozmosDimensions.primitivesLayoutSpacing150
                    ),
                horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    Modifier
                        .size(32.dp)
                        .border(1.dp, rule, CircleShape)
                        .clearAndSetSemantics { },
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        KozmosPointrIcons.Stars01,
                        contentDescription = null,
                        tint = KozmosThemeTokens.primitivesColorsTheme600,
                        modifier = Modifier.size(16.dp)
                    )
                }
                Text(
                    text = title,
                    modifier = Modifier.weight(1f).semantics { heading() },
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                if (onClose != null) {
                    KozmosButton(
                        onClick = { close?.invoke() },
                        // As it is drawn, 44: 16 from the end, 12 over it and under it.
                        modifier = Modifier.kozmosDrawnSize().semantics { contentDescription = closeLabel },
                        variant = KozmosButtonVariant.Outline,
                        emotion = KozmosButtonEmotion.Neutral,
                        size = KozmosButtonSize.Icon
                    ) {
                        Icon(KozmosPointrIcons.XClose, contentDescription = null, modifier = Modifier.size(20.dp))
                    }
                }
            }
            if (banner != null) {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .kozmosHairline(rule, top = false)
                        .kozmosInsideEdge(KozmosEdge.Bottom)
                        .padding(
                            start = KozmosDimensions.primitivesLayoutSpacing200,
                            end = KozmosDimensions.primitivesLayoutSpacing200,
                            top = KozmosDimensions.primitivesLayoutSpacing200,
                            bottom = KozmosDimensions.primitivesLayoutSpacing150
                        )
                ) {
                    banner()
                }
            }
            // The thread fills what the header and the input leave.
            CompositionLocalProvider(LocalKozmosAssistantColumn provides this) {
                content()
            }
        }
    }
}

@Composable
private fun PreviewPanel(banner: Boolean = false) {
    KozmosAICompanionPanel(
        onClose = {},
        banner = if (banner) ({ KozmosNotice("Answers can be wrong. Check opening hours.", tone = KozmosNoticeTone.Info) }) else null
    ) {
        KozmosAIMessageList {
            KozmosUserMessage("Where's the nearest pharmacy?")
            KozmosAIMessage("Boots, on Level 1, about 2 minutes' walk.")
        }
        KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}, onVoiceStart = {})
    }
}

@Preview(name = "Default", heightDp = 640)
@Composable
private fun KozmosAICompanionPanelPreview() = KozmosMaterialTheme {
    Box(Modifier.height(640.dp)) { PreviewPanel() }
}

@Preview(name = "With a banner", heightDp = 640)
@Composable
private fun KozmosAICompanionPanelBannerPreview() = KozmosMaterialTheme {
    Box(Modifier.height(640.dp)) { PreviewPanel(banner = true) }
}

@Preview(name = "Right to left", locale = "ar", heightDp = 640)
@Composable
private fun KozmosAICompanionPanelRtlPreview() = KozmosMaterialTheme {
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        Box(Modifier.height(640.dp)) { PreviewPanel() }
    }
}

@Preview(name = "Dark, largest text", fontScale = 2f, heightDp = 800, uiMode = android.content.res.Configuration.UI_MODE_NIGHT_YES)
@Composable
private fun KozmosAICompanionPanelDarkPreview() = KozmosMaterialTheme {
    Box(Modifier.height(800.dp)) { PreviewPanel(banner = true) }
}
