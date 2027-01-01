package com.kozmos.components.fieldwrapper

import android.os.SystemClock
import android.view.InputDevice
import android.view.MotionEvent
import android.view.View
import androidx.compose.foundation.Indication
import androidx.compose.foundation.IndicationInstance
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.ContentDrawScope
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.input.KozmosInputAction
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.live
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.passwordinput.KozmosPasswordInput
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.roundToInt

/**
 * GAP-227, decision 164: a button at a field's end is hovered, and pressed, in
 * a square 4 in from its edges with corners of the control radius less 4, so
 * the field's edge stays whole round it, as the web's `::before` has it. Read
 * off the drawing beside the same field at rest: nothing outside that square
 * is touched.
 */
class KozmosFieldButtonHoverTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private class Button(val name: String, val label: String, val on: Boolean = false, val onGrey: Boolean = false, val field: @Composable () -> Unit)

    private val gates = listOf(KozmosListboxOption("a", "Gate A"), KozmosListboxOption("b", "Gate B"))
    private val bookmark = KozmosPointrIcons.Eye

    private val buttons = listOf(
        Button("Input's copy", "Copy") { KozmosInput("A12", {}, action = KozmosInputAction.Copy()) },
        Button("Input's edit", "Edit") { KozmosInput("A12", {}, action = KozmosInputAction.Edit {}) },
        Button("Input's toggle", "Featured") { KozmosInput("A12", {}, action = KozmosInputAction.Toggle("Featured", bookmark, false) {}) },
        Button("Input's toggle, on", "Featured", on = true) { KozmosInput("A12", {}, action = KozmosInputAction.Toggle("Featured", bookmark, true) {}) },
        // GAP-635: a read-only field is filled with the hover's own grey in light.
        Button("a read-only Input's copy", "Copy", onGrey = true) { KozmosInput("A12", {}, readOnly = true, action = KozmosInputAction.Copy()) },
        Button("a read-only Input's edit", "Edit", onGrey = true) { KozmosInput("A12", {}, readOnly = true, action = KozmosInputAction.Edit {}) },
        Button("a read-only Input's toggle", "Featured", onGrey = true) {
            KozmosInput("A12", {}, readOnly = true, action = KozmosInputAction.Toggle("Featured", bookmark, false) {})
        },
        Button("PasswordInput's reveal", "Show password") { KozmosPasswordInput("A12", {}) },
        Button("a read-only PasswordInput's reveal", "Show password", onGrey = true) { KozmosPasswordInput("A12", {}, readOnly = true) },
        Button("Search's clear", "Clear search") { KozmosSearch("A12", {}, clearable = true) },
        Button("Combobox's clear", "Clear selection") { KozmosCombobox("a", { _, _ -> }, "Gate A", {}, gates) },
        Button("Combobox's open", "Open options") { KozmosCombobox("a", { _, _ -> }, "Gate A", {}, gates) },
        Button("MultiSelect's clear", "Clear selected options") { KozmosMultiSelect(listOf("a"), {}, "", {}, gates) },
        Button("MultiSelect's open", "Open options") { KozmosMultiSelect(listOf("a"), {}, "", {}, gates) }
    )

    /** A press's drawing that can be seen: Material's own takes layoutlib's renderer down. A hover it hears of, it paints too. */
    private object Painted : Indication {
        @Composable
        override fun rememberUpdatedInstance(interactionSource: InteractionSource): IndicationInstance {
            val pressed by interactionSource.collectIsPressedAsState()
            val hovered by interactionSource.collectIsHoveredAsState()
            return remember(interactionSource) {
                object : IndicationInstance {
                    override fun ContentDrawScope.drawIndication() {
                        drawContent()
                        if (pressed) drawRect(Color.Red)
                        if (hovered) drawRect(Color.Green)
                    }
                }
            }
        }
    }

    private class Look(val drawn: DrawnPixels, val scale: Float, val button: Rect, val hover: Color, val onGrey: Color, val themed: Color, val ink: Color) {
        /** The colour [at] dp from the middle of the button. */
        fun at(x: Float, y: Float, dp: Float): Int =
            drawn.argb(((button.center.x + x * dp) * scale).roundToInt(), ((button.center.y + y * dp) * scale).roundToInt())
    }

    private suspend fun LiveSemantics.mouse(at: Offset, action: Int) {
        val now = SystemClock.uptimeMillis()
        val event = MotionEvent.obtain(
            now, now, action, 1,
            arrayOf(MotionEvent.PointerProperties().apply { id = 0; toolType = MotionEvent.TOOL_TYPE_MOUSE }),
            arrayOf(MotionEvent.PointerCoords().apply { x = at.x; y = at.y; pressure = 1f; size = 1f }),
            0, if (action == MotionEvent.ACTION_DOWN) MotionEvent.BUTTON_PRIMARY else 0, 1f, 1f, 0, 0, InputDevice.SOURCE_MOUSE, 0
        )
        if (action == MotionEvent.ACTION_DOWN) view.dispatchTouchEvent(event) else view.dispatchGenericMotionEvent(event)
        event.recycle()
        frames(8)
    }

    private fun drawn(button: Button, dark: Boolean, vararg actions: Int): Look {
        var canvas = IntSize(1, 1)
        var place = Rect.Zero
        var colours = emptyList<Color>()
        frames.last = null
        paparazzi.live(durationMillis = 1500, content = {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    CompositionLocalProvider(LocalIndication provides Painted) {
                        colours = listOf(
                            KozmosThemeTokens.semanticsHoverFill, KozmosThemeTokens.primitivesColorsBackground200,
                            KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundHover, KozmosInk.Default
                        )
                        Box(Modifier.fillMaxSize().onSizeChanged { canvas = it }.background(KozmosThemeTokens.primitivesColorsBackground0).padding(24.dp)) {
                            Box(Modifier.width(240.dp)) { button.field() }
                        }
                    }
                }
            }
        }) {
            view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
            (view.parent as? View)?.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
            frames(2)
            place = read().merged.single { it.description == button.label }.frame
            for (action in actions) mouse(place.center, action)
        }
        val pixels = DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
        return Look(pixels, pixels.width.toFloat() / canvas.width, place, colours[0], colours[1], colours[2], colours[3])
    }

    @Test fun aPointerOverOneFillsASquareInsideTheFieldsEdge() {
        val density = paparazzi.context.resources.displayMetrics.density
        for (dark in listOf(false, true)) for (button in buttons) {
            val name = "${button.name}, dark $dark"
            val rest = drawn(button, dark)
            val hovered = drawn(button, dark, MotionEvent.ACTION_HOVER_ENTER, MotionEvent.ACTION_HOVER_MOVE)
            val radius = KozmosDimensions.semanticsRadiusControl.value - 4f
            val fill = (if (button.on) hovered.themed else if (button.onGrey) hovered.onGrey else hovered.hover).toArgb()
            var outside = 0
            for (x in -22..22) for (y in -23..23) {
                val at = "$name: $x, $y"
                val still = DrawnPixels.matches(hovered.at(x.toFloat(), y.toFloat(), density), rest.at(x.toFloat(), y.toFloat(), density), 3)
                // Past the 36 square, and in a corner of it past its curve.
                val inCorner = kotlin.math.hypot(maxOf(0f, kotlin.math.abs(x) - (18 - radius)), maxOf(0f, kotlin.math.abs(y) - (18 - radius))) - radius
                if (maxOf(kotlin.math.abs(x), kotlin.math.abs(y)) > 18 || inCorner > 1.5f) {
                    outside++
                    assertTrue("$at is outside the fill, and is drawn on", still)
                } else if (inCorner < -1.5f && maxOf(kotlin.math.abs(x), kotlin.math.abs(y)) in 10..16) {
                    assertTrue(
                        "$at is filled, ${Integer.toHexString(hovered.at(x.toFloat(), y.toFloat(), density))} for ${Integer.toHexString(fill)}",
                        DrawnPixels.matches(hovered.at(x.toFloat(), y.toFloat(), density), fill, 3)
                    )
                }
            }
            assertTrue(outside > 300)
            assertTrue("$name: a pointer over it shows", !DrawnPixels.matches(hovered.at(14f, 0f, density), rest.at(14f, 0f, density), 3))
            if (!button.on) {
                val inked = (-8..8).any { x -> (-8..8).any { y -> DrawnPixels.matches(hovered.at(x.toFloat(), y.toFloat(), density), hovered.ink.toArgb(), 24) } }
                assertTrue("$name: its icon is in the words' ink", inked)
            }
        }
    }

    /** A press is the same square, whatever draws it. */
    @Test fun aPressIsDrawnInTheSameSquare() {
        val density = paparazzi.context.resources.displayMetrics.density
        for (button in buttons) {
            val rest = drawn(button, dark = false)
            val pressed = drawn(button, dark = false, MotionEvent.ACTION_DOWN)
            fun red(x: Float, y: Float) = DrawnPixels.matches(pressed.at(x, y, density), Color.Red.toArgb(), 6)
            for ((x, y) in listOf(0f to 16f, 16f to 0f, -16f to 0f, 0f to -16f)) assertTrue("${button.name}: $x, $y is pressed", red(x, y))
            for ((x, y) in listOf(0f to 20f, 20f to 0f, 0f to -20f, 0f to 21.6f, 17.6f to 17.6f, -17.6f to 17.6f)) {
                assertEquals("${button.name}: $x, $y is as at rest", rest.at(x, y, density), pressed.at(x, y, density))
            }
        }
    }
}
