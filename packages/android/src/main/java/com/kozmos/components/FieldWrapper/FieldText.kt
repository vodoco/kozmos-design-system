package com.kozmos.components.fieldwrapper

import androidx.compose.ui.semantics.semantics

import androidx.compose.foundation.layout.Box

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import java.text.BreakIterator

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
 * the browser's `maxlength` does. A keystroke past it is refused, and text
 * pasted past it is cut to the room left, where it lands; what was there
 * before is kept, and an edit that makes the text no longer is always
 * taken, so a value the product set past the limit can still be edited down. Characters
 * are counted as the browser counts them, in UTF-16 units, and a character
 * is never cut in two. [new] is what the field would hold, [old] what it
 * holds.
 */
internal fun kozmosLimitText(new: String, old: String, limit: Int?): String {
    if (limit == null || new.length <= limit || new.length <= old.length) return new
    val before = graphemes(old)
    val after = graphemes(new)
    var start = 0
    while (start < before.size && start < after.size && before[start] == after[start]) start++
    var end = 0
    while (end < before.size - start && end < after.size - start &&
        before[before.size - 1 - end] == after[after.size - 1 - end]
    ) end++
    val kept = before.take(start).sumOf { it.length } + before.takeLast(end).sumOf { it.length }
    var room = limit - kept
    val inserted = StringBuilder()
    for (character in after.subList(start, after.size - end)) {
        if (character.length > room) break
        room -= character.length
        inserted.append(character)
    }
    return after.take(start).joinToString("") + inserted + after.takeLast(end).joinToString("")
}

/** [text]'s characters, as a reader sees them: 👍🏽 is one. */
private fun graphemes(text: String): List<String> {
    val breaks = BreakIterator.getCharacterInstance()
    breaks.setText(text)
    val out = ArrayList<String>()
    var start = breaks.first()
    var end = breaks.next()
    while (end != BreakIterator.DONE) {
        out.add(text.substring(start, end))
        start = end
        end = breaks.next()
    }
    return out
}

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
    style: TextStyle = MaterialTheme.typography.bodyMedium,
    modifier: Modifier = Modifier,
    markSays: String? = null
) {
    if (!required) {
        if (text != null) Text(text = text, style = style, color = color, modifier = modifier)
        return
    }
    Row(modifier = modifier) {
        if (text != null) {
            Text(text = text, style = style, color = color, modifier = Modifier.alignByBaseline())
            Spacer(Modifier.width(KozmosDimensions.primitivesLayoutSpacing25))
        }
        KozmosRequiredMark(style = style, says = markSays, modifier = Modifier.alignByBaseline())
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
