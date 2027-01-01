package com.kozmos.components.aimessagelist

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.focusTarget
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.AlignmentLine
import androidx.compose.ui.layout.HorizontalAlignmentLine
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.floatingactionbutton.KozmosFloatingActionButton
import com.kozmos.components.floatingactionbutton.KozmosFloatingActionButtonSize
import com.kozmos.components.floatingactionbutton.KozmosFloatingActionButtonVariant
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.usermessage.KozmosUserMessage
import com.kozmos.contracts.KozmosAIMessageStatus
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.launch

/**
 * The assistant's thread, React's `AIMessageList` (decision 70, GAP-141): the
 * turns, [KozmosUserMessage] and KozmosAIMessage, in [content], 16 apart and
 * 16 inside, scrolling. In KozmosAICompanionPanel it fills the height the
 * header and the input leave, as React's `flex-1`; elsewhere it is as tall as
 * its turns, up to what it is given. A thread is short and its turns are the
 * product's, so it is a scrolling column, not a lazy list that would need
 * the product's keys.
 *
 * TalkBack finds it as one group named [label] ("Assistant conversation"),
 * the turns separate inside it, as React's `role="log"` named by
 * `aria-label`. Turns that arrive while it is on screen are said once,
 * politely, through a region it keeps from the start, as the log is read:
 * the visitor's as "You said, …", a reply by its status, and a reply again
 * once when its status changes — never each word a streaming reply grows by.
 * The turns it first appears with are not news and are not said. [live] off
 * quiets it, as React's `aria-live="off"`: what a product does while a voice
 * conversation is speaking the replies aloud (decision 22).
 *
 * [followLatest], on by default, keeps the newest turn in view while the
 * reader is at the end, by React's rule (decision 259): as the thread grows,
 * by a turn or by the words of one, it scrolls to the very bottom, at once,
 * while the reader is within 16 dp of it, and leaves a reader who has scrolled
 * up exactly where they are until a scroll down brings them back within 16 dp.
 * The reader leaves the end with any move up, however small. When its own
 * height shrinks (the keyboard opening under the input, a panel resizing), a
 * reader at the end stays there, as far as decision 262 allows. Answered by
 * the owner 17 Dec: a message the visitor sends brings the thread to its end.
 * A [KozmosUserMessage] added below the turns brings it there wherever the
 * reader was, or, where the end would put the message above the top, to the
 * message 16 dp below the top: the message the visitor just sent is in view,
 * and the reply after it is followed from there. It opens the same way. While
 * the visitor's lowest message is in view, following never moves it above the
 * top, less the thread's top padding, 16 dp (decision 262): a long reply
 * scrolls up as it grows until its question reaches the top, then grows below
 * the fold. It never moves against a scroll in progress, the reader's drag or
 * fling or the product's own: it judges the thread again when the scroll ends,
 * and a send waits for it. Off, it never scrolls by itself. Nothing it
 * announces depends on the scroll. [scrollState] is the scroll, for a product
 * that reads or moves it.
 *
 * A reader away from the end reads on where they were as the thread changes
 * above them (GAP-393): older turns loaded, a row that said they were loading
 * gone, an earlier turn growing, the turns rewrapping. The turn at the top of
 * their view stays where it was, at the very top of the thread too, where
 * older turns are loaded from, in the frame that lays them out: so a product
 * adds them above and does nothing about [scrollState]. A turn is a
 * [KozmosUserMessage] or a [KozmosAIMessage], each under a `key` of its own,
 * or Compose takes the one now in its place for it; a row of the product's own
 * goes with the turns round it. With [followLatest] off the product moves the
 * scroll, and it keeps its offset.
 *
 * [jumpToLatest], on by default whatever [followLatest] is, floats a "Jump
 * to latest" control over the thread's bottom while the reader is more than
 * 16 dp from its end (decision 261): the small [KozmosFloatingActionButton],
 * its neutral Secondary fill, with the Pointr arrow down, centred 16 dp above
 * the bottom. TalkBack calls it [jumpToLatestLabel]. Once the turns have
 * grown below the reader at the width they had, it carries FloorSelector's
 * dot (decision 38) and its state is [newActivityLabel]: rewrapping taller
 * as the thread narrows is not news, nor are older turns inserted above or
 * an earlier turn growing (GAP-393). Activated, it scrolls to the end, at once when
 * the system's animations are off, and following resumes, to the end
 * itself until the next send: the reader chose the end, so decision 262's
 * hold at the question is released (review round 2, fix 1). A keyboard's
 * focus on it goes to the thread as it goes, pressed or not, and the thread
 * is no focus stop of its own otherwise.
 */
