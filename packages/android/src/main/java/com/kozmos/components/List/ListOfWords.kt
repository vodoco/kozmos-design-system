package com.kozmos.components.list

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.sp
import com.kozmos.components.KozmosPlacedOrder
import com.kozmos.components.aimessage.LocalKozmosReplyWords
import com.kozmos.tokens.kozmosTextStyle

/** What stands before each item of a list of words, React's List `marker` (GAP-502). */
enum class KozmosListMarker {
    /** 1, 2, 3, for steps in order. The digits are these in every language. */
    Number,

    /** A disc, for things in no order. */
    Bullet;

    /** From the list's start to its items' words, for text of 14: the web's 28 and 20. */
    internal val room: Int get() = if (this == Number) 28 else 20
}

/** The size the items' words are; every measure of the list is a share of it, so all of it grows with the reader's text. */
private val WordsSize = 14.sp

/** [measure], for text of 14, at the reader's text size. */
internal fun Density.withTheWords(measure: Int): Dp = WordsSize.toDp() * (measure / WordsSize.value)

/** A list of words, for the items in it. */
internal class KozmosWordList(val marker: KozmosListMarker, val start: Int) {
    val items = KozmosPlacedOrder<Any>()

    /** What is drawn before [item] and said with it, or null for a bullet, which is not said. */
    fun numberOf(item: Any): String? = if (marker == KozmosListMarker.Number) "${start + items.placeOf(item)}." else null
}

/** The list of words round a [KozmosListItem], or null in a list of rows. */
internal val LocalKozmosWordList = compositionLocalOf<KozmosWordList?> { null }

/**
 * A list of words, numbered or bulleted, React's List with a `marker`
 * (GAP-502): the steps of an answer, things to bring. It has no frame, no
 * lines and no row heights: 14 on 20 in the colour of the text round it, 4
 * between items. A step that wraps goes on under its own words. Give each item
 * its words in a [KozmosListItem], and what stands under them, a list of its
 * own, as that item's `content`.
 *
 * Numbers end just before the words, 28 from the list's start, one dot under
 * the other, so a tenth step moves none of them; a number over 99 reaches out
 * before the list's start. Bullets have 20. Right to left all of it is on the
 * right. The room and the gaps grow with the reader's text size.
 *
 * TalkBack hears a list of so many, and each item with its number, "1. Open
 * the map". A bullet is drawn and not said.
 *
 * @param start The first item's number. Bullets have none.
 */
@Composable
fun KozmosList(
    marker: KozmosListMarker,
    modifier: Modifier = Modifier,
    start: Int = 1,
    content: @Composable () -> Unit
) {
    val list = remember(marker, start) { KozmosWordList(marker, start) }
    val gap = with(LocalDensity.current) { withTheWords(4) }
    Column(
        modifier = list.items.around(modifier).semantics {
            collectionInfo = CollectionInfo(rowCount = list.items.size, columnCount = 1)
        },
        verticalArrangement = Arrangement.spacedBy(gap)
    ) {
        CompositionLocalProvider(LocalKozmosWordList provides list, content = content)
    }
}

/** A [KozmosListItem] of a list of words: its mark, its [words], and [under] them what the app put there. */
@Composable
internal fun KozmosWordListItem(list: KozmosWordList, words: String, modifier: Modifier, under: (@Composable () -> Unit)?) {
    val item = remember { Any() }
    val said by rememberUpdatedState(words)
    val spoken = { listOfNotNull(list.numberOf(item), said).joinToString(" ") }
    val reply = LocalKozmosReplyWords.current
    val inReply = reply?.rememberWords(isText = false, words = spoken)

    val ink = LocalContentColor.current
    val style = kozmosTextStyle(WordsSize)
    val measurer = rememberTextMeasurer()
    val density = LocalDensity.current
    val room = with(density) { withTheWords(list.marker.room) }
    val mark = Modifier.drawBehind {
        val leftToRight = layoutDirection == LayoutDirection.Ltr
        // From the start of the item to [end], where its mark ends.
        fun startOf(end: Float, width: Float) = if (leftToRight) end - width else size.width - end
        val number = list.numberOf(item)
        if (number != null) {
            // A space of the browser's between the dot and the words, 4.
            val drawn = measurer.measure(number, style, layoutDirection = layoutDirection)
            drawText(drawn, ink, Offset(startOf(room.toPx() - withTheWords(4).toPx(), drawn.size.width.toFloat()), 0f))
        } else {
            // The browser's disc: 5 across, 11 before the words, on the middle of their first line.
            val across = withTheWords(5).toPx()
            val start = startOf(room.toPx() - withTheWords(11).toPx(), across)
            drawCircle(ink, across / 2, Offset(start + across / 2, withTheWords(20).toPx() / 2))
        }
    }
    val placed = list.items.holding(item, Modifier)
    Column(modifier.then(placed)) {
        Text(
            text = words,
            style = style,
            color = ink,
            modifier = (if (inReply != null) reply.order.holding(inReply, Modifier) else Modifier)
                .clearAndSetSemantics {
                    text = AnnotatedString(if (inReply != null) reply.said(inReply) else spoken())
                    collectionItemInfo = CollectionItemInfo(list.items.placeOf(item), 1, 0, 1)
                }
                .then(mark)
                .padding(start = room)
        )
        if (under != null) {
            Box(Modifier.padding(start = room, top = with(density) { withTheWords(4) })) {
                CompositionLocalProvider(LocalKozmosWordList provides null, content = under)
            }
        }
    }
}
