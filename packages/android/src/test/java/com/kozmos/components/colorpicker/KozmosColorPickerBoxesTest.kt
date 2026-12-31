package com.kozmos.components.colorpicker

import android.graphics.Insets
import android.text.InputType
import android.view.MotionEvent
import android.view.View
import android.view.WindowInsets
import android.view.inputmethod.EditorInfo
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.ClipboardManager
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalTextToolbar
import androidx.compose.ui.platform.TextToolbar
import androidx.compose.ui.platform.TextToolbarStatus
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.bottomsheet.KozmosBottomSheet
import com.kozmos.components.live
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** The panel's value boxes, typed in as the web's are (GAP-615). */
class KozmosColorPickerBoxesTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val bench = PickerBench()

    private val clipboard = object : ClipboardManager {
        var held: AnnotatedString? = null
        override fun setText(annotatedString: AnnotatedString) { held = annotatedString }
        override fun getText(): AnnotatedString? = held
    }

    /** The menu over a selection, which this host cannot draw. */
    private val noToolbar = object : TextToolbar {
        override val status = TextToolbarStatus.Hidden
        override fun hide() {}
        override fun showMenu(rect: Rect, onCopyRequested: (() -> Unit)?, onPasteRequested: (() -> Unit)?, onCutRequested: (() -> Unit)?, onSelectAllRequested: (() -> Unit)?) {}
    }

    private fun picker(format: KozmosColorPickerFormat = KozmosColorPickerFormat.Hsl, millis: Long = 2000, script: suspend PickerBench.(LiveSemantics) -> Unit) {
        bench.format = format
        paparazzi.live(durationMillis = millis, content = {
            CompositionLocalProvider(LocalClipboardManager provides clipboard, LocalTextToolbar provides noToolbar) { bench.Picker() }
        }) { bench.script(this) }
    }

    @Test fun eachBoxChangesTheColourAsItIsTyped() {
        for ((format, name, text, colour) in listOf(
            listOf(KozmosColorPickerFormat.Rgb, "Red value", "200", "#C85BEC"),
            listOf(KozmosColorPickerFormat.Rgb, "Green value", "0", "#1300EC"),
            listOf(KozmosColorPickerFormat.Rgb, "Blue value", "7", "#135B07"),
            listOf(KozmosColorPickerFormat.Hsl, "Hue value", "120", HslColor(120, 85, 50).hex),
            listOf(KozmosColorPickerFormat.Hsl, "Saturation value", "20", HslColor(220, 20, 50).hex),
            listOf(KozmosColorPickerFormat.Hsl, "Lightness value", "80", HslColor(220, 85, 80).hex),
            listOf(KozmosColorPickerFormat.Hex, "Hex value", "#ff8800", "#FF8800")
        )) {
            bench.start("#135BEC")
            picker(format as KozmosColorPickerFormat) { on ->
                with(on) {
                    focus(name as String)
                    type(name, text as String)
                    assertEquals(name, text.uppercase(), named(name).editableText)
                    assertEquals("the field above", colour, above())
                }
            }
            assertEquals("$name", listOf(colour), bench.told)
            assertEquals("$name", listOf<Any>("ColorPicker" to colour), bench.events)
        }
        bench.start("#135BEC")
        picker { on ->
            with(on) {
                focus("Opacity value")
                type("Opacity value", "40")
            }
        }
        assertEquals(listOf(40f), bench.alphas)
        assertEquals("an opacity is not a colour", emptyList<Any>(), bench.events)
    }

    /** Measured in the web's picker, in Chromium: what is typed, what the box shows then, and the red it is. */
    @Test fun whatIsTypedInANumberCountsAsTheWebCountsIt() {
        val wrong = mutableListOf<String>()
        bench.start("#135BEC")
        picker(KozmosColorPickerFormat.Rgb) { on ->
            with(on) {
                focus("Red value")
                for ((typed, shown, red) in listOf(
                    Triple("", "", 19), Triple("7", "7", 7), Triple("500", "500", 255), Triple("-9", "9", 9), Triple("12.6", "12.6", 13),
                    Triple("1a2", "12", 12), Triple("00", "00", 0), Triple("1,2", "1,2", 1), Triple("٤٢", "٤٢", 42), Triple(" 3 ", "3", 3), Triple(".", ".", 3)
                )) {
                    type("Red value", typed)
                    val now = named("Red value").editableText to hexToRgb(value).r
                    if (now != (shown to red)) wrong += "\"$typed\" shows \"${now.first}\" and is ${now.second}"
                }
            }
        }
        assertEquals(emptyList<String>(), wrong)
        for ((format, name, end) in listOf(
            Triple(KozmosColorPickerFormat.Hsl, "Hue value", 360), Triple(KozmosColorPickerFormat.Hsl, "Saturation value", 100),
            Triple(KozmosColorPickerFormat.Hsl, "Lightness value", 100), Triple(KozmosColorPickerFormat.Hsl, "Opacity value", 100),
            Triple(KozmosColorPickerFormat.Rgb, "Green value", 255)
        )) {
            bench.start("#135BEC")
            picker(format) { on ->
                with(on) {
                    focus(name)
                    type(name, "999")
                    view.clearFocus()
                    frames(3)
                    assertEquals("$name, left, shows the colour's", "$end", named(name).editableText)
                }
            }
        }
    }

    /** "19" emptied to type "200" was a colour with no red on the way, which the app and its analytics were told. */
    @Test fun anEmptiedNumberWaits() {
        for ((format, name, stands) in listOf(
            Triple(KozmosColorPickerFormat.Rgb, "Red value", "19"), Triple(KozmosColorPickerFormat.Hsl, "Lightness value", "50"),
            Triple(KozmosColorPickerFormat.Hex, "Opacity value", "100")
        )) {
            bench.start("#135BEC")
            bench.alpha = 100f
            picker(format) { on ->
                with(on) {
                    focus(name)
                    type(name, "")
                    assertEquals("$name is empty while it is typed", "", named(name).editableText)
                    assertEquals("the colour waits", "#135BEC", above())
                    view.clearFocus()
                    frames(3)
                    assertEquals("$name, left empty", stands, named(name).editableText)
                    focus(name)
                    type(name, "")
                    checkNotNull(view.onCreateInputConnection(EditorInfo())).performEditorAction(EditorInfo.IME_ACTION_DONE)
                    frames(3)
                    assertEquals("$name, done with empty", stands, named(name).editableText)
                    assertEquals("nothing was told", listOf<Any>(), told + alphas + events)
                    type(name, "")
                    type(name, "20")
                }
            }
            assertEquals("the number alone is told", if (name == "Opacity value") 1 to 0 else 1 to 1, bench.told.size + bench.alphas.size to bench.events.size)
        }
    }

    @Test fun halfAHexTellsNothingAndThreeOrSixDigitsAreAColour() {
        val wrong = mutableListOf<String>()
        picker(KozmosColorPickerFormat.Hex, millis = 3000) { on ->
            with(on) {
                focus("Hex value")
                for ((typed, colour) in listOf(
                    "" to null, "#" to null, "#0b" to null, "#0b3" to "#00BB33", "0b3" to "#00BB33", "#0b35" to null,
                    "0b357f" to "#0B357F", " #0b357f " to "#0B357F", "blue" to null
                )) {
                    start("#135BEC")
                    frames(3)
                    type("Hex value", typed)
                    if (told != listOfNotNull(colour)) wrong += "\"$typed\" tells $told"
                    if (named("Hex value").editableText != typed.uppercase()) wrong += "\"$typed\" shows \"${named("Hex value").editableText}\""
                    if (above() != (colour ?: "#135BEC")) wrong += "\"$typed\" leaves ${above()} above"
                }
            }
        }
        assertEquals(emptyList<String>(), wrong)
    }

    @Test fun aHexIsPasted() {
        bench.start("#135BEC")
        picker(KozmosColorPickerFormat.Hex) { on ->
            with(on) {
                clipboard.held = AnnotatedString("  #ff8800\n")
                focus("Hex value")
                named("Hex value").setSelection!!(0, 7)
                frames(2)
                checkNotNull(named("Hex value").paste) { "nothing can be pasted" }()
                frames(3)
                assertEquals(listOf("#FF8800"), told)
                assertEquals("#FF8800", above())
                assertEquals("as it was pasted, on its one line", "  #FF8800", named("Hex value").editableText)
                view.clearFocus()
                frames(3)
                assertEquals("left, it is written as every colour is", "#FF8800", named("Hex value").editableText)
            }
        }
    }

    @Test fun aBoxThatIsLeftShowsTheColourThatStands() {
        bench.start("#135BEC")
        picker { on ->
            with(on) {
                for ((typed, standing) in listOf("" to "220", "007" to "7", "12.6" to "13", "480" to "360")) {
                    focus("Hue value")
                    type("Hue value", typed)
                    assertEquals("while it is typed", typed, named("Hue value").editableText)
                    view.clearFocus()
                    frames(3)
                    assertEquals("left at \"$typed\"", standing, named("Hue value").editableText)
                }
            }
        }
        bench.start("#135BEC")
        picker(KozmosColorPickerFormat.Hex) { on ->
            with(on) {
                focus("Hex value")
                type("Hex value", "#0b")
                view.clearFocus()
                frames(3)
                assertEquals("half a hex", "#135BEC", named("Hex value").editableText)
            }
        }
    }

    @Test fun theDoneKeyShowsTheColourThatStands() {
        bench.start("#135BEC")
        picker { on ->
            with(on) {
                focus("Lightness value")
                type("Lightness value", "150")
                checkNotNull(view.onCreateInputConnection(EditorInfo())).performEditorAction(EditorInfo.IME_ACTION_DONE)
                frames(3)
                assertEquals("100", named("Lightness value").editableText)
                assertEquals("it can be typed in again", true, named("Lightness value").focused)
            }
        }
    }

    /** An app whose colour comes back a few frames later, as one through a flow does. */
    @Test fun whatIsTypedStaysWhereTheAppIsSlowOrRefuses() {
        bench.start("#135BEC")
        val late = mutableListOf<String>()
        bench.takes = { late += it }
        picker(KozmosColorPickerFormat.Rgb) { on ->
            with(on) {
                focus("Red value")
                for (typed in listOf("7", "77", "177")) {
                    type("Red value", typed)
                    assertEquals("before the app answers", typed, named("Red value").editableText)
                    value = late.last()
                    repeat(3) {
                        frames(1)
                        assertEquals("as it answers", typed, named("Red value").editableText)
                    }
                }
                type("Red value", "200")
                assertEquals("refused, it is still what was typed", "200", named("Red value").editableText)
                view.clearFocus()
                frames(3)
                assertEquals("until it is left", "177", named("Red value").editableText)
            }
        }
    }

    /** Two keys before the first one's answer, which says neither what was there nor what is typed. */
    @Test fun anAnswerThatComesAfterTheNextKeyTakesNothingBack() {
        bench.start("#135BEC")
        bench.takes = {}
        picker(KozmosColorPickerFormat.Rgb) { on ->
            with(on) {
                focus("Red value")
                type("Red value", "7")
                type("Red value", "77")
                for (answer in told.toList()) {
                    value = answer
                    repeat(3) {
                        frames(1)
                        assertEquals("as $answer comes", "77", named("Red value").editableText)
                    }
                }
                type("Red value", "19")
                type("Red value", "77")
                assertEquals("each is told, whatever the app shows", listOf("#075BEC", "#4D5BEC", "#135BEC", "#4D5BEC"), told)
            }
        }
    }

    @Test fun aColourFromElsewhereIsShownInABoxBeingTypedIn() {
        bench.start("#135BEC")
        picker(KozmosColorPickerFormat.Rgb) { on ->
            with(on) {
                focus("Red value")
                type("Red value", "007")
                value = "#C80000"
                frames(3)
                assertEquals(listOf("200", "0", "0", "100"), boxes())
                assertEquals("still being typed in", true, named("Red value").focused)
                type("Red value", "7")
                value = "#C80000"
                frames(3)
                assertEquals("put back to what it was typed over", "200", named("Red value").editableText)
            }
        }
    }

    @Test fun theSquareAndTheBoxesAgree() {
        bench.start("#135BEC")
        picker { on ->
            with(on) {
                focus("Saturation value")
                type("Saturation value", "30")
                assertEquals("30 percent saturation, 50 percent lightness", square().stateDescription)
                val there = at(.7f, .2f)
                send(MotionEvent.ACTION_DOWN, there)
                frames(2)
                assertEquals("the box typed in follows the square", listOf("220", "70", "80", "100"), boxes())
                assertEquals("and is not left under the finger", true, named("Saturation value").focused)
                send(MotionEvent.ACTION_UP, there)
                frames(3)
                assertEquals("but as it lifts", false, named("Saturation value").focused)
                focus("Saturation value")
                val hue = named("Hue").frame
                drag(Offset(hue.left + hue.width * .5f, hue.center.y))
                assertEquals("a slider's too", false, named("Saturation value").focused)
            }
        }
    }

    @Test fun aNumberBringsANumberPadAndAHexCapitalLettersWithNoSuggestions() {
        fun keyboard(name: String, format: KozmosColorPickerFormat): EditorInfo {
            val info = EditorInfo()
            picker(format) { on ->
                with(on) {
                    focus(name)
                    checkNotNull(view.onCreateInputConnection(info)) { "$name brings no keyboard" }
                }
            }
            return info
        }
        for ((name, format) in listOf("Hue value" to KozmosColorPickerFormat.Hsl, "Blue value" to KozmosColorPickerFormat.Rgb, "Opacity value" to KozmosColorPickerFormat.Hex)) {
            val number = keyboard(name, format)
            assertEquals(name, InputType.TYPE_CLASS_NUMBER, number.inputType and InputType.TYPE_MASK_CLASS)
            assertEquals(name, EditorInfo.IME_ACTION_DONE, number.imeOptions and EditorInfo.IME_MASK_ACTION)
        }
        val hex = keyboard("Hex value", KozmosColorPickerFormat.Hex)
        assertEquals(InputType.TYPE_CLASS_TEXT, hex.inputType and InputType.TYPE_MASK_CLASS)
        assertEquals("capitals and no correction", InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS, hex.inputType and InputType.TYPE_MASK_FLAGS)
        assertEquals("Latin letters", EditorInfo.IME_FLAG_FORCE_ASCII, hex.imeOptions and EditorInfo.IME_FLAG_FORCE_ASCII)
    }

    @Test fun aTapAnywhereInItsFortyFourPutsTheCaretThere() {
        bench.start("#135BEC")
        picker(millis = 3000) { on ->
            with(on) {
                view.requestFocus()
                for (name in listOf("Hue value", "Opacity value")) for ((x, y) in listOf(.5f to .02f, .5f to .98f, .02f to .5f, .98f to .5f)) {
                    val box = named(name).frame
                    assertTrue("$name is ${box.height / density} tall to touch", box.height / density >= 43.9f)
                    drag(at(x, y, box))
                    assertEquals("$name at $x, $y", true, named(name).focused)
                    assertEquals("the caret's side", if (x > .4f) 3 else 0, if (x == .5f) 3 else named(name).selection?.end)
                    view.clearFocus()
                    frames(3)
                }
            }
        }
    }

    @Test fun oneThatIsNotToBeChangedIsReadAndNotTypedIn() {
        for (format in KozmosColorPickerFormat.values()) for (readOnly in listOf(true, false)) {
            bench.start("#135BEC")
            bench.readOnly = readOnly
            bench.enabled = readOnly
            picker(format) { on ->
                with(on) {
                    val names = read().merged.mapNotNull { it.description }.filter { it.endsWith(" value") }
                    assertEquals(if (format == KozmosColorPickerFormat.Hex) 2 else 4, names.size)
                    for (name in names) {
                        val box = named(name)
                        assertEquals("$name is said to be usable or not", readOnly, box.enabled)
                        assertEquals("$name says why, and what it is", if (readOnly) "${box.editableText}, Read only" else box.editableText, box.stateDescription)
                        box.setText?.invoke("1")
                        frames(2)
                        assertEquals(name, box.editableText, named(name).editableText)
                    }
                }
            }
            assertEquals(emptyList<String>(), bench.told)
            assertEquals(emptyList<Float>(), bench.alphas)
        }
    }

    /** The keyboard, [tall] dp of the window's foot, as the phone tells a window of it. */
    private fun keyboard(on: View, tall: Float) = on.dispatchApplyWindowInsets(
        WindowInsets.Builder().setInsets(WindowInsets.Type.ime(), Insets.of(0, 0, 0, (tall * bench.density).toInt())).setVisible(WindowInsets.Type.ime(), true).build()
    )

    /** Types in the last box, which a keyboard of 400 would cover, and brings one: the box is over it. */
    private suspend fun LiveSemantics.staysInSight(on: View, then: suspend () -> Unit = {}) = with(bench) {
        val foot = view.rootView.height / density - 400
        focus("Opacity value")
        val before = named("Opacity value").frame.let { it.top / density to it.bottom / density }
        assertTrue("it would be covered, or this proves nothing: $before over $foot", before.second > foot)
        keyboard(on, 400f)
        frames(30)
        then()
        val now = named("Opacity value").frame.let { it.top / density to it.bottom / density }
        assertTrue("$now is not over $foot", now.first >= 0 && now.second <= foot + .5f)
        assertEquals(true, named("Opacity value").focused)
    }

    @Test fun aBoxStaysOverTheKeyboardInAPage() {
        bench.start("#135BEC")
        paparazzi.live(content = {
            Column(Modifier.imePadding().verticalScroll(rememberScrollState()).padding(top = 160.dp)) {
                bench.Picker()
                Box(Modifier.height(900.dp))
            }
        }) { staysInSight(on = view) }
    }

    /** Material 3 1.1.2's sheet, where it is taller than half the room, goes to half open as a keyboard comes, whatever field is in it. */
    @Test fun aBoxIsOverTheKeyboardInASheetPulledOpen() {
        bench.start("#135BEC")
        paparazzi.live(durationMillis = 4000, content = {
            KozmosMaterialTheme {
                KozmosBottomSheet(onDismissRequest = {}) { Column(Modifier.verticalScroll(rememberScrollState())) { bench.Picker() } }
            }
        }) {
            frames(30)
            val sheet = with(bench) { sheet() }
            bench.window = sheet
            staysInSight(on = sheet) {
                readSemanticsOf(sheet).merged.first { it.expand != null }.expand!!()
                frames(30)
            }
        }
    }

    @Test fun thePresetsAndTheTypedFieldAreToldAnalyticsToo() {
        bench.start("#135BEC")
        picker { on ->
            with(on) {
                named("Use #1492A6").click!!()
                frames(2)
                named("Use #1492A6").click!!()
                frames(2)
                named("Hue").setProgress!!(20f)
                frames(2)
            }
        }
        assertEquals("a preset once, and the hue", listOf("#1492A6", HslColor(20, 78, 36).hex), bench.events.map { it.second })
        bench.start("#135BEC")
        paparazzi.live(content = { bench.Picker(panel = false) }) {
            val field = read().merged.single { it.setText != null }
            for (typed in listOf("#0b", "#0b3", "#0b35")) {
                field.setText!!(typed)
                frames(3)
            }
        }
        assertEquals("the hex typed without a panel", listOf<Any?>("#00BB33"), bench.events.map { it.second })
    }
}
