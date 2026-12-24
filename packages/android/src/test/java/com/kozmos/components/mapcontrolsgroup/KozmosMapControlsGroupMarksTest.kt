package com.kozmos.components.mapcontrolsgroup

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Explore
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.contracts.KozmosUserLocationState
import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * The mark the location control draws for each mode (row 77), the web's own
 * artwork for that mode (decision 299): the outline pointer at rest, the solid
 * one in its beam while the map follows, the upright one with its two turning
 * arrows while the map turns with the visitor, and the pointer struck through
 * when there is no position to show.
 */
class KozmosMapControlsGroupMarksTest {
    private fun glyph(vector: androidx.compose.ui.graphics.vector.ImageVector) = KozmosMapControlMark.Glyph(vector)

    @Test
    fun theLocationControlDrawsAMarkForEachMode() {
        val expected = mapOf(
            KozmosUserLocationState.Off to glyph(KozmosPointrIcons.NavigationPointer01),
            KozmosUserLocationState.Locating to glyph(KozmosPointrIcons.NavigationPointer01),
            KozmosUserLocationState.Stale to glyph(KozmosPointrIcons.NavigationPointer01),
            KozmosUserLocationState.Following to KozmosMapControlMark.Layered(KozmosPointrIcons.LocationFollowing),
            KozmosUserLocationState.Heading to KozmosMapControlMark.Layered(KozmosPointrIcons.LocationHeading),
            // Decision 45: heading remembered while the map is moved away — the
            // SDK's rotational Off, the upright pointer in outline.
            KozmosUserLocationState.HeadingPaused to glyph(KozmosPointrIcons.NavigationPointer02),
            KozmosUserLocationState.PermissionDenied to glyph(KozmosPointrIcons.NavigationPointerOff01),
            KozmosUserLocationState.Unavailable to glyph(KozmosPointrIcons.NavigationPointerOff01)
        )
        assertEquals(KozmosUserLocationState.values().toSet(), expected.keys)

        for ((state, mark) in expected) {
            assertEquals("$state", mark, locationMark(state, icons = emptyMap()))
        }
    }

    @Test
    fun theProductCanDrawItsOwnMarkForAMode() {
        val icons = mapOf(KozmosUserLocationState.Heading to Icons.Filled.Explore)

        assertEquals(glyph(Icons.Filled.Explore), locationMark(KozmosUserLocationState.Heading, icons))
        // Only the mode it was given: the others keep the group's own marks.
        assertEquals(KozmosMapControlMark.Layered(KozmosPointrIcons.LocationFollowing), locationMark(KozmosUserLocationState.Following, icons))
    }

    @Test
    fun stepFreeDrawsTheWheelchairRouteOptionCardDraws() {
        assertEquals(glyph(KozmosPointrIcons.Accessibility), stepFreeMark(icon = null))
        assertEquals(glyph(Icons.Filled.Explore), stepFreeMark(icon = Icons.Filled.Explore))
    }
}