@Composable
fun KozmosAIMessageList(
    modifier: Modifier = Modifier,
    label: String = "Assistant conversation",
    followLatest: Boolean = true,
    live: Boolean = true,
    scrollState: ScrollState = rememberScrollState(),
    jumpToLatest: Boolean = true,
    jumpToLatestLabel: String = "Jump to latest",
    newActivityLabel: String = "New messages below",
    content: @Composable ColumnScope.() -> Unit
) {
    val announcer = remember { KozmosAssistantAnnouncer() }
    val hear = LocalKozmosAssistantHear.current
    // Before the turns' own side effects, which run after this one: the
    // flags they read are the ones this composition set.
    SideEffect {
        announcer.live = live
        announcer.hear = hear
        announcer.settled = true
    }
    val density = LocalDensity.current
    val slack = with(density) { KozmosThreadEndSlack.roundToPx() }
    val sentTop = with(density) { KozmosThreadSentTop.roundToPx() }
    val padding = with(density) { KozmosDimensions.primitivesLayoutSpacing200.roundToPx() }
    val end = remember { KozmosThreadEnd() }
    // Kept outside the effect, which a density change restarts: the thread
    // does not open again for it.
    val following = remember(scrollState) { KozmosThreadFollowing() }
    val follows by rememberUpdatedState(followLatest)
    SideEffect { end.follows = followLatest }
    // Decision 261: the control as the frames leave it, and what activating
    // it needs.
    var jump by remember { mutableStateOf(KozmosThreadJump()) }
    val scope = rememberCoroutineScope()
    val animate = rememberKozmosAnimationsOn()
    val threadFocus = remember { FocusRequester() }
    var handing by remember { mutableStateOf(false) }
    var controlFocused by remember { mutableStateOf(false) }
    // The keyboard's focus to the thread, focusable first.
    val handOff = {
        controlFocused = false
        handing = true
        runCatching { threadFocus.requestFocus() }
    }
    LaunchedEffect(scrollState, slack, sentTop, padding) {
        snapshotFlow {
            KozmosThreadFrame(
                extent = scrollState.maxValue,
                scrolled = scrollState.value,
                window = scrollState.viewportSize,
                scrolling = scrollState.isScrollInProgress,
                sends = end.sends,
                content = end.height,
                following = follows,
                width = end.width,
                above = end.above,
                moved = end.moved
            )
        }.collect { frame ->
            val target = following.next(frame, end.lowestTop(), slack, sentTop)
            // The control going while it has a keyboard's focus, at the end
            // by any means, hands it to the thread first, as React's does.
            if (jump.shown && !following.jump.shown && controlFocused) handOff()
            jump = following.jump
            // Where the turns end now, less the bottom padding: a visitor's
            // message placed at or below it after this was sent (review
            // round 1, fix 5). Unknown until the thread is measured.
            end.line = if (frame.extent == Int.MAX_VALUE || !frame.following) null else frame.content - padding - 1
            if (target == null || target == scrollState.value) return@collect
            try {
                scrollState.scrollTo(target)
            } catch (refused: CancellationException) {
                // A scroll the reader began first refuses this one: the
                // thread judges again as it ends. Its own cancellation ends
                // the collection.
                currentCoroutineContext().ensureActive()
                following.refused()
            }
        }
    }
    // The rest of KozmosAICompanionPanel's column, where it is in one.
    val fills = LocalKozmosAssistantColumn.current?.run { Modifier.weight(1f) } ?: Modifier
    Box(
        modifier
            .then(fills)
            .fillMaxWidth()
            .semantics {
                contentDescription = label
                isTraversalGroup = true
            }
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                // Focusable only while the jump control hands a keyboard's
                // focus over: no focus stop of its own otherwise, where
                // React's log is one (review round 2, fix 2, React's). No
                // semantics: a focusable node TalkBack would read as one.
                .focusProperties { canFocus = handing }
                .focusRequester(threadFocus)
                .onFocusChanged { if (!it.isFocused) handing = false }
                .focusTarget()
                .kozmosThreadPlace(end, scrollState)
                .verticalScroll(scrollState)
                // The turns' own coordinates, which scroll: where a visitor's
                // message is in them never changes as the reader scrolls.
                .onGloballyPositioned {
                    end.content = it
                    end.height = it.size.height
                    end.width = it.size.width
                }
                .padding(KozmosDimensions.primitivesLayoutSpacing200)
                .kozmosThreadTurnsLaid(end, scrollState, above = KozmosDimensions.primitivesLayoutSpacing200),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200)
        ) {
            CompositionLocalProvider(
                LocalKozmosAssistantAnnouncer provides announcer,
                LocalKozmosThreadEnd provides end,
                // A turn's own content is not the panel's column.
                LocalKozmosAssistantColumn provides null
            ) {
                content()
            }
        }
        if (jumpToLatest && jump.shown) {
            KozmosThreadJumpControl(
                label = jumpToLatestLabel,
                news = if (jump.news) newActivityLabel else null,
                onClick = {
                    following.jumped()
                    jump = following.jump
                    scope.launch {
                        if (animate) scrollState.animateScrollTo(scrollState.maxValue)
                        else scrollState.scrollTo(scrollState.maxValue)
                    }
                    if (controlFocused) handOff()
                },
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = KozmosDimensions.primitivesLayoutSpacing200)
                    .onFocusChanged { controlFocused = it.hasFocus }
            )
        }
        KozmosAssistantAnnouncerRegion(announcer)
    }
}

