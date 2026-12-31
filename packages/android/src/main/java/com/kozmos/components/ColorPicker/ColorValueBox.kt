package com.kozmos.components.colorpicker

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.fieldwrapper.KozmosFieldLook
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.roundToInt

/** What a value's box takes, what that counts as, and the keyboard it brings. */
internal class ColorValueKind(
    val keyboard: KeyboardType,
    /** What of a typed text the box keeps. */
    val takes: (String) -> String,
    /** The value a text stands for, as the box writes it; null while it is none yet. */
    val counts: (String) -> String?,
    val drawn: VisualTransformation = VisualTransformation.None
) {
    companion object {
        /** A whole number from 0 to [end]: past the end is the end, and with no digit typed it is none yet. */
        fun number(end: Int) = ColorValueKind(KeyboardType.Number, ::typedNumber, { countedNumber(it, end)?.toString() })

        /** Three digits or six, with "#" or without, from a keyboard of Latin letters whatever the phone's language. */
        val Hex = ColorValueKind(
            KeyboardType.Ascii,
            takes = { typed -> typed.filterNot { it == '\n' } },
            counts = { typed -> if (isHexColor(typed)) normalizeHexColor(typed) else null },
            drawn = HexCapitals
        )
    }
}

/** What a number's box keeps of a text, as the web's keeps it: digits, in any script, and one point. */
internal fun typedNumber(text: String): String {
    var pointed = false
    return text.filter { it.isDigit() || ((it == '.' || it == ',') && !pointed).also { point -> if (point) pointed = true } }
}

internal fun countedNumber(text: String, end: Int): Int? = text
    .map { if (it.isDigit()) Character.digit(it, 10).digitToChar() else '.' }.joinToString("")
    .toDoubleOrNull()?.coerceIn(0.0, end.toDouble())?.roundToInt()

/** What was typed, the value the app was last told of it, and those the app may still show on its way there. */
private data class TypedValue(val text: String, val told: String, val awaited: Set<String>)

/** From a box's 36 to its 44. */
private val BoxReach = 4.dp

/** What the caret takes after the last digit. */
private val CaretRoom = 2.dp

/**
 * One value of the panel's, typed: its text in the middle of its box, both
 * ways, which is at least 36 tall, and taller with its text, and 44 to touch.
 * The text is on one line in its own face, its digits as wide as each other
 * so it stands still as it changes. TalkBack hears its [name], and the value.
 *
 * What is typed is told as it is typed, and stays as it was typed until the
 * box is left, or until the [value] is moved by something else: an app's
 * answer may come a frame or more later, and after the next key, so one it
 * refuses is not told from one on its way.
 */
@Composable
internal fun ColorValueBox(
    name: String,
    value: String,
    kind: ColorValueKind,
    onValueChange: (String) -> Unit,
    enabled: Boolean,
    readOnly: Boolean,
    readOnlyLabel: String,
    look: KozmosFieldLook,
    modifier: Modifier
) {
    var typed by remember { mutableStateOf<TypedValue?>(null) }
    val draft = typed?.takeIf { value in it.awaited }
    val shown = draft?.text ?: value
    // Once the app is where it was told to be, the way there is behind it.
    LaunchedEffect(typed, value) { typed = if (value == draft?.told) draft.copy(awaited = setOf(value)) else draft }
    val style = MaterialTheme.typography.bodyMedium.copy(color = look.words, fontFeatureSettings = "tnum")
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    // A number and a hex run left to right in every language.
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        BasicTextField(
            value = shown,
            onValueChange = { next ->
                val text = kind.takes(next)
                if (text != shown) {
                    val before = draft?.told ?: value
                    val told = kind.counts(text) ?: before
                    typed = TypedValue(text, told, (draft?.awaited ?: setOf(value)) + told)
                    if (told != before) onValueChange(told)
                }
            },
            enabled = enabled,
            readOnly = readOnly,
            singleLine = true,
            textStyle = style,
            keyboardOptions = KeyboardOptions(
                capitalization = if (kind == ColorValueKind.Hex) KeyboardCapitalization.Characters else KeyboardCapitalization.None,
                autoCorrect = false,
                keyboardType = kind.keyboard,
                imeAction = ImeAction.Done
            ),
            keyboardActions = KeyboardActions(onDone = {
                typed = null
                defaultKeyboardAction(ImeAction.Done)
            }),
            visualTransformation = kind.drawn,
            cursorBrush = SolidColor(KozmosThemeTokens.primitivesColorsTheme600),
            modifier = modifier
                .reaching(BoxReach)
                .onFocusChanged { if (!it.isFocused) typed = null }
                .semantics {
                    contentDescription = name
                    // The value too: TalkBack may read a field's name in place of its text.
                    kozmosFieldState(readOnly, readOnlyLabel, inError = false, errorMessage = null, stateParts = listOf(shown))
                },
            decorationBox = { field ->
                Layout(
                    content = {
                        // Never placed: how wide the text is, for the middle.
                        Text(shown.uppercase(), Modifier.clearAndSetSemantics { }, style = style, maxLines = 1, softWrap = false)
                        field()
                    },
                    modifier = Modifier
                        .padding(vertical = BoxReach)
                        .heightIn(min = 36.dp)
                        .background(look.fill, shape)
                        .border(1.dp, KozmosThemeTokens.semanticsBorderInput, shape)
                        .padding(horizontal = 1.dp + KozmosDimensions.primitivesLayoutSpacing100, vertical = KozmosDimensions.primitivesLayoutSpacing75)
                ) { (words, inner), constraints ->
                    val text = words.measure(Constraints())
                    val width = text.width.coerceIn(constraints.minWidth, constraints.maxWidth)
                    val left = ((width - text.width).coerceAtLeast(0) / 2f).roundToInt()
                    val room = (text.width + CaretRoom.roundToPx()).let { if (text.width <= width) it else width }
                    val line = inner.measure(Constraints(minWidth = room, maxWidth = room))
                    val height = line.height.coerceIn(constraints.minHeight, constraints.maxHeight)
                    layout(width, height) { line.place(left, ((height - line.height) / 2f).roundToInt()) }
                }
            }
        )
    }
}
