package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.toSize
import com.kozmos.components.Press
import com.kozmos.components.categoryfield.KozmosCategoryField
import com.kozmos.components.categorytile.KozmosCategoryTile
import com.kozmos.components.floorselector.KozmosFloorSelector
import com.kozmos.components.floorselector.KozmosFloorSelectorVariant
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.live
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButtonPresentation
import com.kozmos.components.mapcontrolsgroup.KozmosMapControlsGroup
import com.kozmos.components.press
import com.kozmos.components.readSemantics
import com.kozmos.components.savelocationcard.KozmosSaveLocationCard
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.userlocationmarker.KozmosUserLocationMarker
import com.kozmos.contracts.KozmosCategoryPresentation
import com.kozmos.contracts.KozmosFloorPresentation
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** What the table of the place and map parts cannot hold: words, presses, and an app's own icon. */
class KozmosPlacePartsTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    /** A tile sizes the icon it is passed, whatever size the icon names. */
    @Test
    fun aTilesIconIs24WhateverSizeItNames() {
        for (size in listOf(KozmosIconSize.Sm, KozmosIconSize.Md, KozmosIconSize.Xl)) {
            var drawn = Size.Zero
            var density = 1f
            paparazzi.readSemantics {
                density = LocalDensity.current.density
                KozmosMaterialTheme {
                    Box(Modifier.width(80.dp)) {
                        KozmosCategoryTile(KozmosCategoryPresentation("food", "Food"), onSelect = {}) {
                            KozmosIcon("home-line", size = size, modifier = Modifier.onGloballyPositioned { drawn = it.size.toSize() })
                        }
                    }
                }
            }
            assertEquals("an icon of $size", 24f, drawn.width / density, 0.5f)
            assertEquals("an icon of $size", 24f, drawn.height / density, 0.5f)
        }
    }

    /** A control with words is wider than the rest, and keeps to the edge they stand on. */
    @Test
    fun aControlWithWordsStaysOnTheGroupsEnd() {
        for (direction in LayoutDirection.values()) {
            val tree = paparazzi.readSemantics {
                CompositionLocalProvider(LocalLayoutDirection provides direction) {
                    KozmosMaterialTheme {
                        KozmosMapControlsGroup(
                            compassBearing = 30f, onZoomIn = {}, onZoomOut = {}, onCompassReset = {}, onMyLocation = {},
                            locationPresentation = KozmosMapControlButtonPresentation.Labelled, locationStateLabel = "Off"
                        )
                    }
                }
            }
            val controls = tree.merged.filter { it.click != null }
            assertEquals("the controls: ${tree.names()}", 4, controls.size)
            assertTrue("no control is wider than the rest", controls.map { it.bounds.width.toInt() }.distinct().size > 1)
            val ends = controls.map { if (direction == LayoutDirection.Ltr) it.bounds.right else it.bounds.left }
            assertTrue("$direction: the controls' ends are at $ends", ends.max() - ends.min() < 2f)
        }
    }

    /** The words of a saved place's buttons are the product's own, and a call from before them compiles as it was. */
    @Test
    fun aSavedPlacesWordsAreTheProducts() {
        fun words(saved: Boolean) = paparazzi.readSemantics {
            KozmosMaterialTheme {
                KozmosSaveLocationCard(
                    isSaved = saved, onRouteToLocation = {}, saveLabel = "Merken", removeLabel = "Entfernen",
                    routeLabel = "Hinführen", editNoteLabel = "Notiz bearbeiten", onEditNote = {}
                )
            }
        }.merged.filter { it.click != null }.map { it.description ?: it.texts.joinToString() }
        assertEquals(listOf("Merken"), words(false))
        assertEquals(setOf("Notiz bearbeiten", "Entfernen", "Hinführen"), words(true).toSet())

        val before = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosSaveLocationCard(Modifier, KozmosSurfaceStyle.Solid, "My car", "Level 2", true, {}, {}, {}) }
        }
        assertEquals(
            setOf("Edit location note", "Remove Location", "Guide Me"),
            before.merged.filter { it.click != null }.map { it.description ?: it.texts.joinToString() }.toSet()
        )
    }

    /** One place is said as one (GAP-539). */
    @Test
    fun oneResultIsSaidAsOnePlace() {
        for ((count, said) in listOf(0 to "0 places", 1 to "1 place", 2 to "2 places")) {
            val tree = paparazzi.readSemantics { KozmosMaterialTheme { KozmosCategoryField("Food", onClear = {}, count = count) } }
            assertNotNull("$count: ${tree.names()}", tree.unmerged.firstOrNull { it.description == "Food, $said" })
            assertNotNull("$count: ${tree.names()}", tree.unmerged.firstOrNull { it.description == said })
        }
    }

    /** A level is drawn 44 square; a finger has 48 on it. */
    @Test
    fun aFingerHas48OnALevel() {
        val chosen = mutableListOf<String>()
        for (variant in listOf(KozmosFloorSelectorVariant.VerticalList, KozmosFloorSelectorVariant.HorizontalList)) paparazzi.live(content = {
            KozmosMaterialTheme {
                Box(Modifier.padding(60.dp)) {
                    KozmosFloorSelector(
                        floors = listOf("2", "1", "0").map { KozmosFloorPresentation(id = it, label = "Level $it", shortLabel = it) },
                        selectedFloor = "0", onFloorSelect = { chosen += it }, variant = variant
                    )
                }
            }
        }) {
            val density = view.resources.displayMetrics.density
            val level = read().named("Level 1").frame
            assertEquals("a level is drawn", 44f, level.height / density, 0.5f)
            val past = 23.5f * density
            for (at in listOf(Offset(-past, 0f), Offset(past, 0f), Offset(0f, -past), Offset(0f, past))) {
                chosen.clear()
                press(level.center + at, Press.Finger)
                assertEquals("$variant: a press at $at from a level's middle", listOf("1"), chosen)
            }
        }
    }

    /** The stepper says it is retired, and what to use (decision 304). */
    @Suppress("DEPRECATION")
    @Test
    fun theStepperNamesTheTileThatReplacesIt() {
        val retired = KozmosFloorSelectorVariant::class.java.getField(KozmosFloorSelectorVariant.CompactStepper.name).getAnnotation(Deprecated::class.java)
        assertNotNull("the stepper is not deprecated", retired)
        assertTrue(retired!!.message, "Collapsible" in retired.message)
        assertTrue(retired.replaceWith.expression, retired.replaceWith.expression.endsWith("Collapsible"))
    }

    /** A visitor on another level is said to be there, in the product's words where it has some. */
    @Test
    fun aVisitorOnAnotherLevelIsSaidToBe() {
        fun said(content: @Composable () -> Unit) =
            paparazzi.readSemantics { KozmosMaterialTheme { content() } }.merged.mapNotNull { it.description }
        assertEquals(listOf("User location"), said { KozmosUserLocationMarker() })
        assertEquals(listOf("User location, on another level"), said { KozmosUserLocationMarker(offFloor = true) })
        assertEquals(listOf("Ihr Standort, andere Ebene"), said { KozmosUserLocationMarker(offFloor = true, offFloorLabel = "Ihr Standort, andere Ebene") })
    }
}