/**
 * "Jump to latest" (decision 261): the small FloatingActionButton in its
 * neutral fill, the Pointr arrow down, and, with [news], FloorSelector's dot
 * (decision 38) at its top end corner and [news] as its state.
 */
@Composable
internal fun KozmosThreadJumpControl(
    label: String,
    news: String?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Box(modifier) {
        KozmosFloatingActionButton(
            onClick = onClick,
            modifier = Modifier.semantics { if (news != null) stateDescription = news },
            icon = KozmosPointrIcons.ArrowDown,
            contentDescription = label,
            variant = KozmosFloatingActionButtonVariant.Secondary,
            size = KozmosFloatingActionButtonSize.Sm
        )
        if (news != null) {
            Box(
                Modifier
                    .align(Alignment.TopEnd)
                    .padding(KozmosDimensions.primitivesLayoutSpacing50)
                    .clearAndSetSemantics {}
                    .size(10.dp)
                    .background(KozmosThemeTokens.primitivesColorsBackground0, CircleShape)
                    .padding(2.dp)
                    .background(KozmosThemeTokens.primitivesColorsTheme600, CircleShape)
            )
        }
    }
}

/**
 * Decision 261's control, as the frames leave it: shown while the reader is,
 * or is being moved to, more than the slack from the end; with its dot once
 * something new has arrived below them.
 */
internal data class KozmosThreadJump(val shown: Boolean = false, val news: Boolean = false)

/**
 * How near its bottom the reader must be for the thread to be at its end: the
 * thread's own bottom padding, so the last turn is wholly in view there
 * (decision 259). React's and SwiftUI's threads use the same 16.
 */
internal val KozmosThreadEndSlack: Dp = 16.dp

/**
 * How far below the top of the view the visitor's lowest message stops as a
 * long reply is followed: the thread's own top padding, so the question sits
 * where the first turn does (decision 262). React's and SwiftUI's threads use
 * the same 16.
 */
internal val KozmosThreadSentTop: Dp = 16.dp

