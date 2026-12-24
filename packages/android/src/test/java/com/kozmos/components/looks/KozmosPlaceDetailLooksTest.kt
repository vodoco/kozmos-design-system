package com.kozmos.components.looks

import androidx.compose.foundation.layout.width
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.poiresultcard.KozmosPOIResultCard
import com.kozmos.components.poiresultcard.KozmosPOIResultPresentationStyle
import com.kozmos.components.surface.KozmosInk
import com.kozmos.contracts.KozmosPOIAccessRestrictions
import com.kozmos.contracts.KozmosPOIAttributeKind
import com.kozmos.contracts.KozmosPOIAvailability
import com.kozmos.contracts.KozmosPOIDetailSummary
import com.kozmos.contracts.KozmosPOIDetailSummaryKind
import com.kozmos.contracts.KozmosPOIDetailTone
import com.kozmos.contracts.KozmosPOIDetailsPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import com.kozmos.contracts.KozmosPOIServicePresentation
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** The details card's header and strip, and a result's words and chips, as React draws them. */
class KozmosPlaceDetailLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val place = KozmosPOIPresentation(
        "coffee", "Harbour Coffee", floorId = "1", floorLabel = "Level 1", buildingLabel = "Main Mall",
        availability = KozmosPOIAvailability.Open, availabilityLabel = "Open", description = "Coffee by the north entrance."
    )

    private fun PartDrawing.words(text: String): Rect = boxOf(tree.unmerged.first { it.texts == listOf(text) })

    /** "Open" is at the end of the place's line, on its baseline; the two on two lines only where they do not fit. */
    @Test fun anOpeningIsAtTheEndOfThePlacesLine() {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) { KozmosPOIDetailPanel(place, emptyMap(), { _, _ -> }, Modifier.width(328.dp)) }
        val where = drawn.words("Level 1 · Main Mall")
        val open = drawn.words("Open")
        assertTrue("$open is not on the line of $where", open.top > where.top && open.bottom <= where.bottom + 1f)
        assertEquals("from the card's end", 16f, 328f - open.right, 1.6f)
        val long = "Level 1 · The Northfield International Airport and Railway Station"
        val narrow = paparazzi.drawPart(frames, zoom = 1f) {
            KozmosPOIDetailPanel(place.copy(floorLabel = long, buildingLabel = null), emptyMap(), { _, _ -> }, Modifier.width(328.dp))
        }
        assertEquals("a long place is read whole", 2, checkNotNull(narrow.tree.unmerged.first { it.texts == listOf(long) }.textLayout).lineCount)
        assertTrue("and what is open is under it", narrow.words("Open").top >= narrow.words(long).bottom)
    }

    /** The description is the header's: full ink, 12 under the place, and no line between the two. */
    @Test fun aDescriptionIsTheHeadersOwn() {
        for (dark in listOf(false, true)) {
            var ink = 0
            var line = 0
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) {
                ink = KozmosInk.Default.toArgb()
                line = KozmosThemeTokens.semanticsBorderSubtle.toArgb()
                KozmosPOIDetailPanel(place, emptyMap(), { _, _ -> }, Modifier.width(328.dp))
            }
            val where = drawn.words("Level 1 · Main Mall")
            val description = drawn.words("Coffee by the north entrance.")
            assertEquals("under the place, dark $dark", 12f, description.top - where.bottom, 1f)
            assertTrue("no full ink, dark $dark", drawn.count(ink, description, tolerance = 3) > 20)
            assertEquals("pixels of a line between the two, dark $dark", 0, drawn.count(line, Rect(20f, where.bottom, 300f, description.top), tolerance = 3))
        }
    }

    /** A fact's icon is the theme's, and a toned one's its tone's. */
    @Test fun aFactsIconIsTheThemes() {
        fun colours(tone: KozmosPOIDetailTone?): Pair<Int, Int> {
            var theme = 0
            val drawn = paparazzi.drawPart(frames, zoom = 1f) {
                theme = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                KozmosPOIDetailPanel(
                    KozmosPOIPresentation("coffee", "Harbour Coffee"), emptyMap(), { _, _ -> }, Modifier.width(328.dp),
                    details = KozmosPOIDetailsPresentation(summary = listOf(KozmosPOIDetailSummary("r", KozmosPOIDetailSummaryKind.Rating, "Rating", "4.7", tone = tone)))
                )
            }
            val words = drawn.words("4.7")
            val left = Rect(20f, words.top - 4f, words.left - 1f, words.bottom + 4f)
            return drawn.count(theme, left, tolerance = 6) to checkNotNull(drawn.extent(left)).width.toInt()
        }
        assertTrue("the plain fact's icon has ${colours(null)}", colours(null).first > 10)
        assertEquals("the toned one's", 0, colours(KozmosPOIDetailTone.Danger).first)
    }

    private fun result(poi: KozmosPOIPresentation, unit: String? = null, dark: Boolean = false, before: @androidx.compose.runtime.Composable () -> Unit = {}) =
        paparazzi.drawPart(frames, dark, zoom = 1f) {
            before()
            KozmosPOIResultCard(poi, KozmosPOIResultPresentation("coffee", 1, unitLabel = unit), {}, Modifier.width(328.dp), presentationStyle = KozmosPOIResultPresentationStyle.Sdk)
        }

    /** A unit leads the place's line and what TalkBack says of it. */
    @Test fun aResultsUnitLeadsItsPlace() {
        val drawn = result(place, unit = "Unit 114")
        assertTrue("not drawn", drawn.tree.unmerged.any { it.texts == listOf("Unit 114 · Level 1 · Main Mall") })
        val said = drawn.tree.merged.mapNotNull { it.words }.first { it.startsWith("Harbour") }
        assertTrue(said, "Unit 114 · Level 1 · Main Mall" in said)
    }

    /** Its restriction and its services: small chips under the place, the restriction first and in the warning's colours. */
    @Test fun aResultsServicesAndRestrictionAreChips() {
        val serving = place.copy(
            availability = null, availabilityLabel = null,
            accessRestrictions = KozmosPOIAccessRestrictions.Present, accessRestrictionsLabel = "Boarding pass needed",
            services = listOf(KozmosPOIServicePresentation("s", "Step-free", kind = KozmosPOIAttributeKind.Accessibility), KozmosPOIServicePresentation("v", "Vegan"))
        )
        for (dark in listOf(false, true)) {
            var warning = 0
            var grey = 0
            var muted = 0
            val drawn = result(serving, dark = dark) {
                warning = KozmosThemeTokens.semanticsEmotionAlertText.toArgb()
                grey = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
                muted = KozmosThemeTokens.primitivesColorsBackground100.toArgb()
            }
            val where = drawn.words("Level 1 · Main Mall")
            val (pass, free, vegan) = listOf("Boarding pass needed", "Step-free", "Vegan").map { drawn.words(it) }
            // 6 under the place, then the chip's edge and its 2: the words 9 under it, 16 tall.
            assertEquals("under the place", 9f, pass.top - where.bottom, 1f)
            assertEquals("a chip's words", 16f, pass.height, 1f)
            assertEquals("from one chip to the next: 8 and an edge each, and 4 between", 22f, free.left - pass.right, 1f)
            assertTrue("in one row that wraps", free.top == pass.top && vegan.top >= pass.top)
            assertTrue("the restriction is not a warning, dark $dark", drawn.count(warning, pass, tolerance = 4) > 20)
            assertTrue("a service is not muted, dark $dark", drawn.count(grey, free, tolerance = 4) > 10 && drawn.count(muted, free, tolerance = 3) > 100)
            val said = drawn.tree.merged.mapNotNull { it.words }.first { it.startsWith("Harbour") }
            assertTrue(said, said.indexOf("Boarding pass needed") in 0 until said.indexOf("Step-free"))
        }
        assertTrue("none, when none are present", result(serving.copy(accessRestrictions = KozmosPOIAccessRestrictions.None, services = null)).tree.unmerged.none { it.texts == listOf("Boarding pass needed") })
    }
}
