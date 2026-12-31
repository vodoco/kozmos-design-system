package com.kozmos.components.fieldwrapper

import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.semantics.semantics

import androidx.compose.foundation.layout.Box

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.LastBaseline
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.offset
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import java.text.BreakIterator
import kotlin.math.ceil

/**
 * A field's character count, and what it means (GAP-432, GAP-461), as
 * React's `count` on Input and Textarea (`recipes/character-count.ts`).
 *
 * [limit] is a soft maximum, not `maxLength`: going over is an error the
 * visitor is told about, never a keystroke refused. [minimum] is judged only
 * once something is typed: an empty field is unanswered, not wrong.
 *
 * The count is drawn on the field's message line, before its message and in
 * its colour, "28/512 · Please enter at least 50 characters.", or alone in
 * the muted colour, where TalkBack reads it after the field. It is not in
 * the field's state, which TalkBack would say again at every keystroke;
 * while it is wrong, its message is the field's error. The words are
 * the product's to translate: [label] writes the count ("52/512"),
 * [overLimit] and [underMinimum] the messages, each React's English by
 * default. Characters are counted as React counts them, by code point, so 👍
 * is one.
 */
data class KozmosCharacterCount(
    val limit: Int,
    val minimum: Int? = null,
    val label: (count: Int, limit: Int) -> String = { count, max -> "$count/$max" },
    val overLimit: String = "Maximum character limit exceeded",
    val underMinimum: (minimum: Int) -> String = { least -> "Please enter at least $least characters." }
) {
    /** What the count says of [text], as React's `resolveCharacterCount`. */
    internal fun resolve(text: String): KozmosResolvedCharacterCount {
        val length = text.codePointCount(0, text.length)
        val over = length > limit
        val under = minimum != null && length > 0 && length < minimum
        return KozmosResolvedCharacterCount(
            text = label(length, limit),
            message = when {
                over -> overLimit
                under -> underMinimum(minimum!!)
                else -> null
            }
        )
    }
}

/** A count read against a field's text: [text] is drawn, [message] is the field's error while it is wrong. */
internal data class KozmosResolvedCharacterCount(val text: String, val message: String?) {
    val invalid: Boolean get() = message != null
}

/**
 * A field's message line (GAP-432, GAP-461): the count before the message,
 * " · " between, as React's FieldWrapper draws them in one line; either
 * alone; null when neither says anything.
 */
internal fun kozmosFieldMessageLine(count: String?, message: String?): String? =
    listOfNotNull(count, message).filter { it.isNotBlank() }.takeIf { it.isNotEmpty() }?.joinToString(" · ")

/**
 * The message a count stands in for: the caller's own words win, as React's
 * `error || counted.message`; a flag without words keeps the count's message
 * out, as React's `true` does; else the count's while it is wrong.
 */
internal fun kozmosCountedMessage(
    errorMessage: String?,
    error: Boolean,
    count: KozmosResolvedCharacterCount?
): String? = when {
    !errorMessage.isNullOrBlank() -> errorMessage
    error -> null
    else -> count?.message
}

/**
 * `maxLength` (GAP-471): a field that takes at most [limit] characters, as
 * the browser's `maxlength` does. Characters are counted as the browser
 * counts them, in UTF-16 units.
 *
 * Text within the limit is always taken, and so is an edit that only takes
 * text away, so a value the product set past the limit can be edited down.
 * Otherwise the edit is found by Unicode scalar, what it kept of [old] at
 * each end and what it put between, so a mark that joins the character
 * before it (an acute accent, a Thai vowel, a skin tone) is an insertion of
 * its own, not that character replaced. The insertion gets the room the
 * kept text leaves, none once that is past the limit, and is taken whole
 * character by whole character, so a family emoji goes in whole or not at
 * all: a keystroke past the limit is refused and the old text kept, and a
 * paste is cut to the room left, where it lands. Null when [new] is taken
 * as it is; else the text kept, and the caret after what went in.
 */
internal fun kozmosLimitEdit(new: String, old: String, limit: Int?): KozmosLimitedEdit? {
    if (limit == null || new.length <= limit) return null
    val before = scalars(old)
    val after = scalars(new)
    var start = 0
    while (start < before.size && start < after.size && before[start] == after[start]) start++
    var end = 0
    while (end < before.size - start && end < after.size - start &&
        before[before.size - 1 - end] == after[after.size - 1 - end]
    ) end++
    val insertion = after.subList(start, after.size - end).joinToString("")
    if (insertion.isEmpty()) return null
    val head = after.take(start).joinToString("")
    val tail = after.takeLast(end).joinToString("")
    var room = maxOf(0, limit - head.length - tail.length)
    val fitted = StringBuilder()
    for (character in graphemes(insertion)) {
        if (character.length > room) break
        room -= character.length
        fitted.append(character)
    }
    if (fitted.length == insertion.length) return null
    return KozmosLimitedEdit(text = head + fitted + tail, caret = head.length + fitted.length)
}