/**
 * Where following takes the thread (decision 262), in px: its end, [extent];
 * or, where that would move the visitor's lowest message from in view to
 * above the top less [top], the message [top] below the top; or nowhere
 * (null), a message already nearer the top than [top] never moving. [sent] is
 * the top of that message in the turns, null for none; in view is judged in a
 * window [window] tall, the larger of the window before and after it changed
 * size, so a window shrinking under a question in view holds it at the top
 * too (review round 1, fix 4). Out of view, decision 259 alone applies.
 */
internal fun kozmosThreadStop(extent: Int, scrolled: Int, window: Int, sent: Int?, top: Int): Int? {
    if (sent == null || sent < scrolled || sent >= scrolled + window) return extent
    val held = sent - top
    return when {
        held >= extent -> extent
        held > scrolled -> held
        else -> null
    }
}

/**
 * Where a send, and opening, take the thread (decision 262, review round 1,
 * fix 3), in px: its end, [extent], or the visitor's lowest message [top]
 * below the top, whichever is higher up. A message taller than the window
 * lands with its top there. It may move up: never up is following's rule,
 * not a send's.
 */
internal fun kozmosThreadLand(extent: Int, sent: Int?, top: Int): Int =
    if (sent == null) extent else minOf(extent, maxOf(0, sent - top))

/** What the thread reads of itself each time something changes, in px. */
internal data class KozmosThreadFrame(
    /** How far it can scroll: the largest Int until it is measured. */
    val extent: Int,
    /** How far it has scrolled. */
    val scrolled: Int,
    val window: Int,
    /** Whether a scroll is in progress: the reader's drag or fling, or the product's. */
    val scrolling: Boolean,
    /** How many messages the visitor has sent. */
    val sends: Int,
    /** How tall its turns are, padding and all. */
    val content: Int,
    /** Whether it follows: followLatest. */
    val following: Boolean,
    /** How wide its turns are: read with [content], as they are laid out. */
    val width: Int = 0,
    /** How far, in all, its lowest turn has been moved down by what changed above it. */
    val above: Int = 0,
    /** How far, in all, the thread itself has moved the scroll to keep the reader's place ([KozmosThreadEnd.moved]). */
    val moved: Int = 0
)

/**
 * What the thread knows of its reader between frames, and where each frame
 * takes it (decisions 259 and 262). Pure: the tests drive it with frames.
 *
 * - As it opens, and as following is turned back on, it goes where a send
 *   would.
 * - The reader leaves the end the moment they scroll up, by any amount: the
 *   thread's growth never moves the scroll position, so a smaller one is
 *   theirs. They rejoin it when a scroll that does not move up brings them
 *   within the slack of the bottom.
 * - A send goes to the end, or to the visitor's lowest message 16 dp below
 *   the top, whichever is higher up.
 * - Otherwise, if the extent or the window changed and the reader is at the
 *   end, it follows, as far as [kozmosThreadStop] says, or to the end once
 *   the reader has jumped there, until the next send.
 * - Never against a scroll in progress (review round 1, fix 1): a change of
 *   extent or window during one is not taken in, and is judged when the
 *   scroll ends; a send waits for it.
 */
internal class KozmosThreadFollowing {
    /** The extent last taken in: null until the thread opens. */
    var extent: Int? = null
    /** The window last taken in. */
    var window = 0
    /** Where the reader was last measured. */
    var scrolled = 0
    /** Whether the reader is at the end. */
    var atEnd = true
    /** A send waiting for a scroll in progress to end. */
    var pending = false
    private var sends = 0
    /** Whether the move last asked for was a send's, or opening's. */
    private var landing = false

    /**
     * Whether the reader is, or is being moved to, more than the slack from
     * the end: decision 261's control shows.
     */
    var away = false
        private set

    /** Whether something new has arrived below the reader since they left the end: the control's dot. */
    var news = false
        private set

    /**
     * The turns' height and width and the scroll last read, for the news:
     * null until it is measured.
     */
    private var seenContent: Int? = null
    private var seenWidth = 0
    private var seenScrolled = 0
    private var seenAbove = 0
    /** The thread's own moves already taken in, which are none of the reader's: null until its first frame. */
    private var moved: Int? = null

    /**
     * Whether the reader chose the end with decision 261's control (review
     * round 2, fix 1): decision 262's hold at the visitor's message is
     * released, and following goes to the end, until the next send.
     */
    var released = false
        private set

