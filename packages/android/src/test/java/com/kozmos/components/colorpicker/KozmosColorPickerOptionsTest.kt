package com.kozmos.components.colorpicker

import androidx.compose.foundation.LocalIndication
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.drawPart
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.popupWindows
import com.kozmos.components.press
import com.kozmos.components.readSemantics
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-416: what React's ColorPicker takes and Compose's did not. */
class KozmosColorPickerOptionsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun PartDrawing.words(text: String): Rect = boxOf(tree.unmerged.first { it.texts == listOf(text) })
    private fun LiveSemantics.field() = read().merged.single { it.setText != null }
    private fun LiveSemantics.opener() = read().merged.single { it.description.orEmpty().endsWith("color picker") }

    @Test fun aDescriptionIsBetweenTheLabelAndTheField() {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) { KozmosColorPicker("#135BEC", {}, label = "Brand", description = "Used on buttons.", status = KozmosInputStatus.Error) }
        assertEquals("6 under the label", 26f, drawn.words("Used on buttons.").top, 0.5f)
        assertEquals("the value 6 under it, in the middle of its 44", 52f + 22f, drawn.words("#135BEC").center.y, 0.75f)
    }

    /** The visitor's choice of [format] in the format's list, which is a window of its own. */
    private suspend fun LiveSemantics.choose(format: String) {
        view.requestFocus()
        press(read().merged.single { it.description == "Color format" }.frame.center, Press.Finger)
        frames(12)
        checkNotNull(popupWindows(view.rootView).flatMap { readSemanticsOf(it).merged }.single { it.texts == listOf(format) }.click)()
        frames(12)
    }

    /** The panel follows the app's format only where the app hears of the visitor's. */
    @Test fun theVisitorsFormatIsHeardAndTheAppsFollowed() {
        var format by mutableStateOf(KozmosColorPickerFormat.Hsl)
        val heard = mutableListOf<KozmosColorPickerFormat>()
        var listens by mutableStateOf(true)
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                    KozmosColorPicker("#135BEC", {}, defaultExpanded = true, format = format, onFormatChange = if (listens) { it -> heard += it } else null)
                }
            }
        }) {
            fun shown() = read().merged.single { it.description == "Color format" }.texts.single()
            assertEquals("HSL", shown())
            choose("HEX")
            assertEquals(listOf(KozmosColorPickerFormat.Hex), heard)
            assertEquals("an app that only listens has it switched", "HEX", shown())
            format = KozmosColorPickerFormat.Rgb
            frames(3)
            assertEquals("RGB", shown())
            listens = false
            frames(3)
            format = KozmosColorPickerFormat.Hex
            frames(3)
            assertEquals("unheard, it is only where it starts", "RGB", shown())
        }
    }

    @Test fun openingAndClosingAreHeardHeldOrNot() {
        var held by mutableStateOf<Boolean?>(null)
        val heard = mutableListOf<Boolean>()
        paparazzi.live(content = { KozmosMaterialTheme { KozmosColorPicker("#135BEC", {}, label = "Brand", expanded = held, onOpenChange = { heard += it }) } }) {
            opener().click!!()
            frames(3)
            assertEquals("Hide color picker", opener().description)
            opener().click!!()
            frames(3)
            assertEquals(listOf(true, false), heard)
            held = false
            frames(3)
            opener().click!!()
            frames(3)
            assertEquals(listOf(true, false, true), heard)
            assertEquals("held shut, the app opens it", "Show color picker", opener().description)
        }
    }

    @Test fun anEmptyValueShowsThePlaceholderInItsGrey() {
        for (dark in listOf(false, true)) for (panel in listOf(true, false)) {
            var grey = 0
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) {
                grey = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
                KozmosColorPicker("", {}, placeholder = "Pick a colour", showPickerPanel = panel)
            }
            val words = drawn.words("Pick a colour")
            assertEquals("where a value starts, panel $panel", 48f, words.left, 0.5f)
            assertTrue("dark $dark, panel $panel", drawn.count(grey, words, tolerance = 3) > 20)
            val capitals = paparazzi.readSemantics { KozmosMaterialTheme { KozmosColorPicker("", {}, placeholder = "PICK A COLOUR", showPickerPanel = panel) } }
            assertEquals(
                "in capitals, as the web's, and said as it was given",
                capitals.unmerged.first { it.texts == listOf("PICK A COLOUR") }.bounds.width,
                drawn.tree.unmerged.first { it.texts == listOf("Pick a colour") }.bounds.width, 1f
            )
        }
        val value = paparazzi.readSemantics { KozmosMaterialTheme { KozmosColorPicker("#0B357F", {}, placeholder = "Pick a colour") } }
        assertTrue("not over a value", value.unmerged.none { "Pick a colour" in it.texts })
        val old = paparazzi.readSemantics { KozmosMaterialTheme { KozmosColorPicker("", {}) } }
        assertTrue("none given, an empty value is drawn as it was", old.unmerged.any { "#135BEC" in it.texts })
    }

    /** The same field in every state the control table holds it in, but for the chevron. */
    @Test fun withoutItsPanelItIsAFieldOfItsHex() {
        for (dark in listOf(false, true)) for ((enabled, readOnly, status) in listOf(
            Triple(true, false, KozmosInputStatus.Default), Triple(false, false, KozmosInputStatus.Default),
            Triple(true, true, KozmosInputStatus.Default), Triple(true, false, KozmosInputStatus.Error)
        )) {
            fun drawn(panel: Boolean) = paparazzi.drawPart(frames, dark, zoom = 1f) {
                KozmosColorPicker("#1051E8", {}, enabled = enabled, readOnly = readOnly, status = status, showPickerPanel = panel)
            }
            val (with, without) = drawn(true) to drawn(false)
            val apart = (-8 until 336).flatMap { x -> (-8 until 52).map { y -> x + 0.5f to y + 0.5f } }.filter { (x, y) -> with.at(x, y) != without.at(x, y) }
            assertTrue("the chevron is gone, dark $dark", apart.size > 10)
            assertEquals("and nothing else, dark $dark, enabled $enabled, read only $readOnly, $status", emptyList<Any>(), apart.filter { (x, _) -> x !in 299f..317f })
            assertTrue("no way to a panel", without.tree.merged.none { it.description.orEmpty().endsWith("color picker") })
        }
        val open = paparazzi.readSemantics { KozmosMaterialTheme { KozmosColorPicker("#1051E8", {}, showPickerPanel = false, expanded = true) } }
        assertTrue("nor a panel held open", open.unmerged.none { "Hue" in it.texts || it.description == "Color format" })
    }

    @Test fun itsHexIsTypedAndAWholeColourIsHeard() {
        var value by mutableStateOf("#135BEC")
        var refuses = false
        val heard = mutableListOf<String>()
        paparazzi.live(content = { KozmosMaterialTheme { KozmosColorPicker(value, { heard += it; if (!refuses) value = it }, showPickerPanel = false) } }) {
            field().setText!!("#0b")
            frames(3)
            assertEquals("half a colour stays in the field, in capitals", "#0B", field().editableText)
            assertEquals(emptyList<String>(), heard)
            field().setText!!("#0b3")
            frames(3)
            assertEquals("three digits are a colour", listOf("#00BB33"), heard)
            assertEquals("and are left at three", "#0B3", field().editableText)
            value = "#9A6700"
            frames(3)
            assertEquals("the app's own colour is shown", "#9A6700", field().editableText)
            refuses = true
            field().setText!!("#FFFFFF")
            frames(3)
            assertEquals("one the app refuses is not", "#9A6700", field().editableText)
        }
    }

    @Test fun aTypedHexThatCannotBeTypedInSaysSo() {
        fun said(content: @androidx.compose.runtime.Composable () -> Unit) = paparazzi.readSemantics { KozmosMaterialTheme { content() } }.merged.single { it.editableText != null }
        assertEquals("Required, Nur lesen", said { KozmosColorPicker("#135BEC", {}, label = "Brand", showPickerPanel = false, readOnly = true, readOnlyLabel = "Nur lesen", required = true) }.stateDescription)
        assertEquals(false, said { KozmosColorPicker("#135BEC", {}, showPickerPanel = false, enabled = false) }.enabled)
        assertNull(said { KozmosColorPicker("#135BEC", {}, label = "Brand", showPickerPanel = false) }.stateDescription)
    }
}
