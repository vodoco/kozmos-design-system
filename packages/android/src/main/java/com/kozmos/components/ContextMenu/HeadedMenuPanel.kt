package com.kozmos.components.contextmenu

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.focusGroup
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusDirection
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import com.kozmos.components.menu.KozmosMenuSurface
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.tokens.KozmosDimensions

/**
 * A context menu's panel with a [header] over its rows (GAP-499), as React's:
 * 256 wide at least, for a field, on the panel's corner, 24, with the field's
 * 16 the difference of 8 in from it (decision 313). The [rows] stand 12 in, as
 * in a menu with no header, and are the menu [label] names.
 *
 * The header takes the focus as the menu opens where a key, not a finger,
 * asked for it: a field with focus brings up the on-screen keyboard, over the
 * menu. Down goes from it to the first row, and Up from there back.
 */
@Composable
internal fun KozmosHeadedMenuPanel(
    header: @Composable () -> Unit,
    label: String?,
    surface: Modifier = Modifier,
    scroll: ScrollState = rememberScrollState(),
    rows: @Composable ColumnScope.() -> Unit
) {
    val headerFocus = remember { FocusRequester() }
    val focus = LocalFocusManager.current
    val input = LocalInputModeManager.current
    LaunchedEffect(Unit) { if (input.inputMode == InputMode.Keyboard) headerFocus.requestFocus() }
    val apart = KozmosDimensions.primitivesLayoutSpacing100
    val inside = KozmosDimensions.primitivesLayoutSpacing50
    KozmosMenuSurface(surface, corner = KozmosDimensions.semanticsRadiusPanel) {
        Layout(
            modifier = Modifier
                .widthIn(min = 256.dp)
                .kozmosInsideEdge()
                .verticalScroll(scroll)
                .padding(start = apart, end = apart, bottom = apart),
            content = {
                Box(
                    modifier = Modifier
                        .focusRequester(headerFocus)
                        .focusGroup()
                        // The panel's own, over the header, is in the group: it
                        // looks for its first control from its corner, and one
                        // as high as that, a field's button whose 48 to touch
                        // pass the field, was taken before the field.
                        .padding(top = apart)
                        // A field takes Down for its own, though it has one line.
                        .onPreviewKeyEvent { event ->
                            event.type == KeyEventType.KeyDown && event.key == Key.DirectionDown && !event.isAltPressed &&
                                focus.moveFocus(FocusDirection.Down)
                        },
                    propagateMinConstraints = true
                ) { header() }
                Column(
                    modifier = Modifier.kozmosMenuNamed(label).padding(start = inside, top = apart, end = inside, bottom = inside),
                    content = rows
                )
            }
        ) { measurables, constraints ->
            // As wide as its widest row. A field has no width of its own to ask.
            val width = measurables[1].maxIntrinsicWidth(Constraints.Infinity).coerceIn(constraints.minWidth, constraints.maxWidth)
            val held = measurables.map { it.measure(Constraints(minWidth = width, maxWidth = width)) }
            layout(width, held.sumOf { it.height }) {
                held[0].placeRelative(0, 0)
                held[1].placeRelative(0, held[0].height)
            }
        }
    }
}

/** Names a menu for TalkBack, which says it as the menu opens, and again when it changes. */
internal fun Modifier.kozmosMenuNamed(label: String?): Modifier =
    if (label.isNullOrBlank()) this else semantics { paneTitle = label }