    /** Decision 261's control as this leaves it. */
    val jump: KozmosThreadJump get() = KozmosThreadJump(away, away && news)

    /**
     * Where [frame] takes the thread, given the top of the visitor's lowest
     * message ([sent]); null for nowhere. Decision 261's control is judged
     * where the move leaves the reader, not where they were, so it never
     * shows for the frame before a follow.
     */
    fun next(frame: KozmosThreadFrame, sent: Int?, slack: Int, top: Int): Int? {
        val by = frame.moved - (moved ?: frame.moved)
        moved = frame.moved
        scrolled += by
        seenScrolled += by
        val target = decide(frame, sent, slack, top)
        if (frame.extent != Int.MAX_VALUE) {
            away = frame.extent - (target ?: frame.scrolled) > slack
            if (!away) news = false
            seenContent = frame.content
            seenWidth = frame.width
            seenScrolled = frame.scrolled
            seenAbove = frame.above
        }
        return target
    }

    /**
     * Decision 261's control activated: the reader is at the end from now,
     * so following resumes as the scroll there ends, to the end itself until
     * the next send (review round 2, fix 1), and the dot clears.
     */
    fun jumped() {
        atEnd = true
        news = false
        released = true
    }

    /**
     * Decision 261: the turns grew, by more than any scroll down since,
     * under a reader it does not follow, at the width they had (review
     * round 2, fix 4): rewrapping taller as the thread narrows is not news,
     * nor is what moved the lowest turn down, older turns above it or an
     * earlier one growing (GAP-393).
     */
    private fun noteGrowth(frame: KozmosThreadFrame) {
        val before = seenContent ?: return
        if ((!atEnd || !frame.following) && frame.width == seenWidth &&
            frame.content - before - (frame.above - seenAbove) > maxOf(0, frame.scrolled - seenScrolled)
        ) news = true
    }

    private fun decide(frame: KozmosThreadFrame, sent: Int?, slack: Int, top: Int): Int? {
        if (frame.sends != sends) {
            sends = frame.sends
            pending = true
        }
        landing = false
        if (frame.extent == Int.MAX_VALUE) return null
        if (!frame.following) {
            noteGrowth(frame)
            // Turned on again, it opens again.
            extent = null
            pending = false
            scrolled = frame.scrolled
            return null
        }
        val opening = extent == null
        if (!opening) {
            val fromEnd = frame.extent - frame.scrolled
            // A move up that ends at the very bottom is the extent clamping
            // the scroll as the thread shrank, not the reader.
            if (frame.scrolled < scrolled && fromEnd > 0) {
                atEnd = false
            } else if (fromEnd <= slack) {
                atEnd = true
            }
        }
        noteGrowth(frame)
        scrolled = frame.scrolled
        if (frame.scrolling) return null
        if (opening || pending) {
            pending = false
            landing = true
            released = false
            extent = frame.extent
            window = frame.window
            return settle(kozmosThreadLand(frame.extent, sent, top), frame, slack)
        }
        val before = window
        val changed = frame.extent != extent || frame.window != window
        extent = frame.extent
        window = frame.window
        if (!changed || !atEnd) return null
        if (released) return settle(frame.extent, frame, slack)
        return settle(kozmosThreadStop(frame.extent, frame.scrolled, maxOf(before, frame.window), sent, top), frame, slack)
    }

    /**
     * The move last asked for was refused by a scroll the reader began first:
     * a send waits for it to end, and a follow is judged again then.
     */
    fun refused() {
        if (landing) pending = true else window = -1
    }

    /** The move, and whether it leaves the reader at the end: one that stops more than [slack] short does not. */
    private fun settle(to: Int?, frame: KozmosThreadFrame, slack: Int): Int? {
        atEnd = frame.extent - (to ?: frame.scrolled) <= slack
        return to
    }
}

/** A visitor's message, where the thread can find it (decision 262). */
internal class KozmosSentMessage {
    var coordinates: LayoutCoordinates? = null

    /** Whether the thread has judged it, as it was first placed. */
    var placed = false
}

