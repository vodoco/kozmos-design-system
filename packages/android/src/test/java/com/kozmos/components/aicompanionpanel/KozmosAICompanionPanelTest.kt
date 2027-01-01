package com.kozmos.components.aicompanionpanel

import android.os.SystemClock
import android.view.KeyEvent
import androidx.activity.OnBackPressedDispatcher
import androidx.activity.OnBackPressedDispatcherOwner
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusDirection
import androidx.compose.ui.focus.FocusManager
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleRegistry
import app.cash.paparazzi.DeviceConfig
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapShell
import com.kozmos.components.adaptivemapshell.KozmosMapPanelDetent
import com.kozmos.components.adaptivemapshell.KozmosMapPanelPresentation
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelInsetBottom
import com.kozmos.components.aiinputbar.KozmosAIInputBar
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.aimessagelist.KozmosAIMessageList
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.live
import com.kozmos.components.press
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.usermessage.KozmosUserMessage
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The assistant's surface, React's AICompanionPanel (decisions 16, 70 and
 * 73, GAP-93): its rules for focus, what TalkBack finds, focus moving in as
 * the visitor opens it and back as it closes, what it covers kept out of
 * reach, Escape and Back, and the shell's panel it fills.
 */
class KozmosAICompanionPanelTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var density = 1f

    // region rules

    @Test fun itOpensForTheVisitorOnlyNeverOnAppearingGivenOpen() {
        val opens = KozmosAICompanionPanelFocus::opens
        assertTrue("open left out: appearing is opening", opens(false, true, false, true))
        assertFalse("given open from the start: opened by nobody (decision 16)", opens(false, true, true, true))
        assertFalse("given closed from the start", opens(false, false, true, true))
        assertTrue("turned on after it appeared", opens(false, true, true, false))
        assertFalse("still open", opens(true, true, true, false))
        assertFalse("closing", opens(true, false, true, false))
    }

    @Test fun itTakesFocusOnlyWhenNothingInsideHasAndTheProductDidNot() {
        assertTrue(KozmosAICompanionPanelFocus.takesFocus(opened = true, focusInside = false, productMoved = false))
        assertFalse("a part inside took it", KozmosAICompanionPanelFocus.takesFocus(opened = true, focusInside = true, productMoved = false))
        assertFalse("onOpenAutoFocus moved it", KozmosAICompanionPanelFocus.takesFocus(opened = true, focusInside = false, productMoved = true))
        assertFalse("not opening", KozmosAICompanionPanelFocus.takesFocus(opened = false, focusInside = false, productMoved = false))
    }

    @Test fun itHandsBackOnlyFocusThatWentDownWithIt() {
        assertTrue(KozmosAICompanionPanelFocus.handsBack(wasOpen = true, isOpen = false, focusInside = true))
        assertFalse("focus was outside already", KozmosAICompanionPanelFocus.handsBack(wasOpen = true, isOpen = false, focusInside = false))
        assertFalse("not closing", KozmosAICompanionPanelFocus.handsBack(wasOpen = true, isOpen = true, focusInside = true))
        assertFalse("was not open", KozmosAICompanionPanelFocus.handsBack(wasOpen = false, isOpen = false, focusInside = true))
    }

    // endregion

    // region what TalkBack finds

    @Composable private fun Thread() {
        KozmosAIMessageList {
            KozmosUserMessage("Where's the nearest pharmacy?")
            KozmosAIMessage("Boots, on Level 1.")
        }
        KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {})
    }

    private fun read(content: @Composable () -> Unit): ReadSemantics = paparazzi.readSemantics {
        density = LocalDensity.current.density
        KozmosMaterialTheme { Box(Modifier.width(400.dp).height(640.dp)) { content() } }
    }

    private fun ReadSemantics.pane(): ReadNode = unmerged.single { it.paneTitle != null }

    @Test fun theHeaderIsAHeadingAndTheCloseAndThePaneIsNamedByTheTitle() {
        val tree = read { KozmosAICompanionPanel(onClose = {}) { Thread() } }
        assertEquals("Assistant", tree.pane().paneTitle)
        val title = tree.saying("Assistant")
        assertTrue("the title is a heading", title.heading)
        val close = tree.named("Close assistant")
        assertEquals(Role.Button, close.role)
        assertEquals("the close is 44 square", 44f, close.bounds.width / density, 0.5f)
        assertTrue("the title is read before the close", tree.merged.indexOf(title) < tree.merged.indexOf(close))
        assertTrue("the stars are not read", tree.merged.none { it.role == Role.Image })
        assertEquals("the panel fills its box", 640f, tree.pane().bounds.height / density, 0.5f)

        val named = read { KozmosAICompanionPanel(title = "Asistan", closeLabel = "Asistanı kapat", onClose = {}) { Thread() } }
        assertEquals("Asistan", named.pane().paneTitle)
        named.named("Asistanı kapat")
    }

    @Test fun withNoOnCloseThereIsNoClose() {
        val tree = read { KozmosAICompanionPanel { Thread() } }
        assertTrue(tree.names().none { it == "Close assistant" })
    }

    @Test fun theBannerSitsBetweenTheHeaderAndTheThread() {
        val tree = read {
            KozmosAICompanionPanel(onClose = {}, banner = {
                Box(Modifier.fillMaxWidth().height(40.dp).semantics { contentDescription = "Offline notice" })
            }) { Thread() }
        }
        val close = tree.named("Close assistant").bounds
        val banner = tree.named("Offline notice").bounds
        val thread = tree.named("Assistant conversation").bounds
        // Under the header's 12 and its rule of 1, 16 above the banner; 12 under it to its rule of 1 and the thread.
        assertEquals("12 under the header's row and its rule, then 16 above the banner", 29f, (banner.top - close.bottom) / density, 0.5f)
        assertEquals("16 in from the start", 16f, banner.left / density, 0.5f)
        assertEquals("12 under the banner, its rule and the thread", 13f, (thread.top - banner.bottom) / density, 0.5f)
    }

    @Test fun theThreadTakesWhatTheHeaderAndTheInputLeave() {
        val tree = read {
            KozmosAICompanionPanel(onClose = {}) {
                KozmosAIMessageList { KozmosUserMessage("Where's the nearest pharmacy?") }
                KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}, modifier = Modifier.semantics { contentDescription = "Input probe" })
            }
        }
        val thread = tree.named("Assistant conversation").bounds
        val input = tree.named("Input probe").bounds
        assertEquals("the thread runs down to the input", thread.bottom, input.top, 0.5f)
        assertEquals("and the input ends the panel", 640f, input.bottom / density, 0.5f)
    }

    @Test fun closedItDrawsNothing() {
        val tree = read { KozmosAICompanionPanel(open = false, onClose = {}) { Thread() } }
        assertTrue(tree.unmerged.none { it.paneTitle != null })
        assertTrue(tree.names().none { it == "Assistant conversation" })
    }

    // endregion

    // region focus

    private fun LiveSemantics.paneFocused() = read().unmerged.single { it.paneTitle != null }.focused == true

    @Composable private fun Covered(onClick: () -> Unit = {}, focused: () -> Unit = {}) {
        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            KozmosButton(onClick = onClick, modifier = Modifier.onFocusChanged { if (it.isFocused) focused() }) { Text("Open assistant") }
        }
    }

    @Test fun leftOutOpenItTakesFocusAsItAppears() {
        paparazzi.live(content = { KozmosMaterialTheme { KozmosAICompanionPanel(onClose = {}) { Thread() } } }) {
            frames(4)
            assertTrue("focus is in the panel, TalkBack's with it", paneFocused())
        }
    }

    @Test fun givenOpenFromTheStartItTakesNothing() {
        paparazzi.live(content = { KozmosMaterialTheme { KozmosAICompanionPanel(open = true, onClose = {}) { Thread() } } }) {
            frames(4)
            assertFalse("decision 16: opened by nobody, it takes no focus", paneFocused())
            assertTrue("nothing has it", read().unmerged.none { it.focused == true })
        }
    }

    @Test fun openedByTheVisitorItTakesFocusAndClosingHandsItBack() {
        var open by mutableStateOf(false)
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosAICompanionPanel(open = open, onClose = { open = false }, covering = { Covered(onClick = { open = true }) }) { Thread() }
            }
        }) {
            view.requestFocus()
            read().saying("Open assistant").requestFocus!!.invoke()
            frames(2)
            assertTrue("the opener has focus", read().saying("Open assistant").focused == true)
            open = true
            frames(4)
            assertTrue("focus moved into the panel", paneFocused())
            read().named("Close assistant").click!!.invoke()
            frames(4)
            assertFalse("closed", open)
            assertTrue("focus is back on the opener", read().saying("Open assistant").focused == true)
        }
    }

    @Test fun theProductsOwnFocusWinsBothWays() {
        var open by mutableStateOf(false)
        var opened = 0
        var closed = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                val field = remember { FocusRequester() }
                KozmosAICompanionPanel(
                    open = open,
                    onClose = { open = false },
                    onOpenAutoFocus = { opened++; field.requestFocus(); true },
                    onCloseAutoFocus = { closed++; true },
                    covering = { Covered() }
                ) {
                    KozmosAIMessageList {}
                    KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}, focusRequester = field)
                }
            }
        }) {
            view.requestFocus()
            read().saying("Open assistant").requestFocus!!.invoke()
            frames(2)
            open = true
            frames(4)
            assertEquals(1, opened)
            assertTrue("the product put focus in the field", read().merged.single { it.setText != null }.focused == true)
            assertFalse("and the panel left it there", paneFocused())
            open = false
            frames(4)
            assertEquals(1, closed)
            assertFalse("the product moved it itself: the opener is not given it", read().saying("Open assistant").focused == true)
        }
    }

    @Test fun focusThatAlreadyLeftIsNotHandedBack() {
        var open by mutableStateOf(false)
        var closed = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Column {
                    Box(Modifier.size(8.dp).semantics { contentDescription = "Elsewhere" }.focusable())
                    KozmosAICompanionPanel(
                        modifier = Modifier.height(400.dp),
                        open = open,
                        onClose = { open = false },
                        onCloseAutoFocus = { closed++; false },
                        covering = { Covered() }
                    ) { Thread() }
                }
            }
        }) {
            view.requestFocus()
            read().saying("Open assistant").requestFocus!!.invoke()
            frames(2)
            open = true
            frames(4)
            assertTrue(paneFocused())
            read().named("Elsewhere").requestFocus!!.invoke()
            frames(2)
            open = false
            frames(4)
            assertEquals("nothing to hand back, nothing asked", 0, closed)
            assertTrue("focus stays where it went", read().named("Elsewhere").focused == true)
        }
    }

    // endregion

    // region what it covers

    private suspend fun LiveSemantics.key(code: Int, meta: Int = 0) {
        val now = SystemClock.uptimeMillis()
        view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, code, 0, meta))
        view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, code, 0, meta))
        frames(3)
    }

    @Test fun whatItCoversIsOutOfTalkBacksReachWhileItIsOpen() {
        var open by mutableStateOf(false)
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosAICompanionPanel(open = open, onClose = { open = false }, covering = { Covered() }) { Thread() }
            }
        }) {
            assertTrue("closed, it is read", read().merged.any { it.words == "Open assistant" })
            open = true
            frames(4)
            assertTrue("open, it is not", read().merged.none { it.words == "Open assistant" })
            open = false
            frames(4)
            assertTrue("and given back", read().merged.any { it.words == "Open assistant" })
        }
    }

    @Test fun whatItCoversTakesNoPressWhileItIsOpen() {
        var open by mutableStateOf(false)
        var pressed = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosAICompanionPanel(open = open, onClose = { open = false }, covering = { Covered(onClick = { pressed++ }) }) {
                    // An empty thread over the covered button.
                    KozmosAIMessageList {}
                    KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {})
                }
            }
        }) {
            val at: Rect = read().saying("Open assistant").bounds
            press(at.center, Press.Finger)
            assertEquals("closed, a press reaches it", 1, pressed)
            open = true
            frames(4)
            press(at.center, Press.Finger)
            assertEquals("open, the panel is over it", 1, pressed)
        }
    }

    /**
     * Tab, or Shift+Tab with [backward]. A real key, except while the input
     * bar's text field has focus: there Compose 1.6.0's TextFieldKeyInput
     * asks KeyEvent.getUnicodeChar whether the key types, which needs a key
     * character map Paparazzi's host cannot load
     * (KeyCharacterMap$UnavailableException, measured 16 Dec). On a device
     * Tab types nothing (isTypedEvent rejects ISO control characters) and a
     * single-line field's TAB command is left unconsumed, so the root's key
     * handler moves focus Next, or Previous with Shift: the move made here
     * with the same focus manager, equivalent for this single-line field.
     */
    private suspend fun LiveSemantics.tab(focus: FocusManager?, backward: Boolean = false) {
        if (read().unmerged.any { it.focused == true && it.setText != null }) {
            checkNotNull(focus) { "no focus manager" }.moveFocus(if (backward) FocusDirection.Previous else FocusDirection.Next)
            frames(3)
        } else if (backward) {
            key(KeyEvent.KEYCODE_TAB, KeyEvent.META_SHIFT_ON or KeyEvent.META_SHIFT_LEFT_ON)
        } else {
            key(KeyEvent.KEYCODE_TAB)
        }
    }

    @Test fun tabNeverStepsIntoWhatItCovers() {
        var behind = 0
        var focus: FocusManager? = null
        paparazzi.live(content = {
            focus = LocalFocusManager.current
            KozmosMaterialTheme {
                KozmosAICompanionPanel(onClose = {}, covering = { Covered(focused = { behind++ }) }) {
                    KozmosAIMessageList {}
                    KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}, onVoiceStart = {})
                }
            }
        }) {
            view.requestFocus()
            frames(4)
            assertTrue(paneFocused())
            val seen = mutableListOf<String>()
            repeat(6) {
                tab(focus)
                seen += read().unmerged.singleOrNull { it.focused == true }?.let { it.description ?: it.texts.firstOrNull() ?: "unnamed" } ?: "nothing"
            }
            repeat(6) {
                tab(focus, backward = true)
                seen += read().unmerged.singleOrNull { it.focused == true }?.let { it.description ?: it.texts.firstOrNull() ?: "unnamed" } ?: "nothing"
            }
            assertEquals("the covered button never had focus: $seen", 0, behind)
            assertTrue("Tab went through the panel: $seen", seen.containsAll(listOf("Close assistant", "Ask the assistant", "Start voice conversation")))
            assertTrue("and focus was never lost: $seen", "nothing" !in seen)
        }
    }

    /**
     * While the panel is open, the product's own FocusRequester on a control
     * it covers does not focus that control, which nobody can see: the
     * request is refused and focus stays in the panel, as React's inert frame
     * takes no focus. Compose 1.6.0 asks the covered group's `enter` before
     * focusing a control inside it that is requested from outside; without
     * that line the control takes focus.
     */
    @Test fun aRequestIntoWhatItCoversLeavesFocusInThePanel() {
        var open by mutableStateOf(false)
        var coveredFocused = false
        var coveredGained = 0
        val covered = FocusRequester()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosAICompanionPanel(open = open, onClose = { open = false }, covering = {
                    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        KozmosButton(
                            onClick = { open = true },
                            modifier = Modifier.focusRequester(covered).onFocusChanged {
                                if (it.isFocused && !coveredFocused) coveredGained++
                                coveredFocused = it.isFocused
                            }
                        ) { Text("Open assistant") }
                    }
                }) { Thread() }
            }
        }) {
            view.requestFocus()
            covered.requestFocus()
            frames(2)
            assertTrue("closed, the product's request reaches its control", coveredFocused)
            open = true
            frames(4)
            assertTrue("opened by the visitor, focus moved into the panel", paneFocused())
            assertFalse(coveredFocused)
            coveredGained = 0
            covered.requestFocus()
            frames(4)
            assertEquals("the covered control took focus while the panel was open", 0, coveredGained)
            assertFalse("focus is on a control the panel covers", coveredFocused)
            assertTrue("focus stayed in the panel", paneFocused())
            read().named("Close assistant").click!!.invoke()
            frames(4)
            assertFalse("closed", open)
            assertTrue("closing still hands focus back to the opener", coveredFocused)
        }
    }

    // endregion

    // region closing from the keyboard and Back

    @Test fun escapeClosesWhenItCanAndIsLeftAloneWhenItCannot() {
        for (closable in listOf(true, false)) {
            var closed = 0
            var outside = 0
            paparazzi.live(content = {
                KozmosMaterialTheme {
                    Box(Modifier.onKeyEvent { if (it.key == Key.Escape && it.type == KeyEventType.KeyUp) outside++; false }) {
                        KozmosAICompanionPanel(onClose = if (closable) ({ closed++ }) else null) { Thread() }
                    }
                }
            }) {
                view.requestFocus()
                frames(4)
                assertTrue(paneFocused())
                key(KeyEvent.KEYCODE_ESCAPE)
                if (closable) {
                    assertEquals("Escape closes it", 1, closed)
                    assertEquals("and goes no further", 0, outside)
                } else {
                    assertEquals("with no onClose, Escape is the caller's", 1, outside)
                }
            }
        }
    }

    @Test fun theSystemsBackClosesItWhenItCan() {
        for (closable in listOf(true, false)) {
            var closed = 0
            var fellThrough = 0
            val owner = object : OnBackPressedDispatcherOwner {
                val registry = LifecycleRegistry.createUnsafe(this).apply { currentState = Lifecycle.State.RESUMED }
                override val lifecycle: Lifecycle get() = registry
                override val onBackPressedDispatcher = OnBackPressedDispatcher(Runnable { fellThrough++ })
            }
            paparazzi.live(content = {
                CompositionLocalProvider(LocalOnBackPressedDispatcherOwner provides owner, LocalLifecycleOwner provides owner) {
                    KozmosMaterialTheme {
                        KozmosAICompanionPanel(onClose = if (closable) ({ closed++ }) else null) { Thread() }
                    }
                }
            }) {
                frames(2)
                owner.onBackPressedDispatcher.onBackPressed()
                frames(2)
                if (closable) {
                    assertEquals("Back closes it", 1, closed)
                    assertEquals(0, fellThrough)
                } else {
                    assertEquals("with no onClose, Back is the app's", 1, fellThrough)
                }
            }
        }
    }

    // endregion

    // region in the shell's panel

    private fun shell(detent: KozmosMapPanelDetent, presentation: KozmosMapPanelPresentation = KozmosMapPanelPresentation.Auto, panel: @Composable () -> Unit): Pair<ReadSemantics, Float> {
        var safeBottom = 0f
        val tree = paparazzi.readSemantics {
            val local = LocalDensity.current
            density = local.density
            safeBottom = WindowInsets.safeDrawing.getBottom(local) / local.density
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(map = { Box(Modifier.fillMaxSize()) }, panel = panel, panelDetent = detent, panelPresentation = presentation)
            }
        }
        return tree to safeBottom
    }

    @Composable private fun Companion(turns: Int) {
        KozmosAICompanionPanel(open = true, onClose = {}) {
            KozmosAIMessageList { repeat(turns) { KozmosUserMessage("Question $it") } }
            KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}, modifier = Modifier.semantics { contentDescription = "Input probe" })
        }
    }

    @Test fun besideTheMapItFillsTheSidePanelAndTheInputEndsIt() {
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C)
        // Asked for there: unasked it is a tablet's sheet (decision 337).
        val side = KozmosMapPanelPresentation.Side
        val (one, _) = shell(KozmosMapPanelDetent.Medium, side) { Companion(1) }
        val (three, _) = shell(KozmosMapPanelDetent.Medium, side) { Companion(3) }
        val (hug, _) = shell(KozmosMapPanelDetent.Medium, side) {
            Column {
                KozmosAIMessageList { KozmosUserMessage("Question 0") }
                KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {})
            }
        }
        val panel = one.named("Map details").bounds
        assertTrue("not the side panel", panel.width < one.merged.first().bounds.width - 1f)
        // Inside the panel's own line.
        assertEquals("the input ends the panel: the shell keeps no 16 under it", panel.bottom - density, one.named("Input probe").bounds.bottom, 0.5f * density)
        assertEquals("as tall with one turn as with three: it fills, not hugs", panel.height, three.named("Map details").bounds.height, 0.5f * density)
        assertTrue("taller than the same parts the panel hugs", panel.height > hug.named("Map details").bounds.height + density)
    }

    /** Says what the shell tells its content it leaves below it. */
    @Composable private fun InsetProbe() {
        val bottom = LocalKozmosPanelInsetBottom.current
        Box(Modifier.size(1.dp).semantics { contentDescription = "Inset below ${bottom.value}" })
    }

    /** What the panel's content is told is below it, a few frames on: a claim to fill is made as the part is composed. */
    private fun insetBelow(side: Boolean, filling: Boolean, assistantInTheMap: Boolean = false): String {
        var said = "unread"
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosAdaptiveMapShell(
                    map = {
                        Box(Modifier.fillMaxSize()) {
                            if (assistantInTheMap) KozmosAICompanionPanel(open = true, onClose = {}) { Box(Modifier.size(1.dp)) }
                        }
                    },
                    panel = {
                        if (filling) KozmosAICompanionPanel(open = true, onClose = {}) { InsetProbe() } else InsetProbe()
                    },
                    panelDetent = KozmosMapPanelDetent.Medium,
                    panelPresentation = if (side) KozmosMapPanelPresentation.Side else KozmosMapPanelPresentation.Auto
                )
            }
        }) {
            frames(4)
            said = read().unmerged.single { it.description?.startsWith("Inset below") == true }.description!!
        }
        return said
    }

    /**
     * While a part fills the panel the shell says it leaves nothing below
     * it, as React's `--kozmos-panel-inset-bottom` is 0px; else 16. In a
     * sheet and beside the map. Only the panel's own content fills it: an
     * assistant in the map slot changes nothing.
     */
    @Test fun whileItFillsThePanelTheShellSaysItLeavesNothingBelow() {
        for (side in listOf(false, true)) {
            if (side) paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C)
            val where = if (side) "beside the map" else "in a sheet"
            assertEquals("$where, hugging", "Inset below 16.0", insetBelow(side, filling = false))
            assertEquals("$where, filling", "Inset below 0.0", insetBelow(side, filling = true))
            assertEquals("$where, an assistant in the map slot", "Inset below 16.0", insetBelow(side, filling = false, assistantInTheMap = true))
        }
    }

    @Test fun inASheetTheInputEndsAboveTheSafeInset() {
        for (detent in listOf(KozmosMapPanelDetent.Medium, KozmosMapPanelDetent.Large)) {
            val (tree, safeBottom) = shell(detent) { Companion(1) }
            val sheet = tree.named("Map details").bounds
            val input = tree.named("Input probe").bounds
            // Inside the sheet's own line.
            assertEquals("$detent: the input ends on the safe inset, no 16 above it", safeBottom + 1f, (sheet.bottom - input.bottom) / density, 0.5f)
        }
    }

    // endregion
}
