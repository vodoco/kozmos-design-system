package com.kozmos.components.adaptivemapshell

import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpRect
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** Which screen a shell is on and how its sheet stands there, without a shell (decisions 336 and 337). */
class KozmosMapScreensTest {
    private val phone = KozmosMapScreen.Phone
    private val tablet = KozmosMapScreen.Tablet

    private fun box(width: Int, height: Int) = DpRect(0.dp, 0.dp, width.dp, height.dp)

    @Test fun aShellUnder600WideIsAPhoneAndSoIsAShortOneUnder1024() {
        for ((size, screen) in listOf(
            (599 to 900) to phone, (600 to 900) to tablet, (600 to 479) to phone, (600 to 480) to tablet,
            (1023 to 479) to phone, (1024 to 479) to tablet, (3000 to 2000) to tablet, (0 to 0) to phone
        )) assertEquals("$size", screen, kozmosMapScreen(size.first.dp, size.second.dp))
    }

    /** A map narrower than its shell, by a strip or a hinge, gives a sheet all of its width under 560. */
    @Test fun aNarrowMapGivesItsSheetAllOfItsWidth() {
        for (screen in KozmosMapScreen.values()) assertEquals("$screen", KozmosSheetStand.Edge, kozmosSheetStand(screen, 400.dp, 559.dp))
        assertEquals(KozmosSheetStand.Column, kozmosSheetStand(phone, 400.dp, 560.dp))
        assertEquals(KozmosSheetStand.Centre, kozmosSheetStand(tablet, 400.dp, 560.dp))
        assertEquals("upright", KozmosSheetStand.Edge, kozmosSheetStand(phone, 900.dp, 599.dp))
    }

    /** 48 in, or clear of a wider safe area at that side; the other side's says nothing. */
    @Test fun aColumnStandsClearOfAWiderSafeArea() {
        fun left(onRight: Boolean, safeLeft: Dp, safeRight: Dp) =
            kozmosSheetAcross(KozmosSheetStand.Column, 844.dp, onRight, safeLeft, safeRight).also { assertEquals(353.dp, it.width) }.left
        assertEquals(48.dp, left(false, 0.dp, 0.dp))
        assertEquals(48.dp, left(false, 47.dp, 62.dp))
        assertEquals(62.dp, left(false, 62.dp, 0.dp))
        assertEquals(844.dp - 48.dp - 353.dp, left(true, 62.dp, 47.dp))
        assertEquals(844.dp - 62.dp - 353.dp, left(true, 0.dp, 62.dp))
    }

    @Test fun theCornersStandBesideASheetTheWidestOfThemFitsBeside() {
        val sheet = kozmosSheetAcross(KozmosSheetStand.Centre, 744.dp, onRight = false)
        assertEquals(171.dp, sheet.left)
        assertTrue(sheet.leavesRoomFor(139.dp, 0.dp, 744.dp))
        assertFalse(sheet.leavesRoomFor(140.dp, 0.dp, 744.dp))
        assertFalse("a safe area at one side", sheet.leavesRoomFor(139.dp, 0.dp, 743.dp))
    }

    /** Beside the map only where it is asked for; and a tablet's map with no panel, which says it has no sheet over its foot. */
    @Test fun aPanelIsASheetUnlessItIsAskedForBesideTheMap() {
        val auto = KozmosMapPanelPresentation.Auto
        for ((width, height) in listOf(390 to 844, 844 to 390, 834 to 1194, 1194 to 834, 1376 to 1032)) {
            val screen = kozmosMapScreen(width.dp, height.dp)
            assertFalse("$width by $height", auto.beside(screen, box(width, height), hasPanel = true))
            assertTrue("$width by $height, asked for", KozmosMapPanelPresentation.Side.beside(screen, box(width, height), hasPanel = true))
            assertFalse("$width by $height, a sheet asked for", KozmosMapPanelPresentation.Bottom.beside(screen, box(width, height), hasPanel = false))
            assertEquals("$width by $height, none", screen == tablet, auto.beside(screen, box(width, height), hasPanel = false))
        }
        assertFalse("a map too narrow for one", auto.beside(tablet, box(719, 900), hasPanel = false))
    }

    /** An app that makes the value itself says nothing of the screen, and it is what the map's box would be. */
    @Test fun aLayoutMadeWithoutAScreenReadsItFromItsMap() {
        val how = KozmosAdaptiveMapLayout.Presentation.Bottom
        assertEquals(phone, KozmosAdaptiveMapLayout(box(390, 844), null, how).screen)
        assertEquals(tablet, KozmosAdaptiveMapLayout(box(834, 1194), null, how).screen)
        assertEquals(tablet, KozmosAdaptiveMapLayout(box(390, 844), null, how, tablet).screen)
    }

    // A sheet no taller than what it holds

    private val offered = listOf(KozmosMapPanelDetent.Content, KozmosMapPanelDetent.Collapsed)
    private fun measures(content: Int, hugs: Boolean = true) = KozmosPanelMeasures(contentHeight = content.dp, hugs = hugs)

    @Test fun aSheetThatHugsIsNeverTallerThanWhatItHolds() {
        // A fifth of 1194 is 239.
        assertEquals(150.dp, KozmosMapPanelDetent.Collapsed.height(1194.dp, measures(150)))
        assertEquals(150.dp, KozmosMapPanelDetent.Content.height(1194.dp, measures(150)))
        assertEquals("put away", 238.8f, KozmosMapPanelDetent.Collapsed.height(1194.dp, measures(600)).value, 0.1f)
        assertEquals(600.dp, KozmosMapPanelDetent.Content.height(1194.dp, measures(600)))
        assertEquals("one that does not", 238.8f, KozmosMapPanelDetent.Content.height(1194.dp, measures(150, hugs = false)).value, 0.1f)
        assertEquals("nothing measured yet", 238.8f, KozmosMapPanelDetent.Collapsed.height(1194.dp, measures(0)).value, 0.1f)
    }

    /** Of two as tall it is the content's own, whichever is offered first. */
    @Test fun ofTwoAsTallItIsTheContentsOwn() {
        for (order in listOf(offered, offered.reversed())) {
            assertEquals(listOf(KozmosMapPanelDetent.Content), orderPanelDetents(order, 1194.dp, measures(150)))
            assertEquals(listOf(KozmosMapPanelDetent.Collapsed, KozmosMapPanelDetent.Content), orderPanelDetents(order, 1194.dp, measures(600)))
        }
    }

    /**
     * A tablet's fifth is 238.8 and what it holds may be read at 239: told
     * apart by fractions the put away height stayed, and stretched it for good.
     */
    @Test fun ofTwoAsTallToTheDpItIsTheContentsOwnWhicheverIsLess() {
        for (content in listOf(238.6f, 238.8f, 239f, 239.4f)) {
            val read = KozmosPanelMeasures(contentHeight = content.dp, hugs = true)
            assertEquals("$content", listOf(KozmosMapPanelDetent.Content), orderPanelDetents(offered, 1194.dp, read))
        }
        assertEquals(listOf(KozmosMapPanelDetent.Collapsed, KozmosMapPanelDetent.Content), orderPanelDetents(offered, 1194.dp, measures(241)))
    }
}
