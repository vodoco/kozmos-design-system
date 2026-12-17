package com.kozmos.components.aimessagelist

import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Decision 259's rule as Compose reads it, from the scroll's extent: the
 * thread follows a change of extent only if the reader, where they are now,
 * was within the slack of the extent as it was. Growth and the window
 * shrinking both raise the extent and never move the reader.
 */
class KozmosThreadFollowsTest {
    /** 16 dp at a density of 2.75, Paparazzi's Pixel 5. */
    private val slack = 44

    @Test fun theSlackIsTheThreadsOwnBottomPadding() {
        assertEquals(16.dp, KozmosThreadEndSlack)
    }

    @Test fun itFollowsOnlyFromTheEndJudgedBeforeTheChange() {
        assertTrue("as it is first measured", kozmosThreadFollows(null, 0, slack))
        // Whatever the extent grew to: a reader at 1600 was at the end of
        // 1600, however far the new end is from them.
        assertTrue("at the end", kozmosThreadFollows(1600, 1600, slack))
        assertTrue("16 dp short", kozmosThreadFollows(1600, 1556, slack))
        assertFalse("just over 16 dp short", kozmosThreadFollows(1600, 1555, slack))
        assertFalse("scrolled up", kozmosThreadFollows(1600, 300, slack))
    }
    /**
     * Decision 262: following stops where it would move the visitor's latest
     * message from in view to above the top, less 16 dp. A thread whose end
     * is at 1600 px, in a 1100 px window; [slack] px is 16 dp.
     */
    @Test fun itStopsWhereTheVisitorsLatestMessageWouldGoAboveTheTop() {
        assertEquals(16.dp, KozmosThreadSentTop)
        assertEquals("no message", 1600, kozmosThreadStop(1600, 0, 1100, null, slack))
        assertEquals("a long reply: the message 44 below the top", 856, kozmosThreadStop(1600, 0, 1100, 900, slack))
        assertEquals("a short reply: the end leaves it 56 down", 1600, kozmosThreadStop(1600, 1500, 1100, 1656, slack))
        assertEquals("16 dp down already: never further", null, kozmosThreadStop(1600, 500, 1100, 544, slack))
        assertEquals("nearer the top: never up", null, kozmosThreadStop(1600, 500, 1100, 510, slack))
        assertEquals("above the top: decision 259 alone", 1600, kozmosThreadStop(1600, 500, 1100, 400, slack))
        assertEquals("below the window: decision 259 alone", 1600, kozmosThreadStop(1600, 100, 1100, 1200, slack))
    }
}