/** A turn of the thread, as the thread finds it while it lays its turns out. */
internal class KozmosThreadTurn {
    /** Its top, for the thread to read in its own measuring, before anything is placed. */
    val top = HorizontalAlignmentLine(::minOf)
    var height = 0
}

/** Where a turn stood when the turns were last laid out, in px from the first one's top. */
internal data class KozmosThreadStood(val turn: KozmosThreadTurn, val top: Int, val height: Int)

/** This is a turn of the thread it is in ([KozmosThreadTurn]); nothing outside one. The outermost of its modifiers. */
@Composable
internal fun Modifier.kozmosThreadTurn(): Modifier {
    val thread = LocalKozmosThreadEnd.current ?: return this
    val turn = remember(thread) { KozmosThreadTurn() }
    DisposableEffect(thread, turn) {
        thread.add(turn)
        onDispose { thread.remove(turn) }
    }
    return layout { measurable, constraints ->
        val placeable = measurable.measure(constraints)
        turn.height = placeable.height
        layout(placeable.width, placeable.height, mapOf(turn.top to 0)) { placeable.place(0, 0) }
    }
}

/**
 * The turns laid out, inside the scroll and under its padding of [above]:
 * where each stands is known here, in the thread's own measuring, and the
 * scroll the reader is at is still the one they read by: the scroll clamps it
 * to the new turns after this.
 *
 * Compose keeps the lines it read last until one of them changes, and a turn
 * that only moved changes none: the second modifier's own line, new each
 * time, has them read again.
 */
private fun Modifier.kozmosThreadTurnsLaid(end: KozmosThreadEnd, scroll: ScrollState, above: Dp): Modifier = layout { measurable, constraints ->
    val turns = measurable.measure(constraints)
    end.laid(Snapshot.withoutReadObservation { scroll.value }, above.roundToPx()) { turns[it.top] }
    layout(turns.width, turns.height) { turns.place(0, 0) }
}.layout { measurable, constraints ->
    val turns = measurable.measure(constraints)
    layout(turns.width, turns.height, mapOf(KozmosThreadLaid to ++end.times)) { turns.place(0, 0) }
}

private val KozmosThreadLaid = HorizontalAlignmentLine(::maxOf)

/**
 * Round the scroll: once it knows the new turns' extent, and before it places
 * them, it goes where what the reader reads went, so no frame is drawn with
 * it elsewhere (GAP-393). Under a scroll in progress too, which it leaves
 * running: a fling goes on, and a jump to the end is as far from it as it was.
 */
private fun Modifier.kozmosThreadPlace(end: KozmosThreadEnd, scroll: ScrollState): Modifier = layout { measurable, constraints ->
    val thread = measurable.measure(constraints)
    Snapshot.withoutReadObservation { end.keep(scroll) }
    layout(thread.width, thread.height) { thread.place(0, 0) }
}

/**
 * What a thread tells its turns, and what they tell it: a [KozmosUserMessage]
 * says it is there as it is composed and as it leaves, and says where it is
 * as it is first placed, when the thread judges whether it was sent (decision
 * 259, answered by the owner 17 Dec 2026; review round 1, fix 5): placed at
 * or below where the turns ended before, it was; inserted above them (older
 * history), or composed anew where one was (its key changed), it was not.
 * Following holds the visitor's lowest message in view (decision 262).
 * Nothing while the thread does not follow.
 */
@Stable
internal class KozmosThreadEnd {
    var follows = true

    /** The turns' coordinates, which scroll. */
    var content: LayoutCoordinates? = null

    /** The turns' height, in px: the thread hears it change. */
    var height by mutableIntStateOf(0)

    /** The turns' width, in px, set with [height]: a rewrap is no news. */
    var width by mutableIntStateOf(0)

    /** How many messages the visitor has sent: the thread hears each. */
    var sends by mutableIntStateOf(0)
        private set

    /**
     * Where the turns ended when the thread last read them, less the bottom
     * padding, in px: a message placed at or below it was sent. Null until
     * the thread is measured, and while it does not follow.
     */
    var line: Int? = null