/** What a limited edit leaves: its text, and the caret after what went in. */
internal data class KozmosLimitedEdit(val text: String, val caret: Int)

/** [new], as a field holding [old] at most [limit] characters takes it. */
internal fun kozmosLimitText(new: String, old: String, limit: Int?): String =
    kozmosLimitEdit(new, old, limit)?.text ?: new

/**
 * [new], as a text field holding [old] at most [limit] characters takes
 * it. While a keyboard is still composing (Japanese, Pinyin, a word a
 * predictive keyboard has not committed), the text is taken as it is, and
 * limited when it is committed, as the browser applies `maxlength` to what
 * is committed. The commit is read against [old] without what it was
 * composing, so the composed words are the insertion. A cut edit puts the
 * caret after what went in, where a paste leaves it.
 */
internal fun kozmosLimitValue(new: TextFieldValue, old: TextFieldValue, limit: Int?): TextFieldValue {
    if (limit == null || new.composition != null) return new
    val composing = old.composition
    val base = if (composing == null) old.text else old.text.removeRange(composing.min, composing.max)
    val edit = kozmosLimitEdit(new.text, base, limit) ?: return new
    return TextFieldValue(edit.text, TextRange(edit.caret))
}

/**
 * The text a Kozmos field shows and the change it reports, held as Compose's
 * text field holds it, a [TextFieldValue] with its selection and what a
 * keyboard is composing, for fields whose API is a String. The caller's
 * text is shown: one it sets itself, a clear or a suggestion taken,
 * replaces what is held, the caret kept where it still fits, as Compose's
 * own String field does. An edit is limited to [limit] characters
 * ([kozmosLimitValue]), and reported only when the text changes.
 */
internal class KozmosHeldText(val value: TextFieldValue, val onValueChange: (TextFieldValue) -> Unit) {
    /** [text] in place of what is held, as the phone's autofill puts it (GAP-474): limited as a paste is. */
    fun fill(text: String) = onValueChange(TextFieldValue(text, TextRange(text.length)))
}

@Composable
internal fun rememberKozmosHeldText(text: String, limit: Int?, onTextChange: (String) -> Unit): KozmosHeldText {
    var held by remember { mutableStateOf(TextFieldValue(text, TextRange(text.length))) }
    val shown = if (held.text == text) held else held.copy(text = text)
    val latestText by rememberUpdatedState(text)
    val latestChange by rememberUpdatedState(onTextChange)
    return KozmosHeldText(shown) { next ->
        val current = held.let { if (it.text == latestText) it else it.copy(text = latestText) }
        val taken = kozmosLimitValue(next, current, limit)
        held = taken
        if (taken.text != latestText) latestChange(taken.text)
    }
}

/** [text]'s Unicode scalars, each as a string: 👍 is one, U+0301 another. */
private fun scalars(text: String): List<String> {
    val out = ArrayList<String>()
    var at = 0
    while (at < text.length) {
        val next = at + Character.charCount(text.codePointAt(at))
        out.add(text.substring(at, next))
        at = next
    }
    return out
}

/**
 * [text]'s characters, as a reader sees them: 👍🏽 is one, and so is a
 * family emoji. The JDK's character breaks join these only from Java 20 (an
 * Android device's, ICU's, always have), so a mark, a joiner, a variation
 * selector, a skin tone or a tag that follows, the character after a
 * joiner, and the second of a pair of regional indicators are joined here
 * too.
 */
private fun graphemes(text: String): List<String> {
    val breaks = BreakIterator.getCharacterInstance()
    breaks.setText(text)
    val out = ArrayList<String>()
    var start = breaks.first()
    var end = breaks.next()
    while (end != BreakIterator.DONE) {
        val piece = text.substring(start, end)
        val last = out.lastOrNull()
        if (last != null && joins(last, piece)) out[out.size - 1] = last + piece else out.add(piece)
        start = end
        end = breaks.next()
    }
    return out
}

private const val ZERO_WIDTH_JOINER = 0x200D

