package com.kozmos.components.poiresultcard

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.ReadSemantics
import com.kozmos.components.poiresultgroup.KozmosPOIResultGroup
import com.kozmos.components.poiresultlist.KozmosPOIResultListItem
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosLiveStatusPresentation
import com.kozmos.contracts.KozmosLiveStatusState
import com.kozmos.contracts.KozmosPOIAvailability
import com.kozmos.contracts.KozmosPOILogoPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultBadgePresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import com.kozmos.contracts.KozmosTravelEstimatePartKind
import com.kozmos.contracts.KozmosTravelEstimatePartPresentation
import com.kozmos.contracts.KozmosTravelEstimatePresentation
import com.kozmos.contracts.KozmosTravelTimeBand
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decision 359: a place card keeps what it says to its four corners. The name
 * is 4 under the corner's tab, or 12 from the top with no tab; the logo is 16
 * from the top and from the end, whatever the tab; every line after the name
 * ends 12 from the foot, and so does the time, at the end. The card is 80 tall
 * at least, its tab included. React's PlaceCardCorners.spec.tsx and SwiftUI's
 * KozmosPOIResultCornersTests hold the same cases to the same numbers.
 */
class KozmosPOIResultCornersTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private data class Case(
        val named: String,
        val name: String = "Coffee House",
        val category: String? = null,
        val hours: String? = null,
        val logo: Boolean = true,
        val number: Boolean = true,
        val featured: Boolean = false,
        val badge: String? = null,
        val summary: String? = null,
        val live: String? = null,
        val time: String? = "7 min",
        val band: KozmosTravelTimeBand? = null,
        val includes: String? = null,
        val style: KozmosPOIResultPresentationStyle = KozmosPOIResultPresentationStyle.Sdk
    ) {
        val first get() = category ?: "Ground floor"
        val last get() = live ?: hours ?: summary ?: "Ground floor"
        val says get() = if (band == KozmosTravelTimeBand.MoreThanTenMinutes) "More than 10 min" else time
        val label get() = badge ?: if (featured) "Featured" else if (number) "7" else null
    }

    /** An app is told one or two words; more than that wraps all the same. */
    private val longLabel = "Far longer than the words in a corner should ever be"
    private val cases = listOf(
        Case("a number and a logo"),
        Case("a number, its category and a logo", category = "Café"),
        Case("a number, four lines and a logo", category = "Café", hours = "Open until 20:00"),
        Case("Featured and a logo", featured = true),
        Case("a logo", number = false),
        Case("a name on two lines and a logo", name = "Northfield Artisan Bakery and Coffee Roastery", number = false),
        Case("a number", logo = false),
        Case("a summary, a live status and a logo", summary = "The calmest of the three lounges, before security.", live = "Busy"),
        Case("a logo and what its time includes", includes = "Includes security (about 8 min)"),
        Case("a long time", logo = false, band = KozmosTravelTimeBand.MoreThanTenMinutes),
        Case("two lines", logo = false, number = false),
        Case("a label and a logo", badge = "Barrierefrei"),
        Case("a long label and a logo", badge = longLabel),
        Case("a long label and a time", logo = false, badge = longLabel),
        Case("a long label alone", logo = false, badge = longLabel, time = null)
    )

    private fun case(named: String) = cases.first { it.named == named }

    @Composable
    private fun Drawn(given: Case, row: Boolean) {
        val poi = KozmosPOIPresentation(
            id = "coffee", name = given.name, categoryLabel = given.category, floorId = "0", floorLabel = "Ground floor",
            logo = if (given.logo) KozmosPOILogoPresentation(src = "file:///none.png", alt = "Logo") else null,
            availability = KozmosPOIAvailability.Open, availabilityLabel = given.hours
        )
        val result = KozmosPOIResultPresentation(
            poiId = "coffee", resultIndex = 7, featured = given.featured, badge = given.badge?.let { KozmosPOIResultBadgePresentation(label = it) },
            summary = given.summary, liveStatus = given.live?.let { KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, it) },
            travelEstimate = given.time?.let { time ->
                KozmosTravelEstimatePresentation(
                    durationSeconds = 420.0, durationLabel = time, band = given.band,
                    breakdown = given.includes?.let { listOf(KozmosTravelEstimatePartPresentation(KozmosTravelEstimatePartKind.SecurityQueue, 480.0, it)) }.orEmpty()
                )
            }
        )
        if (row) {
            KozmosPOIResultGroup(listOf(KozmosPOIResultListItem(poi, result)), onSelect = {}, label = "Coffee", numbered = given.number, presentationStyle = given.style)
        } else {
            KozmosPOIResultCard(poi, result, onSelect = {}, numbered = given.number, presentationStyle = given.style)
        }
    }

    /** Where a card's parts stand, in dp from the inside of its line; a right-to-left one is read through a mirror. */
    private inner class Places(val given: Case, row: Boolean = false, width: Int = 360, text: Float = 1f, private val rightToLeft: Boolean = false) {
        private var density = 1f
        private var tabHeight = 20f
        private val tree: ReadSemantics = paparazzi.readSemantics {
            density = LocalDensity.current.density
            CompositionLocalProvider(
                LocalDensity provides Density(density, text),
                LocalLayoutDirection provides if (rightToLeft) LayoutDirection.Rtl else LayoutDirection.Ltr
            ) {
                tabHeight = with(LocalDensity.current) { 20.sp.toDp() }.value
                KozmosMaterialTheme { Box(Modifier.width(width.dp).testTag("part")) { Drawn(given, row) } }
            }
        }
        private val outer = tree.unmerged.first { it.tag == "part" }.frame
        // A card's line, and the line round a group, are 1.
        val width = outer.width / density - 2
        val height = outer.height / density - 2

        private fun Rect.inside(): Rect {
            val box = Rect((left - outer.left) / density - 1, (top - outer.top) / density - 1, (right - outer.left) / density - 1, (bottom - outer.top) / density - 1)
            val end = this@Places.width
            return if (rightToLeft) Rect(end - box.right, box.top, end - box.left, box.bottom) else box
        }

        fun words(said: String): Rect = (tree.unmerged.firstOrNull { it.textLayout != null && said in it.texts } ?: error("\"$said\" is not drawn")).frame.inside()
        val name get() = words(given.name)
        val logo: Rect? get() = if (given.logo) tree.unmerged.first { it.description == "Logo" }.frame.inside() else null
        /** The label's words have 1 under them in the tab, and a tab of one line is 20 tall, more with larger text. */
        val tabEnd: Float? get() = given.label?.let { maxOf(tabHeight, words(it).bottom + 1) }
    }

    private fun near(what: String, expected: Float, actual: Float) = assertEquals(what, expected, actual, 0.6f)

    private fun holds(at: Places, what: String) {
        val given = at.given
        near("$what: the name's top", at.tabEnd?.let { it + 4 } ?: 12f, at.name.top)
        near("$what: the name's start", 16f, at.name.left)
        at.logo?.let {
            near("$what: the logo's top", 16f, it.top)
            near("$what: the logo's end", 16f, at.width - it.right)
        }
        near("$what: the last line's foot", 12f, at.height - at.words(given.last).bottom)
        assertTrue("$what: the lines are 2 under the name at least", at.words(given.first).top - at.name.bottom > 1.4f)
        given.says?.let { says ->
            near("$what: the time's end", 16f, at.width - at.words(says).right)
            near("$what: the time's foot", 12f, at.height - at.words(given.includes ?: says).bottom)
            given.includes?.let { near("$what: what it includes, under the time", 2f, at.words(it).top - at.words(says).bottom) }
            at.logo?.let { assertTrue("$what: the time is 8 under the logo at least", at.words(says).top - it.bottom > 7.4f) }
        }
        assertTrue("$what: 80 at least, not ${at.height}", at.height > 79.4f)
    }

    @Test
    fun everyCardKeepsToItsFourCorners() {
        for (given in cases) {
            holds(Places(given), given.named)
            holds(Places(given, rightToLeft = true), "${given.named}, right to left")
        }
    }

    @Test
    fun aGroupsRowKeepsToItsFourCorners() {
        for (given in cases) holds(Places(given, row = true), "a row with ${given.named}")
    }

    /** 80 was the row under the tab, so a number made its card 100. */
    @Test
    fun eightyIsTheWholePressItsTabIncluded() {
        for (row in listOf(false, true)) {
            near("two lines, row $row", 80f, Places(case("two lines"), row).height)
            // 20 of tab, 4, the name's 22.5, 2, the floor's 20 and 12.
            near("a number, row $row", 80.5f, Places(case("a number"), row).height)
            // 16, the logo's 48, 8, the time's 20 and 12, with a number or without.
            near("a logo, row $row", 104f, Places(case("a logo"), row).height)
            near("a number and a logo, row $row", 104f, Places(case("a number and a logo"), row).height)
        }
    }

    /** A long label wraps in the words' column, 12 clear of the logo or the time; with neither, it has the whole width. */
    @Test
    fun aLongLabelWrapsClearOfTheLogoAndTheTime() {
        val logo = Places(case("a long label and a logo"), width = 300)
        val time = Places(case("a long label and a time"), width = 300)
        val alone = Places(case("a long label alone"), width = 300)
        for (at in listOf(logo, time)) assertTrue("${at.given.named} wraps", at.words(longLabel).height > 30f)
        // The label has 10 after it in its tab.
        assertTrue("clear of the logo", logo.logo!!.left - (logo.words(longLabel).right + 10) > 11.4f)
        assertTrue("clear of the time", time.words("7 min").left - (time.words(longLabel).right + 10) > 11.4f)
        near("alone it is on one line", 16f, alone.words(longLabel).height)
        assertTrue("alone it is wider", alone.words(longLabel).right > time.words(longLabel).right + 20)
    }

    /** At twice the text, 320 wide, no column meets the other and no line the one over it. */
    @Test
    fun nothingMeetsAtTwiceTheTextIn320() {
        for (given in cases) {
            val at = Places(given, width = 320, text = 2f)
            val what = given.named
            near("$what: the name's top", at.tabEnd?.let { it + 4 } ?: 12f, at.name.top)
            assertTrue("$what: the lines are under the name", at.words(given.first).top - at.name.bottom > 1.4f)
            near("$what: the last line's foot", 12f, at.height - at.words(given.last).bottom)
            val says = given.says ?: continue
            val time = at.words(says)
            val foot = at.words(given.includes ?: says)
            near("$what: the time's foot", 12f, at.height - foot.bottom)
            at.logo?.let {
                near("$what: the logo's top", 16f, it.top)
                assertTrue("$what: the time is under the logo", time.top - it.bottom > 7.4f)
            }
            val end = listOfNotNull(at.logo?.left, time.left, foot.left).min()
            for (said in listOf(given.name, given.first, given.last) + listOfNotNull(given.label)) {
                assertTrue("$what: \"$said\" is 12 clear of the end", end - at.words(said).right > 11.4f)
            }
            assertTrue("$what: the words keep a third of the card", end > at.width / 3)
        }
    }

    /** The older look is as it was: 24 over what is in it and 12 under, the logo and its time together and the words in the middle. */
    @Test
    fun theOlderLookKeepsItsPlaces() {
        val at = Places(cases[0].copy(style = KozmosPOIResultPresentationStyle.Legacy))
        near("the logo's top", 24f, at.logo!!.top)
        near("the time under the logo", 8f, at.words("7 min").top - at.logo!!.bottom)
        near("the time's foot", 12f, at.height - at.words("7 min").bottom)
        near("the words in the middle", at.name.top - 24, at.height - 12 - at.words("Ground floor").bottom)
        val includes = Places(case("a logo and what its time includes").copy(style = KozmosPOIResultPresentationStyle.Legacy))
        near("what it includes, under the time", 2f, includes.words("Includes security (about 8 min)").top - includes.words("7 min").bottom)
        near("its foot", 12f, includes.height - includes.words("Includes security (about 8 min)").bottom)
    }
}