    private val messages = mutableListOf<KozmosSentMessage>()

    private val turns = mutableListOf<KozmosThreadTurn>()

    /** How many times the turns have been laid out. */
    var times = 0

    /** Where the turns stood when they were last laid out, from the top. */
    private var stood = emptyList<KozmosThreadStood>()

    /** Where the reader is to go for their turn to stay where it was, and where they were: null for nowhere. */
    private var place: Pair<Int, Int>? = null

    /** How far, in all, the lowest turn has been moved by what changed above it: none of it is news. */
    var above by mutableIntStateOf(0)
        private set

    /** How far, in all, [keep] has moved the scroll: none of it is the reader's doing. */
    var moved by mutableIntStateOf(0)
        private set

    fun add(turn: KozmosThreadTurn) {
        turns += turn
    }

    fun remove(turn: KozmosThreadTurn) {
        turns -= turn
    }

    /**
     * The turns are laid out anew, each at [topOf] and all under [padding],
     * for a reader who had scrolled [scrolled]. The first turn they had in view that is still
     * there is what they read, and the scroll goes with it. The lowest one
     * still there says how far what is below it was moved: that is no news,
     * and a message in older turns that reach past where the thread ended is
     * no send ([line]).
     */
    fun laid(scrolled: Int, padding: Int, topOf: (KozmosThreadTurn) -> Int) {
        val now = turns.map { KozmosThreadStood(it, topOf(it), it.height) }
            .filter { it.top != AlignmentLine.Unspecified }
            .sortedBy { it.top }
        val tops = now.associate { it.turn to it.top }
        fun KozmosThreadStood.movedBy() = tops.getValue(turn) - top
        val read = stood.firstOrNull { padding + it.top + it.height > scrolled && it.turn in tops }?.movedBy() ?: 0
        val lowest = stood.lastOrNull { it.turn in tops }?.movedBy() ?: 0
        stood = now
        if (lowest != 0) {
            above += lowest
            line = line?.plus(lowest)
        }
        place = (scrolled to scrolled + read).takeIf { follows && read != 0 }
    }

    /** Takes [scroll] to where [laid] said the reader's turn went, as far as it can. */
    fun keep(scroll: ScrollState) {
        val (from, to) = place ?: return
        place = null
        scroll.dispatchRawDelta((to - scroll.value).toFloat())
        moved += scroll.value - from
    }

    fun add(message: KozmosSentMessage) {
        messages += message
    }

    fun remove(message: KozmosSentMessage) {
        messages -= message
    }

    /** A visitor's message, placed for the first time. */
    fun placed(message: KozmosSentMessage) {
        if (!follows) return
        val line = line ?: return
        val top = topOf(message) ?: return
        if (top >= line) sends++
    }

    /**
     * The top of the visitor's lowest message in the turns, in px: the last
     * in the thread's order, not the last composed; null for none.
     */
    fun lowestTop(): Int? = messages.mapNotNull { topOf(it) }.maxOrNull()

    private fun topOf(message: KozmosSentMessage): Int? {
        val turns = content?.takeIf { it.isAttached } ?: return null
        val placed = message.coordinates?.takeIf { it.isAttached } ?: return null
        return turns.localPositionOf(placed, Offset.Zero).y.toInt()
    }
}

/** The thread a turn is in, for a visitor's message to bring to its end. */
internal val LocalKozmosThreadEnd = staticCompositionLocalOf<KozmosThreadEnd?> { null }

@Preview(name = "Jump to latest")
@Composable
private fun KozmosThreadJumpControlPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(24.dp)) {
        KozmosThreadJumpControl(label = "Jump to latest", news = "New messages below", onClick = {})
    }
}

@Preview(name = "A conversation")
@Composable
private fun KozmosAIMessageListPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).height(420.dp)) {
        KozmosAIMessageList {
            KozmosUserMessage("Where's the nearest pharmacy?")
            KozmosAIMessage("Boots, on Level 1, about 2 minutes' walk.")
            KozmosUserMessage("Is it open now?")
            KozmosAIMessage(activity = "Looking through this building", status = KozmosAIMessageStatus.Streaming)
        }
    }
}