private fun joins(before: String, after: String): Boolean {
    val first = after.codePointAt(0)
    val last = before.codePointBefore(before.length)
    if (last == ZERO_WIDTH_JOINER) return true
    val regional = 0x1F1E6..0x1F1FF
    if (first in regional && last in regional && before.codePointCount(0, before.length) == 1) return true
    return first == ZERO_WIDTH_JOINER ||
        first in 0xFE00..0xFE0F || first in 0xE0100..0xE01EF ||
        first in 0x1F3FB..0x1F3FF || first in 0xE0020..0xE007F ||
        Character.getType(first).let {
            it == Character.NON_SPACING_MARK.toInt() || it == Character.ENCLOSING_MARK.toInt() ||
                it == Character.COMBINING_SPACING_MARK.toInt()
        }
}

/**
 * Every field's label (decision 291, GAP-396): 14 semibold, as React's
 * `kozmos-field-label` and SwiftUI's fields draw it.
 */
internal val kozmosFieldLabelStyle: TextStyle
    @Composable @ReadOnlyComposable
    get() = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold)

/** Whether a field draws its label: a part that draws it itself, as RouteLocationField does beside its buttons, leaves the field only its name. */
internal val LocalKozmosFieldLabelDrawn = staticCompositionLocalOf { true }

/**
 * A field's label and, required, FieldWrapper's mark after it, 2 apart
 * (decision 265, GAP-469), as React's `kozmos-field-required` mark: the
 * danger text role, in the label's style. The mark is seen and not heard,
 * as React's is `aria-hidden`: the field says "Required" in its state. A
 * toggle has no state description to spare (it would replace checked and
 * not checked), so it passes [markSays], the words the mark gives its
 * merged node in place of the "*".
 */
@Composable
internal fun KozmosFieldLabel(
    text: String?,
    required: Boolean,
    color: Color,
    style: TextStyle = kozmosFieldLabelStyle,
    modifier: Modifier = Modifier,
    markSays: String? = null
) {
    if (!required) {
        if (text != null) Text(text = text, style = style, color = color, modifier = modifier)
        return
    }
    if (text == null) {
        KozmosRequiredMark(style = style, says = markSays, modifier = modifier)
        return
    }
    // The mark follows the last word, as on the web, and is measured first: in
    // a Row, words that fill the line, or break over two, left it no width.
    val lines = remember { arrayOfNulls<TextLayoutResult>(1) }
    Layout(
        content = {
            Text(text = text, style = style, color = color, onTextLayout = { lines[0] = it })
            KozmosRequiredMark(style = style, says = markSays)
        },
        modifier = modifier
    ) { (words, mark), constraints ->
        val sign = mark.measure(Constraints())
        val beside = sign.width + KozmosDimensions.primitivesLayoutSpacing25.roundToPx()
        val label = words.measure(constraints.copy(minWidth = 0, minHeight = 0).offset(horizontal = -beside))
        val broken = lines[0]?.takeIf { it.lineCount > 1 }
        val end = when {
            broken == null -> label.width
            layoutDirection == LayoutDirection.Rtl -> label.width - broken.getLineLeft(broken.lineCount - 1).toInt()
            else -> ceil(broken.getLineRight(broken.lineCount - 1)).toInt()
        }
        layout(constraints.constrainWidth(maxOf(label.width, end + beside)), constraints.constrainHeight(maxOf(label.height, sign.height))) {
            label.placeRelative(0, 0)
            sign.placeRelative(end + beside - sign.width, (label[LastBaseline] - sign[LastBaseline]).coerceAtLeast(0))
        }
    }
}

/**
 * A field's description, between its label and its control, as React's
 * FieldWrapper draws it: the message's 14 on 20 in foreground/400, whatever
 * the field's status. TalkBack reads it as text, before the control.
 */
@Composable
internal fun KozmosFieldDescription(text: String?) {
    if (!text.isNullOrBlank()) {
        Text(text = text, style = MaterialTheme.typography.bodyMedium, color = KozmosThemeTokens.primitivesColorsForeground400)
    }
}

/** FieldWrapper's "*": unheard, or heard as [says]. */
@Composable
internal fun KozmosRequiredMark(style: TextStyle, says: String?, modifier: Modifier = Modifier) {
    Text(
        text = "*",
        style = style,
        color = KozmosThemeTokens.semanticsEmotionDangerText,
        modifier = modifier.clearAndSetSemantics { if (says != null) text = AnnotatedString(says) }
    )
}

/**
 * Words a control's merged node says that nothing draws: a required toggle
 * with no label of its own, or a required group's option (GAP-469).
 */
@Composable
internal fun KozmosUnseenWords(words: String) {
    Box(Modifier.semantics { text = AnnotatedString(words) })
}
