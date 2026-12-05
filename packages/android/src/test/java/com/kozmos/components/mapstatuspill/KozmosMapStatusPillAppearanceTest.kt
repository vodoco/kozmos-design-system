package com.kozmos.components.mapstatuspill

import com.kozmos.components.mapstatuspill.KozmosMapStatusPillAppearance.Ink
import com.kozmos.components.mapstatuspill.KozmosMapStatusPillAppearance.Mark
import com.kozmos.components.mapstatuspill.KozmosMapStatusPillAppearance.Surface
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * What each tone of the map's status pill resolves to (decision 39), before
 * anything is drawn: the board's marks and inks, as React's owned rules and
 * SwiftUI's `KozmosMapStatusPillAppearance` resolve them.
 */
class KozmosMapStatusPillAppearanceTest {
    @Test
    fun eachToneResolvesToTheBoardsMarkAndInk() {
        assertEquals(
            KozmosMapStatusPillAppearance(Surface.Page, Ink.Ink, Ink.Ink, Mark.None),
            KozmosMapStatusPillAppearance.of(KozmosMapStatusPillTone.Neutral)
        )
        assertEquals(
            KozmosMapStatusPillAppearance(Surface.Page, Ink.Ink, Ink.Themed, Mark.Spinner),
            KozmosMapStatusPillAppearance.of(KozmosMapStatusPillTone.Progress)
        )
        assertEquals(
            KozmosMapStatusPillAppearance(Surface.Page, Ink.Success, Ink.Success, Mark.Check),
            KozmosMapStatusPillAppearance.of(KozmosMapStatusPillTone.Success)
        )
        assertEquals(
            KozmosMapStatusPillAppearance(Surface.Page, Ink.Ink, Ink.Danger, Mark.Triangle),
            KozmosMapStatusPillAppearance.of(KozmosMapStatusPillTone.Danger)
        )
        assertEquals(
            KozmosMapStatusPillAppearance(Surface.Warning, Ink.OnWarning, Ink.OnWarning, Mark.TurnBack),
            KozmosMapStatusPillAppearance.of(KozmosMapStatusPillTone.Warning)
        )
        assertEquals(
            KozmosMapStatusPillAppearance(Surface.Informative, Ink.OnInformative, Ink.OnInformative, Mark.InfoCircle),
            KozmosMapStatusPillAppearance.of(KozmosMapStatusPillTone.Info)
        )
    }

    /**
     * GAP-338: Turn Back draws its own direction glyph, `turn-back`, not the
     * danger tone's triangle, and a route notice Notice's info circle.
     */
    @Test
    fun turnBackDrawsTheTurnBackGlyphAndARouteNoticeTheInfoCircle() {
        assertEquals(Mark.TurnBack, KozmosMapStatusPillAppearance.of(KozmosMapStatusPillTone.Warning).ownMark)
        assertNotEquals(
            KozmosMapStatusPillAppearance.of(KozmosMapStatusPillTone.Danger).ownMark,
            KozmosMapStatusPillAppearance.of(KozmosMapStatusPillTone.Warning).ownMark
        )
        assertEquals(Mark.InfoCircle, KozmosMapStatusPillAppearance.of(KozmosMapStatusPillTone.Info).ownMark)
    }

    /**
     * GAP-338: the words are 12 on 15, the mark 20 square, three lines at
     * most; and the most a status should say is 60 characters, React's
     * `MAP_STATUS_PILL_MAX_CHARACTERS`, past which a debuggable app warns.
     */
    @Test
    fun theWordsAre12On15BesideA20MarkAndASixtyCharacterCap() {
        assertEquals(12.sp, MapStatusPillFontSize)
        assertEquals(15.sp, MapStatusPillLineHeight)
        assertEquals(20.dp, MapStatusPillMarkSize)
        assertEquals(3, MapStatusPillMaxLines)
        assertEquals(60, MapStatusPillMaxCharacters)
        val sixty = "Phone Pod 2.14 might be unavailable now. You can keep going."
        assertEquals(60, sixty.length)
        assertNull(mapStatusPillLengthWarning(sixty))
        val long = "The availability of Phone Pod 2.14 can no longer be confirmed. You can keep going."
        val warning = mapStatusPillLengthWarning(long)
        assertNotNull("no warning past 60 characters", warning)
        assertTrue("the warning says $warning", warning!!.contains("${long.length} characters"))
    }

    /** A neutral pill has no mark to reserve room for; every other tone has its own. */
    @Test
    fun onlyTheNeutralToneHasNoMarkOfItsOwn() {
        assertNull(toneIcon(KozmosMapStatusPillTone.Neutral))
        for (tone in KozmosMapStatusPillTone.entries - KozmosMapStatusPillTone.Neutral) {
            assertNotNull("$tone has no mark of its own", toneIcon(tone))
        }
    }
}
