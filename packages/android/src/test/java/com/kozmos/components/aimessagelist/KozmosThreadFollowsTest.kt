package com.kozmos.components.aimessagelist

import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Decisions 259, 261 and 262 as Compose reads them, frame by frame, in px: a
 * thread whose end is at 1600 in an 1100 window, 990 wide, at a density of
 * 2.75 (Paparazzi's Pixel 5), where 16 dp is 44 px. The visitor's messages'
 * tops are given in the turns, as the thread reads them.
 *
 * Not run by the authors of review rounds 1 and 2 (no Gradle there): the
 * values are derived by hand and the lead runs them in the Linux container.
 */
class KozmosThreadFollowsTest {
    private val slack = 44
    private val top = 44

    private fun frame(
        scrolled: Int,
        extent: Int = 1600,
        window: Int = 1100,
        scrolling: Boolean = false,
        sends: Int = 0,
        following: Boolean = true,
        width: Int = 990,
        above: Int = 0,
        moved: Int = 0
    ) = KozmosThreadFrame(
        extent, scrolled, window, scrolling, sends, content = extent + window, following = following, width = width,
        above = above, moved = moved
    )

    private fun KozmosThreadFollowing.next(frame: KozmosThreadFrame, sent: Int? = null) = next(frame, sent, slack, top)

    /** A thread of the assistant's turns, opened and gone to its end. */
    private fun opened() = KozmosThreadFollowing().apply {
        assertEquals("as it opens", 1600, next(frame(0)))
        assertNull("it went there", next(frame(1600)))
    }

    @Test fun theSlackIsTheThreadsOwnBottomPadding() {
        assertEquals(16.dp, KozmosThreadEndSlack)
    }

    /** It follows only while the reader is at the end, within 44 px; a reader who scrolled up keeps their place. */
    @Test fun itFollowsOnlyFromTheEnd() {
        val thread = opened()
        assertEquals("at the end, a turn", 1700, thread.next(frame(1600, extent = 1700)))
        assertNull(thread.next(frame(1700, extent = 1700)))
        // 1100 more at once: after it the reader is 1100 from the end; they
        // were at it, and that is what counts.
        assertEquals("at the end, 1100 at once", 2800, thread.next(frame(1700, extent = 2800)))
        assertNull(thread.next(frame(2800, extent = 2800)))
        assertNull("scrolled up", thread.next(frame(300, extent = 2800)))
        assertNull("scrolled up, it grew", thread.next(frame(300, extent = 2900)))
        assertNull("down to 45 short", thread.next(frame(2855, extent = 2900)))
        assertNull("45 short is not the end", thread.next(frame(2855, extent = 3000)))
        assertNull("down to 44 short", thread.next(frame(2956, extent = 3000)))
        assertEquals("44 short is the end", 3100, thread.next(frame(2956, extent = 3100)))
        // The end clamping the scroll as the thread shrinks is not a move up.
        assertNull(thread.next(frame(3100, extent = 3100)))
        assertEquals("it shrank at the end", 3000, thread.next(frame(3000, extent = 3000)))
    }

    /** Review round 1, fix 2: any move up leaves the end; a scroll down to within 44 px rejoins it. */
    @Test fun anyMoveUpLeavesTheEnd() {
        val thread = opened()
        assertNull("5 up", thread.next(frame(1595)))
        assertFalse(thread.atEnd)
        assertNull("then 50 more", thread.next(frame(1595, extent = 1650)))
        assertNull("back down, 30 from the end", thread.next(frame(1620, extent = 1650)))
        assertTrue(thread.atEnd)
        assertEquals("followed again", 1700, thread.next(frame(1620, extent = 1700)))
        assertNull(thread.next(frame(1700, extent = 1700)))
        // A move up seen in the same frame as the growth.
        assertNull("5 up as it grew", thread.next(frame(1695, extent = 1750)))
    }

    /**
     * Round 6: Compose reads its scroll in whole px, so the least a slow
     * drag moves the thread is 1 px a frame, which is a move up from the
     * frame before: it leaves the end at once, the thread's growth keeps the
     * reader's place, and the control shows away from the end. SwiftUI and
     * React, which read fractions, judge a move up from a mark instead.
     */
    @Test fun aSlowDragLeavesTheEnd() {
        val thread = opened()
        assertNull("1 up", thread.next(frame(1599, scrolling = true)))
        assertFalse("a drag of 1 px has left the end", thread.atEnd)
        for (scrolled in 1598 downTo 1500) assertNull(thread.next(frame(scrolled, scrolling = true)))
        assertNull("the drag ended", thread.next(frame(1500)))
        assertEquals("100 from the end", KozmosThreadJump(shown = true), thread.jump)
        assertNull("the reader keeps their place", thread.next(frame(1500, extent = 1700)))
        assertEquals("something new below", KozmosThreadJump(shown = true, news = true), thread.jump)
    }

    /**
     * Review round 1, fix 1: a change of extent during a scroll in progress
     * is taken in as the scroll ends, not swallowed; a send waits for it.
     */
    @Test fun aScrollInProgressDefersFollowingUntilItEnds() {
        var thread = opened()
        assertNull("grown during a scroll", thread.next(frame(1600, extent = 1700, scrolling = true)))
        assertEquals("followed as it ends", 1700, thread.next(frame(1600, extent = 1700)))

        thread = opened()
        assertNull(thread.next(frame(300)))
        // The visitor's message at 2700, the end of the turns before, during a drag.
        assertNull("a send during a drag", thread.next(frame(300, extent = 1800, scrolling = true, sends = 1), sent = 2700))
        assertEquals("it lands as the drag ends", 1800, thread.next(frame(300, extent = 1800, sends = 1), sent = 2700))

        // A move refused by a scroll the reader began first is judged again as it ends.
        thread = opened()
        assertEquals(1700, thread.next(frame(1600, extent = 1700)))
        thread.refused()
        assertNull(thread.next(frame(1600, extent = 1700, scrolling = true)))
        assertEquals("judged again", 1700, thread.next(frame(1600, extent = 1700)))
        thread = opened()
        assertNull(thread.next(frame(300)))
        assertEquals(1800, thread.next(frame(300, extent = 1800, sends = 1), sent = 2700))
        thread.refused()
        assertNull(thread.next(frame(300, extent = 1800, scrolling = true, sends = 1), sent = 2700))
        assertEquals("the send, again", 1800, thread.next(frame(300, extent = 1800, sends = 1), sent = 2700))
    }

    /** Its window shrinking at the end keeps the reader at the end; scrolled up, it leaves them. */
    @Test fun theWindowShrinkingAtTheEndStaysAtTheEnd() {
        val thread = opened()
        assertEquals("at the end", 1900, thread.next(frame(1600, extent = 1900, window = 800)))
        assertNull(thread.next(frame(1900, extent = 1900, window = 800)))
        assertNull("scrolled up", thread.next(frame(100, extent = 1900, window = 800)))
        assertNull("scrolled up, it shrank", thread.next(frame(100, extent = 2000, window = 700)))
    }

    /** Review round 1, fix 4: a window shrinking under a question in view holds it 44 px below the top. */
    @Test fun aWindowShrinkingUnderAQuestionInViewHoldsItAtTheTop() {
        val thread = opened()
        // The question at 2200, 600 below the top of the view.
        assertNull("already there", thread.next(frame(1600), sent = 2200))
        assertEquals("held", 2156, thread.next(frame(1600, extent = 2400, window = 300), sent = 2200))
        assertFalse("held short of the end", thread.atEnd)
        assertEquals("in view as it was", 2156, kozmosThreadStop(2400, 1600, 1100, 2200, top))
        assertEquals("judged in the new window alone", 2400, kozmosThreadStop(2400, 1600, 300, 2200, top))
    }

    /** Followed off, it never scrolls; turned back on, it opens again. */
    @Test fun withFollowLatestOffItNeverScrolls() {
        val thread = KozmosThreadFollowing()
        assertNull(thread.next(frame(0, following = false)))
        assertNull(thread.next(frame(0, extent = 2000, following = false)))
        assertNull(thread.next(frame(0, extent = 2000, sends = 1, following = false), sent = 2700))
        assertEquals("turned on, it opens", 2000, thread.next(frame(0, extent = 2000, sends = 1)))
    }

    /**
     * Decision 262: following stops where it would move the visitor's lowest
     * message from in view to above the top, less 16 dp.
     */
    @Test fun itStopsWhereTheVisitorsLatestMessageWouldGoAboveTheTop() {
        assertEquals(16.dp, KozmosThreadSentTop)
        assertEquals("no message", 1600, kozmosThreadStop(1600, 0, 1100, null, top))
        assertEquals("a long reply: the message 44 below the top", 856, kozmosThreadStop(1600, 0, 1100, 900, top))
        assertEquals("a short reply: the end leaves it 56 down", 1600, kozmosThreadStop(1600, 1500, 1100, 1656, top))
        assertEquals("16 dp down already: never further", null, kozmosThreadStop(1600, 500, 1100, 544, top))
        assertEquals("nearer the top: never up", null, kozmosThreadStop(1600, 500, 1100, 510, top))
        assertEquals("above the top: decision 259 alone", 1600, kozmosThreadStop(1600, 500, 1100, 400, top))
        assertEquals("below the window: decision 259 alone", 1600, kozmosThreadStop(1600, 100, 1100, 1200, top))
    }

    /** Review round 1, fix 3: a send goes to the end, or to its message 44 px below the top, whichever is higher up. */
    @Test fun aSendGoesToTheEndOrToItsMessageSixteenBelowTheTop() {
        var thread = opened()
        // The message at 2700, where the turns ended.
        assertEquals("a short one", 1800, thread.next(frame(1600, extent = 1800, sends = 1), sent = 2700))
        thread = opened()
        assertEquals("with its whole answer", 2656, thread.next(frame(1600, extent = 3600, sends = 1), sent = 2700))
        assertFalse(thread.atEnd)
        assertNull("it went there", thread.next(frame(2656, extent = 3600, sends = 1), sent = 2700))
        assertNull("the reply grows below", thread.next(frame(2656, extent = 3800, sends = 1), sent = 2700))
        thread = opened()
        assertNull(thread.next(frame(300)))
        assertEquals("taller than the window", 2656, thread.next(frame(300, extent = 3000, sends = 1), sent = 2700))
        assertEquals("a message at the very top lands at 0", 0, kozmosThreadLand(1600, 30, top))
        assertEquals("no message: the end", 1600, kozmosThreadLand(1600, null, top))
    }

    /** Review round 1, fix 3: it opens where a send would take it. */
    @Test fun itOpensWhereASendWouldTakeIt() {
        assertEquals("a long reply after it", 756, KozmosThreadFollowing().next(frame(0), sent = 800))
        assertEquals("a short one", 1600, KozmosThreadFollowing().next(frame(0), sent = 2000))
        assertNull("not during a scroll", KozmosThreadFollowing().next(frame(0, scrolling = true), sent = 800))
    }

    // Decision 261: the jump control, as the frames leave it.

    /** It shows while the reader is more than 44 px from the end, and hides within it. */
    @Test fun theJumpShowsAwayFromTheEndAndHidesAtIt() {
        val thread = opened()
        assertEquals("at the end", KozmosThreadJump(), thread.jump)
        assertNull(thread.next(frame(1556)))
        assertFalse("44 from the end", thread.jump.shown)
        assertNull(thread.next(frame(1555)))
        assertTrue("45 from the end", thread.jump.shown)
        assertNull(thread.next(frame(300)))
        assertEquals("scrolled up", KozmosThreadJump(shown = true, news = false), thread.jump)
        assertNull(thread.next(frame(1600)))
        assertEquals("back at the end", KozmosThreadJump(), thread.jump)
    }

    /** Its dot comes only once the thread grows below the reader; its window changing is not news, and the end clears it. */
    @Test fun theJumpCarriesNewsOnlyOnceTheThreadGrowsBelow() {
        val thread = opened()
        assertNull(thread.next(frame(300)))
        assertFalse("scrolled up, nothing new", thread.jump.news)
        assertNull(thread.next(frame(300, extent = 1700, window = 1000)))
        assertFalse("its window shrank", thread.jump.news)
        assertNull(thread.next(frame(300, extent = 1800, window = 1000)))
        assertEquals("a turn below", KozmosThreadJump(shown = true, news = true), thread.jump)
        assertNull(thread.next(frame(1800, extent = 1800, window = 1000)))
        assertEquals("the end", KozmosThreadJump(), thread.jump)
        assertNull(thread.next(frame(300, extent = 1800, window = 1000)))
        assertEquals("the end cleared it", KozmosThreadJump(shown = true, news = false), thread.jump)
    }

    /** Following, the frame before the follow lands leaves the reader 400 from the end: the control never shows for it. */
    @Test fun theJumpNeverShowsWhileTheThreadFollows() {
        val thread = opened()
        assertEquals(2000, thread.next(frame(1600, extent = 2000)))
        assertEquals("the frame before the follow lands", KozmosThreadJump(), thread.jump)
    }

    /** Where decision 262 stops following at the visitor's question, it shows; the reply growing below brings its dot. */
    @Test fun theJumpShowsWhereFollowingStopsAtAQuestion() {
        val thread = opened()
        assertEquals("the send", 1956, thread.next(frame(1600, extent = 2600, sends = 1), sent = 2000))
        assertEquals("the question held at the top", KozmosThreadJump(shown = true, news = false), thread.jump)
        assertNull(thread.next(frame(1956, extent = 2600, sends = 1), sent = 2000))
        assertNull(thread.next(frame(1956, extent = 2700, sends = 1), sent = 2000))
        assertEquals("the reply grew below", KozmosThreadJump(shown = true, news = true), thread.jump)
    }

    /** Activated, the reader is at the end from then: the dot clears, and the thread follows again as the scroll there ends. */
    @Test fun jumpingResumesFollowing() {
        val thread = opened()
        assertNull(thread.next(frame(300)))
        assertNull(thread.next(frame(300, extent = 1700)))
        assertTrue(thread.jump.news)
        thread.jumped()
        assertFalse("the dot clears", thread.jump.news)
        assertNull("on its way, as the thread grows", thread.next(frame(900, extent = 1800, scrolling = true)))
        assertEquals("following again as it ends", 1800, thread.next(frame(1700, extent = 1800)))
        assertEquals(KozmosThreadJump(), thread.jump)
    }

    /**
     * Review round 2, fix 1: activating the control is the reader choosing
     * the end. Decision 262's hold at the visitor's question in view is
     * released, so the jump lands at the end as the reply grows on its way,
     * and following goes to the end until the next send, which holds again.
     */
    @Test fun jumpingReleasesTheHoldAtTheQuestionUntilTheNextSend() {
        val thread = opened()
        // The question at 2000 in the turns, a short reply after it: the end, 1950, leaves it 50 below the top.
        assertEquals("the send", 1950, thread.next(frame(1600, extent = 1950, sends = 1), sent = 2000))
        assertNull(thread.next(frame(1950, extent = 1950, sends = 1), sent = 2000))
        assertNull("scrolled up", thread.next(frame(1700, extent = 1950, sends = 1), sent = 2000))
        assertTrue(thread.jump.shown)
        thread.jumped()
        assertTrue(thread.released)
        assertNull("on its way as the reply grows", thread.next(frame(1800, extent = 2050, scrolling = true, sends = 1), sent = 2000))
        // Arrived where it was aimed, the question 50 below the top: decision 262 would hold it at 44 (1956).
        assertEquals("on to the end", 2050, thread.next(frame(1950, extent = 2050, sends = 1), sent = 2000))
        assertNull(thread.next(frame(2050, extent = 2050, sends = 1), sent = 2000))
        assertEquals("landed", KozmosThreadJump(), thread.jump)
        // The next send: the hold is back.
        assertEquals("the next send", 2600, thread.next(frame(2050, extent = 2600, sends = 2), sent = 2700))
        assertFalse(thread.released)
        assertNull(thread.next(frame(2600, extent = 2600, sends = 2), sent = 2700))
        assertEquals("held again", 2656, thread.next(frame(2600, extent = 3000, sends = 2), sent = 2700))
    }

    /**
     * Review round 2, fix 4: the turns rewrapping taller as the thread
     * narrows, or shorter as it widens, are not news; a turn below at the
     * width they had is.
     */
    @Test fun aRewrapAsTheThreadNarrowsIsNoNews() {
        val thread = opened()
        assertNull(thread.next(frame(300)))
        assertNull("narrower, its turns rewrapped taller", thread.next(frame(300, extent = 1900, width = 800)))
        assertEquals("no news", KozmosThreadJump(shown = true, news = false), thread.jump)
        assertNull("wider again", thread.next(frame(300, extent = 1600)))
        assertFalse(thread.jump.news)
        assertNull("a turn below, at the same width", thread.next(frame(300, extent = 1700)))
        assertEquals(KozmosThreadJump(shown = true, news = true), thread.jump)
    }

    /**
     * GAP-393: what changed above moved the scroll with it, down as older
     * turns came and up as they went. Neither is the reader's doing, who
     * stays at the end or away from it, and neither is news.
     */
    @Test fun theThreadsOwnMovesAreNotTheReaders() {
        val atEnd = opened()
        assertEquals("older turns, at the end", 2500, atEnd.next(frame(2500, extent = 2500, above = 900, moved = 900)))
        assertEquals("they went, and a turn came below", 1700, atEnd.next(frame(1600, extent = 1700, above = 0, moved = 0)))
        assertEquals(KozmosThreadJump(), atEnd.jump)

        val away = opened()
        assertNull(away.next(frame(300)))
        assertNull(away.next(frame(1200, extent = 2500, above = 900, moved = 900)))
        assertEquals("older turns", KozmosThreadJump(shown = true, news = false), away.jump)
        assertNull(away.next(frame(300, extent = 1600)))
        assertNull("still away", away.next(frame(300, extent = 1700)))
        assertEquals("a turn below", KozmosThreadJump(shown = true, news = true), away.jump)
    }

    /** With followLatest off it shows all the same: at the top as it opens, and as the thread's growth leaves a reader at the end. */
    @Test fun theJumpWorksWithFollowLatestOff() {
        val thread = KozmosThreadFollowing()
        assertNull(thread.next(frame(0, following = false)))
        assertEquals("it opens at the top", KozmosThreadJump(shown = true, news = false), thread.jump)
        assertNull(thread.next(frame(0, extent = 1700, following = false)))
        assertEquals(KozmosThreadJump(shown = true, news = true), thread.jump)
        thread.jumped()
        assertNull(thread.next(frame(1700, extent = 1700, following = false)))
        assertEquals("at the end", KozmosThreadJump(), thread.jump)
        assertNull("never follows", thread.next(frame(1700, extent = 1800, following = false)))
        assertEquals("left by the thread's growth", KozmosThreadJump(shown = true, news = true), thread.jump)
    }
}
