package com.kozmos.components.navigation

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.ArrowRightAlt
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Info
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.VectorPath
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.components.directionstep.icon
import com.kozmos.utils.KozmosNavigationGlyphs
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * The direction marks, one table for step, card, itinerary and rail. Lifts,
 * escalators, stairs, ramps, entry, exit, the turns, turning back, walking and
 * the destination draw Pointr's wayfinding artwork from Pointr Maps - Express,
 * filled, as React draws it (2026-10-04; walking's FollowTheLine, 2026-10-05).
 * Straight on, a level change and transition keep the marks main drew.
 * [KozmosDirectionGlyphPixelsTest] reads what they draw.
 */
class KozmosDirectionGlyphTest {
    @Test fun everyDefaultIsAnApprovedMark() {
        val approved = mapOf(
            KozmosDirectionKind.Straight to Icons.Default.ArrowUpward,
            KozmosDirectionKind.Left to KozmosNavigationGlyphs.HardLeft,
            KozmosDirectionKind.Right to KozmosNavigationGlyphs.HardRight,
            KozmosDirectionKind.Destination to KozmosNavigationGlyphs.Arriving,
            KozmosDirectionKind.LiftUp to KozmosNavigationGlyphs.ElevatorUp,
            KozmosDirectionKind.LiftDown to KozmosNavigationGlyphs.ElevatorDown,
            KozmosDirectionKind.EscalatorUp to KozmosNavigationGlyphs.EscalatorUp,
            KozmosDirectionKind.EscalatorDown to KozmosNavigationGlyphs.EscalatorDown,
            KozmosDirectionKind.StairsUp to KozmosNavigationGlyphs.StairsUp,
            KozmosDirectionKind.StairsDown to KozmosNavigationGlyphs.StairsDown,
            KozmosDirectionKind.LevelUp to Icons.Default.ArrowUpward,
            KozmosDirectionKind.LevelDown to Icons.Default.ArrowDownward,
            KozmosDirectionKind.Transition to Icons.Default.ArrowRightAlt,
            KozmosDirectionKind.TurnBack to KozmosNavigationGlyphs.TurnBack,
            KozmosDirectionKind.Walking to KozmosNavigationGlyphs.FollowTheLine,
            KozmosDirectionKind.Enter to KozmosNavigationGlyphs.RouteEnter,
            KozmosDirectionKind.Exit to KozmosNavigationGlyphs.RouteExit,
            KozmosDirectionKind.RampUp to KozmosNavigationGlyphs.RampUp,
            KozmosDirectionKind.RampDown to KozmosNavigationGlyphs.RampDown,
        )
        assertEquals("a direction has no approved mark", KozmosDirectionKind.entries.toSet(), approved.keys)
        for ((type, mark) in approved) {
            assertNotEquals("$type falls back to the stand-in", Icons.Default.Info, mark)
            assertSame("$type does not draw ${mark.name}", mark, type.icon())
        }
    }

    /**
     * The Express marks are solid shapes on the 24 grid: every path filled
     * with the nonzero rule, as React fills it, and none stroked.
     */
    @Test fun theExpressMarksAreSolidShapes() {
        val express = mapOf(
            KozmosDirectionKind.LiftUp to "ElevatorUp", KozmosDirectionKind.LiftDown to "ElevatorDown",
            KozmosDirectionKind.EscalatorUp to "EscalatorUp", KozmosDirectionKind.EscalatorDown to "EscalatorDown",
            KozmosDirectionKind.StairsUp to "StairsUp", KozmosDirectionKind.StairsDown to "StairsDown",
            KozmosDirectionKind.RampUp to "RampUp", KozmosDirectionKind.RampDown to "RampDown",
            KozmosDirectionKind.Enter to "RouteEnter", KozmosDirectionKind.Exit to "RouteExit",
            KozmosDirectionKind.Left to "HardLeft", KozmosDirectionKind.Right to "HardRight",
            KozmosDirectionKind.TurnBack to "TurnBack", KozmosDirectionKind.Walking to "FollowTheLine",
            KozmosDirectionKind.Destination to "Arriving",
        )
        // Fifteen directions are Express artwork; the other four keep Material's marks.
        val material = setOf(KozmosDirectionKind.Straight, KozmosDirectionKind.LevelUp, KozmosDirectionKind.LevelDown, KozmosDirectionKind.Transition)
        assertEquals("a direction is neither Express nor Material", KozmosDirectionKind.entries.toSet() - material, express.keys)
        for ((type, name) in express) {
            val vector = type.icon()
            assertEquals("$type is not the Express $name", name, vector.name)
            assertEquals("$type is not on the 24 grid", 24f, vector.viewportWidth)
            val paths = vector.root.filterIsInstance<VectorPath>()
            assertEquals("$type has a path in a group", vector.root.size, paths.size)
            for (path in paths) {
                assertTrue("$type has an unfilled path", path.fill is SolidColor)
                assertNull("$type is stroked", path.stroke)
                assertEquals("$type is not filled nonzero", PathFillType.NonZero, path.pathFillType)
            }
        }
        // Exit's door is Entrance's: the same first path, the door on the right.
        assertEquals((KozmosDirectionKind.Enter.icon().root[0] as VectorPath).pathData,
            (KozmosDirectionKind.Exit.icon().root[0] as VectorPath).pathData)
    }

    /** Physical directions never mirror: a ramp rises to the right, in Arabic as in English. */
    @Test fun noDirectionMirrorsRightToLeft() {
        assertTrue(KozmosDirectionKind.entries.filter { it.icon().autoMirror }.toString(), KozmosDirectionKind.entries.none { it.icon().autoMirror })
    }
}
