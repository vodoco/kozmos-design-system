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
}
